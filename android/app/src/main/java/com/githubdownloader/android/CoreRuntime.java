package com.githubdownloader.android;

import android.content.Context;

import com.githubdownloader.android.mobile.Callback;
import com.githubdownloader.android.mobile.Mobile;

import org.json.JSONObject;

/**
 * Process-local owner of the single Go core instance. Always runs in :core.
 */
final class CoreRuntime {
    interface EventSink {
        void onEvent(String kind, String payload);
    }

    private static final Object LOCK = new Object();
    private static Context context;
    private static boolean started;
    private static EventSink sink;

    private CoreRuntime() {
    }

    static void setEventSink(EventSink value) {
        sink = value;
    }

    static void ensureStarted(Context ctx) throws Exception {
        synchronized (LOCK) {
            context = ctx.getApplicationContext();
            if (started) {
                return;
            }
            startLocked();
        }
    }

    private static void startLocked() throws Exception {
        Mobile.setPlatform(new AndroidPlatform(context));
        String clientId = "";
        String clientSecret = "";
        try {
            KeystoreStore keystore = new KeystoreStore(context);
            clientId = keystore.get("oauth", "client_id");
            clientSecret = keystore.get("oauth", "client_secret");
        } catch (Throwable ignored) {
        }
        Mobile.setOAuthApp(clientId == null ? "" : clientId, clientSecret == null ? "" : clientSecret);
        started = true;
        try {
            Mobile.start(new Callback() {
                @Override
                public void onEvent(String kind, String payload) {
                    EventSink current = sink;
                    if (current != null) {
                        current.onEvent(kind == null ? "" : kind, payload == null ? "" : payload);
                    }
                }
            }, context.getFilesDir().getAbsolutePath(), versionName(context));
        } catch (Throwable t) {
            started = false;
            throw new Exception(t.getMessage() == null ? t.toString() : t.getMessage(), t);
        }
    }

    static void restart(Context ctx) throws Exception {
        synchronized (LOCK) {
            context = ctx.getApplicationContext();
            try {
                Mobile.shutdown();
            } catch (Throwable ignored) {
            }
            started = false;
            startLocked();
        }
    }

    static String call(Context ctx, String method, String args) throws Exception {
        context = ctx.getApplicationContext();
        switch (method) {
            case "oauth.status":
                return oauthStatusJson();
            case "oauth.save":
                if (DownloadService.hasActive()) {
                    throw new Exception("active_downloads");
                }
                return saveOAuth(args);
            case "maintenance.configure": {
                JSONObject json = new JSONObject(args.isEmpty() ? "{}" : args);
                MaintenanceService.configure(context,
                        json.optBoolean("auto", true),
                        json.optInt("check_hours", 12),
                        json.optBoolean("auto_app_update", true));
                return MaintenanceService.statusJson(context);
            }
            case "maintenance.status":
                return MaintenanceService.statusJson(context);
            case "maintenance.recents": {
                JSONObject json = new JSONObject(args.isEmpty() ? "{}" : args);
                MaintenanceService.setHideRecents(context, json.optBoolean("hide", MaintenanceService.hideRecents(context)));
                return MaintenanceService.statusJson(context);
            }
            default:
                ensureStarted(context);
                return Mobile.call(method, args);
        }
    }

    static boolean isStarted() {
        synchronized (LOCK) {
            return started;
        }
    }

    private static String oauthStatusJson() {
        String clientId = null;
        String clientSecret = null;
        try {
            KeystoreStore keystore = new KeystoreStore(context);
            clientId = keystore.get("oauth", "client_id");
            clientSecret = keystore.get("oauth", "client_secret");
        } catch (Throwable ignored) {
        }
        boolean configured = clientId != null && !clientId.isEmpty() && clientSecret != null && !clientSecret.isEmpty();
        try {
            return new JSONObject().put("configured", configured).put("client_id", configured ? clientId : "").toString();
        } catch (Exception e) {
            return "{\"configured\":false,\"client_id\":\"\"}";
        }
    }

    private static String saveOAuth(String payload) throws Exception {
        try {
            KeystoreStore keystore = new KeystoreStore(context);
            JSONObject json = new JSONObject(payload);
            if (json.optBoolean("clear", false)) {
                keystore.delete("oauth", "client_id");
                keystore.delete("oauth", "client_secret");
                restart(context);
                return "{}";
            }
            String clientId = json.optString("client_id", "").trim();
            String clientSecret = json.optString("client_secret", "").trim();
            if (!validOAuthValue(clientId) || !validOAuthValue(clientSecret)) {
                throw new Exception("invalid_oauth_app");
            }
            if (!keystore.set("oauth", "client_id", clientId)
                    || !keystore.set("oauth", "client_secret", clientSecret)) {
                keystore.delete("oauth", "client_id");
                keystore.delete("oauth", "client_secret");
                throw new Exception("keystore_write_failed");
            }
            restart(context);
            return "{}";
        } catch (Exception e) {
            String message = e.getMessage();
            if ("invalid_oauth_app".equals(message) || "keystore_write_failed".equals(message)) {
                throw e;
            }
            throw new Exception("invalid_oauth_app", e);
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

    private static String versionName(Context ctx) {
        try {
            String name = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName;
            return name == null || name.isEmpty() ? "0.0.0" : name;
        } catch (Throwable ignored) {
            return "0.0.0";
        }
    }
}
