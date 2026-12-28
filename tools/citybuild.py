import json,pickle,numpy as np,math,random,struct,mapbox_earcut as ec
from pyproj import Transformer
from shapely.geometry import shape,Polygon,MultiPolygon,LineString,Point,box
from shapely.ops import unary_union,polygonize,transform
from shapely.strtree import STRtree
from shapely import affinity
FT=0.3048006096;tr=Transformer.from_crs(4326,2263,always_xy=True);OX,OY=tr.transform(-74.0092,40.7105)
def ll(lon,lat): x,y=tr.transform(lon,lat);return ((np.asarray(x)-OX)*FT,-(np.asarray(y)-OY)*FT)   # -> x, z (north=-z)
def G(g): return transform(lambda x,y,z=None:ll(x,y),shape(g) if isinstance(g,dict) else g).buffer(0)
rnd=random.Random(7)
fp={}
for f in json.load(open('data/nyc.geojson'))['features']:
    if f['properties'].get('bin'): fp[f['properties']['bin']]=(G(f['geometry']),float(f['properties'].get('height_roof') or 0)*FT,int(f['properties'].get('construction_year') or 0))
B=pickle.load(open('data/buildings.pkl','rb'));osm=json.load(open('data/nyc_osm.json'))['elements']
fx0,fz1=ll(-74.0205,40.6995);fx1,fz0=ll(-73.9900,40.7235)
P=[];N=[];U=[];M=[]     # positions, normals, (u,v,w), (style,seed,height,flag)
items={'tank':[],'hvac':[],'bulk':[]};info=[]
GLASS={'1088469','1087239','1089771','1090115','1090562','1090832','1088795','1091905','1089698'}
def quad(a,b,c,d,n,uv,m):
    P.extend([a,b,c,a,c,d]);N.extend([n]*6);U.extend([uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]]);M.extend([m]*6)
def style(h,y,b):
    if b in GLASS:return 0
    if b=='1087485':return 6
    r=rnd.random()
    if y==0:y=1920 if h<45 else (1975 if r<.4 else 2010)
    if y>=1996:return 0 if (h>40 and r<.68) else 5
    if y>=1948:return 3 if h>28 else 4
    if h>48:return 1
    if h>13:return 2
    return 4
def poly_tris(ext,holes,y,m,flag=1,ny=1):
    pts=np.vstack([ext]+holes).astype('f8');ends=np.cumsum([len(ext)]+[len(h) for h in holes]).astype('u4')
    t=ec.triangulate_float64(pts,ends).reshape(-1,3)
    for a,b,c in t:
        A,Bq,C=pts[a],pts[b],pts[c]
        if (Bq[0]-A[0])*(C[1]-A[1])-(Bq[1]-A[1])*(C[0]-A[0])>0:Bq,C=C,Bq
        for q in(A,Bq,C):P.append((q[0],y,q[1]));N.append((0,1,0));U.append((q[0],q[1],-1));M.append(m)
def cornice(a,b,y,n,m,out,hgt,drop):
    # projecting cornice/parapet along a top edge from a->b (x,z), outward normal n
    o=(n[0]*out,n[2]*out);i=(-n[0]*.35,-n[2]*.35);t=y+hgt;l=math.hypot(b[0]-a[0],b[1]-a[1]);f=(-2,)
    A=(a[0]+o[0],a[1]+o[1]);Bq=(b[0]+o[0],b[1]+o[1]);C=(a[0]+i[0],a[1]+i[1]);D=(b[0]+i[0],b[1]+i[1]);uv=[(0,0,-2),(l,0,-2),(l,1,-2),(0,1,-2)]
    quad((A[0],y-drop,A[1]),(Bq[0],y-drop,Bq[1]),(Bq[0],t,Bq[1]),(A[0],t,A[1]),n,uv,m)
    quad((A[0],t,A[1]),(Bq[0],t,Bq[1]),(D[0],t,D[1]),(C[0],t,C[1]),(0,1,0),uv,m)
    quad((D[0],y,D[1]),(C[0],y,C[1]),(C[0],t,C[1]),(D[0],t,D[1]),(-n[0],0,-n[2]),uv,m)
    if out>.02:quad((a[0],y-drop,a[1]),(b[0],y-drop,b[1]),(Bq[0],y-drop,Bq[1]),(A[0],y-drop,A[1]),(0,-1,0),uv,m)
def extrude(poly,y0,y1,m,st,par=True):
    for p in (poly.geoms if isinstance(poly,MultiPolygon) else [poly]):
        if p.is_empty or p.area<4:continue
        p=p.simplify(.15);from shapely.geometry.polygon import orient
        p=orient(p,-1.)   # clockwise in x,z
        for r in [p.exterior]+list(p.interiors):
            c=list(r.coords)
            for a,b in zip(c[:-1],c[1:]):
                l=math.hypot(b[0]-a[0],b[1]-a[1])
                if l<.05:continue
                n=((b[1]-a[1])/l*-1,0,(b[0]-a[0])/l)
                n=(-n[0],0,-n[2]) if p.buffer(.01).contains(Point((a[0]+b[0])/2+n[0]*.3,(a[1]+b[1])/2+n[2]*.3)) else n
                # order so that (u axis = up x n)
                if (b[0]-a[0])*n[2]-(b[1]-a[1])*n[0]<0:a,b=b,a
                quad((a[0],y0,a[1]),(b[0],y0,b[1]),(b[0],y1,b[1]),(a[0],y1,a[1]),n,[(0,y0,l),(l,y0,l),(l,y1,l),(0,y1,l)],m)
                if par:cornice(a,b,y1,n,m,*(( .45,1.0,.9) if st in(1,2,4) else (.0,1.1,0)))
        poly_tris(np.array(p.exterior.coords[:-1]),[np.array(h.coords[:-1]) for h in p.interiors],y1,m)
def rooftop(poly,y,st,h):
    a=poly.area
    if a<60:return
    x0,z0,x1,z1=poly.bounds
    def spot(mg):
        q=poly.buffer(-mg)
        if q.is_empty:return None
        for _ in range(30):
            p=(rnd.uniform(x0,x1),rnd.uniform(z0,z1))
            if q.contains(Point(p)):return p
    ang=0
    c=list(poly.exterior.coords);L=max(zip(c[:-1],c[1:]),key=lambda e:math.dist(*e));ang=math.atan2(-(L[1][1]-L[0][1]),L[1][0]-L[0][0])
    if st in(1,2,5,4) and h>16 and rnd.random()<(.62 if h<110 else .25):
        s=spot(3.2)
        if s:items['tank'].append([round(s[0],2),round(y,2),round(s[1],2),round(ang,2),round(rnd.uniform(.85,1.2),2)])
    for _ in range(min(7,int(a/170)+(rnd.random()<.7))):
        s=spot(2.2)
        if s:items['hvac'].append([round(s[0],2),round(y,2),round(s[1],2),round(ang,2),round(rnd.uniform(.7,1.5),2)])
    if a>110:
        s=spot(3)
        if s:items['bulk'].append([round(s[0],2),round(y,2),round(s[1],2),round(ang,2),round(rnd.uniform(.8,1.3),2)])
have=set();parts=[]
for e in osm:
    t=e['tags']
    if 'building:part' in t and e['type']=='way' and len(e.get('geometry',[]))>3:
        try:
            p=Polygon([ll(g['lon'],g['lat']) for g in e['geometry']]).buffer(0)
            num=lambda k,d=0:float(str(t.get(k,d)).split()[0].replace('m','').replace("'",'')) 
            hh=num('height') or num('building:levels')*3.6
            parts.append((p,num('min_height') or num('building:min_level')*3.6,hh,t))
        except Exception:pass
pt=STRtree([p[0] for p in parts])
def seedof(b):return (int(b or 0)*7919%1000)/1000
for d in B:
    b=d['bin'];allr=[r[0] for r in d['W']+d['R']]
    if not allr:continue
    c=np.vstack(allr);cx,cz=c[:,0].mean(),c[:,2].mean();inb=fx0+8<cx<fx1-8 and fz0+8<cz<fz1-8
    if b and inb and b not in fp and len(b)==7 and not b.endswith('000000'):continue        # demolished since 2014
    if b in('1088469',):continue   # One WTC is hand modeled
    z=d['z'];h=float(c[:,1].max()-z);f=fp.get(b);y=f[2] if f else 0
    if f and f[1]>h*1.35+8 and f[1]>30:continue   # replaced by something much taller: use footprint route
    have.add(b);st=style(h,y,b);m=(st,seedof(b),h,0);info.append((b,round(float(cx),1),round(float(cz),1),round(float(h),1),y,st))
    # top edges for cornices
    for rings in d['W']:
        r=rings[0].astype('f8');
        if len(r)<3:continue
        n=np.zeros(3)
        for i in range(len(r)):
            a,q=r[i],r[(i+1)%len(r)];n+=np.cross(a,q)
        l=np.linalg.norm(n)
        if l<1e-6:continue
        n/=l
        if abs(n[1])>.3:   # sloped: treat as roof-like slope
            pass
        ux=np.array([n[2],0,-n[0]]);ul=np.linalg.norm(ux)
        if ul<1e-6:continue
        ux/=ul;up=np.cross(n,ux);pu=r@ux;pv=r@up;u0=pu.min();w=pu.max()-u0
        ends=np.array([len(r)],'u4')
        T=ec.triangulate_float64(np.column_stack([pu-u0,pv]),ends).reshape(-1,3)
        for t in T:
            A,Bq,C=(r[k] for k in t)
            if np.dot(np.cross(Bq-A,C-A),n)<0:t=t[::-1]
            for k in t:P.append((r[k][0],r[k][1]-z,r[k][2]));N.append(tuple(n));U.append((pu[k]-u0,r[k][1]-z,w));M.append(m)
        top=r[:,1].max()
        for i in range(len(r)):
            a,q=r[i],r[(i+1)%len(r)]
            if abs(a[1]-top)<.05 and abs(q[1]-top)<.05 and abs(n[1])<.1:
                L=math.hypot(q[0]-a[0],q[2]-a[2])
                if L>1.2 and top-z>5:
                    A,Bq=(a[0],a[2]),(q[0],q[2])
                    if (Bq[0]-A[0])*ux[0]+(Bq[1]-A[1])*ux[2]<0:A,Bq=Bq,A
                    cornice(A,Bq,top-z,tuple(n),m,*((.5,.95,.9) if st in(1,2) else (.22,.8,.45) if st==4 else (0.,1.1,0.)))
    best=None
    for rings in d['R']:
        r=rings[0].astype('f8')
        if len(r)<3:continue
        n=np.zeros(3)
        for i in range(len(r)):n+=np.cross(r[i],r[(i+1)%len(r)])
        l=np.linalg.norm(n)
        if l<1e-6:continue
        n/=l
        if n[1]<0:n=-n
        hs=[q.astype('f8') for q in rings[1:] if len(q)>2];pts=np.vstack([r]+hs);ends=np.cumsum([len(r)]+[len(q) for q in hs]).astype('u4')
        if n[1]<.05:continue
        for t in ec.triangulate_float64(pts[:,[0,2]],ends).reshape(-1,3):
            A,Bq,C=(pts[k] for k in t)
            if np.dot(np.cross(Bq-A,C-A),n)<0:t=t[::-1]
            for k in t:P.append((pts[k][0],pts[k][1]-z,pts[k][2]));N.append(tuple(n));U.append((pts[k][0],pts[k][2],-1));M.append(m)
        if n[1]>.99:
            pg=Polygon(r[:,[0,2]],[q[:,[0,2]] for q in hs]).buffer(0)
            if pg.geom_type=='Polygon' and pg.area>100:rooftop(pg,r[0,1]-z,st,r[0,1]-z)
new=0
for b,(g,h,y) in fp.items():
    if b in have or b=='1088469' or h<4 or g.is_empty:continue
    st=style(h,y or 2015,b);m=(st,seedof(b),h,0);new+=1
    c=g.centroid;info.append((b,round(c.x,1),round(c.y,1),round(h,1),y,st))
    ps=[parts[i] for i in pt.query(g) if h>55 and parts[i][0].intersection(g).area>.6*parts[i][0].area and parts[i][2]>3]
    cov=unary_union([p[0] for p in ps]).intersection(g).area/g.area if ps else 0
    if cov>.6 and max(p[2] for p in ps)>.75*h:
        for p,a,t,_ in ps:
            if t>a:extrude(p,a,t,m,st)
        top=max(ps,key=lambda q:q[2]);
        if top[0].geom_type=='Polygon':rooftop(top[0],top[2],st,h)
    else:
        extrude(g,0,h,m,st)
        for q in(g.geoms if g.geom_type=='MultiPolygon' else [g]):rooftop(q,h,st,h)
print('new buildings',new,'verts',len(P))
a=lambda x,t:np.asarray(x,t)
open('game/data/city.bin','wb').write(a(P,'<f4').tobytes()+a(N,'<f4').tobytes()+a(U,'<f4').tobytes()+a(M,'<f4').tobytes())
# ---- ground
bb=box(*[float(v) for v in (ll(-74.0215,40.7245)+ll(-73.9880,40.6985))]);bb=box(*bb.bounds)
hyd=unary_union([G(f['geometry']) for f in json.load(open('data/hydro.geojson'))['features']])
gr=json.load(open('data/nyc_ground.json'))['elements']
def way(e):return [ll(g['lon'],g['lat']) for g in e['geometry']]
piers=[Polygon(way(e)).buffer(0) for e in gr if e['type']=='way' and e['tags'].get('man_made')=='pier' and len(e['geometry'])>3 and e['geometry'][0]==e['geometry'][-1]]
land=unary_union([bb.difference(hyd)]+[p for p in piers if p.is_valid]).intersection(bb)
land=unary_union([p for p in (land.geoms if land.geom_type!='Polygon' else [land]) if p.area>150]).simplify(.2)
road=unary_union([G(f['geometry']) for f in json.load(open('data/roadbed.geojson'))['features']]).intersection(land).simplify(.12)
park=unary_union([G(f['geometry']) for f in json.load(open('data/parks.geojson'))['features']]+[Polygon(way(e)).buffer(0) for e in gr if e['type']=='way' and e.get('tags',{}).get('leisure') in('garden',) and len(e['geometry'])>3])
paths=unary_union([LineString(way(e)).buffer(2.0 if e['tags']['highway']!='pedestrian' else 3) for e in gr if e['type']=='way' and e['tags'].get('highway') in('footway','path','cycleway','pedestrian','steps') and len(e['geometry'])>1])
green=park.difference(road.buffer(1.5)).difference(paths).intersection(land).buffer(-.3).buffer(.3).simplify(.15)
sett=unary_union([LineString(way(e)).buffer(7) for e in gr if e['type']=='way' and e['tags'].get('surface') in('sett','cobblestone') and e['tags'].get('highway') not in('footway',) and len(e['geometry'])>1]).intersection(road.buffer(.5))
ped=unary_union([LineString(way(e)).buffer(4.2) for e in gr if e['type']=='way' and e['tags'].get('surface') in('sett','cobblestone') and len(e['geometry'])>1]).difference(road).intersection(land)
walk=land.difference(road).difference(green)
def tri(g):
    o=[]
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon' or p.area<.3:continue
        rings=[np.array(p.exterior.coords[:-1])]+[np.array(h.coords[:-1]) for h in p.interiors];pts=np.vstack(rings).astype('f8')
        t=ec.triangulate_float64(pts,np.cumsum([len(r) for r in rings]).astype('u4')).reshape(-1,3)
        for a,b,c in t:
            A,Bq,C=pts[a],pts[b],pts[c]
            if (Bq[0]-A[0])*(C[1]-A[1])-(Bq[1]-A[1])*(C[0]-A[0])>0:Bq,C=C,Bq
            o+=[*A,*Bq,*C]
    return np.asarray(o,'<f4')
def edges(g):
    o=[]
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon':continue
        for r in [p.exterior]+list(p.interiors):
            c=list(r.coords)
            for a,b in zip(c[:-1],c[1:]):o+=[a[0],a[1],b[0],b[1]]
    return np.asarray(o,'<f4')
G_={}
buf=b''
def put(n,arr):
    global buf;G_[n]=[len(buf)//4,len(arr)];buf+=arr.tobytes()
put('road',tri(road));put('sett',tri(sett));put('ped',tri(ped));put('walk',tri(walk));put('green',tri(green));put('curb',edges(road));put('shore',edges(land))
# crosswalk bars, lane lines
marks=[];lines=[]
for e in gr:
    if e['type']!='way':continue
    t=e['tags'];c=way(e) if len(e.get('geometry',[]))>1 else None
    if not c:continue
    if t.get('footway')=='crossing' and t.get('crossing:markings')!='no' and t.get('crossing')!='unmarked':
        L=LineString(c).intersection(road)
        for s in (L.geoms if hasattr(L,'geoms') else [L]):
            if s.geom_type!='LineString' or s.length<3:continue
            k=.6
            while k<s.length-.3:
                p,q=s.interpolate(k),s.interpolate(min(k+.1,s.length));dx,dz=q.x-p.x,q.y-p.y;l=math.hypot(dx,dz) or 1
                marks+=[p.x,p.y,-dz/l,dx/l,3.2,.38];k+=1.05
    elif t.get('highway') in('residential','secondary','primary','tertiary','unclassified','trunk') and t.get('surface')!='sett' and t.get('bridge')!='yes':
        s=LineString(c);n=int(t.get('lanes','1').split(';')[0] or 1)
        if n<2:continue
        offs=[(i-(n-2)/2)*3.2 for i in range(n-1)]
        for o in offs:
            k=2.
            while k<s.length-3:
                p,q=s.interpolate(k),s.interpolate(min(k+3,s.length));dx,dz=q.x-p.x,q.y-p.y;l=math.hypot(dx,dz) or 1
                marks+=[(p.x+q.x)/2-dz/l*o,(p.y+q.y)/2+dx/l*o,dx/l,dz/l,3.,.12];k+=9 if t.get('oneway')=='yes' else 9
put('marks',np.asarray(marks,'<f4'))
trees=[]
wh=STRtree([v[0] for v in fp.values()]);fg=[v[0] for v in fp.values()]
for e in gr:
    if e['type']=='node' and e.get('tags',{}).get('natural')=='tree':
        x,z=ll(e['lon'],e['lat']);p=Point(x,z)
        if land.contains(p) and not road.contains(p) and not any(fg[i].contains(p) for i in wh.query(p)):trees+=[x,z,rnd.uniform(.75,1.25),rnd.random()]
put('trees',np.asarray(trees,'<f4'))
open('game/data/ground.bin','wb').write(buf)
json.dump(dict(n=len(P),ground=G_,items=items),open('game/data/city.json','w'));json.dump(info,open('data/info.json','w'),default=float)
print({k:v[1] for k,v in G_.items()},{k:len(v) for k,v in items.items()})
bl=[e for e in gr if e['type']=='way' and e['tags'].get('name')=='Brooklyn Bridge Promenade' or (e['type']=='way' and e['tags'].get('name')=='Brooklyn Bridge')]
for e in bl[:8]:c=way(e);print(e['tags'].get('name'),e['tags'].get('highway'),[tuple(round(float(v)) for v in c[0]),tuple(round(float(v)) for v in c[-1])])
for n in(('stone st',-74.0103,40.7043),('delmonico',-74.0101,40.7049),('oculus',-74.0113,40.7115),('1wtc',-74.0134,40.7127),('bk tower m',-73.99895,40.70768),('bk tower b',-73.99465,40.70444),('fulton/broadway',-74.0092,40.7105),('battery ferry',-74.0131,40.7013)):print(n[0],[round(float(v)) for v in ll(*n[1:])])
