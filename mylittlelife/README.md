# My Little Life

Jeu de maison de poupée (navigateur, sans compilation) monté avec les images 2D de Barack. Ouvrir par un serveur web (`python3 -m http.server`).

- `lieux.js` : lieux, personnages, objets, surfaces, sièges ; `NAV` : murs, meubles, portes et actions.
- `jeu.js` : doigt, joystick, caméra, collisions, tiroir, création de personnage. Sauvegarde sur l'appareil : clé `mylittlelife-1`, à garder.
- `mannequin.js` : personnage créé, assemblé à partir de calques.
- `poses.js` : fichier généré par `outils/exporte.py`.
- `paquets/` : petites images regroupées par `outils/paquets.py`. À refaire après tout changement dans `images/`.
- `outils/` : découpe (SAM) et nettoyage (LaMa) des images d'origine ; les chemins sont ceux de la machine de travail.
