import cv2,numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'
F=dict(papi='eb3b1959',dino='3ef354c0',facteur='757978a3',veto='89e8c5e6',skate='3c997bcb',lectrice='060245b4',luna='43e385bb',police='eec2a691',glace='37784f65',savant='d747a8f7',infirmiere='4ec968e8',docteur='07e6b6c0',nageuse='b5d7d48c',pompier='45417094',astro='d4e1c1f4',artiste='4d517132',musique='5cddb9a2',mamie='d29e3a0f',dino2='8aa82f96',controleur='ca74839f',infirmiere2='c1d52d26',fermier='93da36ed',foot='ad737d65',lila='43d124e0')
F.pop('veto')
tiles=[]
for n,f in F.items():
    im=cv2.imread(U+f+'-image.jpg');h,w=im.shape[:2];I=im.astype(np.int16)
    # fond : dégradé horizontal/vertical estimé par les bords de chaque ligne
    L=np.median(I[:,30:200],1);R_=np.median(I[:,-330:-120],1);t=np.linspace(0,1,w)[None,:,None]
    B=L[:,None]*(1-t)+R_[:,None]*t
    d=np.abs(I-B).max(2); near=d<(24 if n!='veto' else 34)
    # ombre au sol : ellipse de couleur unie sous les pieds
    if n in('papi','dino','facteur','luna','police','glace','savant','infirmiere','docteur','nageuse','musique','controleur','lila'):
        y0=640
        flat=cv2.absdiff(im,cv2.medianBlur(im,7)).max(2)<7
        lum=I.mean(2);bl=B.mean(2);m=np.zeros((h,w),bool);m[y0:]=1
        sh=m&flat&(lum>bl-55)&(np.abs((I-lum[...,None])-(B-bl[...,None])).max(2)<26)
        near|=sh
    if n=='glace': near|=m&(np.abs(I-I[690,560]).max(2)<30)
    if n=='foot': near|=(I.min(2)>190)&(I[...,1]>=I[...,2]-2)&(I[...,1]>=I[...,0]-2)&(d<90)
    if n=='skate': near|=(I.min(2)>205)
    if n=='skate':
        bx=np.zeros((h,w),bool);bx[640:]=1;near|=bx&(I.min(2)>120)&((I.max(2)-I.min(2))<60)
    lab,k=nd.label(near);bord=set(np.unique(np.r_[lab[0],lab[:,0],lab[:,-1],lab[-1]]))-{0}
    bg=np.isin(lab,list(bord))
    # trous fermés (entre les jambes, sous un bras) de la couleur exacte du fond
    s=nd.sum(near,lab,range(k+1));md=nd.mean(d,lab,range(k+1))
    for i in range(1,k+1):
        if i not in bord and s[i]>90 and md[i]<(9 if n!='veto' else 4): bg|=lab==i
    for (sx,sy) in {'papi':[(800,528),(822,536)],'skate':[(590,520),(600,560),(612,600)]}.get(n,[]):
        mk=np.zeros((h+2,w+2),np.uint8);cv2.floodFill(im.copy(),mk,(sx,sy),0,(16,)*3,(16,)*3,4|(255<<8)|cv2.FLOODFILL_MASK_ONLY|cv2.FLOODFILL_FIXED_RANGE)
        if (mk>0).sum()<9000: bg|=mk[1:-1,1:-1]>0
    fg=~bg; fg=nd.binary_opening(fg,iterations=2)
    l2,k2=nd.label(fg);z=nd.sum(fg,l2,range(k2+1));z[0]=0;fg=l2==z.argmax()
    if n in('savant','musique','fermier'):
        for i in range(1,k2+1):
            if z[i]>60 : fg|=l2==i
    a=cv2.GaussianBlur(cv2.erode(fg.astype(np.uint8)*255,np.ones((3,3),np.uint8)),(3,3),0)
    ys,xs=np.where(a>20);x0,x1,yy0,y1=xs.min()-2,xs.max()+3,max(0,ys.min()-2),min(h,ys.max()+3)
    out=np.dstack([im,a])[yy0:y1,x0:x1];cv2.imwrite(f'p_{n}.png',out);print(n,out.shape,(x0,yy0))
    o=np.full((760,440,3),(200,0,255),np.uint8);A=out[...,3:]/255.;hh,ww=out.shape[:2];o[:hh,:min(440,ww)]=(o[:hh,:min(440,ww)]*(1-A[:,:440])+out[:,:440,:3]*A[:,:440]).astype(np.uint8);tiles.append(cv2.resize(o,(275,475),interpolation=cv2.INTER_AREA))
tiles+= [np.zeros_like(tiles[0])]*(24-len(tiles));cv2.imwrite('planche.png',np.vstack([np.hstack(tiles[k:k+8]) for k in (0,8,16)]))
