package com.parolia.app;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.webkit.GeolocationPermissions;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import java.util.ArrayList;

public class MainActivity extends BridgeActivity {

    /** Ancre du site à ouvrir (« ia », « lire », « ia=question »…), envoyée par le widget. */
    static final String EXTRA_ANCRE = "parolia_ancre";
    /** « dicter » : lancer la dictée du téléphone puis envoyer la question à Parolia IA. */
    static final String EXTRA_ACTION = "parolia_action";

    private static final String SITE = "https://sawadogobarackgeorges-ux.github.io/Video_coolab/";

    private ActivityResultLauncher<Intent> dictee;
    private ActivityResultLauncher<String> position;
    private String siteQuiDemande;
    private GeolocationPermissions.Callback reponsePosition;

    /** Position approximative seulement : le module d'origine exige aussi la position exacte avant Android 12. */
    private class Navigateur extends BridgeWebChromeClient {
        Navigateur(Bridge pont) { super(pont); }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origine, GeolocationPermissions.Callback reponse) {
            if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                reponse.invoke(origine, true, false);
                return;
            }
            siteQuiDemande = origine;
            reponsePosition = reponse;
            position.launch(Manifest.permission.ACCESS_COARSE_LOCATION);
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ParoliaPont.class);
        registerPlugin(ParoliaAchat.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        position = registerForActivityResult(new ActivityResultContracts.RequestPermission(), accord -> {
            if (reponsePosition != null) reponsePosition.invoke(siteQuiDemande, accord, false);
            reponsePosition = null;
        });
        if (getBridge() != null) getBridge().getWebView().setWebChromeClient(new Navigateur(getBridge()));
        dictee = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), resultat -> {
            Intent data = resultat.getData();
            ArrayList<String> textes = data == null ? null : data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (textes != null && !textes.isEmpty() && !textes.get(0).trim().isEmpty()) {
                ouvrirAncre("ia=" + Uri.encode(textes.get(0).trim()));
            } else {
                ouvrirAncre("ia");
            }
        });
        // Le triangle revient en arrière dans Parolia ; il ne quitte l'appli que depuis l'accueil.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) { moveTaskToBack(true); return; }
                getBridge().getWebView().evaluateJavascript("!!(window.paroliaRetour&&paroliaRetour())",
                    fait -> { if (!"true".equals(fait)) moveTaskToBack(true); });
            }
        });
        traiter(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        traiter(intent);
    }

    private void traiter(Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra(EXTRA_ACTION);
        String ancre = intent.getStringExtra(EXTRA_ANCRE);
        intent.removeExtra(EXTRA_ACTION);
        intent.removeExtra(EXTRA_ANCRE);
        if ("dicter".equals(action)) {
            Intent parler = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            parler.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            parler.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fr-FR");
            parler.putExtra(RecognizerIntent.EXTRA_PROMPT, "Pose ta question sur la Bible");
            try {
                dictee.launch(parler);
            } catch (ActivityNotFoundException e) {
                ouvrirAncre("ia-micro");
            }
        } else if (ancre != null) {
            ouvrirAncre(ancre);
        }
    }

    /** Recharge le site sur la bonne page (le paramètre w force le rechargement). */
    private void ouvrirAncre(String ancre) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        String url = SITE + "?w=" + System.currentTimeMillis() + "#" + ancre;
        getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(url));
    }
}
