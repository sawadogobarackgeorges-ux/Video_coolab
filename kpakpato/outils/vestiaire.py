# Accessoires, habits de couleur et loge vide du vestiaire. Usage : python3 outils/vestiaire.py dossier_ecrans
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageChops
src = sys.argv[1]
def coupe(fichier, b, nom, seuil, sombre=False, fin=None): # détoure un objet posé sur un fond uni (ou cerné de noir)
    c = cv2.resize(cv2.imread(fichier)[b[1]:b[3], b[0]:b[2]], None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    m = ((c.max(2) < seuil) if sombre else (np.abs(c.astype(int) - c[2, 2]).max(2) > seuil)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5)))
    f = cv2.copyMakeBorder(m, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0); cv2.floodFill(f, np.zeros((f.shape[0] + 2, f.shape[1] + 2), np.uint8), (0, 0), 2); a = (f[1:-1, 1:-1] != 2).astype(np.uint8)
    if fin: a[fin:] = 0
    n, l, s, _ = cv2.connectedComponentsWithStats(a); a = (l == 1 + s[1:, 4].argmax()).astype(np.uint8) * 255
    i = Image.fromarray(np.dstack([cv2.cvtColor(c, cv2.COLOR_BGR2RGB), cv2.GaussianBlur(a, (3, 3), 0)])); i = i.crop(i.getbbox()); i.thumbnail((240, 240)); i.save(f'img/acc_{nom}.webp', quality=90)
V = f'{src}/c_vestiaire.jpg'
coupe(V, (70, 410, 188, 496), 'casquette', 34); coupe(V, (70, 672, 188, 740), 'soleil', 26); coupe(V, (596, 652, 684, 752), 'telephone', 48, True); coupe(f'{src}/a_accueil.jpg', (480, 136, 656, 278), 'megaphone', 60, True, 348)
c = Image.open('img/cone.webp').convert('RGBA'); p = Image.new('L', c.size, 0); ImageDraw.Draw(p).polygon([(44, 100), (140, 0), (254, 0), (254, 188), (236, 194), (44, 139)], fill=255); c.putalpha(ImageChops.darker(c.getchannel('A'), p)); c = c.crop(c.getbbox()); c.save('img/acc_cone.webp', quality=90)
t = Image.open('img/theiere.webp').convert('RGBA'); t = t.crop((130, 0, 275, 86)); t.save('img/acc_theiere.webp', quality=90)
b = Image.open('img/banane.webp').convert('RGBA'); b = b.crop((0, 370, 150, 476)); b.save('img/acc_banane.webp', quality=90)
# habits : teinte, bornes HSV (H 0-180) et hauteur (en part de l'image)
H = {'garcon': ((8, 18), 200, 190, .38, .72), 'moussa': ((45, 85), 60, 70, .4, .86), 'fillette': ((15, 34), 140, 140, .4, .9), 'awa': ((7, 18), 180, 190, .4, .93), 'tantie': ((75, 100), 80, 60, .4, .93), 'karim': ((0, 8), 150, 130, .4, .72), 'papi': ((12, 32), 10, 150, .37, .92), 'prof': ((0, 180), 0, 175, .43, .72), 'rosalie': ((12, 32), 20, 150, .5, .9)}
for p, ((h0, h1), s0, v0, y0, y1) in H.items():
    im = np.array(Image.open(f'img/{p}.webp').convert('RGBA')); hsv = cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2HSV); h, s, v = cv2.split(hsv); Y = np.arange(im.shape[0])[:, None] / im.shape[0]
    m = ((h >= h0) & (h <= h1) & (s >= s0) & (v >= v0) & (im[..., 3] > 128) & (Y > y0) & (Y < y1)).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(m); m = np.isin(l, [i for i in range(1, n) if st[i, 4] > 60]).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3))); k = cv2.GaussianBlur(m.astype(np.float32), (3, 3), 0)[..., None]
    for i, (th, ts) in enumerate([(140, 165), (108, 190), (170, 170)]):
        q = hsv.copy(); q[..., 0] = th; q[..., 1] = np.where(s < 90, 120, np.minimum(s, ts)); q[..., 2] = v; r = im.copy(); r[..., :3] = (im[..., :3] * (1 - k) + cv2.cvtColor(q, cv2.COLOR_HSV2RGB) * k).astype(np.uint8); Image.fromarray(r).save(f'img/habit_{p}_{i + 1}.webp', quality=88)
# la loge sans son personnage : on prolonge le portant et le bois
e = Image.open('img/ecran_c_vestiaire.webp').convert('RGB'); g = e.crop((213, 372, 288, 742)); d = e.crop((478, 372, 558, 742))
x = 283
for q in (d.transpose(Image.FLIP_LEFT_RIGHT), g, d): e.paste(q, (x, 372)); x += q.width - 6
bas = e.crop((222, 742, 298, 806))
for x in range(290, 500, 70): e.paste(bas, (x, 742))
pod = cv2.cvtColor(np.array(e), cv2.COLOR_RGB2BGR); m = np.zeros(pod.shape[:2], np.uint8); m[796:836, 300:486] = 255; pod = cv2.inpaint(pod, m, 5, cv2.INPAINT_TELEA); cv2.ellipse(pod, (386, 826), (164, 32), 0, 0, 360, (86, 137, 190), -1); cv2.ellipse(pod, (386, 826), (164, 32), 0, 0, 360, (30, 45, 80), 3)
Image.fromarray(cv2.cvtColor(pod, cv2.COLOR_BGR2RGB)).save('img/ecran_c_vestiaire.webp', quality=88)
