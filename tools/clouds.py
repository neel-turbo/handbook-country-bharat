"""Cloud layer for the globe.
Between about 45 N and 45 S: a real infrared composite (EUMETSAT, via Matt Eason's live cloud maps, 8192x4096).
Towards the poles, where that composite has no data: NASA's Blue Marble cloud map.
usage: clouds.py satellite.jpg nasa_clouds.png out_dir"""
import sys,cv2,numpy as np
sat,nasa,out=sys.argv[1:4]
a=cv2.imread(sat,0).astype('f4')/255; H,W=a.shape
wrap=lambda im,p:np.hstack([im[:,-p:],im,im[:,:p]])
def blur(im,s):
    p=min(int(s*3)+1,im.shape[1]//2); return cv2.GaussianBlur(wrap(im,p),(0,0),s,borderType=cv2.BORDER_REPLICATE)[:,p:-p]
# the ground glows too in infrared: find the level of clear sky around every spot and take it off
s=cv2.resize(a,(512,256),interpolation=cv2.INTER_AREA); p=40
m=cv2.erode(cv2.medianBlur((wrap(s,p)*255).astype('u1'),5),np.ones((9,13),'u1')); base=cv2.GaussianBlur(m.astype('f4')/255,(0,0),7)[:,p:-p]
base=cv2.resize(np.maximum(base,.47),(W,H),interpolation=cv2.INTER_CUBIC)
a=cv2.medianBlur(a,3) # single hot pixels and the drawn coast line
c=np.clip((a-base-.03)/np.maximum(.94-base,.10),0,1)
c=np.clip((c-.07)/.93,0,1)**1.15 # thin haze from cold ground goes
lat=np.linspace(90,-90,H,dtype='f4')[:,None]
n=cv2.imread(nasa); n=cv2.resize(cv2.cvtColor(n,cv2.COLOR_BGR2GRAY),(W,H),interpolation=cv2.INTER_CUBIC).astype('f4')/255
n=np.clip((n-.10)/.80,0,1)
k=np.clip((np.abs(lat)-34)/14,0,1); k=k*k*(3-2*k)
c=c*(1-k)+n*k
c=(np.clip(c,0,1)*255).astype('u1')
def w(name,im,q):
    f=f'{out}/{name}.webp'; cv2.imwrite(f,im,[cv2.IMWRITE_WEBP_QUALITY,q]); import os; print(name,im.shape,os.path.getsize(f)//1024,'KB')
w('earth_clouds',cv2.resize(c,(4096,2048),interpolation=cv2.INTER_AREA),58)
x=lambda l:int(round((l+180)/360*W)); y=lambda l:int(round((90-l)/180*H))
w('india_clouds',cv2.resize(c[y(45):y(-15),x(45):x(105)],(1536,1536),interpolation=cv2.INTER_CUBIC),76)  # 45-105 E, 15 S-45 N
