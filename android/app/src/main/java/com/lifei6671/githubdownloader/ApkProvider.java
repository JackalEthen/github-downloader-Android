package com.lifei6671.githubdownloader;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;

public class ApkProvider extends ContentProvider {
    private static final String MIME_APK = "application/vnd.android.package-archive";
    private static final String UPDATES_DIR = "updates";

    static Uri uriFor(Context context, File file) {
        return new Uri.Builder()
                .scheme("content")
                .authority(context.getPackageName() + ".apk")
                .appendPath(file.getName())
                .build();
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) {
        File file = resolve(uri);
        if (file == null) {
            return null;
        }
        try {
            return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
        } catch (Exception e) {
            return null;
        }
    }

    private File resolve(Uri uri) {
        if (getContext() == null) {
            return null;
        }
        String name = uri.getLastPathSegment();
        if (name == null || name.isEmpty() || name.contains("/") || name.contains("..")) {
            return null;
        }
        File dir = new File(getContext().getFilesDir(), UPDATES_DIR);
        File candidate = new File(dir, name);
        try {
            String root = dir.getCanonicalPath();
            String path = candidate.getCanonicalPath();
            if (!path.startsWith(root + File.separator) || !candidate.isFile()) {
                return null;
            }
        } catch (Exception e) {
            return null;
        }
        return candidate;
    }

    @Override
    public String getType(Uri uri) {
        return MIME_APK;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        return null;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
