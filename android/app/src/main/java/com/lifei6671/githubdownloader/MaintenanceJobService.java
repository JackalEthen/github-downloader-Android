package com.lifei6671.githubdownloader;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;

import org.json.JSONArray;
import org.json.JSONObject;

import mobile.Callback;
import mobile.Mobile;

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
                    StorageExporter.export(getApplicationContext(), path, name, mime);
                }
            }
        } catch (Exception ignored) {
        }
    }
}
