import cv2,numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/'
a=cv2.imread('doll.png');h,w=a.shape[:2];fg=np.load('doll_fg.npy')
# trous entre bras et robe : couleur proche du fond de la meme ligne
bg=a[:,2:3].astype(int);d=np.abs(a.astype(int)-bg).max(2)<14
l,n=nd.label(d&(fg>0));s=nd.sum(d,l,range(n+1))
for i in range(1,n+1):
    if s[i]>60: fg[l==i]=0
fg=nd.binary_opening(nd.binary_fill_holes(fg) & ~((d)&(fg==0)),iterations=1).astype(np.uint8)
hsv=cv2.cvtColor(a,cv2.COLOR_BGR2HSV).astype(int);H,S,V=hsv[...,0],hsv[...,1],hsv[...,2]
yy,xx=np.mgrid[:h,:w]
# cheveux : roux sature, partie haute
hair=((H<10)|(H>172))&(S>150)&(V>60)&(yy<165)&(fg>0)
face=((xx-164)/103.)**2+((yy-183)/ (92.))**2<1   # visage approx
hair&=~(((xx-164)/92.)**2+((yy-190)/ (92.))**2<1)
hair=nd.binary_closing(hair,iterations=4);l,n=nd.label(hair);s=nd.sum(hair,l,range(n+1));hair=np.isin(l,np.where(s>400)[0])&(l>0)
hairA=nd.binary_dilation(hair,iterations=3)&(fg>0)&~(((xx-164)/91.)**2+((yy-190)/ (91.))**2<1)
v=a.copy();v[hairA]=(255,0,255);v[fg==0]=(0,200,0)
cv2.imwrite('v2.jpg',np.hstack([v,a]));np.savez('m.npz',fg=fg,hair=hairA)
