"""Fabrique sons.js : les bruitages enregistrés (outils/sons, tous CC0).
Usage : python3 outils/sons.py [dossier où écrire aussi les fichiers à écouter]"""
import base64, json, pathlib, subprocess, sys, tempfile
import numpy as np
from scipy.signal import butter, sosfilt

ICI = pathlib.Path(__file__).parent
SR = 44100
hasard = np.random.default_rng(7)


def filtre(x, genre, f):
    return sosfilt(butter(2, f, genre, fs=SR, output='sos'), x)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def lame(m, duree=1.1):
    """Marimba : une lame de bois, sa note et deux harmoniques qui s'éteignent vite."""
    t, f = np.arange(int(duree * SR)) / SR, hz(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * (3.2 + f / 160))
    x += .22 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * (16 + f / 60))
    x += .05 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 60)
    coup = filtre(hasard.normal(size=len(t)), 'low', 1800) * np.exp(-t * 170) * .12
    return (x + coup) * np.minimum(1, t / .002)


def lire(nom):
    f = next((ICI / 'sons').glob(nom + '.*'))
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(float)


def adoucir(x, cible, aigu=6500, fin=None):
    """Même force pour tous, aigus arrondis, fin sans claquement."""
    x = filtre(x, 'low', aigu)
    fort = np.flatnonzero(abs(x) > .02 * abs(x).max())
    x = x[max(0, fort[0] - 200):fort[-1] + 200]
    if fin:
        x = x[:int(fin * SR)]
    n = min(len(x) // 3, int(.12 * SR))
    x[-n:] *= np.linspace(1, 0, n) ** 2
    m = int(.05 * SR)
    force = max(np.sqrt((x[i:i + m] ** 2).mean()) for i in range(0, max(1, len(x) - m), m // 2 + 1))
    return x * min(cible / force, .89 / abs(x).max())


def mp3(x, debit, garde=None):
    with tempfile.TemporaryDirectory() as d:
        f = pathlib.Path(garde or pathlib.Path(d) / 's.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', debit, f], input=x.astype(np.float32).tobytes(), check=True)
        return base64.b64encode(f.read_bytes()).decode()


BRUITS = {  # nom : (force, aigus gardés jusqu'à, durée)
    'clic': (.10, 3500, None), 'rire': (.10, 5000, None), 'rires': (.13, 6000, None), 
    'non': (.14, 6000, None),
    'ciseaux': (.13, 6500, None), 'anneau': (.12, 6000, None), 'piece': (.07, 6000, None), 'feu': (.10, 3500, 1.6),
    'bravo': (.16, 6500, None), 'bravos': (.09, 5000, None),
}
sortie = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
sons = {}
for nom, (force, aigu, fin) in BRUITS.items():
    sons[nom] = mp3(adoucir(lire(nom), force, aigu, fin), '64k', sortie and sortie / f'{nom}.mp3')
x = lame(72)
sons['lame'] = mp3(x / abs(x).max() * .5, '64k', sortie and sortie / 'lame.mp3')
(ICI.parent / 'sons.js').write_text(f'/* Fabriqué par outils/sons.py : ne pas modifier à la main. */\nconst SONS = {json.dumps(sons)};\n')
print({k: len(v) // 1366 for k, v in sons.items()}, 'Ko')
