package com.githubdownloader.android;

import com.githubdownloader.android.mobile.Mobile;

final class CoreHost {
    private static final Object LOCK = new Object();
    private static int holders;

    private CoreHost() {
    }

    static void acquire() {
        synchronized (LOCK) {
            holders++;
        }
    }

    static void release() {
        synchronized (LOCK) {
            if (holders > 0) {
                holders--;
            }
            if (holders > 0 || !MainActivity.ACTIVE_TASKS.isEmpty()) {
                return;
            }
            try {
                Mobile.shutdown();
            } catch (Throwable ignored) {
            }
        }
    }
}
