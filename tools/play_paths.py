# Sidewalk network and street centre lines for play/, from OpenStreetMap (ODbL). python3 -I tools/play_paths.py <nyc_ground.json> -> play/data/paths.json
import json,sys,os,gzip,math,numpy as np
from pyproj import Transformer
HERE=os.path.dirname(os.path.abspath(__file__));D=os.path.join(HERE,'../play/data/')
FT=0.3048006096;tr=Transformer.from_crs(4326,2263,always_xy=True);OX,OY=tr.transform(-74.0092,40.7105)
def ll(lon,lat):x,y=tr.transform(lon,lat);return ((x-OX)*FT,-(y-OY)*FT)
gr=json.load(open(sys.argv[1]))['elements'];M=json.load(open(D+'world.json'));W,H,Q=M['mask'];X0,Z0,X1,Z1=M['rect']
b=np.frombuffer(gzip.decompress(open(D+'masks.bin','rb').read()),'u1');ws=(np.cumsum(b[:W*H].reshape(H,W),1,dtype='u4')&255).astype('f4')/28-1
def wd(x,z):
    i,j=int((x-X0)*Q),int((z-Z0)*Q);return ws[j,i] if 0<=i<W and 0<=j<H else -1
nodes={};N=[];E=[]
def fix(x,z,r=.8):
    if wd(x,z)>=r:return x,z
    for k in range(400):
        a=k*2.4;R=.18*math.sqrt(k);p=(x+math.cos(a)*R,z+math.sin(a)*R)
        if wd(*p)>=r:return p
    return None
def node(x,z):
    k=(round(x*2),round(z*2))
    if k not in nodes:
        p=fix(x,z)
        if p is None:nodes[k]=-1
        else:nodes[k]=len(N);N.append(p)
    return nodes[k]
for e in gr:
    t=e.get('tags',{})
    if e['type']!='way' or t.get('highway') not in('footway','pedestrian','path','living_street') or t.get('bridge')=='yes' or t.get('level','0') not in('0',) or t.get('area')=='yes':continue
    pts=[ll(g['lon'],g['lat']) for g in e['geometry']];cr=1 if t.get('footway')=='crossing' else 0;q=[pts[0]]
    for a,c in zip(pts,pts[1:]):
        L=math.dist(a,c);n=max(1,int(L//9));q+=[(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n) for i in range(1,n+1)]
    for a,c in zip(q,q[1:]):
        if not(X0+4<a[0]<X1-4 and Z0+4<a[1]<Z1-4 and X0+4<c[0]<X1-4 and Z0+4<c[1]<Z1-4):continue
        i,j=node(*a),node(*c)
        if i<0 or j<0 or i==j:continue
        A,B=N[i],N[j]
        if all(wd(A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f)>.35 for f in np.linspace(0,1,9)):E.append((i,j,cr))
adj={}
for i,j,c in E:adj.setdefault(i,set()).add(j);adj.setdefault(j,set()).add(i)
seen={};best=[]
for s in adj:
    if s in seen:continue
    st=[s];comp=[]
    seen[s]=1
    while st:
        u=st.pop();comp.append(u)
        for v in adj[u]:
            if v not in seen:seen[v]=1;st.append(v)
    if len(comp)>len(best):best=comp
ren={u:i for i,u in enumerate(best)};nn=[[round(N[u][0],1),round(N[u][1],1)] for u in best];ee=sorted({(min(ren[i],ren[j]),max(ren[i],ren[j]),c) for i,j,c in E if i in ren and j in ren})
want=['Stone Street','Front Street','Fulton Street','Peck Slip','Water Street','South Street','Pearl Street','Beekman Street','Hanover Square','Coenties Slip','Mill Lane','Wall Street','John Street','Old Slip','Maiden Lane','Broad Street','William Street'];st={}
for e in gr:
    t=e.get('tags',{})
    if e['type']=='way' and t.get('name') in want and t.get('highway') and t['highway']!='footway':
        c=[[round(v,1) for v in ll(g['lon'],g['lat'])] for g in e['geometry']]
        if any(X0<x<X1 and Z0<z<Z1 for x,z in c):st.setdefault(t['name'],[]).append(c)
json.dump(dict(n=nn,e=ee,streets=st),open(D+'paths.json','w'),separators=(',',':'));print('nodes',len(nn),'edges',len(ee),'components',len(adj),'kB',os.path.getsize(D+'paths.json')//1024)
print('stone',st['Stone Street'][-3:]);print('mill',st['Mill Lane'])
