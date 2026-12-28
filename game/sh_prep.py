import json,math,random
from shapely.geometry import Polygon,Point
from shapely.strtree import STRtree
d=json.load(open('../data/sh_osm.json'));els=d['elements']
LAT0,LON0=31.2395,121.4878
def xy(p):return ((p['lon']-LON0)*95180,-(p['lat']-LAT0)*110870)
def num(s):
    try:return float(str(s).replace('m','').split(';')[0].split()[0])
    except:return None
H={'Citigroup Tower':180,'Bank of Shanghai Headquarters':230,'HSBC Tower':204,'Mirae Asset Tower':180,'Shangri-La':180,'香格里拉酒店':110,'Super Brand Mall':50,'China Ping\'an Finance Building':170,'Shanghai International Convention Center':42,'Foxconn Building':105,'Shanghai Grand Kempinski Hotel':120,'Huaneng Union Tower':188,'Wanxiang Tower':52,'Shanghai IFC Mall':34,'Apple Pudong':6,'Disney Store':9,'交银金融大厦':230,'One Lujiazui':269,'Zhongrong Jasper Tower':211,'世界金融大厦':176,'华夏银行大厦':195,'Shanghai International Tower':200,'Minsheng Bank':150,'CMBC Tower':186,'Standard Chartered Bank Building':130,'汇亚大厦':145,'中国金融信息中心':95,'Museum of Art Pudong':30,'Shanghai Pudong Customs':38}
SKIP_C=[((713,-262),75),((1283,245),48),((1447,300),52),((1268,440),62)]
B=[];P=[]
random.seed(7)
for e in els:
    t=e.get('tags',{})
    if not('building' in t or 'building:part' in t):continue
    rings=[e['geometry']] if e.get('geometry') else [m['geometry'] for m in e.get('members',[]) if m.get('role')=='outer' and m.get('geometry')]
    for g in rings:
        pts=[xy(p) for p in g if p]
        if len(pts)<4:continue
        try:pl=Polygon(pts).buffer(0)
        except:continue
        if pl.is_empty or pl.geom_type!='Polygon' or pl.area<40:continue
        part='building:part' in t
        if part and t.get('building:part')=='no':continue
        c=pl.centroid;nm=t.get('name:en',t.get('name',''))
        h=num(t.get('height'));lv=num(t.get('building:levels'));mh=num(t.get('min_height')) or 0
        if h is None and lv:h=lv*3.9+2
        if nm in H and (h is None or h<60):h=H[nm]
        west=c.x<180 and not(c.y<-600)
        if h is None:
            if part:continue
            a=pl.area
            h=random.choice([12,16,20,24]) if a<900 else random.choice([18,26,34,60])
            if not west and c.x>900 and a>700 and random.random()<.35:h=random.uniform(60,130)
        if any(math.hypot(c.x-x,c.y-y)<r for (x,y),r in SKIP_C):continue
        rec=dict(pl=pl,h=h,mh=mh,name=nm,part=part,col=t.get('building:colour'),roof=t.get('roof:shape'),res=t.get('building') in('apartments','residential'),west=west)
        (P if part else B).append(rec)
tr=STRtree([p['pl'].representative_point() for p in P]);keep=[]
for b in B:
    idx=[i for i in tr.query(b['pl']) if b['pl'].contains(P[i]['pl'].representative_point())]
    if idx and sum(P[i]['pl'].area for i in idx if P[i]['mh']<3)>.45*b['pl'].area:continue
    keep.append(b)
out=[]
for r in keep+P:
    if r['west']:continue
    q=r['pl'].simplify(.8);c=list(q.exterior.coords)[:-1]
    if q.exterior.is_ccw:c=c[::-1]
    a=q.area;h=r['h']
    st=3 if r['res'] else (1 if h<45 else random.choice([0,0,2,0,1,2]))
    out.append(dict(h=round(h,1),m=round(r['mh'],1),s=st,n=r['name'],c=r['col'],p=[round(v,1) for xy_ in c for v in xy_]))
# river
w=[e for e in els if e['id']==71118583][0];riv=[xy(p) for p in w['geometry']]
json.dump(dict(b=out,river=[[round(x,1),round(y,1)] for x,y in Polygon(riv).simplify(1.5).exterior.coords]),open('lib/sh_city.json','w'),ensure_ascii=False)
print(len(out),sum(len(o['p']) for o in out)//2)
for o in sorted(out,key=lambda o:-o['h'])[:45]:print(o['h'],o['m'],o['s'],o['n'],o['p'][:2],len(o['p'])//2)
for e in els:
    t=e.get('tags',{})
    if t.get('name:en') in('Shanghai World Financial Center','Shanghai Tower','Jin Mao Tower'):print(t['name:en'],[tuple(round(v) for v in xy(p)) for p in e['geometry']])
    if 'building:part' in t and t.get('height') in('492','470','430'):print(t['height'],t.get('min_height'),[tuple(round(v) for v in xy(p)) for p in e['geometry']])
print([ (round(x),round(y)) for x,y in riv if -300<y<600])
