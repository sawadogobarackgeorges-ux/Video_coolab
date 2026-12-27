import cv2,numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'
a=cv2.imread('doll.png');h,w=a.shape[:2];z=np.load('m.npz');fg=z['fg'];hair=z['hair'];yy,xx=np.mgrid[:h,:w]
K=(18,14,14)
def rgba(b,m):
    e=nd.binary_opening(m>0,np.ones((5,5)));l,k=nd.label(e);t=nd.sum(e,l,range(k+1));m=nd.binary_dilation(np.isin(l,np.where(t>400)[0])&(l>0),iterations=1)&(m>0)
    return np.dstack([b,cv2.GaussianBlur((m>0).astype(np.uint8)*255,(3,3),0)])
def save(n,x): cv2.imwrite(f'dl/{n}.png',x)
save('ch0',rgba(a,hair))
# --- corps nu de cheveux : front en peau
P=60 # marge en haut/cotes
b=a.copy();m=fg.copy();m[hair]=0
skin=(118,160,214)
sk=tuple(int(v) for v in np.median(a[225:240,120:200].reshape(-1,3),0))
c=(164,176);ax=(101,96)
head=np.zeros((h,w),np.uint8);cv2.ellipse(head,c,ax,0,180,360,1,-1)
b2=b.copy();
top=(head>0)&((hair)|(m==0)|((b.max(2)<70)&(yy<140))|((yy<112)&(head>0)))
fs=a[128:138,150:180].reshape(-1,3).mean(0)
b2[top]=fs
b2=np.where((head>0)[...,None]&(cv2.GaussianBlur(top.astype(np.float32),(0,0),6)[...,None]>.02)&(yy<118)[...,None],cv2.GaussianBlur(b2,(0,0),4),b2)
cv2.ellipse(b2,c,ax,0,180,360,K,4,cv2.LINE_AA);m[head>0]=1
rim=np.zeros((h,w),np.uint8);cv2.ellipse(rim,c,ax,0,180,360,1,4);m[rim>0]=1
# tempes : restes de cheveux roux de chaque cote du visage
g=cv2.cvtColor(b2,cv2.COLOR_BGR2HSV).astype(int)
red=((g[...,0]<9)|(g[...,0]>172))&(g[...,1]>165)&(yy<215)&(yy>95)&((xx<82)|(xx>246));b2[nd.binary_dilation(red,iterations=1)&(b2.max(2)>60)]=fs
# bouche effacee
bm=np.zeros((h,w),np.uint8);cv2.ellipse(bm,(174,243),(32,12),0,0,360,1,-1);b3=cv2.inpaint(b2,bm,5,cv2.INPAINT_TELEA)
r=cv2.cvtColor(cv2.absdiff(b2,b3),cv2.COLOR_BGR2GRAY);save('bouche0',np.dstack([b2,np.clip(r.astype(int)*5,0,255).astype(np.uint8)])*(bm[...,None]))
b=b3
hs=cv2.cvtColor(b,cv2.COLOR_BGR2HSV).astype(int)
# iris
iris=(hs[...,0]>95)&(hs[...,0]<125)&(hs[...,1]>70)&(yy>160)&(yy<235);iris=nd.binary_dilation(nd.binary_opening(iris),iterations=1)
# sourcils
br=(yy>130)&(yy<164)&(b.max(2)<150)&(((xx>84)&(xx<142))|((xx>194)&(xx<240)))
# robe
dress=np.zeros((h,w),np.uint8)
poly=[(134,280),(194,280),(214,300),(219,334),(196,346),(229,428),(200,440),(110,440),(78,428),(118,346),(84,334),(100,292)]
cv2.fillPoly(dress,[np.array(poly)],1)
dress=nd.binary_dilation(dress,iterations=5)&(fg>0)&(yy>281)
arm=((xx<118)&(yy>335)&(xx<119-(yy-335)*.40))|((xx>204)&(yy>335)&(xx>200+(yy-335)*.36))
dress&=~arm
np.savez('m2.npz',b=b,m=m,dress=dress,iris=iris,br=br)
corps=rgba(b,m)
# corps habille d'un maillot blanc : sert sous les tenues
n=b.copy();mm=m.copy();n[dress]=0;mm[dress]=0
def poly(p,col,lw=4):
    p=np.array(p,np.int32);cv2.fillPoly(n,[p],col,cv2.LINE_AA);cv2.fillPoly(mm,[p],1);
    if lw: cv2.polylines(n,[p],True,K,lw,cv2.LINE_AA);cv2.polylines(mm,[p],True,1,lw)
S=sk
z0=(yy>281)&(yy<384)&(head==0);n[z0]=0;mm[z0]=0
z1=(yy>=384)&(yy<436)&(xx>97)&(xx<216);n[z1]=0;mm[z1]=0
def bras(sg):
    X=lambda x: x if sg>0 else 314-x
    pts=[(130,290),(112,296),(98,318),(66,383),(88,395),(116,344),(130,322)]
    poly([(X(x),y) for x,y in pts],S)
    cv2.fillPoly(n,[np.array([(X(71),378),(X(88),388),(X(86),398),(X(67),390)])],S,cv2.LINE_AA)
bras(1);bras(-1)
for x0,x1 in((113,148),(163,199)): poly([(x0,396),(x1,396),(x1,444),(x0,444)],S);n[438:452,x0+4:x1-3]=S
poly([(128,288),(186,288),(194,330),(196,398),(202,412),(158,412),(156,406),(154,412),(110,412),(116,398),(118,330)],(248,244,244))
cv2.rectangle(n,(146,276),(172,290),S,-1);mm[276:290,144:176]=1
cv2.line(n,(142,274),(142,289),K,4,cv2.LINE_AA);cv2.line(n,(175,274),(175,289),K,4,cv2.LINE_AA)
corps2=rgba(n,mm)
def masque(img,al):
    q=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(int);H,S_,V=q[...,0],q[...,1],q[...,2]
    sk_=((H<19)|(H>174))&(S_>45)&(S_<190)&(V>95)&(al>0)
    return sk_
M1=masque(b,m)&~dress&~br&(yy<468);M2=masque(n,mm)&~br&(yy<468)
def pk(skinm,dr): 
    o=np.zeros((h,w,3),np.uint8);o[...,2]=skinm*255;o[...,1]=dr*255;o[...,0]=iris*255;return cv2.GaussianBlur(o,(3,3),0)
white=(n.min(2)>215)&(yy>285)&(yy<415)&(mm>0)
save('corps',corps);save('corps_m',pk(M1,dress&(b.max(2)>60)))
save('nu',corps2);save('nu_m',pk(M2,white))
o=np.zeros((h,w,4),np.uint8);o[...,3]=br*255;o[...,:3]=b;save('sourcils',o)
# --- coiffures
A=cv2.imread(U+'80a3c468-image.jpg');X=[(613,779),(791,941),(953,1115),(1127,1295)];Y=[(128,278),(291,446),(459,630)]
SW=[(695,253),(866,254),(1034,254),(1210,254),(695,425),(866,425),(1034,425),(1210,425),(695,602),(866,602),(1034,602),(1210,602)]
def carte(A,i,sw,ybas=None):
    x0,x1=X[i%4];y0,y1=Y[i//4]
    c=A[y0+3:y1-3,x0+4:x1-4].copy();H_,W_=c.shape[:2]
    bgc=np.median(np.vstack([c[:,:3].reshape(-1,3),c[:,-3:].reshape(-1,3)]),0);d=np.abs(c.astype(int)-bgc).max(2)
    return c,d,(x0+4,y0+3)
def garde(m,mini=120):
    l,k=nd.label(m);s=nd.sum(m,l,range(k+1));return np.isin(l,np.where(s>max(mini,s[1:].max()*.15))[0])&(l>0)
info=[]
for i in range(12):
    c,d,(ox,oy)=carte(A,i,SW);sx,sy=SW[i][0]-ox,SW[i][1]-oy
    s=np.zeros(d.shape,np.uint8);cv2.rectangle(s,(sx-17,sy-16),(sx+17,sy+17),1,-1)
    m_=garde(nd.binary_fill_holes((d>16)&(s==0)))
    if i in(0,2): c=cv2.inpaint(c,s,4,cv2.INPAINT_TELEA);m_=garde(nd.binary_fill_holes((d>16)|(s>0)))
    if i==8 : pass
    q=cv2.cvtColor(c,cv2.COLOR_BGR2HSV).astype(int)
    ref=c[ (int(np.where(m_)[0].min()*.35+np.where(m_)[0].max()*.65)) if i not in(0,2) else 75, sx].astype(int)
    peau=(np.abs(c.astype(int)-np.array([112,142,201])).max(2)<42)&m_
    l,k=nd.label(peau);s_=nd.sum(peau,l,range(k+1));face=l==s_[1:].argmax()+1
    fy,fx=np.where(face);bx=(fx.min(),fx.max(),fy.min(),fy.max())
    v=c.copy();v[face]=(255,0,255);v[~m_]=(0,200,0);info.append(cv2.resize(v,(160,170)))
    np.savez(f'dl/h{i}.npz',c=c,m=m_,peau=peau,face=face);print(i,bx,int(face.sum()))
cv2.imwrite('v3.jpg',np.vstack([np.hstack(info[:6]),np.hstack(info[6:])]))
def sur(o):
    f=np.full((h,w,3),(235,210,200),np.uint8).astype(np.float32);al=o[...,3:4]/255.;return (f*(1-al)+o[...,:3]*al).astype(np.uint8)
mv=cv2.cvtColor(np.zeros((h,w),np.uint8),cv2.COLOR_GRAY2BGR)
cv2.imwrite('v2.jpg',np.hstack([sur(corps),sur(corps2),pk(M1,dress),pk(M2,white)]))
