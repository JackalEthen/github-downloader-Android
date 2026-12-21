package downloader

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/lifei6671/github-downloader/internal/network"
)

const segmentMinBytes = 16 << 20

var errSegmentsUnsupported = errors.New("range download unsupported")

type segmentValidator struct {
	mu    sync.Mutex
	value string
}

func (v *segmentValidator) accept(etag string) error {
	if etag == "" {
		return nil
	}
	v.mu.Lock()
	defer v.mu.Unlock()
	if v.value == "" {
		v.value = etag
		return nil
	}
	if v.value != etag {
		return errSegmentsUnsupported
	}
	return nil
}

func (v *segmentValidator) get() string {
	v.mu.Lock()
	defer v.mu.Unlock()
	return v.value
}

// segmentedTransfer downloads a large file over parallel byte ranges. It
// returns handled=false when the server or route does not support ranges so
// the caller can continue with the single-stream path.
func (e *Engine) segmentedTransfer(ctx context.Context, t *Task, dst *os.File, progress func(Task), policy network.AssetPolicy) (bool, error) {
	count := int(e.segments.Load())
	if count < 2 || t.Resource.Size < segmentMinBytes || t.Resource.SHA256 == "" {
		return false, nil
	}
	size := t.Resource.Size
	chunkSize := (size + int64(count) - 1) / int64(count)
	// Align chunks to 1 MiB when possible to keep range requests friendly.
	const align = 1 << 20
	if chunkSize > align {
		chunkSize = ((chunkSize + align - 1) / align) * align
	}
	if chunkSize <= 0 {
		return false, nil
	}
	type part struct {
		start, end int64
		path       string
	}
	var parts []part
	dir := t.TempPath + ".parts"
	if err := os.RemoveAll(dir); err != nil {
		return false, nil
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return false, nil
	}
	defer func() { _ = os.RemoveAll(dir) }()
	for start := int64(0); start < size; start += chunkSize {
		end := start + chunkSize - 1
		if end >= size {
			end = size - 1
		}
		parts = append(parts, part{start: start, end: end, path: filepath.Join(dir, fmt.Sprintf("part-%03d", len(parts)))})
	}
	if len(parts) < 2 {
		return false, nil
	}
	t.State = StateDownloading
	t.Error = ""
	if err := e.save(ctx, *t); err != nil {
		return true, err
	}

	workCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	var done atomic.Int64
	var unsupported atomic.Bool
	var sourceMu sync.Mutex
	var source string
	validator := &segmentValidator{}
	errCh := make(chan error, len(parts))
	var wg sync.WaitGroup
	for _, p := range parts {
		wg.Add(1)
		go func(p part) {
			defer wg.Done()
			chunkPolicy := policy
			chunkPolicy.OnSwitch = nil
			chunkPolicy.AfterBodyFailure = false
			chunkPolicy.FailedRoute = ""
			chunkPolicy.FailedSource = ""
			chunkPolicy.SHA256 = t.Resource.SHA256
			src, err := e.downloadSegment(workCtx, t, chunkPolicy, p.start, p.end, p.path, validator, &done)
			if src != "" {
				sourceMu.Lock()
				if source == "" {
					source = src
				}
				sourceMu.Unlock()
			}
			if err != nil {
				if errors.Is(err, errSegmentsUnsupported) || errors.Is(err, network.ErrNoRange) {
					unsupported.Store(true)
				}
				select {
				case errCh <- err:
				default:
				}
				cancel()
			}
		}(p)
	}
	doneCh := make(chan struct{})
	go func() {
		wg.Wait()
		close(doneCh)
	}()
	started := time.Now()
	lastSample := started
	var lastBytes int64
	var firstErr error
	ticker := time.NewTicker(200 * time.Millisecond)
	defer ticker.Stop()
loop:
	for {
		select {
		case <-doneCh:
			break loop
		case err := <-errCh:
			if firstErr == nil {
				firstErr = err
			}
		case <-ticker.C:
			now := time.Now()
			current := done.Load()
			if progress != nil {
				snapshot := *t
				snapshot.State = StateDownloading
				snapshot.Committed = min(current, size)
				snapshot.Transferred = current
				if elapsed := now.Sub(lastSample).Seconds(); elapsed > 0 {
					snapshot.BytesPerSecond = int64(float64(current-lastBytes) / elapsed)
				}
				progress(snapshot)
			}
			lastSample, lastBytes = now, current
		}
	}
	if ctx.Err() != nil {
		return true, ctx.Err()
	}
	if firstErr != nil || unsupported.Load() {
		if firstErr != nil && !errors.Is(firstErr, errSegmentsUnsupported) && !errors.Is(firstErr, network.ErrNoRange) {
			// A failed parallel attempt falls back to the normal resumable path.
			return false, nil
		}
		return false, nil
	}
	if done.Load() != size {
		return false, nil
	}
	if err := dst.Truncate(0); err != nil {
		return true, err
	}
	if _, err := dst.Seek(0, io.SeekStart); err != nil {
		return true, err
	}
	var written int64
	for _, p := range parts {
		partFile, err := os.Open(p.path)
		if err != nil {
			return true, err
		}
		n, copyErr := io.Copy(dst, partFile)
		closeErr := partFile.Close()
		written += n
		if copyErr != nil {
			return true, copyErr
		}
		if closeErr != nil {
			return true, closeErr
		}
	}
	if written != size {
		return true, errors.New(errMsgResourceLengthMismatch)
	}
	if err := dst.Sync(); err != nil {
		return true, err
	}
	if _, err := dst.Seek(0, io.SeekStart); err != nil {
		return true, err
	}
	sourceMu.Lock()
	t.Source = source
	sourceMu.Unlock()
	if etag := validator.get(); strings.HasPrefix(etag, doubleQuote) && !strings.HasPrefix(etag, weakETagPrefix) {
		t.Validator = etag
	}
	t.Committed = size
	t.Transferred = size
	t.Error = ""
	if progress != nil {
		snapshot := *t
		snapshot.State = StateDownloading
		progress(snapshot)
	}
	return true, nil
}

func (e *Engine) downloadSegment(ctx context.Context, t *Task, policy network.AssetPolicy, start, end int64, path string, validator *segmentValidator, done *atomic.Int64) (string, error) {
	reqCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	req, err := http.NewRequestWithContext(reqCtx, http.MethodGet, t.Resource.URL, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set(headerAcceptEncoding, identityEncoding)
	req.Header.Set(headerRange, fmt.Sprintf("bytes=%d-%d", start, end))
	res, source, err := e.openAsset(req, policy)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	if res.StatusCode == http.StatusOK {
		return "", errSegmentsUnsupported
	}
	if res.StatusCode != http.StatusPartialContent {
		return "", errSegmentsUnsupported
	}
	if enc := res.Header.Get(headerContentEncoding); enc != "" && enc != identityEncoding {
		return "", errors.New(errMsgEncodedDownloadResponseRefused)
	}
	var gotStart, gotEnd, total int64
	if n, scanErr := fmt.Sscanf(res.Header.Get(headerContentRange), contentRangeFormat, &gotStart, &gotEnd, &total); scanErr != nil || n != contentRangeFields || gotStart != start || gotEnd != end || total != t.Resource.Size {
		return "", errSegmentsUnsupported
	}
	if res.ContentLength >= 0 && res.ContentLength != end-start+1 {
		return "", errSegmentsUnsupported
	}
	if err := validator.accept(res.Header.Get(headerETag)); err != nil {
		return "", err
	}
	out, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, privateFileMode)
	if err != nil {
		return "", err
	}
	defer out.Close()
	buffer := make([]byte, transferBufferKiB<<kibShift)
	var written int64
	idle := time.AfterFunc(idleSeconds*time.Second, cancel)
	defer idle.Stop()
	for {
		limit := e.bandwidth.current.Load()
		chunk := buffer
		if limit != nil {
			chunk = buffer[:limit.limiter.Burst()]
		}
		n, readErr := res.Body.Read(chunk)
		if n > 0 {
			idle.Reset(idleSeconds * time.Second)
			if limit != nil {
				if err := limit.wait(reqCtx, n); err != nil {
					return source, err
				}
			}
			if _, err := out.Write(chunk[:n]); err != nil {
				return source, err
			}
			written += int64(n)
			done.Add(int64(n))
		}
		if readErr == io.EOF {
			break
		}
		if readErr != nil {
			return source, readErr
		}
		if reqCtx.Err() != nil {
			return source, reqCtx.Err()
		}
	}
	if written != end-start+1 {
		return source, errSegmentsUnsupported
	}
	if err := out.Sync(); err != nil {
		return source, err
	}
	return source, nil
}
