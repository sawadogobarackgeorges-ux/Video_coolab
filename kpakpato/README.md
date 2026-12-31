# Kpakpato !

Jeu original de Barack. On touche un voisin et la rumeur y va toute seule. Les yeux du surveillant tournent d'une personne à l'autre (`veille` dans `niveaux.js`) et un rond de lumière montre où ils se posent : il ne faut pas y passer. Barack n'a aimé ni la première version (traîner le personnage entre des triangles de lumière), ni la deuxième (garder le doigt appuyé, trop difficile) : ne pas y revenir. La phrase grossit à chaque voisin, avec une logique (donc, alors…) et une chute.

- `niveaux.js` : lieux (`LIEUX`, zones où l'on ne marche pas), 162 niveaux (dont 118 scènes `souffle` où c’est le mot qui voyage, sans marcheur), position des yeux (`GENS`), sens et jambes pour la marche (`SENS`, `JAMBES`), règles communes.
- `jeu.js`, `style.css` : écrans des visuels de Barack et partie. Toute l'image est visible ; en portrait, la place libre montre de près le voisin et le surveillant (`caler`, `portrait`).
- `vivant.js` : fait bouger doucement des zones d'une image (têtes, linge, feuilles) sans la redessiner, sur l'accueil (`VIES`) et dans les scènes.
- `img/` : images de Barack (Google Flow). `python3 -I outils/decouper.py dossier img [planche.jpg]` détoure les personnages, `python3 outils/scenes.py dossier` prépare les décors, `node outils/objets.cjs` dessine les petits obstacles. Ensuite toujours `python3 outils/tailles.py`.
- `node outils/joue_tout.cjs - telephone|tablette|paysage [ids]` joue tous les niveaux dans le vrai jeu (un dossier à la place de `-` fait des captures).
- `node outils/test.cjs captures [format]` joue au doigt, se fait prendre et touche tous les boutons.
- Sauvegarde sur l'appareil : clé `kpakpato-1`, à garder.

## Le fil

Dans les scènes `souffle`, un fil relie ceux qui savent. Les ciseaux (`ciseaux`) le coupent si la bulle les touche en avançant, et ramènent au dernier voisin sans perdre de cœur. L'anneau (`anneaux`, `k` = nombre de voisins déjà prévenus) est traversé tout seul avant le voisin suivant. Tous deux sont placés automatiquement à la fin de `niveaux.js`.

## Les écrans dessinés

`ecrans.js` décrit les écrans de Barack (trois styles, `a`, `b` et `c`, au choix dans Paramètres) : image entière `img/ecran_<style>_<nom>.webp`, zones à toucher et retouches (nombres, étoiles, interrupteurs) en pixels sur 768 × 1376. `outils/ecrans.py` les prépare, avec les deux morceaux de carte et les trois boutons d'aide (mégaphone, observer, se cacher). `HEROS` liste les personnages à débloquer avec les pièces.

## Les enquêtes

`enquetes.js` : trois lieux (`SCENES`, traits de chaque personne) et 18 affaires (`ENQUETES`). Chacun dit la vérité, sauf le coupable. `outils/enquetes.cjs` vérifie qu'il n'y a qu'une seule réponse, `outils/test_enquetes.cjs` les joue toutes, avec le tableau et le vestiaire. `outils/logo.py` pose le même logo sur tous les écrans (à lancer après `ecrans.py`), puis `outils/vestiaire.py` prépare les accessoires, les habits de couleur et la loge.

Les séquences « attrapé » (`video/attrape.mp4`, tirée de la vidéo de Barack, puis le tampon) et « victoire » (étoiles, feux d'artifice, pièces) sont dans `seance`, `tampon` et `etincelles` de `jeu.js`. Elles sont coupées si l'appareil demande moins d'animations.

## Les voisins qui déforment la rumeur

`rumeurs.js` (`DEFORME`) : les 5 premiers niveaux. On prévient 3 voisins sur 4 ; chacun change un morceau de la phrase (exagère, entend mal, voit l'amour partout, fait peur) et celui qu'on laisse décide de la fin (4 fins, gardées dans `sauve.fins`). Pour un nouveau niveau : une entrée dans `DEFORME`, puis les voix.

## Les sons

- `sons.js` : bruitages CC0 (`python3 outils/sons.py`), usage commercial permis sans citer personne.
- `musiques.js` : deux boucles de `outils/musique/` (`python3 outils/musique.py`), composées avec ACE-Step 1.5 (licence MIT) et coupées par `outils/boucle.py`.
- `voix/<niveau>.js` : voix fabriquées avec Qwen3-TTS VoiceDesign (Apache 2.0). `outils/voix.py` fait plusieurs prises, une transcription (Whisper) garde la plus claire, `outils/voix_paquets.py` les range. Le niveau les charge à son ouverture (`chercher`, `parle`).
- `node outils/test_sons.cjs` mesure ce qui sort vraiment.

## Android

`android/` : le jeu dans une WebView, fichiers dans l'application, sans permission internet. Le workflow `kpakpato-android.yml` construit le .aab non signé et un .apk d'essai (version préalable GitHub `kpakpato-nonsigne`). Signature à part avec la clé rangée hors du dépôt. Augmenter `versionCode` à chaque envoi. `window.kpRetour` gère le bouton Retour, `Pont` le partage.

## Mises à jour automatiques

L'application (à partir de la 1.1, versionCode 2) vient chercher seule ses nouveautés dans la version GitHub `kpakpato-maj` (`MiseAJour.java`) : annonce signée, somme vérifiée, retour en arrière si le jeu ne démarre pas trois fois.
Pour envoyer une nouveauté : changer le jeu, le tester, `python3 outils/maj.py <clé privée des mises à jour>`, puis commit et push (`.github/kpakpato-maj/`). Un nouveau .aab n'est nécessaire que pour `android/`, l'icône ou les permissions ; lancer alors `outils/maj.py base` après avoir augmenté `versionCode`.
Pousser `.github/kpakpato-appareil/` lance l'essai sur un Android simulé (captures dans la version `kpakpato-essais`).
