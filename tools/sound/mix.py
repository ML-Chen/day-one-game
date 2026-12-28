import numpy as np,json,subprocess,scipy.io.wavfile as W
from lufs import lufs
SR=44100;m=json.load(open('/home/user/day-one-game/play/audio/fx/sprites.json'));N=int(60*SR);out=np.zeros((N,2));rg=np.random.default_rng(4)
def rd(p): sr,x=W.read(p);x=x.astype('f8')/32768;return x if x.ndim==2 else np.stack([x,x],1)
fx=rd('spr/fx.wav');amb=rd('spr/amb.wav');V={'music':1.1,'fx':.5,'amb':.8}
def S(name):
    L=[e for e in m['fx'] if e[0].split('#')[0]==name];e=L[rg.integers(len(L))];return fx[int(e[1]*SR):int((e[1]+e[2])*SR)]
def rate(x,r): i=np.arange(int(len(x)/r))*r;return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
def pan(x,p): a=(p+1)*np.pi/4;return x*np.array([np.cos(a),np.sin(a)])*1.2
def put(t,x,g=1):
    i=int(t*SR);n=min(len(x),N-i)
    if n>0:out[i:i+n]+=x[:n]*g
def eff(t,name,v,p=0,r=1): put(t,pan(rate(S(name),r*(1+rg.uniform(-.04,.04))),p),v*V['fx'])
def curve(pts): return np.interp(np.arange(N)/SR,[a for a,_ in pts],[b for _,b in pts])
def bed(name,pts):
    e=[e for e in m['amb'] if e[0]==name][0];x=amb[int((e[1]+.1)*SR):int((e[1]+e[2]-.1)*SR)];k=np.arange(N)%len(x);out[:]+=x[k]*curve(pts)[:,None]*V['amb']
def music(p0,p1,t0,pts,en,skip=0): # base and full version: energy moves between them
    a=rd(p0)[int(skip*SR):];b=rd(p1)[int(skip*SR):];i=int(t0*SR);n=min(len(a),len(b),N-i);e=curve(en)[i:i+n,None];out[i:i+n]+=(a[:n]*(1-e)+b[:n]*e)*curve(pts)[i:i+n,None]*V['music']
def walk(t0,t1,s,sp,v):
    t=t0;k=0
    while t<t1: eff(t,s,v,.08*(-1)**k);t+=1/sp*(1+rg.uniform(-.03,.03));k+=1
music('morning0.wav','morning.wav',.6,[(0,1),(33,1),(35.5,0)],[(0,0),(16,0),(17,1),(24,1),(27,0)],skip=0)
music('golden0.wav','golden.wav',36.5,[(0,1),(56.5,1),(60,0)],[(0,0),(47,0),(48,1),(60,1)],skip=5.4)
bed('city',[(0,.3),(33,.3),(38,.17)]);bed('leaves',[(0,.2),(12,.1),(60,.05)]);bed('murmur',[(0,0),(5,0),(10,.34),(15,.3),(19,0)]);bed('water',[(0,0),(30,0),(38,.45),(60,.45)])
walk(1,8.5,'stStone',1.9,.5);walk(16.2,24,'stAsph',3.1,.5);walk(26,32,'stStone',1.9,.5);walk(37,46,'stWood',1.9,.6);walk(47,56,'stWood',3.1,.6)
for t,p in((.4,.5),(3.1,-.5),(6.2,.7),(27.5,-.6),(30.4,.4)): eff(t,'bird',.3,p)
eff(9.2,'door',.6)
for t in(10,10.9,12.2,13.4,14.3): eff(t,'cup',.35,rg.uniform(-.7,.7))
t=11.0
for k in range(12): eff(t,'coin',.45*(.8+.2*(k%5==0)),0,2**(k*.5/12));t+=max(.055,.15-.006*k)
eff(t+.05,'register',.7);eff(20.2,'flap',.62,.3);eff(20.7,'honk',.2,-.7);eff(29,'coo',.5,-.4);eff(30.6,'shutter',.7);eff(31.1,'photoWin',.7);eff(33.5,'subway',.35)
eff(37.5,'gull',.35,.6);eff(41,'ferry',.55,.4);eff(44.6,'gull',.3,-.5);eff(46.6,'jump',.5);eff(47.2,'land',.6);eff(52,'gull',.25,.7);eff(56.2,'fan1',.7)
print('peak',abs(out).max());out*=min(1,.89/abs(out).max());f=int(1.2*SR);out[-f:]*=np.linspace(1,0,f)[:,None]
W.write('city_mix.wav',SR,(out*32767).astype('i2'));subprocess.run(['ffmpeg','-v','error','-y','-i','city_mix.wav','-c:a','libmp3lame','-b:a','192k','-map_metadata','-1','-metadata','title=Day One: city and music test mix','/tmp/claude-0/s/098053888543/scratchpad/voice/city_mix.mp3'],check=True);print(lufs('city_mix.wav'))
