// Chaque scène fait 1200 x 900. D(id, original, modifié) déclare une différence.
// « ordre » : les différences les plus visibles d'abord (niveaux faciles), les autres ensuite.
const SCENES = {
marche: {
  titre: 'Le marché', fond: '#ff7a2f',
  fin: 'La chèvre a tout goûté. Elle n’a rien payé.',
  dessin() {
    return R(-10, -10, 1220, 640, 0, '#86d9ec', 0) + G(1070, 110, 1, soleil(D('soleil', false, true)))
      + G(330, 80, .9, nuage()) + D('nuage', G(900, 66, .6, nuage()), '')
      + G(20, 610, 1, maison(230, 230, '#f7c948', '#c2452d', D('fenetre', fenetre(28, -196), '') + fenetre(146, -196) + porte(86, 0, '#2f8fd4')))
      + G(290, 610, 1, maison(210, 190, '#ef7f6b', '#7d3a5c', fenetre(30, -160)))
      + G(900, 610, 1, maison(260, 250, '#5cc0a8', '#c2452d', fenetre(30, -214) + fenetre(176, -214, D('vitre', '#8fdcef', '#ffd45c'))))
      + L('M-10 176Q600 250 1210 150', K, 5) + G(196, 176, .9, oiseau()) + D('oiseau', G(80, 160, .9, oiseau('#e8402a')), '')
      + R(-10, 606, 1220, 310, 0, '#e8a45e', 0) + L('M-10 606H1210') + L('M70 690H150M1020 640H1100M900 872H960M40 860H110', '#c97f3c', 8)
      // parasol et vendeuse
      + R(640, 130, 18, 460, 0, '#b98a4e')
      + perso(500, 478, .86, { sansJambes: 1, haut: 'url(#wax2)', manche: '#0f7f8c', cheveux: 'foulard', cc: D('foulard', '#e8402a', '#3f9b45'), bouche: 'rire', boucle: D('boucle', '#ffd01f', ''), b: ['M-78 40Q-150 100 -120 190', 'M78 40Q160 60 150 -40'], r: [5, 0] })
      + G(0, -78, 1, P('M250 330Q300 160 650 140Q1000 160 1040 330Q990 300 942 330Q890 300 844 330Q800 300 746 330Q700 300 650 330Q600 300 552 330Q500 300 452 330Q400 300 352 330Q300 300 250 330Z', '#fff3d6')
      + [[352, 452, 480], [552, 650, 0], [746, 844, 810]].map(([a, b2], i) => P(`M${a} 330Q${a + 50} 300 ${b2} 330Q${(b2 + 650) / 2 - (b2 > 650 ? 10 : -10)} 180 650 140Q${(a + 650) / 2 - (a > 650 ? 20 : 20)} 190 ${a} 330Z`, i === 2 ? D('parasol', '#e8402a', '#2f8fd4') : '#e8402a')).join('') + C(650, 136, 13, '#ffc21a'))
      + G(800, 270, 1.05, bananes(D('bananes', 5, 3)))
      // étal
      + R(270, 590, 640, 210, 6, '#b9783f') + L('M270 660H910M270 730H910M430 600V796M750 600V796', '#8f5627', 6) + R(250, 566, 680, 40, 8, '#d99a4a')
      + [[300, 0], [350, 0], [400, 0], [325, -40], [375, -40]].map(([x, y]) => G(x, 540 + y, 1, mangue())).join('') + G(350, 460, 1, mangue(D('mangue', '#ffb01f', '#7cc142')))
      + [[640, 0], [690, 0], [740, 0], [665, -42], [715, -42]].map(([x, y]) => G(x, 542 + y, 1, tomate())).join('') + D('tomate', G(690, 458, 1, tomate()), '')
      + G(822, 520, .95, ananas()) + D('ananas', G(888, 520, .95, ananas()), '')
      // devant
      + G(456, 812, 1, panier() ) + [[-34, -34], [0, -40], [34, -34]].map(([x, y]) => G(456 + x, 812 + y, .9, oignon())).join('') + G(456, 812, 1, P('M-72 -22H72L54 52H-54Z', '#d99a4a') + L('M-66 0H66M-60 26H60M-36 -20L-28 50M0 -20V50M36 -20L28 50', '#b27e3d', 5))
      + G(600, 812, 1, seau(D('seau', '#2f8fd4', '#e8402a')))
      + R(690, 790, 150, 84, 5, '#c98a4e') + L('M690 832H840', K, 5) + G(764, 712, .95, chat({ dort: D('chat', false, true) }))
      // garçon à la pastèque
      + perso(1040, 500, .82, { haut: '#fff', manche: '#fff', bas: 'short', cbas: '#3f9b45', peau: '#6b3a20', yeux: 'grand', bouche: 'coin', r: [-4, 2], b: ['M-78 40Q-170 -40 -76 -196', 'M78 40Q170 -40 76 -196'], sur: TX(0, 150, D('maillot', '10', '7'), 92, '#e8402a'), chapeau: G(0, -140, 1.15, pasteque(D('pasteque', false, true))) })
      // la chèvre
      + G(236, 740, .92, chevre({ corne: true, bouche: 'M-52 26Q-34 32 -18 26', extra: G(-70, 34, 1, D('carotte', P('M8 -10Q-34 0 -48 22Q-18 24 14 10Z', '#ff8a1f', 5) + L('M-20 6L-14 14', K, 3), G(-10, 0, .8, bananes(1), 60))), tache: D('tache', '#c98a4e', '#4a4658') }))
  },
  ordre: ['oiseau', 'parasol', 'seau', 'carotte', 'maillot', 'foulard', 'soleil', 'ananas', 'chat', 'fenetre', 'pasteque', 'tomate', 'bananes', 'tache', 'boucle', 'mangue', 'nuage', 'vitre'],
},

cuisine: {
  titre: 'La cuisine de maman', fond: '#14808a',
  fin: '« Maman, c’est pas moi. C’est le chat qui m’a donné ça. »',
  dessin() {
    return R(-10, -10, 1220, 660, 0, '#ffd27a', 0) + R(-10, 430, 1220, 220, 0, '#fff3d6', 0) + L('M-10 430H1210M-10 504H1210M-10 578H1210' + Array.from({ length: 16 }, (_, i) => `M${i * 80 + 10} 430V650`).join(''), '#e6cfa2', 4)
      + R(-10, 650, 1220, 260, 0, '#c4573a', 0) + L('M-10 650H1210') + L('M-10 730H1210M200 650L120 900M480 650L450 900M760 650L790 900M1040 650L1120 900', '#a5432a', 5)
      // étagère
      + R(50, 130, 400, 20, 4, '#94623a') + R(50, 270, 400, 20, 4, '#94623a')
      + R(70, 60, 60, 70, 10, '#e8402a') + R(66, 46, 68, 20, 6, '#fff3d6', 5) + R(150, 74, 56, 56, 10, D('bocal', '#3f9b45', '#2f8fd4')) + R(146, 60, 64, 20, 6, '#fff3d6', 5)
      + G(262, 100, 1, P('M-34 -26H34L28 30H-28Z', '#ff8a1f') + L('M34 -16Q58 -10 30 14') ) + D('theiere', G(372, 94, 1, P('M-46 36C-60 -30 60 -30 46 36Z', '#2f8fd4') + L('M44 10Q70 6 74 -18', K, 16) + L('M44 10Q70 6 74 -18', '#2f8fd4', 6) + L('M-40 -2Q-76 0 -44 26') + C(0, -20, 8, '#ffd45c', 5)), '')
      + [90, 150, 210].map((x, i) => i === 2 ? D('assiette', C(x, 228, 40, '#fff') + C(x, 228, 22, '#8fdcef', 4), C(x, 228, 40, '#fff') + C(x, 228, 22, '#e8402a', 4)) : C(x, 228, 40, '#fff') + C(x, 228, 22, '#8fdcef', 4)).join('')
      + R(262, 200, 50, 70, 8, '#fff3d6') + TX(287, 244, 'SEL', 20)
      // ustensiles
      + L('M500 90H760', K, 10) + G(540, 96, 1, L('M0 0V70', K, 10) + E(0, 92, 20, 26, '#b9bfca')) + G(620, 96, 1, L('M0 0V54', K, 12) + C(0, 96, 42, '#4a4658') + C(0, 96, 28, '#6b667d', 0)) + D('fourchette', G(710, 96, 1, L('M0 0V70', K, 10) + P('M-22 110V72H22V110M-7 74V110M7 74V110', 'none', 7)), G(710, 96, 1, L('M0 0V70', K, 10) + E(0, 92, 20, 26, '#b9bfca')))
      // fenêtre avec coq
      + R(840, 70, 250, 220, 8, '#86d9ec') + F('M843 230Q960 200 1087 236V287H843Z', '#7cc142') + G(960, 206, 1, poule({ c: D('coq', '#ff8a1f', '#fff3d6'), coq: 1 })) + L('M840 70H1090V290H840Z', K, 14) + L('M840 70H1090V290H840Z', '#94623a', 6) + R(824, 282, 282, 20, 4, '#94623a')
      + G(1150, 366, .82, horloge(D('heure', 3, 9), 0)) 
      // mère et cuisinière
      + G(130, 620, 1, R(-90, -70, 470, 250, 10, '#e9e4dc') + R(-60, -10, 190, 130, 10, '#4a4658') + R(-44, 6, 158, 100, 8, '#ff8a1f', 5) + P('M-20 104Q-26 60 4 34Q14 60 34 50Q40 20 60 14Q58 60 88 104Z', '#ffd91f', 4) + [180, 236, 292].map((x, i) => C(x, 58, 15, i === 1 ? D('bouton', '#e8402a', '#3f9b45') : '#e8402a', 5)).join('') + R(170, 88, 160, 72, 8, '#d3ccc0', 5))
      + perso(380, 424, .95, { sansJambes: 1, haut: 'url(#wax1)', manche: '#e8402a', cheveux: 'foulard', cc: D('foulard', '#0f7f8c', '#c9508c'), yeux: D('yeux', 'ouvert', 'content'), bouche: 'sourire', boucle: '#ffd01f', r: [-6, 5], b: ['M78 40Q130 120 90 200'], sur: P('M-60 60H60L74 222Q0 234 -74 222Z', '#fff3d6', 5) + D('coeur', F('M0 176C-46 140 -20 108 0 130C20 108 46 140 0 176Z', '#e8402a'), '') })
      + G(180, 500, 1.15, marmite(F('M-80 -34Q-60 -84 0 -84T80 -34Q0 -10 -80 -34Z', '#ff8a1f') + L('M-80 -34Q-60 -84 0 -84T80 -34') + [[-40, -52], [-8, -66], [28, -58], [6, -42], [48, -44], [-24, -38]].map(([x, y]) => E(x, y, 6, 3, '#fff3d6', 0)).join('') + D('piment', P('M-60 -58Q-54 -100 -26 -106Q-34 -84 -30 -66Z', '#e8402a', 4) + L('M-26 -106L-18 -116', '#3f9b45', 6), '')))
      + bras('M306 462Q250 500 206 400', '#7a4527', '#e8402a') + L('M206 416L190 330', K, 14) + L('M206 416L190 330', '#d99a4a', 6)
      + L('M120 372Q100 340 122 314T116 262M262 384Q246 356 264 334', '#ffffffcc', 9)
      // garçon voleur
      + perso(1010, 470, .78, { sansJambes: 1, haut: D('tshirt', '#3f9b45', '#ffc21a'), peau: '#6b3a20', bouche: 'dents', yeux: 'ouvert', r: [-8, 0], sourcils: 'haut', b: ['M78 40Q120 120 90 210'], bAvant: ['M-78 40Q-190 60 -160 -40'], sur: L('M-88 90Q0 104 88 90', '#ffffffaa', 12) }) + G(886, 414, .95, poulet(), -20)
      // table
      + membre('M640 690V890', '#94623a', 20) + membre('M1140 690V890', '#94623a', 20) + R(600, 632, 580, 50, 10, 'url(#wax3)') + P('M600 670Q640 720 680 676Q730 724 780 676Q830 724 890 676Q940 724 1000 676Q1050 724 1100 676Q1140 720 1180 670V640H600Z', 'url(#wax3)')
      + G(690, 600, 1, R(-70, 14, 140, 20, 6, '#d99a4a', 5) + G(-28, -8, .9, tomate()) + D('oignon', G(26, -6, .9, oignon()), G(26, -8, .9, tomate())))
      + G(830, 600, 1, E(0, 22, 70, 16, '#fff') + G(-26, 0, .8, poulet()) + D('cuisse', G(30, 0, .8, poulet()), ''))
      + G(1090, 588, .9, bouteille(D('jus', '#ff8a1f', '#c9508c'))) + G(970, 612, 1, P('M-34 -26H34L24 22H-24Z', '#fff') + L('M-28 -8H28', '#2f8fd4', 6))
      // sous la table
      + G(880, 800, 1.05, chat({ c: '#8a8594', dort: false })) + D('arete', G(1050, 862, 1, L('M-40 0H34M-22 -14V14M-6 -16V16M10 -14V14', K, 6) + P('M34 -14L60 0L34 14Z', '#fff', 5)), '')
      + G(560, 810, 1.05, bidon(D('bidon', '#ffd01f', '#5cc0a8')))
      // la chèvre entre par la gauche
      + M(86, 800, 1.1, chevreTete({ extra: D('torchon', P('M-60 26L-96 40L-90 96L-50 80L-30 30Z', '#2f8fd4', 5) + L('M-90 58L-46 44', '#fff', 6), '') }))
  },
  ordre: ['theiere', 'bidon', 'foulard', 'cuisse', 'coq', 'tshirt', 'torchon', 'coeur', 'heure', 'jus', 'arete', 'fourchette', 'oignon', 'assiette', 'bocal', 'yeux', 'piment', 'bouton'],
},

classe: {
  titre: 'La salle de classe', fond: '#2f7d4a',
  fin: 'Seule la chèvre a compris la leçon.',
  dessin() {
    const banc = (x, c) => membre(`M${x - 110} 770V890`, '#6b667d', 12) + membre(`M${x + 110} 770V890`, '#6b667d', 12) + R(x - 150, 730, 300, 90, 8, c) + R(x - 164, 712, 328, 28, 8, '#d99a4a');
    return R(-10, -10, 1220, 640, 0, '#8fd6c4', 0) + R(-10, 480, 1220, 150, 0, '#4fae9a', 0) + L('M-10 480H1210', '#3a907e', 7) + R(-10, 630, 1220, 280, 0, '#e8b06e', 0) + L('M-10 630H1210')
      // tableau
      + R(320, 70, 540, 330, 8, '#94623a') + R(340, 90, 500, 290, 4, '#24594a', 5)
      + TX(480, 176, D('calcul', '2+2=4', '2+2=5'), 62, '#fff') + `<g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">` 
      + '<path d="M650 330V250H760V330ZM636 252L705 196L774 252M690 330V290H720V330"/>' + D('craie', '<circle cx="780" cy="146" r="26"/><path d="M780 108V98M780 194V184M818 146H828M732 146H742M808 118L815 111M752 118L745 111"/>', '<path d="M790 118A32 32 0 1 0 806 168A26 26 0 0 1 790 118Z"/>')
      + '<path d="M390 320C390 250 440 230 480 250C520 220 570 260 560 320M390 320H560M410 320V350M440 320V350M520 320V350M548 320V350M390 290Q366 280 370 250L388 262"/></g>' + R(420, 386, 80, 14, 4, '#fff3d6', 4) + D('eponge', R(700, 376, 70, 24, 6, '#ffc21a', 5), '')
      // fenêtre, horloge, mappemonde
      + R(930, 80, 220, 230, 6, '#b8ecf7') + G(1046, 250, .42, arbre([[-80, -90], [10, -150], [70, -70]].map(([x, y]) => C(x, y, 22, D('fruits', '#ffb01f', '#e8402a'), 9)).join(''))) + L('M930 80H1150V310H930ZM1040 80V310', K, 14) + L('M930 80H1150V310H930ZM1040 80V310', '#fff3d6', 5)
      + G(230, 116, .95, horloge(8, 0, D('horloge', '#e8402a', '#2f8fd4')))
      + R(960, 440, 200, 190, 6, '#b9783f') + L('M1060 440V630M1044 530V550M1076 530V550') + G(1010, 376, 1, L('M-30 62H30M0 62V44') + C(0, 0, 44, '#2f8fd4') + D('globe', P('M-26 -30Q0 -36 6 -14Q22 -4 6 24Q-10 16 -12 -4Q-34 -8 -26 -30Z', '#7cc142', 4), P('M4 -34Q34 -24 28 6Q14 20 6 0Q-10 -10 4 -34Z', '#7cc142', 4)) + L('M-52 -14A54 54 0 0 0 20 50', '#ffc21a', 7))
      + G(1110, 424, 1, livre('#e8402a')) + G(1110, 402, 1, livre('#ffc21a')) + D('livre', G(1106, 380, 1, livre('#3b6fd4')), '')
      // balai
      + L('M60 250L104 560', K, 16) + L('M60 250L104 560', '#d99a4a', 7) + P('M84 556L126 550L156 636L84 646Z', D('balai', '#ffc21a', '#c9508c')) + L('M106 580L112 636M124 576L136 632', K, 4)
      // maître
      + perso(236, 372, .9, { peau: '#5e3319', cheveux: 'gris', lunettes: D('lunettes', true, false), barbe: D('barbe', '', '#e9e4dc'), bouche: D('barbe2', 'rire', 'o'), haut: '#fff3d6', manche: '#fff3d6', cbas: '#7d3a5c', chaussure: '#38323f', r: [6, 2], b: ['M-78 40Q-130 120 -96 200', 'M78 40Q130 60 160 -30'], sur: P('M-10 12L-20 120L0 146L20 120L10 12Z', D('cravate', '#e8402a', '#3f9b45'), 5) }) + L('M380 345L470 250', K, 10)
      // élèves
      + perso(330, 634, .74, { sansJambes: 1, haut: '#2f8fd4', peau: '#7a4527', yeux: 'dort', bouche: 'bave', b: [] , bAvant: ['M-78 60Q-120 120 -10 116', 'M78 60Q120 130 10 122'] }) + D('zzz', TX(440, 520, 'Z', 54, '#fff', `stroke="${K}" stroke-width="5" paint-order="stroke"`) + TX(478, 474, 'z', 40, '#fff', `stroke="${K}" stroke-width="5" paint-order="stroke"`), '')
      + banc(330, '#2f8fd4') + G(420, 700, 1, livre('#7cc142'))
      + M(650, 618, 1.05, P('M-40 150Q-50 60 0 50Q60 40 70 150Z', '#fffaf0') + chevreTete({ extra: C(4, -12, 28, '#ffffff40', 7) + L('M32 -14L56 -10', K, 6) + D('crayon', L('M-46 34L-84 14', K, 15) + L('M-46 34L-84 14', '#ffc21a', 6), '') }))
      + banc(680, '#e8402a') + R(690, 680, 90, 28, 4, '#fff', 5) + L('M704 694H764', '#2f8fd4', 5)
      + perso(1010, 628, .74, { sansJambes: 1, haut: '#ffc21a', peau: '#6b3a20', cheveux: D('coiffure', 'chignons', 'nattes'), yeux: 'content', bouche: 'langue', b: ['M78 40Q130 90 70 120'], bAvant: ['M-78 40Q-150 0 -120 -110'] })
      + banc(1010, '#3f9b45') + G(1100, 694, .8, mangue())
      + G(848, 470, 1, D('avion', P('M-70 20L70 -34L14 40L-4 14Z', '#fff', 5) + L('M-4 14L70 -34L-14 40L-4 14', K, 5), P('M70 20L-70 -34L-14 40L4 14Z', '#fff', 5) + L('M4 14L-70 -34L14 40L4 14', K, 5))) + L('M700 512Q730 492 762 500', '#fff', 6, 'stroke-dasharray="4 16"')
      + G(530, 830, .95, sac(D('sac', '#c9508c', '#ff8a1f'))) + D('boule', P('M832 866L842 846L862 848L874 862L866 882L844 884Z', '#fff', 5) + L('M842 846L852 864L874 862M852 864L844 884', K, 3), '')
  },
  ordre: ['calcul', 'avion', 'sac', 'zzz', 'lunettes', 'balai', 'coiffure', 'cravate', 'craie', 'livre', 'horloge', 'crayon', 'eponge', 'globe', 'boule', 'fruits'],
},

match: {
  titre: 'Le match du quartier', fond: '#c2452d',
  fin: 'Match arrêté : la chèvre est partie avec la chaussure.',
  dessin() {
    return R(-10, -10, 1220, 500, 0, '#8fe0f0', 0) + G(150, 96, .9, soleil(false)) + G(520, 84, .9, nuage())
      + G(330, 460, 1, maison(210, 180, '#ffc94d', '#7d3a5c', fenetre(24, -150) + porte(120, 0, D('porte', '#e8402a', '#3f9b45')))) + G(600, 460, 1, maison(230, 150, '#ef7f6b', '#3b6fd4', fenetre(30, -120) + D('fenetre', fenetre(146, -120), '')))
      + G(850, 90, 1, D('cerf', P('M0 -56L42 0L0 60L-42 0Z', '#c9508c') + L('M0 -56V60M-42 0H42', K, 4), P('M0 -56L42 0L0 60L-42 0Z', '#3f9b45') + L('M0 -56V60M-42 0H42', K, 4)) + L('M0 60Q30 100 -6 130T10 200Q40 290 -30 380', K, 4))
      + R(-10, 456, 1220, 460, 0, '#d9743f', 0) + L('M-10 456H1210') + L('M120 900Q300 620 640 600T1210 560', '#fff3d6', 10) + L('M60 560H130M520 540H600M420 860H500M1060 820H1130', '#b85a2a', 8)
      // linge
      + L('M300 330Q470 380 640 336', K, 5) + P('M370 350L356 372L372 384V430H436V384L452 372L436 352Q404 366 370 350Z', '#fff', 5) + D('linge', P('M462 358H526L532 420H502L494 386L486 420H456Z', '#2f8fd4', 5), '')
      // manguier et mamie
      + G(1060, 330, .98, arbre([[-90, -60], [-20, -110], [60, -130], [100, -50]].map(([x, y], i) => i === 2 ? D('mangue', G(x, y, 1, mangue()), '') : G(x, y, 1, mangue())).join('')))
      + G(1010, 500, .82, chaise('#3b6fd4'))
      + perso(1010, 420, .66, { haut: 'url(#wax4)', manche: '#b3203c', bas: 'pagne', cbas: 'url(#wax4)', cheveux: 'foulard', cc: '#ffc21a', bouche: 'rire', yeux: D('mamie', 'content', 'grand'), lunettes: true, b: ['M-78 40Q-150 20 -140 -80', 'M78 40Q150 20 150 -70'] })
      + G(1110, 372, 1, L('M0 0V-90', K, 9)) + P('M1020 296Q1036 210 1110 210T1200 296Q1170 276 1140 296Q1110 276 1080 296Q1050 276 1020 296Z', D('parapluie', '#ffc21a', '#c9508c'))
      // but et gardien
      + F('M50 330H330V640H50Z', '#ffffff22') + L(Array.from({ length: 7 }, (_, i) => `M${70 + i * 40} 330V640`).join('') + Array.from({ length: 7 }, (_, i) => `M50 ${370 + i * 42}H330`).join(''), '#ffffffaa', 3)
      + membre('M50 330V660', '#b9783f', 14) + membre('M330 330V660', '#b9783f', 14) + membre('M34 330H346', '#b9783f', 14)
      + perso(190, 452, .68, { haut: D('gardien', '#7cc142', '#c9508c'), bas: 'short', cbas: '#38323f', yeux: 'grand', bouche: 'o', cheveux: 'court', r: [6, 4], b: ['M-78 40Q-150 20 -156 -70', 'M78 40Q150 20 156 -70'], sur: TX(0, 150, D('numero', '1', '4'), 90, '#fff') })
      + [-1, 1].map(k => G(190 + k * 108, 396, .95, P('M-26 24V-6Q-32 -34 -18 -34Q-10 -52 2 -40Q16 -50 20 -30Q36 -24 26 4V24Z', k > 0 ? D('gant', '#ff8a1f', '#2f8fd4') : '#ff8a1f') + R(-26, 18, 52, 16, 5, '#fff', 5))).join('')
      // buteur
      + perso(596, 508, .78, { haut: '#e8402a', bas: 'short', cbas: '#fff', yeux: 'ouvert', bouche: D('buteur', 'dents', 'langue'), sourcils: 'fache', peau: '#5e3319', r: [-7, 4], b: ['M-78 40Q-150 90 -190 30', 'M78 40Q150 90 180 160'], sur: TX(0, 150, '9', 92, '#fff'), chaussure: '#ffc21a' })
      + G(430, 770, 1.1, ballon()) + L('M486 748L516 734M490 776H526', '#fff', 8)
      // chien et sandales, glacière
      + D('chien', G(790, 580, .8, P('M66 -6Q110 -50 96 -4Z', '#94623a') + [-34, -12, 40, 62].map(x => membre(`M${x} 30V74`, '#94623a', 14)).join('') + P('M-50 0Q-40 -26 20 -24T80 10Q80 44 20 42T-50 0Z', '#94623a') + P('M-96 -26C-100 -76 -30 -80 -28 -34C-28 -6 -60 0 -76 -4Q-100 0 -96 -26Z', '#94623a') + P('M-46 -66Q-10 -70 -18 -26Q-40 -26 -46 -66Z', '#6b4426') + C(-68, -42, 5, K, 0) + C(-94, -28, 8, K, 0)), '')
      + G(706, 864, 1, E(-26, 0, 34, 15, '#2f8fd4', 5) + L('M-40 -4L-20 -14L-10 6', '#fff3d6', 6) + D('sandale', E(50, -6, 34, 15, '#2f8fd4', 5) + L('M36 -10L56 -20L66 0', '#fff3d6', 6), ''))
      + G(1120, 730, 1, R(-56, -40, 112, 80, 10, D('glaciere', '#2f8fd4', '#e8402a')) + R(-62, -56, 124, 26, 8, '#fff') + L('M-30 -60Q0 -96 30 -60'))
      // chèvre voleuse
      + G(900, 742, 1, chevre({ court: 1, tache: '#4a4658', extra: G(-74, 36, 1, P('M8 -14L-14 -30L-40 -6Q-74 -4 -72 18L6 20Z', D('chaussure', '#ffc21a', '#3f9b45'), 5) + L('M-70 16H4', '#fff', 6)) })) + L('M1040 700H1090M1036 740H1076M1040 780H1096', '#fff3d6', 7)
      + D('pierre', P('M200 868Q206 830 246 834Q282 840 280 868Z', '#a99c96'), '')
  },
  ordre: ['chien', 'cerf', 'chaussure', 'gardien', 'parapluie', 'glaciere', 'numero', 'linge', 'fenetre', 'buteur', 'porte', 'sandale', 'mangue', 'pierre', 'gant', 'mamie'],
},

minibus: {
  titre: 'Le minibus trop chargé', fond: '#e0a100',
  fin: '« Montez, montez ! Il reste encore une place. »',
  dessin() {
    const vitre = (x, o, l = 128) => R(x, 480, l, 118, 14, '#c9f1fa') + `<svg x="${x + 3}" y="380" width="${l - 6}" height="215" viewBox="${x + 3} 380 ${l - 6} 215">` + perso(x + l / 2, 594, .56, { ...o, sansJambes: 1 }) + '</svg>' + R(x, 480, l, 118, 14, 'none');
    return R(-10, -10, 1220, 640, 0, '#ffd98a', 0) + C(980, 150, 84, '#ff8a1f', 0) + G(200, 90, .9, nuage()) + D('nuage', G(860, 100, .8, nuage()), '')
      + F('M-10 560Q180 470 420 540T900 520T1210 556V640H-10Z', '#c9a24a')
      + G(118, 560, 1, P('M-30 0L-22 -90H22L30 0Z', '#b9783f') + L('M-10 -86L-40 -180M0 -88V-200M12 -86L46 -176M-26 -140L-70 -160M32 -134L74 -154', K, 22) + L('M-10 -86L-40 -180M0 -88V-200M12 -86L46 -176M-26 -140L-70 -160M32 -134L74 -154', '#b9783f', 11) + [[-46, -190], [0, -212], [52, -188], [-76, -162], [80, -156]].map(([x, y]) => E(x, y, 34, 20, '#4da33c')).join(''))
      + G(1090, 556, .72, P('M-60 0V-70H60V0Z', '#d99a4a') + P('M-84 -64L0 -160L84 -64Z', '#94623a') + D('case', R(-18, -50, 36, 50, 4, '#38323f'), ''))
      + R(-10, 620, 1220, 290, 0, '#c9603f', 0) + L('M-10 620H1210') + L('M-10 838H120M220 838H400M520 838H700M820 838H1000M1100 838H1210', '#fff3d6', 10)
      // bagages
      + G(400, 392, 1, R(-120, -70, 200, 46, 14, 'url(#wax2)') + R(-126, -26, 212, 44, 14, D('matelas', '#c9508c', '#3b6fd4')))
      + D('valise', G(350, 280, 1, L('M-18 -42V-60H18V-42') + R(-56, -42, 112, 84, 10, '#94623a') + L('M-30 -40V40M30 -40V40', '#ffd45c', 7)), '')
      + G(556, 360, .74, velo(D('velo', '#e8402a', '#3f9b45')))
      + G(690, 366, .8, bidon()) + G(766, 366, .8, bidon(D('bidon', '#ffd01f', '#2f8fd4')))
      + G(740, 276, .78, chaise(D('chaise', '#fff', '#e8402a')), 180)
      + G(868, 380, .9, panier()) + G(868, 334, .72, poule()) + G(868, 380, .9, P('M-72 -22H72L54 52H-54Z', '#d99a4a') + L('M-66 0H66M-60 26H60M-36 -20L-28 50M0 -20V50M36 -20L28 50', '#b27e3d', 5))
      + G(556, 214, .86, chevre({ extra: D('lunettes', R(-26, -30, 52, 32, 10, K, 0) + L('M20 -16L56 -10', K, 7) + L('M-16 -22L-4 -22', '#ffffff99', 5), ''), tache: '#c98a4e' }))
      + L('M260 424L300 340M900 424L940 340', '#fff3d6', 5)
      // carrosserie
      + R(236, 408, 740, 16, 6, '#8a8594') + P('M230 424H930Q990 424 1020 500L1050 590Q1110 604 1110 660V760H230Z', '#2fa88f') + P('M230 640H1108Q1110 650 1110 660V700H230Z', D('bande', '#ffd01f', '#e8402a'), 5)
      + vitre(262, { haut: '#e8402a', cheveux: 'afro', bouche: 'rire', yeux: 'content' }) + vitre(414, { haut: '#ffc21a', cheveux: 'foulard', cc: D('foulard', '#c9508c', '#2f8fd4'), yeux: D('dormeuse', 'ouvert', 'dort'), bouche: 'plat', peau: '#5e3319' }) + vitre(566, { haut: '#3b6fd4', cheveux: 'gris', lunettes: 1, bouche: D('papi', 'triste', 'rire'), sourcils: 'triste' }) + vitre(718, { haut: '#fff', cheveux: 'chignons', yeux: 'grand', bouche: 'langue', peau: '#8a5230' })
      + P('M872 480H920Q960 480 980 520L1006 598H872Z', '#c9f1fa') + `<svg x="875" y="440" width="128" height="155" viewBox="875 440 128 155">${perso(926, 594, .54, { haut: '#ff8a1f', cheveux: 'casquette', cc: D('casquette', '#e8402a', '#3f9b45'), bouche: 'dents', sansJambes: 1 })}</svg>` + P('M872 480H920Q960 480 980 520L1006 598H872Z', 'none') 
      + bras('M960 610Q1040 590 1050 500', '#7a4527', '#ff8a1f')
      + L('M860 424V760', K, 5) + R(876, 636, 36, 12, 5, '#fff3d6', 5) + D('phare', E(1096, 690, 15, 24, '#fff3a8'), E(1096, 690, 15, 24, '#e8402a')) + R(1060, 742, 66, 26, 8, '#8a8594') + D('etoile', P('M560 712L570 734L594 736L576 752L582 776L560 763L538 776L544 752L526 736L550 734Z', '#fff', 5), '')
      + G(390, 770, 1, roue(62)) + G(930, 770, 1, roue(62)) + L('M214 720Q176 700 160 730Q120 716 110 752', '#8a8594', 14)
      // garçon qui court
      + G(110, 660, .5, '') + perso(104, 640, .54, { haut: '#7cc142', bas: 'short', cbas: '#3b6fd4', yeux: 'grand', bouche: 'o', r: [6, 0], b: ['M-78 40Q-140 100 -90 170', 'M78 40Q160 40 170 -50'] }) + G(44, 746, .72, sac(D('sac', '#e8402a', '#c9508c')))
      + D('poule', G(720, 850, .62, poule({ c: '#94623a' })), '')
  },
  ordre: ['lunettes', 'valise', 'bande', 'poule', 'matelas', 'papi', 'chaise', 'bidon', 'casquette', 'etoile', 'phare', 'velo', 'case', 'sac', 'dormeuse', 'foulard', 'nuage'],
},

mariage: {
  titre: 'Le grand mariage', fond: '#a3243f',
  fin: 'Tonton n’était pas invité. La chèvre non plus.',
  dessin() {
    return R(-10, -10, 1220, 660, 0, '#4b2a5e', 0) + [[90, 60], [330, 40], [560, 90], [760, 40], [1020, 70], [1150, 210], [40, 230]].map(([x, y]) => C(x, y, 5, '#ffe9a8', 0)).join('') + D('lune', P('M1080 60A56 56 0 1 0 1120 150A46 46 0 0 1 1080 60Z', '#ffe9a8'), C(1080, 112, 52, '#ffe9a8'))
      + R(-10, 380, 1220, 270, 0, '#ef9a5a', 0) + R(-10, 380, 1220, 270, 0, 'url(#briques)', 0) + L('M-10 380H1210', K, 12) + R(-10, 640, 1220, 270, 0, '#d9743f', 0) + L('M-10 640H1210')
      // guirlande
      + L('M-10 150Q300 290 600 170T1210 190', K, 5) + [[80, 200, '#ffd91f'], [180, 226, '#e8402a'], [290, 240, '#7cc142'], [400, 232, '#ffd91f'], [510, 208, '#8fdcef'], [690, 182, '#e8402a'], [800, 192, '#ffd91f'], [1010, 220, '#7cc142'], [1120, 216, '#8fdcef']].map(([x, y, c], i) => bulbe(x, guirlande(x), i === 3 ? D('ampoule', c, '#c9508c') : c)).join('') + D('ampoule2', bulbe(900, guirlande(900), '#8fdcef'), '')
      + G(70, 330, 1, ballonFete('#e8402a')) + G(130, 296, 1, ballonFete(D('ballon', '#2f8fd4', '#7cc142'))) + G(1150, 330, 1, ballonFete('#ffc21a')) + D('ballon2', G(1086, 306, 1, ballonFete('#c9508c')), '')
      // mariés
      + perso(500, 420, .92, { haut: 'url(#wax3)', manche: '#ffc21a', cbas: '#fff3d6', bouche: 'rire', yeux: 'content', chaussure: '#38323f', b: ['M-78 40Q-140 110 -100 196', 'M78 40Q116 110 110 180'], chapeau: P('M-62 -76Q-58 -132 0 -134T62 -76Q0 -96 -62 -76Z', D('chapeau', '#b3203c', '#0f7f8c')), sur: L('M0 26V214', '#b3203c', 6) + D('noeud', '', P('M0 22L-34 4V44ZM0 22L34 4V44Z', '#e8402a', 5)) })
      + perso(706, 432, .9, { haut: 'url(#wax3)', manche: '#ffc21a', bas: 'pagne', cbas: 'url(#wax3)', cheveux: 'chignons', bouche: 'sourire', boucle: '#ffd01f', peau: '#8a5230', b: ['M-78 40Q-110 100 -104 170', 'M78 40Q130 90 60 130'], chapeau: P('M-50 -92L-58 -132L-26 -112L0 -146L26 -112L58 -132L50 -92Q0 -104 -50 -92Z', '#ffd01f') + C(0, -114, 8, '#e8402a', 4), bAvant: [] }) + G(760, 560, 1, P('M-10 10L0 76L14 10Z', '#4da33c', 5) + BOUQUET(D('fleurs', '#fff', '#c9508c')))
      // tonton
      + perso(272, 444, .84, { haut: '#3f9b45', cbas: '#38323f', peau: '#5e3319', bouche: 'dents', yeux: 'mefiant', r: [6, 2, '#5e3319'], barbe: '', cheveux: 'court', b: ['M-78 40Q-170 40 -150 -40', 'M78 40Q150 100 100 140'], sur: C(0, 110, 7, '#ffd45c', 4) + C(0, 150, 7, '#ffd45c', 4) + C(0, 190, 7, '#ffd45c', 4) }) + G(142, 396, 1, E(0, 10, 62, 14, '#fff') + G(-20, -8, .8, poulet()) + D('pouletplus', G(26, -8, .8, poulet()), ''))
      // gâteau et table
      + membre('M880 700V880', '#94623a', 16) + membre('M1140 700V880', '#94623a', 16) + P('M840 640H1180V744Q1138 776 1095 744Q1052 776 1010 744Q968 776 925 744Q882 776 840 744Z', D('nappe', '#fff', '#8fdcef'))
      + R(910, 556, 200, 84, 10, '#ffb3c7') + R(940, 480, 140, 78, 10, '#fff3d6') + R(970, 414, 80, 68, 10, D('etage', '#ffb3c7', '#7cc142')) + P('M910 574Q935 604 960 574Q985 604 1010 574Q1035 604 1060 574Q1085 604 1110 574V566Q1110 556 1100 556H920Q910 556 910 566Z', '#fff', 5) + [960, 1010, 1060].map(x => C(x, 522, 10, '#e8402a', 4)).join('') + D('coeur', P('M1010 410C960 370 990 334 1010 360C1030 334 1060 370 1010 410Z', '#e8402a'), '')
      + G(872, 604, .84, bouteille(D('jus', '#c9508c', '#7cc142')))
      // enfant sous la table
      + perso(1010, 846, .5, { sansJambes: 1, haut: '#8fdcef', cheveux: 'court', yeux: 'grand', bouche: 'coin', r: [-6, -2], peau: '#7a4527', b: [], bAvant: ['M-78 40Q-150 20 -110 -30'] }) + P('M914 822L960 800L966 838L920 850Z', '#ffb3c7', 5)
      // cadeaux, djembé, chèvre
      + R(590, 800, 110, 80, 6, D('cadeau', '#2f8fd4', '#ff8a1f')) + R(632, 800, 24, 80, 0, '#ffd01f', 5) + P('M644 798Q600 760 612 794ZM644 798Q690 760 676 794Z', '#ffd01f', 5) + D('cadeau2', R(716, 830, 76, 52, 6, '#7cc142') + R(746, 830, 16, 52, 0, '#fff', 4), '')
      + G(420, 806, 1, P('M-56 -56H56Q50 -4 18 14L32 72H-32L-18 14Q-50 -4 -56 -56Z', '#b9783f') + E(0, -56, 56, 15, '#fff3d6') + L('M-50 -40L-30 0L-14 -38L0 6L14 -38L30 0L50 -40', D('djembe', '#ffd45c', '#e8402a'), 5))
      + G(190, 756, .98, chevre({ tache: '#4a4658', extra: D('papillon', P('M20 62L-16 44V84ZM20 62L56 44V84Z', '#e8402a', 5) + C(20, 63, 8, '#e8402a', 5), '') }))
  },
  ordre: ['papillon', 'nappe', 'cadeau', 'ballon2', 'chapeau', 'coeur', 'fleurs', 'lune', 'pouletplus', 'etage', 'noeud', 'cadeau2', 'ballon', 'jus', 'ampoule2', 'djembe', 'ampoule'],
},
};

// Hauteur d'une ampoule accrochée au fil du mariage.
function guirlande(x) {
  const [a, b, c, d, e] = x < 600 ? [-10, 610, 150, 290, 170] : [600, 610, 170, 50, 190], t = (x - a) / b;
  return (1 - t) ** 2 * c + 2 * t * (1 - t) * d + t * t * e + 24;
}
function bouteille(c) { return R(-10, -78, 20, 34, 4, '#e9f7fb', 5) + R(-13, -88, 26, 16, 4, '#38323f', 4) + P('M-10 -46Q-28 -34 -28 -14V40H28V-14Q28 -34 10 -46Z', c) + R(-28, -4, 56, 26, 0, '#fff', 4); }
function BOUQUET(c) { return [[-26, 0], [26, 0], [-14, -26], [16, -26], [0, -4]].map(([x, y]) => C(x, y, 17, c, 5) + C(x, y, 5, '#ffc21a', 0)).join(''); }

// Rend une scène en SVG. « actives » = liste des différences à appliquer.
function rendre(nom, actives = [], l = 1200, h = 900) {
  ACTIFS = new Set(actives); VUS = [];
  const s = SCENES[nom].dessin();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="${l}" height="${h}">${DEFS}${s}</svg>`;
}
