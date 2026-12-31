package com.parolia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.StyleSpan;
import android.widget.RemoteViews;
import java.time.LocalDate;

/**
 * Widget « Parolia IA » : le dialogue biblique du jour (un thème par jour, deux personnages
 * et leurs versets Louis Segond 1910) et une barre pour poser sa question à Parolia IA.
 * Petit format : une seule réplique. Grand format : les deux.
 * (Le nom de la classe reste VersetWidget pour que les widgets déjà posés se mettent à jour.)
 */
public class VersetWidget extends AppWidgetProvider {

    /** Un personnage, son emoji, sa parole (texte exact LSG 1910) et la référence. */
    private static final class Replique {
        final String emoji, nom, texte, ref;
        Replique(String emoji, String nom, String texte, String ref) {
            this.emoji = emoji; this.nom = nom; this.texte = texte; this.ref = ref;
        }
    }

    private static final class Dialogue {
        final String theme;
        final Replique a, b;
        Dialogue(String theme, Replique a, Replique b) { this.theme = theme; this.a = a; this.b = b; }
    }

    private static final Dialogue[] DIALOGUES = {
        new Dialogue("Sagesse",
            new Replique("👑", "Salomon", "Combien acquérir la sagesse vaut mieux que l'or!", "Proverbes 16:16"),
            new Replique("🧔", "Jacques", "Si quelqu'un d'entre vous manque de sagesse, qu'il la demande à Dieu… et elle lui sera donnée.", "Jacques 1:5")),
        new Dialogue("Peur",
            new Replique("🎵", "David", "L'Eternel est ma lumière et mon salut: De qui aurais-je crainte?", "Psaumes 27:1"),
            new Replique("✨", "Jésus", "Que votre coeur ne se trouble point, et ne s'alarme point.", "Jean 14:27")),
        new Dialogue("Amour",
            new Replique("🧔", "Paul", "La charité est patiente, elle est pleine de bonté.", "1 Corinthiens 13:4"),
            new Replique("🕊️", "Jean", "Dieu est amour; et celui qui demeure dans l'amour demeure en Dieu.", "1 Jean 4:16")),
        new Dialogue("Pardon",
            new Replique("🎣", "Pierre", "Seigneur, combien de fois pardonnerai-je à mon frère, lorsqu'il péchera contre moi?", "Matthieu 18:21"),
            new Replique("✨", "Jésus", "Je ne te dis pas jusqu'à sept fois, mais jusqu'à septante fois sept fois.", "Matthieu 18:22")),
        new Dialogue("Espérance",
            new Replique("📜", "Jérémie", "Projets de paix et non de malheur, afin de vous donner un avenir et de l'espérance.", "Jérémie 29:11"),
            new Replique("🧔", "Paul", "Que le Dieu de l'espérance vous remplisse de toute joie et de toute paix dans la foi.", "Romains 15:13")),
        new Dialogue("Force",
            new Replique("🧔", "Paul", "Je puis tout par celui qui me fortifie.", "Philippiens 4:13"),
            new Replique("📜", "Ésaïe", "Ceux qui se confient en l'Eternel renouvellent leur force.", "Ésaïe 40:31")),
        new Dialogue("Prière",
            new Replique("✨", "Jésus", "Demandez, et l'on vous donnera; cherchez, et vous trouverez; frappez, et l'on vous ouvrira.", "Matthieu 7:7"),
            new Replique("🧔", "Paul", "Ne vous inquiétez de rien; mais en toute chose faites connaître vos besoins à Dieu par des prières.", "Philippiens 4:6")),
    };

    static Dialogue dialogueDuJour() {
        long jour = LocalDate.now().toEpochDay();
        return DIALOGUES[(int) (((jour % DIALOGUES.length) + DIALOGUES.length) % DIALOGUES.length)];
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) dessiner(context, manager, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        dessiner(context, manager, id);
    }

    private static void dessiner(Context context, AppWidgetManager manager, int id) {
        Bundle options = manager.getAppWidgetOptions(id);
        int hauteur = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        if (hauteur == 0) hauteur = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 220);
        boolean petit = hauteur < 200;

        Dialogue d = dialogueDuJour();
        RemoteViews vue = new RemoteViews(context.getPackageName(), petit ? R.layout.widget_ia_petit : R.layout.widget_ia);

        vue.setTextViewText(R.id.ia_titre, titre());
        vue.setTextViewText(R.id.ia_theme, "Dialogue du jour · " + d.theme);
        vue.setTextViewText(R.id.ia_emoji1, d.a.emoji);
        vue.setTextViewText(R.id.ia_replique1, replique(d.a));
        if (!petit) {
            vue.setTextViewText(R.id.ia_emoji2, d.b.emoji);
            vue.setTextViewText(R.id.ia_replique2, replique(d.b));
        }

        // Toucher la barre ou envoyer : ouvre Parolia IA, prêt à écrire
        PendingIntent ia = lien(context, 1, "ia", null);
        vue.setOnClickPendingIntent(R.id.ia_barre, ia);
        vue.setOnClickPendingIntent(R.id.ia_envoyer, ia);
        vue.setOnClickPendingIntent(R.id.ia_titre_zone, ia);
        // Micro : dictée du téléphone, la question part ensuite à Parolia IA
        PendingIntent micro = lien(context, 2, null, "dicter");
        vue.setOnClickPendingIntent(R.id.ia_micro, micro);
        vue.setOnClickPendingIntent(R.id.ia_micro_haut, micro);
        // Bible : ouvre la lecture
        vue.setOnClickPendingIntent(R.id.ia_bible, lien(context, 3, "lire", null));
        // Le dialogue : Parolia IA l'explique
        String question = "Explique-moi le dialogue du jour sur le thème « " + d.theme + " » : "
            + d.a.nom + " (" + d.a.ref + ") et " + d.b.nom + " (" + d.b.ref + "). Qu'est-ce que cela m'apprend pour aujourd'hui ?";
        vue.setOnClickPendingIntent(R.id.ia_dialogue, lien(context, 4, "ia=" + Uri.encode(question), null));

        manager.updateAppWidget(id, vue);
    }

    private static CharSequence titre() {
        SpannableStringBuilder s = new SpannableStringBuilder("Parolia ");
        int debut = s.length();
        s.append("IA");
        s.setSpan(new ForegroundColorSpan(Color.parseColor("#7B4DDB")), debut, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        s.setSpan(new StyleSpan(Typeface.BOLD_ITALIC), debut, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        int etoile = s.length();
        s.append(" ✦");
        s.setSpan(new ForegroundColorSpan(Color.parseColor("#3D7BF0")), etoile, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return s;
    }

    private static CharSequence replique(Replique r) {
        SpannableStringBuilder s = new SpannableStringBuilder(r.nom);
        s.setSpan(new StyleSpan(Typeface.BOLD), 0, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        s.setSpan(new ForegroundColorSpan(Color.parseColor("#1B2350")), 0, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        s.append(" : « ").append(r.texte).append(" » ");
        int debut = s.length();
        s.append("(").append(r.ref).append(")");
        s.setSpan(new ForegroundColorSpan(Color.parseColor("#6A5A9E")), debut, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return s;
    }

    private static PendingIntent lien(Context context, int code, String ancre, String action) {
        Intent ouvrir = new Intent(context, MainActivity.class);
        ouvrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (ancre != null) ouvrir.putExtra(MainActivity.EXTRA_ANCRE, ancre);
        if (action != null) ouvrir.putExtra(MainActivity.EXTRA_ACTION, action);
        return PendingIntent.getActivity(context, code, ouvrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
