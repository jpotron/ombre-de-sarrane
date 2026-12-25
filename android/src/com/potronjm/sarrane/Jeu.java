package com.potronjm.sarrane;

import android.app.Activity;
import android.os.*;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.*;

/** Affiche le jeu contenu dans l'application, mis à jour à l'ouverture depuis GitHub quand il y a du réseau (MiseAJour). */
public class Jeu extends Activity {
  static final String HOTE = "appassets.androidplatform.net";
  static final List<String> POLICES = Arrays.asList("fonts.googleapis.com", "fonts.gstatic.com");
  static final Map<String, String> TYPES = new HashMap<>();
  static { String[] t = { "html", "text/html", "js", "text/javascript", "json", "application/json", "webmanifest", "application/manifest+json", "png", "image/png", "webp", "image/webp" }; for (int i = 0; i < t.length; i += 2) TYPES.put(t[i], t[i + 1]); }
  final Handler horloge = new Handler(Looper.getMainLooper()); WebView vue; MiseAJour maj; boolean lance; long quitte;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = getWindow().getAttributes(); p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(p); }
    vue = new WebView(this); vue.setBackgroundColor(0xff101a20); vue.setOverScrollMode(View.OVER_SCROLL_NEVER); setContentView(vue); pleinEcran();
    WebSettings s = vue.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100);
    vue.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return fichier(r); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOTE.equals(r.getUrl().getHost()); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    vue.setWebChromeClient(new WebChromeClient());
    try {
      String t = "" + getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
      maj = new MiseAJour("jpotron/ombre-de-sarrane", new java.io.File(getNoBackupFilesDir(), "maj"), t, getAssets().open("empreintes.txt"), c -> getAssets().open("jeu/" + c));
    } catch (Exception e) { maj = null; }   // la copie contenue dans l'application suffit
    demarrer();
  }

  /** Au plus 3 s d'attente (8 s si une nouvelle version arrive), puis la page s'ouvre ; une mise à jour plus longue servira à la prochaine ouverture. */
  void demarrer() {
    horloge.postDelayed(() -> { if (maj == null || !maj.nouveau) lancer(false); }, 3000); horloge.postDelayed(() -> lancer(false), 8000);
    new Thread(() -> { boolean n = maj != null && maj.verifier(plafond()); runOnUiThread(() -> lancer(n)); }).start();
  }
  void lancer(boolean maJour) { if (lance || isDestroyed()) return; lance = true; if (maJour) maj.activer(); vue.loadUrl("https://" + HOTE + "/index.html"); }
  long plafond() { try { return getSystemService(android.net.ConnectivityManager.class).isActiveNetworkMetered() ? 20000000L : Long.MAX_VALUE; } catch (Exception e) { return 20000000L; } }

  WebResourceResponse fichier(WebResourceRequest r) {
    String hote = r.getUrl().getHost(); if (POLICES.contains(hote)) return null;   // polices du titre : chargées normalement, facultatives hors ligne
    Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
    try {
      if (!HOTE.equals(hote)) throw new java.io.FileNotFoundException();
      String c = r.getUrl().getPath().substring(1); if (c.isEmpty()) c = "index.html";
      InputStream i = maj == null ? getAssets().open("jeu/" + c) : maj.ouvrir(c);
      String t = TYPES.get(c.substring(c.lastIndexOf('.') + 1));
      return new WebResourceResponse(t == null ? "application/octet-stream" : t, t != null && t.startsWith("text/") ? "utf-8" : null, 200, "OK", h, i);
    } catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", h, new ByteArrayInputStream(new byte[0])); }
  }

  @SuppressWarnings("deprecation") void pleinEcran() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  @Override public void onWindowFocusChanged(boolean actif) { super.onWindowFocusChanged(actif); if (actif) pleinEcran(); }

  /** Retour : pause pendant la bataille, puis menu ; depuis le menu, on quitte le jeu. */
  @Override public void onBackPressed() { vue.evaluateJavascript("!!(window.retour&&window.retour())", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
  @Override protected void onPause() { super.onPause(); vue.evaluateJavascript("window.veille&&window.veille()", null); vue.onPause(); quitte = SystemClock.elapsedRealtime(); }
  @Override protected void onResume() { super.onResume(); vue.onResume(); pleinEcran();
    // Revenu après plus de 10 minutes : on regarde s'il y a du nouveau, sans jamais interrompre une bataille.
    if (lance && maj != null && quitte > 0 && SystemClock.elapsedRealtime() - quitte > 600000) { quitte = 0; new Thread(() -> { if (maj.verifier(plafond())) runOnUiThread(() -> { if (isDestroyed()) return;
      vue.evaluateJavascript("!!(window.auMenu&&window.auMenu())", r -> { if ("true".equals(r)) { maj.activer(); vue.reload(); } }); }); }).start(); }
  }
  @Override protected void onDestroy() { horloge.removeCallbacksAndMessages(null); vue.destroy(); super.onDestroy(); }
}
