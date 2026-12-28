# Kpakpato !

Jeu original de Barack : on fait passer une rumeur de voisin en voisin avec un doigt, sans traverser le regard de la personne concernée. La phrase grossit à chaque voisin.

- `niveaux.js` : les 8 niveaux (positions, maisons, textes) et les règles du regard. `node outils/verifier.cjs /tmp/chemins.json` prouve que chaque niveau est faisable.
- `jeu.js` : accueil, partie, sons. `art.js` : dessins SVG des personnages.
- `node outils/test.cjs /tmp/chemins.json /tmp/captures` : joue tout au doigt sur tablette, téléphone et paysage.
- Sauvegarde sur l'appareil : clé `kpakpato-1`, à garder.
