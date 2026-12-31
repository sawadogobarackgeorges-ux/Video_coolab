"""Prépare une mise à jour automatique : les fichiers du jeu qui ont changé depuis la version livrée dans l'application, signés.
Usage : python3 outils/maj.py base            (au moment de construire un nouveau .aab : note ce qu'il contient)
        python3 outils/maj.py cle_privee.pem  (augmente version.txt et remplit .github/kpakpato-maj ; pousser ce dossier l'envoie)
Le versionCode minimum est celui de android/base.json : une nouveauté qui a besoin d'une nouvelle fonction Android demande un nouveau .aab."""
import hashlib, json, pathlib, re, subprocess, sys, zipfile
ICI = pathlib.Path(__file__).resolve().parent.parent
BASE, V, SORTIE = ICI / 'android/base.json', ICI / 'version.txt', ICI.parent / '.github/kpakpato-maj'
fichiers = sorted([*ICI.glob('*.js'), *ICI.glob('*.css'), ICI / 'index.html', *(f for d in ('img', 'video', 'voix', 'polices') for f in (ICI / d).rglob('*') if f.is_file())])
sha = {f.relative_to(ICI).as_posix(): hashlib.sha256(f.read_bytes()).hexdigest() for f in fichiers}
if sys.argv[1] == 'base':
    code = int(re.search(r'versionCode (\d+)', (ICI / 'android/app/build.gradle').read_text())[1])
    BASE.write_text(json.dumps({'appli': code, 'fichiers': sha}, indent=0))
    sys.exit(f'base notée : appli {code}, {len(sha)} fichiers')
base = json.loads(BASE.read_text())
change = [f for f in sha if base['fichiers'].get(f) != sha[f]]
if not change:
    sys.exit('rien de nouveau')
n = int(V.read_text()) + 1
SORTIE.mkdir(parents=True, exist_ok=True)
for f in SORTIE.glob('maj-*.zip'):
    f.unlink()
z = SORTIE / f'maj-{n}.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as a:
    for f in change:
        a.write(ICI / f, f)
d = z.read_bytes()
corps = f'version={n}\nappli={base["appli"]}\nfichier={z.name}\ntaille={len(d)}\nsha256={hashlib.sha256(d).hexdigest()}\n'.encode()
s = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', sys.argv[1]], input=corps, capture_output=True, check=True).stdout
(SORTIE / 'maj.txt').write_bytes(s.hex().encode() + b'\n' + corps)
V.write_text(f'{n}\n')
print(f'version {n} : {len(change)} fichiers, {len(d) / 1e6:.1f} Mo')
