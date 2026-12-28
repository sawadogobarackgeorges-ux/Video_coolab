// Le décor fait 900 x 1500. Chaque élément : [image, x du centre, y du bas, hauteur].
// v = ceux qui surveillent, amis = voisins à prévenir, m = obstacles (cachent la vue et bloquent le passage).
// Après tout changement : node outils/verifier.cjs /tmp/chemins.json
const NIVEAUX = [
  { id: 'karim', nom: 'L’ascenseur de Karim', fond: 'rue', depart: ['tantie_fenetre', 200, 400, 310], amis: [['taxi', 230, 1220, 240], ['ado_arbre', 700, 1210, 350], ['roux_bain', 520, 1475, 270]], m: [],
    v: [{ s: ['karim_ascenseur', 450, 800, 320], type: 'balaie', T: 6.5, a0: 90, amp: 110 }],
    rumeur: ['Karim est coincé dans l’ascenseur.', 'Karim habite dans l’ascenseur.', 'Karim s’est marié dans l’ascenseur.', 'Karim loue l’ascenseur à des touristes !'], fin: 'Karim : « Je cherchais juste le bouton. »' },
  { id: 'awa', nom: 'La toux d’Awa', fond: 'parc', depart: ['fillette_panier', 170, 1440, 270], amis: [['blond_carton', 720, 1440, 270], ['docteure', 180, 930, 280], ['indienne_balancoire', 710, 440, 350], ['foin', 190, 450, 300]], m: [['manguier', 450, 1180, 300], ['case', 720, 900, 270]],
    v: [{ s: ['awa_coiffeur', 450, 640, 330], type: 'balaie', T: 6, a0: 90, amp: 150 }],
    rumeur: ['Awa a toussé.', 'Awa est à l’hôpital.', 'Awa va épouser le docteur.', 'Le mariage est samedi.', 'Awa attend des triplés !'], fin: 'Awa : « J’ai avalé une arête. »' },
  { id: 'trou', nom: 'Le monsieur dehors', fond: 'nuit', depart: ['egout', 450, 1130, 230], amis: [['tantie_fenetre', 450, 400, 310], ['mamie_hamac', 735, 1180, 260], ['papi', 150, 1470, 290], ['ado', 750, 1475, 285]], m: [],
    v: [{ s: ['paul_moto', 200, 880, 290], x2: 700, y2: 880, type: 'marche', T: 9, miroir: 'gauche', phare: 1 }, { s: ['karim', 450, 1480, 280], type: 'balaie', T: 6, a0: -90, amp: 115, miroir: 'droite', phare: 1 }],
    rumeur: ['Un monsieur est dehors, la nuit.', 'Il vit sous la route.', 'C’est le roi des souterrains.', 'Il invite tout le quartier à dîner.', 'Au menu : soupe de pneus !'], fin: 'Le monsieur : « Je cherchais mon téléphone. »' },
  { id: 'prof', nom: 'Le bus du prof', fond: 'rue', depart: ['bus', 200, 1190, 300], amis: [['ado', 150, 790, 280], ['tantie_fenetre', 710, 400, 310], ['cuisinier', 710, 1190, 330], ['fille_parapluie', 450, 1475, 280]], m: [],
    v: [{ s: ['prof_porte', 430, 800, 330], type: 'balaie', T: 5.4, a0: 70, amp: 150 }],
    rumeur: ['Le prof a raté le bus.', 'Le prof a cassé le bus.', 'Le prof a volé le bus.', 'Le prof dort dans le bus.', 'Le prof s’est marié avec le bus !'], fin: 'Le prof : « Je suis venu à vélo. »' },
  { id: 'julie', nom: 'Le soupir de Julie', fond: 'immeuble', depart: ['docteure', 190, 490, 300], amis: [['roux_bain', 690, 490, 330], ['foin', 730, 970, 280], ['cuisinier', 180, 970, 330], ['bus', 190, 1450, 310], ['taxi', 680, 1450, 260]], m: [],
    v: [{ s: ['julie_bureau', 450, 970, 310], type: 'tour', T: 7.5, a0: -90 }],
    rumeur: ['Julie a soupiré au bureau.', 'Julie démissionne.', 'Julie a mangé le patron.', 'Julie est le nouveau patron.', 'Julie supprime les lundis.', 'Demain, réunion dans la baignoire !'], fin: 'Julie : « J’ai juste sommeil. »' },
  { id: 'fatou', nom: 'La coiffure de Fatou', fond: 'rue', depart: ['tantie_fenetre', 170, 400, 290], amis: [['ado', 170, 800, 280], ['docteure', 720, 800, 290], ['papi_fosse', 190, 1475, 290], ['taxi', 710, 1470, 240]], m: [],
    v: [{ s: ['fatou_balcon', 450, 440, 330], type: 'balaie', T: 5, a0: 90, amp: 85 }, { s: ['coiffeur_moitie', 450, 1200, 310], type: 'tour', T: 7, a0: 0, miroir: 'droite' }],
    rumeur: ['Fatou a changé de coiffure.', 'C’est une perruque.', 'La perruque est vivante.', 'La perruque a mordu le facteur.', 'La perruque se présente à la mairie !'], fin: 'Fatou : « C’est mon chat. »' },
  { id: 'rosalie', nom: 'La sauce de Rosalie', fond: 'marche', depart: ['cuisinier', 180, 440, 320], amis: [['fillette', 450, 390, 260], ['foin', 720, 440, 300], ['indienne_balancoire', 730, 900, 330], ['blond_carton', 720, 1440, 260], ['ado', 440, 1470, 285], ['fillette_panier', 160, 1450, 250]], m: [['case', 160, 1010, 270], ['maison_jaune', 560, 1170, 190]],
    v: [{ s: ['rosalie_etal', 450, 860, 330], type: 'tour', T: 7.5, a0: 0 }],
    rumeur: ['Rosalie a trop salé la sauce.', 'Elle a salé toute la rue.', 'La mer arrive chez Rosalie.', 'Rosalie vend des tickets de plage.', 'On a vu une baleine.', 'La baleine a goûté la sauce.', 'La baleine a demandé de l’eau !'], fin: 'Rosalie : « Personne ne m’a dit merci ! »' },
  { id: 'moussa', nom: 'Le 12 de Moussa', fond: 'marche', depart: ['foin', 170, 1450, 270], amis: [['blond_carton', 170, 1000, 250], ['fillette', 480, 330, 255], ['cuisinier', 740, 440, 310], ['indienne_balancoire', 730, 1475, 320], ['papi', 450, 1475, 285]], m: [['maison_bleue', 440, 850, 200], ['case', 400, 1190, 240]],
    v: [{ s: ['moussa_tonneau', 230, 600, 290], type: 'balaie', T: 5.4, a0: 45, amp: 100 }, { s: ['prof', 690, 1040, 310], type: 'balaie', T: 6.2, a0: 200, amp: 120, miroir: 'droite' }],
    rumeur: ['Moussa a eu 12 en maths.', 'Moussa a eu 20 en maths.', 'Moussa corrige le prof.', 'Moussa construit une fusée.', 'La fusée roule à la mangue.', 'Moussa déménage sur la Lune lundi !'], fin: 'Le prof : « 12 sur 40, oui ! »' },
  { id: 'paul', nom: 'Le téléphone de Paul', fond: 'nuit', depart: ['taxi', 190, 1150, 220], amis: [['egout', 470, 1100, 210], ['papi_fosse', 730, 1160, 280], ['fillette_panier', 160, 1475, 250], ['roux_bain', 460, 1480, 270], ['ado_arbre', 750, 1485, 310]], m: [],
    v: [{ s: ['paul_toit', 240, 800, 350], type: 'balaie', T: 6, a0: 60, amp: 90, phare: 1 }, { s: ['mamie_fenetre', 670, 420, 310], type: 'balaie', T: 5, a0: 100, amp: 60, phare: 1 }, { s: ['paul_moto', 180, 1300, 230], x2: 720, y2: 1300, type: 'marche', T: 10, miroir: 'gauche', phare: 1 }],
    rumeur: ['Paul a un nouveau téléphone.', 'Le téléphone parle tout seul.', 'Il a mis Paul dehors.', 'Il conduit la moto de Paul.', 'Il a demandé Rosalie en mariage.', 'Le téléphone est candidat à la mairie !'], fin: 'Paul : « Il n’a même plus de batterie. »' },
  { id: 'chevre', nom: 'Le bac de la chèvre', fond: 'parc', depart: ['fillette', 150, 420, 265], amis: [['blond_carton', 450, 330, 225], ['indienne_balancoire', 735, 450, 330], ['ado_arbre', 740, 960, 320], ['papi', 760, 1470, 285], ['fille_parapluie', 150, 1470, 290], ['foin', 170, 960, 290]], m: [['manguier', 450, 1110, 270]],
    v: [{ s: ['chevre_journal', 450, 730, 310], type: 'tour', T: 6.5, a0: 90, miroir: 'droite' }, { s: ['indien_echelle', 450, 1480, 330], type: 'balaie', T: 5.5, a0: -90, amp: 120 }],
    rumeur: ['La chèvre a mangé un cahier.', 'La chèvre sait lire.', 'La chèvre passe le bac.', 'Elle a eu mention très bien.', 'Elle corrige les copies.', 'Elle mange les mauvaises notes.', 'La chèvre est la nouvelle directrice !'], fin: 'La chèvre : « Bêêê. » Tout le monde a applaudi.' },
];
// Où se trouve le visage dans chaque image (part de la largeur, part de la hauteur) et le nom affiché dans l'album.
const GENS = {
  ado: [.45, .22, 'Issa'], ado_arbre: [.52, .25, 'Issa dans l’arbre'], awa_coiffeur: [.5, .42, 'Awa'], blond_carton: [.53, .27, 'Léo dans son carton'], bus: [.42, .38, 'Naya à l’arrêt'], chevre_journal: [.45, .28, 'La chèvre'],
  coiffeur_moitie: [.6, .28, 'Marco, à moitié coiffé'], cuisinier: [.45, .32, 'Monsieur Chen'], docteure: [.55, .25, 'Docteure Aminata'], egout: [.5, .4, 'Gustave dans son trou'], fatou_balcon: [.5, .36, 'Fatou'], fille_parapluie: [.45, .42, 'Mei'],
  fillette: [.45, .22, 'Binta'], fillette_panier: [.5, .28, 'Binta dans le panier'], foin: [.5, .25, 'Diego, très occupé'], indien_echelle: [.5, .2, 'Raj, qui surveille'], indienne_balancoire: [.5, .26, 'Priya'], julie_bureau: [.62, .23, 'Julie'],
  karim: [.5, .22, 'Karim'], karim_ascenseur: [.5, .38, 'Karim, coincé'], mamie_fenetre: [.53, .4, 'Mamie Odette'], mamie_hamac: [.42, .25, 'Mamie Adjoua'], moussa_tonneau: [.78, .25, 'Moussa'], papi: [.5, .2, 'Papi Koffi'],
  papi_fosse: [.48, .22, 'Papi dans le fossé'], paul_moto: [.55, .17, 'Paul à moto'], paul_toit: [.5, .17, 'Paul sur le toit'], prof: [.5, .22, 'Le prof'], prof_porte: [.47, .37, 'Le prof à la porte'], rosalie_etal: [.5, .32, 'Rosalie'],
  roux_bain: [.42, .25, 'Patrick au bain'], tantie_fenetre: [.53, .42, 'Tantie Ramata'], taxi: [.68, .2, 'Ali le taxi'],
};

/* ---------- Règles communes au jeu et au vérificateur ---------- */
const LARG = 900, HAUT = 1500, PORTEE = 500, DEMI = 24 * Math.PI / 180, VITESSE = 860, RAYON = 24, ATTRAPE = 84;
const cadre = ([img, x, y, h]) => { const l = h * TAILLES[img][0] / TAILLES[img][1]; return [x - l / 2, y - h, l, h]; };
const visage = s => { const [x, y, l, h] = cadre(s), g = GENS[s[0]]; return [x + l * g[0], y + h * g[1]]; };
const mursDe = n => n.m.map(s => { const [x, y, l, h] = cadre(s); return [x + l * .1, y + h * .22, l * .8, h * .7]; });
function pose(v, t) {
  const r = Math.PI / 180, [x, y] = visage(v.s);
  if (v.type === 'tour') return { x, y, a: v.a0 * r + t / v.T * 2 * Math.PI, dx: 0 };
  if (v.type === 'balaie') return { x, y, a: v.a0 * r + v.amp * r * Math.sin(t / v.T * 2 * Math.PI), dx: 0 };
  const c = (t / v.T) % 1, [k, tr] = c < .4 ? [c / .4, 0] : c < .5 ? [1, (c - .4) / .1] : c < .9 ? [1 - (c - .5) / .4, 1] : [0, 1 + (c - .9) / .1];
  const dx = (v.x2 - v.s[1]) * k; return { x: x + dx, y, a: tr * Math.PI, dx };
}
function rayon(x, y, a, murs) {
  let d = PORTEE; const c = Math.cos(a) || 1e-9, s = Math.sin(a) || 1e-9;
  for (const [mx, my, l, h] of murs) {
    const x1 = (mx - x) / c, x2 = (mx + l - x) / c, y1 = (my - y) / s, y2 = (my + h - y) / s, e = Math.max(Math.min(x1, x2), Math.min(y1, y2)), f = Math.min(Math.max(x1, x2), Math.max(y1, y2));
    if (e <= f && e > 0 && e < d) d = e;
  }
  return d;
}
function vu(p, x, y, murs) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 50) return true; if (d > PORTEE) return false;
  const a = Math.atan2(dy, dx), e = Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a));
  return Math.abs(e) < DEMI && rayon(p.x, p.y, a, murs) >= d - 2;
}
const mur = (x, y, murs) => x < RAYON || y < RAYON || x > LARG - RAYON || y > HAUT - RAYON || murs.some(([a, b, l, h]) => x > a - RAYON && x < a + l + RAYON && y > b - RAYON && y < b + h + RAYON);
