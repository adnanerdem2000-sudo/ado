package com.futbolkariyeri.oyun;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Oyunun Android kabuğu. Oyun (tek HTML dosyası) uygulamanın içinden sunulur, internet gerekmez.
 * Sayfanın adresi sabittir (ADRES): kayıtlar bu adrese bağlı yerel depoda durur, adres DEĞİŞTİRİLMEMELİ (değişirse kayıtlar görünmez olur).
 * JS tarafı: src/game/parts/227_v193_telefon_uygulamasi.js (window.FKNative köprüsü, fkGeri, fkGuncelleme).
 */
public class OyunActivity extends Activity {
    static final String SUNUCU = "appassets.androidplatform.net";
    static final String ADRES = "https://" + SUNUCU + "/ado/index.html";
    private static final int ISTEK_KAYDET = 1, ISTEK_AC = 2;

    private FrameLayout kap;
    private WebView web;
    private Surum surum;
    private ValueCallback<Uri[]> dosyaBekleyen;
    private String kayitMetni;
    private boolean tamEkran;
    private static int cokme;
    private static long sonCokme;
    /** Tarayıcıdaki Google girişinden dönen (oyunun anahtarıyla şifreli) sonuç; oyun okuyunca silinir. */
    private static volatile String girisSonucu;
    private static final String GIRIS_SAYFASI = "https://adnanerdem2000-sudo.github.io/ado/giris.html#";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b == null) girisOku(getIntent());
        surum = new Surum(this);
        kap = new FrameLayout(this);
        kap.setBackgroundColor(getColor(R.color.zemin));
        setContentView(kap);
        kenarlar();
        webKur();
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::geri);
        surum.denetle(false, this::guncellemeBildir);
    }

    private boolean girisOku(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null || !"futbolkariyeri".equals(u.getScheme()) || !"giris".equals(u.getHost())) return false;
        girisSonucu = u.toString();
        return true;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (girisOku(i)) js("window.fkGirisDonus&&fkGirisDonus()");
    }

    /** Durum çubuğu, çentik ve klavye: sayfa bunların altında kalmaz (Android 11+; eskilerde sistem yapar). */
    private void kenarlar() {
        if (Build.VERSION.SDK_INT < 30) return;
        getWindow().setDecorFitsSystemWindows(false);
        kap.setOnApplyWindowInsetsListener((v, in) -> {
            Insets k = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(k.left, k.top, k.right, k.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    /** Oyun açılamadığında boş ekran yerine açıklama ve yeniden deneme düğmesi. */
    private void mesaj(String m) {
        LinearLayout k = new LinearLayout(this);
        k.setOrientation(LinearLayout.VERTICAL);
        k.setGravity(Gravity.CENTER);
        int b = (int) (24 * getResources().getDisplayMetrics().density);
        k.setPadding(b, b, b, b);
        TextView t = new TextView(this);
        t.setText(m);
        t.setTextColor(Color.WHITE);
        t.setTextSize(17);
        t.setGravity(Gravity.CENTER);
        Button d = new Button(this);
        d.setText("Yeniden dene");
        d.setOnClickListener(v -> { cokme = 0; recreate(); });
        k.addView(t);
        k.addView(d);
        kap.addView(k, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    private void webKur() {
        try { web = new WebView(this); }
        catch (RuntimeException e) { // WebView kapalı, eksik ya da o an güncelleniyor
            web = null;
            mesaj("Oyunun çalışması için \"Android System WebView\" gerekli. Play Store'dan yükle ya da güncelle, sonra yeniden dene.");
            return;
        }
        web.setBackgroundColor(getColor(R.color.zemin));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        kap.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Kopru(), "FKNative");
        web.setWebViewClient(new Istemci());
        web.setWebChromeClient(new Pencere());
        surum.denemeBasla();
        web.loadUrl(ADRES);
    }

    private void js(String kod) {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(kod, null); });
    }

    private void guncellemeBildir(String durum) {
        js("window.fkGuncelleme&&fkGuncelleme('" + durum + "')");
    }

    // ---------- geri tuşu: önce oyun içinde kapatılacak bir şey aranır, yoksa uygulama arka plana geçer ----------
    private void geri() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("window.fkGeri?fkGeri():'cik'", r -> { if (r == null || !r.contains("tamam")) moveTaskToBack(true); });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { geri(); }

    // ---------- yaşam döngüsü ----------
    @Override
    protected void onPause() { super.onPause(); if (web != null) web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); if (web != null) web.onResume(); }

    @Override
    protected void onDestroy() {
        if (web != null) { kap.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean odak) { super.onWindowFocusChanged(odak); if (odak && tamEkran) cubuklar(true); }

    @SuppressWarnings("deprecation")
    private void cubuklar(boolean gizle) {
        tamEkran = gizle;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (gizle) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(gizle ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION : 0);
        }
    }

    // ---------- dosya seçme / kaydetme ----------
    @Override
    protected void onActivityResult(int istek, int sonuc, Intent veri) {
        Uri u = sonuc == RESULT_OK && veri != null ? veri.getData() : null;
        if (istek == ISTEK_AC) {
            if (dosyaBekleyen != null) dosyaBekleyen.onReceiveValue(u == null ? null : new Uri[]{u});
            dosyaBekleyen = null;
        } else if (istek == ISTEK_KAYDET) {
            final String m = kayitMetni;
            kayitMetni = null;
            if (u == null || m == null) { js("toast('Kaydetme iptal edildi')"); return; }
            new Thread(() -> {
                try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
                    if (o == null) throw new IOException("akış yok");
                    o.write(m.getBytes(StandardCharsets.UTF_8));
                    js("toast('Kayıt dosyası kaydedildi')");
                } catch (Exception e) { js("toast('Dosya kaydedilemedi')"); }
            }).start();
        } else super.onActivityResult(istek, sonuc, veri);
    }

    /** Oyunun çağırdığı yöntemler (arka iş parçacığında çalışır). */
    private class Kopru {
        @JavascriptInterface public void hazir() { surum.denemeBitti(); }

        @JavascriptInterface public String surum() { return surum.ad(); }

        @JavascriptInterface public void dosyaKaydet(String ad, String metin) {
            runOnUiThread(() -> {
                kayitMetni = metin;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(ad.endsWith(".txt") ? "text/plain" : "application/json").putExtra(Intent.EXTRA_TITLE, ad);
                try { startActivityForResult(i, ISTEK_KAYDET); } catch (Exception e) { kayitMetni = null; js("toast('Dosya kaydedilemedi')"); }
            });
        }

        @JavascriptInterface public void paylas(String metin) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, metin), null)));
        }

        @JavascriptInterface public void uyanik(boolean on) {
            runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        }

        @JavascriptInterface public void tamEkran(boolean on) { runOnUiThread(() -> cubuklar(on)); }

        /** Google girişi telefonun tarayıcısında yapılır (Google, uygulama içi sayfada izin vermez). Yalnız oyunun kendi giriş sayfası açılır. */
        @JavascriptInterface public void girisAc(String adres) {
            if (adres == null || !adres.startsWith(GIRIS_SAYFASI)) return;
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(adres)).addCategory(Intent.CATEGORY_BROWSABLE)); }
                catch (Exception e) { js("toast('Tarayıcı açılamadı')"); }
            });
        }

        @JavascriptInterface public String girisAl() { String g = girisSonucu; girisSonucu = null; return g == null ? "" : g; }

        @JavascriptInterface public void guncelle() { surum.denetle(true, OyunActivity.this::guncellemeBildir); }
    }

    private class Pencere extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> geriCagri, FileChooserParams p) {
            if (dosyaBekleyen != null) dosyaBekleyen.onReceiveValue(null);
            dosyaBekleyen = geriCagri;
            try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), ISTEK_AC); }
            catch (Exception e) { dosyaBekleyen = null; return false; }
            return true;
        }
    }

    private class Istemci extends WebViewClient {
        private WebResourceResponse yanit(String tur, InputStream i) {
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Cache-Control", "no-cache");
            return new WebResourceResponse(tur, tur.startsWith("text") ? "utf-8" : null, 200, "OK", h, i);
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String ev = r.getUrl().getHost(), yol = r.getUrl().getPath();
            try {
                if (SUNUCU.equals(ev)) {
                    if ("/ado/index.html".equals(yol) || "/ado/".equals(yol)) return yanit("text/html", surum.oyunAc());
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Yok", null, new ByteArrayInputStream(new byte[0]));
                }
                // yazı tipleri uygulamanın içinden (internetsiz de doğru görünsün)
                if ("fonts.googleapis.com".equals(ev)) return yanit("text/css", getAssets().open("yazi/" + (String.valueOf(r.getUrl()).contains("Saira") ? "oyun.css" : "mac.css")));
                if ("fonts.gstatic.com".equals(ev)) return yanit("font/woff2", getAssets().open("yazi/" + r.getUrl().getLastPathSegment()));
            } catch (IOException e) { /* içeride yoksa ağdan */ }
            return null;
        }

        /** Oyun dışındaki bağlantılar tarayıcıda açılır. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (SUNUCU.equals(r.getUrl().getHost()) || !r.isForMainFrame()) return false;
            try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { /* tarayıcı yok */ }
            return true;
        }

        /** Sistem belleği boşaltmak için sayfayı kapattıysa uygulama çökmez, oyun son kayıttan yeniden açılır. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            kap.removeView(v);
            v.destroy();
            web = null;
            long s = SystemClock.elapsedRealtime();
            cokme = s - sonCokme < 180000 ? cokme + 1 : 1;
            sonCokme = s;
            if (cokme < 3) recreate();
            else mesaj("Oyun açılamadı. Play Store'dan \"Android System WebView\" ve \"Chrome\" uygulamalarını güncelle, sonra yeniden dene.");
            return true;
        }
    }
}
