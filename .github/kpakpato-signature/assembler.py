"""Ajoute la signature (faite à part, sans la clé ici) au .aab non signé : python3 assembler.py entree.aab sortie.aab"""
import sys, zipfile, pathlib
ici = pathlib.Path(__file__).parent
with zipfile.ZipFile(sys.argv[1]) as a, zipfile.ZipFile(sys.argv[2], 'w', zipfile.ZIP_DEFLATED) as b:
    for n in ('MANIFEST.MF', 'KPAKPATO.SF', 'KPAKPATO.RSA'):
        b.writestr('META-INF/' + n, (ici / n).read_bytes())
    for i in a.infolist():
        b.writestr(i, a.read(i), i.compress_type)
