package com.kpakpato.jeu;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Le jeu tourne dans une WebView, avec ses fichiers lus dans l'application, puis dans les nouveautés reçues. */
public class MainActivity extends ComponentActivity {
    private static final String ADRESSE = "https://appassets.androidplatform.net/www/index.html";
    private WebView jeu;
    private static final ExecutorService FOND = Executors.newSingleThreadExecutor();
    private static final long HEURE = 3600_000L;
    private volatile boolean pret;
    private volatile File nouveaute; // dossier des fichiers reçus, null = jeu d'origine
    private volatile boolean arrivee;
    private MiseAJour maj;
    private FrameLayout cadre;
    private long cherche;
    private long parti;

    @Override
    protected void onCreate(Bundle etat) {
        SplashScreen depart = SplashScreen.installSplashScreen(this);
        super.onCreate(etat);
        long debut = System.currentTimeMillis();
        depart.setKeepOnScreenCondition(() -> !pret && System.currentTimeMillis() - debut < 4000);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        cacherBarres();

        maj = new MiseAJour(new File(getNoBackupFilesDir(), "maj"), BuildConfig.CONTENU, BuildConfig.VERSION_CODE, BuildConfig.NOUVEAUTES, MiseAJour.CLE);
        nouveaute = maj.choisir();
        cadre = new FrameLayout(this);
        cadre.setBackgroundColor(getColor(R.color.fond));
        // Rien d'important sous l'encoche ou sous les barres quand elles se montrent.
        ViewCompat.setOnApplyWindowInsetsListener(cadre, (v, i) -> {
            Insets b = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        setContentView(cadre);
        ouvrir();

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                jeu.evaluateJavascript("window.kpRetour ? kpRetour() : 'quitter'", r -> {
                    if (r == null || r.contains("quitter")) moveTaskToBack(true);
                });
            }
        });
    }

    @SuppressLint({"SetJavaScriptEnabled"})
    private void ouvrir() {
        jeu = new WebView(this);
        jeu.setBackgroundColor(getColor(R.color.fond));
        jeu.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings r = jeu.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setMediaPlaybackRequiresUserGesture(false);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        r.setTextZoom(100);
        jeu.addJavascriptInterface(new Pont(), "Pont");
        WebViewAssetLoader.AssetsPathHandler origine = new WebViewAssetLoader.AssetsPathHandler(this);
        WebViewAssetLoader fichiers = new WebViewAssetLoader.Builder().addPathHandler("/", chemin -> {
            WebResourceResponse r1 = recu(chemin);
            return r1 != null ? r1 : origine.handle(chemin);
        }).build();
        jeu.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
                WebResourceResponse r1 = fichiers.shouldInterceptRequest(q.getUrl());
                String s = q.getUrl().getScheme();
                if (r1 != null || !"http".equals(s) && !"https".equals(s)) return r1;
                return new WebResourceResponse("text/plain", "utf-8", 403, "Interdit", null, new ByteArrayInputStream(new byte[0])); // la page n'a jamais accès à internet
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                return !"appassets.androidplatform.net".equals(q.getUrl().getHost());
            }

            @Override
            public void onPageFinished(WebView v, String u) {
                pret = true;
                v.evaluateJavascript("typeof kpRetour === 'function' && !!document.querySelector('#appli > *')", r1 -> {
                    Log.i("Kpakpato", "contenu " + (nouveaute == null ? "origine" : nouveaute.getName()) + " " + r1);
                    if ("true".equals(r1)) maj.valider(nouveaute);
                });
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                cadre.removeView(v); // Android a repris la mémoire : on rouvre le jeu au lieu de planter
                v.destroy();
                ouvrir();
                return true;
            }
        });
        cadre.addView(jeu, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        jeu.loadUrl(ADRESSE);
    }

    /** Un fichier reçu par mise à jour, ou null s'il n'a pas changé. */
    private WebResourceResponse recu(String chemin) {
        File d = nouveaute;
        if (d == null || !chemin.startsWith("www/")) return null;
        File f = new File(d, chemin.substring(4));
        try {
            if (!f.isFile() || !f.getCanonicalPath().startsWith(d.getCanonicalPath() + File.separator)) return null;
            String n = f.getName(), t = n.endsWith(".js") ? "text/javascript" : n.endsWith(".css") ? "text/css" : n.endsWith(".html") ? "text/html"
                    : n.endsWith(".webp") ? "image/webp" : n.endsWith(".mp4") ? "video/mp4" : n.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
            return new WebResourceResponse(t, t.startsWith("text/") ? "utf-8" : null, new FileInputStream(f));
        } catch (IOException e) {
            return null;
        }
    }

    /** De temps en temps, en silence : le jeu marche pareil sans internet. */
    private void chercherNouveautes() {
        long t = System.currentTimeMillis();
        if (arrivee || cherche != 0 && t - cherche < 3 * HEURE) return;
        cherche = t;
        ConnectivityManager c = getSystemService(ConnectivityManager.class);
        long limite = c == null || c.isActiveNetworkMetered() ? 12L << 20 : 200L << 20; // les gros envois attendent le wifi
        FOND.execute(() -> {
            try {
                arrivee = maj.chercher(limite);
                Log.i("Kpakpato", "nouveautés " + arrivee);
            } catch (Exception e) {
                Log.i("Kpakpato", "pas de nouveautés : " + e.getMessage());
            }
        });
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (arrivee && parti != 0 && System.currentTimeMillis() - parti > HEURE / 4) { // de retour après une pause : on montre la nouveauté
            arrivee = false;
            nouveaute = maj.choisir();
            cadre.removeView(jeu);
            jeu.destroy();
            ouvrir();
        }
        chercherNouveautes();
    }

    @Override
    protected void onStop() {
        super.onStop();
        parti = System.currentTimeMillis();
    }

    private void cacherBarres() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onWindowFocusChanged(boolean oui) {
        super.onWindowFocusChanged(oui);
        if (oui) cacherBarres();
    }

    @Override
    protected void onPause() {
        super.onPause();
        jeu.onPause(); // coupe la musique quand on quitte le jeu
    }

    @Override
    protected void onResume() {
        super.onResume();
        jeu.onResume();
    }

    /** Ce que la page demande au téléphone. */
    private class Pont {
        @JavascriptInterface
        public void partager(String texte) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texte);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, getString(R.string.partager))));
        }

        @JavascriptInterface
        public void ouvrir(String adresse) {
            if (!adresse.startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(adresse)));
                } catch (ActivityNotFoundException e) {
                    // pas de navigateur : la page de confidentialité est aussi résumée dans le jeu
                }
            });
        }
    }
}
