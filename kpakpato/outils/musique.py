"""Range les deux musiques (outils/musique, composées avec ACE-Step 1.5, licence MIT, puis bouclées par outils/boucle.py) dans musiques.js.
Usage : python3 outils/musique.py"""
import base64, json, pathlib, subprocess
import numpy as np

ICI, SR = pathlib.Path(__file__).parent, 48000
boucles, sons = {}, {}
for n in ('accueil', 'jeu'):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', ICI / 'musique' / f'{n}.flac', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).reshape(-1, 2)
    y = np.concatenate([x[-SR // 10:], x, x[:SR // 5]])  # un peu de la suite de chaque côté : le format mp3 décale les bords
    m = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '96k', '-f', 'mp3', '-'], input=y.tobytes(), capture_output=True, check=True).stdout
    boucles[n], sons['musique_' + n] = [.1, round(.1 + len(x) / SR, 5)], base64.b64encode(m).decode()
(ICI.parent / 'musiques.js').write_text(f'/* Fabriqué par outils/musique.py : ne pas modifier à la main. */\nconst BOUCLES = {json.dumps(boucles)};\nObject.assign(SONS, {json.dumps(sons)});\n')
print(boucles)
