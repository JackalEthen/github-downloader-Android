package com.lifei6671.githubdownloader;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

public class DownloadService extends Service {
    private static final String ACTION_UPDATE = "com.lifei6671.githubdownloader.action.UPDATE";
    private static final String EXTRA_TITLE = "title";
    private static final String EXTRA_TEXT = "text";
    private static final String EXTRA_PERCENT = "percent";
    private static final String CHANNEL_ID = "downloads";
    private static final int NOTIFICATION_ID = 1;
    private static final int REMINDER_ID = 2;
    private static final int PROGRESS_MAX = 100;
    private static final long REMINDER_DELAY_MS = 5L * 60L * 60L * 1000L + 30L * 60L * 1000L;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable reminder = new Runnable() {
        @Override
        public void run() {
            postReminder(getString(R.string.notification_reminder_title), getString(R.string.notification_reminder_text));
        }
    };

    public static void start(Context context) {
        dispatch(context, context.getString(R.string.notification_ready), "", -1);
    }

    public static void update(Context context, String title, String text, int percent) {
        dispatch(context, title, text, percent);
    }

    public static void stop(Context context) {
        try {
            context.getApplicationContext().stopService(new Intent(context.getApplicationContext(), DownloadService.class));
        } catch (Throwable ignored) {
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

    @Override
    public void onCreate() {
        super.onCreate();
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
        handler.removeCallbacks(reminder);
        super.onDestroy();
    }
}
