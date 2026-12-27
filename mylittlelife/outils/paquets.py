# À lancer depuis mylittlelife/ après avoir changé une petite image : refait les paquets chargés par le jeu.
import glob,base64,json,os
os.makedirs('paquets',exist_ok=True)
p=sorted(glob.glob('images/p_*.webp'))
for n,fs in {'mannequin':glob.glob('images/m/*.webp'),'vignettes':glob.glob('images/m_*.webp'),'objets1':p[::2],'objets2':p[1::2]}.items():
    json.dump({f:base64.b64encode(open(f,'rb').read()).decode() for f in sorted(fs)},open(f'paquets/{n}.json','w'),separators=(',',':'))
