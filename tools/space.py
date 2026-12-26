import cv2,numpy as np,os
D='dl/';A=D+'ea/threejs-earth-main/src/assets/';K=D+'planets/kg/static/textures/';Q=D+'planets/qt_';S=D+'planets/sanderblue_solar-system-threejs/src/assets/textures/'
O='public/tex/'
def w(n,im,q=80): cv2.imwrite(O+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,im.shape,os.path.getsize(O+n+'.webp')//1024,'KB')
r=lambda im,x,y:cv2.resize(im,(x,y),interpolation=cv2.INTER_AREA)
w('earth_day',r(cv2.imread(A+'Albedo.jpg'),4096,2048),82)
n=cv2.imread(A+'night_lights_modified.png',0); n=r(n,4096,2048); w('earth_night',n,75)
w('earth_ocean',r(cv2.imread(S+'earth_ocean_reflectance_10k.jpg',0),2048,1024),75)
w('earth_bump',r(cv2.imread(A+'Bump.jpg',0),2048,1024),86)
g=cv2.imread(A+'Gaia_EDR3_darkened.png'); w('milkyway',r(g,4096,2048),62)
for n,p,x in [('mercury',K+'mercury.jpg',1024),('venus',Q+'venus.jpg',1024),('mars',K+'mars.jpg',1024),('jupiter',K+'jupiter.jpg',2048),('saturn',K+'saturn.jpg',1024),('uranus',K+'uranus.jpg',512),('neptune',K+'neptune.jpg',1024),('moon',K+'moon.jpg',1024),('sun',K+'sun.jpg',1024)]:
    im=cv2.imread(p); w(n,r(im,x,x//2),80)
ring=cv2.imread(K+'saturn-ring.png',-1); print(ring.shape); ring=cv2.resize(ring,(1024,4),interpolation=cv2.INTER_AREA); cv2.imwrite(O+'saturn_ring.png',ring)
fs=['mercury','venus','mars','jupiter','saturn','uranus','neptune','moon','sun','milkyway']
sh=np.vstack([np.hstack([r(cv2.imread(O+f+'.webp'),360,180) for f in fs[i:i+5]]) for i in (0,5)]); cv2.imwrite('sp.jpg',sh)
