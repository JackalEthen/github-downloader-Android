package com.githubdownloader.android;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

public class MaintenanceJobService extends JobService {
    private static final int JOB_ID = 7411;
    private static final long PERIOD_MS = 60L * 60L * 1000L;

    static void schedule(Context context) {
        try {
            JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler == null) {
                return;
            }
            JobInfo existing = scheduler.getPendingJob(JOB_ID);
            if (existing != null && existing.getIntervalMillis() == PERIOD_MS && existing.isPersisted()) {
                return;
            }
            if (existing != null) {
                scheduler.cancel(JOB_ID);
            }
            JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(context, MaintenanceJobService.class))
                    .setPeriodic(PERIOD_MS)
                    .setPersisted(true)
                    .build();
            scheduler.schedule(job);
        } catch (Throwable ignored) {
        }
    }

    static void cancel(Context context) {
        try {
            JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler != null) {
                scheduler.cancel(JOB_ID);
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    public boolean onStartJob(final JobParameters params) {
        if (!MaintenanceService.isEnabled(this)) {
            cancel(this);
            return false;
        }
        MaintenanceService.ensureScheduled(this);
        if (!MaintenanceService.isServiceRunning()) {
            MaintenanceService.start(this, MaintenanceService.ACTION_REVIVE);
        }
        if (!MaintenanceService.isDue(this)) {
            return false;
        }
        Thread worker = new Thread(() -> {
            try {
                MaintenanceService.runMaintenance(this, () -> jobFinished(params, false));
            } catch (Throwable ignored) {
                jobFinished(params, false);
            }
        }, "ghd-maintenance-job");
        worker.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
