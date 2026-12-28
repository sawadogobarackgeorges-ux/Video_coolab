# Tchié ! Les différences (mis de côté le 27/12/2026)

Jeu des différences + puzzle, page web sans installation. Barack a demandé d'arrêter pour créer un jeu original. Rien n'est publié.

- `art.js` : boîte à dessins SVG (personnages, chèvre, objets), réutilisable dans d'autres jeux.
- `scenes.js` : 6 scènes ; `D(id, original, modifié)` déclare une différence.
- `reperes.js` : généré par `node outils/reperes.cjs` après tout changement de dessin.
- `jeu.js`, `style.css` : 12 niveaux, puzzle. Tests : `node outils/test.cjs`.
