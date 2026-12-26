"""Reproject NASA rasters to the India LCC map plane (1 unit = 100 km)."""
import cv2,numpy as np,json
from pyproj import Transformer
D='dl/'; A=D+'ea/threejs-earth-main/src/assets/'; S=D+'planets/sanderblue_solar-system-threejs/src/assets/textures/'
OUT='public/tex/'
import os; os.makedirs(OUT,exist_ok=True)
X0,X1,Y0,Y1=-19.,21.,-22.,18.
P='+proj=lcc +lat_1=12.472944 +lat_2=35.172806 +lat_0=24 +lon_0=80 +units=m +ellps=WGS84'
inv=Transformer.from_crs(P,'EPSG:4326',always_xy=True)
def grid(n):
    xs=(np.arange(n)+.5)/n*(X1-X0)+X0; ys=Y1-(np.arange(n)+.5)/n*(Y1-Y0)
    X,Y=np.meshgrid(xs,ys); return inv.transform(X*1e5,Y*1e5)
def warp(im,lon,lat,interp=cv2.INTER_CUBIC):
    h,w=im.shape[:2]
    # crop for speed
    x0=int((55+180)/360*w);x1=int((110+180)/360*w);y0=int((90-45)/180*h);y1=int((90-0)/180*h)
    c=im[y0:y1,x0:x1]
    mx=((lon+180)/360*w-.5-x0).astype(np.float32); my=((90-lat)/180*h-.5-y0).astype(np.float32)
    return cv2.remap(c,mx,my,interp,borderMode=cv2.BORDER_REPLICATE)
N=2048
lon,lat=grid(N)
alb=warp(cv2.imread(A+'Albedo.jpg'),lon,lat)
spec=warp(cv2.imread(S+'earth_ocean_reflectance_10k.jpg',0),lon,lat,cv2.INTER_LINEAR)
bump=warp(cv2.imread(A+'Bump.jpg',0),lon,lat)
night=warp(cv2.imread(A+'night_lights_modified.png',0),lon,lat,cv2.INTER_AREA if False else cv2.INTER_LINEAR)
ocean=(spec>110).astype(np.uint8)
print('ocean frac',ocean.mean(), 'spec hist',np.histogram(spec,8)[0])
# union with polygons: land inside India is always land
g=json.load(open(D+'geo/clean.geojson'));fwd=Transformer.from_crs('EPSG:4326',P,always_xy=True)
ind=np.zeros((N,N),np.uint8)
for f in g['features']:
    G=f['geometry'];ps=G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]
    for p in ps:
        r=np.array(p[0]);x,y=fwd.transform(r[:,0],r[:,1]);x=x/1e5;y=y/1e5
        q=np.stack([(x-X0)/(X1-X0)*N,(Y1-y)/(Y1-Y0)*N],1); cv2.fillPoly(ind,[np.round(q*16).astype(np.int32)],1,cv2.LINE_8,4)
land=((ocean==0)|(ind==1)).astype(np.uint8)
# drop inland specks of "ocean" (lakes keep colour from the photo)
n,lab,st,_=cv2.connectedComponentsWithStats(1-land); 
for i in range(1,n):
    if st[i,4]<1500: land[lab==i]=1
# colour: extend land colour outward so coasts never pick up sea blue
b,gc,r=[alb[...,i].astype(np.int16) for i in range(3)]
sea=(((b>r+6)&(b>gc-4)&(r<90))|(land==0)).astype(np.uint8)
sea=cv2.dilate(sea,np.ones((3,3),np.uint8))
sea[(land==1)&(cv2.distanceTransform(land,cv2.DIST_L2,5)>14)]=0
lab=cv2.distanceTransformWithLabels(sea,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
dist,lb=lab
idx=np.zeros(lb.max()+1,np.int64); zz=np.where(sea.ravel()==0)[0]; idx[lb.ravel()[zz]]=zz
filled=alb.reshape(-1,3)[idx[lb.ravel()]].reshape(alb.shape)
bl=cv2.GaussianBlur(filled,(0,0),5); m=cv2.GaussianBlur((sea*255).astype(np.uint8),(0,0),1.5)[...,None]/255.
col=(filled*(1-m)+bl*m)
# crispness: gentle unsharp + relief detail from the elevation raster
col=col.astype(np.float32); col=np.clip(col*1.55-cv2.GaussianBlur(col,(0,0),2.2)*.55,0,255)
cv2.imwrite(OUT+'land.webp',col.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
# height 1536
H=cv2.resize(bump,(1536,1536),interpolation=cv2.INTER_AREA).astype(np.float32)
lo=np.percentile(H[cv2.resize(land,(1536,1536),interpolation=cv2.INTER_NEAREST)==0],50); print('sea level',lo)
H=np.clip((H-lo)/(255-lo),0,1); H=cv2.GaussianBlur(H,(0,0),.7); H=np.power(H,.72)
Lh=cv2.resize(land*255,(1536,1536),interpolation=cv2.INTER_AREA)/255.; H*=Lh
cv2.imwrite(OUT+'height.png',(H*255+.5).astype(np.uint8))
# masks: R(night) G(land) B(shore glow)
d=cv2.distanceTransform(1-land,cv2.DIST_L2,5)*(X1-X0)/N  # units of 100km
shore=np.exp(-d/.55)
turb=cv2.GaussianBlur(alb[...,1],(0,0),3).astype(np.float32)/255.*(1-land)
shore=np.clip(shore*.75+turb*1.1,0,1); shore[land==1]=1; shore=cv2.GaussianBlur(shore.astype(np.float32),(0,0),2)
night=cv2.GaussianBlur(night,(0,0),.8).astype(np.float32); night=night/255.+cv2.GaussianBlur(night,(0,0),5)/255.*.9
M=np.dstack([shore*255,cv2.GaussianBlur(land*255.,(0,0),.8),np.clip(night,0,1)*255]).astype(np.uint8) # BGR
cv2.imwrite(OUT+'masks.webp',M,[cv2.IMWRITE_WEBP_QUALITY,90])
json.dump({'x0':X0,'x1':X1,'y0':Y0,'y1':Y1},open('extent.json','w'))
pv=np.hstack([cv2.resize(col.astype(np.uint8),(700,700)),cv2.cvtColor(cv2.resize((H*255).astype(np.uint8),(700,700)),cv2.COLOR_GRAY2BGR),cv2.resize(M,(700,700))]); cv2.imwrite('pv.jpg',pv)
