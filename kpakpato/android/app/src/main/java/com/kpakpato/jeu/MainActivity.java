package com.kpakpato.jeu;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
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

/** Le jeu tourne dans une WebView, avec ses fichiers lus dans l'application. */
public class MainActivity extends ComponentActivity {
    private static final String ADRESSE = "https://appassets.androidplatform.net/www/index.html";
    private WebView jeu;
    private volatile boolean pret;

    @Override
    protected void onCreate(Bundle etat) {
        SplashScreen depart = SplashScreen.installSplashScreen(this);
        super.onCreate(etat);
        long debut = System.currentTimeMillis();
        depart.setKeepOnScreenCondition(() -> !pret && System.currentTimeMillis() - debut < 4000);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        cacherBarres();

        FrameLayout cadre = new FrameLayout(this);
        cadre.setBackgroundColor(getColor(R.color.fond));
        // Rien d'important sous l'encoche ou sous les barres quand elles se montrent.
        ViewCompat.setOnApplyWindowInsetsListener(cadre, (v, i) -> {
            Insets b = i.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        setContentView(cadre);
        ouvrir(cadre);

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
    private void ouvrir(FrameLayout cadre) {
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
        WebViewAssetLoader fichiers = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        jeu.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
                return fichiers.shouldInterceptRequest(q.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                return !"appassets.androidplatform.net".equals(q.getUrl().getHost());
            }

            @Override
            public void onPageFinished(WebView v, String u) {
                pret = true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                cadre.removeView(v); // Android a repris la mémoire : on rouvre le jeu au lieu de planter
                v.destroy();
                ouvrir(cadre);
                return true;
            }
        });
        cadre.addView(jeu, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        jeu.loadUrl(ADRESSE);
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
