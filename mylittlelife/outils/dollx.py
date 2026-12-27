# exporte le mannequin
import cv2,numpy as np,os
D='/home/user/Video_coolab/mylittlelife/images/m/';os.makedirs(D,exist_ok=True)
g=lambda n:cv2.imread(f'dl/z_{n}.png',-1)
import glob
b=None
for f in glob.glob('dl/z_*.png'):
    n=os.path.basename(f)[2:-4]
    if n.endswith('_m'): continue
    cv2.imwrite(D+n+'.webp',g(n),[cv2.IMWRITE_WEBP_QUALITY,88])
def al(n,m,c=(255,255,255)): cv2.imwrite(D+n+'.webp',np.dstack([np.full(m.shape,255,np.uint8)]*3+[m]),[cv2.IMWRITE_WEBP_QUALITY,90])
m=g('nu_m');al('peau',m[...,2]);al('iris',m[...,0]);print(m.shape)
m=g('corps_m');al('peau_robe',m[...,2])
