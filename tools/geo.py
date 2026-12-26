"""Bake district polygons -> compact triangulated binaries for the country map and each state."""
import json,csv,re,difflib,os,struct,math
import numpy as np, triangle as tr
from shapely.geometry import shape,Polygon,MultiPolygon,Point
from shapely.ops import unary_union,polylabel
from shapely.strtree import STRtree
from pyproj import Transformer
P='+proj=lcc +lat_1=12.472944 +lat_2=35.172806 +lat_0=24 +lon_0=80 +units=m +ellps=WGS84'
T=Transformer.from_crs('EPSG:4326',P,always_xy=True)
D='dl/geo/'; OUT='public/geo/'; os.makedirs(OUT+'states',exist_ok=True)
ID={'Andhra Pradesh':'ap','Arunachal Pradesh':'ar','Assam':'as','Bihar':'br','Chhattisgarh':'cg','Goa':'ga','Gujarat':'gj','Haryana':'hr','Himachal Pradesh':'hp','Jharkhand':'jh','Karnataka':'ka','Kerala':'kl','Madhya Pradesh':'mp','Maharashtra':'mh','Manipur':'mn','Meghalaya':'ml','Mizoram':'mz','Nagaland':'nl','Odisha':'od','Punjab':'pb','Rajasthan':'rj','Sikkim':'sk','Tamil Nadu':'tn','Telangana':'tg','Tripura':'tr','Uttar Pradesh':'up','Uttarakhand':'uk','West Bengal':'wb','Andaman and Nicobar Islands':'an','Chandigarh':'ch','Dadra and Nagar Haveli and Daman and Diu':'dn','Delhi':'dl','Jammu and Kashmir':'jk','Ladakh':'la','Lakshadweep':'ld','Puducherry':'py'}
RENAME={('Sikkim','North'):'Mangan (North Sikkim)',('Sikkim','East'):'Gangtok (East Sikkim)',('Sikkim','South'):'Namchi (South Sikkim)',('Sikkim','West'):'Gyalshing (West Sikkim)',
 ('Andaman and Nicobar Islands','North  & Middle Andaman'):'North and Middle Andaman',('Goa','North Goa'):'North Goa',
 ('Maharashtra','Aurangabad'):'Chhatrapati Sambhajinagar (Aurangabad)',('Maharashtra','Osmanabad'):'Dharashiv (Osmanabad)',('Maharashtra','Ahmednagar'):'Ahilyanagar (Ahmednagar)',
 ('Madhya Pradesh','Hoshangabad'):'Narmadapuram (Hoshangabad)',('Telangana','Warangal Rural'):'Warangal',('Telangana','Warangal Urban'):'Hanumakonda',('Telangana','Komaram Bheem'):'Kumuram Bheem Asifabad',('Assam','Karimganj'):'Sribhumi (Karimganj)',('Chhattisgarh','Bametara'):'Bemetara',('Chhattisgarh','Uttar Bastar Kanker'):'Kanker',('Chhattisgarh','Dakshin Bastar Dantewada'):'Dantewada',('Jammu and Kashmir','Punch'):'Poonch',('Arunachal Pradesh','Upper Dibang Valley'):'Dibang Valley',('Karnataka','Ramanagara'):'Bengaluru South (Ramanagara)'}
nz=lambda s: re.sub(r'[^a-z]','',s.lower().replace(' and ',' ').replace('&',''))
cen={c['District code'].zfill(3):c for c in csv.DictReader(open('dl/census.csv'))}
SM={'Odisha':'ORISSA','Puducherry':'PONDICHERRY','Delhi':'NCT OF DELHI','Ladakh':'JAMMU AND KASHMIR','Telangana':'ANDHRA PRADESH'}
odop={};cur=None
for l in open('odop.txt'):
    l=l.strip()
    if l[:1]=='#': cur=l[1:];odop[cur]={}
    elif l: a,b=l.split('|');odop[cur][a]=[x.strip() for x in b.split(';')]
def load(f): 
    out=[]
    for x in json.load(open(D+f))['features']:
        g=shape(x['geometry']); g=g if g.is_valid else g.buffer(0); out.append((x['properties'],g))
    return out
def proj(g):
    def rg(r): a=np.array(r.coords); x,y=T.transform(a[:,0],a[:,1]); return np.stack([x,y],1)/1e5
    ps=g.geoms if g.geom_type in('MultiPolygon','GeometryCollection') else [g]
    out=[]
    for p in ps:
        if p.geom_type!='Polygon' or p.is_empty: continue
        out.append([rg(p.exterior)]+[rg(i) for i in p.interiors])
    return out
country=load('country.geojson');clean=load('clean.geojson');fine=load('fine.geojson')
key=lambda p:(p['s'],p['d'],p['c'])
# ---- 2011 parents + census
C=[(p,g) for p,g in [({'c':str(x['properties']['censuscode']).zfill(3),'d':x['properties']['district']},shape(x['geometry']).buffer(0)) for x in json.load(open('dl/ht/india/district/india_2011_district.json'))['features']]]
import warnings;warnings.filterwarnings('ignore')
C=[(p,g.simplify(.002)) for p,g in C]; tree=STRtree([g for _,g in C])
k2=lambda g: g.area*111.32**2*math.cos(math.radians(g.centroid.y))
def true_area(g): # km2, spherical
    a=0
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        for i,r in enumerate([p.exterior,*p.interiors]):
            c=np.radians(np.array(r.coords)); s=np.sum((c[1:,0]-c[:-1,0])*(2+np.sin(c[1:,1])+np.sin(c[:-1,1]))); a+=(abs(s)*6371.0072**2/2)*(1 if i==0 else -1)
    return a
A11={p['c']:0 for p,_ in C}
for p,g in C: A11[p['c']]+=true_area(g)
info={};unm=[]
for p,g in clean:
    s,d,c=key(p); nm=RENAME.get((s,d),d); nm=nm.replace('  ',' ')
    r={'n':nm,'a':round(true_area(g))}
    # odop
    pool=odop[s]; cand={nz(k):k for k in pool}; q=nz(d); base=nz(nm.split(' (')[0])
    hit=cand.get(q) or cand.get(base) or next((cand[x] for x in difflib.get_close_matches(q,cand,1,.8)),None)
    if not hit: hit={'Uttar Bastar Kanker':'Kanker','Dakshin Bastar Dantewada':'Dantewada','Punch':'Poonch'}.get(d)
    if not hit and s=='Arunachal Pradesh' and d=='Upper Dibang Valley': hit='Dibang Valley'
    if hit: r['o']=pool[hit]
    else: unm.append((s,d))
    # census
    names={nz(v['District name']):k for k,v in cen.items() if v['State name']==SM.get(s,s.upper()) or (s.startswith('Dadra') and v['State name'] in('DADRA AND NAGAR HAVELI','DAMAN AND DIU')) }
    code=names.get(q) or (c if c in cen and int(c)>0 and int(c)<=640 else None)
    if not code:
        m=difflib.get_close_matches(q,names,1,.88); code=names[m[0]] if m else None
    if s=='Ladakh': code={'Leh':'003','Kargil':'004'}[d]
    if s=='Telangana' and d=='Warangal Urban': code=None
    gg=g.simplify(.002).buffer(0)
    ov=sorted(((gg.intersection(C[i][1]).area,C[i][0]) for i in tree.query(gg)),key=lambda t:-t[0])
    if d in('Muzaffarabad','Mirpur'): r['x']=1
    elif code: 
        r['cc']=code
        if s!='Ladakh' and r['a']<.86*A11.get(code,r['a']): r['w']=1 # figures cover the larger 2011 district
    else:
        r['cc']=ov[0][1]['c']; r['p']=cen[ov[0][1]['c']]['District name'] # parent
    if 'cc' in r:
        v=cen[r['cc']]; f=lambda k:int(v[k] or 0); pop=f('Population')
        r['c']=[pop,round(pop/max(A11.get(r['cc'],r['a']),1)),round(1000*f('Female')/f('Male')),round(100*f('Literate')/pop,1),round(100*f('SC')/pop,1),round(100*f('ST')/pop,1),round(100*f('Urban_Households')/f('Households'),1)]
        del r['cc']
    info[key(p)]=r
print('no ODOP match',unm)
print('new',[(k[0],k[1],v['p']) for k,v in info.items() if 'p' in v])
print('shrunk',[(k[0],k[1]) for k,v in info.items() if 'w' in v])
# ---- state level census
agg={}
S11={}
for p,g in clean:
    pass
TG={'532','533','534','535','536','537','538','539','540','541'}
rev={v:k for k,v in SM.items() if k not in('Ladakh','Telangana')}
for c,v in cen.items():
    s=rev.get(v['State name']) or v['State name'].title().replace(' And ',' and ')
    if c in TG: s='Telangana'
    if c in('003','004'): s='Ladakh'
    if s in('Dadra and Nagar Haveli','Daman and Diu'): s='Dadra and Nagar Haveli and Daman and Diu'
    a=agg.setdefault(s,[0]*6)
    for i,k in enumerate(['Population','Male','Female','SC','ST','Hindus']): a[i]+=int(v[k] or 0)
R={}
for s,a in agg.items(): R[ID[s]]={'pop':a[0],'sr':round(1000*a[2]/a[1]),'sc':round(100*a[3]/a[0],1),'st':round(100*a[4]/a[0],1)}
json.dump(R,open('statecensus.json','w'),indent=0); print(R)
KN=1
# ---- triangulation
def triang(polys,area):
    """polys: list of [ext,hole..] -> pts, rings[(start,n)], tris"""
    V=[];rings=[];Ts=[];segsall=[]
    base=0
    for p in polys:
        v=[];seg=[];holes=[]
        for i,r in enumerate(p):
            r=r[:-1] if np.allclose(r[0],r[-1]) else r
            sg=np.sum(r[:,0]*np.roll(r[:,1],-1)-np.roll(r[:,0],-1)*r[:,1])
            if (sg<0)==(i==0): r=r[::-1]
            n=len(r);b=len(v)
            if n<3: continue
            v+=r.tolist();seg+=[(b+k,b+(k+1)%n) for k in range(n)];rings.append((base+b,n))
            if i>0: q=Polygon(r).buffer(0).representative_point();holes.append((q.x,q.y))
        if len(v)<3: continue
        dct={'vertices':np.array(v),'segments':np.array(seg)}
        if holes: dct['holes']=np.array(holes)
        t=tr.triangulate(dct,f'pYYq15a{area:.6f}')
        vv=t['vertices'];
        if len(vv)<len(v) : raise Exception('lost')
        V.append((np.array(v),vv[len(v):]));Ts.append(t['triangles'].copy())
        base+=len(v)
    # layout: all ring points first, then interior points
    nb=sum(len(a) for a,_ in V);pts=np.concatenate([a for a,_ in V]+[b for _,b in V if len(b)]);tris=[];b0=0;i0=nb
    for (a,b),t in zip(V,Ts):
        n=len(a);t=np.where(t<n,t+b0,t-n+i0);tris.append(t);b0+=n;i0+=len(b)
    t=np.concatenate(tris)
    # ccw
    A=pts[t[:,0]];B=pts[t[:,1]];Cc=pts[t[:,2]];cr=(B[:,0]-A[:,0])*(Cc[:,1]-A[:,1])-(B[:,1]-A[:,1])*(Cc[:,0]-A[:,0]);t[cr<0]=t[cr<0][:,::-1]
    return pts,rings,t,nb
def edgekey(a,b): 
    a=(round(a[0]*2e4),round(a[1]*2e4));b=(round(b[0]*2e4),round(b[1]*2e4)); return (a,b) if a<b else (b,a)
def write(fn,items,area,scale):
    """items: [(groupId, polys)] ; bin: u32 nPts,nRings,nTris,nDist | i16 xy | rings(u32 start,u16 n,u16 d) | u8 edgeflag per pt | u16 d per pt | u32 tris"""
    pts=[];rings=[];tris=[];dist=[];o=0;E={}
    for di,(gid,polys) in enumerate(items):
        p,r,t,nb=triang(polys,area); pts.append(p);tris.append(t+o);dist.append(np.full(len(p),di,np.uint16))
        for s,n in r:
            rings.append((s+o,n,di))
            for k in range(n): E.setdefault(edgekey(p[s+k],p[s+(k+1)%n]),[]).append(gid)
        o+=len(p)
    pts=np.concatenate(pts);tris=np.concatenate(tris).astype(np.uint32);dist=np.concatenate(dist);flag=np.zeros(len(pts),np.uint8)
    for s,n,d in rings:
        for k in range(n):
            e=E[edgekey(pts[s+k],pts[s+(k+1)%n])]; flag[s+k]=0 if len(e)>1 and e.count(items[d][0])>1 else 1
    q=np.round(pts*scale).astype(np.int16)
    pad=lambda b:b+b'\0'*(-len(b)%4)
    with open(fn,'wb') as f:
        f.write(struct.pack('<4I',len(pts),len(rings),len(tris),len(items)))
        f.write(pad(q.tobytes()));f.write(b''.join(struct.pack('<IHH',s,n,d) for s,n,d in rings))
        f.write(pad(flag.tobytes()));f.write(pad(dist.tobytes()));f.write(tris.tobytes())
    return len(pts),len(tris),os.path.getsize(fn)
def center(polys):
    big=max((Polygon(p[0]).buffer(0) for p in polys),key=lambda q:q.area)
    if big.geom_type!='Polygon': big=max(big.geoms,key=lambda q:q.area)
    c=polylabel(big,.02*math.sqrt(big.area)); return [round(c.x,3),round(c.y,3)]
def bbox(polys): a=np.concatenate([p[0] for p in polys]);return [round(float(v),3) for v in (*a.min(0),*a.max(0))]
ISL=[('Kavaratti',72.64,10.57),('Agatti',72.19,10.86),('Minicoy',73.05,8.28),('Andrott',73.68,10.81),('Kalpeni',73.65,10.08),('Kadmat',72.78,11.22),('Amini',72.73,11.12),('Chetlat',72.71,11.69),('Kiltan',73.00,11.48),('Bitra',72.17,11.60),('Bangaram',72.29,10.94),('Suheli Par',72.28,10.08)]
def islands(polys):
    g={}
    for p in polys:
        c=p[0].mean(0);b=min(ISL,key=lambda i:np.hypot(*(np.array(T.transform(i[1],i[2]))/1e5-c)));g.setdefault(b[0],[]).append(p)
    return g
states=sorted(ID,key=lambda s:ID[s]);SI={s:i for i,s in enumerate(states)}
items=[];meta=[]
for p,g in sorted(country,key=lambda t:SI[t[0]['s']]):
    po=proj(g)
    if p['s']=='Lakshadweep':
        q=[]
        for n,ps in islands(proj(next(gg for pp,gg in clean if pp['s']=='Lakshadweep'))).items():
            c=np.concatenate([x[0] for x in ps]).mean(0);ps=[[ (r-c)*3.2+c for r in x] for x in ps if Polygon(x[0]).area>1e-6];q+=ps
        po=q
    items.append((p['s'],po));meta.append([SI[p['s']],*center(po),*bbox(po)])
print('country',write(OUT+'country.bin',items,.022,1500))
names=[info[key(p)] for p,g in sorted(country,key=lambda t:SI[t[0]['s']])]
st=[]
for s in states:
    idx=[i for i,(q,_) in enumerate(items) if q==s];bb=np.array([meta[i][3:] for i in idx])
    allp=unary_union([Polygon(x[0]).buffer(.002) for i in idx for x in items[i][1]]);big=allp if allp.geom_type=='Polygon' else max(allp.geoms,key=lambda q:q.area)
    lb=polylabel(big,.02);st.append({'id':ID[s],'n':{'Kerala':'Keralam'}.get(s,s),'d':[idx[0],idx[-1]+1],'l':[round(lb.x,3),round(lb.y,3)],'b':[*map(float,bb[:,:2].min(0)),*map(float,bb[:,2:].max(0))],'r':round(lb.distance(big.exterior),3)})
json.dump({'q':1500,'states':st,'d':[{'n':names[i]['n'],'m':meta[i]} for i in range(len(names))]},open(OUT+'country.json','w'),separators=(',',':'),ensure_ascii=False)
# ---- per state
FINE={'Chandigarh','Delhi','Goa','Puducherry','Dadra and Nagar Haveli and Daman and Diu','Lakshadweep','Sikkim','Andaman and Nicobar Islands','Tripura'}
for s in states:
    src=fine if s in FINE else clean; L=[(info[key(p)],proj(g)) for p,g in src if p['s']==s]
    split=s in('Puducherry','Dadra and Nagar Haveli and Daman and Diu')
    if s=='Lakshadweep':
        base=L[0][0];L=[({'n':n,'i':1,'o':['Coconut products']},ps) for n,ps in islands(L[0][1]).items()]
    L.sort(key=lambda t:-sum(Polygon(p[0]).area for p in t[1])); 
    X=[]
    if split:
        # bring far-apart enclaves together; every piece keeps its own scale
        slots={'Puducherry':{'Puducherry':(-3.1,.6,6.2),'Karaikal':(3.2,1.9,4.2),'Yanam':(3.4,-2.6,3.6),'Mahe':(-2.6,-4.6,2.4)},'Dadra and Nagar Haveli and Daman and Diu':{'Dadra & Nagar Haveli':(-2.9,.4,6.4),'Daman':(3.2,2.4,4.2),'Diu':(3.2,-2.6,4.4)}}[s]
        for inf,ps in L:
            b=bbox(ps);x,y,z=slots[inf['n']];k=z/max(b[2]-b[0],b[3]-b[1]);X.append([k,(b[0]+b[2])/2,(b[1]+b[3])/2,x,y])
    elif s=='Lakshadweep':
        ab=bbox([p for _,ps in L for p in ps]);k=11/max(ab[2]-ab[0],ab[3]-ab[1]);cx,cy=(ab[0]+ab[2])/2,(ab[1]+ab[3])/2
        for inf,ps in L:
            b=bbox(ps);px,py=(b[0]+b[2])/2,(b[1]+b[3])/2;X.append([min(k*4.2,1.7/max(b[2]-b[0],b[3]-b[1])),px,py,(px-cx)*k*1.15,(py-cy)*k])
    else:
        ab=bbox([p for _,ps in L for p in ps]);w,h=ab[2]-ab[0],ab[3]-ab[1];k=min(13/w,11.5/h);X=[[k,(ab[0]+ab[2])/2,(ab[1]+ab[3])/2,0,0]]*len(L)
    its=[]
    for (inf,ps),(k,cx,cy,ox,oy) in zip(L,X):
        ps=[[ (r-[cx,cy])*k+[ox,oy] for r in p] for p in ps]
        ps=[p for p in ps if Polygon(p[0]).area>(.0006 if s!='Lakshadweep' else .002)] or ps
        its.append((s,ps))
    r=write(OUT+f'states/{ID[s]}.bin',its,.028,4000)
    one=len({tuple(x) for x in X})==1
    json.dump({'q':4000,'x':[[round(v,5) for v in x] for x in (X[:1] if one else X)],'d':[{**inf,'l':center(ps),'b':bbox(ps)} for (inf,_),(_,ps) in zip(L,its)]},open(OUT+f'states/{ID[s]}.json','w'),separators=(',',':'),ensure_ascii=False)
    print(ID[s],len(L),r)

# ---- one file per map: the binary travels inside the JSON as base64, so any static host serves it as text
import base64,glob
for j in [OUT+'country.json',*glob.glob(OUT+'states/*.json')]:
    b=j[:-5]+'.bin'; d=json.load(open(j)); d['bin']=base64.b64encode(open(b,'rb').read()).decode(); json.dump(d,open(j,'w'),separators=(',',':'),ensure_ascii=False); os.remove(b)
