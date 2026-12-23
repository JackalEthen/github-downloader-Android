package com.githubdownloader.android;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * 桌面小部件的第一职责是让 ColorOS 等系统把应用视为重要应用而免于冻结；
 * 第二职责是显示后台检查是否存活以及下次检查时间。
 */
public class MaintenanceWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        if (manager == null || appWidgetIds == null) {
            return;
        }
        for (int id : appWidgetIds) {
            manager.updateAppWidget(id, build(context));
        }
    }

    @Override
    public void onEnabled(Context context) {
        MaintenanceService.startIfEnabled(context);
        refresh(context);
    }

    static RemoteViews build(Context ctx) {
        RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_maintenance);
        boolean enabled = MaintenanceService.isEnabled(ctx);
        String sub;
        if (!enabled) {
            sub = ctx.getString(R.string.widget_sub_paused);
        } else if (MaintenanceService.isServiceRunning()) {
            sub = ctx.getString(R.string.widget_sub_running, nextLabel(ctx));
        } else {
            sub = ctx.getString(R.string.widget_sub_starting);
        }
        views.setTextViewText(R.id.w_sub, sub);
        PendingIntent open = openPi(ctx);
        views.setOnClickPendingIntent(R.id.w_icon, open);
        views.setOnClickPendingIntent(R.id.w_title, open);
        views.setOnClickPendingIntent(R.id.w_sub, open);
        return views;
    }

    static void refresh(Context context) {
        try {
            Context app = context.getApplicationContext();
            AppWidgetManager manager = AppWidgetManager.getInstance(app);
            if (manager == null) {
                return;
            }
            int[] ids = manager.getAppWidgetIds(new ComponentName(app, MaintenanceWidget.class));
            if (ids == null || ids.length == 0) {
                return;
            }
            RemoteViews views = build(app);
            for (int id : ids) {
                manager.updateAppWidget(id, views);
            }
        } catch (Throwable ignored) {
        }
    }

    static boolean isPlaced(Context context) {
        try {
            Context app = context.getApplicationContext();
            AppWidgetManager manager = AppWidgetManager.getInstance(app);
            if (manager == null) {
                return false;
            }
            int[] ids = manager.getAppWidgetIds(new ComponentName(app, MaintenanceWidget.class));
            return ids != null && ids.length > 0;
        } catch (Throwable ignored) {
            return false;
        }
    }

    private static String nextLabel(Context ctx) {
        long next = MaintenanceService.nextAt(ctx);
        if (next <= 0) {
            return "—";
        }
        return new SimpleDateFormat("MM-dd HH:mm", Locale.getDefault()).format(new Date(next));
    }

    private static PendingIntent openPi(Context ctx) {
        Intent intent = new Intent(ctx, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, 7414, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
