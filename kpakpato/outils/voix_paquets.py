"""Met les voix choisies à la même force, coupe les silences et les range par niveau dans voix/*.js.
Usage : python outils/voix_paquets.py paroles.json choix.json dossier_des_prises"""
import base64, json, pathlib, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

ICI = pathlib.Path(__file__).parent.parent
paroles, choix, prises = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), pathlib.Path(sys.argv[3])
paquets = {}
for n in paroles:
    x, sr = sf.read(prises / choix[n][0] / f'{n}.wav')
    x = sosfilt(butter(2, 90, 'high', fs=sr, output='sos'), x)
    m = int(.02 * sr)
    e = np.array([np.sqrt((x[i:i + m] ** 2).mean()) for i in range(0, len(x) - m, m)])
    la = np.flatnonzero(e > .04 * e.max())
    x = x[max(0, la[0] * m - int(.03 * sr)):min(len(x), (la[-1] + 1) * m + int(.12 * sr))]
    x[:200] *= np.linspace(0, 1, 200)
    x[-int(.06 * sr):] *= np.linspace(1, 0, int(.06 * sr))
    x = np.tanh(x * .13 / np.sqrt(np.mean(e[e > .1 * e.max()] ** 2)) * 1.1) / 1.1  # même force pour tous, pointes adoucies
    b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-b:a', '56k', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    p = n.rsplit('_', 1)[0] if '_' in n else 'communs'
    paquets.setdefault(p, {})[n] = base64.b64encode(b).decode()
(ICI / 'voix').mkdir(exist_ok=True)
for p, l in paquets.items():
    (ICI / 'voix' / f'{p}.js').write_text(f'/* Fabriqué par outils/voix_paquets.py. */\nkpVoix({json.dumps(l)});\n')
    print(p, len(l), sum(map(len, l.values())) // 1024, 'Ko')
