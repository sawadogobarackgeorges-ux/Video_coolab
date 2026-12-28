// Le quartier fait 900 x 1200. v = la victime qui surveille, amis = les voisins à prévenir, m = maisons [x, y, largeur, hauteur, couleur, toit].
// rumeur : une phrase au départ, puis une par voisin. Vérifier tout changement avec : node outils/verifier.cjs
const GENS = [
  { haut: '#2f8fd4', peau: '#6b3a20', cheveux: 'court' },
  { haut: 'url(#wax2)', manche: '#0f7f8c', cheveux: 'foulard', cc: '#0f7f8c', boucle: '#ffd01f' },
  { haut: '#7cc142', cheveux: 'afro' },
  { haut: '#ffc21a', peau: '#8a5230', cheveux: 'nattes' },
  { haut: '#fff3d6', peau: '#5e3319', cheveux: 'gris', lunettes: 1 },
  { haut: 'url(#wax4)', manche: '#b3203c', cheveux: 'chignons', boucle: '#ffd01f' },
];
const MAISON = ['#ffd45c', '#ef7f6b', '#5cc0a8', '#8fdcef', '#fff3d6'], TOIT = ['#c2452d', '#7d3a5c', '#3b6fd4', '#94623a'];
const NIVEAUX = [
  { nom: 'Le poulet de Karim', depart: [450, 1060], amis: [[140, 720], [450, 130], [760, 720]],
    m: [[250, 800, 130, 120], [540, 800, 130, 120], [180, 330, 140, 120], [600, 330, 140, 120]],
    v: [{ x: 450, y: 560, type: 'tour', T: 7, a0: -90, qui: { haut: '#e8402a', cheveux: 'casquette', cc: '#2f8fd4' } }],
    rumeur: ['Karim a mangé un poulet.', 'Karim a mangé dix poulets.', 'Karim a mangé tout le poulailler.', 'Les poules du pays fuient Karim !'],
    fin: 'Karim : « Mais… c’était un œuf ! »' },
  { nom: 'La toux d’Awa', depart: [130, 1060], amis: [[760, 1050], [450, 620], [140, 190], [760, 190]],
    m: [[330, 850, 220, 110], [100, 440, 150, 110], [650, 440, 150, 110]],
    v: [{ x: 450, y: 260, type: 'balaie', T: 5, a0: 90, amp: 85, qui: { haut: '#c9508c', cheveux: 'foulard', cc: '#ffc21a', boucle: '#ffd01f' } }],
    rumeur: ['Awa a toussé.', 'Awa est à l’hôpital.', 'Awa va épouser le docteur.', 'Le mariage est samedi.', 'Awa attend des triplés !'],
    fin: 'Awa : « J’ai juste avalé une arête. »' },
  { nom: 'Le bus du prof', depart: [450, 1060], amis: [[130, 900], [770, 700], [130, 460], [770, 180]],
    m: [[300, 850, 140, 110], [330, 260, 240, 110], [560, 880, 130, 110]],
    v: [{ x: 160, y: 680, x2: 610, y2: 560, type: 'marche', T: 8, qui: { haut: '#fff', peau: '#5e3319', cheveux: 'gris', lunettes: 1, barbe: '#e9e4dc' } }],
    rumeur: ['Le prof a raté le bus.', 'Le prof a cassé le bus.', 'Le prof a volé le bus.', 'Le prof dort dans le bus.', 'Le prof s’est marié avec le bus !'],
    fin: 'Le prof : « Je suis venu à vélo. »' },
  { nom: 'Le 12 de Moussa', depart: [120, 120], amis: [[780, 130], [450, 440], [120, 800], [780, 820], [450, 1060]],
    m: [[370, 60, 150, 120], [130, 480, 150, 120], [620, 480, 150, 120], [370, 840, 160, 110]],
    v: [{ x: 290, y: 330, type: 'balaie', T: 4.6, a0: 60, amp: 95, qui: { haut: '#3f9b45', cheveux: 'court', peau: '#6b3a20' } }, { x: 600, y: 730, type: 'balaie', T: 5.4, a0: 200, amp: 95, qui: { haut: '#3f9b45', cheveux: 'foulard', cc: '#3f9b45' } }],
    rumeur: ['Moussa a eu 12 en maths.', 'Moussa a eu 20 en maths.', 'Moussa corrige le prof.', 'Les Américains cherchent Moussa.', 'Moussa construit une fusée.', 'Moussa déménage sur la Lune lundi !'],
    fin: 'Sa maman : « 12 sur 40, oui ! »' },
  { nom: 'La coiffure de Fatou', depart: [450, 610], amis: [[130, 150], [770, 150], [130, 1060], [770, 1060]],
    m: [[250, 270, 130, 110], [530, 270, 130, 110], [250, 850, 130, 110], [530, 850, 130, 110]],
    v: [{ x: 450, y: 130, x2: 450, y2: 420, type: 'marche', T: 6, qui: { haut: 'url(#wax1)', manche: '#e8402a', cheveux: 'afro', cc: '#8d2f5e' } }, { x: 450, y: 1040, type: 'tour', T: 6, a0: 0, qui: { haut: 'url(#wax1)', manche: '#e8402a', cheveux: 'afro', cc: '#8d2f5e' } }],
    rumeur: ['Fatou a changé de coiffure.', 'C’est une perruque.', 'La perruque coûte un million.', 'La perruque est vivante.', 'La perruque a mordu le facteur !'],
    fin: 'Fatou : « C’est mon chat. »' },
  { nom: 'Le téléphone de Paul', depart: [130, 600], amis: [[450, 150], [770, 380], [450, 610], [770, 860], [450, 1060]],
    m: [[200, 300, 150, 110], [560, 560, 90, 110], [200, 820, 150, 110], [560, 960, 90, 90]],
    v: [{ x: 450, y: 370, type: 'tour', T: 6.5, a0: 90, qui: { haut: '#ff8a1f', cheveux: 'casquette', cc: '#e8402a' } }, { x: 450, y: 850, type: 'tour', T: -6.5, a0: -90, qui: { haut: '#ff8a1f', cheveux: 'casquette', cc: '#e8402a' } }],
    rumeur: ['Paul a un nouveau téléphone.', 'Le téléphone parle tout seul.', 'Il commande dans la maison.', 'Il a mis Paul dehors.', 'Il conduit la moto de Paul.', 'Le téléphone est candidat à la mairie !'],
    fin: 'Paul : « Il n’a même plus de batterie. »' },
  { nom: 'La sauce de Rosalie', depart: [450, 1060], amis: [[120, 1000], [120, 560], [120, 150], [780, 150], [780, 560], [780, 1000]],
    m: [[230, 740, 110, 110], [560, 740, 110, 110], [230, 310, 110, 110], [560, 310, 110, 110]],
    v: [{ x: 450, y: 160, x2: 450, y2: 900, type: 'marche', T: 9, qui: { haut: 'url(#wax3)', manche: '#ffc21a', cheveux: 'foulard', cc: '#b3203c', boucle: '#ffd01f' } }],
    rumeur: ['Rosalie a trop salé la sauce.', 'Elle a salé toute la rue.', 'Le puits est salé.', 'La mer arrive chez Rosalie.', 'Rosalie vend des tickets de plage.', 'On a vu une baleine.', 'La baleine a goûté la sauce et elle est repartie !'],
    fin: 'Rosalie : « Personne ne m’a dit merci ! »' },
  { nom: 'Le bac de la chèvre', depart: [450, 620], amis: [[450, 130], [780, 330], [780, 900], [450, 1060], [120, 900], [120, 330]],
    m: [[260, 180, 100, 110], [540, 180, 100, 110], [590, 560, 100, 110], [210, 560, 100, 110], [260, 960, 100, 100], [540, 960, 100, 100]],
    v: [{ x: 450, y: 370, type: 'balaie', T: 5, a0: -90, amp: 150, qui: 'chevre' }, { x: 450, y: 870, type: 'balaie', T: 5.6, a0: 90, amp: 150, qui: 'chevre' }],
    rumeur: ['La chèvre a mangé un cahier.', 'La chèvre sait lire.', 'La chèvre passe le bac.', 'Elle a eu mention très bien.', 'Elle corrige les copies.', 'Elle mange les mauvaises notes.', 'La chèvre est la nouvelle directrice !'],
    fin: 'La chèvre : « Bêêê. » Tout le monde a applaudi.' },
];

/* ---------- Règles communes au jeu et au vérificateur ---------- */
const PORTEE = 400, DEMI = 27 * Math.PI / 180, VITESSE = 720, RAYON = 24, ATTRAPE = 74;
function pose(v, t) {
  const r = Math.PI / 180;
  if (v.type === 'tour') return { x: v.x, y: v.y, a: v.a0 * r + t / v.T * 2 * Math.PI };
  if (v.type === 'balaie') return { x: v.x, y: v.y, a: v.a0 * r + v.amp * r * Math.sin(t / v.T * 2 * Math.PI) };
  // marche : aller, demi-tour, retour, demi-tour
  const c = ((t / v.T) % 1 + 1) % 1, base = Math.atan2(v.y2 - v.y, v.x2 - v.x);
  const [k, tr] = c < .38 ? [c / .38, 0] : c < .5 ? [1, (c - .38) / .12] : c < .88 ? [1 - (c - .5) / .38, 1] : [0, 1 + (c - .88) / .12];
  return { x: v.x + (v.x2 - v.x) * k, y: v.y + (v.y2 - v.y) * k, a: base + tr * Math.PI };
}
// Distance parcourue par un rayon avant de toucher une maison.
function rayon(x, y, a, murs) {
  let d = PORTEE; const c = Math.cos(a) || 1e-9, s = Math.sin(a) || 1e-9;
  for (const [mx, my, l, h] of murs) {
    const x1 = (mx - x) / c, x2 = (mx + l - x) / c, y1 = (my - y) / s, y2 = (my + h - y) / s, e = Math.max(Math.min(x1, x2), Math.min(y1, y2)), f = Math.min(Math.max(x1, x2), Math.max(y1, y2));
    if (e <= f && e > 0 && e < d) d = e;
  }
  return d;
}
function vu(p, x, y, murs) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 46) return true; if (d > PORTEE) return false;
  const a = Math.atan2(dy, dx), e = Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a));
  return Math.abs(e) < DEMI && rayon(p.x, p.y, a, murs) >= d - 2;
}
const mur = (x, y, murs) => x < RAYON || y < RAYON || x > 900 - RAYON || y > 1200 - RAYON || murs.some(([a, b, l, h]) => x > a - RAYON && x < a + l + RAYON && y > b - RAYON && y < b + h + RAYON);
