"""Découpe les planches 4x4 sur fond magenta en images détourées.
Usage : python3 -I decouper.py dossier_planches dossier_sortie"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
NOMS = {
 'planche1_personnages.jpg': 'karim awa prof moussa fatou paul rosalie chevre ado tantie fillette papi maison_jaune maison_bleue case manguier',
 'planche2_endroits.jpg': 'tantie_fenetre karim_ascenseur papi_fosse ado_arbre fatou_balcon paul_moto fillette_panier prof_porte rosalie_etal chevre_journal awa_coiffeur moussa_tonneau gardien taxi paul_toit mamie_hamac',
 'planche4_absurdes.jpg': 'ananas mamie_patins spaghetti ventouse tuba cone theiere lunettes chef_croissant facteur costaud robot touriste chat_detective mamie_dj flamant',
 'planche5_emotions.jpg': 'tantie_fatiguee timide papi_danse ado_boude fatou_choc moussa_fort tantie_crie touriste_carte chef_rit mamie_lunettes banane fille_clin pyjama panique salopette singe',
 'planche6_reactions.jpg': 'afro tantie_rit papi_severe ado_langue femme_choc karim_fache rosalie_rit stress veste_rouge femme_baille doute ado_chuchote mamie_sourit saute rusee chien',
 'planche7_metiers.jpg': 'viking ninja cactus plombier star serveur surfeur savant policier peintre motard mariee roller voyant clown raton',
 'planche8_quartier.jpg': 'megaphone journal carnet livreur dame_chapeau ecolier boulanger jumelles casque directrice guitariste infirmiere gardien_nuit barbier loupe perroquet',
 'planche3_monde.jpg': 'roux_bain mamie_fenetre blond_carton julie_bureau cuisinier fille_parapluie indien_echelle indienne_balancoire the_cafe rideau foin velo bus coiffeur_moitie egout docteure',
}
src, dst = sys.argv[1:3]
for fichier, noms in NOMS.items():
    if len(sys.argv) > 3 and sys.argv[3] != fichier: continue
    im = Image.open(f'{src}/{fichier}').convert('RGB').resize((2048, 2048), Image.LANCZOS)
    a = np.asarray(im).astype(np.int16)
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]               # degré de magenta
    fond = np.median(a[:24].reshape(-1, 3), axis=0); m = m.astype(np.float32) * 255 / (min(fond[0], fond[2]) - fond[1])   # la planche 4 a un rose plus clair
    al = 1 - np.clip((m.astype(np.float32) - 95) / 105, 0, 1); al[al < .12] = 0
    # chaque morceau va à la case où se trouve son centre (un objet peut dépasser un peu de sa case)
    lab, n = ndimage.label(al > .3); boites = ndimage.find_objects(lab); tailles = np.bincount(lab.ravel())
    cases = {}
    for k, (sy, sx) in enumerate(boites, 1):
        if tailles[k] > 60: cases.setdefault(int((sy.start + sy.stop) / 2 // 512 * 4 + (sx.start + sx.stop) / 2 // 512), []).append(k)
    for i, nom in enumerate(noms.split()):
        ks = cases[i]; y0 = min(boites[k - 1][0].start for k in ks); y1 = max(boites[k - 1][0].stop for k in ks); x0 = min(boites[k - 1][1].start for k in ks); x1 = max(boites[k - 1][1].stop for k in ks)
        z = np.s_[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2]
        garde = ndimage.binary_dilation(np.isin(lab[z], ks), iterations=2); A = al[z] * garde; c = a[z].astype(np.float32)
        rgb = np.clip((c - (1 - A[..., None]) * fond.astype(np.float32)) / np.maximum(A, .25)[..., None], 0, 255)
        exces = np.maximum(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0) * ndimage.binary_dilation(A < .999, iterations=2)
        rgb[..., 0] -= exces; rgb[..., 2] -= exces
        Image.fromarray(np.dstack([rgb, A * 255]).astype(np.uint8), 'RGBA').save(f'{dst}/{nom}.webp', quality=90)
