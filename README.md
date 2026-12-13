# Video_coolab

Générateur de vidéos verticales (TikTok / Reels / Shorts) **100 % par le code** :
des petits personnages voxel sur des gradins sont éliminés un par un
(« Né le 9 juin ? Éliminé ! »). Le dernier debout gagne.

- Scène 3D : [Three.js](https://threejs.org) (`src/main.js`)
- Rendu image par image dans Chromium sans écran (Playwright), donc la vidéo est fluide et identique à chaque rendu
- Encodage MP4 1080×1920 30 fps avec ffmpeg, et bande-son générée elle aussi par le code (`lib/audio.mjs`)

## Installation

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

# une seule image (pour vérifier le cadrage), ici l'image 300
node render.mjs configs/juin.json --still 300

# aperçu en temps réel dans le navigateur
node preview.mjs configs/juin.json   # puis ouvrir l'URL affichée
```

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

Exemple fourni : `configs/lettres.json` (« Ton prénom commence par… »).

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
