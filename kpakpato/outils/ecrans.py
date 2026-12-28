# Prépare les écrans dessinés de Barack (deux styles : a et b) : images entières, boutons de jeu et deux morceaux de carte sans leurs numéros. Usage : python3 outils/ecrans.py dossier_ecrans
import sys, cv2, numpy as np
from PIL import Image
src, img = sys.argv[1], 'img'
for n in ['accueil', 'parametres', 'pause', 'victoire', 'attrape']:
    for s in 'ab': Image.open(f'{src}/{s}_{n}.jpg').convert('RGB').save(f'{img}/ecran_{s}_{n}.webp', quality=88)
j = Image.open(f'{src}/a_jeu.jpg').convert('RGB')
for n, x in [('megaphone', 41), ('observer', 278), ('cacher', 515)]: j.crop((x + 3, 1139, x + 212, 1350)).save(f'{img}/pouvoir_{n}.webp', quality=88)
def carte(nom, sortie, y0, y1, ronds, boites):
    im = cv2.imread(f'{src}/{nom}.jpg'); m = np.zeros(im.shape[:2], np.uint8)
    for x, y, r in ronds: cv2.circle(m, (x, y), r, 255, -1)
    for x, y, l, h in boites: cv2.rectangle(m, (x, y), (x + l, y + h), 255, -1)
    im = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)[y0:y1]
    Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)).save(f'{img}/{sortie}.webp', quality=86)
B = [(160, 1015), (384, 1082), (608, 1015), (599, 824), (388, 740), (232, 625), (265, 472), (444, 452), (600, 395), (519, 257), (403, 232)]
carte('b_niveaux', 'fond_carte1', 200, 1165, [(x, y, 52) for x, y in B[:4] + B[5:]] + [(388, 740, 86)] + [(x + 33, y - 34, 30) for x, y in B[5:]], [(425, 668, 42, 42)] + [(x - 54, y + 44, 108, 46) for x, y in [B[0], B[1], B[2]]] + [(548, 868, 106, 38)])
A = [(504, 1230), (615, 1060), (484, 922), (289, 805), (403, 695), (563, 597), (455, 524), (537, 464), (371, 425), (221, 355)]
carte('a_niveaux', 'fond_carte2', 330, 1235, [(x, y, 48) for x, y in A] + [(x + 28, y + 36, 25) for x, y in A[4:]], [(x - 22, y + 30, 44, 36) for x, y in A] + [(240, 740, 120, 155), (434, 970, 100, 48), (566, 1110, 100, 50)])
