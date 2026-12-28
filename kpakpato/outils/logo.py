# Un seul logo sur tous les écrans : découpe celui de l'accueil aux balcons, efface les autres noms et le pose à la place. Efface aussi les nombres qui doivent changer. Usage : python3 outils/logo.py dossier_ecrans
import sys, cv2, numpy as np
from PIL import Image
src = sys.argv[1]
im = cv2.imread(f'{src}/c_accueil.jpg'); c = cv2.resize(im[225:425, 75:705], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
mur = cv2.morphologyEx((c.max(2) < 75).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))); b = cv2.copyMakeBorder(mur, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0)
cv2.floodFill(b, np.zeros((b.shape[0] + 2, b.shape[1] + 2), np.uint8), (0, 0), 2); a = (b[1:-1, 1:-1] != 2).astype(np.uint8)
a = cv2.erode(cv2.morphologyEx(a, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))), np.ones((3, 3))); a = cv2.GaussianBlur(a * 255, (3, 3), 0)
logo = Image.fromarray(np.dstack([cv2.cvtColor(c, cv2.COLOR_BGR2RGB), a])); logo = logo.crop(logo.getbbox()); logo.save('img/logo.webp', quality=92)
# écran : zones à effacer [x0, y0, x1, y1], puis logo (centre x, haut y, largeur, lumière)
E = {
  'a_accueil': ([[55, 250, 718, 428]], (386, 238, 690, 1)), 'b_accueil': ([[82, 98, 700, 262], [82, 262, 252, 290]], (386, 88, 590, 1)),
  'a_parametres': ([[140, 78, 618, 200]], (382, 62, 490, 1)), 'b_parametres': ([[280, 18, 502, 82]], (384, 12, 210, .6)),
  'a_pause': ([[196, 62, 576, 164]], (386, 58, 380, 1)), 'b_pause': ([[248, 52, 524, 132]], (386, 46, 280, .5)),
  'a_victoire': ([[248, 40, 524, 108]], (386, 26, 280, 1)), 'b_victoire': ([[252, 28, 522, 98]], (386, 16, 290, 1)), 'a_attrape': ([[232, 52, 534, 130]], (384, 42, 310, 1)),
  'c_victoire': ([[298, 64, 472, 106]], (384, 50, 196, 1)), 'c_attrape': ([[102, 62, 676, 194], [226, 1000, 508, 1042], [378, 1053, 560, 1094], [380, 1103, 488, 1142]], (388, 40, 600, 1)),
  'c_pause': ([[396, 62, 686, 164], [412, 500, 704, 542], [412, 560, 660, 598]], (536, 60, 290, 1)),
  'c_tableau': ([[66, 206, 212, 264], [64, 1048, 192, 1098], [94, 556, 290, 628], [528, 592, 690, 664], [612, 36, 706, 74]], (138, 212, 146, 1)),
  'c_accueil': ([[552, 20, 614, 50], [686, 20, 714, 50], [108, 20, 170, 50], [440, 1333, 514, 1368]], None), 'c_vestiaire': ([[215, 32, 562, 132], [652, 28, 740, 64], [666, 96, 724, 130]], (388, 38, 350, 1)),
  'c_maquis': ([[150, 10, 592, 146], [362, 278, 448, 312]], (372, 26, 430, 1)), 'c_parc': ([[232, 12, 534, 106], [114, 119, 192, 153], [595, 36, 676, 74], [382, 1316, 492, 1358]], (384, 16, 284, 1)), 'b_jeu': ([[566, 72, 748, 128], [672, 1210, 726, 1238]], None),
}
for n, (zones, pose) in E.items():
    t = cv2.imread(f'{src}/{n}.jpg'); m = np.zeros(t.shape[:2], np.uint8)
    for x0, y0, x1, y1 in zones: m[y0:y1, x0:x1] = 255
    if n == 'c_tableau': # la photo de Tonton brillait en vert, comme si elle était toujours choisie
        h = cv2.cvtColor(t, cv2.COLOR_BGR2HSV); v = ((h[..., 0] > 17) & (h[..., 0] < 80) & (h[..., 1] > 70)).astype(np.uint8); v[:290] = 0; v[640:] = 0; v[:, 312:] = 0; v[:, :46] = 0; v[290:316, 150:196] = 0; m |= cv2.dilate(v, np.ones((7, 7))) * 255
    t = Image.fromarray(cv2.cvtColor(cv2.inpaint(t, m, 5, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB))
    if pose:
        cx, y, l, lum = pose; g = logo.resize((l, round(l * logo.height / logo.width)), Image.LANCZOS)
        if lum < 1: r, v, bl, al = g.split(); g = Image.merge('RGBA', [k.point(lambda p: int(p * lum)) for k in (r, v, bl)] + [al])
        t.paste(g, (cx - l // 2, y), g)
    t.save(f'img/ecran_{n}.webp', quality=88)
