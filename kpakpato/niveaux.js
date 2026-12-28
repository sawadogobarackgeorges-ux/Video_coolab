// Un lieu fait L x H. Chaque élément : [image, x du centre, y des pieds, hauteur].
// v = ceux qui surveillent, amis = voisins à prévenir, m = obstacles (cachent la vue et bloquent le passage), o = ce qui traverse (à éviter).
// Après tout changement : node outils/verifier.cjs /tmp/chemins.json
const HAUTL = 2040, E = .85, px = l => l.map(v => Math.round(v * E)); // l'image du village est mesurée en pixels
const HD = 1560 / 2576, hd = l => l.map(v => Math.round(v * HD)); // les grands décors sont mesurés sur une largeur de 2576
const large = (img, haut, ...haies) => ({ img: 'fond_' + img, L: 1560, H: 871, h: 200, sol: [hd([0, 0, 2576, haut])], haies: haies.map(hd) });
const scene = img => ({ img: 'fond_' + img, L: 1560, H: 871, h: 120, sol: [], souffle: 1 }); // ici, c'est le mot qui voyage de bouche à oreille
const mp = l => l.map(v => Math.round(v * 1560 / 1376)); // les autres décors sont mesurés sur une largeur de 1376
const moyen = (img, haut, ...haies) => ({ img: 'fond_' + img, L: 1560, H: 871, h: 200, sol: [mp([0, 0, 1376, haut])], haies: haies.map(mp) });
const LIEUX = {
  classe: scene('classe'), poste: scene('poste'), cuisine: scene('cuisine'), bain: scene('bain'), chambre: scene('chambre'),
  toit: moyen('toit', 500, [0, 560, 160, 170], [210, 540, 100, 60], [740, 420, 130, 100], [820, 0, 230, 540], [1060, 0, 316, 670], [870, 670, 506, 98], [790, 690, 70, 78]),
  cafe: moyen('cafe', 460, [0, 400, 170, 180], [180, 460, 310, 190], [0, 590, 110, 178], [170, 700, 220, 68], [860, 330, 230, 145], [1010, 430, 280, 180], [1030, 660, 346, 108]),
  bureau: moyen('bureau', 430, [100, 430, 440, 260], [530, 590, 80, 90], [890, 430, 370, 270], [810, 590, 80, 90], [0, 0, 190, 560], [1200, 0, 176, 570]),
  salon: moyen('salon', 595, [560, 540, 280, 125], [0, 0, 310, 620], [20, 400, 180, 330], [1190, 0, 186, 740], [1020, 400, 240, 250]),
  clinique: moyen('clinique', 530, [0, 0, 330, 630], [70, 400, 140, 325], [950, 0, 270, 690], [1230, 0, 146, 768]),
  rue_large: moyen('rue_large', 430),
  port: moyen('port', 460, [0, 0, 330, 550], [100, 560, 120, 50], [0, 600, 90, 168], [1150, 0, 226, 560], [1210, 610, 166, 158]),
  barbier: moyen('barbier', 590, [320, 500, 100, 145], [640, 500, 100, 145], [1000, 500, 100, 145], [1220, 500, 156, 130], [0, 0, 60, 720], [1320, 0, 56, 720]),
  gare: moyen('gare', 470, [120, 380, 220, 110], [690, 380, 195, 110], [1290, 380, 86, 110], [487, 400, 43, 110], [1030, 400, 42, 110]),
  boulangerie: moyen('boulangerie', 540, [370, 0, 890, 628], [0, 480, 175, 155], [1250, 0, 126, 670]),
  manguiers: moyen('manguiers', 470, [100, 430, 170, 180], [1120, 430, 140, 180], [0, 600, 130, 168], [1240, 600, 136, 168], [220, 420, 120, 120]),
  bibliotheque: large('bibliotheque', 740, [0, 0, 700, 1130], [690, 0, 210, 930], [900, 0, 160, 800], [630, 900, 170, 210], [1180, 680, 270, 100], [1070, 800, 480, 190], [920, 1090, 780, 230], [1690, 650, 250, 190], [1870, 780, 130, 260], [1960, 450, 616, 600], [180, 900, 190, 290], [0, 1050, 170, 370], [2380, 980, 196, 440]),
  stade: large('stade', 580, [30, 460, 390, 370], [2165, 460, 380, 370]),
  arret_bus: large('arret_bus', 800, [870, 780, 95, 155], [1290, 640, 850, 280], [2190, 680, 130, 210], [0, 600, 340, 260], [2370, 600, 206, 250]),
  jardin: large('jardin', 760, [0, 640, 470, 260], [0, 900, 370, 300], [0, 1200, 760, 238], [830, 800, 720, 240], [2060, 760, 380, 170], [2460, 700, 116, 270], [2020, 1190, 556, 248]),
  chantier: large('chantier', 790, [0, 700, 660, 330], [640, 700, 230, 200], [1060, 830, 280, 70], [1200, 1030, 480, 160], [1500, 0, 1076, 880], [1740, 0, 836, 1100], [1850, 1130, 726, 210], [240, 1090, 290, 260], [655, 1250, 135, 140], [1690, 1320, 90, 60], [2130, 1240, 446, 198], [0, 1220, 200, 218]),
  laverie: large('laverie', 880, [0, 0, 270, 1330], [270, 0, 190, 1170], [460, 0, 140, 1080], [600, 900, 220, 200], [270, 1150, 300, 180], [960, 790, 590, 420], [1290, 1050, 290, 280], [1550, 920, 210, 290], [1940, 0, 236, 1080], [2170, 0, 406, 1330], [2090, 1120, 310, 230]),
  colline: large('colline', 670, [400, 860, 720, 190], [0, 560, 430, 420], [0, 1050, 330, 388], [1980, 760, 596, 260], [1470, 1200, 1106, 238], [1540, 590, 450, 130]),
  plage: large('plage', 640, [0, 0, 1000, 750], [0, 0, 900, 900], [0, 0, 800, 1030], [0, 0, 680, 1200], [0, 1180, 560, 258], [1700, 0, 876, 690], [1890, 690, 686, 190], [2060, 860, 516, 130], [2260, 960, 316, 130], [1730, 1110, 330, 185], [800, 980, 320, 130], [1390, 620, 200, 130]),
  marche_jour: large('marche_jour', 620, [0, 0, 610, 1060], [0, 960, 260, 220], [390, 830, 330, 250], [590, 0, 350, 740], [1130, 0, 390, 590], [1960, 0, 616, 960], [2080, 960, 496, 180]),
  ecole: large('ecole', 960, [220, 950, 300, 220], [530, 900, 200, 150], [85, 1050, 115, 160], [2200, 900, 50, 180], [1800, 1190, 480, 200], [2310, 1170, 150, 170], [0, 1230, 420, 208], [2260, 1230, 316, 208]),
  coiffeur: large('coiffeur', 1090, [1470, 940, 380, 220], [2060, 950, 500, 240], [650, 960, 100, 180]),
  marche_nuit: large('marche_nuit', 860, [0, 0, 600, 1200], [0, 1040, 170, 210], [510, 0, 460, 1000], [1660, 0, 420, 990], [2010, 0, 566, 1190], [2430, 980, 146, 270]),
  coiffure: large('coiffure', 1120, [0, 900, 490, 380], [0, 1000, 205, 400], [650, 1050, 175, 118], [1205, 1050, 170, 118], [1580, 900, 480, 262], [2035, 1000, 300, 320], [2370, 1000, 206, 438]),
  case: large('case', 1070, [0, 900, 300, 320], [400, 980, 260, 160], [1170, 980, 440, 120], [1680, 900, 310, 230], [1910, 1040, 170, 100], [2030, 1030, 500, 290], [2340, 1240, 236, 130]),
  cafe_dedans: large('cafe_dedans', 985, [0, 600, 1395, 565], [0, 960, 930, 478], [1500, 930, 440, 220], [1890, 960, 330, 300], [2120, 1000, 456, 438], [2000, 700, 576, 330]),
  arret: { img: 'fond_arret', L: 900, H: HAUTL, sol: [[0, 0, 900, 980]] },
  terrasse: { img: 'fond_terrasse', L: 900, H: HAUTL, sol: [[0, 0, 900, 980]], haies: [[0, 1010, 95, 195], [805, 1010, 95, 195]] },
  serre: { img: 'fond_serre', L: 900, H: HAUTL, sol: [[0, 0, 900, 905]], haies: [[0, 905, 440, 95], [0, 1000, 200, 110], [0, 1110, 265, 110], [0, 1220, 310, 210], [0, 1430, 150, 90], [610, 905, 290, 60], [570, 960, 330, 190], [690, 1150, 210, 60], [800, 1600, 100, 180], [720, 1740, 180, 100], [560, 1840, 340, 200]] },
  place: { img: 'fond_place', L: 900, H: HAUTL, sol: [[0, 0, 900, 950]], haies: [[0, 850, 215, 200], [0, 1050, 110, 110], [675, 850, 225, 230], [800, 1080, 100, 80]] },
  rue: { img: 'fond_rue', L: 900, H: HAUTL, sol: [[0, 0, 900, 945]] },
  parc: { img: 'fond_parc', L: 900, H: HAUTL, sol: [[0, 0, 900, 330]], haies: [[0, 540, 290, 340], [600, 740, 300, 310], [0, 1010, 350, 400], [470, 1700, 430, 340]] },
  marche: { img: 'fond_marche', L: 900, H: HAUTL, sol: [[0, 0, 900, 440]], haies: [[0, 0, 285, 800], [525, 0, 375, 820]] },
  immeuble: { img: 'fond_immeuble', L: 900, H: HAUTL, sol: [], libre: [[60, 560, 780, 110], [40, 1160, 820, 175], [40, 1750, 820, 240], [710, 560, 110, 775], [60, 1160, 110, 830]], haies: [[0, 672, 700, 26], [830, 672, 70, 26], [0, 1340, 50, 26], [180, 1340, 720, 26]] },
  village: { img: 'fond_village', L: 1170, H: 653, h: 215, sol: [[0, 0, 1376, 262], [425, 420, 105, 88], [365, 700, 250, 68], [818, 330, 50, 80]].map(px), haies: [[0, 0, 665, 362], [0, 0, 462, 405], [0, 400, 292, 368], [866, 200, 510, 272], [1120, 200, 256, 440]].map(px) },
};
const gens = (nom, visage, but) => ({ nom, visage: px(visage), but: px(but) }); // personnages déjà dessinés dans l'image du village
const la = (nom, x, y, haut) => ({ nom, visage: hd([x, haut]), but: [hd([x, y])[0], hd([x, y])[1] + 50] }); // bouche (x, y) et haut de la tête
const P = (img, x, y, h) => [img, ...hd([x, y]), h];
const Q = (img, x, y, h) => [img, ...mp([x, y]), h];
const NIVEAUX = [
  { id: 'velo', nom: 'Le vélo tout seul', fond: 'village', depart: gens('Fatou', [290, 515], [400, 640]), amis: [gens('Moussa et Tantie', [335, 262], [480, 412]), gens('Le voisin', [540, 245], [650, 392]), gens('Priya', [1000, 360], [965, 545]), gens('La chèvre', [862, 632], [835, 725]), gens('Papi et Tantie', [1130, 470], [1060, 700])], m: [['caisses', 545, 560, 100]],
    v: [{ yeux: px([938, 148, 11]), nom: 'Raj', s: ['indien_echelle'], type: 'balaie', T: 7, a0: 112, amp: 42, portee: 430 }, { s: ['karim', 640, 400, 215], pts: [[640, 625]], type: 'ronde', T: 7, amp: 25, portee: 300 }],
    rumeur: ['Il y a un vélo sans personne dessus.', 'Donc, ce vélo roule tout seul !', 'Il a sûrement jeté son conducteur.', 'Maintenant, il en cherche un autre.', 'La chèvre l’a vu choisir.', 'Il veut celui qui a une casquette rouge !'], fin: 'Paul : « Mais… c’est MA casquette. Et c’est MON vélo ! »' },
  { id: 'croissant', nom: 'Le croissant qui court', fond: 'marche', depart: ['mamie_dj', 150, 1010, 270], amis: [['cone', 410, 850, 250], ['robot', 760, 1030, 265], ['theiere', 750, 1500, 290], ['spaghetti', 150, 1980, 280], ['foin', 740, 1990, 260]], m: [['caisses', 430, 1500, 170], ['pneus', 150, 1590, 150], ['poubelle', 480, 1990, 160]], o: [{ s: ['chef_croissant', -260, 1830, 230], x2: 1160, T: 9, cri: 'REVIENS ICI !' }],
    v: [{ s: ['chat_detective', 250, 1270, 280], pts: [[620, 1270], [620, 1690], [250, 1690]], boucle: 1, type: 'ronde', amp: 25 }],
    rumeur: ['Le chef court après un croissant.', 'Donc, le croissant s’est échappé.', 'S’il s’échappe, c’est qu’il est vivant.', 'Il va prévenir les autres croissants.', 'Ce soir, la boulangerie sera vide.', 'Demain, on mange du riz au petit déjeuner !'], fin: 'Le chef : « Il court, parce que j’ai mis trop de levure ! »' },
  { id: 'karim', nom: 'L’ascenseur de Karim', fond: 'rue', depart: ['bus', 180, 1250, 280], amis: [['ado_arbre', 750, 1330, 330], ['taxi', 700, 1760, 240], ['roux_bain', 210, 2010, 280]], m: [['caisses', 480, 1450, 170], ['poubelle', 210, 1600, 160], ['barriere', 470, 1850, 130]],
    v: [{ s: ['karim_ascenseur', 450, 1040, 340], type: 'balaie', T: 6.5, a0: 90, amp: 65, portee: 620 }],
    rumeur: ['Karim est bloqué dans l’ascenseur.', 'Il est là depuis ce matin, sans manger.', 'Il a si faim qu’il a mangé les boutons.', 'Voilà pourquoi l’ascenseur ne marche plus !'], fin: 'Karim : « Je suis le réparateur ! »' },
  { id: 'classe', nom: 'La craie disparue', fond: 'classe', depart: la('Le garçon en orange', 500, 1060, 900), amis: [la('La fille aux cheveux ronds', 400, 710, 560), la('Celui à la casquette', 710, 790, 660), la('Le garçon en vert', 960, 670, 560), la('La fille aux tresses', 1400, 830, 700), la('Le garçon au cartable', 2310, 1190, 1040)], m: [], caches: [[1070, 1060, 450, 130], [530, 980, 480, 130]], o: [{ s: P('perroquet', -240, 560, 150), x2: 1720, T: 9, cri: 'JE RÉPÈTE TOUT !' }],
    v: [{ yeux: hd([2105, 428, 60]), nom: 'Le prof', s: ['prof'], type: 'balaie', T: 7, a0: 143, amp: 42, portee: 1050 }],
    rumeur: ['Le prof n’a plus qu’un petit bout de craie.', 'Donc, quelqu’un a mangé le reste.', 'C’est une craie qui rend très savant.', 'Celui qui l’a mangée sait déjà tout.', 'Il a même les réponses du contrôle.', 'Demain, on croque tous le tableau !'], fin: 'Le prof : « J’ai écrit avec. C’est fait pour ça. »' },
  { id: 'awa', nom: 'La toux d’Awa', fond: 'parc', depart: ['fillette_panier', 180, 1990, 240], amis: [['docteure', 760, 1530, 270], ['blond_carton', 790, 1200, 230], ['indienne_balancoire', 720, 700, 320], ['foin', 170, 520, 240]], m: [['caisses', 520, 1600, 150], ['manguier', 200, 1650, 290]],
    v: [{ s: ['awa', 450, 640, 290], pts: [[430, 960], [600, 1330]], type: 'ronde', amp: 30 }],
    rumeur: ['Awa a toussé.', 'Donc, Awa a la grippe.', 'La grippe s’attrape : la voisine tousse aussi.', 'Bientôt, toute la rue va tousser.', 'Alors demain, il n’y a pas école !'], fin: 'Awa : « C’était une arête de poisson. » Les enfants : « Chut ! »' },
  { id: 'trou', nom: 'Le monsieur dehors', fond: 'rue', nuit: 1, heros: 'fillette', depart: ['egout', 450, 1660, 220], amis: [['papi', 120, 1240, 270], ['mamie_hamac', 750, 1260, 250], ['flamant', 140, 2010, 270], ['ado', 790, 2010, 270]], m: [['caisses', 430, 1290, 150], ['poubelle', 480, 2000, 160], ['pneus', 700, 1700, 130]],
    v: [{ s: ['paul_moto', 170, 1470, 260], pts: [[730, 1470]], type: 'ronde', amp: 0, vit: 130, phare: 1 }, { s: ['karim', 230, 1850, 270], pts: [[670, 1850]], type: 'ronde', amp: 30 }],
    rumeur: ['Un monsieur cherche quelque chose dans un trou.', 'La nuit ? Alors, ça vaut très cher.', 'C’est forcément de l’or !', 'Tout le quartier arrive avec des pelles.', 'Demain, la rue sera un seul grand trou !'], fin: 'Gustave : « Je cherchais mes clés. »' },
  { id: 'toilettes', nom: 'La dame à la ventouse', fond: 'immeuble', depart: ['docteure', 170, 640, 260], amis: [['tuba', 420, 640, 270], ['costaud', 610, 640, 280], ['theiere', 330, 1960, 280], ['roux_bain', 570, 1985, 260], ['mamie_dj', 770, 1970, 250]], m: [['plante', 440, 1335, 130]], echelles: [[765, 1240, 610], [115, 1830, 560]],
    v: [{ s: ['ventouse', 240, 1290, 280], pts: [[620, 1290]], type: 'ronde', amp: 15, portee: 380 }, { s: ['lunettes', 260, 1800, 250], pts: [[690, 1800]], type: 'ronde', amp: 25, portee: 320 }],
    rumeur: ['Madame Lopez sort en pyjama avec une ventouse.', 'Donc, ses toilettes sont bouchées.', 'Alors, elle va chez les voisins.', 'Tout l’immeuble fait la queue.', 'Le voisin du bas vend des tickets.', 'Pour aller aux toilettes, il faut réserver !'], fin: 'Madame Lopez : « J’ai retrouvé mon canard en plastique. »' },
  { id: 'poste', nom: 'Le colis qui éternue', fond: 'poste', depart: la('L’écolier', 2250, 690, 420), amis: [la('Celui à l’enveloppe', 1760, 670, 330), la('Tantie', 1300, 660, 330), la('Le facteur', 920, 640, 270), P('blond_carton', 760, 1440, 230)], m: [], caches: [[2150, 240, 100, 1000]],
    v: [{ s: P('chat_detective', 1600, 1440, 250), type: 'balaie', T: 7, a0: -90, amp: 70, portee: 760 }],
    rumeur: ['Un colis a éternué ce matin.', 'Donc, il y a quelqu’un dedans.', 'Il voyage sans payer son billet.', 'Il va à Paris au prix d’un timbre.', 'Demain, toute la famille part en enveloppe !'], fin: 'Léo : « Chut ! Il me manque encore un timbre. »' },
  { id: 'prof', nom: 'Le bus du prof', fond: 'rue', depart: ['bus', 180, 1200, 280], amis: [['ado', 800, 1180, 270], ['cone', 730, 1770, 270], ['fille_parapluie', 170, 1770, 270], ['tuba', 470, 2010, 280]], m: [['poubelle', 450, 1190, 160], ['caisses', 450, 1770, 170], ['pneus', 690, 1470, 130]], o: [{ s: ['velo', 1080, 1580, 250], x2: -180, T: 8, cri: 'DRING DRING !' }],
    v: [{ s: ['prof', 170, 1370, 290], pts: [[740, 1370]], type: 'ronde', amp: 35 }],
    rumeur: ['Le prof a raté le bus.', 'Alors, il a couru derrière le bus.', 'Il a couru plus vite que le bus.', 'Un entraîneur l’a vu passer.', 'Le prof part aux Jeux olympiques !'], fin: 'Le prof : « Le bus était garé. »' },
  { id: 'fatou', nom: 'La chemise de Fatou', fond: 'rue', depart: ['docteure', 740, 1190, 260], amis: [['fille_parapluie', 120, 1260, 260], ['taxi', 720, 1800, 230], ['touriste', 470, 2010, 280], ['mamie_hamac', 170, 1990, 250]], m: [['haie', 430, 1280, 130], ['poubelle', 290, 1700, 160], ['caisses', 600, 1660, 150]],
    v: [{ s: ['fatou_balcon', 262, 830, 350], type: 'balaie', T: 6, a0: 70, amp: 40, portee: 720 }, { s: ['moussa', 180, 1510, 260], pts: [[710, 1510]], type: 'ronde', amp: 25 }],
    rumeur: ['Fatou a lavé une chemise d’homme.', 'Donc, Fatou a un fiancé.', 'Personne ne l’a vu : il se cache.', 'S’il se cache, c’est qu’il est célèbre.', 'Fatou épouse une star samedi !'], fin: 'Fatou : « C’est la chemise de mon père. »' },
  { id: 'julie', nom: 'Le soupir de Julie', fond: 'immeuble', depart: ['docteure', 170, 640, 260], amis: [['costaud', 500, 640, 280], ['papi', 640, 1325, 260], ['bus', 280, 1980, 270], ['cuisinier', 580, 1980, 280], ['flamant', 790, 1970, 260]], m: [['plante', 520, 1335, 130]], echelles: [[765, 1240, 610], [115, 1830, 560]], o: [{ s: ['mamie_patins', -120, 1850, 230], x2: 1020, T: 7, cri: 'PARDOOON !' }],
    v: [{ s: ['julie_bureau', 380, 1295, 290], type: 'balaie', T: 6, a0: 90, amp: 110, portee: 420 }],
    rumeur: ['Julie a soupiré devant son ordinateur.', 'Elle est fatiguée : elle travaille trop.', 'Elle fait même le travail du patron.', 'Donc, le patron ne sert plus à rien.', 'Demain, c’est Julie la patronne.', 'Premier ordre : la sieste est obligatoire !'], fin: 'Julie : « Mon ordinateur était juste éteint. »' },
  { id: 'rosalie', nom: 'La sauce de Rosalie', fond: 'marche', depart: ['cuisinier', 160, 1060, 300], amis: [['tantie', 410, 860, 260], ['costaud', 750, 1080, 280], ['indienne_balancoire', 750, 1570, 310], ['blond_carton', 740, 2000, 240], ['theiere', 440, 2010, 280], ['fillette_panier', 140, 2000, 230]], m: [['caisses', 160, 1500, 170], ['pneus', 590, 1720, 150], ['barriere', 300, 1740, 120]], o: [{ s: ['velo', 1080, 1830, 230], x2: -180, T: 9, cri: 'DRING DRING !' }],
    v: [{ s: ['rosalie_etal', 450, 1400, 330], type: 'tour', T: 8.5, a0: 0, portee: 440 }],
    rumeur: ['Rosalie a trop salé la sauce.', 'Ses clients ont bu toute l’eau du quartier.', 'Il n’y a plus d’eau au robinet.', 'Les pompiers apportent de l’eau.', 'Pour les remercier, on les invite à manger.', 'On leur a servi la sauce de Rosalie.', 'Maintenant, les pompiers cherchent de l’eau !'], fin: 'Rosalie : « J’ai confondu le sel et le sucre. »' },
  { id: 'cuisine', nom: 'La soupe qui bouge', fond: 'cuisine', depart: la('Tantie', 740, 790, 480), amis: [la('Papi', 1190, 760, 440), P('perroquet', 1720, 970, 130), P('raton', 140, 870, 190), P('chien', 2000, 1440, 230)], m: [], caches: [[770, 1080, 440, 280], [930, 970, 970, 70]],
    v: [{ yeux: hd([2283, 645, 58]), nom: 'Junior', s: ['garcon'], type: 'balaie', T: 6.5, a0: 162, amp: 40, portee: 1100 }],
    rumeur: ['La soupe de Papi fait des bulles.', 'Donc, quelque chose nage dedans.', 'C’est sûrement un crocodile.', 'Un petit, sinon la marmite déborderait.', 'Ce soir, c’est la soupe qui nous mange !'], fin: 'Junior : « Moi, j’ai faim. C’est prêt quand ? »' },
  { id: 'moussa', nom: 'Le 12 de Moussa', fond: 'marche', depart: ['spaghetti', 160, 2000, 280], amis: [['blond_carton', 170, 1650, 230], ['tantie', 410, 850, 260], ['robot', 770, 1040, 260], ['touriste', 780, 2000, 280], ['papi', 470, 2010, 270]], m: [['maison_bleue', 420, 1360, 210], ['caisses', 420, 1700, 160], ['pneus', 780, 1560, 140]],
    v: [{ s: ['moussa_tonneau', 160, 1240, 290], type: 'balaie', T: 5.4, a0: 20, amp: 65 }, { s: ['prof', 620, 1190, 290], pts: [[620, 1760]], type: 'ronde', amp: 40 }],
    rumeur: ['Moussa a eu 12 en maths.', 'La dernière fois, il avait 4 : il a triplé !', 'La prochaine fois, il aura donc 36.', '36 sur 20, seul un génie peut le faire.', 'Le prof lui demande de corriger les copies.', 'Moussa a mis 20 à tous ses copains !'], fin: 'Le prof : « C’était 12 sur 40. »' },
  { id: 'paul', nom: 'Le téléphone de Paul', fond: 'rue', nuit: 1, heros: 'fillette', depart: ['taxi', 750, 1230, 220], amis: [['egout', 480, 1320, 200], ['papi_fosse', 760, 1540, 250], ['fillette_panier', 140, 1880, 230], ['flamant', 440, 2015, 270], ['ado_arbre', 760, 2020, 310]], m: [['barriere', 330, 1480, 120], ['caisses', 590, 1830, 150]],
    v: [{ s: ['paul_toit', 200, 1290, 330], type: 'balaie', T: 6, a0: 50, amp: 60 }, { s: ['mamie_fenetre', 660, 800, 300], type: 'balaie', T: 5, a0: 100, amp: 35, portee: 640 }, { s: ['paul_moto', 170, 1670, 240], pts: [[730, 1670]], type: 'ronde', amp: 0, vit: 120, phare: 1 }],
    rumeur: ['Paul a un nouveau téléphone.', 'Il le regarde toute la nuit.', 'Il est même monté sur le toit avec.', 'Là-haut, il appelle les extraterrestres.', 'Les extraterrestres ont répondu.', 'Ils demandent le mot de passe du wifi !'], fin: 'Paul : « Je cherchais juste du réseau. »' },
  { id: 'chevre', nom: 'La chèvre savante', fond: 'parc', depart: ['tantie', 160, 500, 250], amis: [['robot', 430, 620, 240], ['indienne_balancoire', 740, 700, 310], ['blond_carton', 150, 985, 200], ['ado_arbre', 800, 1440, 310], ['papi', 330, 2010, 270], ['spaghetti', 110, 2000, 270]], m: [['caisses', 470, 1240, 140]],
    v: [{ s: ['chevre', 440, 900, 290], pts: [[600, 1330], [440, 1590]], type: 'ronde', amp: 25 }, { s: ['indien_echelle', 170, 1740, 310], type: 'balaie', T: 5.5, a0: 20, amp: 60, portee: 420 }],
    rumeur: ['La chèvre a mangé un cahier.', 'C’était le cahier de maths.', 'Donc, elle connaît toutes les réponses.', 'Les élèves font leurs devoirs avec elle.', 'Toute la classe a eu 20.', 'L’école veut la garder.', 'La chèvre est la nouvelle maîtresse !'], fin: 'La chèvre : « Bêêê. » Toute la classe a noté.' },
  { id: 'ecole', nom: 'Les clés de la directrice', fond: 'ecole', depart: P('ecolier', 640, 1220, 205), amis: [P('salopette', 900, 1010, 195), P('loupe', 1700, 1040, 190), P('moussa_fort', 2060, 1130, 200), P('casque', 1500, 1420, 210)], m: [P('caisses', 1330, 1230, 95)], o: [{ s: P('roller', -200, 1330, 190), x2: 1700, T: 8, cri: 'ATTENTIOOON !' }],
    v: [{ s: P('directrice', 1080, 1140, 215), pts: [hd([1640, 1140])], type: 'ronde', amp: 25, portee: 380 }],
    rumeur: ['La directrice a perdu ses clés.', 'Sans clés, l’école reste fermée.', 'École fermée, ça veut dire vacances.', 'Elle a déjà mis son maillot de bain.', 'Vacances pour tout le monde jusqu’en mars !'], fin: 'La directrice : « Les clés étaient dans ma main. »' },
  { id: 'bain', nom: 'Le savon disparu', fond: 'bain', depart: la('Tonton au téléphone', 950, 650, 380), amis: [la('Tantie se brosse les dents', 1820, 590, 330), P('tuba', 2330, 1440, 260), P('roux_bain', 1130, 1440, 200)], m: [], caches: [[150, 860, 1190, 420]],
    v: [{ s: P('perroquet', 1455, 325, 130), type: 'balaie', T: 6, a0: 90, amp: 72, portee: 720 }],
    rumeur: ['Tonton a perdu son savon dans le bain.', 'Un savon ne part pas tout seul.', 'Donc, quelqu’un l’a mangé.', 'Celui qui parle avec des bulles, c’est lui !'], fin: 'Tantie : « Blub ! C’est le dentifrice ! »' },
  { id: 'stade', nom: 'Le but de Karim', fond: 'stade', depart: P('guitariste', 560, 1330, 210), amis: [P('fille_clin', 560, 700, 200), P('clown', 1290, 660, 200), P('veste_rouge', 2050, 720, 205), P('surfeur', 2300, 1300, 210)], m: [P('caisses', 900, 1000, 110), P('barriere', 1700, 980, 90), P('poubelle', 1300, 1340, 105)], o: [{ s: P('ninja', -260, 880, 190), x2: 1720, T: 8, cri: 'HAYAAA !' }],
    v: [{ s: P('karim_fache', 950, 1180, 215), pts: [hd([1900, 1180])], type: 'ronde', amp: 40, portee: 420 }],
    rumeur: ['Karim a marqué un but magnifique.', 'Mais dans son propre camp.', 'L’autre équipe lui a dit merci.', 'Elle veut même l’acheter.', 'Karim est le meilleur joueur des deux équipes !'], fin: 'Karim : « Je voulais juste rendre le ballon. »' },
  { id: 'laverie', nom: 'La chaussette perdue', fond: 'laverie', depart: P('femme_baille', 700, 1390, 200), amis: [P('star', 880, 930, 195), P('timide', 1850, 940, 195), P('dame_chapeau', 1960, 1240, 200), P('pyjama', 1700, 1410, 200)], m: [],
    v: [{ s: P('journal', 900, 1330, 205), pts: [hd([1200, 1400]), hd([1830, 1110])], type: 'ronde', amp: 30, portee: 330 }],
    rumeur: ['Monsieur Albert a perdu une chaussette.', 'La machine à laver l’a mangée.', 'Et maintenant, elle a encore faim.', 'Elle a déjà avalé trois pantalons.', 'Voilà pourquoi le voisin est sorti en caleçon !'], fin: 'Monsieur Albert : « J’avais les deux au même pied. »' },
  { id: 'jardin', nom: 'Mamie parle aux fleurs', fond: 'jardin', depart: P('cactus', 620, 960, 200), amis: [P('tantie_crie', 1650, 850, 195), P('mariee', 1900, 860, 200), P('peintre', 2250, 1100, 205), P('fatou_choc', 1100, 1390, 210)], m: [P('haie', 1560, 1240, 85), P('plante', 1250, 1270, 110)],
    v: [{ s: P('mamie_lunettes', 1050, 1160, 210), pts: [hd([1720, 1130]), hd([1820, 1370])], type: 'ronde', amp: 30, portee: 380 }],
    rumeur: ['Mamie Rose parle à ses fleurs.', 'Si elle parle, c’est que les fleurs répondent.', 'Les fleurs voient tout ce qui se passe.', 'Elles savent qui a mangé le gâteau.', 'Vite, il faut offrir un cadeau aux fleurs !'], fin: 'Mamie Rose : « J’étais au téléphone ! »' },
  { id: 'chantier', nom: 'Le trou du plombier', fond: 'chantier', depart: P('livreur', 600, 1200, 205), amis: [P('stress', 960, 900, 195), P('carnet', 1430, 900, 190), P('touriste_carte', 1000, 1410, 205), P('viking', 1740, 1240, 205)], m: [P('pneus', 1000, 1110, 85)],
    v: [{ s: P('plombier', 760, 1090, 210), pts: [hd([1100, 1190]), hd([1500, 1330])], type: 'ronde', amp: 35, portee: 360 }],
    rumeur: ['Le plombier a creusé un trou.', 'Un trou très, très profond.', 'Il est sorti de l’autre côté de la Terre.', 'Là-bas, c’est déjà demain.', 'Il est revenu avec le score du match de demain !'], fin: 'Le plombier : « Je plantais juste un clou. »' },
  { id: 'chambre', nom: 'Le lit qui a faim', fond: 'chambre', depart: la('La petite sœur', 1050, 640, 430), amis: [la('Le grand frère', 1370, 630, 400), la('Celui à la porte', 2030, 590, 420), P('perroquet', 540, 640, 140), P('chien', 2290, 1440, 220)], m: [], caches: [[1880, 180, 70, 880]],
    v: [{ s: P('mamie_lunettes', 1640, 1440, 280), type: 'balaie', T: 7, a0: -90, amp: 75, portee: 760 }],
    rumeur: ['Cette nuit, le lit a grincé très fort.', 'Un lit qui grince, c’est qu’il a faim.', 'Il a déjà goûté les pantoufles.', 'Après les pantoufles, il mangera les pieds.', 'Ce soir, tout le monde dort debout !'], fin: 'Mamie Rose : « C’est moi, je faisais du trampoline. »' },
  { id: 'plage', nom: 'Le monstre de la plage', fond: 'plage', depart: P('surfeur', 1150, 850, 195), amis: [P('dame_chapeau', 1720, 830, 190), P('doute', 980, 1240, 200), P('star', 1500, 1410, 205), P('papi_danse', 2280, 1330, 205)], m: [P('caisses', 1400, 1010, 95), P('haie', 1300, 1240, 80)], o: [{ s: P('saute', 2700, 1330, 195), x2: -200, T: 9, cri: 'UN CRAAABE !' }],
    v: [{ s: P('jumelles', 1350, 1130, 205), pts: [hd([1950, 1060])], type: 'ronde', amp: 50, portee: 420 }],
    rumeur: ['Monsieur Henri regarde la mer avec des jumelles.', 'Donc, il a vu quelque chose.', 'C’est gros et ça nage vite.', 'C’est sûrement un requin.', 'Le requin a un chapeau : il est en vacances !'], fin: 'Monsieur Henri : « C’est ma femme qui nage ! »' },
  { id: 'biblio', nom: 'Le bibliothécaire a dit chut', fond: 'bibliotheque', depart: P('carnet', 560, 1260, 195), amis: [P('timide', 980, 920, 180), P('fille_clin', 1560, 800, 170), P('motard', 1780, 940, 195), P('voyant', 2150, 1240, 205)], m: [],
    v: [{ s: P('papi_severe', 1780, 1370, 205), pts: [hd([1640, 900])], type: 'ronde', amp: 30, portee: 330 }, { s: P('mamie_sourit', 780, 1390, 200), pts: [hd([780, 1210])], type: 'ronde', amp: 40, portee: 260, vit: 60 }],
    rumeur: ['Le bibliothécaire a dit « chut ! ».', 'Donc, quelqu’un dort ici.', 'S’il dort ici, il habite ici.', 'Le soir, il mange les livres de cuisine.', 'Samedi, il nous invite à dîner !'], fin: 'Le bibliothécaire : « Je n’ai pas dit chut. J’ai éternué. »' },
  { id: 'colline', nom: 'L’os du chien', fond: 'colline', depart: P('rosalie_rit', 620, 1240, 205), amis: [P('singe', 700, 750, 180), P('savant', 1480, 800, 190), P('livreur', 1900, 1000, 195), P('ado_langue', 1250, 1400, 200)], m: [P('caisses', 1130, 1200, 95), P('haie', 1350, 880, 70)],
    v: [{ s: P('chien', 1290, 1060, 195), pts: [hd([1750, 1130]), hd([1700, 850])], type: 'ronde', amp: 35, portee: 380 }],
    rumeur: ['Le chien a enterré un os.', 'C’est un os très vieux.', 'Vieux comme un dinosaure !', 'Un savant veut l’acheter un million.', 'Ce chien est plus riche que tout le quartier !'], fin: 'Le savant : « C’est l’os du poulet de dimanche. »' },
  { id: 'coiffeur', nom: 'La coupe du savant', fond: 'coiffeur', depart: P('barbier', 880, 1190, 205), amis: [P('mariee', 330, 1230, 200), P('afro', 1300, 1180, 215), P('serveur', 1960, 1210, 205), P('ado_boude', 2380, 1390, 200)], m: [P('caisses', 1120, 1300, 90), P('plante', 1800, 1300, 105)],
    v: [{ s: P('savant', 620, 1350, 215), pts: [hd([2050, 1350])], type: 'ronde', amp: 25, portee: 380 }],
    rumeur: ['Le savant est sorti décoiffé de chez le barbier.', 'Le barbier n’a pas pu rater sa coupe.', 'Donc, c’est la nouvelle mode.', 'Toutes les stars veulent la même tête.', 'Le barbier coiffe maintenant avec un ventilateur !'], fin: 'Le savant : « Je venais juste demander l’heure. »' },
  { id: 'arret', nom: 'Le coup de sifflet', fond: 'arret_bus', depart: P('megaphone', 600, 960, 205), amis: [P('banane', 1150, 900, 195), P('femme_choc', 2280, 1010, 200), P('infirmiere', 2050, 1400, 205), P('panique', 1000, 1410, 205)], m: [P('barriere', 1300, 1150, 85), P('pneus', 1720, 1210, 85)], o: [{ s: P('velo', 2800, 1080, 190), x2: -200, T: 8, cri: 'DRING DRING !' }],
    v: [{ s: P('policier', 760, 1230, 215), pts: [hd([1900, 1230])], type: 'ronde', amp: 30, portee: 400 }],
    rumeur: ['Le policier a sifflé très fort.', 'Donc, quelqu’un a fait une bêtise.', 'Personne ne sait qui.', 'Alors, tout le monde se cache.', 'Même le bus n’ose plus venir !'], fin: 'Le policier : « Mon sifflet était coincé dans ma gorge. »' },
  { id: 'perroquet', nom: 'Le perroquet sait tout', fond: 'marche_jour', depart: P('boulanger', 820, 1250, 210), amis: [P('tantie_rit', 1060, 800, 195), P('chef_rit', 1600, 760, 195), P('rusee', 1880, 1060, 195), P('tantie_fatiguee', 1950, 1390, 205)], m: [P('caisses', 1150, 1090, 95), P('poubelle', 1700, 1010, 100), P('pneus', 1350, 1400, 85)],
    v: [{ s: P('perroquet', 1420, 1080, 215), type: 'tour', T: 8, a0: 180, portee: 420 }],
    rumeur: ['Le perroquet répète tout ce qu’il entend.', 'Donc, il connaît tous nos secrets.', 'Maintenant, il les vend au marché.', 'Celui de Tantie coûte deux mangues.', 'Pour trois mangues, il oublie le tien !'], fin: 'Le perroquet : « Trois mangues ! Trois mangues ! »' },
  { id: 'raton', nom: 'Le voleur masqué', fond: 'marche_nuit', depart: P('gardien_nuit', 720, 1240, 210), amis: [P('ado_chuchote', 1080, 920, 190), P('femme_baille', 1540, 920, 190), P('moussa_fort', 1880, 1270, 200), P('loupe', 1150, 1410, 195)], m: [P('caisses', 1330, 1010, 90), P('poubelle', 960, 1130, 95), P('pneus', 1600, 1390, 85)], o: [{ s: P('ninja', 2800, 1330, 190), x2: -260, T: 9, cri: 'CHUT… JE SUIS INVISIBLE' }],
    v: [{ s: P('raton', 1080, 1190, 200), pts: [hd([1700, 1190])], type: 'ronde', amp: 35, portee: 400 }],
    rumeur: ['Quelqu’un se promène la nuit avec un masque.', 'S’il a un masque, c’est un voleur.', 'Pourtant, il n’a rien pris dans les maisons.', 'Alors, il vole ce qu’on ne voit pas : les ombres.', 'Vérifie vite si tu as encore la tienne !'], fin: 'Le raton : « Ce n’est pas un masque. C’est ma tête ! »' },
  { id: 'toit', nom: 'Le drap sur le toit', fond: 'toit', depart: Q('tantie_rit', 240, 690, 200), amis: [Q('ado_chuchote', 400, 520, 190), Q('casque', 700, 520, 195), Q('femme_baille', 960, 600, 200), Q('timide', 700, 740, 200)], m: [Q('caisses', 560, 640, 95)],
    v: [{ s: Q('lunettes', 420, 620, 205), pts: [mp([800, 620])], type: 'ronde', amp: 35, portee: 380 }],
    rumeur: ['La gardienne étend un grand drap blanc.', 'Un drap blanc qui bouge, c’est un fantôme.', 'Donc, un fantôme habite sur le toit.', 'Et il ne paie même pas son loyer !', 'Le propriétaire monte lui réclamer six mois !'], fin: 'La gardienne : « C’est le drap de mon lit ! »' },
  { id: 'cafe', nom: 'Le café salé', fond: 'cafe', depart: Q('serveur', 660, 520, 200), amis: [Q('star', 800, 500, 195), Q('motard', 960, 640, 205), Q('ecolier', 560, 740, 200), Q('salopette', 900, 745, 190)], m: [Q('plante', 700, 590, 115)],
    v: [{ s: Q('prof', 680, 700, 215), pts: [mp([860, 600]), mp([620, 610])], boucle: 1, type: 'ronde', amp: 30, portee: 320, vit: 70 }],
    rumeur: ['Le prof met du sel dans son café.', 'Le prof ne se trompe jamais.', 'Donc, le café salé rend intelligent.', 'Toute la classe en a bu avant le contrôle.', 'Zéro réponse : ils étaient tous aux toilettes !'], fin: 'Le prof : « Je me suis trompé de pot. »' },
  { id: 'bureau', nom: 'Le tigre du bureau', fond: 'bureau', depart: Q('stress', 180, 745, 200), amis: [Q('carnet', 690, 490, 185), Q('panique', 580, 560, 185), Q('rusee', 850, 560, 185), Q('livreur', 1050, 750, 200)], m: [],
    v: [{ s: Q('journal', 700, 720, 205), pts: [mp([720, 540])], type: 'ronde', amp: 45, portee: 330 }],
    rumeur: ['Monsieur Albert ferme la porte de son bureau.', 'S’il ferme, c’est qu’il a un secret.', 'Derrière la porte, on entend : grrr… grrr…', 'Il garde donc un tigre dans son bureau.', 'Travaillez bien, sinon il ouvre la porte !'], fin: 'Monsieur Albert : « Je faisais la sieste. Je ronfle. »' },
  { id: 'salon', nom: 'Le très grand pull', fond: 'salon', depart: Q('pyjama', 320, 700, 195), amis: [Q('papi_danse', 430, 610, 185), Q('fatou_choc', 930, 620, 190), Q('loupe', 760, 750, 180), Q('chef_rit', 1080, 750, 195)], m: [],
    v: [{ s: Q('mamie_lunettes', 520, 710, 200), pts: [mp([960, 710])], type: 'ronde', amp: 30, portee: 330 }],
    rumeur: ['Mamie Rose tricote un pull immense.', 'Il est trop grand pour une personne.', 'Donc, c’est pour un éléphant.', 'L’éléphant arrive samedi pour l’essayer.', 'Vite, il faut agrandir la porte du salon !'], fin: 'Mamie Rose : « Je ne sais pas comment on s’arrête. »' },
  { id: 'clinique', nom: 'Karim chez le docteur', fond: 'clinique', depart: Q('infirmiere', 420, 560, 195), amis: [Q('viking', 640, 540, 190), Q('stress', 860, 560, 195), Q('banane', 880, 735, 195), Q('mamie_sourit', 320, 735, 195)], m: [Q('plante', 640, 660, 105)],
    v: [{ s: Q('karim_fache', 500, 670, 205), pts: [mp([790, 640])], type: 'ronde', amp: 35, portee: 330 }],
    rumeur: ['Karim va chez le docteur.', 'Donc, Karim est malade.', 'Il a mal au cou à force de nous surveiller.', 'Le docteur lui interdit de tourner la tête.', 'Profitez-en, il ne voit plus derrière lui !'], fin: 'Karim : « J’apporte juste le repas de ma femme. »' },
  { id: 'course', nom: 'Moussa court', fond: 'rue_large', depart: Q('ado_langue', 160, 480, 195), amis: [Q('tantie_crie', 560, 450, 195), Q('dame_chapeau', 1180, 480, 200), Q('surfeur', 1000, 750, 205), Q('guitariste', 330, 750, 205)], m: [Q('caisses', 420, 590, 100), Q('poubelle', 820, 520, 105), Q('pneus', 720, 720, 90)], o: [{ s: Q('roller', -140, 660, 195), x2: 1720, T: 7, cri: 'ATTENTIOOON !' }, { s: Q('saute', 1500, 560, 195), x2: -200, T: 10, d: 4, cri: 'AU SECOUUURS !' }],
    v: [{ s: Q('moussa', 640, 600, 205), pts: [mp([1100, 600])], type: 'ronde', amp: 30, vit: 130, portee: 380 }],
    rumeur: ['Moussa court dans la rue.', 'S’il court, c’est que quelqu’un le poursuit.', 'Et si Moussa a peur, c’est très gros.', 'Alors, toute la rue se met à courir.', 'Personne ne sait pourquoi, mais on court !'], fin: 'Moussa : « Il restait un seul beignet au goûter. »' },
  { id: 'sardine', nom: 'La sardine en fuite', fond: 'colline', nuit: 1, depart: P('gardien_nuit', 620, 1240, 205), amis: [P('megaphone', 1250, 1400, 200), P('clown', 1880, 1010, 195), P('chef_rit', 1480, 810, 190), P('ninja', 700, 760, 180)], m: [P('caisses', 1500, 1130, 95), P('pneus', 1230, 900, 80)],
    v: [{ s: P('chat_detective', 1000, 1170, 205), pts: [hd([1700, 1030]), hd([1300, 1020])], type: 'ronde', amp: 40, portee: 420 }],
    rumeur: ['L’inspecteur Minou cherche quelqu’un dans le noir.', 'La nuit ? C’est donc quelqu’un de dangereux.', 'L’inspecteur dit qu’il sent le poisson.', 'Toute la police recherche une sardine.', 'La sardine a pris un avion ce matin !'], fin: 'L’inspecteur Minou : « J’avais faim, c’est tout. »' },
  { id: 'port', nom: 'Le bateau en retard', fond: 'port', depart: Q('touriste_carte', 300, 620, 200), amis: [Q('surfeur', 620, 490, 190), Q('viking', 1050, 500, 195), Q('fille_clin', 1120, 740, 200), Q('cactus', 560, 750, 200)], m: [Q('caisses', 470, 590, 100), Q('pneus', 860, 660, 90)],
    v: [{ s: Q('jumelles', 680, 620, 205), pts: [mp([980, 580])], type: 'ronde', amp: 50, portee: 400 }],
    rumeur: ['Monsieur Henri attend un bateau.', 'Il attend depuis ce matin.', 'Donc, le bateau s’est perdu en mer.', 'Des pirates l’ont trouvé.', 'Les pirates nous invitent à danser samedi !'], fin: 'Monsieur Henri : « Ah, c’est un billet de train ? »' },
  { id: 'gare', nom: 'Le train sans conducteur', fond: 'gare', depart: Q('dame_chapeau', 420, 510, 195), amis: [Q('voyant', 610, 500, 190), Q('ecolier', 960, 500, 190), Q('mariee', 1200, 520, 195), Q('peintre', 380, 750, 200)], m: [Q('caisses', 700, 600, 95), Q('barriere', 1000, 740, 85)], o: [{ s: Q('mamie_patins', -140, 665, 195), x2: 1720, T: 7, cri: 'TCHOU TCHOUUU !' }],
    v: [{ s: Q('policier', 560, 610, 205), pts: [mp([1120, 600])], type: 'ronde', amp: 35, portee: 380 }],
    rumeur: ['L’agent Félix regarde encore sa montre.', 'Donc, le train est en retard.', 'Le conducteur s’est sûrement endormi.', 'Alors, le train continue tout seul.', 'Il visite tout le pays sans nous !'], fin: 'L’agent Félix : « Ma montre est arrêtée depuis hier. »' },
  { id: 'barbier', nom: 'Sous la casquette', fond: 'barbier', depart: Q('barbier', 220, 640, 200), amis: [Q('afro', 530, 620, 205), Q('ado_boude', 870, 620, 190), Q('veste_rouge', 1160, 660, 195), Q('fatou_choc', 700, 755, 200)], m: [],
    v: [{ s: Q('karim', 420, 715, 210), pts: [mp([1000, 705])], type: 'ronde', amp: 30, portee: 350 }],
    rumeur: ['Karim va enfin enlever sa casquette.', 'Personne ne l’a jamais vu sans.', 'Donc, il cache quelque chose dessous.', 'Un oiseau y a fait son nid.', 'Chut ! Il y a trois bébés qui dorment !'], fin: 'Karim : « Mais non ! Deux seulement. »' },
  { id: 'boulangerie', nom: 'Six croissants disparus', fond: 'boulangerie', depart: Q('boulanger', 280, 590, 195), amis: [Q('tantie_fatiguee', 480, 680, 190), Q('livreur', 730, 670, 190), Q('rosalie_rit', 1160, 700, 200), Q('singe', 900, 755, 185)], m: [],
    v: [{ s: Q('chien', 420, 740, 195), pts: [mp([1040, 700])], type: 'ronde', amp: 35, portee: 340 }],
    rumeur: ['Le chien Biscuit attend à la boulangerie.', 'Il vient chaque jour, à la même heure.', 'Donc, il travaille ici.', 'C’est lui qui goûte les croissants.', 'Voilà pourquoi il en manque toujours six !'], fin: 'Le boulanger : « Six ? Il m’avait dit cinq ! »' },
  { id: 'mangues', nom: 'Les mangues de Kiko', fond: 'manguiers', depart: Q('rusee', 380, 640, 200), amis: [Q('papi_danse', 560, 510, 185), Q('directrice', 900, 510, 190), Q('salopette', 1080, 690, 195), Q('moussa_fort', 480, 750, 200)], m: [Q('caisses', 700, 600, 100), Q('haie', 860, 740, 80)],
    v: [{ s: Q('singe', 560, 640, 195), pts: [mp([860, 610])], type: 'ronde', amp: 45, portee: 400 }],
    rumeur: ['Le singe Kiko a mangé une mangue sans payer.', 'Il dit que l’arbre est à sa famille.', 'C’est vrai : son grand-père habitait dedans.', 'Donc, toutes les mangues sont à lui.', 'C’est nous qui lui devons 4 000 mangues !'], fin: 'Kiko : « Hou hou ! » Il accepte aussi les bananes.' },
  { id: 'arret8', nom: 'Le livre de l’arrêt', fond: 'arret', depart: ['ecolier', 170, 1080, 260], amis: [['touriste_carte', 740, 1080, 270], ['livreur', 760, 1540, 270], ['veste_rouge', 150, 1720, 270], ['femme_baille', 700, 1990, 270]], m: [['poubelle', 450, 1150, 150], ['caisses', 470, 1590, 165], ['pneus', 420, 1930, 140]], o: [{ s: ['velo', 1080, 1440, 250], x2: -180, T: 8, cri: 'DRING DRING !' }],
    v: [{ s: ['papi_severe', 230, 1390, 280], pts: [[680, 1330]], type: 'ronde', amp: 30 }, { s: ['policier', 640, 1800, 270], pts: [[260, 1850]], type: 'ronde', amp: 30 }],
    rumeur: ['Le bibliothécaire lit à l’arrêt de bus.', 'Il a déjà raté trois bus.', 'Donc, ce livre est passionnant.', 'C’est sûrement un livre sur nous.', 'Page 40, il raconte ce que tu as fait hier !'], fin: 'Le bibliothécaire : « Ce sont les horaires du bus. »' },
  { id: 'terrasse', nom: 'Les douze cafés', fond: 'terrasse', depart: ['serveur', 250, 1090, 280], amis: [['star', 700, 1090, 270], ['guitariste', 770, 1590, 280], ['salopette', 130, 1640, 250], ['chef_rit', 480, 2000, 280]], m: [['plante', 460, 1230, 150], ['caisses', 460, 1640, 165], ['haie', 780, 1800, 110]],
    v: [{ s: ['savant', 220, 1370, 280], pts: [[700, 1370]], type: 'ronde', amp: 35 }, { s: ['raton', 700, 1960, 240], pts: [[300, 1840]], type: 'ronde', amp: 30 }],
    rumeur: ['Le savant a commandé douze cafés.', 'C’est trop pour un seul homme.', 'Donc, il s’est copié en douze.', 'Les onze autres arrivent pour le dessert.', 'Il ne restera plus de gâteau pour nous !'], fin: 'Le savant : « J’ai dit deux cafés. DEUX ! »' },
  { id: 'serre', nom: 'La plante géante', fond: 'serre', depart: ['femme_choc', 520, 1050, 240], amis: [['timide', 750, 1330, 250], ['docteure', 390, 1520, 260], ['tantie_rit', 130, 1700, 260], ['peintre', 420, 1990, 270]], m: [['caisses', 600, 1500, 140], ['pneus', 330, 1770, 130]],
    v: [{ s: ['plombier', 480, 1290, 260], pts: [[640, 1660]], type: 'ronde', amp: 40, portee: 420 }],
    rumeur: ['Le plombier entre dans la serre.', 'Donc, une plante a bu trop d’eau.', 'Elle a grandi toute la nuit.', 'Elle est déjà plus haute que l’école.', 'Demain, on fait classe dans ses feuilles !'], fin: 'Le plombier : « Le robinet goutte. C’est tout. »' },
  { id: 'place', nom: 'Le nouveau maire', fond: 'place', depart: ['tantie_crie', 450, 1040, 260], amis: [['dame_chapeau', 790, 1290, 270], ['megaphone', 130, 1370, 270], ['motard', 760, 1720, 280], ['banane', 160, 1760, 260], ['clown', 470, 2010, 270]], m: [['caisses', 460, 1280, 160], ['barriere', 300, 1590, 125], ['poubelle', 560, 1810, 160]], o: [{ s: ['roller', -180, 1880, 250], x2: 1080, T: 8, cri: 'ATTENTIOOON !' }],
    v: [{ s: ['raton', 250, 1220, 240], pts: [[660, 1180]], type: 'ronde', amp: 30 }, { s: ['lunettes', 640, 1530, 280], pts: [[240, 1510]], type: 'ronde', amp: 30 }],
    rumeur: ['Le raton masqué compte les maisons.', 'S’il compte, c’est qu’il veut acheter.', 'Il achète donc toute la place.', 'Et il paie en épluchures de banane !', 'Avec tout ça, il va devenir maire.', 'Première loi : les poubelles restent ouvertes !'], fin: 'Le raton : « Je cherche juste le numéro 7. »' },
  { id: 'coiffure', nom: 'La coupe surprise', fond: 'coiffure', depart: P('afro', 560, 1350, 205), amis: [P('star', 1020, 1170, 190), P('mariee', 1480, 1190, 195), P('timide', 1900, 1290, 190), P('fille_clin', 2200, 1420, 195)], m: [],
    v: [{ s: P('directrice', 850, 1390, 205), pts: [hd([1650, 1390])], type: 'ronde', amp: 35, portee: 330 }],
    rumeur: ['La directrice veut une coupe « surprise ».', 'Une surprise, c’est pour une fête.', 'C’est donc bientôt son anniversaire.', 'Elle va inviter toute l’école.', 'Demain, pas de classe : on danse !'], fin: 'La directrice : « La surprise, c’est l’interrogation. »' },
  { id: 'case', nom: 'La recette de Mamie', fond: 'case', depart: P('fatou_choc', 380, 1260, 195), amis: [P('ado_langue', 900, 1140, 190), P('tantie_fatiguee', 1440, 1190, 190), P('papi_danse', 1900, 1240, 190), P('loupe', 2130, 1420, 185)], m: [P('caisses', 760, 1390, 85)],
    v: [{ s: P('mamie_sourit', 1000, 1330, 200), pts: [hd([1660, 1380])], type: 'ronde', amp: 35, portee: 340 }],
    rumeur: ['Mamie Rose sourit devant la marmite.', 'Donc, sa recette a un secret.', 'Le secret, c’est un sel magique.', 'Celui qui en mange dit toujours la vérité.', 'N’y goûtez pas, sinon on saura tout !'], fin: 'Mamie Rose : « Je souris, j’ai mangé toute la viande. »' },
  { id: 'gateau', nom: 'Le gâteau suspect', fond: 'cafe_dedans', depart: P('serveur', 1120, 1250, 195), amis: [P('carnet', 1470, 1195, 185), P('ado_boude', 1960, 1340, 190), P('rosalie_rit', 1060, 1420, 195)], m: [],
    v: [{ s: P('chat_detective', 1330, 1280, 200), pts: [hd([1740, 1360])], type: 'ronde', amp: 45, portee: 320 }],
    rumeur: ['L’inspecteur Minou surveille un gâteau.', 'Donc, ce gâteau est suspect.', 'Il a volé les fraises des autres gâteaux.', 'La police va l’interroger ce soir !'], fin: 'L’inspecteur Minou : « C’est fait. Il était délicieux. »' },
];
const colle = t => t.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // jamais de « : » seul en début de ligne
NIVEAUX.forEach(n => { n.rumeur = n.rumeur.map(colle); n.fin = colle(n.fin); });
// Où se trouve le visage dans chaque image (part de la largeur, part de la hauteur) et le nom affiché dans l'album.
// Pour ceux qui surveillent : milieu exact des deux yeux, puis moitié de l'écart entre les yeux.
const GENS = {
  garcon: [.5, .25, 'Junior le curieux'],
  policier: [.445, .295, 'Agent Félix', .085], jumelles: [.26, .258, 'Monsieur Henri', .13], directrice: [.57, .318, 'La directrice', .1], papi_severe: [.34, .247, 'Le bibliothécaire', .17], karim_fache: [.44, .274, 'Karim, très fâché', .14], chien: [.395, .22, 'Le chien Biscuit', .125],
  mamie_lunettes: [.595, .3, 'Mamie Rose', .115], mamie_sourit: [.6, .285, 'Mamie Rose sourit', .13], plombier: [.58, .27, 'Le plombier', .105], journal: [.495, .225, 'Monsieur Albert', .08], perroquet: [.367, .215, 'Le perroquet détective', 0], raton: [.343, .268, 'Le raton masqué', .113], savant: [.483, .318, 'Le savant', .09],
  ecolier: [.6, .27, 'Hugo est en retard'], salopette: [.45, .3, 'Lina'], loupe: [.4, .3, 'Petit Paul enquête'], moussa_fort: [.45, .27, 'Moussa le fort'], casque: [.58, .27, 'DJ Junior'], roller: [.65, .28, 'Rayan à roulettes'], guitariste: [.42, .26, 'Le guitariste'], fille_clin: [.5, .26, 'Aïcha'], clown: [.48, .35, 'Le clown Pipo'],
  veste_rouge: [.42, .26, 'Le champion'], surfeur: [.5, .26, 'Le surfeur'], ninja: [.58, .27, 'Le ninja maladroit'], femme_baille: [.55, .28, 'Sonia a sommeil'], star: [.62, .26, 'La star'], timide: [.38, .27, 'Lucas le discret'], dame_chapeau: [.52, .3, 'Madame Fleurie'], pyjama: [.6, .27, 'Sami en pyjama'], cactus: [.7, .3, 'Tom et son cactus'],
  tantie_crie: [.4, .27, 'Tantie Bavarde'], mariee: [.38, .3, 'La mariée'], peintre: [.55, .3, 'Le peintre'], fatou_choc: [.45, .32, 'Fatou renverse tout'], livreur: [.52, .29, 'Le livreur'], stress: [.42, .3, 'Kévin stressé'], carnet: [.45, .32, 'La reporter'], touriste_carte: [.45, .29, 'Le touriste et sa carte'], viking: [.6, .35, 'La Viking chanteuse'],
  doute: [.4, .27, 'Rémi réfléchit'], papi_danse: [.43, .3, 'Papi danse'], saute: [.53, .25, 'Rémi a peur'], motard: [.5, .25, 'Le motard et son chat'], voyant: [.5, .33, 'Le voyant'], rosalie_rit: [.45, .28, 'Rosalie rit'], singe: [.383, .273, 'Le singe Kiko', .087], ado_langue: [.35, .29, 'Issa fait le fou'], barbier: [.52, .28, 'Le barbier'], afro: [.55, .37, 'Monsieur Afro'],
  serveur: [.42, .3, 'Le serveur'], ado_boude: [.4, .26, 'Issa boude'], megaphone: [.42, .24, 'Radio Quartier'], banane: [.63, .26, 'Oups, la banane'], femme_choc: [.57, .28, 'Tantie choquée'], infirmiere: [.52, .27, 'L’infirmière'], panique: [.55, .27, 'Marc panique'], boulanger: [.45, .32, 'Le boulanger'], tantie_rit: [.4, .28, 'Tantie rigole'], chef_rit: [.5, .33, 'Le chef rigole'],
  rusee: [.38, .28, 'Clara la rusée'], tantie_fatiguee: [.42, .24, 'Tantie est fatiguée'], gardien_nuit: [.55, .28, 'Le gardien de nuit'], ado_chuchote: [.4, .29, 'Junior chuchote'],
  ado: [.45, .22, 'Issa'], ado_arbre: [.52, .25, 'Issa dans l’arbre'], blond_carton: [.53, .27, 'Léo dans son carton'], bus: [.42, .38, 'Naya à l’arrêt'], cone: [.6, .4, 'Tom et son cône'], costaud: [.5, .22, 'Marcus et son araignée'],
  cuisinier: [.45, .32, 'Monsieur Chen'], docteure: [.55, .25, 'Docteure Aminata'], egout: [.5, .4, 'Gustave dans son trou'], fille_parapluie: [.45, .42, 'Mei'], fillette_panier: [.5, .28, 'Nina dans le panier'], flamant: [.6, .28, 'Kevin et son flamant'], foin: [.5, .25, 'Diego, très occupé'],
  indienne_balancoire: [.5, .26, 'Priya'], mamie_dj: [.5, .3, 'DJ Mamie Pizza'], mamie_hamac: [.42, .25, 'Mamie Adjoua'], papi: [.5, .2, 'Papi Koffi'], papi_fosse: [.48, .22, 'Papi dans le fossé'], robot: [.5, .38, 'Robot Hugo'], roux_bain: [.42, .25, 'Patrick au bain'],
  spaghetti: [.5, .35, 'Luca et ses spaghettis'], tantie: [.55, .25, 'Tantie Ramata'], taxi: [.68, .2, 'Ali le taxi'], theiere: [.5, .34, 'Boris, danseur de thé'], touriste: [.5, .25, 'Le touriste perdu'], tuba: [.48, .26, 'Le directeur plongeur'],
  chef_croissant: [.42, .32, 'Le chef et son croissant'], velo: [.47, .2, 'Lila à vélo'], mamie_patins: [.6, .28, 'Mamie Turbo'],
  awa: [.36, .29, 'Awa', .16], chat_detective: [.52, .31, 'Inspecteur Minou', .1], chevre: [.41, .275, 'La chèvre', .13], fatou_balcon: [.55, .31, 'Fatou', .07], indien_echelle: [.575, .215, 'Raj, qui surveille', .055], julie_bureau: [.572, .265, 'Julie', .06], karim: [.6, .27, 'Karim', .15],
  karim_ascenseur: [.535, .415, 'Karim, coincé', .065], lunettes: [.34, .3, 'La gardienne', .14], mamie_fenetre: [.585, .468, 'Mamie Odette', .055], moussa: [.37, .28, 'Moussa', .18], moussa_tonneau: [.72, .25, 'Moussa', .08], paul_moto: [.575, .24, 'Paul à moto', .055], paul_toit: [.5, .187, 'Paul sur le toit', .04],
  prof: [.335, .25, 'Le prof', .165], rosalie_etal: [.47, .28, 'Rosalie', .078], ventouse: [.55, .3, 'Madame Lopez', .08],
};
// De quel côté l'image regarde (1 = droite, -1 = gauche), et où couper les jambes pour la marche (hauteur, largeur).
const SENS = { singe: -1, policier: 1, jumelles: -1, directrice: 1, papi_severe: -1, karim_fache: -1, chien: -1, mamie_lunettes: 1, mamie_sourit: 1, plombier: -1, journal: 1, perroquet: -1, raton: -1, savant: -1, roller: 1, ninja: 1, saute: 1, karim: 1, awa: -1, prof: -1, moussa: -1, chevre: -1, chat_detective: 1, ventouse: -1, lunettes: -1, paul_moto: -1, garcon: -1, fillette: -1, chef_croissant: 1, velo: -1, mamie_patins: 1 };
const JAMBES = { singe: [.8, .42], policier: [.74, .52], jumelles: [.88, .5], directrice: [.86, .52], papi_severe: [.78, .5], karim_fache: [.77, .52], chien: [.83, .55], mamie_lunettes: [.92, .52], mamie_sourit: [.92, .5], plombier: [.81, .55], journal: [.76, .4], raton: [.84, .37], savant: [.86, .54], karim: [.78, .5], awa: [.9, .5], prof: [.76, .5], moussa: [.82, .5], chevre: [.8, .5], chat_detective: [.87, .5], ventouse: [.8, .55], lunettes: [.87, .5], garcon: [.76, .56], fillette: [.83, .47] };

/* ---------- Règles communes au jeu et au vérificateur ---------- */
const PORTEE = 460, DEMI = 22 * Math.PI / 180, VITESSE = 520, RAYON = 24, ATTRAPE = 95, ABRI = 118;
const cadre = ([img, x, y, h]) => { const l = h * TAILLES[img][0] / TAILLES[img][1]; return [x - l / 2, y - h, l, h]; };
const visage = s => { if (s.visage) return s.visage; const [x, y, l, h] = cadre(s), g = GENS[s[0]]; return [x + l * g[0], y + h * g[1]]; };
const butDe = s => s.but || [s[1], s[2] + 4];
const debutDe = s => { const [x, y] = butDe(s); return s.but ? [x + 30, y + 10] : [x + (x < 450 ? 78 : -78), y]; };
function preparer(n) { // tout ce que le jeu et le vérificateur doivent savoir d'un niveau
  const f = LIEUX[n.fond], b = n.m.map(cadre), haies = f.haies || [];
  return { ...f, corps: (f.h || 190) * .42, hh: f.h || 190, sol: [...f.sol, ...haies, ...b.map(([x, y, l, h]) => [x + l * .06, y + h * .5, l * .88, h * .5])], ombre: [...(n.caches || []).map(hd), ...(n.fond === 'village' ? haies.slice(0, 3) : haies), ...b.map(([x, y, l, h]) => [x + l * .06, y + h * .1, l * .88, h * .88])] };
}
function pose(v, t) { // yeux (x, y), direction du regard (a), pieds (px, py), distance parcourue (pas)
  const r = Math.PI / 180, amp = (v.amp || 0) * r; let a, X = v.s[1], Y = v.s[2], pas = 0, va = 0;
  if (v.type === 'tour') a = v.a0 * r + t / v.T * 2 * Math.PI;
  else if (v.type === 'balaie') a = v.a0 * r + amp * Math.sin(t / v.T * 2 * Math.PI);
  else {
    const P = [[X, Y], ...v.pts], vit = v.vit || 95, tour = .8, S = v.boucle ? [...P, P[0]] : [...P, ...P.slice(0, -1).reverse()], segs = S.slice(1).map((q, i) => { const p = S[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, q, d, dir: Math.atan2(q[1] - p[1], q[0] - p[0]), T: d / vit }; });
    const total = segs.reduce((s, g) => s + g.T + tour, 0), long = segs.reduce((s, g) => s + g.d, 0); let u = t % total, i = 0; pas = Math.floor(t / total) * long;
    while (u >= segs[i].T + tour) { u -= segs[i].T + tour; pas += segs[i].d; i++; }
    const g = segs[i], k = Math.min(1, u / g.T); X = g.p[0] + (g.q[0] - g.p[0]) * k; Y = g.p[1] + (g.q[1] - g.p[1]) * k; pas += g.d * k; a = g.dir; va = k < 1;
    if (k === 1) { const b = segs[(i + 1) % segs.length].dir; let e = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (e < -3.1) e += 2 * Math.PI; a += e * Math.min(1, (u - g.T) / tour); }
    a += amp * Math.sin(t * 1.5);
  }
  if (v.yeux) return { x: v.yeux[0], y: v.yeux[1], e: v.yeux[2], a, px: -999, py: -999, pas, portee: v.portee };
  const [cx, cy, l, h] = cadre([v.s[0], X, Y, v.s[3]]), s = SENS[v.s[0]], miroir = v.type === 'ronde' && s && Math.cos(a) * s < 0, g = v.phare ? [.2, .55, 0, .02] : GENS[v.s[0]];
  return { x: cx + l * (miroir ? 1 - g[0] : g[0]), y: cy + h * g[1], e: l * g[3], a, px: X, py: Y, pas, miroir, va, portee: v.portee || PORTEE, ronde: v.type === 'ronde' };
}
function passe(o, t) { // ce qui traverse : position, zone dangereuse, et annonce juste avant
  const u = (t + (o.d || 0)) % o.T / o.T, k = Math.max(0, (u - .4) / .6), x = o.s[1] + (o.x2 - o.s[1]) * k, [cx, , l] = cadre([o.s[0], x, o.s[2], o.s[3]]), h = o.s[3];
  return { x, y: o.s[2], r: [cx + l * .06, o.s[2] - h * .22, l * .88, h * .3], arrive: u > .27 && k < .1, la: k > 0, dt: k };
}
function rayon(x, y, a, murs, portee) {
  let d = portee; const c = Math.cos(a) || 1e-9, s = Math.sin(a) || 1e-9;
  for (const [mx, my, l, h] of murs) {
    const x1 = (mx - x) / c, x2 = (mx + l - x) / c, y1 = (my - y) / s, y2 = (my + h - y) / s, e = Math.max(Math.min(x1, x2), Math.min(y1, y2)), f = Math.min(Math.max(x1, x2), Math.max(y1, y2));
    if (e <= f && e > 0 && e < d) d = e;
  }
  return d;
}
function vu(p, x, y, n) { // x, y = pieds ; la lumière doit toucher le corps
  if (p.ronde && Math.hypot(x - p.px, y - p.py) < 62) return true;
  const dx = x - p.x, dy = y - n.corps - p.y, d = Math.hypot(dx, dy); if (d > p.portee) return false; const a = Math.atan2(dy, dx), e = Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a));
  return Math.abs(e) < DEMI && rayon(p.x, p.y, a, n.ombre, p.portee) >= d - 2;
}
const heurte = (o, x, y) => o.la && x > o.r[0] && x < o.r[0] + o.r[2] && y > o.r[1] && y < o.r[1] + o.r[3];
const dedans = (x, y, [a, b, l, h], m) => x > a - m && x < a + l + m && y > b - m && y < b + h + m;
const mur = (x, y, n, m = RAYON) => x < m || y < m || x > n.L - m || y > n.H - m + 14 || n.sol.some(r => dedans(x, y, r, m)) || !!n.libre && !n.libre.some(r => dedans(x, y, r, -m));
NIVEAUX.filter(n => LIEUX[n.fond].souffle).forEach(n => n.amis.forEach(s => { if (!s.but) { const [x, y] = visage(s); s.but = [x, y + 60]; } })); // dans ces scènes, le mot va à la tête, pas aux pieds
