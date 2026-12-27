import cv2,numpy as np,onnxruntime as o,sys,json
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'
S={
'chambre':('6eac2ede',[('*',1254,8,1366,120),('lea',545,207,868,533),('robot',330,38,412,162),('livre',193,482,302,522),('lampe',116,390,203,525)]),
'salon':('852d32e3',[('*',1250,10,1362,122),('zoe',331,194,576,586),('-',804,288,1020,680),('tasse',667,507,745,559),('chatgris',1063,425,1225,541),('coussin',214,400,365,507)]),
'hopital':('4cc8dbb1',[('*',13,9,134,130),('kofi',557,222,778,636),('emma',840,250,1057,530),('dossier',407,336,475,422),('flacon',337,368,367,418)]),
'marche':('e92f6e6f',[('*',13,9,134,130),('chloe',362,231,620,652),('caddie',535,490,746,688),('-',804,190,1050,628),('=pommeverte',40,388,98,447),('=orange',173,500,215,544),('=melon',1133,243,1217,306),('=poivron',1243,400,1297,467),('=raisin',213,425,330,498),('=banane',142,230,235,300),('=pommerouge',20,277,69,321)]),
'jardin':('fb611355',[('*',366,50,1010,220),('*',574,268,802,497),('*',1253,14,1357,119),('ines',212,353,322,552),('tom',400,474,508,642),('sami',512,472,625,636),('nina',818,432,972,655),('lily',1008,343,1160,608),('noah',1135,480,1278,725)]),
'village':('41f88d02',[('*',13,9,136,130),('camion',204,405,402,545),('-',473,453,590,628),('voiturette',725,500,934,663),('-',947,411,1143,575),('-',1130,558,1197,608)]),
'quartier':('c7d0c5ee',[('*',13,9,134,130),('-',398,243,432,322),('decapotable',353,343,457,400),('taxi',514,371,660,476),('*',328,552,455,688),('*',190,605,243,689),('velo',763,496,883,595),('*',1100,553,1190,722),('*',868,268,908,324)]),
'carte':('c75f5204',[('*',8,664,108,764)]+[('*',*b) for b in [(225,206,270,262),(93,243,144,289),(313,250,351,296),(444,240,498,286),(293,326,320,377),(260,408,297,449),(436,328,470,378),(733,260,770,302),(1010,196,1046,264),(1181,213,1207,254),(1076,415,1100,453),(380,488,430,522),(861,478,905,505),(274,548,308,602),(308,638,356,686),(498,704,545,752),(608,718,652,750),(657,594,682,632),(716,620,740,714),(691,620,716,647),(1266,598,1290,630)]]),
'skate':('3c997bcb',[('*',522,556,580,620)]),
}
from s2 import N;S.update(N)
from s3 import N3;S.update(N3)
so=o.SessionOptions();so.intra_op_num_threads=2
lama=o.InferenceSession('lama.onnx',so);enc=dec=None
def inpaint(im,m):
    lab,k=nd.label(cv2.dilate(m,np.ones((25,25),np.uint8)))
    for i,sl in enumerate(nd.find_objects(lab)):
        y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
        s=int(min(768,max(256,1.7*max(y1-y0,x1-x0))));cx,cy=(x0+x1)//2,(y0+y1)//2
        X=int(np.clip(cx-s//2,0,im.shape[1]-s));Y=int(np.clip(cy-s//2,0,im.shape[0]-s))
        c=im[Y:Y+s,X:X+s];mm=((lab[Y:Y+s,X:X+s]==i+1)&(m[Y:Y+s,X:X+s]>0)).astype(np.uint8);al=m[Y:Y+s,X:X+s]
        a=cv2.resize(c,(512,512),interpolation=cv2.INTER_AREA if s>512 else cv2.INTER_CUBIC)[...,::-1].astype(np.float32)/255
        b=(cv2.resize(al,(512,512),interpolation=cv2.INTER_NEAREST)>0).astype(np.float32)
        r=lama.run(None,{'image':a.transpose(2,0,1)[None],'mask':b[None,None]})[0][0].transpose(1,2,0)
        r=np.clip(r*(255 if r.max()<2 else 1),0,255).astype(np.uint8)[...,::-1]
        r=cv2.resize(r,(s,s),interpolation=cv2.INTER_CUBIC)
        A=cv2.GaussianBlur(mm.astype(np.float32),(7,7),0)[...,None];A=np.maximum(A,mm[...,None])
        im[Y:Y+s,X:X+s]=(c*(1-A)+r*A).astype(np.uint8)
    return im
for n in sys.argv[1:]:
    f,B=S[n];im=cv2.imread(U+f+'-image.jpg');h,w=im.shape[:2];M=np.zeros((h,w),np.uint8);pos={}
    if any(b[0]!='*' for b in B):
        if enc is None: enc=o.InferenceSession('enc.onnx',so);dec=o.InferenceSession('dec.onnx',so)
        k=1024/w;r=cv2.resize(im,(1024,round(h*k)))[...,::-1].astype(np.float32)
        r=(r-[123.675,116.28,103.53])/[58.395,57.12,57.375];p=np.zeros((1024,1024,3),np.float32);p[:r.shape[0]]=r
        e=enc.run(None,{'pixel_values':p.transpose(2,0,1)[None]})
    for (t,x0,y0,x1,y1) in B:
        if t=='*':
            if n in('carte','quartier','skate','pharmacie','foodtruck','wc','piscine','fastfood') or n=='jardin' and x0==366: M[y0:y1,x0:x1]=1
            else: cv2.ellipse(M,((x0+x1)//2,(y0+y1)//2),((x1-x0)//2+4,(y1-y0)//2+4),0,0,360,1,-1)
            continue
        i={'image_embeddings':e[0],'image_positional_embeddings':e[1],'input_points':np.array([[[[x0*k,y0*k],[x1*k,y1*k],[(x0+x1)/2*k,(y0+y1)/2*k]]]],np.float32),'input_labels':np.array([[[2,3,1]]],np.int64)}
        q,ms=dec.run(None,i);j=q[0,0].argmax();g=ms[0,0,j]
        g=cv2.resize(g,(1024,1024),interpolation=cv2.INTER_CUBIC)[:round(h*k)];g=cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC)>0
        z=np.zeros_like(g);z[max(0,y0-6):y1+6,max(0,x0-6):x1+6]=1;g&=z
        g=nd.binary_closing(g,iterations=2);l,kk=nd.label(g);s_=nd.sum(g,l,range(kk+1));g=np.isin(l,np.where(s_>s_[1:].max()*.03)[0][0 if s_[0]==0 else 0:])&(l>0)
        print(n,t,float(q[0,0,j]),int(g.sum()))
        if t!='-':
            u=t.lstrip('=');a=cv2.GaussianBlur((g*255).astype(np.uint8),(3,3),0);ys,xs=np.where(a>20);b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
            cv2.imwrite(f'p_{u}.png',np.dstack([im,a])[b[1]:b[3],b[0]:b[2]]);pos[u]=[int(v) for v in b]
        if t[0]!='=': M|=cv2.dilate(g.astype(np.uint8),np.ones((13,13),np.uint8))
    im=inpaint(im,M);cv2.imwrite(f'fond_{n}.png',im);json.dump(pos,open(f'pos_{n}.json','w'))
