import numpy as np,json,os,subprocess,sys,re
from an import load,onset,SR
import scipy.io.wavfile as W
from scipy.signal import lfilter,butter,sosfiltfilt
A=json.load(open('an.json'))
OUT='/home/user/day-one-game/play/audio/fx';os.makedirs(OUT,exist_ok=True)
def kw(x): # K weighting at 44.1k (approx. BS.1770 coefficients, recomputed)
    f0,G,Q=1681.974450955533,3.999843853973347,0.7071752369554196;K=np.tan(np.pi*f0/SR);Vh=10**(G/20);Vb=Vh**.4996667741545416;a0=1+K/Q+K*K
    b=[(Vh+Vb*K/Q+K*K)/a0,2*(K*K-Vh)/a0,(Vh-Vb*K/Q+K*K)/a0];a=[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0];y=lfilter(b,a,x)
    f0,Q=38.13547087602444,.5003270373238773;K=np.tan(np.pi*f0/SR);a0=1+K/Q+K*K
    return lfilter([1,-2,1],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0],y)
def loud(x,sec): y=kw(x[:int(sec*SR)]);return np.sqrt(np.mean(y**2))+1e-9
MARK=int(.02*SR);HEAD=int(.1*SR);GAP=int(.05*SR)
man={}
def sprite(name,items,q='6',hp=None):
    buf=[np.zeros(HEAD,'f4')];buf[0][MARK:MARK+30]=.8*np.hanning(30);pos=HEAD;m=[]
    for tag,y in items:
        buf+= [y.astype('f4'),np.zeros(GAP,'f4')];m.append(list(tag)+[round(pos/SR,4),round(len(y)/SR,3)]);pos+=len(y)+GAP
    x=np.concatenate(buf+[np.zeros(int(.05*SR),'f4')]);assert abs(x).max()<=1.0,(name,abs(x).max())
    W.write(f'spr/{name}.wav',SR,(x*32767).astype('i2'));p=f'{OUT}/{name}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'spr/{name}.wav','-c:a','libmp3lame','-q:a',q,'-ac','1','-map_metadata','-1',p],check=True)
    man[name]=m;print(name,len(m),f'{len(x)/SR:.1f}s',os.path.getsize(p)//1024,'KB')
def note(b,maxd,rel,att=0,hp=30):
    x=load(f'raw/{b}.wav');i=onset(x) if att is not None else 0;y=x[i:].copy()
    if hp: y=sosfiltfilt(butter(2,hp,'hp',fs=SR,output='sos'),y)
    # make every note speak on time: cut so that half loudness is reached after 'lead' seconds
    env=np.sqrt(np.convolve(y[:int(1.2*SR)]**2,np.ones(882)/882,'same'));ref=np.median(env[int(.25*SR):int(.8*SR)]) if att else env.max();t50=int(np.argmax(env>ref*.5));lead=int((.034 if att else .009)*SR)
    if t50>lead: y=y[t50-lead:]
    y=y[:int(maxd*SR)];n=len(y);r=min(int(rel*SR),n);y[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2
    f=int(.003*SR) if not att else int(.022*SR);y[:f]*=np.linspace(0,1,f);return y
def inst(name,pref,midis,maxd,rel,win,target,att=0,oct=0,tilt=0,hp=30,q='6',extra=None):
    its=[]
    for b,v in A.items():
        if v['inst'] not in pref: continue
        nm=v['name'];
        if nm is None: continue
        nm+=oct*12
        cents=((v['midi']-nm+6)%12)-6 if v['midi'] is not None else 0
        if abs(cents)>.6: cents=0
        if nm in midis and not any(abs(t[0][0]-nm)<.7 for t in its):
            its.append(((nm+cents,),b,nm))
    miss=set(midis)-{t[2] for t in its}
    if miss: print('MISSING',name,miss)
    its.sort(key=lambda t:t[2]);res=[]
    for tag,b,nm in its:
        d=maxd(nm) if callable(maxd) else maxd
        at=att(b) if callable(att) else att
        y=note(b,d,rel,at,hp);g=target*10**(tilt*(nm-66)/12/20)/loud(y,win);pk=abs(y*g).max()
        if pk>.95: print('  peak limited',name,nm,round(20*np.log10(.95/pk),1),'dB');g*=.95/pk
        res.append(((round(tag[0],2),),y*g))
    sprite(name,res,q)
T=.1
if __name__=="__main__": inst('piano',['piano'],[33,41,45,49,53,57,61,65,69,73,77,81,85,89,93],lambda m:np.interp(m,[33,60,93],[4.2,3.6,1.6]),1.2,.5,T)
if __name__=="__main__": inst('harp',['harp'],[41,45,52,59,65,72,79,86],lambda m:np.interp(m,[41,60,86],[2.8,2.4,1.3]),.9,.4,T,oct=-1)
if __name__=="__main__": inst('vibes',['vibes'],[53,60,67,74,81,88],lambda m:np.interp(m,[53,88],[3,2.4]),1.2,.5,T)
if __name__=="__main__": inst('flute',['flute'],[60,64,69,72,76,81,84,88],3.3,.25,1.0,T,att=.02,hp=150,tilt=-1)
if __name__=="__main__": inst('clar',['clar'],[50,58,62,65,70,74,77,82],3.3,.25,1.0,T,att=.02,hp=90)
if __name__=="__main__": inst('sax',['sax'],[52,58,62,66,70,74,78],3.3,.25,1.0,T,att=.01,hp=70)
if __name__=="__main__": inst('trump',['trump'],[63,68,74,77,81],3.4,.3,1.0,T,att=.01,hp=150)
if __name__=="__main__": inst('bass',['bass'],[28,31,34,36,38,42,45,49,52,56],1.9,.5,.4,T,hp=28)
if __name__=="__main__": inst('pizz',['pizz','vpizz'],[48,55,62,69,76,83],1.0,.3,.25,T,hp=60)
if __name__=="__main__": inst('strings',['vln','celli'],[43,50,57,62,69,76,83],4.8,.8,2.0,T,att=lambda b:.12 if 'Vln' in b else .06,hp=60)
if __name__=="__main__": inst('glock',['glock'],[79,84,91,96,103],lambda m:np.interp(m,[79,103],[1.9,1.2]),.7,.3,T*.8,hp=300)
if __name__=="__main__": inst('marimba',['marimba'],[48,55,59,65,72,79],lambda m:np.interp(m,[48,79],[1.5,.7]),.4,.25,T,hp=60)
if __name__=="__main__": inst('kalimba',['kalimba'],[59,66,73,78],1.6,.6,.3,T,hp=80)
if __name__=="__main__": json.dump(man,open('man_inst.json','w'))
