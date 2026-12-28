import numpy as np,json,sys
from build_inst import *
from build_drums import bp,hp,lp,raw
from scipy.signal import butter,sosfilt,fftconvolve
G=np.random.default_rng
def T(d): return np.arange(int(d*SR))/SR
def env(t,a,d): return np.minimum(1,t/a)*np.exp(-np.maximum(t-a,0)/d)
def at(L): # [(time,signal)] -> mix
    n=max(int(t*SR)+len(y) for t,y in L);z=np.zeros(n)
    for t,y in L:i=int(t*SR);z[i:i+len(y)]+=y
    return z
def fin(y,pk=.8,rel=.03):
    r=min(len(y),int(rel*SR));y=np.array(y,'f8');y[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2;y[:40]*=np.linspace(0,1,40);return y*pk/abs(y).max()
def sw(f,d): t=T(d);return np.sin(2*np.pi*np.cumsum(f(t/d))/SR)
r0=G(3);irn=int(1.5*SR);tt=np.arange(irn)/SR;IR=lp(r0.standard_normal(irn),5200,1)*np.exp(-tt*4.6)*np.minimum(1,tt*80);IR/=np.sqrt((IR**2).sum())
def verb(y,w=.25,tail=1.0): z=np.concatenate([y,np.zeros(int(tail*SR))]);return z+w*fftconvolve(z,IR)[:len(z)]
# ---- small instruments from the note files
man_i=json.load(open('man_inst.json'));man_d=json.load(open('man_drums.json'));_c={}
def wav(n):
    if n not in _c:_c[n]=W.read(f'spr/{n}.wav')[1].astype('f4')/32767
    return _c[n]
def nt(inst,m,d,v=1,rel=.15):
    x=wav(inst);b=min(man_i[inst],key=lambda e:abs(e[0]-m));y=x[int(b[1]*SR):int((b[1]+b[2])*SR)];rate=2**((m-b[0])/12);y=np.interp(np.arange(int(len(y)/rate))*rate,np.arange(len(y)),y)
    n=min(len(y),int((d+rel)*SR));y=y[:n].copy();k=min(n,int(rel*SR));y[-k:]*=np.linspace(1,0,k)**1.5;return y*v
def dr(n,v=1):
    b=[e for e in man_d['drums'] if e[0]==n][0];return wav('drums')[int(b[1]*SR):int((b[1]+b[2])*SR)]*v
Nn={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def M(s): a=(s[1]=='#')-(s[1]=='b');return Nn[s[0]]+a+12*(int(s[1+abs(a):])+1)
fx=[]
def add(name,y,pk=.8,rel=.03):fx.append((name,fin(y,pk,rel)))
# ---------------------------------------------------------------- feet: heel, then toe
def thump(f,d):t=T(d*5);return np.sin(2*np.pi*(f*t+f*.25*d*(1-np.exp(-t/(d*.6)))))*np.exp(-t/d)
def grit(d,lo,hi,seed,dens=60,a=.003):
    r=G(seed);n=int(d*SR);t=np.arange(n)/SR;e=np.minimum(1,t/a)*np.exp(-t/(d*.28));x=bp(r.standard_normal(n),lo,hi,1)*e
    g=np.zeros(n);k=r.integers(0,n,dens);g[k]=r.standard_normal(dens)*e[k];return x+bp(g,lo,hi,1)*9
def modes(L,d=.16):t=T(d);return sum(a*np.sin(2*np.pi*f*t)*np.exp(-t/q) for f,a,q in L)
for i in range(5):
    r=G(100+i);j=1+.08*(r.random(6)-.5);gap=.062+.012*r.random();tv=.42+.2*r.random()
    add(f'stStone#{i}',at([(0,thump(150*j[0],.012)*.9),(0,grit(.07,700,4200,100+i,24)*.5),(gap,grit(.08,1200,6000,150+i,40)*.5*tv)]),.75)
    add(f'stWood#{i}',at([(0,modes(((118*j[0],1,.034),(205*j[1],.8,.026),(342*j[2],.5,.018),(610*j[3],.28,.01)))),(0,grit(.03,900,3500,120+i,10)*.3),(gap+.01,modes(((230*j[4],.8,.02),(410*j[5],.5,.013)),.12)*tv),(gap+.01,grit(.05,1200,4200,170+i,14)*.25*tv)]),.75)
    add(f'stAsph#{i}',at([(0,thump(110*j[0],.013)*.7),(0,grit(.09,450,3000,140+i,70)*.75),(gap,grit(.09,800,4500,190+i,60)*.6*tv)]),.75)
    add(f'stGrass#{i}',at([(0,thump(85*j[0],.016)*.7),(0,grit(.17,1300,7000,160+i,90,.03)*.5),(gap+.01,grit(.13,2200,8500,180+i,60,.025)*.4)]),.7)
    add(f'stIn#{i}',at([(0,thump(135*j[0],.018)),(0,grit(.035,500,2600,200+i,8)*.35),(gap,grit(.05,900,3500,210+i,10)*.4*tv)]),.7)
def bub(f,d,up=1.5): t=T(d);return np.sin(2*np.pi*(f*t+f*(up-1)*t*t/(2*d)))*np.exp(-t/(d*.33))*np.minimum(1,t/.002)
for i in range(4):
    r=G(220+i);add(f'stWater#{i}',at([(0,bp(r.standard_normal(int(.2*SR)),500,5500,1)*env(T(.2),.006,.045)),(0,thump(120,.014)*.4)]+[(.03+.13*r.random(),bub(500+900*r.random(),.05+.04*r.random())*.35) for _ in range(6)]),.7)
# ---------------------------------------------------------------- body and water
add('jump',at([(0,sw(lambda u:210+260*u**.7,.17)*env(T(.17),.02,.06)*.7),(0,bp(G(1).standard_normal(int(.18*SR)),600,2600,1)*np.sin(np.pi*T(.18)/.18)**2*.5)]),.55)
for i in range(2): add(f'land#{i}',at([(0,thump(78+8*i,.045)),(0,grit(.12,250,1800,240+i,40)*.5),(.05,grit(.07,900,4000,245+i,20)*.25)]),.8)
r=G(5);add('splash',at([(0,bp(r.standard_normal(int(.9*SR)),350,6500,1)*env(T(.9),.012,.16)),(.02,thump(95,.05)*.8)]+[(.08+.6*r.random()**1.3,bub(350+1100*r.random(),.05+.06*r.random(),1.8)*.4*r.random()) for _ in range(26)]),.8,.2)
r=G(6);t=T(1.6);add('pour',at([(0,bp(r.standard_normal(len(t)),700,4500,1)*np.minimum(1,t/.08)*np.minimum(1,(1.6-t)/.2)*(.35+.05*np.sin(2*np.pi*9*t))*.5)]+[(x,bub(380+420*x+260*r.random(),.045+.03*r.random(),1.5)*.35*(.5+r.random())) for x in np.sort(r.random(85)*1.45)]),.6,.15)
# ---------------------------------------------------------------- interface: marimba, kalimba and wood, all in G
add('pop',at([(0,sw(lambda u:380+520*u**.6,.075)*env(T(.075),.004,.028)),(0,nt('marimba',79,.12,3)*.5)]),.6)
add('back',at([(0,sw(lambda u:640-300*u**.6,.085)*env(T(.085),.004,.03)),(0,nt('marimba',72,.12,3)*.5)]),.6)
for i,f in enumerate((520,680,840,1000)): add(f'bubble#{i}',at([(0,bub(f,.13,1.7)),(.008,bub(f*1.9,.05,1.5)*.25)]),.6)
add('tick',dr('blkA')[:int(.09*SR)],.6)
add('stamp',at([(0,thump(92,.05)),(0,dr('rim')*.5),(.012,grit(.09,300,2200,9,30)*.5)]),.8)
def seq(L,w=.22,tail=.9): return verb(at([(t,nt(i,M(n) if isinstance(n,str) else n,d,v)) for t,i,n,d,v in L]),w,tail)
add('pick',seq([(0,'kalimba','D5',.5,1),(.07,'kalimba','G5',.7,1),(.07,'glock','D6',.6,.5)],.18,.4),.6,.3)
add('key',seq([(k*.085,'vibes',n,1.0,.8) for k,n in enumerate(('D5','G5','B5','E6'))]+[(.26,'glock','G6',1.2,.5),(.34,'glock','D7',1.2,.35)],.28,.6),.65,.5)
add('good',seq([(0,'marimba','G4',.3,1),(0,'marimba','B4',.3,1),(.1,'marimba','D5',.3,1.1),(.2,'marimba','G5',.5,1.2),(.2,'pizz','G3',.5,1),(.2,'pizz','B4',.4,.8),(.2,'glock','B5',.9,.7),(.3,'glock','G6',1.1,.6)],.22,.5),.7,.4)
# funny, never harsh: a tired trombone, a confused bassoon, a wobbly saw
bone=lambda b:raw('bone__'+b,.75,.15,.8,80,3200)
bs=lambda b,d=.3:raw('bsn__PSBassoon_'+b+'_v2_rr1',d,.08,.8,60)
add('wrong#0',verb(at([(0,bone('Trombone_Fall_A#2_1')[:int(.17*SR)]*np.linspace(1,0,int(.17*SR))**.5),(.2,bone('Trombone_Fall_G2_1'))]),.16,.4),.6,.3)
add('wrong#1',verb(at([(0,bs('C3',.2)),(.17,bs('A2',.2)),(.36,bs('F1',.5)),(.36,dr('kick2',.4))]),.16,.4),.6,.3)
add('wrong#2',verb(at([(0,raw('drum__flexatone1',.9,.35,.5,300)*.8),(0,bs('G2',.18)),(.42,bone('Trombone_Fall_D2_1')*.9)]),.14,.4),.6,.3)
def boing(f0,f1,rate): t=T(.62);f=f0+(f1-f0)*(t/.62)**.6;v=1+.32*np.exp(-t/.2)*np.sin(2*np.pi*rate*t);p=2*np.pi*np.cumsum(f*v)/SR;return (np.sin(p)+.35*np.sin(2*p)+.12*np.sin(3*p))*env(t,.003,.17)
add('boing#0',boing(150,300,17),.7,.1);add('boing#1',boing(190,250,13),.7,.1)
add('bounce',at([(0,thump(170,.03)),(0,grit(.03,400,2000,1,6)*.3),(.17,thump(190,.026)*.55),(.29,thump(215,.02)*.3),(.37,thump(240,.016)*.16)]),.75)
# money
def bellp(f,d,P): t=T(d*4);return sum(a*np.sin(2*np.pi*f*k*t+k)*np.exp(-t/(d*q)) for k,a,q in P)*np.minimum(1,t/.001)
COIN=((1,1,1),(1.47,.5,.7),(2.09,.6,.5),(2.76,.3,.35),(3.55,.22,.25))
for i,f in enumerate((2350,2510)): add(f'coin#{i}',at([(0,bellp(f,.05,COIN)),(.045,bellp(f*1.335,.085,COIN)*.8),(0,dr('blkA')[:int(.05*SR)]*.12)]),.55,.06)
r=G(8);add('register',verb(at([(0,dr('rim')*.6),(.035,dr('blkB')*.5),(.05,thump(120,.03)*.6),(.09,bp(r.standard_normal(int(.14*SR)),1200,5200,1)*np.sin(np.pi*T(.14)/.14)*.28),(.2,bellp(2093,.36,((1,1,1),(2.0,.35,.7),(2.76,.4,.5),(5.4,.2,.25)))*.55),(.2,bellp(2637,.33,((1,.6,1),(2.76,.25,.5)))*.4),(.27,bp(r.standard_normal(int(.2*SR)),300,1600,1)*env(T(.2),.05,.05)*.5),(.43,thump(105,.045)*.7),(.43,dr('kick2')*.4)]+[(.46+.13*r.random(),bellp(2900+1500*r.random(),.03,COIN)*.14) for _ in range(6)]),.12,.4),.7,.3)
add('shutter',at([(0,dr('blkA')[:int(.05*SR)]*.8),(.003,bp(r.standard_normal(int(.03*SR)),2500,9000,1)*env(T(.03),.001,.006)),(.052,bp(r.standard_normal(int(.05*SR)),1500,7000,1)*env(T(.05),.001,.009)*.9),(.052,thump(210,.008)*.6),(.09,sw(lambda u:900+200*u,.13)*np.sin(np.pi*T(.13)/.13)*.06)]),.7)
hb=raw('drum__HB_1',1.1,.6,.6,600)
def rs(y,k): return np.interp(np.arange(int(len(y)/k))*k,np.arange(len(y)),y)
add('door',verb(at([(0,hb),(.11,rs(hb,1.12)*.7),(.2,rs(hb,.94)*.55),(.31,rs(hb,1.12)*.4),(.45,hb*.25)]),.15,.3),.6,.5)
add('bike',at([(0,rs(hb,1.6)[:int(.5*SR)]),(.16,rs(hb,1.6)*.9)]),.5,.4)
# ---------------------------------------------------------------- race and rewards, in G so they sit well with the music
add('count',seq([(0,'marimba','D5',.3,1.4),(0,'glock','D6',.4,.5),(0,'pizz','D4',.4,1)],.15,.3),.65,.2)
add('go',seq([(0,'marimba','G5',.4,1.4),(0,'marimba','D5',.4,1.1),(0,'glock','G6',.9,.7),(0,'pizz','G3',.5,1.2),(0,'trump','B4',.5,1.1),(0,'trump','G4',.5,1.0)],.22,.6),.75,.4)
add('fan1',seq([(0,'pizz','G3',.3,1),(0,'vibes','B4',.6,.8),(.11,'vibes','D5',.6,.8),(.22,'vibes','G5',1.1,1),(.22,'pizz','D4',.4,1),(.22,'clar','B4',.7,.6),(.22,'flute','G5',.8,.7),(.33,'glock','D7',1.0,.4)],.26,.8),.7,.5)
def fanfare(big):
    L=[];b=.17
    for t0,n,d in ((0,'G4',1),(1,'B4',1),(2,'D5',1),(3,'G5',2.4),(5.4,'E5',.8),(6.2,'G5',.8),(7,'A5',2)):
        t=b*t0;L+=[(t,'trump',n,d*b,1),(t,'clar',M(n)-12,d*b,.7),(t,'flute',M(n)+12 if M(n)<76 else n,d*b,.55),(t,'marimba',n,.3,.8)]
    for t0,ns,bs_ in((0,('B3','D4'),'G2'),(3,('B3','D4','G4'),'G2'),(5.4,('G3','C4','E4'),'C2'),(7,('F#3','C4','D4'),'D2')):
        t=t0*b;L+=[(t,'piano',n,.5,.7) for n in ns]+[(t,'bass',bs_,.7,.8),(t,'pizz',M(bs_)+12,.4,.8)]
    e=[(0,dr('kick',.6)),(3*b,dr('kick',.7)),(3*b,dr('tapC',.4)),(7*b,dr('kick',.6))]
    if big:
        t=9.3*b
        for k,n in enumerate(('B5','A5','B5')): L+=[(t+k*b*.8,'trump',n,b*.75,1),(t+k*b*.8,'flute',n,b*.75,.6),(t+k*b*.8,'marimba',M(n)-12,.2,.8)]
        t+=3*b
        L+=[(t,'trump','D5',1.7,.9),(t,'trump','G5',1.7,1),(t,'trump','B4',1.7,.8),(t,'flute','D6',1.7,.7),(t,'clar','G4',1.7,.7),(t,'strings','B4',1.9,.7),(t,'strings','D5',1.9,.6),(t,'bass','G2',1.6,.9),(t,'piano','G3',1.5,.8),(t,'piano','B3',1.5,.8),(t,'piano','D4',1.5,.8),(t,'piano','G2',1.5,.8)]
        L+=[(t+.09*k,'harp',n,1.4,.7) for k,n in enumerate(('G3','B3','D4','G4','B4','D5','G5','B5','D6','G6'))]+[(t+.12*k+.1,'glock',n,1.2,.4) for k,n in enumerate(('G6','B6','D7'))]
        e+=[(max(0,t-1.6),dr('swell',.5)),(t,dr('kick',.9)),(t,dr('rideA',.4)),(t,dr('chimes',.4))]+[(t-.6+.2*k,dr('snare',.3+.1*k)) for k in range(3)]
    else:
        t=9.6*b;L+=[(t,'vibes','G5',1.3,.8),(t,'glock','G6',1.2,.5),(t,'bass','G2',1.1,.9),(t,'piano','B3',1.1,.8),(t,'piano','D4',1.1,.8),(t,'trump','G5',.9,.9),(t,'trump','B4',.9,.7),(t,'clar','D5',.9,.6),(t,'pizz','G3',.5,1)];e+=[(t,dr('kick',.7)),(t,dr('tri',.4))]
    return verb(at([(tt,nt(i,M(n) if isinstance(n,str) else n,d,v)) for tt,i,n,d,v in L]+e),.24,1.0)
add('fan2',fanfare(False),.75,.6);add('fan3',fanfare(True),.8,.9)
# ---------------------------------------------------------------- animals
def coo(seed,L): # soft whistle through the nose, rolled
    r=G(seed);o=[]
    for t0,d,f0,f1,f2,v,roll in L:
        u=T(d)/d;f=np.interp(u,[0,.35,1],[f0,f1,f2]);p=2*np.pi*np.cumsum(f)/SR;a=np.sin(np.pi*u)**.6*(1-(roll*.55)*(.5+.5*np.sin(2*np.pi*(24+r.random()*3)*T(d))));o.append((t0,(np.sin(p)+.22*np.sin(2*p)+.07*np.sin(3*p)+.02*lp(r.standard_normal(len(u)),900))*a*v))
    return at(o)
add('coo#0',coo(1,[(0,.22,300,345,330,.6,1),(.26,.55,330,430,350,1,1),(.86,.3,360,395,300,.7,.3)]),.6,.05);add('coo#1',coo(2,[(0,.5,310,410,340,1,1),(.56,.28,350,380,290,.7,.4)]),.6,.05);add('coo#2',coo(3,[(0,.18,320,350,330,.5,.5),(.21,.18,330,365,340,.6,.5),(.43,.62,340,455,330,1,1)]),.6,.05)
add('photoWin',at([(0,seq([(0,'kalimba','G4',.4,1),(.12,'kalimba','B4',.4,1),(.24,'kalimba','D5',.4,1),(.36,'vibes','G5',1,1),(.36,'pizz','G3',.5,1),(.36,'pizz','B3',.5,.8),(.48,'glock','B6',1,.4),(.6,'glock','G6',1,.45)],.24,.7)),(.72,fin(coo(4,[(0,.2,340,380,360,.7,1),(.23,.42,370,470,380,1,1)]))*.11)]),.7,.4)
def wings(r,n,rate,v0): # one pigeon leaving: clap, clap, then softer beats
    L=[]
    for k in range(n):
        t0=k/rate*(1+.015*k);v=v0*(1-k/(n+3))**1.1;L+=[(t0,bp(r.standard_normal(int(.075*SR)),320,3200,1)*env(T(.075),.012,.018)*v),(t0+.012,bp(r.standard_normal(int(.02*SR)),1200,5200,1)*env(T(.02),.001,.004)*v*.8*(1 if k<5 else .4))]
    return at(L)
for i in range(3): # a whole flock bursts up
    r=G(30+i);n=int(1.15*SR);u=np.linspace(0,1,n);air=sum(bp(r.standard_normal(n),a,b,1)*np.exp(-((u-c)/w)**2)*g for a,b,c,w,g in((250,900,.18,.16,.5),(500,2200,.32,.2,.5),(900,3600,.5,.24,.28)))
    add(f'flap#{i}',at([(0,air*.55)]+[(.22*r.random()**1.5,wings(r,r.integers(7,11),r.uniform(8.5,12),r.uniform(.45,1))) for _ in range(8)]),.75,.25)
r=G(39);add('flutter',wings(r,8,10.5,1),.6,.1)
def gull(seed,calls):
    r=G(seed);o=[]
    for t0,d,fa,fb,fc,v in calls:
        t=T(d);u=t/d;f=np.interp(u,[0,.18,.5,1],[fa,fb,fb*.93,fc])*(1+.012*np.sin(2*np.pi*(7+2*r.random())*t));p=2*np.pi*np.cumsum(f)/SR;am=1+.35*np.sin(2*np.pi*(68+10*r.random())*t)*np.interp(u,[0,.4,1],[.3,.6,1])
        s=sum(np.sin(k*p)*a for k,a in((1,.5),(2,1),(3,.8),(4,.45),(5,.25),(6,.12)))*am+bp(r.standard_normal(len(t)),1500,5000,1)*.35;o.append((t0,bp(s,900,4800,1)*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.06)**1.2*v))
    return verb(at(o),.3,.7)
add('gull#0',gull(1,[(0,.42,700,1130,760,1)]),.6,.4);add('gull#1',gull(2,[(0,.3,720,1080,820,.8),(.36,.34,740,1160,800,1),(.77,.26,720,1090,800,.8),(1.08,.22,700,1020,790,.6)]),.6,.4)
add('gull#2',gull(3,[(k*.21*(1-.02*k),.16,820,1050+20*(k%2),900,.6+.4*np.sin(np.pi*k/7)) for k in range(7)]),.6,.4)
def bird(seed,kind):
    r=G(seed);o=[];t0=0
    for k in range((3,4,2,4)[kind]):
        d=(.06,.04,.12,.035)[kind];b=(4100,5000,3600,4600)[kind]*(1+.05*(r.random()-.5));u=T(d)/d
        f=b*(1+(.22*np.sin(np.pi*u) if kind==0 else -.25*u if kind==1 else .12*np.sin(2*np.pi*u*2.5) if kind==2 else .18*u));p=2*np.pi*np.cumsum(f)/SR;o.append((t0,(np.sin(p)+.1*np.sin(2*p))*np.sin(np.pi*u)**.8*(.6+.4*r.random())));t0+=d+(.06,.04,.05,.035)[kind]*(1+.3*r.random())
    return verb(at(o),.22,.3)
for i in range(4): add(f'bird#{i}',bird(40+i,i),.45,.25)
d=3.0;t=T(d);r=G(70);ph=np.cumsum(25.5+1.2*np.sin(2*np.pi*.33*t))/SR;pul=np.exp(-((ph%1))/.16);br=np.where((t%1.5)<.85,1,.72);y=(bp(pul*r.standard_normal(len(t)),90,900,1)+bp(pul-pul.mean(),60,420,1)*1.6)*br;y=lp(y,1100,1)*np.minimum(1,t/.6)*np.minimum(1,(d-t)/.7);add('purr',y,.6,.1)
r=G(71);add('squeak',at([(t0,(lambda u,f:(np.sin(2*np.pi*np.cumsum(f)/SR)+.5*np.sin(4*np.pi*np.cumsum(f)/SR))*np.sin(np.pi*u)**.6)(np.linspace(0,1,int(dd*SR)),np.interp(np.linspace(0,1,int(dd*SR)),[0,.3,1],[a,b,c]))*v) for t0,dd,a,b,c,v in((0,.05,1700,2500,1900,1),(.075,.045,1650,2350,1800,.9),(.14,.04,1600,2250,1750,.8),(.2,.075,1700,2400,1300,.7))]),.5)
# ---------------------------------------------------------------- voices without words
FM={'a':((800,90),(1250,110),(2700,170)),'e':((520,80),(1900,120),(2600,170)),'i':((320,70),(2300,130),(3000,180)),'o':((480,80),(900,100),(2500,170)),'u':((350,70),(750,90),(2400,170)),'@':((560,90),(1450,120),(2500,170))}
def reson(x,f,bw): r_=np.exp(-np.pi*bw/SR);return lfilter([1-r_],[1,-2*r_*np.cos(2*np.pi*f/SR),r_*r_],x)
def vox(f0,d,vow,r,scale=1.0,breath=.02):
    n=int(d*SR);t=np.arange(n)/SR;f=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(f0)),f0)*(1+.01*np.sin(2*np.pi*(5+r.random())*t+6*r.random())+.006*np.interp(np.arange(n),np.linspace(0,n,24),r.standard_normal(24)))
    ph=np.cumsum(f)/SR;g=np.diff(np.maximum(0,np.sin(2*np.pi*ph))**2.2,prepend=0)*30+r.standard_normal(n)*breath;y=np.zeros(n);w=np.linspace(0,1,n)**.8
    for k,(a,b) in enumerate(zip(FM[vow[0]],FM[vow[-1]])): y+=(1,.7,.35)[k]*(reson(g,a[0]*scale,a[1])*(1-w)+reson(g,b[0]*scale,b[1])*w)
    return y/(abs(y).max()+1e-9)
def crowd(seed,kind):
    r=G(seed);o=[]
    if kind=='cheer':
        for k in range(13):
            f=r.uniform(270,430);d=r.uniform(.75,1.15);y=vox([f*.8,f*1.12,f*1.05,f*.82],d,'ei' if k%3 else 'ao',r,1.2);u=np.linspace(0,1,len(y));o.append((r.random()*.16,y*np.minimum(1,u/.08)*(1-u)**.7*r.uniform(.5,1)))
        o+=[(.25+.17*k+.03*r.random(),dr('clapA' if k%2 else 'clapB')*.35) for k in range(6)]
    else:
        for k in range(8):
            f=r.uniform(230,400);t0=r.random()*.25;gap=r.uniform(.15,.19)
            for j in range(r.integers(4,7)):
                y=vox([f*1.12,f*.9],.11,'a@',r,1.15,.05);u=np.linspace(0,1,len(y));o.append((t0,y*np.sin(np.pi*u)**.7*(1-.12*j)*r.uniform(.6,1)));t0+=gap;f*=.965
    return verb(lp(at(o),4200,1),.22,.5)
if __name__=='__main__':
    add('cheer',crowd(1,'cheer'),.65,.4);add('laugh#0',crowd(2,'laugh'),.6,.4);add('laugh#1',crowd(5,'laugh'),.6,.4)
    def woof(f,seed): r=G(seed);y=vox([f*1.1,f*1.35,f*.75],.17,'oa',r,.95,.12);u=np.linspace(0,1,len(y));return y*np.minimum(1,u/.06)*(1-u)**1.1
    add('woof#0',verb(woof(230,1),.12,.25),.65,.2);add('woof#1',verb(at([(0,woof(250,2)*.8),(.26,woof(240,3))]),.12,.25),.65,.2)
    y=vox([430,640,700,610,430],.62,'ia',G(9),1.35,.03);u=np.linspace(0,1,len(y));add('meow',verb(y*np.minimum(1,u/.12)*(1-u)**.6,.12,.2),.55,.2)
    def beep(L):
        o=[]
        for t0,d,a,b in L:
            n=int(d*SR);p=2*np.pi*np.cumsum(np.linspace(a,b,n))/SR;o.append((t0,(np.sin(p)+.3*np.sin(3*p+.8*np.sin(2*np.pi*31*np.arange(n)/SR)))*np.sin(np.pi*np.linspace(0,1,n))**.4))
        return at(o)
    add('robot#0',beep([(0,.09,880,900),(.1,.09,1175,1190),(.2,.14,988,1480)]),.5);add('robot#1',beep([(0,.07,1320,1200),(.09,.07,1200,1500),(.18,.07,990,990),(.27,.12,1180,1580)]),.5);add('robot#2',beep([(0,.16,740,1240),(.19,.1,1240,1100)]),.5)
    add('robotSad',beep([(0,.15,784,760),(.17,.15,659,640),(.34,.4,523,380)]),.5)
    r=G(11);add('roll',at([(0,bp(r.standard_normal(int(.5*SR)),70,420,1)*env(T(.5),.05,.16)),(.02,bp(r.standard_normal(int(.45*SR)),900,2600,1)*env(T(.45),.08,.12)*.12)]),.65,.1)
    q=T(.24);add('truck',at([(k*.5,(np.sin(2*np.pi*980*q)+.25*np.sin(2*np.pi*2940*q))*np.minimum(1,q/.01)*np.minimum(1,(.24-q)/.02)) for k in range(3)]),.4)
    n=int(.42*SR);u=np.linspace(0,1,n);x=r.standard_normal(n);add('whoosh',sum(bp(x,a,b,1)*np.exp(-((u-c)/.16)**2) for a,b,c in((300,900,.25),(600,1800,.45),(1200,3400,.62),(700,2000,.8)))*np.sin(np.pi*u),.6,.05)
    t=T(1.1);u=t/1.1;p=2*np.pi*np.cumsum(300+1500*u**1.6)/SR;add('rewind',verb(at([(0,(np.sin(p)+.3*np.sin(2*p))*(.55+.45*np.sin(2*np.pi*np.cumsum(9+22*u)/SR))*np.sin(np.pi*u)**.5*.35)]+[(k*.09,nt('glock',84+2*k,.3,2)) for k in range(11)]),.2,.4),.6,.3)
    # ---------------------------------------------------------------- far city sounds
    d=2.7;t=T(d);e=np.minimum(1,t/.16)**1.2*np.minimum(1,(d-t)/.35);o=0
    for f,v in((138.6,1),(174.6,.8),(277.6,.25)):
        p=2*np.pi*np.cumsum(f*(1-.012*np.exp(-t/.12)))/SR;o=o+v*sum(np.sin(k*p+k*k)*k**-.9*np.exp(-k*f/900) for k in range(1,12))
    y=(o+lp(G(1).standard_normal(len(t)),700)*.25)*e;z=np.concatenate([y,np.zeros(int(1.6*SR))]);w=fftconvolve(z,lp(G(2).standard_normal(int(2*SR)),1100,1)*np.exp(-T(2)*2.3))[:len(z)];w*=.5*np.sqrt((y**2).mean()/(w[:len(y)]**2).mean());z=z+w;zz=z.copy()
    for dl,g in((.38,.3),(.71,.18)): zz[int(dl*SR):]+=g*z[:-int(dl*SR)]
    add('ferry',lp(zz,1500,1),.7,.9)
    t=T(4.6);f=262.;P=((.5,.55,4.5),(1,.8,2.6),(1.19,.75,2.2),(1.5,.35,1.4),(2,1,1.5),(2.51,.4,.8),(2.66,.35,.7),(3.01,.45,.6),(4.1,.35,.4),(5.4,.2,.25),(6.8,.12,.15))
    y=sum(a*(np.sin(2*np.pi*f*k*t+k*3)+.5*np.sin(2*np.pi*f*k*1.0021*t))*np.exp(-t/dd) for k,a,dd in P)*np.minimum(1,t/.004);y[:900]+=bp(G(3).standard_normal(900),800,3500)*np.exp(-np.arange(900)/200)*1.2;add('church',lp(verb(y,.4,.1),2600,1),.7,1.6)
    add('xwalk',at([(k*.17,sw(lambda u:2500-700*u,.09)*np.sin(np.pi*T(.09)/.09)) for k in range(2)]),.4)
    r=G(21);d=6.5;t=T(d);e=np.sin(np.pi*t/d)**1.6;y=bp(r.standard_normal(len(t)),38,150,2)*e*2.2+bp(r.standard_normal(len(t)),150,420,1)*e*.35;cl=[]
    for k in range(14):
        tm=.7+k*.38;v=np.interp(tm,[0,3.2,6.5],[.1,1,.05]);cl+=[(tm,thump(105,.03)*v),(tm+.1,thump(95,.035)*v*.9),(tm,grit(.05,300,1500,k,10)*v*.16),(tm+.1,grit(.05,300,1500,k+40,10)*v*.16)]
    add('subway',at([(0,y*.5/abs(y).max()),(0,at(cl)*.32)]),.75,.5)
    CUP=((1,1,1),(2.32,.6,.6),(3.9,.4,.4),(5.6,.25,.25))
    for i,f in enumerate((1850,2240,2620,1540)):
        r=G(60+i);add(f'cup#{i}',at([(0,bellp(f,.045,CUP)),(0,dr('blkA')[:int(.03*SR)]*.15)]+([(.09+.05*r.random(),bellp(f*1.21,.03,CUP)*.5)] if i%2 else [])),.45,.05)
    def honk(f,L): return lp(verb(at([(t0,sum(sum(np.sin(2*np.pi*k*ff*T(d))*k**-1.1 for k in range(1,8)) for ff in(f,f*1.26))*np.minimum(1,T(d)/.012)*np.minimum(1,(d-T(d))/.03)) for t0,d in L]),.9,1.0),1300,1)
    add('honk#0',honk(392,[(0,.13),(.2,.3)]),.5,.6);add('honk#1',honk(349,[(0,.42)]),.5,.6);add('honk#2',honk(466,[(0,.1),(.16,.1)]),.5,.6)
    # --- fireworks: a soft whistle going up, then a round boom; and a small "wow" for a great view. Keep new sounds at the end so older offsets stay true.
    r=G(300);d=1.5;t=T(d);u=t/d;f=520+900*(1-(1-u)**2)+14*np.sin(2*np.pi*7*t);wh=np.sin(2*np.pi*np.cumsum(f)/SR)*(.5+.5*u)*np.minimum(1,t/.12)*np.minimum(1,(d-t)/.25)
    air=bp(r.standard_normal(len(t)),700,2600,1)*(1-u)**1.2*np.minimum(1,t/.02);puff=thump(110,.05)*.8
    add('fwUp',verb(at([(0,wh*.32),(0,air*.16),(0,puff)]),.35,.5),.5,.3)
    def boom(seed,f0,crack):
        r=G(seed);d=1.5;t=T(d);body=np.sin(2*np.pi*np.cumsum(f0*(.55+.45*np.exp(-t*9)))/SR)*np.exp(-t*4.2)*np.minimum(1,t/.004)
        up=np.sin(2*np.pi*np.cumsum(2.9*f0*(.62+.38*np.exp(-t*12)))/SR)*np.exp(-t*5.5)*np.minimum(1,t/.004);roll=bp(r.standard_normal(len(t)),170,900,1)*np.exp(-t*3.4)*np.minimum(1,t/.008);air=bp(r.standard_normal(len(t)),500,2400,1)*np.exp(-t*11)*np.minimum(1,t/.006)
        ev=[(0,body*.42),(0,up*.62),(0,roll*1.5),(0,air*.4)]
        if crack:
            for k in range(46): q=.35+1.5*r.random()**1.25;L=int(.012*SR);ev.append((q,bp(r.standard_normal(L),1800,6500,1)*np.exp(-np.arange(L)/SR*380)*(.10+.16*r.random())*(1.15-q/2)))
        return verb(at(ev),.55,.9)
    add('fwBang#0',boom(310,92,False),.8,.9);add('fwBang#1',boom(311,78,True),.8,.7)
    add('wow',seq([(i*.075,'harp',n,1.6,.55+.05*i) for i,n in enumerate(('F3','C4','G4','A4','C5','E5','G5','A5'))]+[(.62,'vibes','C6',1.8,.7),(.62,'vibes','E5',1.8,.6),(.62,'strings','A4',1.6,.4),(.62,'strings','E4',1.6,.4),(.62,'pizz','F3',.8,.8),(.80,'glock','G6',1.4,.35),(.95,'glock','C7',1.4,.28)],.34,.9),.6,.9)
    # calling a dog: two short whistled notes, the second one sliding up
    def wst(d,pts,seed):
        t=T(d);u=t/d;f=np.interp(u,[q[0] for q in pts],[q[1] for q in pts]);k=int(.02*SR);f=np.convolve(np.pad(f,k,'edge'),np.ones(2*k+1)/(2*k+1),'valid')[:len(t)];ph=2*np.pi*np.cumsum(f)/SR
        n=bp(G(seed).standard_normal(len(t)),1500,3600,1)*.10;return (np.sin(ph)+.06*np.sin(2*ph)+n)*np.minimum(1,t/.018)*np.minimum(1,(d-t)/.05)*(.8+.2*np.sin(np.pi*u))
    add('whistle',verb(at([(0,wst(.17,[(0,1500),(.35,1760),(1,1740)],401)*.85),(.23,wst(.27,[(0,1560),(.3,1850),(.75,2350),(1,2330)],402))]),.10,.18),.55,.08)
    # a wet dog shakes: ears flap left and right, faster and then slower, drops fly, the tag on the collar jingles
    r=G(410);ev=[];q=.02;k=0
    while q<1.02:
        v=np.sin(np.pi*min(1,(q+.12)/1.2))**.7;d=.055;t=T(d);lo,hi=((420,1900),(620,2700))[k%2]
        ev.append((q,(bp(r.standard_normal(len(t)),lo,hi,1)*1.5*np.exp(-t*60)+np.sin(2*np.pi*(230 if k%2 else 185)*t)*np.exp(-t*75)*.7)*np.minimum(1,t/.0015)*v))
        if k%3==1: ev.append((q+.01,bellp(5200+300*(k%4),.02,((1,1,1),(1.52,.5,.7)))*.07*v))
        q+=.047+.05*abs(q-.45);k+=1
    for _ in range(20):
        q=.12+1.02*r.random();d=.035;t=T(d);f=1300+1700*r.random();ev.append((q,np.sin(2*np.pi*np.cumsum(f*(1+.5*t/d))/SR)*np.exp(-t*110)*np.minimum(1,t/.002)*(.10+.14*r.random())))
    add('shake',at(ev)[:int(1.22*SR)],.7,.06)
    # small speakers play little below 200 Hz: give the deep sounds more of their upper part (same length, same loudest point)
    def lift(y,share):
        from scipy.signal import sosfiltfilt,butter as bw;b=sosfiltfilt(bw(4,230,'hp',fs=SR,output='sos'),y);a=y-b;ea,eb=(a**2).sum(),(b**2).sum();g=min(7,np.sqrt(share/(1-share)*ea/max(eb,1e-9)));z=a+b*max(1,g);z[:26]*=np.linspace(0,1,26);return z*abs(y).max()/abs(z).max()
    UP={'land':.5,'stamp':.5,'stIn':.45,'purr':.5,'subway':.4,'stWood':.55}
    fx[:]=[(n,lift(y,UP[n.split('#')[0]]) if n.split('#')[0] in UP else y) for n,y in fx]
    for n,y in fx:
        if not np.isfinite(y).all(): print('BAD',n)
    sprite('fx',[((n,),y) for n,y in fx],'5');json.dump({'fx':man['fx']},open('man_fx.json','w'))
    print(' '.join(f'{n}:{len(y)/SR:.2f}' for n,y in fx))
