package com.githubdownloader.android;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Binder endpoint for the UI process. The Go core, maintenance service and
 * widget all live in :core so swiping the UI task cannot kill background work.
 */
public class CoreService extends Service {
    static final int MSG_CALL = 1;
    static final int MSG_RESULT = 2;
    static final int MSG_SUBSCRIBE = 3;
    static final int MSG_EVENT = 4;

    private static final Set<String> SLOW_METHODS = new HashSet<>(Arrays.asList(
            "query.release", "library.check", "downloads.run", "diagnostics.run", "diagnostics.check",
            "stars.start", "stars.more", "stars.import", "update.check", "update.download",
            "hosts.refresh", "hosts.override", "hosts.clear_override", "hosts.local.start",
            "hosts.local.clear", "hosts.check_network", "relays.probe",
            "account.connect", "account.token", "account.accept", "library.add",
            "subscription.check", "catalog.add", "catalog.add_app",
            "releases.list", "readme.get", "backup.apply", "backup.webdav_test",
            "backup.webdav_upload", "backup.webdav_download"));

    private final ExecutorService fastExecutor = Executors.newSingleThreadExecutor();
    private final ExecutorService slowExecutor = Executors.newCachedThreadPool();
    private final CopyOnWriteArrayList<Messenger> clients = new CopyOnWriteArrayList<>();
    private final Messenger inbound = new Messenger(new Handler(Looper.getMainLooper(), this::handleMessage));
    private ConnectivityManager.NetworkCallback networkCallback;

    static void start(Context context) {
        try {
            context.getApplicationContext().startService(new Intent(context.getApplicationContext(), CoreService.class));
        } catch (Throwable ignored) {
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        CoreRuntime.setEventSink(this::onCoreEvent);
        fastExecutor.execute(() -> {
            try {
                CoreRuntime.ensureStarted(this);
                DownloadService.syncTasks(this, CoreRuntime.call(this, "downloads.list", "{}"));
            } catch (Throwable ignored) {
            }
        });
        registerNetworkCallback();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        fastExecutor.execute(() -> {
            try {
                CoreRuntime.ensureStarted(this);
            } catch (Throwable ignored) {
            }
        });
        MaintenanceService.startIfEnabled(this);
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return inbound.getBinder();
    }

    @Override
    public void onDestroy() {
        unregisterNetworkCallback();
        fastExecutor.shutdownNow();
        slowExecutor.shutdownNow();
        super.onDestroy();
    }

    private boolean handleMessage(Message msg) {
        if (msg.what == MSG_SUBSCRIBE) {
            if (msg.replyTo != null && !clients.contains(msg.replyTo)) {
                clients.add(msg.replyTo);
            }
            return true;
        }
        if (msg.what == MSG_CALL) {
            Bundle data = msg.getData();
            String method = data == null ? "" : data.getString("method", "");
            String args = data == null ? "" : data.getString("args", "");
            int id = msg.arg1;
            Messenger replyTo = msg.replyTo;
            ExecutorService pool = SLOW_METHODS.contains(method) ? slowExecutor : fastExecutor;
            if ("downloads.run".equals(method)) {
                DownloadService.start(this);
            }
            pool.execute(() -> sendResult(replyTo, id, method, args));
            return true;
        }
        return false;
    }

    private void sendResult(Messenger replyTo, int id, String method, String args) {
        if (replyTo == null) {
            return;
        }
        try {
            String result = CoreRuntime.call(this, method, args);
            reply(replyTo, id, true, result);
        } catch (Throwable t) {
            String message = t.getMessage() == null ? t.toString() : t.getMessage();
            reply(replyTo, id, false, message);
        }
    }

    private static void reply(Messenger target, int id, boolean ok, String payload) {
        Message result = Message.obtain(null, MSG_RESULT);
        result.arg1 = id;
        result.arg2 = ok ? 1 : 0;
        Bundle data = new Bundle();
        data.putString("payload", payload == null ? "" : payload);
        result.setData(data);
        try {
            target.send(result);
        } catch (RemoteException ignored) {
        }
    }

    private void onCoreEvent(String kind, String payload) {
        if ("task".equals(kind)) {
            DownloadService.handleTask(this, payload);
        } else if ("export".equals(kind)) {
            if (!DownloadService.handleExport(this, payload)) {
                broadcastEvent("notice", notice("保存到系统下载目录失败"));
            }
        }
        broadcastEvent(kind, payload);
    }

    private static String notice(String message) {
        try {
            return new JSONObject().put("message", message).toString();
        } catch (Exception e) {
            return "{\"message\":\"error\"}";
        }
    }

    private void broadcastEvent(String kind, String payload) {
        List<Messenger> dead = new ArrayList<>();
        for (Messenger client : clients) {
            Message msg = Message.obtain(null, MSG_EVENT);
            Bundle data = new Bundle();
            data.putString("kind", kind);
            data.putString("payload", payload);
            msg.setData(data);
            try {
                client.send(msg);
            } catch (RemoteException e) {
                dead.add(client);
            }
        }
        if (!dead.isEmpty()) {
            clients.removeAll(dead);
        }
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
                    slowExecutor.execute(() -> {
                        try {
                            CoreRuntime.call(CoreService.this, "hosts.check_network", "{}");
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
}
