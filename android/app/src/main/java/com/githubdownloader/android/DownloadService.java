package com.githubdownloader.android;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public class DownloadService extends Service {
    private static final String ACTION_UPDATE = "com.githubdownloader.android.action.UPDATE";
    private static final String EXTRA_TITLE = "title";
    private static final String EXTRA_TEXT = "text";
    private static final String EXTRA_PERCENT = "percent";
    private static final String CHANNEL_ID = "downloads";
    private static final int NOTIFICATION_ID = 1;
    private static final int REMINDER_ID = 2;
    private static final int PROGRESS_MAX = 100;
    private static final long REMINDER_DELAY_MS = 5L * 60L * 60L * 1000L + 30L * 60L * 1000L;
    private static final String EXPORTED_PREFS = "exported_downloads";
    private static final int EXPORTED_HISTORY_LIMIT = 200;
    private static final Set<String> ACTIVE_STATES = new HashSet<>(Arrays.asList(
            "Queued", "Resolving", "Downloading", "Verifying", "Finalizing"));
    private static final Map<String, String> ACTIVE_TASKS = new ConcurrentHashMap<>();
    private static final Map<String, Integer> ACTIVE_PERCENT = new ConcurrentHashMap<>();
    private static final Object TRACK_LOCK = new Object();
    private static volatile DownloadService active;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock wakeLock;
    private final Runnable reminder = new Runnable() {
        @Override
        public void run() {
            postReminder(getString(R.string.notification_reminder_title), getString(R.string.notification_reminder_text));
        }
    };

    static boolean hasActive() {
        return !ACTIVE_TASKS.isEmpty();
    }

    static void start(Context context) {
        if (active != null) {
            return;
        }
        dispatch(context, context.getString(R.string.notification_ready), "", -1);
    }

    static void handleTask(Context context, String payload) {
        Context app = context.getApplicationContext();
        synchronized (TRACK_LOCK) {
            try {
                JSONObject json = new JSONObject(payload);
                JSONArray list = json.optJSONArray("list");
                if (list != null) {
                    applyList(list);
                } else {
                    String id = json.optString("id", "");
                    String state = json.optString("state", "");
                    if (id.isEmpty() || state.isEmpty()) {
                        return;
                    }
                    if (ACTIVE_STATES.contains(state)) {
                        ACTIVE_TASKS.put(id, json.optString("name", "download"));
                        ACTIVE_PERCENT.put(id, percentOf(json));
                    } else {
                        ACTIVE_TASKS.remove(id);
                        ACTIVE_PERCENT.remove(id);
                    }
                }
                refreshNotification(app);
            } catch (Exception ignored) {
            }
        }
    }

    static void syncTasks(Context context, String raw) {
        Context app = context.getApplicationContext();
        synchronized (TRACK_LOCK) {
            try {
                applyList(new JSONArray(raw));
                refreshNotification(app);
            } catch (Exception ignored) {
            }
        }
    }

    static boolean handleExport(Context context, String payload) {
        Context app = context.getApplicationContext();
        try {
            JSONObject json = new JSONObject(payload);
            String id = json.optString("id", "");
            String name = json.optString("name", "download");
            String path = json.optString("path", "");
            String mime = json.optString("mime", "application/octet-stream");
            if (id.isEmpty() || path.isEmpty() || !claimExport(app, id)) {
                return true;
            }
            if (!StorageExporter.export(app, path, name, mime)) {
                releaseExport(app, id);
                return false;
            }
            new File(path).delete();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static void applyList(JSONArray list) {
        ACTIVE_TASKS.clear();
        ACTIVE_PERCENT.clear();
        for (int i = 0; i < list.length(); i++) {
            JSONObject item = list.optJSONObject(i);
            if (item == null) {
                continue;
            }
            String itemId = item.optString("id", "");
            if (!itemId.isEmpty() && ACTIVE_STATES.contains(item.optString("state", ""))) {
                ACTIVE_TASKS.put(itemId, item.optString("name", "download"));
                ACTIVE_PERCENT.put(itemId, percentOf(item));
            }
        }
    }

    private static int percentOf(JSONObject json) {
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

    private static void refreshNotification(Context app) {
        if (ACTIVE_TASKS.isEmpty()) {
            stop(app);
            return;
        }
        String first = ACTIVE_TASKS.values().iterator().next();
        String firstId = ACTIVE_TASKS.keySet().iterator().next();
        Integer percent = ACTIVE_PERCENT.get(firstId);
        String title = app.getString(R.string.app_name) + " · " + ACTIVE_TASKS.size() + " 个任务";
        String text = percent != null && percent >= 0 ? first + " · " + percent + "%" : first;
        int progress = percent == null ? -1 : percent;
        DownloadService service = active;
        if (service != null) {
            service.showProgress(title, text, progress);
        } else {
            dispatch(app, title, text, progress);
        }
    }

    private static void dispatch(Context context, String title, String text, int percent) {
        try {
            Context app = context.getApplicationContext();
            Intent intent = new Intent(app, DownloadService.class);
            intent.setAction(ACTION_UPDATE);
            intent.putExtra(EXTRA_TITLE, title);
            intent.putExtra(EXTRA_TEXT, text);
            intent.putExtra(EXTRA_PERCENT, percent);
            app.startForegroundService(intent);
        } catch (Throwable ignored) {
        }
    }

    private static void stop(Context context) {
        try {
            context.getApplicationContext().stopService(new Intent(context.getApplicationContext(), DownloadService.class));
        } catch (Throwable ignored) {
        }
    }

    private static boolean claimExport(Context app, String id) {
        SharedPreferences prefs = app.getSharedPreferences(EXPORTED_PREFS, Context.MODE_PRIVATE);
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

    private static void releaseExport(Context app, String id) {
        SharedPreferences prefs = app.getSharedPreferences(EXPORTED_PREFS, Context.MODE_PRIVATE);
        Set<String> ids = new HashSet<>(prefs.getStringSet(EXPORTED_PREFS, new HashSet<>()));
        ids.remove(id);
        prefs.edit().putStringSet(EXPORTED_PREFS, ids).apply();
    }

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            PowerManager power = getSystemService(PowerManager.class);
            if (power != null) {
                wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ghd:downloads");
                wakeLock.setReferenceCounted(false);
            }
        } catch (Throwable ignored) {
        }
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, getString(R.string.channel_downloads), NotificationManager.IMPORTANCE_LOW);
            channel.setShowBadge(false);
            manager.createNotificationChannel(channel);
        }
        handler.postDelayed(reminder, REMINDER_DELAY_MS);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        active = this;
        try {
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire();
            }
        } catch (Throwable ignored) {
        }
        String title = getString(R.string.notification_ready);
        String text = "";
        int percent = -1;
        if (intent != null) {
            String extraTitle = intent.getStringExtra(EXTRA_TITLE);
            String extraText = intent.getStringExtra(EXTRA_TEXT);
            if (extraTitle != null && !extraTitle.isEmpty()) {
                title = extraTitle;
            }
            if (extraText != null) {
                text = extraText;
            }
            percent = intent.getIntExtra(EXTRA_PERCENT, -1);
        }
        Notification notification = buildProgress(title, text, percent);
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        return START_NOT_STICKY;
    }

    private void showProgress(String title, String text, int percent) {
        try {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, buildProgress(title, text, percent));
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    public void onTimeout(int startId, int fgsType) {
        handler.removeCallbacks(reminder);
        postReminder(getString(R.string.notification_timeout_title), getString(R.string.notification_timeout_text));
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private Notification buildProgress(String title, String text, int percent) {
        Notification.Builder builder = new Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title)
                .setContentText(text)
                .setContentIntent(contentIntent())
                .setOngoing(true)
                .setShowWhen(false)
                .setOnlyAlertOnce(true);
        if (percent >= 0) {
            builder.setProgress(PROGRESS_MAX, Math.min(percent, PROGRESS_MAX), false);
        } else {
            builder.setProgress(PROGRESS_MAX, 0, true);
        }
        return builder.build();
    }

    private void postReminder(String title, String text) {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) {
            return;
        }
        Notification notification = new Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title)
                .setContentText(text)
                .setContentIntent(contentIntent())
                .setAutoCancel(true)
                .build();
        manager.notify(REMINDER_ID, notification);
    }

    private PendingIntent contentIntent() {
        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        if (active == this) {
            active = null;
        }
        handler.removeCallbacks(reminder);
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Throwable ignored) {
        }
        super.onDestroy();
    }
}
