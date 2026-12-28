import numpy as np,json
from build_inst import *
from scipy.signal import butter,sosfilt,sosfiltfilt
rg=np.random.default_rng(7)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'bp',fs=SR,output='sos'),x)
def hp(x,a,o=2): return sosfilt(butter(o,a,'hp',fs=SR,output='sos'),x)
def lp(x,a,o=2): return sosfilt(butter(o,a,'lp',fs=SR,output='sos'),x)
def raw(b,d,rel=.1,pk=.8,hpf=None,lpf=None,skip=0):
    x=load(f'raw/{b}.wav');i=onset(x);y=x[i+int(skip*SR):][:int(d*SR)].copy()
    if hpf:y=hp(y,hpf)
    if lpf:y=lp(y,lpf)
    r=min(len(y),int(rel*SR));y[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2;f=int(.001*SR);y[:f]*=np.linspace(0,1,f)
    return y*pk/abs(y).max()
def brush_tap(b=1.0,seed=0):
    r=np.random.default_rng(seed);n=int(.2*SR);t=np.arange(n)/SR;x=r.standard_normal(n)
    # many wires landing within a few ms, then the snare wires hiss
    e=np.zeros(n);
    for d in r.exponential(.004,26): e+=np.exp(-np.maximum(t-d,0)/.006)*(t>=d)
    w=bp(x,900,6500,1)*e*.12+bp(r.standard_normal(n),2200,9000,1)*np.exp(-t/.045)*.5
    body=np.sin(2*np.pi*(190*t+6*np.exp(-t/.02)))*np.exp(-t/.035)*.5
    y=w*b+body;y*=np.exp(-t/.07);y[-300:]*=np.linspace(1,0,300);return y*.75/abs(y).max()
def brush_swirl(d=.5,seed=0,rise=.45):
    r=np.random.default_rng(seed);n=int(d*SR);t=np.arange(n)/n;x=r.standard_normal(n)
    e=np.where(t<rise,(t/rise)**1.6,((1-t)/(1-rise))**1.3)
    # slowly moving colour, light grain of the drum head
    g=1+.35*np.interp(np.arange(n),np.arange(0,n+400,400),r.standard_normal(len(np.arange(0,n+400,400))))
    y=(bp(x,1400,7000,1)*.8+bp(x,500,1600,1)*.35)*e*g;return y*.6/abs(y).max()
def shaker(seed,d=.11):
    r=np.random.default_rng(seed);n=int(d*SR);t=np.arange(n)/SR;y=bp(r.standard_normal(n),4200,11000,1)*np.sin(np.pi*np.clip(t/d,0,1))**1.4
    return y*.7/abs(y).max()
def items(): return [
 ('kick',raw('drum__BDrumNew_hit_v3_rr1_Sum',.7,.35,.85,30,900)),
 ('kick2',raw('drum__Cajon_hit1_mp_rr1',.4,.15,.85,45)),
 ('tapA',brush_tap(1,1)),('tapB',brush_tap(.8,2)),('tapC',brush_tap(1.2,3)),
 ('swA',brush_swirl(.55,4,.4)),('swB',brush_swirl(.6,5,.55)),
 ('rim',raw('drum__Snare3M_Xstick_v2_rr1_Mid',.25,.12,.8,200)),
 ('snare',raw('drum__Snare2_taps_v4_rr1_Mid',.4,.2,.8,120)),
 ('hatA',raw('drum__HiHat_HitC_v2_rr1_Mid',.18,.08,.7,350)),('hatB',raw('drum__HiHat_HitC_v3_rr1_Mid',.18,.08,.7,350)),
 ('hatP',raw('drum__HiHat_Close_rr1_Mid',.2,.1,.6,350)),('hatO',raw('drum__HiHat_HitO_rr1_Mid',.7,.4,.6,350)),
 ('rideA',raw('drum__susCymb1_hit_stick_mp1',1.6,1.1,.6,300)),('rideB',raw('drum__susCymb1_hit_stick_pp1',1.4,1.0,.6,300)),
 ('bell',raw('drum__susCymb1_hit_bell_pp1',1.4,.9,.6,300)),
 ('shkA',shaker(11,.10)),('shkB',shaker(12,.075)),
 ('clapA',raw('drum__Clap_rr1',.25,.1,.8,200)),('clapB',raw('drum__Clap_rr2',.25,.1,.8,200)),
 ('blkA',raw('drum__wood_click_mp',.2,.1,.8,200)),('blkB',raw('drum__wood_click3_vl1',.22,.1,.8,150)),
 ('tri',raw('drum__Triangle1_Hit_v1_rr1_Mid',2.0,1.4,.5,600)),('triM',raw('drum__Triangle1_HitM_v1_rr2_Mid',.3,.2,.5,600)),
 ('tamb',raw('drum__Tamb1_Hit_v2_rr1_Mid',.35,.15,.6,300)),('tambS',raw('drum__Tamb1_Shake_rr2_Mid',.35,.15,.6,300)),
 ('swell',raw('drum__susCymb1_cresc_2s',4.2,2.0,.6,150)),
 ('chimes',raw('drum__windchimes_asc1',3.6,2.0,.5,500)),
 ('fcym',raw('drum__Fing_Cymb',2.2,1.5,.5,600)),
]
if __name__=="__main__": sprite("drums",[((n,),y) for n,y in items()],'5')
if __name__=="__main__": json.dump(man,open("man_drums.json","w"))
