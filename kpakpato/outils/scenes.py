"""Prépare les grandes images de Barack : décors vides (4 panneaux), scène du village, et le garçon qui marche.
Le village reste tel quel ; seul le garçon, sa bulle, ses gouttes et les pointillés sont retirés pour qu'il puisse marcher.
Usage : python3 outils/scenes.py dossier_images (demande opencv-python-headless)"""
import os, sys
import cv2, numpy as np
from PIL import Image
src, img = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
d = Image.open(src + '/decors_vides.jpg').convert('RGB')
for n, (a, b) in {'fond_rue': (0, 677), 'fond_parc': (693, 1369), 'fond_marche': (1383, 2059), 'fond_immeuble': (2075, 2751)}.items():
    d.crop((a, 0, b, 1536)).save(f'{img}/{n}.webp', quality=88)
v = cv2.imread(src + '/scene_village.jpg')
# --- le garçon ---
x0, y0, x1, y1 = 624, 344, 764, 648
g = cv2.resize(v[y0:y1, x0:x1], None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC); lab = cv2.cvtColor(g, cv2.COLOR_BGR2LAB).astype(np.float32)
pal = [cv2.cvtColor(np.uint8([[c]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32) for c in [(120, 187, 229), (86, 144, 192), (132, 196, 236), (103, 166, 211)]]
sol = (np.min([np.linalg.norm(lab - p, axis=2) for p in pal], axis=0) < 21).astype(np.uint8)
n, l, st, _ = cv2.connectedComponentsWithStats(1 - sol, connectivity=4); corps = (l == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
n, l, st, _ = cv2.connectedComponentsWithStats(1 - corps, connectivity=4)
for k in range(1, n):
    if st[k, 4] < 500: corps[l == k] = 1
corps = cv2.erode(cv2.morphologyEx(corps, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), np.ones((3, 3), np.uint8))
al = cv2.GaussianBlur(corps.astype(np.float32), (0, 0), 1.6); ys, xs = np.where(corps); z = np.s_[ys.min() - 4:ys.max() + 5, xs.min() - 4:xs.max() + 5]
h = np.dstack([cv2.cvtColor(g, cv2.COLOR_BGR2RGB), (al * 255).astype(np.uint8)])[z]
Image.fromarray(h, 'RGBA').resize((h.shape[1] // 2, h.shape[0] // 2), Image.LANCZOS).save(img + '/garcon.webp', quality=92)
# --- le village sans lui ---
m = np.zeros(v.shape[:2], np.uint8)
def rec(a, b, c, e): m[b:e, a:c] = 255
rec(624, 346, 768, 652); rec(615, 408, 638, 430); rec(752, 388, 778, 426); cv2.ellipse(m, (762, 328), (34, 28), 0, 0, 360, 255, -1); rec(736, 334, 760, 364)
cv2.ellipse(m, (696, 632), (76, 24), 0, 0, 360, 255, -1)
clair = ((v.min(2) > 188) & (v.max(2).astype(int) - v.min(2) < 62)).astype(np.uint8)   # les pointillés blancs
zones = np.zeros_like(m)
for pts in [[(380, 240), (430, 236), (462, 250), (474, 285), (455, 330), (470, 375), (510, 398), (560, 398), (600, 388), (625, 402)], [(905, 158), (860, 172), (822, 215), (815, 270), (822, 320), (805, 365), (775, 390)], [(372, 540), (420, 530), (470, 545), (500, 556), (540, 545)], [(604, 466), (620, 460), (640, 457)], [(755, 458), (790, 460), (830, 490), (880, 492), (915, 510), (935, 548), (975, 562), (1020, 545), (1052, 516)]]:
    cv2.polylines(zones, [np.int32(pts)], False, 1, 24)
n, l, st, _ = cv2.connectedComponentsWithStats(clair * zones)
for k in range(1, n):
    if 12 < st[k, 4] < 260: m[l == k] = 255
gros = np.zeros_like(m); gros[300:660, 600:800] = m[300:660, 600:800]; fin = cv2.dilate(m & ~gros, np.ones((7, 7), np.uint8))
v2 = cv2.inpaint(v, fin, 4, cv2.INPAINT_TELEA)
# sol : dégradé lissé entre les bords du trou, plus le léger grain de l'image
G = cv2.dilate(gros, np.ones((9, 9), np.uint8)); bas = v2.astype(np.float32); w = (G == 0).astype(np.float32)
sable = (np.linalg.norm(bas - np.float32([120, 187, 229]), axis=2) < 40).astype(np.float32) * w
num, den = np.zeros_like(bas), np.zeros(w.shape, np.float32)
for s in (12, 30, 70):
    q = cv2.GaussianBlur(sable, (0, 0), s); num += cv2.GaussianBlur(bas * sable[..., None], (0, 0), s) / s; den += q / s
rempli = num / np.maximum(den, 1e-6)[..., None]; rempli += np.random.default_rng(1).normal(0, 1.2, rempli.shape)
f = cv2.GaussianBlur((G > 0).astype(np.float32), (0, 0), 2)[..., None]
cv2.imwrite('/tmp/village.png', np.clip(bas * (1 - f) + rempli * f, 0, 255).astype(np.uint8))
Image.open('/tmp/village.png').save(img + '/fond_village.webp', quality=90)
# --- les grands décors en haute qualité ---
import glob
for f in glob.glob(src + '/decors_hd/*.jpg'):
    Image.open(f).convert('RGB').resize((1920, 1072), Image.LANCZOS).save(f'{img}/fond_{os.path.basename(f)[:-4]}.webp', quality=80)
for n in 'bureau salon clinique rue_large port barbier boulangerie manguiers'.split():   # parc_large est le même dessin que colline
    Image.open(f'{src}/decors/{n}.jpg').convert('RGB').save(f'{img}/fond_{n}.webp', quality=84)
d = Image.open(src + '/decors_vides_2.jpg').convert('RGB')
for n, (a, b) in {'arret': (0, 659), 'terrasse': (682, 1330), 'serre': (1357, 2006), 'place': (2034, 2686)}.items():
    d.crop((a, 0, b, 1512)).save(f'{img}/fond_{n}.webp', quality=86)
Image.open(src + '/scene_quatre.jpg').convert('RGB').resize((1000, 562), Image.LANCZOS).save(img + '/scene_quatre.webp', quality=80)   # montrée dans l'aide
for n in 'classe poste cuisine bain chambre'.split():   # scènes avec leurs personnages déjà dessinés
    Image.open(f'{src}/scenes/{n}.jpg').convert('RGB').resize((1920, 1080), Image.LANCZOS).save(f'{img}/fond_{n}.webp', quality=82)
for n in 'quai mangue fauteuil tshirt valise crac patron miettes minuit autographe baleine frigo sac examen panier starbus sandwich match colis soleil ciseaux gateau_choc antenne mallette addition biscuits cravate pansement paquet bigoudi chaussette pot recre tongs carton poisson voisin tache marmite penalty livre pharmacie caserne plateau mariage ballon camping metro lavage toilettage arcade musee aeroport glace bowling fleur chocolat yoga cinema muscu coupure neige diner brouillard tempete fete_toit usine basket helico cabanes oasis feu_camp bac aquarium antiquaire phare labo skate ski poterie etoiles ticket raisins jazz radio carnaval disques coulisses tropiques brochettes tri chateau laisse fleurs patinoire sushi potager orage cine_toit brocante wagon jeux marina graffiti danse pizza ferme bricolage the foraine bd montagne trompette'.split():   # celui qui transpire surveille, les autres se passent le mot
    Image.open(f'{src}/scenes/{n}.jpg').convert('RGB').save(f'{img}/fond_{n}.webp', quality=84)
