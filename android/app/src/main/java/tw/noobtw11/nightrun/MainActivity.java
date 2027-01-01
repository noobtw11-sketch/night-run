package tw.noobtw11.nightrun;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import java.net.HttpURLConnection;
import java.net.URL;

/**
 * 把遊戲網頁包在全螢幕 WebView 裡。
 * 有網路的時候，遊戲的程式（index.html、src/*.js、地圖資料）直接從 GitHub Pages 拿最新版，
 * 所以 GitHub 一更新，打開 App 就是新版，不用重新安裝；沒網路時用 App 裡面附的那一份，離線也能玩。
 * 網址一直是 appassets 那個，存檔（localStorage）不會因為有沒有網路而分成兩份。
 */
public class MainActivity extends Activity {
    private static final String ONLINE = "https://noobtw11-sketch.github.io/night-run/";
    private WebView web;
    /** 這次打開 App 時連不連得上線上版：第一次拿 index.html 就決定，之後整場都照這個走，避免新舊檔案混在一起。 */
    private volatile int online = -1;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(0xFF0D0B1C);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                String path = u.getPath();
                if ("appassets.androidplatform.net".equals(u.getHost()) && path != null && path.startsWith("/assets/www/") && "GET".equals(request.getMethod())) {
                    WebResourceResponse r = fetchOnline(path.substring("/assets/www/".length()), u.getQuery());
                    if (r != null) return r;
                }
                return loader.shouldInterceptRequest(u);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);

        web.addJavascriptInterface(new Bridge(), "NRApp");

        setContentView(web);
        hideBars();
        if (state == null) {
            web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
        } else {
            web.restoreState(state);
        }
    }

    /** 讓網頁可以叫出 Android 的分享選單（傳到 LINE）和複製文字。只有 App 自己的頁面會載入。 */
    private class Bridge {
        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    send.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(send, "傳給朋友"));
                }
            });
        }

        @JavascriptInterface
        public void copy(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                    if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("狂奔臺北", text));
                }
            });
        }
    }

    /** 只有會常常改的檔案去線上拿（three.js 和圖片用 App 裡附的，不用每次都下載）。 */
    private static boolean live(String rel) {
        return rel.isEmpty() || rel.equals("index.html") || rel.equals("manifest.webmanifest") || (rel.startsWith("src/") && rel.endsWith(".js")) || rel.equals("map/meta.json");
    }

    private static String mimeOf(String rel) {
        if (rel.isEmpty() || rel.endsWith(".html")) return "text/html";
        if (rel.endsWith(".js")) return "text/javascript";
        if (rel.endsWith(".json")) return "application/json";
        if (rel.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    private WebResourceResponse fetchOnline(String rel, String query) {
        if (online == 0 || !live(rel)) return null;
        if (online == -1 && !rel.isEmpty() && !rel.equals("index.html")) return null;
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(ONLINE + (rel.isEmpty() ? "index.html" : rel) + (rel.equals("src/ver.js") && query != null ? "?" + query : "")).openConnection(); // 檢查新版時帶上 ?t=，拿到的一定是剛上線的版本號
            c.setConnectTimeout(online == -1 ? 2500 : 4000);
            c.setReadTimeout(8000);
            c.setUseCaches(false);
            c.setRequestProperty("Cache-Control", "no-cache");
            if (c.getResponseCode() != 200) { c.disconnect(); if (online == -1) online = 0; return null; }
            if (online == -1) online = 1;
            return new WebResourceResponse(mimeOf(rel), "utf-8", c.getInputStream());
        } catch (Exception e) {
            if (c != null) c.disconnect();
            if (online == -1) online = 0;
            return null;
        }
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        // 切到背景：先叫遊戲把聲音停掉，再暫停 WebView（不然背景會一直有風聲）
        web.evaluateJavascript("window.__nrSleep&&window.__nrSleep()", null);
        web.onPause();
        web.pauseTimers();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.resumeTimers();
        web.onResume();
        web.evaluateJavascript("window.__nrWake&&window.__nrWake()", null);
        hideBars();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
