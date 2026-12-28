package com.sidekinlabs.regrasquemudam;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {

    private WebView web;
    private Monetize mon;

    /** Local game bridge for consent, preloading, display and purchase messages. */
    private final class Bridge {
        @JavascriptInterface public void exit() { runOnUiThread(MainActivity.this::finishAndRemoveTask); }
        @JavascriptInterface public void send(String cmd) { runOnUiThread(() -> { if (mon != null) mon.handle(cmd); }); }
    }

    private void toGame(String msg) {
        runOnUiThread(() -> {
            if (web == null) return;
            web.evaluateJavascript("window.onNative && window.onNative(" +
                    org.json.JSONObject.quote(msg) + ")", null);
        });
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.parseColor("#03060d"));
        getWindow().setNavigationBarColor(Color.parseColor("#03060d"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#03060d"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);

        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Native");
        web.addJavascriptInterface(new SidekinPromo(this), "SidekinPromoNative");
        setContentView(web);

        hideSystemBars();
        mon = new Monetize(this, this::toGame);
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private void hideSystemBars() {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController c = window.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            window.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
            if (mon != null) mon.focused();
        }
    }

    @Override
    public void onBackPressed() {
        if (web == null) { moveTaskToBack(true); return; }
        // closes the "More games" list first; otherwise sends the app to the background so the player keeps the run
        web.evaluateJavascript("!!(window.SidekinPromo&&SidekinPromo.closeGames&&SidekinPromo.closeGames())", closed -> {
            if (!"true".equals(closed)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onPause() {
        if (mon != null) mon.pause();
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (mon != null) mon.resume();
        if (web != null) {
            web.onResume();
            hideSystemBars();
        }
    }

    @Override
    protected void onDestroy() {
        if (mon != null) mon.destroy();
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
