package com.githubdownloader.android;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import com.githubdownloader.android.mobile.Callback;
import com.githubdownloader.android.mobile.Mobile;

public class MaintenanceJobService extends JobService {
    private static final int JOB_ID = 7411;
    private static final long PERIOD_MS = 6L * 60 * 60 * 1000;
    private static volatile boolean running;

    static boolean isRunning() {
        return running;
    }

    static void schedule(Context context) {
        try {
            JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler == null) {
                return;
            }
            JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(context, MaintenanceJobService.class))
                    .setPeriodic(PERIOD_MS)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPersisted(true)
                    .build();
            scheduler.schedule(job);
        } catch (Exception ignored) {
        }
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        running = true;
        Thread worker = new Thread(() -> {
            try {
                Mobile.setPlatform(new AndroidPlatform(getApplicationContext()));
                boolean running = true;
                try {
                    Mobile.call("settings.get", "{}");
                } catch (Throwable notStarted) {
                    running = false;
                }
                if (!running) {
                    Mobile.start(new Callback() {
                        @Override
                        public void onEvent(String kind, String payload) {
                        }
                    }, getFilesDir().getAbsolutePath(), versionName());
                }
                String raw = Mobile.call("maintenance.run", "{}");
                exportCompleted(raw);
                notifyUpdate(raw);
            } catch (Throwable ignored) {
            } finally {
                running = false;
                jobFinished(params, false);
            }
        }, "ghd-maintenance");
        worker.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }

    private String versionName() {
        try {
            String name = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            return name == null || name.isEmpty() ? "0.0.0" : name;
        } catch (Exception e) {
            return "0.0.0";
        }
    }

    private void notifyUpdate(String raw) {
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
            NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager == null) {
                return;
            }
            String channel = "app_updates";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel info = new NotificationChannel(channel, "应用更新", NotificationManager.IMPORTANCE_DEFAULT);
                manager.createNotificationChannel(info);
            }
            Intent intent = new Intent(this, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pending = PendingIntent.getActivity(this, 7412, intent, flags);
            Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? new Notification.Builder(this, channel)
                    : new Notification.Builder(this);
            builder.setSmallIcon(android.R.drawable.stat_sys_download_done)
                    .setContentTitle("发现新版本 " + tag)
                    .setContentText("点击打开应用查看并更新")
                    .setContentIntent(pending)
                    .setAutoCancel(true);
            manager.notify(7412, builder.build());
        } catch (Exception ignored) {
        }
    }

    private void exportCompleted(String raw) {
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
                    boolean ok = StorageExporter.export(getApplicationContext(), path, name, mime);
                    if (ok) {
                        new java.io.File(path).delete();
                    }
                }
            }
        } catch (Exception ignored) {
        }
    }
}
