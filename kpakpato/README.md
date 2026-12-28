# Kpakpato !

Jeu original de Barack : on fait passer une rumeur de voisin en voisin avec un doigt, sans traverser la lumière (regard, torche, phares) de ceux qui surveillent. La phrase grossit à chaque voisin.

- `niveaux.js` : les 10 niveaux, l'album et les règles du regard. `node outils/verifier.cjs /tmp/chemins.json` prouve que chaque niveau est faisable.
- `jeu.js`, `style.css` : écrans du visuel de Barack (accueil, paramètres, niveaux, personnages, partie, pause, pris, bravo). `decors.js` : décors dessinés par le code.
- `img/` : images de Barack (Google Flow), détourées par `python3 -I outils/decouper.py dossier_planches img`, puis `python3 outils/tailles.py`.
- `node outils/test.cjs /tmp/chemins.json /tmp/captures [tablette|telephone|paysage]` : joue tout et touche tous les boutons.
- Sauvegarde sur l'appareil : clé `kpakpato-1`, à garder.
