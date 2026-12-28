# CityGML -> compact buildings.pkl : list of dict(bin, walls=[ring...], roofs=[(ext,[holes])...]) in local meters
import re,mmap,os,pickle,json,numpy as np
from multiprocessing import Pool
from pyproj import Transformer
F="data/DA_WISE_GMLs/DA12_3D_Buildings_Merged.gml"
FT=0.3048006096
tr=Transformer.from_crs(4326,2263,always_xy=True)
OX,OY=tr.transform(-74.0092,40.7105)   # origin: around Fulton St and Broadway
x0,y0=tr.transform(-74.0215,40.6985);x1,y1=tr.transform(-73.9880,40.7245)
rb=re.compile(rb'<gen:stringAttribute name="BIN">\s*<gen:value>(\d+)')
rs=re.compile(rb'<bldg:(Wall|Roof|Ground)Surface .*?</bldg:\1Surface>',re.S)
rp=re.compile(rb'<gml:Polygon.*?</gml:Polygon>',re.S);rl=re.compile(rb'<gml:posList[^>]*>([^<]+)<')
def work(r):
    a,b=r;out=[]
    with open(F,'rb') as f:
        f.seek(a);s=f.read(b-a)
    parts=s.split(b'<bldg:Building ')[1:]
    for p in parts:
        m=rl.search(p)
        if not m:continue
        c=np.array(m.group(1).split()[:2],float)
        if not(x0<c[0]<x1 and y0<c[1]<y1):continue
        k=rb.search(p);d=dict(bin=k.group(1).decode() if k else '',W=[],R=[])
        zmin=1e9
        for q in rs.finditer(p):
            for pg in rp.finditer(q.group(0)):
                rings=[]
                for l in rl.finditer(pg.group(0)):
                    v=np.array(l.group(1).split(),float).reshape(-1,3)
                    v=np.column_stack([(v[:,0]-OX)*FT,v[:,2]*FT,-(v[:,1]-OY)*FT]).astype('f4')
                    rings.append(v[:-1] if np.allclose(v[0],v[-1]) else v)
                if q.group(1)==b'Ground':zmin=min(zmin,rings[0][:,1].min());continue
                d['W' if q.group(1)==b'Wall' else 'R'].append(rings)
        d['z']=float(zmin if zmin<1e8 else min(r[0][:,1].min() for r in d['W']+d['R']));out.append(d)
    return out
if __name__=='__main__':
    n=os.path.getsize(F);mm=mmap.mmap(os.open(F,os.O_RDONLY),0,prot=mmap.PROT_READ)
    cuts=[0]
    for i in range(1,16):
        j=mm.find(b'<bldg:Building ',n*i//16);cuts.append(j)
    cuts.append(n)
    with Pool(3) as p: res=sum(p.map(work,list(zip(cuts[:-1],cuts[1:]))),[])
    pickle.dump(res,open('data/buildings.pkl','wb'))
    print(len(res),'buildings',sum(len(d['W']) for d in res),'walls',sum(len(d['R']) for d in res),'roofs')
    hs=sorted([(max(r[0][:,1].max() for r in d['W']+d['R'])-d['z'],d['bin'],len(d['W']),len(d['R'])) for d in res if d['W'] or d['R']])[-22:]
    for h in hs:print(h)
    fp={f['properties']['bin']:f for f in json.load(open('data/nyc.geojson'))['features']}
    have={d['bin'] for d in res};print('footprints missing in model',len([b for b in fp if b not in have]),'model bins not in footprints',len([b for b in have if b not in fp]))
    print([(b,fp[b]['properties']['height_roof'],fp[b]['properties']['construction_year']) for b in fp if b not in have and float(fp[b]['properties']['height_roof'] or 0)>250])
