"""Écrit tailles.js (largeur, hauteur de chaque image). À relancer après outils/decouper.py. Usage : python3 outils/tailles.py"""
import glob, json, os
from PIL import Image
ici = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
t = {os.path.basename(f)[:-5]: Image.open(f).size for f in sorted(glob.glob(ici + '/img/*.webp'))}
open(ici + '/tailles.js', 'w').write('// Fichier généré par outils/tailles.py\nconst TAILLES = ' + json.dumps(t) + ';\n')
