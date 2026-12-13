# Video_coolab

Générateur de vidéos verticales (TikTok / Reels / Shorts) **100 % par le code** :
des petits personnages voxel sur des gradins sont éliminés un par un
(« Né le 9 juin ? Éliminé ! »). Le dernier debout gagne.

- Scène 3D : [Three.js](https://threejs.org) (`src/main.js`)
- Rendu image par image dans Chromium sans écran (Playwright), donc la vidéo est fluide et identique à chaque rendu
- Encodage MP4 1080×1920 30 fps avec ffmpeg, et bande-son générée elle aussi par le code (`lib/audio.mjs`)

## Utiliser Google Colab (sans rien installer)

[![Ouvrir dans Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/sawadogobarackgeorges-ux/Video_coolab/blob/ccr-1e9aeadf-19dmjo/Video_coolab.ipynb)

Ouvre `Video_coolab.ipynb` dans Colab, puis exécute les cellules dans l'ordre :
installation, réglages (formulaire), aperçu, rendu et téléchargement.

## Installation sur ton ordinateur

Il faut Node.js 18 ou plus récent, ainsi que ffmpeg.

```bash
npm install
npx playwright install chromium
```

## Utilisation

```bash
# vidéo complète -> out/juin.mp4
node render.mjs configs/juin.json

# rendu rapide en demi-résolution pour tester
node render.mjs configs/juin.json --scale 0.5 --out out/test.mp4

# choisir le nombre de rendus en parallèle (par défaut : un par cœur du processeur)
node render.mjs configs/juin.json --workers 4

# essayer d'utiliser la carte graphique (plus rapide selon la machine)
node render.mjs configs/juin.json --gpu

# une seule image (pour vérifier le cadrage), ici l'image 300
node render.mjs configs/juin.json --still 300

# aperçu en temps réel dans le navigateur
node preview.mjs configs/juin.json   # puis ouvrir l'URL affichée
```

## Temps de rendu

La vidéo est découpée en morceaux rendus en parallèle (un par cœur), puis recollés.
Pour une vidéo de 40 s en 1080×1920 sur un processeur 4 cœurs sans carte graphique : environ 2 minutes
(contre 6 minutes en rendu simple). Plus il y a de cœurs, plus c'est rapide.

Pour régler une vidéo sans attendre : `node preview.mjs` (temps réel), `--still` (une image)
ou `--scale 0.5` (4 fois moins de pixels).

## Créer une nouvelle vidéo

Copie `configs/juin.json` et modifie-la :

| Clé | Rôle |
|---|---|
| `title`, `subtitle` | texte en haut de l'écran |
| `cardHeader` | en-tête du calendrier (`"JUILLET"`, `"PRÉNOM"`…) |
| `count` | nombre de personnages (numérotés 1..count) |
| `labels` | à la place de `count`, une liste libre : `["A","B","C",…]` |
| `seed` | change l'ordre d'élimination et les tenues |
| `winner` | impose le gagnant (ex. `"14"`) ; `null` = tirage au sort |
| `winnerText`, `winnerText2` | texte de fin (`{label}` et `{cardHeader}` sont remplacés) |
| `roundStartSec`, `roundEndSec`, `finalRoundsSec` | rythme : ça accélère, puis ralentit pour les dernières éliminations |
| `introSec`, `outroSec`, `fps`, `width`, `height` | durée et format |
| `theme` | couleurs (`sky`, `grass`, `sand`, `stone`, `stoneDark`, `accent`, `banner`) |

Exemples fournis : `configs/lettres.json` (« Ton prénom commence par… ») et `configs/signes.json` (signes astrologiques).

## Structure

```
render.mjs        pilote le rendu : navigateur, images, ffmpeg, son
preview.mjs       aperçu temps réel
src/main.js       la scène : décor, personnages, physique des chutes, bannière, textes
lib/audio.mjs     sons synthétisés (tic, croix, pop, chute, fanfare, rythme)
configs/*.json    une config = une vidéo
```

## Pistes d'idées

Mois de naissance, signe astrologique, première lettre du prénom, pays, couleurs préférées…
Sur TikTok, tu peux remplacer la bande-son générée par un son tendance au moment de publier.
