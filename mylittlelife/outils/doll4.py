import cv2,numpy as np
from scipy import ndimage as nd
from doll3 import carte,garde,U,h,w,sur,save
import doll3
PX,PY=70,60 # toile elargie
W,Hh=w+2*PX,h+PY+10
def pose(rgb,al,sx,sy,x,y,ax,ay):
    M=np.float32([[sx,0,x+PX-ax*sx],[0,sy,y+PY-ay*sy]])
    A=np.dstack([rgb.astype(np.float32)*al[...,None],al*255])
    r=cv2.warpAffine(A,M,(W,Hh),flags=cv2.INTER_CUBIC);k=np.clip(r[...,3:]/255,0,1)
    c=np.where(k>.02,r[...,:3]/np.maximum(k,.02),0)
    k=np.clip((k-.35)*2.6,0,1)
    return np.dstack([np.clip(c,0,255),k[...,0]*255]).astype(np.uint8)
def big(n):
    i=cv2.imread(f'dl/{n}.png',-1);return cv2.copyMakeBorder(i,PY,10,PX,PX,cv2.BORDER_CONSTANT,value=(0,)*i.shape[2])
def over(f,o):
    a=o[...,3:4]/255.;return f*(1-a)+o[...,:3]*a
out={}
for i in range(12):
    q=np.load(f'dl/h{i}.npz');c,m,peau,face=q['c'],q['m'],q['peau'],q['face']
    fy,fx=np.where(face);cx=(fx.min()+fx.max())/2;chin=fy.max()
    yy,xx=np.mgrid[:c.shape[0],:c.shape[1]]
    bgc=np.median(np.vstack([c[:,:3].reshape(-1,3),c[:,-3:].reshape(-1,3)]),0);m=m&(np.abs(c.astype(int)-bgc).max(2)>42)|nd.binary_erosion(m,iterations=2)
    face=nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(face,iterations=3)),iterations=2)
    al=m&~face
    if i==1: cx=70
    else:
        l,kk=nd.label(nd.binary_opening(peau&~face));
        for j in range(1,kk+1):
            t=l==j;py=np.where(t)[0].mean()
            if t.sum()>12 and chin-42<py<chin+4: al&=~nd.binary_dilation(t,iterations=3)
    if i not in(0,2): al&=~((yy>chin-14)&(np.abs(xx-cx)<20)&(yy<chin+6))
    al&=~nd.binary_dilation(nd.binary_opening(np.abs(c.astype(int)-bgc).max(2)<26),iterations=1)
    al=garde(al,60)
    if i in(0,2):
        out[f'ch{i+1}d']=pose(c,(nd.binary_fill_holes(m)&(yy>chin-6)).astype(np.float32),3.1,3.1,165,272,cx,chin)
        al&=yy<=chin-2
    out[f'ch{i+1}']=pose(c,al.astype(np.float32),3.1,3.1,165,272,cx,chin)
def hab(sheet,i,sw,X,Y,yb):
    A=cv2.imread(U+sheet);x0,x1=X[i%4];y0=Y[i//4][0];y1=yb[i//4]
    c=A[y0+5:y1,x0+6:x1-6].copy()
    if sw:
        s=np.zeros(c.shape[:2],np.uint8);c[:]=c;cv2.circle(s,(sw[i][0]-x0-6,sw[i][1]-y0-5),19,1,-1) if sw[i] else 0
        bgc=np.median(np.vstack([c[:,:3].reshape(-1,3),c[:,-3:].reshape(-1,3)]),0)
        d=(np.abs(c.astype(int)-bgc).max(2)>9)
        if sw[i]:
            col=sw[i][0]-x0-6;dd=d&(s==0);ys=np.where(dd.any(1))[0];bas=ys.max()
            c2=np.roll(c,39,0);dd2=np.roll(dd,39,0);c[s>0]=c2[s>0];d=dd|((s>0)&dd2&(np.mgrid[:c.shape[0],:c.shape[1]][0]<=bas))
    else:
        bgc=np.median(np.vstack([c[:,:3].reshape(-1,3),c[:,-3:].reshape(-1,3)]),0);d=(np.abs(c.astype(int)-bgc).max(2)>9)
    m=garde(nd.binary_fill_holes(nd.binary_closing(d,iterations=1)),200);m=nd.binary_erosion(m,iterations=2)
    ys,xs=np.where(m);return c,m.astype(np.float32),(xs.min(),ys.min(),xs.max(),ys.max())
XR=[(613,779),(791,941),(953,1115),(1127,1315)];YR=[(116,278),(291,446),(459,630)]
SR=[(694,258),(866,258),(1034,258),None,(694,429),(866,429),(1034,429),(1220,429),(694,611),(866,611),(1036,611),(1221,611)]
for i in range(12):
    if i==9: continue
    c,m,(x0,y0,x1,y1)=hab('4d25082c-image.jpg',i,SR,XR,YR,[277,445,629])
    k=172/(y1-y0+1);kx=max(1.0,min(1.25,150/((x1-x0)*k)))*k
    out[f'ro{i+1}']=pose(c,m,kx,k,157,281,(x0+x1)/2,y0)
for i in range(3,12):
    c,m,(x0,y0,x1,y1)=hab('8687a37e-image.jpg',i,None,XR,YR,[246,414,594])
    k=122/(y1-y0+1);kx=max(k,150/(x1-x0)) if (x1-x0)>75 else max(k,128/(x1-x0))
    out[f'ha{i-2}']=pose(c,m,kx,k,157,280,(x0+x1)/2,y0)
XB=[(614,775),(791,942),(958,1115),(1136,1296)];YB=[(118,276),(288,447),(466,629)]
SB=[(695,259),(866,259),(1037,259),(1214,259),(695,431),(866,431),(1037,431),(1214,431),(695,611),(866,611),(1036,611),(1214,611)]
for i in range(12):
    c,m,(x0,y0,x1,y1)=hab('d805a95d-image.jpg',i,SB,XB,YB,[273,444,626])
    long=i in(0,4,5,10);t,b=(376,472) if long else (376,444)
    if i==9:t=300
    out[f'ba{i+1}']=pose(c,m,(112 if long else 124)/(x1-x0+1) if i!=9 else 104/(x1-x0),(b-t)/(y1-y0+1),157,t,(x0+x1)/2,y0)
for n in('corps','nu','sourcils','ch0','bouche0'): out[n]=big(n)
for n in('corps_m','nu_m'): out[n]=big(n)
# bouches
A=cv2.imread(U+'5129dc1b-image.jpg');XM=[(613,779),(791,941),(953,1115),(1127,1315)]
for r in(1,2):
    for i in range(4):
        x0,x1=XM[i];y0,y1=[(0,0),(291,446),(459,630)][r];c=A[y0+6:y1-6,x0+6:x1-6];bgc=np.median(c.reshape(-1,3),0)
        d=np.abs(c.astype(int)-bgc).max(2);m=garde(nd.binary_fill_holes(d>40),25);ys,xs=np.where(m)
        k=min(.8,48/(xs.max()-xs.min()));out[f'bo{(r-1)*4+i+1}']=pose(c,m.astype(np.float32),k,k,174,243,(xs.min()+xs.max())/2,(ys.min()+ys.max())/2)
if __name__=='__main__':
    for n,i in out.items(): cv2.imwrite(f'dl/{n}.png',i) if False else cv2.imwrite(f'dl/z_{n}.png',i)
    def comp(l):
        f=np.full((Hh,W,3),(235,215,205),np.float32)
        for n in l: f=over(f,out[n])
        return cv2.resize(f.astype(np.uint8),(W//2,Hh//2),interpolation=cv2.INTER_AREA)
    R=[[comp([f'ch{i+1}d']*(i in(0,2))+['nu',f'ba{i+1}',f'ha{i%9+1}','sourcils',f'bo{i%8+1}',f'ch{i+1}']) for i in range(12)],[comp([f'ch{(i+4)%12+1}d']*((i+4)%12 in(0,2))+['nu',f'ro{i+1}' if i!=9 else 'ba4','sourcils','bouche0',f'ch{(i+4)%12+1}']) for i in range(12)]]
    cv2.imwrite('v2.jpg',np.vstack([np.hstack(r[j:j+6]) for r in R for j in(0,6)]))
