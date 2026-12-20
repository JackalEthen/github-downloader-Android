package com.lifei6671.githubdownloader;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;

import java.io.File;

final class UpdateInstaller {
    private static final String MIME_APK = "application/vnd.android.package-archive";
    private static final String EXT_APK = ".apk";

    private UpdateInstaller() {
    }

    static boolean install(Activity activity, String path) {
        if (path == null || path.isEmpty()) {
            return false;
        }
        File file = new File(path);
        if (!file.isFile() || !file.getName().toLowerCase().endsWith(EXT_APK)) {
            return false;
        }
        if (!activity.getPackageManager().canRequestPackageInstalls()) {
            Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + activity.getPackageName()));
            activity.startActivity(settings);
            return false;
        }
        Uri uri = ApkProvider.uriFor(activity, file);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, MIME_APK);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        activity.startActivity(intent);
        return true;
    }
}
