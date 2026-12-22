package com.githubdownloader.android;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

final class StorageExporter {
    private static final String RELATIVE_PATH = Environment.DIRECTORY_DOWNLOADS + "/GitHub Downloader";
    private static final String DEFAULT_NAME = "download";
    private static final String DEFAULT_MIME = "application/octet-stream";
    private static final String INVALID_NAME_CHARS = "\\\\/:*?\"<>|";
    private static final int BUFFER_BYTES = 128 * 1024;

    private StorageExporter() {
    }

    static boolean export(Context context, String path, String name, String mime) {
        File source = new File(path);
        if (!source.isFile()) {
            return false;
        }
        try (InputStream in = new FileInputStream(source)) {
            return write(context, name, mime, in);
        } catch (IOException e) {
            return false;
        }
    }

    static boolean exportText(Context context, String name, String content, String mime) {
        if (content == null) {
            return false;
        }
        return write(context, name, mime, new ByteArrayInputStream(content.getBytes(StandardCharsets.UTF_8)));
    }

    private static boolean write(Context context, String name, String mime, InputStream in) {
        ContentResolver resolver = context.getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, sanitize(name));
        values.put(MediaStore.MediaColumns.MIME_TYPE, mime == null || mime.isEmpty() ? DEFAULT_MIME : mime);
        values.put(MediaStore.MediaColumns.RELATIVE_PATH, RELATIVE_PATH);
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = null;
        try {
            uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) {
                return false;
            }
            try (InputStream source = in; OutputStream out = resolver.openOutputStream(uri)) {
                if (out == null) {
                    throw new IOException("no output stream");
                }
                byte[] buffer = new byte[BUFFER_BYTES];
                int read;
                while ((read = source.read(buffer)) > 0) {
                    out.write(buffer, 0, read);
                }
                out.flush();
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            resolver.update(uri, done, null, null);
            return true;
        } catch (Exception e) {
            if (uri != null) {
                try {
                    resolver.delete(uri, null, null);
                } catch (Exception ignored) {
                }
            }
            return false;
        }
    }

    private static String sanitize(String name) {
        if (name == null || name.trim().isEmpty()) {
            return DEFAULT_NAME;
        }
        String cleaned = name.trim();
        for (int i = 0; i < INVALID_NAME_CHARS.length(); i++) {
            cleaned = cleaned.replace(INVALID_NAME_CHARS.charAt(i), '_');
        }
        cleaned = cleaned.replace("..", "_");
        return cleaned.isEmpty() ? DEFAULT_NAME : cleaned;
    }
}
