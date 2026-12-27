import cv2,numpy as np
U='/mnt/user-data/uploads/'
im=cv2.imread(U+'49a8a7be-image.jpg')
a=im[165:690,135:445]
m=np.full(a.shape[:2],cv2.GC_PR_FGD,np.uint8);g=cv2.cvtColor(a,cv2.COLOR_BGR2HSV)
# flood fill fond depuis les bords
f=a.copy();h,w=a.shape[:2];mk=np.zeros((h+2,w+2),np.uint8)
for y in range(0,h,4):
    for x in(0,w-1):
        if mk[y+1,x+1]==0: cv2.floodFill(f,mk,(x,y),0,(5,5,5),(5,5,5),4|(255<<8)|cv2.FLOODFILL_MASK_ONLY)
for x in range(0,w,4):
    for y in(0,h-1):
        if mk[y+1,x+1]==0: cv2.floodFill(f,mk,(x,y),0,(5,5,5),(5,5,5),4|(255<<8)|cv2.FLOODFILL_MASK_ONLY)
# entre-jambes / bras
fg=(mk[1:-1,1:-1]==0).astype(np.uint8)
cv2.imwrite('doll_m.png',np.hstack([cv2.cvtColor(fg*255,cv2.COLOR_GRAY2BGR),a]))
np.save('doll_fg.npy',fg);cv2.imwrite('doll.png',a)
