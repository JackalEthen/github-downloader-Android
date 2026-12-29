package com.githubdownloader.android;

import android.Manifest;
import android.app.Activity;
import android.app.ActivityManager;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.SharedPreferences;
import android.net.Uri;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.RemoteException;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

public class MainActivity extends Activity {
    private static final int NOTIFICATION_PERMISSION_REQUEST = 1001;
    private static final int BACKUP_IMPORT_REQUEST = 1002;
    private static final int MAX_BACKUP_BYTES = 5 * 1024 * 1024;
    private static final String BACKGROUND_COLOR = "#FAF8FF";
    private static final String JS_BRIDGE_NAME = "AndroidHost";

    private WebView webView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService slowExecutor = Executors.newCachedThreadPool();
    private final AtomicInteger sequence = new AtomicInteger();
    private int pendingImportId = 0;
    private boolean keyboardOpen = false;
    private Messenger coreService;
    private boolean coreBound;
    private final ArrayDeque<Message> coreQueue = new ArrayDeque<>();
    private final Map<Integer, String> coreMethods = new ConcurrentHashMap<>();
    private final Messenger coreReply = new Messenger(new Handler(Looper.getMainLooper(), this::onCoreMessage));
    private final ServiceConnection coreConnection = new ServiceConnection() {
        @Override
        public void onServiceConnected(ComponentName name, IBinder service) {
            coreService = new Messenger(service);
            coreBound = true;
            subscribeCore();
            flushCoreQueue();
        }

        @Override
        public void onServiceDisconnected(ComponentName name) {
            coreService = null;
            coreBound = false;
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestNotificationPermission();
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor(BACKGROUND_COLOR));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor(BACKGROUND_COLOR));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        // Local assets are versioned by APK; never serve a stale cached app.js.
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        webView.clearCache(true);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        webView.setWebViewClient(new WebViewClient());
        webView.addJavascriptInterface(new Bridge(), JS_BRIDGE_NAME);
        root.addView(webView, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int left;
            int top;
            int right;
            int bottom;
            boolean imeVisible;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                left = bars.left;
                top = bars.top;
                right = bars.right;
                bottom = bars.bottom;
                imeVisible = insets.isVisible(WindowInsets.Type.ime());
            } else {
                left = insets.getSystemWindowInsetLeft();
                top = insets.getSystemWindowInsetTop();
                right = insets.getSystemWindowInsetRight();
                bottom = insets.getSystemWindowInsetBottom();
                android.graphics.Rect frame = new android.graphics.Rect();
                view.getWindowVisibleDisplayFrame(frame);
                int screenHeight = view.getRootView().getHeight();
                imeVisible = screenHeight > 0 && screenHeight - frame.bottom > screenHeight / 5;
            }
            view.setPadding(left, top, right, bottom);
            if (imeVisible != keyboardOpen) {
                keyboardOpen = imeVisible;
                webView.evaluateJavascript("window.__setKeyboardOpen && window.__setKeyboardOpen(" + imeVisible + ")", null);
            }
            return insets;
        });
        setContentView(root);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        root.requestApplyInsets();
        CoreService.start(this);
        bindCore();
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onResume() {
        super.onResume();
        applyRecents();
        if (webView != null) {
            webView.evaluateJavascript("window.__refreshMaintenance && window.__refreshMaintenance(); window.__onAppResume && window.__onAppResume()", null);
        }
    }

    private void applyRecents() {
        try {
            ActivityManager manager = getSystemService(ActivityManager.class);
            if (manager == null || manager.getAppTasks() == null || manager.getAppTasks().isEmpty()) {
                return;
            }
            manager.getAppTasks().get(0).setExcludeFromRecents(uiHideRecents());
        } catch (Throwable ignored) {
        }
    }

    private boolean uiHideRecents() {
        SharedPreferences ui = getSharedPreferences("maintenance_ui", MODE_PRIVATE);
        if (ui.contains("hide_recents")) {
            return ui.getBoolean("hide_recents", true);
        }
        boolean legacy = getSharedPreferences("maintenance_state", MODE_PRIVATE).getBoolean("hide_recents", true);
        ui.edit().putBoolean("hide_recents", legacy).apply();
        return legacy;
    }

    private void setUiHideRecents(boolean hide) {
        getSharedPreferences("maintenance_ui", MODE_PRIVATE).edit().putBoolean("hide_recents", hide).apply();
    }

    private void bindCore() {
        try {
            bindService(new Intent(this, CoreService.class), coreConnection, BIND_AUTO_CREATE);
        } catch (Throwable ignored) {
        }
    }

    private void subscribeCore() {
        Messenger service = coreService;
        if (service == null) {
            return;
        }
        try {
            Message msg = Message.obtain(null, CoreService.MSG_SUBSCRIBE);
            msg.replyTo = coreReply;
            service.send(msg);
        } catch (Throwable ignored) {
        }
    }

    private void sendCore(String method, String args, int id) {
        Message msg = Message.obtain(null, CoreService.MSG_CALL);
        msg.arg1 = id;
        msg.replyTo = coreReply;
        Bundle data = new Bundle();
        data.putString("method", method);
        data.putString("args", args == null ? "" : args);
        msg.setData(data);
        Messenger service;
        synchronized (coreQueue) {
            service = coreService;
            if (service == null) {
                coreQueue.add(msg);
                return;
            }
        }
        try {
            service.send(msg);
        } catch (RemoteException e) {
            synchronized (coreQueue) {
                coreQueue.add(msg);
            }
        }
    }

    private void flushCoreQueue() {
        while (true) {
            Message msg;
            Messenger service;
            synchronized (coreQueue) {
                service = coreService;
                msg = service == null ? null : coreQueue.poll();
            }
            if (msg == null) {
                return;
            }
            try {
                service.send(msg);
            } catch (RemoteException e) {
                synchronized (coreQueue) {
                    coreQueue.addFirst(msg);
                }
                return;
            }
        }
    }

    private boolean onCoreMessage(Message msg) {
        if (msg.what == CoreService.MSG_RESULT) {
            String payload = msg.getData() == null ? "" : msg.getData().getString("payload", "");
            int id = msg.arg1;
            boolean ok = msg.arg2 == 1;
            String method = coreMethods.remove(id);
            deliver(id, ok, payload);
            if (ok && "oauth.save".equals(method)) {
                mainHandler.postDelayed(() -> {
                    if (!isFinishing() && !isDestroyed()) {
                        recreate();
                    }
                }, 600);
            }
        } else if (msg.what == CoreService.MSG_EVENT) {
            Bundle data = msg.getData();
            String kind = data == null ? "" : data.getString("kind", "");
            String payload = data == null ? "" : data.getString("payload", "");
            pushEvent(kind, payload);
        }
        return true;
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION_REQUEST);
        }
    }

    private void pushEvent(String kind, String payload) {
        mainHandler.post(() -> {
            if (webView == null) {
                return;
            }
            String js = "window.__nativeEvent && window.__nativeEvent(" + JSONObject.quote(kind) + "," + JSONObject.quote(payload) + ")";
            webView.evaluateJavascript(js, null);
        });
    }

    private void deliver(int id, boolean ok, String payload) {
        mainHandler.post(() -> {
            if (webView == null) {
                return;
            }
            String js = "window.__nativeResult && window.__nativeResult(" + id + "," + (ok ? "true" : "false") + "," + JSONObject.quote(payload) + ")";
            webView.evaluateJavascript(js, null);
        });
    }

    private void saveBackupLocal(int id, String payload) {
        mainHandler.post(() -> {
            String name = "github-downloader-backup.json";
            String content = null;
            try {
                JSONObject json = new JSONObject(payload);
                name = json.optString("name", name);
                content = json.optString("content", "");
            } catch (Exception ignored) {
            }
            boolean ok = content != null && StorageExporter.exportText(getApplicationContext(), name, content, "application/json");
            deliver(id, ok, ok ? "{}" : "save_failed");
        });
    }

    private void pickBackupLocal(int id) {
        mainHandler.post(() -> {
            if (pendingImportId != 0) {
                int previous = pendingImportId;
                pendingImportId = 0;
                deliver(previous, true, "{}");
            }
            try {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                pendingImportId = id;
                startActivityForResult(intent, BACKUP_IMPORT_REQUEST);
            } catch (Exception e) {
                pendingImportId = 0;
                deliver(id, false, "picker_unavailable");
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != BACKUP_IMPORT_REQUEST) {
            return;
        }
        final int id = pendingImportId;
        pendingImportId = 0;
        if (id == 0) {
            return;
        }
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            deliver(id, true, "{}");
            return;
        }
        final Uri uri = data.getData();
        slowExecutor.execute(() -> {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                if (in == null) {
                    deliver(id, false, "read_failed");
                    return;
                }
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int total = 0;
                int read;
                while ((read = in.read(buffer)) != -1) {
                    total += read;
                    if (total > MAX_BACKUP_BYTES) {
                        deliver(id, false, "backup_too_large");
                        return;
                    }
                    out.write(buffer, 0, read);
                }
                String text = new String(out.toByteArray(), StandardCharsets.UTF_8);
                String wrapped = new JSONObject().put("content", text).toString();
                deliver(id, true, wrapped);
            } catch (Exception e) {
                deliver(id, false, "read_failed");
            }
        });
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript("window.__nativeBack ? window.__nativeBack() : false", value -> {
            if (value == null || "false".equals(value) || "null".equals(value)) {
                finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (coreBound) {
            coreBound = false;
            coreService = null;
            try {
                unbindService(coreConnection);
            } catch (Throwable ignored) {
            }
        }
        if (webView != null) {
            webView.removeJavascriptInterface(JS_BRIDGE_NAME);
            webView.destroy();
            webView = null;
        }
        slowExecutor.shutdownNow();
        super.onDestroy();
    }

    private void openBatterySettings() {
        try {
            Intent request = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getPackageName()));
            startActivity(request);
            return;
        } catch (Throwable ignored) {
        }
        try {
            startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
            return;
        } catch (Throwable ignored) {
        }
        openAppInfo();
    }

    private void openAppInfo() {
        try {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getPackageName())));
        } catch (Throwable ignored) {
        }
    }

    private void openNotificationSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION_REQUEST);
            return;
        }
        try {
            Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
            startActivity(intent);
        } catch (Throwable ignored) {
            openAppInfo();
        }
    }

    private void openAutoStartSettings() {
        String maker = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase(Locale.ROOT);
        boolean opened = false;
        if (maker.contains("oppo") || maker.contains("realme") || maker.contains("oneplus") || maker.contains("coloros")) {
            opened = tryComponents(new String[][]{
                    {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
                    {"com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"},
                    {"com.oplus.safecenter", "com.oplus.safecenter.permission.startup.StartupAppListActivity"},
                    {"com.oplus.safecenter", "com.oplus.safecenter.startupapp.StartupAppListActivity"},
                    {"com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"},
                    {"com.coloros.oppoguardelf", "com.coloros.oppoguardelf.permission.startup.StartupAppListActivity"}
            });
        } else if (maker.contains("xiaomi") || maker.contains("redmi") || maker.contains("poco")) {
            opened = tryComponents(new String[][]{
                    {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"}
            });
        } else if (maker.contains("huawei")) {
            opened = tryComponents(new String[][]{
                    {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
                    {"com.huawei.systemmanager", "com.huawei.systemmanager.optimize.bootstart.BootStartActivity"}
            });
        } else if (maker.contains("honor")) {
            opened = tryComponents(new String[][]{
                    {"com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
                    {"com.hihonor.systemmanager", "com.hihonor.systemmanager.optimize.bootstart.BootStartActivity"}
            });
        } else if (maker.contains("vivo") || maker.contains("iqoo")) {
            opened = tryComponents(new String[][]{
                    {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
                    {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"},
                    {"com.iqoo.secure", "com.iqoo.secure.safeguard.PurviewTabActivity"}
            });
        } else if (maker.contains("meizu")) {
            opened = tryComponents(new String[][]{
                    {"com.meizu.safe", "com.meizu.safe.security.SmartBGActivity"},
                    {"com.meizu.safe", "com.meizu.safe.permission.SmartBGActivity"}
            });
        }
        if (!opened) {
            Toast.makeText(this, "请在系统设置中允许本应用自启动", Toast.LENGTH_LONG).show();
            openAppInfo();
        }
    }

    private void openBackgroundSettings() {
        String maker = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase(Locale.ROOT);
        boolean opened = false;
        if (maker.contains("oppo") || maker.contains("realme") || maker.contains("oneplus") || maker.contains("coloros")) {
            opened = tryComponents(new String[][]{
                    {"com.coloros.safecenter", "com.coloros.safecenter.powermanager.PowerManagerActivity"},
                    {"com.oplus.safecenter", "com.oplus.safecenter.powermanager.PowerManagerActivity"}
            }, true);
        } else if (maker.contains("xiaomi") || maker.contains("redmi") || maker.contains("poco")) {
            opened = tryComponents(new String[][]{
                    {"com.miui.securitycenter", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity"},
                    {"com.miui.securitycenter", "com.miui.powerkeeper.ui.PowerSettingsActivity"}
            }, true);
        } else if (maker.contains("huawei")) {
            opened = tryComponents(new String[][]{
                    {"com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"}
            });
        } else if (maker.contains("honor")) {
            opened = tryComponents(new String[][]{
                    {"com.hihonor.systemmanager", "com.hihonor.systemmanager.optimize.process.ProtectActivity"}
            });
        } else if (maker.contains("vivo") || maker.contains("iqoo")) {
            opened = tryComponents(new String[][]{
                    {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"},
                    {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"},
                    {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"}
            });
        } else if (maker.contains("samsung")) {
            opened = tryComponents(new String[][]{
                    {"com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"}
            });
        }
        if (!opened) {
            openBatterySettings();
        }
    }

    private boolean tryComponents(String[][] candidates) {
        return tryComponents(candidates, false);
    }

    private boolean tryComponents(String[][] candidates, boolean packageExtras) {
        for (String[] item : candidates) {
            if (item == null || item.length < 2) {
                continue;
            }
            try {
                Intent intent = new Intent();
                intent.setComponent(new ComponentName(item[0], item[1]));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (packageExtras) {
                    intent.putExtra("pkg_name", getPackageName());
                    intent.putExtra("package_name", getPackageName());
                    intent.putExtra("package_label", getString(R.string.app_name));
                }
                startActivity(intent);
                return true;
            } catch (Throwable ignored) {
            }
        }
        return false;
    }

    private void requestMaintenanceWidget() {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(this);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.isRequestPinAppWidgetSupported()) {
                ComponentName provider = new ComponentName(this, MaintenanceWidget.class);
                if (manager.requestPinAppWidget(provider, null, null)) {
                    return;
                }
            }
        } catch (Throwable ignored) {
        }
        Toast.makeText(this, "请在桌面长按空白处 → 小部件 → GitHub Downloader", Toast.LENGTH_LONG).show();
    }

    private final class Bridge {
        @JavascriptInterface
        public int call(String method, String args) {
            int id = sequence.incrementAndGet();
            final String name = method == null ? "" : method;
            final String payload = args == null ? "" : args;
            if ("backup.save_local".equals(name)) {
                saveBackupLocal(id, payload);
                return id;
            }
            if ("backup.pick_local".equals(name)) {
                pickBackupLocal(id);
                return id;
            }
            if ("maintenance.battery".equals(name)) {
                mainHandler.post(MainActivity.this::openBatterySettings);
                deliver(id, true, "{}");
                return id;
            }
            if ("maintenance.app_info".equals(name)) {
                mainHandler.post(MainActivity.this::openAppInfo);
                deliver(id, true, "{}");
                return id;
            }
            if ("maintenance.autostart".equals(name)) {
                mainHandler.post(MainActivity.this::openAutoStartSettings);
                deliver(id, true, "{}");
                return id;
            }
            if ("maintenance.background".equals(name)) {
                mainHandler.post(MainActivity.this::openBackgroundSettings);
                deliver(id, true, "{}");
                return id;
            }
            if ("maintenance.notifications".equals(name)) {
                mainHandler.post(MainActivity.this::openNotificationSettings);
                deliver(id, true, "{}");
                return id;
            }
            if ("maintenance.widget".equals(name)) {
                mainHandler.post(MainActivity.this::requestMaintenanceWidget);
                deliver(id, true, "{}");
                return id;
            }
            if ("maintenance.recents".equals(name)) {
                boolean hide = !uiHideRecents();
                setUiHideRecents(hide);
                applyRecents();
                coreMethods.put(id, name);
                sendCore(name, "{\"hide\":" + hide + "}", id);
                return id;
            }
            if ("app.exit".equals(name)) {
                mainHandler.post(MainActivity.this::finish);
                deliver(id, true, "{}");
                return id;
            }
            if ("update.install".equals(name)) {
                mainHandler.post(() -> {
                    String path = "";
                    try {
                        path = new JSONObject(payload).optString("path", "");
                    } catch (Exception ignored) {
                    }
                    boolean started = UpdateInstaller.install(MainActivity.this, path);
                    if (!started) {
                        Toast.makeText(MainActivity.this, "请允许安装未知应用后重试", Toast.LENGTH_LONG).show();
                    }
                    deliver(id, started, started ? "{}" : "install permission required");
                });
                return id;
            }
            coreMethods.put(id, name);
            sendCore(name, payload, id);
            return id;
        }
    }
}
