# Decides where every tree, shop front, stall, lamp and string light stands -> play/data/street.json
# python3 -I tools/play_street.py [debug.png]
# Rules checked here: nothing in the road, crosswalk ends clear, about 2 m of free path on every sidewalk, walking paths of paths.json stay free.
import json,sys,os,gzip,math,random,numpy as np
from scipy.ndimage import distance_transform_edt as edt
HERE=os.path.dirname(os.path.abspath(__file__));D=os.path.join(HERE,'../play/data/')
def gz(n):
    b=open(D+n,'rb').read();return gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
M=json.load(open(D+'world.json'));W,H,Q=M['mask'];X0,Z0,X1,Z1=M['rect'];R=random.Random(20320901)
b=np.frombuffer(gz('masks.bin'),np.uint8);n=W*H
dec=lambda a:(np.cumsum(a.reshape(H,W).astype(np.uint32),1)&255).astype(np.float32)/28-1
wd,bd=dec(b[:n]),dec(b[n:2*n]);road=np.unpackbits(b[2*n:])[:n].reshape(H,W).astype(bool)
T=json.load(open(D+'traffic.json'));PA=json.load(open(D+'paths.json'))
ij=lambda x,z:(int((x-X0)*Q),int((z-Z0)*Q))
def at(a,x,z,o=-1.):
    i,j=ij(x,z);return float(a[j,i]) if 0<=i<W and 0<=j<H else o
def raster(lines):
    m=np.zeros((H,W),bool)
    for ax,az,bx,bz in lines:
        k=max(2,int(math.hypot(bx-ax,bz-az)*Q*2))
        for t in np.linspace(0,1,k):
            i,j=ij(ax+(bx-ax)*t,az+(bz-az)*t)
            if 0<=i<W and 0<=j<H:m[j,i]=True
    return m
segs=lambda p:[(*a,*c) for a,c in zip(p,p[1:])]
# Stone Street is closed to cars: its stones count as a place for tables. a = metres along the street, q = metres toward the south-east wall
O,u_,n_=(-83,672.5),(.70,-.71),(.71,.70)
def loc(x,z):dx,dz=x-O[0],z-O[1];return dx*u_[0]+dz*u_[1],dx*n_[0]+dz*n_[1]
def glo(a,q):return O[0]+a*u_[0]+q*n_[0],O[1]+a*u_[1]+q*n_[1]
stone=[s for s in PA['streets']['Stone Street'] if s[0][0]>-200][0]
sm=edt(~raster(segs(stone)))/Q
cars=road&~(sm<7);cd=edt(~cars)/Q                 # cd: metres to the nearest curb
pn=PA['n'];pd_=edt(~raster([(*pn[e[0]],*pn[e[1]]) for e in PA['e']]))/Q   # metres to the nearest walking path
xr=edt(~raster([c[:4] for c in T['cross']]))/Q;xe=np.ones((H,W),bool)
for c in T['cross']:
    for x,z in((c[0],c[1]),(c[2],c[3])):
        i,j=ij(x,z)
        if 0<=i<W and 0<=j<H:xe[j,i]=False
xe=edt(xe)/Q                                      # metres to the nearest crosswalk end
gx,gz_=np.gradient(cd,1/Q,axis=1),np.gradient(cd,1/Q,axis=0)
hx,hz=np.gradient(bd,1/Q,axis=1),np.gradient(bd,1/Q,axis=0)
# streets that get the most love
FE={'stone':[stone],'fulton':[[[443.5,362.3],[457.6,387.6],[478.7,423.5],[505.6,466.5],[514,471.4]]],'front':[[[411,437.5],[461.3,394.3]],[[471.7,412.5],[545.3,364.3]]],'hanover':[[[-39.9,634.1],[-12.8,625.6],[19.7,615.5]],[[-45.9,634.6],[-24.1,659.7],[13.1,701.3]]],'peck':[[[603,256],[635,303.8],[666,356]],[[616.9,247.2],[653.9,292],[693.6,343.3]]],'pier':[[[600,470],[700,420]],[[560,520],[640,470]],[[690,450],[740,520]]]}
fd={k:edt(~raster([s for p in v for s in segs(p)]))/Q for k,v in FE.items()};fmin=np.minimum.reduce(list(fd.values()))
# ---------- wall runs with the same window grid as facade.js ----------
def walls():
    b=gz('near.bin');o=0;out=[]
    for c in M['near']:
        v,ni=c['v'],c['i']
        def rd(t,k):
            nonlocal o
            a=np.frombuffer(b,t,k,o);o+=a.nbytes;return a
        d=rd(np.int16,v*3);u=rd(np.uint16,v);w=rd(np.uint16,v);h=rd(np.uint16,v);di=rd(np.int32,ni);s=rd(np.uint8,v);sd=rd(np.uint8,v);N=rd(np.int8,v*3);o+=(4-(o&3))&3
        p=[((np.cumsum(d[k*v:(k+1)*v].astype(np.int64))+32768)%65536-32768)*.02 for k in range(3)];X,Y,Z=p[0]+c['x'],p[1],p[2]+c['z'];seen=set()
        for t in np.cumsum(di.astype(np.int64)).reshape(-1,3):
            if s[t[0]]>>4:continue
            lo=[i for i in t if Y[i]<.8]
            if len(lo)!=2:continue
            a,q=lo
            if u[a]>u[q]:a,q=q,a
            k=(round(X[a],1),round(Z[a],1),round(X[q],1),round(Z[q],1));L=math.hypot(X[q]-X[a],Z[q]-Z[a])
            if k in seen or L<1:continue
            seen.add(k);nx,nz=N[a]/127,N[2*v+a]/127;l=math.hypot(nx,nz) or 1
            out.append(dict(a=(float(X[a]),float(Z[a])),b=(float(X[q]),float(Z[q])),L=L,w=float(w[a])/32,st=int(s[a]&15),sd=int(sd[a]),H=float(max(Y[i] for i in t)),n=(nx/l,nz/l)))
    return out
f=np.float32
def h1(x,y):
    p=np.array([f(x)*f(123.34),f(y)*f(456.21)],f);p=p-np.floor(p);p=p+f(np.dot(p,p+f(45.32)));q=f(p[0]*p[1]);return float(q-np.floor(q))
def grid(w):
    sd=w['sd']/255;r1,r2,r3=h1(sd,3.1),h1(sd,7.7),h1(sd,1.3)
    fh,bay,ww,wh,sill={0:(4,1.55,.475,.47,.5),1:(3.75,2.3+.7*r2,.26+.05*r1,.29+.04*r3,.52),2:(3.95,1.9+.75*r2,.32+.08*r1,.34+.05*r3,.52),3:(3.8,1.6+.9*r3,.36+.07*r2,.30,.54),4:(3.2,2.1+.5*r2,.225,.28,.53),6:(3.3,2.6,.38,.34,.52)}.get(w['st'],(3.45,2.7+.9*r2,.36+.08*r1,.38,.52))
    k=max(1,math.floor(w['w']/bay+.5));return dict(fh=fh,cw=w['w']/k,n=k,ww=ww,wh=wh,sill=sill,g=3.6 if w['st']==4 else 4.9,r1=r1,r2=r2)
WL=walls()
# ---------- bookkeeping ----------
cells={};out={}
def hits(x,z,r,gap):
    for i in range(int((x-9)//8),int((x+9)//8)+1):
        for j in range(int((z-9)//8),int((z+9)//8)+1):
            for q in cells.get((i,j),()):
                if math.hypot(x-q[0],z-q[1])<r+q[2]+gap:return True
    return False
def mark(x,z,r):cells.setdefault((int(x//8),int(z//8)),[]).append((x,z,r))
def put(kind,x,z,ry=0,s=1,v=0,r=0,y=None):
    if r:mark(x,z,r)
    if y is None:y=0 if at(road,x,z,0) else .15
    out.setdefault(kind,[]).append([round(x,2),round(y,2),round(z,2),round(ry%(2*math.pi),3),round(s,3),v])
KEEP=[(485,420,5.5),(640,470,6.5),(*glo(30,3.5),2.2),(-93.35,688.25,1.9),(690,440,3)]   # doors and start points of the play and rooms helpers
def why(x,z,r,gap=1.6,path=.5,wall=2.1,cross=3.6,curb=.12,deep=None):
    R_=r;r=deep or r                              # long things along the curb: r = half length, deep = half depth
    if at(wd,x,z)<r+.1:return 'edge'
    if at(cars,x,z,1) or at(cd,x,z)<r+curb:return 'curb'
    if at(xe,x,z,9)<cross+R_ or at(xr,x,z,9)<2.2+r:return 'cross'
    if at(pd_,x,z,9)<path+r and at(sm,x,z,99)>7:return 'path'
    if at(bd,x,z,9)<wall+r:return 'wall'
    if any(math.hypot(x-a,z-q)<k+r for a,q,k in KEEP):return 'keep'
    a,q=loc(x,z)
    if -70<a<56 and at(sm,x,z,99)<7 and (at(road,x,z,0) or abs(q-min(0,(a+20)*.2))<1.85+r):return 'lane'
    if -14<a<15 and abs(q)<9:return 'cafe'
    return 'hit' if hits(x,z,R_,gap) else ''
free=lambda *a,**k:not why(*a,**k)
def near(x,z,r,reach=14,**k):                      # nearest free spot to a wish
    for i in range(1400):
        a=i*2.39996;q=.36*math.sqrt(i)
        if q>reach:break
        p=(x+math.cos(a)*q,z+math.sin(a)*q)
        if free(*p,r,**k):return p
    return None
face=lambda x,z:math.atan2(at(gx,x,z,0),at(gz_,x,z,1))                      # away from the curb
off=lambda x,z:math.atan2(at(hx,x,z,0),at(hz,x,z,1))                        # away from the houses
# ---------- 1. one-off places, chosen by hand ----------
def hero(kind,x,z,r,ry=None,s=1,v=0,**k):
    p=near(x,z,r,**k)
    if p:put(kind,*p,(face(*p) if ry is None else ry),s,v,r)
    return p
def fix(kind,x,z,r,ry=0,s=1,v=0,y=None):put(kind,x,z,ry,s,v,r,y)       # exactly here; ry 0 looks south (+z), pi/2 looks east (+x)
def line_(x0,z0,x1,z1):L=math.hypot(x1-x0,z1-z0);return (x1-x0)/L,(z1-z0)/L,L
QUIET=[(662,440,37),(640,470,14),(655,500,22),(682,520,24),(705,545,26),(716,560,16)]     # no scattered furniture here
hero('fountain',-22,640,2.6,0,wall=1.8,path=.1)
# the carousel on the pier: lamps in a ring, strings of lights from its roof to the lamps, benches that look at it
CX,CZ=662,439;fix('carousel',CX,CZ,4.9);ringl=[]
for i in range(9):
    a=i*math.tau/9+.2;x,z=CX+math.cos(a)*10.5,CZ+math.sin(a)*10.5;ringl.append((x,z))
    fix('lamp',x,z,.16,math.atan2(CX-x,CZ-z),1,0)
    out.setdefault('span',[]).append([0,round(CX+math.cos(a)*4.4,2),3.75,round(CZ+math.sin(a)*4.4,2),round(x,2),4.62,round(z,2)])
for i in range(9):
    (x,z),(q,w)=ringl[i],ringl[(i+1)%9];out['span'].append([0,round(x,2),4.6,round(z,2),round(q,2),4.6,round(w,2)])
    a=(i+.5)*math.tau/9+.2
    if i%3!=1:fix('bench' if i%3==0 else 'box',CX+math.cos(a)*10.6,CZ+math.sin(a)*10.6,.9,math.atan2(-math.cos(a),-math.sin(a)),1,i+2)
def edge(x0,z0,x1,z1,items,inn=1.0):                       # things along a stretch of railing: (kind, metres along it, metres in, turn, version)
    dx,dz,L=line_(x0,z0,x1,z1);nx,nz=-dz,dx
    if at(wd,(x0+x1)/2+nx*2,(z0+z1)/2+nz*2)<.5:nx,nz=-nx,-nz
    for kind,t,d,turn,v in items:
        if t<L:fix(kind,x0+dx*t+nx*d,z0+dz*t+nz*d,{'swings':2,'scope':.35,'bench':.85,'lamp':.16,'cafe':.62,'cart':1.25,'stall':1.1,'chimes':1.1,'balloons':.6,'pot':.3,'box':.62,'bed':1.25,'piano':1.3}[kind],math.atan2(-nx,-nz)+turn,1,v)
def moor(x0,z0,x1,z1,boats):                                # boats lie along the edge, outside the railing
    dx,dz,L=line_(x0,z0,x1,z1);nx,nz=dz,-dx
    if at(wd,(x0+x1)/2+nx*2,(z0+z1)/2+nz*2,0)>0:nx,nz=-nx,-nz
    for t,v,off_ in boats:out.setdefault('boat',[]).append([round(x0+dx*t+nx*off_,2),-2.4,round(z0+dz*t+nz*off_,2),round((math.atan2(dx,dz)+(math.pi if (int(t)//7)%2 else 0))%6.2832,3),1,v])
EA=(660,405.5,694,453);EB=(659.5,480.5,726.5,560);EC=(694,453.5,660,480);PI_=math.pi
edge(*EA,[('scope',16,.75,PI_,0),('scope',19,.75,PI_,0),('bench',24,1.0,PI_,0),('scope',38,.75,PI_,0),('bench',43,1.0,PI_,0),('chimes',50,2.0,0,0)])
edge(*EC,[('piano',14,3.6,0,0),('bench',22,1.0,PI_,0),('bench',7,1.0,PI_,0)])
edge(*EB,[('swings',t,3.6,0,0) for t in(20,27,34)]+[('scope',44,.75,PI_,0),('bench',46.6,1.0,PI_,0),('bench',56,1.0,PI_,0),('bed',60,7,0,1),('bed',44,8,0,3),('cart',12,9.5,PI_,2),('scope',74,.75,PI_,0),('bench',78,1.0,PI_,0),('chimes',66,3,0,0),('stall',84,8.5,PI_,2),('bed',76,9,0,4)])
dx,dz,L=line_(*EB);pl=[]
for i in range(8):                                          # a row of lamps with lights between them
    x,z=EB[0]+dx*(5+i*13.4)-dz*1.1,EB[1]+dz*(5+i*13.4)+dx*1.1
    if at(wd,x,z)<.4:x,z=EB[0]+dx*(5+i*13.4)+dz*1.1,EB[1]+dz*(5+i*13.4)-dx*1.1
    if at(wd,x,z)<.4:continue
    fix('lamp',x,z,.16,math.atan2(dz,-dx),1,0);pl.append((x,z))
for(x,z),(q,w) in zip(pl,pl[1:]):out['span'].append([0,round(x,2),4.6,round(z,2),round(q,2),4.6,round(w,2)])
# chess corner under umbrellas, three carts in a row where people come in from the street, a man with balloons
for i in range(8):fix('cafe',640.5+(i%4)*3.6+(i//4)*1.2,419.5-(i%4)*2.3+(i//4)*4.4,.62,.9,1,[2,1,2,0][(i+i//4)%4])
for i,(x,z,v) in enumerate([(622,440,0),(628,436.2,1),(634,432.4,2)]):fix('cart',x,z,1.25,math.atan2(CX-x,CZ-z),1,v)
fix('balloons',645.5,436,.6,1.2);fix('stage',655,462,1.5,2.6);fix('bench',650.6,465.5,.85,2.2);fix('bench',651.2,457.5,.85,1.2)
moor(*EA,[(14,0,2.3),(26,3,2.3),(41,1,2.3)]);moor(*EB,[(12,4,2.3),(24,2,2.3),(76,5,2.3),(86,1,2.3)]);moor(604,566,654,624.5,[(14,1,2.3),(30,2,2.3),(46,3,2.3),(63,9,3.6)]);moor(551,560,569,582,[(10,2,2.3)])
# the second pier: a garden under a roof of lights, with the best view of the harbor at its end
P1=(546.5,600,593.5,654.5);P2=(575,597.5,610,640);P3=(610,640,594,654.5)
QUIET.append((580,628,34))
edge(*P1,[('bench',12,1.0,PI_,0),('scope',30,.75,PI_,0),('bench',58,1.0,PI_,0),('bed',20,7,0,0),('bed',62,8.5,0,3),('swings',66,3.4,0,0)])
edge(*P2,[('bench',10,1.0,PI_,0),('bench',30,1.0,PI_,0),('bed',18,7.5,0,1),('chimes',26,5,0,0),('cart',6,7,PI_,2),('cafe',36,4,.3,2),('cafe',40,6.5,.8,5),('cafe',44,4,0,2),('balloons',34,9.5,PI_,0)])
edge(*P3,[('scope',5,.75,PI_,0),('scope',17,.75,PI_,0),('bench',9.5,1.0,PI_,0),('bench',12.8,1.0,PI_,0)])
def lamps_on(x0,z0,x1,z1,ts,inn=1.1):
    dx,dz,L=line_(x0,z0,x1,z1);nx,nz=-dz,dx;o=[]
    if at(wd,(x0+x1)/2+nx*2,(z0+z1)/2+nz*2)<.5:nx,nz=-nx,-nz
    for t in ts:
        x,z=x0+dx*t+nx*inn,z0+dz*t+nz*inn;o.append((x,z));fix('lamp',x,z,.16,math.atan2(dx,dz),1,0)
    return o
def strings(a,b,h=4.6):
    for(x,z),(q,w) in zip(a,b):out['span'].append([0,round(x,2),h,round(z,2),round(q,2),h,round(w,2)])
A1=lamps_on(*P1,[4,16,28,42,54,68]);A2=lamps_on(*P2,[4,16,28,40,51]);strings(A2,A1[1:]);strings(A2[:-1],A1[2:]);strings(A2[1:],A1[1:-1]);strings(A2,A2[1:])
moor(546.5,600,574,632,[(12,4,2.3),(28,0,2.3)]);moor(*P2,[(16,5,2.3),(32,3,2.3),(46,1,2.3)])
# the quiet side of the first pier
EW=(604,566,654,624.5);W1=lamps_on(*EW,[6,20,34,48,62,74]);strings(W1,W1[1:])
edge(*EW,[('bench',t,1.0,PI_,0) for t in(12,41,68)]+[('scope',27,.75,PI_,0),('scope',72,.75,PI_,0),('pot',16,1.2,0,0),('pot',37,1.2,0,3),('box',55,1.2,0,1),('chimes',62,4,0,0)])
fix('bed',672,533,1.25,0,1,2);fix('stall',668.5,527,1.1,2.3,1,0);fix('bench',712,571,.85,2.2);fix('bed',706,567,1.25,0,1,0);fix('cafe',709,576.5,.62,.4,1,2);fix('cafe',704,580,.62,1,1,1)
hero('stage',478,392,1.5,None,path=.2)
hero('board',-38,652,.8,None,path=.2)
hero('spray',300,505,.35,None,path=.1,wall=1.6,curb=-.1)
hero('spray',450,376,.35,None,path=.1,wall=1.6,curb=-.1)
hero('spray',-92,652,.35,None,path=.1,wall=1.4,curb=-.1)
for x,z in[(470,398),(-15,640)]:hero('balloons',x,z,.6,None,path=.2)
for x,z in[(492,432),(-30,634),(546,520),(430,412)]:hero('chimes',x,z,1.1,None,path=.2,wall=2)
hero('swings',545,545,2.1,.6,path=.2);hero('swings',553,551,2.1,.6,path=.2)
hero('fountain',548,527,2.6,0,path=.1)
for i,p in enumerate([(700,403),(516,520),(560,560)]):hero('scope',*p,.35,off(*p)+PI_,1,i,path=.1)
for i,(x,z) in enumerate([(470,398),(497,447),(612,455),(-15,650),(-30,625)]):hero('cart',x,z,1.25,None,1,i,path=.1,wall=2)
# the corner where the game begins: a flower stall on one side, fruit on the other
def onst(kind,a,q,r,v,s=1,turn=0):x,z=glo(a,q);put(kind,x,z,math.atan2(-math.copysign(1,q)*n_[0],-math.copysign(1,q)*n_[1])+turn,s,v,r)
onst('stall',17.0,3.45,1.1,1,1,.12);onst('stall',15.6,-3.75,1.1,0,1,-.12);onst('box',19.6,3.75,.6,3);onst('pot',14.7,3.6,.3,3);onst('pot',13.3,-4.2,.3,0);onst('pot',18.1,-4.0,.3,1);onst('aboard',18.6,2.45,.32,3,1,1.2);onst('box',19.6,-4.1,.6,1);onst('balloons',12.3,-3.85,.6,0)
# ---------- 2. shop fronts ----------
TY=14;recent=[];nshop=0
def shoptype(x,z):
    c=[t for t in range(TY) if not any(t==q[2] and math.hypot(x-q[0],z-q[1])<48 for q in recent)] or list(range(TY));t=R.choice(c);recent.append((x,z,t));return t
FIX=[(*glo(16.6,4.7),3),(*glo(20.8,4.7),1),(*glo(-10,-5),2),(*glo(-4.5,-5),0),(*glo(2,-5),13),(*glo(7.5,-5),11),(*glo(-25,-6.2),8),(*glo(25.5,-6.5),10),(*glo(36,-5.6),5),(*glo(41.5,-5),2),(*glo(39,4.7),12)]
for w in sorted(WL,key=lambda w:at(fmin,*w['a'],99)):
    (ax,az),(bx,bz),(nx,nz),L=w['a'],w['b'],w['n'],w['L'];mx,mz=(ax+bx)/2,(az+bz)/2;w['g']=G=grid(w)
    if not(X0+3<mx<X1-3 and Z0+3<mz<Z1-3):continue
    ry=math.atan2(nx,nz);fe=at(fmin,mx,mz,99);w['fe']=fe;w['ry']=ry
    p=(mx+nx*1.3,mz+nz*1.3);w['open']=at(wd,*p)>.6 and at(bd,*p)>.8
    if abs(mx+92.56)<1 and abs(mz-689.02)<1:put('thrift',mx,mz,ry,L/7.5);w['open']=w['side']=False;continue
    if not w['open'] or L<4.3 or w['H']<4:continue
    ok=all(not at(cars,mx+nx*d,mz+nz*d,1) and at(wd,mx+nx*d,mz+nz*d)>.2 for d in(.9,1.6));w['side']=ok
    a,q=loc(mx,mz);onstone=at(sm,mx,mz,99)<8 and -64<a<56;w['stone']=onstone
    if onstone and q>0 and -15<a<37:continue                 # laid out by hand below
    if not ok:continue
    wide=0
    while wide<14 and not at(cars,mx+nx*(wide+.5),mz+nz*(wide+.5),1) and at(wd,mx+nx*(wide+.5),mz+nz*(wide+.5))>0:wide+=.5
    pr={0:.30,1:.62,2:.92,3:.45,4:.9,5:.6}.get(w['st'],0)
    if fe<26:pr=1 if w['st'] in(1,2,4,5) else .8
    if L>40:pr*=.8
    m=max(1,round((L-.5)/5.9));wm=(L-.5)/m;
    if wm<4 or w['st']==6:continue
    dx,dz=(bx-ax)/L,(bz-az)/L;top=3.6 if w['st']==4 else min(4.9,w['H'])
    c0=.25
    for i in range(m):
        c=c0+wm*(i+.5);x,z=ax+dx*c,az+dz*c;a,q=loc(x,z)
        if R.random()>pr:continue
        t=next((v for fx,fz,v in FIX if v is not None and math.hypot(x-fx,z-fz)<3.5),None)
        if t is None:t=shoptype(x,z)
        else:recent.append((x,z,t))
        put('shop',x,z,ry,wm/6,[t,R.randrange(1000),round(top*.965/4.3,3),wide],y=.15);nshop+=1
        for k in range(int(wm/.8)+1):mark(x+dx*(k*.8-wm/2),z+dz*(k*.8-wm/2),.0)
for a0_,a1_,t in[(-14.6,-9.55,2),(-9.45,-4.75,10),(4.75,9.75,4),(9.85,14.35,11),(14.45,18.75,3),(18.85,23.05,1),(23.2,27.9,6),(31.9,36.5,13),(-22.1,-22.1,0)]:   # 0 bakery .. 13 tea, see street-art.js
    if a1_>a0_:x,z=glo((a0_+a1_)/2,4.72);put('shop',x,z,math.atan2(-n_[0],-n_[1]),(a1_-a0_)/6,[t,R.randrange(1000),1.02,9],y=.15)
# ---------- 3. trees: the city's own street trees, plus new ones where there is room ----------
g=gz('ground.bin');a0,k=M['ground']['trees'];tr=np.frombuffer(g,np.int16,k,a0).reshape(-1,4) if k%4==0 else np.frombuffer(g,np.int16,k*4,a0).reshape(-1,4)
def tree(x,z,s,plaza=False):
    kind=0
    f_={k:at(v,x,z,99) for k,v in fd.items()};bl=min(f_['fulton'],f_['hanover'],f_['stone'],f_['front'])<24 or f_['peck']<10
    st=int(abs(math.sin(round(x/60)*12.9+round(z/60)*78.2)*43758.5)%3)
    kind=(3+int(R.random()<.4)) if bl and R.random()<.8 else st
    put('tree',x,z,R.random()*6.283,s,[kind,R.randrange(1000)],.32)
for x,z,s,q in tr:
    x,z=x/16,z/16
    if not(X0+2<x<X1-2 and Z0+2<z<Z1-2):continue
    p=near(x,z,.32,2.2,gap=3.4,wall=1.7,path=.35,cross=2.8,curb=.2)
    if p:tree(*p,max(.82,min(1.3,s/100)))
def ring(lo,hi,arr=cd,extra=None):
    m=(arr>lo)&(arr<hi)&(wd>.5)&~cars
    if extra is not None:m&=extra
    j,i=np.nonzero(m);p=list(zip((i+.5)/Q+X0,(j+.5)/Q+Z0));R.shuffle(p);return p
for x,z in ring(.9,1.15):
    if at(fmin,x,z,99)<40 or R.random()<.02:
        if free(x,z,.32,gap=5.2,wall=2.2,curb=.2):tree(x,z,R.uniform(.85,1.1))
# ---------- 4. lamp posts ----------
lamps=[]
def lampfree(x,z,d):return all(math.hypot(x-a,z-q)>d for a,q in lamps)
for x,z in ring(.45,.75):
    if lampfree(x,z,21 if at(fmin,x,z,99)<30 else 27) and free(x,z,.16,gap=1.2,wall=1.7,path=.3,cross=2.6):lamps.append((x,z));put('lamp',x,z,face(x,z),1,0,.16)
for x,z in ring(5,99,cd,(bd>1.2)&(wd>1.1)&((wd<1.5)|(bd<4)|(cd>12))&(fmin<60)):
    if lampfree(x,z,17) and not any(math.hypot(x-a,z-q)<r for a,q,r in QUIET) and at(sm,x,z,99)>8 and free(x,z,.16,gap=1.2,wall=1.0,path=.3):lamps.append((x,z));put('lamp',x,z,off(x,z),1,0,.16)
# ---------- 5. Stone Street tables, stalls and pots ----------
def edge_of_lane(a,q):                              # where the paving beside the lane begins
    b_=1.5;c=min(0,(a+20)*.2)
    while b_<4.6 and at(road,*glo(a,c+q*b_),0):b_+=.125
    return b_
for a in(-56,-46,-36,-26,18.7,26.5,36,46):
    for q in(-1,1):
        a_=a+(1.8 if q>0 else 0);b_=edge_of_lane(a_,q)+.3;x,z=glo(a_,min(0,(a_+20)*.2)+q*b_)
        if 1.8<b_<4 and at(wd,x,z)>.4 and at(sm,x,z,99)<8 and not hits(x,z,.16,.5) and not any(math.hypot(x-k[0],z-k[1])<k[2] for k in KEEP):lamps.append((x,z));put('lamp',x,z,math.atan2(-q*n_[0],-q*n_[1]),.86,1,.16)
cyc=0
for a in np.arange(-60,54,.4):
    for q in(-1,1):
        b0=max(edge_of_lane(a+d,q) for d in(-.6,0,.6));k=['cafe','cafe','pot','cafe','stall','aboard','cafe','box','cafe','pot','cafe','bench'][cyc%12];b_=b0+dict(cafe=.62,pot=.45,stall=.62,aboard=.4,box=.42,bench=.5)[k];x,z=glo(a,min(0,(a+20)*.2)+q*b_)
        if at(sm,x,z,99)>7 or b_>4.3 or not free(x,z,.5 if k!='stall' else .8,gap=.75,wall=.55,path=-9,curb=-9,cross=2.5):continue
        ry=math.atan2(-q*n_[0],-q*n_[1])
        put(k,x,z,ry+(0 if k in('box','bench','stall') else R.uniform(-.2,.2)),.8 if k=='stall' else 1,R.choice([4,5,2,4,5]) if k=='cafe' else R.randrange(8 if k=='aboard' else 5),dict(cafe=.7,pot=.34,stall=.95,aboard=.35,box=.64,bench=.88)[k]);cyc+=1
# ---------- 6. curb side ----------
last={}
def far(kind,x,z,d):return all(math.hypot(x-a,z-q)>d for a,q in last.get(kind,()))
def curb(kind,x,z,r,d,v=0,s=1,ry=None,**k):
    if far(kind,x,z,d) and free(x,z,r,**k):put(kind,x,z,face(x,z) if ry is None else ry,s,v,r);last.setdefault(kind,[]).append((x,z));return True
for x,z in ring(.9,1.15):
    if at(bd,x,z,9)+at(cd,x,z)<4.9:continue
    k=R.random();F=at(fmin,x,z,99)<30
    if k<.4:curb('cart',x,z,1.25,34 if F else 70,R.randrange(8),gap=1.2,deep=.7,path=.3)
    elif k<.8:curb('stall',x,z,1.2,26 if F else 60,R.randrange(5),gap=1.2,deep=.7,path=.3)
for x,z in ring(.6,.8):
    curb('hydrant',x,z,.24,46,0,gap=1.0,wall=1.6)
for x,z in ring(.55,.8):
    k=R.random();F=at(fmin,x,z,99)<30;o=dict(gap=.9,path=.3,wall=2.0,deep=.3)
    if k<.2:curb('news',x,z,.68,26 if F else 45,R.randrange(1000),**o)
    elif k<.45:curb('bench',x,z,.88,15 if F else 30,R.randrange(1000),**o)
    elif k<.57:curb('trash',x,z,.3,30,R.randrange(3),gap=.7,path=.3)
    elif k<.62:curb('mail',x,z,.35,85,0,**o)
    else:curb('box',x,z,.64,8 if F else 14,R.randrange(1000),**o)
for x,z in ring(.6,.9):
    F=at(fmin,x,z,99)<30
    curb('stack',x,z,.45,70 if F else 95,0,gap=1.0,wall=1.6,path=.4)
    curb('chimes',x,z,1.15,75 if F else 120,0,gap=1.0,wall=2.2,path=.4,deep=.25)
for x,z in ring(1.0,1.15):
    curb('rack',x,z,1.1,26 if at(fmin,x,z,99)<30 else 42,R.randrange(1000),gap=.8,path=.25,wall=2.0,deep=.85)
for x,z in ring(.45,.62):
    if at(fmin,x,z,99)<60 or R.random()<.5:curb('pot',x,z,.3,6 if at(fmin,x,z,99)<30 else 12,R.randrange(1000),gap=.9,wall=1.7,path=.2)
# ---------- 7. squares and piers ----------
def noise(x,z,c=17.):                              # soft random field, 0..1: decides where groups of tables stand
    h=lambda i,j:abs(math.sin(i*127.1+j*311.7)*43758.5453)%1
    u,v=x/c,z/c;i,j=math.floor(u),math.floor(v);f_,g_=u-i,v-j;f_=f_*f_*(3-2*f_);g_=g_*g_*(3-2*g_)
    return (h(i,j)*(1-f_)+h(i+1,j)*f_)*(1-g_)+(h(i,j+1)*(1-f_)+h(i+1,j+1)*f_)*g_
for x,z in ring(3.4,99,cd,(bd>3.2)&(wd>1.8)):
    if any(math.hypot(x-a,z-q)<r for a,q,r in QUIET):continue
    k=R.random();F=at(fmin,x,z,99)<45
    if not F and R.random()<.75:continue
    if k<.26:
        if free(x,z,.32,gap=5.6,wall=2.8,path=.4):tree(x,z,R.uniform(.9,1.25))
    elif k<.62:
        if noise(x,z)>.68 or at(bd,x,z)<5.5 and noise(z,x)>.66:curb('cafe',x,z,.62,3.1 if F else 9,R.randrange(1000),ry=R.random()*6.28,gap=1.7,wall=2.2,path=.6)
    elif k<.70:curb('bed',x,z,1.25,17,R.randrange(1000),ry=off(x,z),gap=1.6,wall=2.4,path=.5)
    elif k<.80:curb('bench',x,z,.8,13,R.randrange(1000),ry=off(x,z),gap=1.3,wall=2.2,path=.5)
    elif k<.87:curb('stall',x,z,1.1,22,R.randrange(5),ry=off(x,z),gap=1.6,path=.6)
    elif k<.91:curb('cart',x,z,1.25,32,R.randrange(8),ry=off(x,z),gap=1.6,path=.6)
    else:curb('pot',x,z,.3,11,R.randrange(1000),ry=off(x,z),gap=1.2,path=.4)
# ---------- 8. string lights, bunting and lanterns between houses ----------
def cast(x,z,dx,dz,far_=15):
    d=0
    while d<far_:
        if at(bd,x+dx*d,z+dz*d,9)<=0:return d
        d+=.25
    return None
def spans(line,kind,step,lo=4.6,hi=6.6,maxw=26,zig=0,start=0,skew=0):
    pts=[];acc=start
    for(ax,az),(bx,bz) in zip(line,line[1:]):
        L=math.hypot(bx-ax,bz-az);t=acc
        while t<L:pts.append((ax+(bx-ax)*t/L,az+(bz-az)*t/L,(bx-ax)/L,(bz-az)/L));t+=step
        acc=t-L
    k=0
    for x,z,tx,tz in pts:
        s=(skew if k%2 else -skew);cx,cz=-tz+tx*s,tx+tz*s;l=math.hypot(cx,cz);cx/=l;cz/=l;p,q=cast(x,z,cx,cz),cast(x,z,-cx,-cz);k+=1
        if p is None or q is None or not 4<p+q<maxw:continue
        A=(x+cx*p,z+cz*p);B=(x-cx*q,z-cz*q);out.setdefault('span',[]).append([kind(k) if callable(kind) else kind,round(A[0],2),round(R.uniform(lo,hi),2),round(A[1],2),round(B[0],2),round(R.uniform(lo,hi),2),round(B[1],2)])
line=lambda s:[tuple(p) for p in s]
S_=[glo(a,0) for a in(-60,-29)]+[glo(-29,0),glo(54,0)]
spans(line(stone),lambda k:0,2.6,4.7,6.3,skew=.28)
spans(line(stone),lambda k:[1,2,3][k%3],9,6.6,7.6,start=4)
spans(line(FE['fulton'][0]),0,3.4,5,7,30,skew=.35);spans(line(FE['fulton'][0]),lambda k:[1,4][k%2],13,7.4,8.4,30,start=5)
for p in FE['front']:spans(line(p),0,3.6,4.8,6.6,28,skew=.3);spans(line(p),lambda k:[2,1][k%2],14,6.8,7.6,28,start=6)
spans([(-95.3,637.1),(-72.1,661.4)],0,3,4.8,6,skew=.2);spans([(-95.3,637.1),(-72.1,661.4)],3,8,7,8.4,start=3)
for nme,st in PA['streets'].items():
    for s in st:
        s=line(s)
        if nme in('Pearl Street','Front Street','John Street','Beekman Street','William Street','Maiden Lane','Fulton Street','Peck Slip','Wall Street','Water Street'):
            s=[p for p in s if at(fmin,*p,99)>14]
            if len(s)>1:spans(s,lambda k:[0,1,0,4,0][k%5],17,6.6,8.4,24,start=8)
# ---------- 9. upper floors ----------
for w in WL:
    if not w.get('open') or w['st'] not in(1,2,4) or w['H']<9 or w['L']<3:continue
    G=w['g'];(ax,az),(bx,bz)=w['a'],w['b'];fe=w['fe']
    fl=min(5,int((w['H']-1.6-G['g'])/G['fh']))
    if fl<1:continue
    lift=G['g']+(G['sill']-G['wh'])*G['fh'];esc=w['st'] in(2,4) and w['L']>5 and w['H']<42 and R.random()<(.42 if fe<40 else .3)
    if R.random()<(.95 if fe<30 else .5 if fe<90 else .25):
        out.setdefault('sill',[]).append([round(v,2) for v in(ax,az,bx,bz)]+[G['n'],round(lift+.15,2),G['fh'],min(fl,3 if fe<30 else 2),round(2*G['ww']*G['cw'],2),R.randrange(1000)])
    if esc:
        i=R.randrange(G['n']);k=(i+.5)/G['n'];ww=max(2.2,min(3.4,G['cw']*1.35));k=min(max(k,ww/2/w['L']+.03),1-ww/2/w['L']-.03)
        out.setdefault('escape',[]).append([round(ax+(bx-ax)*k,2),round(az+(bz-az)*k,2),round(w['ry']%6.2832,3),round(lift+.12,2),G['fh'],min(fl,5),round(ww,2)])
    if fe<70 and not w.get('stone') and R.random()<.4:
        k=R.choice([.04,.96]);out.setdefault('ivy',[]).append([round(ax+(bx-ax)*k,2),round(az+(bz-az)*k,2),round(w['ry']%6.2832,3),round(R.uniform(4,7.5),1),R.randrange(1000)])
# ---------- 10. railing along the water ----------
a0,k=M['ground']['shore'];sh=np.frombuffer(g,np.int16,k,a0).reshape(-1,4)/16
for x0,z0,x1,z1 in sh:
    L=math.hypot(x1-x0,z1-z0)
    if L<1.2 or not(X0+4<x0<X1-4 and Z0+4<z0<Z1-4 and X0+4<x1<X1-4 and Z0+4<z1<Z1-4):continue
    dx,dz=(x1-x0)/L,(z1-z0)/L;nx,nz=-dz,dx
    if at(wd,(x0+x1)/2+nx*.8,(z0+z1)/2+nz*.8)<.3:nx,nz=-nx,-nz
    m=max(1,round(L/2))
    for i in range(m):
        t=(i+.5)/m*L;x,z=x0+dx*t+nx*.16,z0+dz*t+nz*.16
        if at(wd,x+nx*.9,z+nz*.9)<.5 or at(cars,x+nx*.6,z+nz*.6,1) or at(bd,x,z,9)<.4:continue
        out.setdefault('rail',[]).append([round(x,2),.15,round(z,2),round(math.atan2(-nx,-nz)%6.2832,3),round(L/m/2,3),0])
# ---------- 11. every shop door stays free: 1.7 m deep, a little wider than the door ----------
SR=dict(tree=.4,lamp=.16,bench=.85,box=.62,pot=.3,bed=1.25,cart=1.2,stall=1.1,cafe=.62,news=.6,trash=.3,mail=.32,rack=.8,hydrant=.2,aboard=.35,stage=1.5,scope=.3,stack=.42,chimes=1.1,balloons=.6)
doors=[(p[0],p[2],p[3],(2.12 if p[5][0]%2 else -2.12)*p[4],.55*p[4]) for p in out['shop']]+[(p[0],p[2],p[3],0,.7) for p in out['thrift']]
moved=gone=0
for k,r in SR.items():
    keep=[]
    for it in out.get(k,[]):
        ok=True
        for x,z,ry,du,hw in doors:
            dx,dz=it[0]-x,it[2]-z
            if dx*dx+dz*dz>30:continue
            c,s_=math.cos(ry),math.sin(ry);u=dx*c-dz*s_;w=dx*s_+dz*c
            if abs(u-du)<hw+r and -.2<w<1.7+r:
                side=1 if u>=du else -1;nu=du+side*(hw+r+.25)
                # lamps carry strings, so they move and take the strings along; everything else goes away
                if k=='lamp':
                    nx_,nz_=round(x+c*nu+s_*w,2),round(z-s_*nu+c*w,2)
                    for sp in out['span']:
                        for i in(1,4):
                            if abs(sp[i]-it[0])<.06 and abs(sp[i+2]-it[2])<.06:sp[i],sp[i+2]=nx_,nz_
                    it[0],it[2]=nx_,nz_;moved+=1
                else:ok=False;gone+=1
                break
        if ok:keep.append(it)
    if k in out:out[k]=keep
print('doors kept free: moved',moved,'lamps, took away',gone,'other things')
PG=(690.6,521.1)                                          # nothing scattered near the gate of the pool
for k in list(out):
    if k not in('rail','span','sill','escape','ivy','lamp','boat','shop','thrift'):out[k]=[p for p in out[k] if math.hypot(p[0]-PG[0],p[2]-PG[1])>2.9]
# ---------- 12. surprises: small things to find all over the map (js/street-finds.js) ----------
# (type, wish x, z, needed radius, where) where: open = on the sidewalk or a square, wall = against a house, rail = at the water
FINDS=[('scope',245,734,.8,'rail'),('bell',690,597,1.3,'rail'),('flowers',-116,362,1.0,'open'),('puddles',262,404,1.6,'long'),('hop',62,300,2.0,'open'),('phone',452,96,.9,'open'),('choir',-262,214,1.2,'open'),('boats',532,232,1.5,'open'),
 ('whale',590,330,2.8,'wall'),('mouse',122,472,.5,'wall'),('rocket',-140,548,1.4,'open'),('puffs',228,158,1.0,'open'),('robot',14,92,2.0,'open'),('ducks',-70,868,1.9,'open'),('disco',165,652,2.0,'open'),('cat',-318,600,.8,'wall'),('drums',752,130,1.3,'open'),('gum',-268,96,.8,'open')]
SOFT=dict(pot=.35,box=.65,bench=.9,cafe=.7,news=.65,trash=.35,rack=.9,aboard=.4,stall=1.2,cart=1.3,bed=1.3,hydrant=.25,mail=.35,stack=.45,chimes=1.1,balloons=.6)
HARD=dict(tree=.45,lamp=.25,fountain=2.5,swings=2.2,stage=1.7,carousel=5,piano=1.2,board=1.1,spray=2.5,scope=.4,shop=0,thrift=0)
hard=[(q[0],q[2],r) for k,r in HARD.items() for q in out.get(k,[])];FQ=[]
def room_for(x,z,r,wall):
    if at(wd,x,z)<(.05 if wall else r+.15) or at(cars,x,z,1) or at(cd,x,z)<r+.25 or at(xe,x,z,9)<r+2.2 or at(xr,x,z,9)<r+1.5:return False
    if not wall and (at(bd,x,z,9)<r+.8 or at(pd_,x,z,9)<r+.25):return False
    if any(math.hypot(x-a,z-b)<c+r for a,b,c in KEEP):return False
    return not any(math.hypot(x-a,z-b)<c+r+.35 for a,b,c in hard)
sbox=[(q[0],q[2],q[3],3*q[4]) for q in out['shop']]
def beside_shop(x,z,r):                                     # does a shop front stand in this piece of wall?
    for a,b,ry,h in sbox:
        dx,dz=x-a,z-b;u=dx*math.cos(ry)-dz*math.sin(ry);w=dx*math.sin(ry)+dz*math.cos(ry)
        if abs(u)<h+r+.15 and -1<w<1.5:return True
    return False
railp=[(q[0],q[2],q[3]) for q in out['rail']]
for kind,wx,wz,r,how in FINDS:
    best=None
    if how=='wall':
        for w in WL:
            (ax,az),(bx,bz)=w['a'],w['b']
            if w['L']<2*r+.6 or w['H']<5 or math.hypot((ax+bx)/2-wx,(az+bz)/2-wz)>110:continue
            for i in range(1,24):
                t=i/24*w['L']
                if t<r+.3 or w['L']-t<r+.3:continue
                x,z=ax+(bx-ax)*i/24,az+(bz-az)*i/24;nx,nz=w['n'];d=math.hypot(x-wx,z-wz)
                if best and d>=best[0]:continue
                fx,fz=x+nx*1.3,z+nz*1.3
                if at(wd,fx,fz)<1.0 or at(cars,fx,fz,1) or at(cd,fx,fz)<.9 or beside_shop(x,z,r) or any(math.hypot(x+nx*.8-a,z+nz*.8-b)<c+r+.5 for a,b,c in hard) or any(math.hypot(x-a,z-b)<c+r for a,b,c in KEEP):continue
                best=(d,x+nx*.04,z+nz*.04,math.atan2(nx,nz))
    elif how=='rail':
        for x0,z0,ry in railp:
            x,z=x0-math.sin(ry)*1.25,z0-math.cos(ry)*1.25;d=math.hypot(x-wx,z-wz)
            if (not best or d<best[0]) and not any(math.hypot(x-a,z-b)<c+r+.3 for a,b,c in hard) and math.hypot(x-PG[0],z-PG[1])>8:best=(d,x,z,ry+math.pi)
    else:
        for i in range(9000):
            a_=i*2.39996;q=.5*math.sqrt(i);x,z=wx+math.cos(a_)*q,wz+math.sin(a_)*q
            ry=off(x,z) if at(bd,x,z,0)<9 else face(x,z)
            if how=='long':
                ry=off(x,z);u=(math.cos(ry),-math.sin(ry))
                if all(room_for(x+u[0]*k,z+u[1]*k,.55,False) for k in(-3,-2,-1,0,1,2,3)):best=(q,x,z,ry);break
            elif room_for(x,z,r,False):best=(q,x,z,ry);break
    if not best:print('no place for',kind);continue
    _,x,z,ry=best;L_=3.4 if how=='long' else r;u=(math.cos(ry),-math.sin(ry))
    for k,q_ in SOFT.items():                               # small furniture makes room
        if k in out:out[k]=[p for p in out[k] if not(abs((p[0]-x)*u[0]+(p[2]-z)*u[1])<L_+q_+.3 and abs((p[0]-x)*math.sin(ry)+(p[2]-z)*math.cos(ry))<(1.9 if how=='wall' else r+.6)+q_)]
    out.setdefault('find',[]).append([round(x,2),round(0 if at(road,x,z,0) else .15,2),round(z,2),round(ry%math.tau,3),kind]);FQ.append((kind,round(x),round(z),'wish %.0f m away'%best[0]))
print('surprises',FQ)
out['lamps']=[]
json.dump(out,open(D+'street.json','w'),separators=(',',':'))
print({k:len(v) for k,v in out.items()});print('kB',os.path.getsize(D+'street.json')//1024)
if len(sys.argv)>1:
    from PIL import Image,ImageDraw
    im=np.zeros((H,W,3),np.uint8);im[...]=(70,110,170);im[wd>0]=(205,196,178);im[(wd>0)&cars]=(90,90,95);im[(wd>0)&road&~cars]=(170,150,130);im[bd<=0]=(140,90,75);im[pd_<.3]=(235,225,120);im=Image.fromarray(im).resize((W*2,H*2));d=ImageDraw.Draw(im);F=lambda x,z:((x-X0)*Q*2,(z-Z0)*Q*2)
    C=dict(tree=('#2e9e3c',1.6),lamp=('#ffffff',.5),shop=('#ff4fa0',.9),cafe=('#ff8800',.8),cart=('#ff0000',1.2),stall=('#c000ff',1),bench=('#663300',.8),box=('#00c080',.6),pot=('#00ff90',.4),rack=('#0000ff',.8),news=('#0060ff',.6),hydrant=('#ff0000',.4),bed=('#00a000',1.3),fountain=('#00ffff',2.6),carousel=('#ff00ff',4.6))
    for k,v in out.items():
        if k in('sill','escape','ivy','lamps','span'):continue
        c,r=C.get(k,('#ffff00',.7))
        for p in v:x,y=F(p[0],p[2]);d.ellipse([x-r*4,y-r*4,x+r*4,y+r*4],fill=c)
    for p in out['span']:d.line([F(p[1],p[3]),F(p[4],p[6])],fill=['#ffe080','#ff6060','#ffb040','#80c0ff','#60ff90'][p[0]],width=2)
    im.save(sys.argv[1])
