# Builds play/data/traffic.json: the streets cars may use, their real directions, traffic lights and crosswalks.
# python3 tools/play_traffic.py streets.json     Needs pyproj, numpy. Map data (c) OpenStreetMap contributors, ODbL.
# streets.json comes from an Overpass server, for the box 40.7015,-74.0145,40.7110,-73.9975, with "out geom":
#   way[highway~"^(primary|secondary|tertiary|residential|unclassified)(_link)?$"]; node[highway~"^(traffic_signals|crossing|stop)$"]; way[footway=crossing];
import json,sys,os,math,numpy as np,gzip
from pyproj import Transformer
HERE=os.path.dirname(os.path.abspath(__file__));D=os.path.join(HERE,'../play/data/')
FT=0.3048006096;tr=Transformer.from_crs(4326,2263,always_xy=True);OX,OY=tr.transform(-74.0092,40.7105)
def ll(p):x,y=tr.transform(p['lon'],p['lat']);return ((x-OX)*FT,-(y-OY)*FT)
E=json.load(open(sys.argv[1]))['elements'];meta=json.load(open(D+'world.json'));X0,Z0,X1,Z1=meta['rect'];W,H,Q=meta['mask']
b=open(D+'masks.bin','rb').read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
road=np.unpackbits(np.frombuffer(b,'u1')[2*W*H:])[:W*H].reshape(H,W)
def on(x,z):
    i,j=int((x-X0)*Q),int((z-Z0)*Q);return True if i<0 or j<0 or i>=W or j>=H else bool(road[j,i])
CAR={'primary':(3,11),'secondary':(3,11),'tertiary':(2,10),'residential':(1,8),'unclassified':(1,7)}
pos={};segs=[];PAD=70
inside=lambda p:X0-PAD<p[0]<X1+PAD and Z0-PAD<p[1]<Z1+PAD
for e in E:
    t=e['tags']
    if e['type']!='way' or t.get('highway') not in CAR or t.get('access') in('no','private') or t.get('motor_vehicle') in('no','private') or t.get('tunnel')=='yes':continue
    if t.get('bridge')=='yes' and t.get('layer','0')!='0':continue
    ids=e['nodes']
    for i,p in zip(ids,e['geometry']):pos[i]=ll(p)
    ow=t.get('oneway')
    if ow=='-1':ids=ids[::-1];ow='yes'
    n=int((t.get('lanes') or ('1' if ow=='yes' else '2')).split(';')[0]);one=ow=='yes'
    k,v=CAR[t['highway']];lanes=max(1,min(n,3)) if one else max(1,min(n//2,2))
    if not one and n<2:one=False;lanes=1
    run=[]
    for i in ids+[None]:
        if i is not None and inside(pos[i]):run.append(i)
        else:
            if len(run)>1:segs.append((run,one,lanes,v,t.get('name','')))
            run=[]
# split where streets meet
from collections import Counter
use=Counter(i for s in segs for i in set(s[0]));ends=Counter(i for s in segs for i in(s[0][0],s[0][-1]))
parts=[]
for r,one,l,v,nm in segs:
    cur=[r[0]]
    for i in r[1:]:
        cur.append(i)
        if use[i]>1 and i!=r[-1]:parts.append((cur,one,l,v,nm));cur=[i]
    parts.append((cur,one,l,v,nm))
# join pieces of the same street end to end where nothing else meets
ch=True
while ch:
    ch=False;at={}
    for k,p in enumerate(parts):
        at.setdefault(p[0][0],[]).append(k);at.setdefault(p[0][-1],[]).append(k)
    for i,ks in at.items():
        if len(ks)==2 and ks[0]!=ks[1]:
            A,B=parts[ks[0]],parts[ks[1]]
            if A[1:4]!=B[1:4]:continue
            if A[0][-1]!=i:
                if B[0][-1]==i:A,B=B,A
                elif not A[1]:A=(A[0][::-1],)+A[1:]
                else:continue
            if B[0][0]!=i:
                if not B[1]:B=(B[0][::-1],)+B[1:]
                else:continue
            parts=[p for k,p in enumerate(parts) if k not in ks]+[(A[0]+B[0][1:],)+A[1:]];ch=True;break
def bad(pts):  # share of the street that is not on pavement
    n=b=0
    for(a,c)in zip(pts,pts[1:]):
        L=math.dist(a,c)
        for s in np.arange(0,L,1):
            n+=1;b+=not on(a[0]+(c[0]-a[0])*s/L,a[1]+(c[1]-a[1])*s/L)
    return b/max(n,1)
keep=[]
for r,one,l,v,nm in parts:
    pts=[pos[i] for i in r];q=bad(pts);L=sum(map(math.dist,pts,pts[1:]))
    if q>.12 and L>6:print('left out',nm,round(L),'m,',round(q*100),'% off the pavement');continue
    keep.append((r,one,l,v,nm))
# only streets a car can enter and leave again, or that lead out of the area
nid={}
def N(i):return nid.setdefault(i,len(nid))
edges=[]
for r,one,l,v,nm in keep:edges.append((N(r[0]),N(r[-1]),[pos[i] for i in r],l,v,1 if one else 0,r))
sig={e['id']:ll({'lon':e['lon'],'lat':e['lat']}) for e in E if e['type']=='node' and e['tags'].get('highway')=='traffic_signals'}
sig={k:v for k,v in sig.items() if inside(v)}
names=list(nid);xy=[pos[i] for i in names];deg=Counter(x for e in edges for x in e[:2])
# junctions with lights: every junction close to a light
lights=[];owner=[-1]*len(xy)
J=[k for k in range(len(xy)) if deg[k]>=3 and any(math.dist(xy[k],s)<16 for s in sig.values())]
for k in J:
    if owner[k]>=0:continue
    g=[k];owner[k]=len(lights)
    for m in g:
        for q in J:
            if owner[q]<0 and math.dist(xy[m],xy[q])<24:owner[q]=owner[k];g.append(q)
    c=np.mean([xy[q] for q in g],0)
    # main direction = the widest street that arrives here
    best=max(((e[3]*e[4],e) for e in edges if e[0] in g or e[1] in g),key=lambda t:t[0])[1];p=best[2];a,d=(p[0],p[1]) if best[0] in g else (p[-1],p[-2])
    lights.append([round(float(c[0]),1),round(float(c[1]),1),round(math.atan2(d[1]-a[1],d[0]-a[0])%math.pi,3)])
cross=[]
for e in E:
    if e['type']=='way' and e['tags'].get('footway')=='crossing':
        g=[ll(p) for p in e['geometry']];a,c=g[0],g[-1];m=((a[0]+c[0])/2,(a[1]+c[1])/2)
        if not(X0<m[0]<X1 and Z0<m[1]<Z1) or math.dist(a,c)<3 or not on(*m):continue
        k=min(range(len(lights)),key=lambda q:math.dist(lights[q][:2],m)) if lights else -1
        cross.append([round(a[0],1),round(a[1],1),round(c[0],1),round(c[1],1),k if k>=0 and math.dist(lights[k][:2],m)<26 else -1])
out={'nodes':[[round(x,1),round(z,1),owner[k]] for k,(x,z) in enumerate(xy)],'edges':[[e[0],e[1],e[3],e[4],e[5],[round(v,1) for p in e[2] for v in p]] for e in edges],'lights':lights,'cross':cross}
json.dump(out,open(D+'traffic.json','w'),separators=(',',':'))
print(len(xy),'junctions',len(edges),'streets',sum(sum(map(math.dist,e[2],e[2][1:])) for e in edges)//1,'m',len(lights),'lights',len(cross),'crosswalks',os.path.getsize(D+'traffic.json'),'bytes')
