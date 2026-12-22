package com.githubdownloader.android;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import com.githubdownloader.android.mobile.Callback;
import com.githubdownloader.android.mobile.Mobile;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

public class MainActivity extends Activity {
    private static final int NOTIFICATION_PERMISSION_REQUEST = 1001;
    private static final int BACKUP_IMPORT_REQUEST = 1002;
    private static final int MAX_BACKUP_BYTES = 5 * 1024 * 1024;
    private static final String BACKGROUND_COLOR = "#FAF8FF";
    private static final String JS_BRIDGE_NAME = "AndroidHost";
    private static final String EXPORTED_PREFS = "exported_downloads";
    private static final int EXPORTED_HISTORY_LIMIT = 200;
    private static final Set<String> SLOW_METHODS = new HashSet<>(Arrays.asList(
            "query.release", "library.check", "downloads.run", "diagnostics.run", "diagnostics.check",
            "stars.start", "stars.more", "stars.import", "update.check", "update.download",
            "hosts.refresh", "hosts.override", "hosts.clear_override", "hosts.local.start",
            "hosts.local.clear", "hosts.check_network", "relays.probe",
            "account.connect", "account.token", "account.accept", "library.add",
            "subscription.check", "catalog.add", "catalog.add_app",
            "releases.list", "readme.get", "backup.apply", "backup.webdav_test",
            "backup.webdav_upload", "backup.webdav_download"));
    private static final Set<String> ACTIVE_STATES = new HashSet<>(Arrays.asList(
            "Queued", "Resolving", "Downloading", "Verifying", "Finalizing"));
    static final Map<String, String> ACTIVE_TASKS = new ConcurrentHashMap<>();
    static final Map<String, Integer> ACTIVE_PERCENT = new ConcurrentHashMap<>();

    private WebView webView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService fastExecutor = Executors.newSingleThreadExecutor();
    private final ExecutorService slowExecutor = Executors.newCachedThreadPool();
    private final AtomicInteger sequence = new AtomicInteger();
    private String coreError = "";
    private KeystoreStore keystore;
    private int pendingImportId = 0;
    private ConnectivityManager.NetworkCallback networkCallback;
    private boolean keyboardOpen = false;

    private static final String OAUTH_SERVICE = "oauth";
    private static final String OAUTH_ID_KEY = "client_id";
    private static final String OAUTH_SECRET_KEY = "client_secret";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestNotificationPermission();
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor(BACKGROUND_COLOR));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor(BACKGROUND_COLOR));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        // Local assets are versioned by APK; never serve a stale cached app.js.
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        webView.clearCache(true);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        webView.setWebViewClient(new WebViewClient());
        webView.addJavascriptInterface(new Bridge(), JS_BRIDGE_NAME);
        root.addView(webView, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int left;
            int top;
            int right;
            int bottom;
            boolean imeVisible;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                left = bars.left;
                top = bars.top;
                right = bars.right;
                bottom = bars.bottom;
                imeVisible = insets.isVisible(WindowInsets.Type.ime());
            } else {
                left = insets.getSystemWindowInsetLeft();
                top = insets.getSystemWindowInsetTop();
                right = insets.getSystemWindowInsetRight();
                bottom = insets.getSystemWindowInsetBottom();
                android.graphics.Rect frame = new android.graphics.Rect();
                view.getWindowVisibleDisplayFrame(frame);
                int screenHeight = view.getRootView().getHeight();
                imeVisible = screenHeight > 0 && screenHeight - frame.bottom > screenHeight / 5;
            }
            view.setPadding(left, top, right, bottom);
            if (imeVisible != keyboardOpen) {
                keyboardOpen = imeVisible;
                webView.evaluateJavascript("window.__setKeyboardOpen && window.__setKeyboardOpen(" + imeVisible + ")", null);
            }
            return insets;
        });
        setContentView(root);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        root.requestApplyInsets();
        keystore = new KeystoreStore(this);
        Mobile.setPlatform(new AndroidPlatform(this));
        MaintenanceJobService.schedule(this);
        startCore();
        registerNetworkCallback();
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    private void registerNetworkCallback() {
        try {
            ConnectivityManager manager = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (manager == null) {
                return;
            }
            networkCallback = new ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(Network network) {
                    if (!coreError.isEmpty()) {
                        return;
                    }
                    fastExecutor.execute(() -> {
                        try {
                            Mobile.call("hosts.check_network", "{}");
                        } catch (Throwable ignored) {
                        }
                    });
                }
            };
            manager.registerDefaultNetworkCallback(networkCallback);
        } catch (Throwable ignored) {
            networkCallback = null;
        }
    }

    private void unregisterNetworkCallback() {
        ConnectivityManager.NetworkCallback callback = networkCallback;
        networkCallback = null;
        if (callback == null) {
            return;
        }
        try {
            ConnectivityManager manager = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (manager != null) {
                manager.unregisterNetworkCallback(callback);
            }
        } catch (Throwable ignored) {
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION_REQUEST);
        }
    }

    private void startCore() {
        String version = "0.0.0";
        try {
            String name = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            if (name != null && !name.isEmpty()) {
                version = name;
            }
        } catch (Exception ignored) {
        }
        try {
            String clientId = keystore.get(OAUTH_SERVICE, OAUTH_ID_KEY);
            String clientSecret = keystore.get(OAUTH_SERVICE, OAUTH_SECRET_KEY);
            Mobile.setOAuthApp(clientId == null ? "" : clientId, clientSecret == null ? "" : clientSecret);
            Mobile.start(new Callback() {
                @Override
                public void onEvent(String kind, String payload) {
                    handleEvent(kind == null ? "" : kind, payload == null ? "" : payload);
                }
            }, getFilesDir().getAbsolutePath(), version);
        } catch (Throwable t) {
            coreError = t.getMessage() == null ? t.toString() : t.getMessage();
        }
    }

    private void handleEvent(String kind, String payload) {
        if ("task".equals(kind)) {
            handleTaskEvent(payload);
        } else if ("export".equals(kind)) {
            handleExportEvent(payload);
        }
        pushEvent(kind, payload);
    }

    private void handleTaskEvent(String payload) {
        try {
            JSONObject json = new JSONObject(payload);
            JSONArray list = json.optJSONArray("list");
            if (list != null) {
                ACTIVE_TASKS.clear();
                ACTIVE_PERCENT.clear();
                for (int i = 0; i < list.length(); i++) {
                    JSONObject item = list.optJSONObject(i);
                    if (item == null) {
                        continue;
                    }
                    String itemId = item.optString("id", "");
                    String itemState = item.optString("state", "");
                    if (!itemId.isEmpty() && ACTIVE_STATES.contains(itemState)) {
                        ACTIVE_TASKS.put(itemId, item.optString("name", "download"));
                        ACTIVE_PERCENT.put(itemId, percentOf(item));
                    }
                }
                updateDownloadNotification();
                return;
            }
            String id = json.optString("id", "");
            String state = json.optString("state", "");
            String name = json.optString("name", "download");
            if (id.isEmpty() || state.isEmpty()) {
                return;
            }
            if (ACTIVE_STATES.contains(state)) {
                ACTIVE_TASKS.put(id, name);
                ACTIVE_PERCENT.put(id, percentOf(json));
                updateDownloadNotification();
            } else {
                ACTIVE_TASKS.remove(id);
                ACTIVE_PERCENT.remove(id);
                updateDownloadNotification();
            }
        } catch (Exception ignored) {
        }
    }

    private void updateDownloadNotification() {
        if (ACTIVE_TASKS.isEmpty()) {
            if (!MaintenanceJobService.isRunning()) {
                DownloadService.stop(getApplicationContext());
            }
            return;
        }
        String first = ACTIVE_TASKS.values().iterator().next();
        String firstId = ACTIVE_TASKS.keySet().iterator().next();
        Integer percent = ACTIVE_PERCENT.get(firstId);
        String title = getString(R.string.app_name) + " · " + ACTIVE_TASKS.size() + " 个任务";
        String text = percent != null && percent >= 0 ? first + " · " + percent + "%" : first;
        DownloadService.update(getApplicationContext(), title, text, percent == null ? -1 : percent);
    }

    private int percentOf(JSONObject json) {
        long size = json.optLong("size", -1);
        long committed = json.optLong("committed", 0);
        if (size <= 0) {
            return -1;
        }
        long value = committed * 100 / size;
        if (value < 0) {
            return 0;
        }
        return (int) Math.min(100, value);
    }

    private void handleExportEvent(String payload) {
        try {
            JSONObject json = new JSONObject(payload);
            String id = json.optString("id", "");
            String name = json.optString("name", "download");
            String path = json.optString("path", "");
            String mime = json.optString("mime", "application/octet-stream");
            if (id.isEmpty() || path.isEmpty() || !claimExport(id)) {
                return;
            }
            boolean ok = StorageExporter.export(getApplicationContext(), path, name, mime);
            if (!ok) {
                releaseExport(id);
                pushEvent("notice", noticeJson("保存到系统下载目录失败"));
            } else {
                new java.io.File(path).delete();
            }
        } catch (Exception e) {
            pushEvent("notice", noticeJson("保存到系统下载目录失败"));
        }
    }

    private static String noticeJson(String message) {
        try {
            return new JSONObject().put("message", message).toString();
        } catch (Exception e) {
            return "{\"message\":\"error\"}";
        }
    }

    private boolean claimExport(String id) {
        SharedPreferences prefs = getSharedPreferences(EXPORTED_PREFS, MODE_PRIVATE);
        Set<String> ids = new HashSet<>(prefs.getStringSet(EXPORTED_PREFS, new HashSet<>()));
        if (!ids.add(id)) {
            return false;
        }
        if (ids.size() > EXPORTED_HISTORY_LIMIT) {
            String oldest = ids.iterator().next();
            ids.remove(oldest);
        }
        prefs.edit().putStringSet(EXPORTED_PREFS, ids).apply();
        return true;
    }

    private void releaseExport(String id) {
        SharedPreferences prefs = getSharedPreferences(EXPORTED_PREFS, MODE_PRIVATE);
        Set<String> ids = new HashSet<>(prefs.getStringSet(EXPORTED_PREFS, new HashSet<>()));
        ids.remove(id);
        prefs.edit().putStringSet(EXPORTED_PREFS, ids).apply();
    }

    private void pushEvent(String kind, String payload) {
        mainHandler.post(() -> {
            if (webView == null) {
                return;
            }
            String js = "window.__nativeEvent && window.__nativeEvent(" + JSONObject.quote(kind) + "," + JSONObject.quote(payload) + ")";
            webView.evaluateJavascript(js, null);
        });
    }

    private void deliver(int id, boolean ok, String payload) {
        mainHandler.post(() -> {
            if (webView == null) {
                return;
            }
            String js = "window.__nativeResult && window.__nativeResult(" + id + "," + (ok ? "true" : "false") + "," + JSONObject.quote(payload) + ")";
            webView.evaluateJavascript(js, null);
        });
    }

    private void saveBackupLocal(int id, String payload) {
        mainHandler.post(() -> {
            String name = "github-downloader-backup.json";
            String content = null;
            try {
                JSONObject json = new JSONObject(payload);
                name = json.optString("name", name);
                content = json.optString("content", "");
            } catch (Exception ignored) {
            }
            boolean ok = content != null && StorageExporter.exportText(getApplicationContext(), name, content, "application/json");
            deliver(id, ok, ok ? "{}" : "save_failed");
        });
    }

    private void pickBackupLocal(int id) {
        mainHandler.post(() -> {
            if (pendingImportId != 0) {
                int previous = pendingImportId;
                pendingImportId = 0;
                deliver(previous, true, "{}");
            }
            try {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                pendingImportId = id;
                startActivityForResult(intent, BACKUP_IMPORT_REQUEST);
            } catch (Exception e) {
                pendingImportId = 0;
                deliver(id, false, "picker_unavailable");
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != BACKUP_IMPORT_REQUEST) {
            return;
        }
        final int id = pendingImportId;
        pendingImportId = 0;
        if (id == 0) {
            return;
        }
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            deliver(id, true, "{}");
            return;
        }
        final Uri uri = data.getData();
        slowExecutor.execute(() -> {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                if (in == null) {
                    deliver(id, false, "read_failed");
                    return;
                }
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int total = 0;
                int read;
                while ((read = in.read(buffer)) != -1) {
                    total += read;
                    if (total > MAX_BACKUP_BYTES) {
                        deliver(id, false, "backup_too_large");
                        return;
                    }
                    out.write(buffer, 0, read);
                }
                String text = new String(out.toByteArray(), StandardCharsets.UTF_8);
                String wrapped = new JSONObject().put("content", text).toString();
                deliver(id, true, wrapped);
            } catch (Exception e) {
                deliver(id, false, "read_failed");
            }
        });
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript("window.__nativeBack ? window.__nativeBack() : false", value -> {
            if (value == null || "false".equals(value) || "null".equals(value)) {
                finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        unregisterNetworkCallback();
        if (webView != null) {
            webView.removeJavascriptInterface(JS_BRIDGE_NAME);
            webView.destroy();
            webView = null;
        }
        if (ACTIVE_TASKS.isEmpty()) {
            fastExecutor.shutdownNow();
            slowExecutor.shutdownNow();
            try {
                Mobile.shutdown();
            } catch (Throwable ignored) {
            }
        }
        super.onDestroy();
    }

    private String oauthStatusJson() {
        String clientId = keystore.get(OAUTH_SERVICE, OAUTH_ID_KEY);
        String clientSecret = keystore.get(OAUTH_SERVICE, OAUTH_SECRET_KEY);
        boolean configured = clientId != null && !clientId.isEmpty() && clientSecret != null && !clientSecret.isEmpty();
        try {
            return new JSONObject().put("configured", configured).put("client_id", configured ? clientId : "").toString();
        } catch (Exception e) {
            return "{\"configured\":false,\"client_id\":\"\"}";
        }
    }

    private static boolean validOAuthValue(String value) {
        if (value == null || value.isEmpty() || value.length() > 200) {
            return false;
        }
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c <= 0x20 || c >= 0x7f) {
                return false;
            }
        }
        return true;
    }

    private void saveOAuth(int id, String payload) {
        try {
            if (!ACTIVE_TASKS.isEmpty()) {
                deliver(id, false, "active_downloads");
                return;
            }
            JSONObject json = new JSONObject(payload);
            if (json.optBoolean("clear", false)) {
                keystore.delete(OAUTH_SERVICE, OAUTH_ID_KEY);
                keystore.delete(OAUTH_SERVICE, OAUTH_SECRET_KEY);
                deliver(id, true, "{}");
                mainHandler.postDelayed(() -> {
                    if (!isFinishing() && !isDestroyed()) {
                        recreate();
                    }
                }, 600);
                return;
            }
            String clientId = json.optString("client_id", "").trim();
            String clientSecret = json.optString("client_secret", "").trim();
            if (!validOAuthValue(clientId) || !validOAuthValue(clientSecret)) {
                deliver(id, false, "invalid_oauth_app");
                return;
            }
            if (!keystore.set(OAUTH_SERVICE, OAUTH_ID_KEY, clientId)
                    || !keystore.set(OAUTH_SERVICE, OAUTH_SECRET_KEY, clientSecret)) {
                keystore.delete(OAUTH_SERVICE, OAUTH_ID_KEY);
                keystore.delete(OAUTH_SERVICE, OAUTH_SECRET_KEY);
                deliver(id, false, "keystore_write_failed");
                return;
            }
            deliver(id, true, "{}");
            mainHandler.postDelayed(() -> {
                if (!isFinishing() && !isDestroyed()) {
                    recreate();
                }
            }, 600);
        } catch (Exception e) {
            deliver(id, false, "invalid_oauth_app");
        }
    }

    private final class Bridge {
        @JavascriptInterface
        public int call(String method, String args) {
            int id = sequence.incrementAndGet();
            final String name = method == null ? "" : method;
            final String payload = args == null ? "" : args;
            if ("oauth.status".equals(name)) {
                deliver(id, true, oauthStatusJson());
                return id;
            }
            if ("oauth.save".equals(name)) {
                saveOAuth(id, payload);
                return id;
            }
            if ("backup.save_local".equals(name)) {
                saveBackupLocal(id, payload);
                return id;
            }
            if ("backup.pick_local".equals(name)) {
                pickBackupLocal(id);
                return id;
            }
            if (!coreError.isEmpty() && !"app.exit".equals(name)) {
                deliver(id, false, coreError);
                return id;
            }
            if ("app.exit".equals(name)) {
                mainHandler.post(MainActivity.this::finish);
                deliver(id, true, "{}");
                return id;
            }
            if ("update.install".equals(name)) {
                mainHandler.post(() -> {
                    String path = "";
                    try {
                        path = new JSONObject(payload).optString("path", "");
                    } catch (Exception ignored) {
                    }
                    boolean started = UpdateInstaller.install(MainActivity.this, path);
                    if (!started) {
                        Toast.makeText(MainActivity.this, "请允许安装未知应用后重试", Toast.LENGTH_LONG).show();
                    }
                    deliver(id, started, started ? "{}" : "install permission required");
                });
                return id;
            }
            if ("downloads.run".equals(name)) {
                DownloadService.start(getApplicationContext());
            }
            ExecutorService pool = SLOW_METHODS.contains(name) ? slowExecutor : fastExecutor;
            pool.execute(() -> {
                try {
                    String result = Mobile.call(name, payload);
                    deliver(id, true, result);
                } catch (Throwable t) {
                    String message = t.getMessage() == null ? t.toString() : t.getMessage();
                    deliver(id, false, message);
                }
            });
            return id;
        }
    }
}
