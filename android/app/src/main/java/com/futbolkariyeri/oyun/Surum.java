package com.futbolkariyeri.oyun;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.function.Consumer;

/**
 * Oyun dosyasının sürümü. Uygulamanın içinde bir sürüm gelir (assets/index.html + surum.json); yayın sayfasında daha yenisi varsa
 * indirilir, SHA-256 özeti doğrulanırsa bir sonraki açılışta kullanılır. İndirilen sürüm iki kez açılamazsa silinir, içerideki sürüme dönülür.
 */
class Surum {
    private static final String YAYIN = "https://adnanerdem2000-sudo.github.io/ado/";
    private final Context c;
    private final SharedPreferences ayar;
    private final File oyun;
    private JSONObject gecerli = new JSONObject();
    private boolean inen;
    private volatile boolean mesgul;

    Surum(Context c) {
        this.c = c.getApplicationContext();
        ayar = this.c.getSharedPreferences("surum", Context.MODE_PRIVATE);
        oyun = new File(this.c.getFilesDir(), "oyun.html");
        try (InputStream i = this.c.getAssets().open("surum.json")) { gecerli = new JSONObject(oku(i)); } catch (Exception e) { /* boş */ }
        String s = ayar.getString("inen", null);
        if (s == null) return;
        try {
            JSONObject y = new JSONObject(s);
            if (oyun.exists() && oyun.length() == y.getLong("boyut") && y.getLong("t") > gecerli.optLong("t") && ayar.getInt("deneme", 0) < 2) { gecerli = y; inen = true; }
            else sil();
        } catch (Exception e) { sil(); }
    }

    private void sil() {
        // açılamayan sürüm bir daha indirilmesin
        if (ayar.getInt("deneme", 0) >= 2) ayar.edit().putString("bozuk", ayar.getString("inen", "")).apply();
        ayar.edit().remove("inen").putInt("deneme", 0).apply();
        oyun.delete();
    }

    InputStream oyunAc() throws IOException {
        if (inen) try { return new BufferedInputStream(new FileInputStream(oyun), 1 << 16); } catch (IOException e) { inen = false; }
        return new BufferedInputStream(c.getAssets().open("index.html"), 1 << 16);
    }

    String ad() { return gecerli.optString("ad", "?"); }

    void denemeBasla() { if (inen) ayar.edit().putInt("deneme", ayar.getInt("deneme", 0) + 1).commit(); }

    void denemeBitti() { ayar.edit().putInt("deneme", 0).apply(); }

    /** elle: kullanıcı istedi (mobil veride de indirir ve sonucu her durumda söyler). */
    void denetle(boolean elle, Consumer<String> bildir) {
        if (mesgul) { if (elle) bildir.accept("iniyor"); return; }
        mesgul = true;
        new Thread(() -> {
            try {
                String ham;
                try (InputStream i = ac("surum.json?" + System.currentTimeMillis())) { ham = oku(i); }
                JSONObject y = new JSONObject(ham);
                long simdiki = gecerli.optLong("t");
                String bekleyen = ayar.getString("inen", null);
                if (bekleyen != null) simdiki = Math.max(simdiki, new JSONObject(bekleyen).optLong("t"));
                boolean ayni = y.getString("sha256").equals(gecerli.optString("sha256"));
                if (ayni || y.getLong("t") <= simdiki || (!elle && y.toString().equals(ayar.getString("bozuk", "")))) {
                    if (elle) bildir.accept(bekleyen != null && !inen ? "indi" : "guncel");
                    return;
                }
                ConnectivityManager cm = c.getSystemService(ConnectivityManager.class);
                if (!elle && cm != null && cm.isActiveNetworkMetered()) { bildir.accept("mobil"); return; }
                if (elle) bildir.accept("iniyor");
                try { indir(y); bildir.accept("indi"); } catch (Exception e) { if (elle) bildir.accept("hata"); }
            } catch (Exception e) {
                if (elle) bildir.accept("ag");
            } finally { mesgul = false; }
        }, "surum").start();
    }

    private void indir(JSONObject y) throws Exception {
        File gec = new File(c.getFilesDir(), "oyun.tmp");
        MessageDigest ozet = MessageDigest.getInstance("SHA-256");
        long n = 0;
        try (InputStream i = ac("index.html?" + y.getString("sha256").substring(0, 12)); OutputStream o = new FileOutputStream(gec)) {
            byte[] t = new byte[1 << 16];
            for (int k; (k = i.read(t)) > 0; n += k) { ozet.update(t, 0, k); o.write(t, 0, k); }
        }
        StringBuilder s = new StringBuilder();
        for (byte b : ozet.digest()) s.append(String.format("%02x", b));
        if (n != y.getLong("boyut") || !s.toString().equals(y.getString("sha256"))) { gec.delete(); throw new IOException("özet uyuşmuyor"); }
        // Oyun şu an inen sürümden açık olabilir: dosya zaten belleğe okunduğu için yerine yazmak güvenlidir.
        if (!gec.renameTo(oyun)) throw new IOException("taşınamadı");
        ayar.edit().putString("inen", y.toString()).putInt("deneme", 0).commit();
    }

    private static InputStream ac(String yol) throws IOException {
        HttpURLConnection b = (HttpURLConnection) new URL(YAYIN + yol).openConnection();
        b.setConnectTimeout(15000);
        b.setReadTimeout(30000);
        b.setUseCaches(false);
        if (b.getResponseCode() != 200) { b.disconnect(); throw new IOException("HTTP " + b.getResponseCode()); }
        return b.getInputStream();
    }

    private static String oku(InputStream i) throws IOException {
        StringBuilder s = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(i, StandardCharsets.UTF_8))) { for (String l; (l = r.readLine()) != null; ) s.append(l); }
        return s.toString();
    }
}
