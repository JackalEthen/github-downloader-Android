package com.githubdownloader.android;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.text.SimpleDateFormat;
import java.time.Instant;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

public class MaintenanceService extends Service {
    static final String ACTION_RUN = "com.githubdownloader.android.action.MAINTENANCE_RUN";
    static final String ACTION_REVIVE = "com.githubdownloader.android.action.MAINTENANCE_REVIVE";
    private static final String ACTION_WATCHDOG = "com.githubdownloader.android.action.MAINTENANCE_WATCHDOG";
    private static final String PREFS = "maintenance_state";
    private static final String KEY_AUTO = "auto";
    private static final String KEY_APP_UPDATE = "auto_app_update";
    private static final String KEY_HOURS = "check_hours";
    private static final String KEY_LAST_AT = "last_at";
    private static final String KEY_NEXT_AT = "next_at";
    private static final String KEY_HIDE_RECENTS = "hide_recents";
    private static final String CHANNEL_ID = "maintenance";
    private static final int NOTIFICATION_ID = 3;
    private static final int ALARM_REQUEST = 7420;
    private static final int REVIVE_REQUEST = 7421;
    private static final int WATCHDOG_REQUEST = 7422;
    private static final int UPDATE_REQUEST = 7412;
    private static final long REVIVE_DELAY_MS = 1_500L;
    private static final long DESTROY_REVIVE_DELAY_MS = 5_000L;
    private static final long WATCHDOG_INTERVAL_MS = 15L * 60L * 1000L;
    private static final long HEARTBEAT_MS = 30_000L;
    private static final long NOTIFICATION_REFRESH_MS = 60_000L;
    private static final int HEAVY_EVERY = 4;
    private static final long OVERDUE_DELAY_MS = 60_000L;
    private static final Object SCHEDULE_LOCK = new Object();
    private static final AtomicBoolean WORKING = new AtomicBoolean(false);
    private static volatile boolean serviceRunning;
    private static volatile MaintenanceService active;

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static int validHours(int hours) {
        return hours == 6 || hours == 12 || hours == 24 ? hours : 12;
    }

    static boolean isEnabled(Context context) {
        SharedPreferences p = prefs(context);
        return p.getBoolean(KEY_AUTO, true) || p.getBoolean(KEY_APP_UPDATE, true);
    }

    private static int hours(Context context) {
        return validHours(prefs(context).getInt(KEY_HOURS, 12));
    }

    private static long intervalMs(Context context) {
        return hours(context) * 60L * 60L * 1000L;
    }

    static long nextAt(Context context) {
        return prefs(context).getLong(KEY_NEXT_AT, 0L);
    }

    static boolean hideRecents(Context context) {
        return prefs(context).getBoolean(KEY_HIDE_RECENTS, true);
    }

    static void setHideRecents(Context context, boolean hide) {
        prefs(context).edit().putBoolean(KEY_HIDE_RECENTS, hide).apply();
        MaintenanceWidget.refresh(context);
    }

    static boolean isServiceRunning() {
        return serviceRunning;
    }

    static boolean isWorking() {
        return WORKING.get();
    }

    static boolean isDue(Context context) {
        long next = nextAt(context);
        return next > 0 && System.currentTimeMillis() >= next;
    }

    static void configure(Context context, boolean auto, int checkHours, boolean autoAppUpdate) {
        Context app = context.getApplicationContext();
        synchronized (SCHEDULE_LOCK) {
            boolean wasEnabled = isEnabled(app);
            int oldHours = hours(app);
            int cleanHours = validHours(checkHours);
            prefs(app).edit()
                    .putBoolean(KEY_AUTO, auto)
                    .putBoolean(KEY_APP_UPDATE, autoAppUpdate)
                    .putInt(KEY_HOURS, cleanHours)
                    .apply();
            boolean enabled = auto || autoAppUpdate;
            if (!enabled) {
                cancelAlarm(app);
                cancelReviveAlarm(app);
                cancelWatchdog(app);
                MaintenanceJobService.cancel(app);
                prefs(app).edit().putLong(KEY_NEXT_AT, 0L).apply();
                stop(app);
                MaintenanceWidget.refresh(app);
                return;
            }
            MaintenanceJobService.schedule(app);
            if (!wasEnabled || oldHours != cleanHours || nextAt(app) <= 0) {
                resetScheduleLocked(app);
            } else {
                ensureScheduledLocked(app);
            }
            armWatchdog(app);
            if (!serviceRunning) {
                start(app, ACTION_REVIVE);
            } else {
                refreshActiveNotification();
            }
            MaintenanceWidget.refresh(app);
        }
    }

    static String statusJson(Context context) {
        Context app = context.getApplicationContext();
        SharedPreferences p = prefs(app);
        boolean auto = p.getBoolean(KEY_AUTO, true);
        boolean appUpdate = p.getBoolean(KEY_APP_UPDATE, true);
        long last = p.getLong(KEY_LAST_AT, 0L);
        long next = p.getLong(KEY_NEXT_AT, 0L);
        boolean batteryIgnored = false;
        try {
            PowerManager power = app.getSystemService(PowerManager.class);
            batteryIgnored = power != null && power.isIgnoringBatteryOptimizations(app.getPackageName());
        } catch (Throwable ignored) {
        }
        boolean notifications = false;
        try {
            NotificationManager manager = app.getSystemService(NotificationManager.class);
            boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
                    || app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
            notifications = manager != null && manager.areNotificationsEnabled() && granted;
        } catch (Throwable ignored) {
        }
        try {
            return new JSONObject()
                    .put("enabled", auto || appUpdate)
                    .put("running", serviceRunning)
                    .put("auto", auto)
                    .put("auto_app_update", appUpdate)
                    .put("check_hours", hours(app))
                    .put("last_at", last > 0 ? Instant.ofEpochMilli(last).toString() : "")
                    .put("next_at", next > 0 ? Instant.ofEpochMilli(next).toString() : "")
                    .put("battery_ignored", batteryIgnored)
                    .put("notifications", notifications)
                    .put("widget", MaintenanceWidget.isPlaced(app))
                    .put("hide_recents", hideRecents(app))
                    .toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    static void startIfEnabled(Context context) {
        Context app = context.getApplicationContext();
        if (!isEnabled(app)) {
            cancelAlarm(app);
            cancelWatchdog(app);
            MaintenanceJobService.cancel(app);
            MaintenanceWidget.refresh(app);
            return;
        }
        MaintenanceJobService.schedule(app);
        ensureScheduled(app);
        armWatchdog(app);
        start(app, ACTION_REVIVE);
        MaintenanceWidget.refresh(app);
    }

    static boolean start(Context context, String action) {
        Context app = context.getApplicationContext();
        try {
            Intent intent = new Intent(app, MaintenanceService.class);
            if (action != null) {
                intent.setAction(action);
            }
            app.startForegroundService(intent);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    static void stop(Context context) {
        try {
            Context app = context.getApplicationContext();
            app.stopService(new Intent(app, MaintenanceService.class));
        } catch (Throwable ignored) {
        }
    }

    static void ensureScheduled(Context context) {
        synchronized (SCHEDULE_LOCK) {
            ensureScheduledLocked(context.getApplicationContext());
        }
    }

    private static void ensureScheduledLocked(Context app) {
        if (!isEnabled(app)) {
            return;
        }
        long now = System.currentTimeMillis();
        long next = nextAt(app);
        if (next <= 0) {
            resetScheduleLocked(app);
            return;
        }
        long delay = next - now;
        if (delay <= 0) {
            delay = OVERDUE_DELAY_MS;
            next = now + delay;
            prefs(app).edit().putLong(KEY_NEXT_AT, next).apply();
        }
        setRunAlarm(app, delay);
    }

    private static void resetScheduleLocked(Context app) {
        long interval = intervalMs(app);
        prefs(app).edit().putLong(KEY_NEXT_AT, System.currentTimeMillis() + interval).apply();
        setRunAlarm(app, interval);
    }

    private static void resetSchedule(Context context) {
        synchronized (SCHEDULE_LOCK) {
            resetScheduleLocked(context.getApplicationContext());
        }
    }

    private static PendingIntent runIntent(Context app) {
        Intent intent = new Intent(app, MaintenanceService.class).setAction(ACTION_RUN);
        return PendingIntent.getForegroundService(app, ALARM_REQUEST, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent reviveIntent(Context app) {
        Intent intent = new Intent(app, MaintenanceService.class).setAction(ACTION_REVIVE);
        return PendingIntent.getForegroundService(app, REVIVE_REQUEST, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent watchdogIntent(Context app) {
        Intent intent = new Intent(app, MaintenanceService.class).setAction(ACTION_WATCHDOG);
        return PendingIntent.getForegroundService(app, WATCHDOG_REQUEST, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void setWakeAlarm(AlarmManager manager, long triggerAtElapsed, PendingIntent pending) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && manager.canScheduleExactAlarms()) {
            manager.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAtElapsed, pending);
        } else {
            manager.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAtElapsed, pending);
        }
    }

    static void armWatchdog(Context context) {
        Context app = context.getApplicationContext();
        if (!isEnabled(app)) {
            cancelWatchdog(app);
            return;
        }
        AlarmManager manager = alarms(app);
        if (manager == null) {
            return;
        }
        try {
            PendingIntent pending = watchdogIntent(app);
            manager.cancel(pending);
            setWakeAlarm(manager, SystemClock.elapsedRealtime() + WATCHDOG_INTERVAL_MS, pending);
        } catch (Throwable ignored) {
        }
    }

    private static void cancelWatchdog(Context app) {
        AlarmManager manager = alarms(app);
        if (manager == null) {
            return;
        }
        try {
            manager.cancel(watchdogIntent(app));
        } catch (Throwable ignored) {
        }
    }

    private static AlarmManager alarms(Context app) {
        return (AlarmManager) app.getSystemService(Context.ALARM_SERVICE);
    }

    private static void setRunAlarm(Context app, long delayMs) {
        AlarmManager manager = alarms(app);
        if (manager == null) {
            return;
        }
        PendingIntent pending = runIntent(app);
        try {
            manager.cancel(pending);
            manager.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,
                    SystemClock.elapsedRealtime() + Math.max(delayMs, 1000L), pending);
        } catch (Throwable ignored) {
        }
    }

    private static void cancelAlarm(Context app) {
        AlarmManager manager = alarms(app);
        if (manager == null) {
            return;
        }
        try {
            manager.cancel(runIntent(app));
        } catch (Throwable ignored) {
        }
    }

    private static void setReviveAlarm(Context app, long delayMs) {
        AlarmManager manager = alarms(app);
        if (manager == null) {
            return;
        }
        try {
            PendingIntent pending = reviveIntent(app);
            manager.cancel(pending);
            setWakeAlarm(manager, SystemClock.elapsedRealtime() + Math.max(delayMs, 1000L), pending);
        } catch (Throwable ignored) {
        }
    }

    private static void cancelReviveAlarm(Context app) {
        AlarmManager manager = alarms(app);
        if (manager == null) {
            return;
        }
        try {
            manager.cancel(reviveIntent(app));
        } catch (Throwable ignored) {
        }
    }

    static void runIfDue(Context context, Runnable done) {
        if (!isEnabled(context)) {
            if (done != null) done.run();
            return;
        }
        if (!isDue(context)) {
            ensureScheduled(context);
            if (done != null) done.run();
            return;
        }
        runMaintenance(context, done);
    }

    static void runMaintenance(Context context, Runnable done) {
        if (!isEnabled(context)) {
            if (done != null) done.run();
            return;
        }
        if (!WORKING.compareAndSet(false, true)) {
            if (done != null) done.run();
            return;
        }
        final Context app = context.getApplicationContext();
        Thread worker = new Thread(() -> {
            try {
                String raw = CoreRuntime.call(app, "maintenance.run", "{}");
                exportCompleted(app, raw);
                notifyUpdate(app, raw);
            } catch (Throwable ignored) {
            } finally {
                if (isEnabled(app)) {
                    prefs(app).edit().putLong(KEY_LAST_AT, System.currentTimeMillis()).apply();
                    resetSchedule(app);
                    armWatchdog(app);
                }
                WORKING.set(false);
                refreshActiveNotification();
                MaintenanceWidget.refresh(app);
                if (done != null) {
                    done.run();
                }
            }
        }, "ghd-maintenance");
        worker.start();
    }

    private static void refreshActiveNotification() {
        MaintenanceService service = active;
        if (service != null) {
            service.updateNotification();
        }
    }

    private static void exportCompleted(Context app, String raw) {
        try {
            JSONObject result = new JSONObject(raw);
            JSONArray completed = result.optJSONArray("exported");
            if (completed == null) {
                return;
            }
            for (int i = 0; i < completed.length(); i++) {
                JSONObject item = completed.optJSONObject(i);
                if (item == null) {
                    continue;
                }
                String path = item.optString("path", "");
                String name = item.optString("name", "download");
                String mime = item.optString("mime", "application/octet-stream");
                if (!path.isEmpty()) {
                    boolean ok = StorageExporter.export(app, path, name, mime);
                    if (ok) {
                        new File(path).delete();
                    }
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static void notifyUpdate(Context app, String raw) {
        try {
            JSONObject result = new JSONObject(raw);
            JSONObject update = result.optJSONObject("update");
            if (update == null) {
                return;
            }
            String tag = update.optString("tag", "");
            if (tag.isEmpty()) {
                return;
            }
            NotificationManager manager = app.getSystemService(NotificationManager.class);
            if (manager == null) {
                return;
            }
            String channel = "app_updates";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel info = new NotificationChannel(channel, "应用更新", NotificationManager.IMPORTANCE_DEFAULT);
                manager.createNotificationChannel(info);
            }
            Intent intent = new Intent(app, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pending = PendingIntent.getActivity(app, UPDATE_REQUEST, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? new Notification.Builder(app, channel)
                    : new Notification.Builder(app);
            builder.setSmallIcon(android.R.drawable.stat_sys_download_done)
                    .setContentTitle("发现新版本 " + tag)
                    .setContentText("点击打开应用查看并更新")
                    .setContentIntent(pending)
                    .setAutoCancel(true);
            manager.notify(UPDATE_REQUEST, builder.build());
        } catch (Throwable ignored) {
        }
    }

    private final Handler heartbeatHandler = new Handler(Looper.getMainLooper());
    private int heartbeatTicks;
    private Notification cachedNotification;
    private long notificationBuiltAt;
    private boolean screenReceiverRegistered;

    private final BroadcastReceiver screenReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (!isEnabled(MaintenanceService.this)) {
                return;
            }
            startForegroundCompat();
            updateNotification();
            ensureScheduled(MaintenanceService.this);
            armWatchdog(MaintenanceService.this);
        }
    };

    private final Runnable heartbeat = new Runnable() {
        @Override
        public void run() {
            if (!serviceRunning || !isEnabled(MaintenanceService.this)) {
                return;
            }
            try {
                PowerManager power = getSystemService(PowerManager.class);
                boolean interactive = power == null || power.isInteractive();
                if (interactive) {
                    startForegroundCompat();
                    if (++heartbeatTicks % HEAVY_EVERY == 0) {
                        updateNotification();
                        ensureScheduled(MaintenanceService.this);
                    }
                }
            } catch (Throwable ignored) {
            }
            heartbeatHandler.postDelayed(this, HEARTBEAT_MS);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        active = this;
        serviceRunning = true;
        ensureChannel();
        cancelReviveAlarm(this);
        if (isEnabled(this)) {
            MaintenanceJobService.schedule(this);
            ensureScheduled(this);
            armWatchdog(this);
        } else {
            cancelAlarm(this);
            cancelWatchdog(this);
            MaintenanceJobService.cancel(this);
        }
        startForegroundCompat();
        registerScreenReceiver();
        startHeartbeat();
        MaintenanceWidget.refresh(this);
        if (!isEnabled(this)) {
            stopSelf();
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (!isEnabled(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        active = this;
        serviceRunning = true;
        ensureChannel();
        cancelReviveAlarm(this);
        startForegroundCompat();
        MaintenanceJobService.schedule(this);
        ensureScheduled(this);
        armWatchdog(this);
        startHeartbeat();
        if (intent != null && ACTION_RUN.equals(intent.getAction())) {
            runMaintenance(this, null);
        } else {
            updateNotification();
        }
        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        if (isEnabled(this)) {
            startForegroundCompat();
            updateNotification();
            ensureScheduled(this);
            armWatchdog(this);
            setReviveAlarm(this, REVIVE_DELAY_MS);
        }
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        if (isEnabled(this)) {
            setReviveAlarm(this, DESTROY_REVIVE_DELAY_MS);
        }
        heartbeatHandler.removeCallbacks(heartbeat);
        if (screenReceiverRegistered) {
            screenReceiverRegistered = false;
            try {
                unregisterReceiver(screenReceiver);
            } catch (Throwable ignored) {
            }
        }
        cachedNotification = null;
        if (active == this) {
            active = null;
        }
        serviceRunning = false;
        MaintenanceWidget.refresh(this);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void startHeartbeat() {
        heartbeatHandler.removeCallbacks(heartbeat);
        heartbeatHandler.postDelayed(heartbeat, HEARTBEAT_MS);
    }

    private void registerScreenReceiver() {
        if (screenReceiverRegistered) {
            return;
        }
        try {
            IntentFilter filter = new IntentFilter();
            filter.addAction(Intent.ACTION_SCREEN_ON);
            filter.addAction(Intent.ACTION_USER_PRESENT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(screenReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                registerReceiver(screenReceiver, filter);
            }
            screenReceiverRegistered = true;
        } catch (Throwable ignored) {
        }
    }

    private void ensureChannel() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) {
            return;
        }
        NotificationChannel channel = new NotificationChannel(CHANNEL_ID, getString(R.string.channel_maintenance), NotificationManager.IMPORTANCE_LOW);
        channel.setShowBadge(false);
        manager.createNotificationChannel(channel);
    }

    private void startForegroundCompat() {
        Notification notification = cachedNotification;
        long now = SystemClock.elapsedRealtime();
        if (notification == null || now - notificationBuiltAt >= NOTIFICATION_REFRESH_MS) {
            notification = buildNotification();
            cachedNotification = notification;
            notificationBuiltAt = now;
        }
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void updateNotification() {
        try {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                Notification notification = buildNotification();
                cachedNotification = notification;
                notificationBuiltAt = SystemClock.elapsedRealtime();
                manager.notify(NOTIFICATION_ID, notification);
            }
        } catch (Throwable ignored) {
        }
        MaintenanceWidget.refresh(this);
    }

    private Notification buildNotification() {
        long next = nextAt(this);
        String nextLabel = next > 0
                ? new SimpleDateFormat("MM-dd HH:mm", Locale.getDefault()).format(new Date(next))
                : "—";
        PendingIntent contentIntent = PendingIntent.getActivity(this, 7413,
                new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = new Notification.Builder(this, CHANNEL_ID);
        builder.setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(getString(R.string.notification_maintenance_title))
                .setContentText(getString(R.string.notification_maintenance_text, hours(this), nextLabel))
                .setContentIntent(contentIntent)
                .setCategory(Notification.CATEGORY_SERVICE)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        }
        return builder.build();
    }
}
