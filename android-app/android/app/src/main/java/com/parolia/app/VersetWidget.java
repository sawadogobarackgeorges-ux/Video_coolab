package com.parolia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget d'écran d'accueil : le verset du jour de Parolia (même choix que dans l'appli). */
public class VersetWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        String texte = "L'Eternel est mon berger: je ne manquerai de rien.";
        String ref = "Psaumes 23:1";
        try (InputStream in = context.getAssets().open("public/data/versets.json")) {
            java.io.ByteArrayOutputStream tampon = new java.io.ByteArrayOutputStream();
            byte[] morceau = new byte[16384];
            for (int lu; (lu = in.read(morceau)) != -1; ) tampon.write(morceau, 0, lu);
            JSONArray versets = new JSONArray(tampon.toString(StandardCharsets.UTF_8.name()));
            int n = versets.length();
            long jour = LocalDate.now().toEpochDay();
            JSONObject v = versets.getJSONObject((int) (((jour * 7) % n + n) % n));
            texte = v.getString("text");
            ref = v.getString("ref");
        } catch (Exception ignored) {
        }

        Intent ouvrir = new Intent(context, MainActivity.class);
        ouvrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent clic = PendingIntent.getActivity(context, 0, ouvrir,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        for (int id : ids) {
            RemoteViews vue = new RemoteViews(context.getPackageName(), R.layout.widget_verset);
            vue.setTextViewText(R.id.widget_texte, "« " + texte + " »");
            vue.setTextViewText(R.id.widget_ref, ref);
            vue.setOnClickPendingIntent(R.id.widget_racine, clic);
            manager.updateAppWidget(id, vue);
        }
    }
}
