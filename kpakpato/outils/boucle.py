"""Coupe une musique en boucle propre : cherche le départ et le nombre de mesures où la fin s'enchaîne le mieux avec le début.
Usage : python outils/boucle.py musique.wav battements_par_minute sortie.wav"""
import sys

import librosa
import numpy as np
import soundfile as sf

y, sr = sf.read(sys.argv[1])
mesure = 240 / float(sys.argv[2])
m = y.mean(1)
H = 512
S = librosa.power_to_db(librosa.feature.melspectrogram(y=m, sr=sr, n_mels=64, hop_length=H), ref=np.max, top_db=60)
f = lambda t: int(round(t * sr / H))
force = librosa.feature.rms(y=m, hop_length=H)[0]
mieux = None
for k in (24, 20, 16, 12):
    L = k * mesure
    for d in np.arange(.3, len(m) / sr - L - mesure, .02):
        a, b = f(d), f(d + L)
        w = f(mesure)
        if force[b - w:b + w // 2].mean() < .5 * force.mean() or force[a:a + w].mean() < .4 * force.mean():
            continue
        e = np.abs(S[:, a:a + w] - S[:, b:b + w]).mean() - k * .06  # à qualité égale, la boucle la plus longue
        if mieux is None or e < mieux[0]:
            mieux = (e, d, L, k)
e, d, L, k = mieux
# calage fin à l'échantillon près
a, b, w = int(d * sr), int((d + L) * sr), int(.2 * sr)
p = int(.02 * sr)
c = np.correlate(m[b - p:b + w + p], m[a:a + w], 'valid')
b += int(c.argmax()) - p
n = int(.05 * sr)
x = y[a:b].copy()
r = np.linspace(0, 1, n)[:, None]
x[:n] = y[a:a + n] * np.sqrt(r) + y[b:b + n] * np.sqrt(1 - r)  # le début de la boucle continue la fin
print(sys.argv[1], 'écart', round(e + k * .06, 2), 'départ', round(d, 2), 'mesures', k, 'durée', round(len(x) / sr, 3))
sf.write(sys.argv[3], x, sr)
