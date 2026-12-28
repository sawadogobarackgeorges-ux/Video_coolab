"""Fabrique sons.js : la musique (jouée ici note par note) et les bruitages enregistrés (outils/sons, tous CC0).
Usage : python3 outils/sons.py [dossier où écrire aussi les fichiers à écouter]"""
import base64, json, pathlib, subprocess, sys, tempfile
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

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


def corde(m, duree=.9):
    """Corde pincée (Karplus-Strong) pour la basse à pas de loup."""
    n, p = int(duree * SR), int(SR / hz(m))
    tour = filtre(hasard.uniform(-1, 1, p * 3), 'low', 1400)[-p:]
    x = np.empty(n)
    for i in range(0, n, p):
        x[i:i + p] = tour[:min(p, n - i)]
        tour = .985 * (.5 * tour + .5 * np.roll(tour, 1))
    x -= x.mean()
    return x / abs(x).max() * np.exp(-np.arange(n) / SR * 3.5)


def grelot(force):
    n = int(.09 * SR)
    t = np.arange(n) / SR
    return filtre(hasard.normal(size=n), 'high', 5000) * np.minimum(1, t / .015) * np.exp(-t * 55) * force


TEMPS = 60 / 104
ACCORDS = [(48, 'M'), (45, 'm'), (53, 'M'), (55, 'M'), (48, 'M'), (45, 'm'), (50, 'm'), (55, 'M')] * 2
# Mélodie en croches : un point est un silence. Seize mesures, question puis réponse.
AIR = """
67 . 72 . 76 74 72 .   69 . 72 . 76 . 72 .   69 . 72 . 77 76 74 72   71 . 74 . 67 . . .
67 . 72 . 76 74 72 .   76 . 81 . 79 76 72 .  74 . 77 . 76 74 . 69   71 . 74 71 67 . . .
79 . 76 . 72 . 76 .    . 76 79 . 81 . 76 .   77 . 74 . 72 . 69 .    . 71 74 . 79 . . .
79 . 76 . 72 74 76 .   81 79 76 . 72 . 69 .  74 . 72 . 69 . 71 .    72 . . 67 72 . . .
""".split()


def musique():
    long = int(len(ACCORDS) * 4 * TEMPS * SR)
    x = np.zeros(long + 3 * SR)

    def pose(son, temps, v):
        d = int((temps * TEMPS + hasard.uniform(0, .008)) * SR)
        x[d:d + len(son)] += son * v * hasard.uniform(.88, 1.05)
    for i, n in enumerate(AIR):
        if n != '.':
            pose(lame(int(n)), i / 2 + (.06 if i % 2 else 0), .5)
    for b, (r, genre) in enumerate(ACCORDS):
        a = b * 4
        tierce = r + (4 if genre == 'M' else 3)
        for q, n, v in ((0, r - 12, .5), (1.5, r - 5, .3), (2, r - 5, .4), (3, r - 12, .38)):
            pose(corde(n), a + q, v)
        for q in (.5, 1.5, 2.5, 3.5):
            for n in (tierce, r + 7):
                pose(lame(n + 12, .5), a + q + .06, .13)
        for q in range(8):
            pose(grelot(1), a + q / 2 + (.06 if q % 2 else 0), .035 if q % 2 else .018)
    n = int(.5 * SR)
    piece = filtre(hasard.normal(size=n), 'low', 3000) * np.exp(-np.arange(n) / SR * 11)
    x = x + .16 * fftconvolve(x, piece / np.sqrt((piece ** 2).sum()))[:len(x)]
    boucle = x[:long].copy()
    boucle[:len(x) - long] += x[long:]  # la fin résonne sur le début : la boucle ne s'entend pas
    boucle = filtre(filtre(boucle, 'low', 7500), 'high', 55)
    return np.concatenate([boucle[-SR // 10:], boucle, boucle[:SR // 5]]), long / SR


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
    'clic': (.10, 3500, None), 'rire': (.10, 5000, None), 'rires': (.13, 6000, None), 'oh': (.12, 5000, None),
    'pris': (.16, 6000, None), 'non': (.14, 6000, None), 'roulement': (.13, 4000, None),
    'ciseaux': (.13, 6500, None), 'anneau': (.12, 6000, None), 'piece': (.07, 6000, None), 'feu': (.10, 3500, 1.6),
    'bravo': (.16, 6500, None), 'bravos': (.09, 5000, None),
}
sortie = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
sons = {}
for nom, (force, aigu, fin) in BRUITS.items():
    sons[nom] = mp3(adoucir(lire(nom), force, aigu, fin), '64k', sortie and sortie / f'{nom}.mp3')
coup, claque = adoucir(lire('tampon'), .3, 3000), adoucir(lire('claque'), .22, 2600)  # le choc grave ne s'entend pas sur un téléphone
coup.resize(max(len(coup), len(claque)), refcheck=False)
coup[:len(claque)] += claque
sons['tampon'] = mp3(coup / abs(coup).max() * .85, '64k', sortie and sortie / 'tampon.mp3')
x = lame(72)
sons['lame'] = mp3(x / abs(x).max() * .5, '64k', sortie and sortie / 'lame.mp3')
x, duree = musique()
sons['musique'] = mp3(x / abs(x).max() * .8, '72k', sortie and sortie / 'musique.mp3')
(ICI.parent / 'sons.js').write_text(f'/* Fabriqué par outils/sons.py : ne pas modifier à la main. */\nconst BOUCLE = [.1, {.1 + duree:.5f}], SONS = {json.dumps(sons)};\n')
print({k: len(v) // 1366 for k, v in sons.items()}, 'Ko')
