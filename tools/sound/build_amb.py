import numpy as np,json,subprocess,os
from build_fx import *
import scipy.io.wavfile as W
# Seamless loops: everything is written into a circle, filters run in the frequency domain, so the end meets the beginning.
def ring(n): return np.zeros(n)
def put(z,t,y):
    i=int(t*SR)%len(z);idx=(i+np.arange(len(y)))%len(z);np.add.at(z,idx,y)
def cnoise(n,lo,hi,seed,slope=0,soft=1.0): # circular filtered noise, slope in dB/octave
    r=G(seed);f=np.fft.rfftfreq(n,1/SR);S=(r.standard_normal(len(f))+1j*r.standard_normal(len(f)));m=1/np.sqrt((1+(lo/np.maximum(f,1e-3))**(4*soft))*(1+(f/hi)**(4*soft)));m*=(np.maximum(f,20)/1000)**(slope/6.02);m[0]=0;y=np.fft.irfft(S*m,n);return y/y.std()
def cslow(n,cyc,seed,lo=0,hi=1): # slow circular curve made of a few whole-number cycles
    r=G(seed);t=np.arange(n)/n*2*np.pi;y=sum(np.cos(k*t+r.random()*6.28)*r.uniform(.4,1)/np.sqrt(k) for k in cyc);y=(y-y.min())/(y.max()-y.min());return lo+(hi-lo)*y
def cverb(z,w,dec=3.2,cut=3500): # circular room
    n=len(z);r=G(9);ir=np.zeros(n);k=min(n,int(1.6*SR));ir[:k]=lp(r.standard_normal(k),cut,1)*np.exp(-np.arange(k)/SR*dec);ir/=np.sqrt((ir**2).sum());return z+w*np.fft.irfft(np.fft.rfft(z)*np.fft.rfft(ir),n)
loops={}
def st(L,Rr): return np.stack([L,Rr],1)
# city: a soft low hum with a few cars far away moving across, and the air of the avenues
n=int(12*SR);L=cnoise(n,45,170,1,-3)*.55;Rr=cnoise(n,45,170,2,-3)*.55;c=cnoise(n,60,240,3,-3)*.6;L+=c;Rr+=c;air=cslow(n,(1,2,3),4,.5,1);L+=cnoise(n,250,1100,5,-4)*.16*air;Rr+=cnoise(n,250,1100,6,-4)*.16*air
t=np.arange(n)/SR
for k,(tc,wd,p0,g) in enumerate(((1.6,1.5,-1,.5),(5.2,1.9,1,.42),(8.7,1.6,-1,.55),(10.9,1.3,1,.3))):
    d=((t-tc+6)%12)-6;e=np.exp(-(d/wd)**2)*g;pan=.5+.42*np.tanh(d/wd)*p0;y=cnoise(n,160,900,20+k,-3)*e;L+=y*np.cos(pan*np.pi/2);Rr+=y*np.sin(pan*np.pi/2)
loops['city']=st(L,Rr)
# water at the pier: slow wash, slaps under the wooden deck, little gurgles
n=int(11*SR);u=cslow(n,(1,2,3,4),31,.25,1);L=cnoise(n,180,1500,32,-3)*u*.5;Rr=cnoise(n,180,1500,33,-3)*cslow(n,(1,2,3,4),34,.25,1)*.5;r=G(35)
a,b=ring(n),ring(n)
for k in range(13):
    t0=11*(k+.7*r.random())/13;y=bp(r.standard_normal(int(.8*SR)),220,1900,1)*env(T(.8),.03+.05*r.random(),.13)*r.uniform(.5,1.3);p=r.random();put(a,t0,y*np.cos(p*1.57));put(b,t0,y*np.sin(p*1.57))
    for _ in range(r.integers(2,6)): y=bub(260+520*r.random(),.07+.06*r.random(),1.6)*.22*r.random();tt0=t0+.05+.5*r.random();put(a,tt0,y*np.cos(p*1.57));put(b,tt0,y*np.sin(p*1.57))
loops['water']=cverb(st(L,Rr)[:,0]+a,.15),cverb(st(L,Rr)[:,1]+b,.15);loops['water']=st(*loops['water'])
# wind in leaves: many small rustles riding on slow gusts
n=int(11*SR);gu=cslow(n,(1,2,3,5),41,.12,1)**1.3;fl=lambda s:1+.5*np.clip(cnoise(n,.8,9,s),-1.6,2.5)/2;L=(cnoise(n,1500,5200,42,-2)*fl(43)+cnoise(n,350,1200,44,-3)*.35)*gu;Rr=(cnoise(n,1500,5200,45,-2)*fl(46)+cnoise(n,350,1200,47,-3)*.35)*np.roll(gu,int(.5*SR));loops['leaves']=st(L,Rr)
# crickets: five of them, each with its own pitch, place and patience
n=int(9*SR);a,b=ring(n),ring(n);r=G(51)
for f,per,np_,p,g in((4350,.5,3,.2,1),(4620,.45,3,.8,.8),(4180,.6,4,.5,.55),(4900,.375,2,.05,.4),(4480,.5625,3,.95,.4)):
    m=int(round(9/per));
    for k in range(m):
        if r.random()<.07: continue
        for j in range(np_): q=T(.017);y=np.sin(2*np.pi*f*(1+.004*r.standard_normal())*q)*np.sin(np.pi*q/.017)*g*(.8+.2*r.random())*(1 if j else .7);t0=k*9/m+j*.031;put(a,t0,y*np.cos(p*1.57));put(b,t0,y*np.sin(p*1.57))
loops['crickets']=st(cverb(a,.25,5,6000)+cnoise(n,3500,6000,55)*.012,cverb(b,.25,5,6000)+cnoise(n,3500,6000,56)*.012)
# cafe: a dozen people talking a few tables away, no words
n=int(12*SR);a,b=ring(n),ring(n);r=G(61)
for k in range(13):
    base=r.uniform(105,250);p=r.random();t0=r.random()*3;end=t0+12-.6;g=r.uniform(.5,1)
    while t0<end:
        for s in range(r.integers(3,11)): # a phrase of syllables
            d=r.uniform(.09,.22);fr=base*r.uniform(.88,1.2)*(1-.02*s);v=''.join(r.choice(list('aeiou@@'),2));y=vox([fr,fr*r.uniform(.92,1.08)],d,v,r,1.0 if base<165 else 1.13,.03);q=np.linspace(0,1,len(y));y=y*np.sin(np.pi*q)**.6*g*r.uniform(.5,1);put(a,t0,y*np.cos(p*1.57));put(b,t0,y*np.sin(p*1.57));t0+=d*r.uniform(.85,1.1)
            if t0>end: break
        t0+=r.uniform(.4,2.0)
flt=lambda z:np.fft.irfft(np.fft.rfft(z)/np.sqrt((1+(np.fft.rfftfreq(n,1/SR)/2100)**4)*(1+(170/np.maximum(np.fft.rfftfreq(n,1/SR),1))**4)),n)
loops['murmur']=st(cverb(flt(a),.9,4,2600),cverb(flt(b),.9,4,2600))
# fountain and open hydrant
n=int(8*SR);r=G(71);out=[]
for s in(72,73):
    z=cnoise(n,900,6500,s,-2)*.5*(1+.12*np.clip(cnoise(n,2,14,s+5),-2,2));q=ring(n)
    for _ in range(420): put(q,8*r.random(),bub(420+1500*r.random()**1.5,.03+.04*r.random(),1.5)*.35*r.random())
    out.append(z*.4+q)
loops['fountain']=st(*out)
# write: 0.1 s of the end, the loop, 0.1 s of the beginning, so mp3 edges never touch the loop points
buf=[np.zeros((HEAD,2))];buf[0][MARK:MARK+30]=.8*np.hanning(30)[:,None];pos=HEAD;m=[];P=int(.1*SR)
for k,y in loops.items():
    l=np.sqrt(np.mean([kw(y[:,c])**2 for c in(0,1)]));y=y*(.1/l);pk=abs(y).max();print(k,'peak at -20:',round(pk,2));y=y if pk<.95 else y*.95/pk
    z=np.concatenate([y[-P:],y,y[:P]]);fade=np.ones(len(z));fade[:200]=np.linspace(0,1,200);fade[-200:]=np.linspace(1,0,200);buf+=[z*fade[:,None],np.zeros((GAP,2))];m.append([k,round(pos/SR,5),round(len(z)/SR,5)]);pos+=len(z)+GAP
x=np.concatenate(buf);W.write('spr/amb.wav',SR,(x*32767).astype('i2'));subprocess.run(['ffmpeg','-v','error','-y','-i','spr/amb.wav','-c:a','libmp3lame','-ar','32000','-abr','1','-b:a','60k','-map_metadata','-1',OUT+'/amb.mp3'],check=True)
json.dump({'amb':m},open('man_amb.json','w'));print(os.path.getsize(OUT+'/amb.mp3')//1024,'KB',m)
