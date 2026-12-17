# Parolia 2 — l'appli biblique tout-en-un

Expo (React Native, TypeScript) + Supabase. Lecture **100 % hors ligne** : la Bible Louis Segond 1910
est rangée dans l'appli (`assets/bible/`), les notes, surlignages et prières sont gardés sur le téléphone.

## Arborescence

```
parolia-app/
├── app.config.js            configuration Expo (nom, icône, numéro de version)
├── assets/bible/            Bible LSG (66 livres), liste des livres, versets du jour
├── supabase/migrations/     schéma SQL complet avec RLS (0001_parolia.sql)
└── src/
    ├── app/                 écrans (Expo Router)
    │   ├── (tabs)/          Accueil · Bible · Prière · Réglages
    │   ├── lire/[livre]/[chapitre].tsx   lecteur biblique
    │   └── temps-calme.tsx  minuteur guidé
    ├── components/          éléments d'interface communs
    ├── core/                thèmes (clair, sépia, sombre OLED), réglages, stockage local, Supabase, dates
    └── features/
        ├── reader/          Bible hors ligne, annotations, progression et séries
        ├── daily/           verset du jour
        ├── prayer/          carnet de prière
        └── quiet_time/      Temps calme (Lectio Divina)
```

Modules à venir, chacun dans `src/features/` : `study_ai/` (assistant IA via Edge Function),
`memorize/` (mémorisation et répétition espacée), `plans/` (plans de lecture), `community/`
(groupes, mur de prière, église locale).

## Commandes

```bash
npm ci
npx expo start          # développement
npx tsc --noEmit        # vérification des types
npx expo lint           # vérification du style
```

L'APK est construit par GitHub Actions (`.github/workflows/parolia-app-apk.yml`).
