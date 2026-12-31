package com.parolia.app;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Ce que le site ne peut pas faire seul dans l'appli : dictée, voix, partage, enregistrement. */
@CapacitorPlugin(name = "ParoliaPont")
public class ParoliaPont extends Plugin {

    private TextToSpeech voix;
    private boolean voixPrete;
    private PluginCall enAttente;
    private int numero;
    private final Map<String, PluginCall> lectures = new ConcurrentHashMap<>();

    /* ---------- Dictée : la fenêtre « Parlez » du téléphone (aucune autorisation à demander) ---------- */

    @PluginMethod
    public void dicter(PluginCall call) {
        Intent parler = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        parler.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        parler.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fr-FR");
        parler.putExtra(RecognizerIntent.EXTRA_PROMPT, "Parle, Parolia t'écoute");
        try {
            startActivityForResult(call, parler, "dicteeFinie");
        } catch (ActivityNotFoundException e) {
            call.reject("indisponible");
        }
    }

    @ActivityCallback
    private void dicteeFinie(PluginCall call, ActivityResult resultat) {
        if (call == null) return;
        String texte = "";
        Intent data = resultat.getData();
        if (resultat.getResultCode() == Activity.RESULT_OK && data != null) {
            ArrayList<String> textes = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (textes != null && !textes.isEmpty()) texte = textes.get(0).trim();
        }
        JSObject r = new JSObject();
        r.put("texte", texte);
        call.resolve(r);
    }

    /* ---------- Widget : la fenêtre « Ajouter à l'écran d'accueil » du téléphone ---------- */

    @PluginMethod
    public void ajouterWidget(PluginCall call) {
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        boolean demande = manager.isRequestPinAppWidgetSupported()
            && manager.requestPinAppWidget(new ComponentName(getContext(), VersetWidget.class), null, null);
        JSObject r = new JSObject();
        r.put("ok", demande);
        call.resolve(r);
    }

    /* ---------- Lecture à voix haute ---------- */

    @PluginMethod
    public void parler(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (voixPrete) {
                lire(call);
                return;
            }
            if (enAttente != null) enAttente.reject("remplacee");
            enAttente = call;
            if (voix != null) return; // la voix est en train de démarrer
            voix = new TextToSpeech(getContext(), etat -> getActivity().runOnUiThread(() -> voixDemarree(etat)));
        });
    }

    private void voixDemarree(int etat) {
        PluginCall call = enAttente;
        enAttente = null;
        if (etat != TextToSpeech.SUCCESS) {
            if (voix != null) voix.shutdown();
            voix = null;
            if (call != null) call.reject("indisponible");
            return;
        }
        voixPrete = true;
        voix.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) {}

            @Override
            public void onDone(String id) {
                finir(id, null);
            }

            @Override
            public void onError(String id) {
                finir(id, "erreur");
            }

            @Override
            public void onStop(String id, boolean interrompue) {
                finir(id, "arretee");
            }
        });
        if (call != null) lire(call);
    }

    private void lire(PluginCall call) {
        String texte = call.getString("texte", "");
        int langue = voix.setLanguage(Locale.forLanguageTag(call.getString("langue", "fr-FR")));
        if (langue < TextToSpeech.LANG_AVAILABLE) {
            call.reject("langue");
            return;
        }
        voix.setSpeechRate(call.getFloat("vitesse", 1f));
        // le moteur refuse les textes trop longs : on lit par morceaux
        int max = TextToSpeech.getMaxSpeechInputLength() - 1;
        String id = "p" + (++numero);
        lectures.put(id, call);
        while (texte.length() > max) {
            int coupe = texte.lastIndexOf(' ', max);
            if (coupe <= 0) coupe = max;
            voix.speak(texte.substring(0, coupe), TextToSpeech.QUEUE_ADD, new Bundle(), id + "-suite");
            texte = texte.substring(coupe);
        }
        if (voix.speak(texte, TextToSpeech.QUEUE_ADD, new Bundle(), id) != TextToSpeech.SUCCESS) finir(id, "erreur");
    }

    private void finir(String id, String erreur) {
        PluginCall call = lectures.remove(id);
        if (call == null) return;
        if (erreur == null) call.resolve();
        else call.reject(erreur);
    }

    @PluginMethod
    public void taire(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (enAttente != null) {
                enAttente.reject("arretee");
                enAttente = null;
            }
            if (voix != null && voixPrete) voix.stop();
            for (String id : lectures.keySet()) finir(id, "arretee");
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (voix != null) voix.shutdown();
        voix = null;
        voixPrete = false;
    }

    /* ---------- Partage et enregistrement ---------- */

    private static String nomSur(PluginCall call) {
        return call.getString("nom", "parolia").replaceAll("[^A-Za-z0-9._-]", "_");
    }

    private Uri fichierPartage(PluginCall call, String donnees) throws IOException {
        File dossier = new File(getContext().getCacheDir(), "partage");
        if (!dossier.isDirectory() && !dossier.mkdirs()) throw new IOException("dossier");
        File f = new File(dossier, nomSur(call));
        try (OutputStream s = new FileOutputStream(f)) {
            s.write(Base64.decode(donnees, Base64.DEFAULT));
        }
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
    }

    @PluginMethod
    public void partager(PluginCall call) {
        try {
            Intent envoi = new Intent(Intent.ACTION_SEND);
            String donnees = call.getString("donnees");
            envoi.setType(donnees == null ? "text/plain" : call.getString("type", "*/*"));
            String texte = call.getString("texte");
            if (texte != null) envoi.putExtra(Intent.EXTRA_TEXT, texte);
            if (donnees != null) {
                Uri uri = fichierPartage(call, donnees);
                envoi.putExtra(Intent.EXTRA_STREAM, uri);
                envoi.setClipData(ClipData.newRawUri("", uri));
                envoi.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            }
            getActivity().startActivity(Intent.createChooser(envoi, "Partager"));
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("partage impossible");
        }
    }

    @PluginMethod
    public void enregistrer(PluginCall call) {
        // Avant Android 10, écrire dans Téléchargements demande une autorisation : on propose le partage
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            partager(call);
            return;
        }
        String donnees = call.getString("donnees");
        if (donnees == null) {
            call.reject("vide");
            return;
        }
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, nomSur(call));
        v.put(MediaStore.MediaColumns.MIME_TYPE, call.getString("type", "application/octet-stream"));
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        try {
            Uri uri = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (uri == null) throw new IOException("insertion");
            try (OutputStream s = getContext().getContentResolver().openOutputStream(uri)) {
                if (s == null) throw new IOException("ouverture");
                s.write(Base64.decode(donnees, Base64.DEFAULT));
            }
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("enregistrement impossible");
        }
    }

    /* ---------- « Continuer avec Google » : la fenêtre des comptes du téléphone ---------- */

    @PluginMethod
    public void google(PluginCall call) {
        String client = call.getString("client"), nonce = call.getString("nonce");
        if (client == null || nonce == null) {
            call.reject("client");
            return;
        }
        GetCredentialRequest demande = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(client).setNonce(nonce).build())
            .build();
        CredentialManager.create(getContext()).getCredentialAsync(getActivity(), demande, null, ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse reponse) {
                    Credential c = reponse.getCredential();
                    if (!(c instanceof CustomCredential) || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                        call.reject("type");
                        return;
                    }
                    try {
                        call.resolve(new JSObject().put("jeton", GoogleIdTokenCredential.createFrom(c.getData()).getIdToken()));
                    } catch (RuntimeException e) {
                        call.reject("jeton");
                    }
                }

                @Override
                public void onError(GetCredentialException e) {
                    String detail = String.valueOf(e.getMessage());
                    // Google signale aussi une clé de signature inconnue comme une annulation, avec le code [16]
                    boolean annule = e instanceof GetCredentialCancellationException && !detail.contains("[16]");
                    call.reject(annule ? "annule" : e.getType() + " : " + detail);
                }
            });
    }

    @PluginMethod
    public void googleSortir(PluginCall call) {
        CredentialManager.create(getContext()).clearCredentialStateAsync(new ClearCredentialStateRequest(), null, ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<Void, ClearCredentialException>() {
                @Override
                public void onResult(Void rien) {
                    call.resolve();
                }

                @Override
                public void onError(ClearCredentialException e) {
                    call.reject(e.getType());
                }
            });
    }
}
