package com.githubdownloader.android;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;

import com.githubdownloader.android.mobile.Platform;

final class AndroidPlatform implements Platform {
    private final Context context;
    private final KeystoreStore store;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    AndroidPlatform(Context context) {
        this.context = context.getApplicationContext();
        this.store = new KeystoreStore(this.context);
    }

    @Override
    public void openURL(String url) throws Exception {
        if (url == null || url.isEmpty()) {
            throw new Exception("empty url");
        }
        mainHandler.post(() -> {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
            } catch (Exception ignored) {
            }
        });
    }

    @Override
    public String vaultGet(String service, String key) {
        String value = store.get(service, key);
        return value == null ? "" : value;
    }

    @Override
    public void vaultSet(String service, String key, String value) throws Exception {
        if (!store.set(service, key, value)) {
            throw new Exception("keystore write failed");
        }
    }

    @Override
    public void vaultDelete(String service, String key) {
        store.delete(service, key);
    }
}
