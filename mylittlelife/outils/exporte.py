import cv2,numpy as np,json,re,os,glob,subprocess
from scipy import ndimage as nd
D='/home/user/Video_coolab/mylittlelife/';I=D+'images/';os.makedirs(I,exist_ok=True)
J=json.loads(subprocess.check_output(['node','-e',"const s=require('fs').readFileSync('%slieux.js','utf8');console.log(JSON.stringify(new Function(s+';return {l:Object.fromEntries(Object.entries(LIEUX).map(([k,v])=>[k,v.t||1])),g:GENS,o:OBJETS}')()))"%D]))
SRC={'salon':'salonrose','glacier':'glacier2','devant':'jardin'}
def web(n,i,q=84): cv2.imwrite(I+n+'.webp',i,[cv2.IMWRITE_WEBP_QUALITY,q])
manque=[];poses={}
for n in J['l']:
    s=SRC.get(n,n)
    if not os.path.exists(f'fond_{s}.png') or not os.path.exists(f'pos_{s}.json'): manque.append(n);continue
    f=cv2.imread(f'fond_{s}.png');web('d_'+n,f,80);web('m_'+n,cv2.resize(f,(258,144),interpolation=cv2.INTER_AREA),70)
    poses[n]={k:[(b[0]+b[2])//2,b[3],b[2]-b[0]] for k,b in json.load(open(f'pos_{s}.json')).items()}
if os.path.exists('fond_carte.png'): web('carte',cv2.imread('fond_carte.png'),82)
tail={};absent=[]
def sprite(k,src,plein,mh):
    global tail
    p=f'p_{src}.png'
    if not os.path.exists(p): absent.append(k);return
    i=cv2.imread(p,-1);a=i[...,3]>110
    if plein: 
        h=nd.binary_fill_holes(a)
        i[...,3][h&~a]=255;a=h
    l,c=nd.label(a);s=nd.sum(a,l,range(c+1));a=np.isin(l,np.where(s>=s[1:].max()*.04)[0])&(l>0)
    a=nd.binary_opening(a,iterations=1)
    i[...,3]=np.where(nd.binary_dilation(a,iterations=1),i[...,3],0);ys,xs=np.where(i[...,3]>60);i=i[ys.min():ys.max()+1,xs.min():xs.max()+1];nat=i.shape[1]
    if i.shape[0]>mh: k_=mh/i.shape[0];i=cv2.resize(i,None,fx=k_,fy=k_,interpolation=cv2.INTER_AREA)
    web('p_'+k,i,86);tail[k]=[i.shape[1],i.shape[0],nat]
for k in J['g']: sprite(k,k,k not in('papi',),440)
for k,v in J['o'].items(): sprite(k,v[3] if len(v)>3 else k,not v[1]=='rouler' or 'voiture' in k,330)
for n in poses: poses[n]={k:v for k,v in poses[n].items() if k in tail}
open(D+'poses.js','w').write('// Fichier généré : tailles des images [largeur, hauteur, largeur dans le décor d’origine] et places de départ [x, y, largeur].\nconst TAILLES = '+json.dumps(tail,separators=(',',':'))+';\nconst POSES = '+json.dumps(poses,separators=(',',':'))+';\n')
print('lieux manquants',manque);print('sprites absents',absent)
