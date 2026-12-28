# Paints stylized skies (gradient, sun or moon, sculpted cumulus, wisps, stars) to equirect .hdr files.
import numpy as np, sys, time, os
from numba import njit, prange
W,H=4096,2048
@njit(cache=True,fastmath=True)
def h3(x,y,z,s):
    n=(x*374761393+y*668265263+z*2147483647+s*974711)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff
    return ((n^(n>>16))&0xffffffff)/4294967296.0
@njit(cache=True,fastmath=True)
def vn(x,y,z,s):
    ix,iy,iz=int(np.floor(x)),int(np.floor(y)),int(np.floor(z));fx,fy,fz=x-ix,y-iy,z-iz
    u=fx*fx*(3-2*fx);v=fy*fy*(3-2*fy);w=fz*fz*(3-2*fz);r=0.0
    for i in range(2):
        for j in range(2):
            for k in range(2):
                r+=h3(ix+i,iy+j,iz+k,s)*(u if i else 1-u)*(v if j else 1-v)*(w if k else 1-w)
    return r
@njit(cache=True,fastmath=True)
def fbm(x,y,z,s,o):
    a=.5;r=0.0;t=0.0
    for i in range(o):
        r+=a*vn(x,y,z,s+i);t+=a;a*=.5;x=x*2.03+1.7;y=y*2.03+9.2;z=z*2.03+3.1
    return r/t
@njit(cache=True,fastmath=True)
def puff(x,y,z,s): # smooth union of spheres: height of the nearest bubble, 0..1
    ix,iy,iz=int(np.floor(x)),int(np.floor(y)),int(np.floor(z));m=0.0
    for i in range(-1,2):
        for j in range(-1,2):
            for k in range(-1,2):
                a,b,c=ix+i,iy+j,iz+k
                px=a+h3(a,b,c,s);py=b+h3(a,b,c,s+7);pz=c+h3(a,b,c,s+13);r=.62+.38*h3(a,b,c,s+21)
                d=1-((x-px)**2+(y-py)**2+(z-pz)**2)/(r*r)
                if d>0: m=max(m,np.sqrt(d)*r)
    return m
@njit(cache=True,fastmath=True)
def ss(a,b,x):
    t=min(1.0,max(0.0,(x-a)/(b-a)));return t*t*(3-2*t)
@njit(cache=True,fastmath=True)
def cum(ax,ay,az,e,f,s,h0,amp,cov): # cumulus bank height field. (ax,az) on the unit circle, e elevation in radians
    sx,sy,sz=ax*f,az*f,e*f
    base=fbm(ax*f*.34+4,az*f*.34,2.0,s,3)
    top=h0+amp*max(0.0,(base-cov)/(1-cov))*1.6
    if base<cov: top=h0*max(0.0,1-(cov-base)*9)
    wx=fbm(sx*.8,sy*.8,sz*.8,s+50,2)-.5
    d=(top-e)/max(.02,amp*.55)
    b=ss(-.55,.15,d)*(.55*puff(sx*1.1+wx,sy*1.1,sz*1.25,s+3)+.30*puff(sx*2.6+wx*2,sy*2.6,sz*2.9,s+4)+.16*puff(sx*6.1,sy*6.1,sz*6.6,s+5)+.07*puff(sx*13.,sy*13.,sz*14.,s+6))
    return d+b*1.15-.62
@njit(parallel=True,cache=True,fastmath=True)
def bake(W,H,P,L,out,a0=-np.pi,a1=np.pi,e0=-np.pi/2,e1=np.pi/2):
    # P: [sunAz,sunEl, sunSize, sunI, glowI, stars, wispA, coverLow, coverHigh, moon]
    sa,se=P[0],P[1];sd=np.array([np.cos(se)*np.cos(sa),np.sin(se),np.cos(se)*np.sin(sa)])
    for y in prange(H):
        e=e1-(y+.5)/H*(e1-e0);ce=np.cos(e);dy=np.sin(e)
        for x in range(W):
            ph=a0+(x+.5)/W*(a1-a0);ax,az=np.cos(ph),np.sin(ph);dx,dz=ax*ce,az*ce
            dt=dx*sd[0]+dy*sd[1]+dz*sd[2];ang=np.arccos(min(1.0,max(-1.0,dt)))
            t=max(0.0,dy);near=ss(2.2,.15,ang) # 1 toward the sun
            c=np.zeros(3)
            for k in range(3):
                zen,mid,hor,hot=L[0,k],L[1,k],L[2,k],L[3,k]
                hz=hor+(hot-hor)*near
                a=ss(.0,.24,t);b=ss(.16,.95,t);v=hz+(mid-hz)*a;v=v+(zen-v)*b;c[k]=v
            if e<0: # below the horizon: soft haze used only for reflections of the ground
                for k in range(3): c[k]=c[k]*(1-.55*min(1.0,-e*3))
            glow=np.exp(-ang*ang*18)*.9+np.exp(-ang*4.2)*.75
            for k in range(3): c[k]+=L[4,k]*glow*P[4]
            if P[5]>0 and e>0:
                for q in range(2):
                    f=230. if q==0 else 520.;X,Y,Z=dx*f,dy*f,dz*f;ix,iy,iz=int(np.floor(X)),int(np.floor(Y)),int(np.floor(Z));r=h3(ix,iy,iz,77+q)
                    if r>.9935:
                        px=ix+.2+.6*h3(ix,iy,iz,5);py=iy+.2+.6*h3(ix,iy,iz,6);pz=iz+.2+.6*h3(ix,iy,iz,8);dd=(X-px)**2+(Y-py)**2+(Z-pz)**2
                        v=np.exp(-dd*16.)*(.6+3.4*(r-.9935)/.0065)*P[5]*ss(.02,.3,dy)
                        tw=h3(ix,iy,iz,9);c[0]+=v*(.8+.4*tw);c[1]+=v*.95;c[2]+=v*(1.25-.4*tw)
                mw=fbm(dx*3+1.5,dy*3,dz*3,31,5);band=np.exp(-((dx*.55+dy*.35-dz*.62)**2)*22.);v=band*ss(.35,.8,mw)*P[5]*.16*ss(.0,.35,dy);c[0]+=v*.75;c[1]+=v*.85;c[2]+=v*1.35
            # sun disc with a soft edge
            r=P[2];v=ss(r*1.12,r*.92,ang)*P[3]
            if P[9]>0 and ang<r*1.2: v*=.72+.5*fbm(dx*60,dy*60,dz*60,3,3)
            for k in range(3): c[k]+=v*(1.0 if k==0 else (.93 if k==1 else .80)) if P[9]==0 else v*(.93 if k==0 else (.96 if k==1 else 1.05))
            if e>-.02:
                # high wisps, stretched like brush strokes
                if P[6]>0:
                    q=1/(dy+.10);u,w=dx*q,dz*q;uu=u*.72+w*.69;ww=-u*.69+w*.72;wp=fbm(uu*.5,ww*.5,1.,90,3)
                    n=fbm(uu*.55+wp*1.6,ww*2.6+wp*2.2,3.,91,6);a=ss(.53,.82,n)*.8*P[6]*ss(.08,.36,dy)
                    lit=.62+.55*near
                    for k in range(3): c[k]+=(L[5,k]*lit-c[k])*a*.8
                # three cumulus banks, far to near
                for b in range(0):
                    if b==0: f,h0,amp,cov,s,hz_=5.2,.050,.12,.42-P[7]*.10,201,.55
                    elif b==1: f,h0,amp,cov,s,hz_=3.1,.02,.34,.50-P[7]*.14,317,.26
                    else: f,h0,amp,cov,s,hz_=1.75,-.05,.74,.60-P[8]*.13,431,.08
                    if e>.95: break
                    h=cum(ax,0.,az,e,f,s,h0,amp,cov)
                    A=ss(.0,.10+.05*(2-b),h)
                    A*=1-.93*np.exp(-(ang/.115)**2)-.0*b
                    if A<=0: continue
                    de=.010 if b==2 else .006
                    he=cum(ax,0.,az,e+de,f,s,h0,amp,cov);p2=ph+de;ha=cum(np.cos(p2),0.,np.sin(p2),e,f,s,h0,amp,cov)
                    gx,gy=-(ha-h)/de,-(he-h)/de # slopes; surface normal ~ (gx,gy,g0)
                    g0=7.5/ (1. if b==2 else 1.0)*f/1.75*1.0;nl=1/np.sqrt(gx*gx+gy*gy+g0*g0);nx,ny,nz=gx*nl,gy*nl,g0*nl
                    # light in local tangent frame: toward the sun across the sky, partly toward the viewer
                    da=np.arctan2(np.sin(sa-ph),np.cos(sa-ph));lx,ly=np.sin(da),np.sin(se)*1.15+.30;lz=-np.cos(da)*.75+.15;ll=1/np.sqrt(lx*lx+ly*ly+lz*lz)
                    dif=(nx*lx+ny*ly+nz*lz)*ll
                    s1=ss(-.05,.38,dif)*.62+ss(.35,.82,dif)*.38 # soft two-step paint tones
                    depth=ss(.0,1.1,h);rim=(1-ss(.0,.42,h))*near # thin edges glow near the sun
                    base=ss(-.04,.16+.25*amp,e-h0*.5) # flat, darker, hazier undersides
                    li=s1*(.45+.55*base)*(1-.22*depth)+rim*.75
                    hz=hz_+(1-hz_)*ss(.16,-.01,e)*.75
                    for k in range(3):
                        shd=L[6,k]+(L[7,k]-L[6,k])*ss(.02,.45,e)
                        v=shd+(L[5,k]*(1+.55*near)-shd)*min(1.35,li)+L[4,k]*rim*near*P[4]*1.6
                        hh=L[2,k]+(L[3,k]-L[2,k])*near
                        v=v+(hh*1.02-v)*hz
                        c[k]=c[k]+(v-c[k])*A
            for k in range(3): out[y,x,k]=max(0.0,c[k])
def hx(s,g=1.0):
    v=np.array([int(s[i:i+2],16)/255 for i in(0,2,4)]);return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)*g
def write(path,img):
    m=img.max(2);ex=np.where(m>1e-32,np.floor(np.log2(np.maximum(m,1e-32)))+1,-128).astype(np.int32);sc=np.ldexp(1.0,8-ex)[...,None]
    o=np.zeros(img.shape[:2]+(4,),np.uint8);o[...,:3]=np.clip(img*sc,0,255);o[...,3]=np.clip(ex+128,0,255)
    with open(path+'.tmp','wb') as f:f.write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n'%(img.shape[0],img.shape[1]));f.write(o.tobytes())
    os.replace(path+'.tmp',path)
D=np.pi/180
#            zenith          mid             horizon         hot horizon     sun glow        cloud light     cloud shadow lo cloud shadow hi
PRE={
'dawn':([90*D,8*D,1.5*D,90,.95,0,.75,1.0,.75,0],[hx('4f83d6',.95),hx('9db4ea',1.0),hx('f3c3cf',1.05),hx('ffb981',1.5),hx('ffa45e',1.5),hx('ffe3cf',1.55),hx('a993cf',.85),hx('8fa0dc',.85)]),
'day':([90*D,40*D,1.4*D,90,.35,0,.55,1.05,.95,0],[hx('1a68d8',.95),hx('4fa4f0',1.05),hx('bfe6fb',1.15),hx('d8f0fb',1.2),hx('fff3d8',1.0),hx('ffffff',1.75),hx('a9c4ea',.95),hx('8fb0e8',.95)]),
'gold':([90*D,6.2*D,1.5*D,60,.52,0,.9,1.05,.85,0],[hx('2f62c8',.72),hx('8a7cd6',.74),hx('f08f86',.80),hx('ff8433',1.45),hx('ff7426',1.35),hx('ffb878',1.25),hx('7058ac',.55),hx('7a68bc',.58)]),
'dusk':([90*D,3*D,1.9*D,60,.85,.35,.9,1.0,.8,0],[hx('26398a',.62),hx('7a5cb8',.70),hx('e07fa0',.85),hx('ff8a5a',1.5),hx('ff6a4a',1.2),hx('ffa58f',1.15),hx('4c3f86',.55),hx('5a4a9a',.55)]),
'night':([90*D,34*D,2.3*D,14,.16,1.0,.45,.95,.7,1],[hx('0a1b52',.50),hx('17397f',.55),hx('3b6ea8',.60),hx('5a90c0',.62),hx('b8d4ff',.55),hx('a9c6ff',.62),hx('1c2f66',.45),hx('17265c',.42)]),
}
# --- cumulus made of overlapping puffs. Each circle is [azimuth, elevation, radius, depth, base elevation, layer]
def cloudset(seed,cover=1.0,sunaz=90*D):
    R=np.random.default_rng(seed);C=[]
    def one(a,b,w,h,lay):
        sm=(1,.72,.50)[lay];n=int((34+90*w/.5)*(1,1.5,2.4)[lay]);nl=2+int(w*5);lu=np.linspace(-.72,.72,nl)+R.uniform(-.14,.14,nl);lh=R.uniform(.42,1.,nl);lh[R.integers(nl)]=1.;lw=R.uniform(.24,.44,nl)
        for i in range(n):
            u=np.clip(R.normal(0,.46),-1,1);env=max(.10*(1-u*u),float(np.max(lh*np.sqrt(np.maximum(0,1-((u-lu)/lw)**2)))))
            v=R.random()**.8;t=h*env;r=(.13+.15*R.random())*sm*h*(1.12-.55*v)*(.55+.6*env)+.004;e=b+r*.35+v*max(0,t-r*.8);x=a+u*w*.5;z=R.random()*r*.9*(1.2-v)
            C.append((x,e,r,z,b,lay))
            for k in range(9+3*lay):
                th=R.uniform(-.5,3.64);q=r*(.55+.42*R.random());rr=r*(.24+.24*R.random());dz=np.sqrt(max(0,r*r-q*q));C.append((x+np.cos(th)*q,e+np.sin(th)*q,rr,z+dz*.9,b,lay))
                for _ in range(1+lay):
                    t2=R.uniform(-.3,3.4);q2=rr*.85;r3=rr*.45;C.append((x+np.cos(th)*q+np.cos(t2)*q2,e+np.sin(th)*q+np.sin(t2)*q2,r3,z+dz*.9+rr*.3,b,lay))
    for lay,(num,b0,b1,w0,w1,h0,h1) in enumerate([(26,.030,.055,.16,.40,.030,.075),(12,.075,.12,.34,.70,.13,.26),(6,.16,.24,.60,1.0,.26,.44)]):
        for i in range(int(num*cover)):
            a=(i+R.uniform(-.32,.32))*2*np.pi/int(num*cover)-np.pi
            b,w,h=R.uniform(b0,b1),R.uniform(w0,w1),R.uniform(h0,h1)
            if lay and abs(np.angle(np.exp(1j*(a-sunaz))))<w*.5+.05: continue # big clouds leave a gap for the sun; low far ones may pass in front of it
            one(a,b,w,h,lay)
    return np.array(C)
@njit(cache=True,fastmath=True)
def raster(C,lay,W,H,a0,a1,e0,e1,hb,bb):
    sx=(a1-a0)/W;sy=(e1-e0)/H
    for q in range(C.shape[0]):
        if C[q,5]!=lay: continue
        for wrap in range(-1,2):
            ca=C[q,0]+wrap*2*np.pi;r=C[q,2]
            if ca+r<a0 or ca-r>a1: continue
            x0=max(0,int((ca-r-a0)/sx));x1=min(W-1,int((ca+r-a0)/sx)+1);y0=max(0,int((e1-C[q,1]-r)/sy));y1=min(H-1,int((e1-C[q,1]+r)/sy)+1)
            for y in range(y0,y1+1):
                de=e1-(y+.5)*sy-C[q,1]
                for x in range(x0,x1+1):
                    da=a0+(x+.5)*sx-ca;d=r*r-da*da-de*de
                    if d>0:
                        v=C[q,3]+np.sqrt(d);o=hb[y,x];k=r*.16
                        if o<=0: hb[y,x]=v;bb[y,x]=C[q,4]
                        else:
                            t=min(1.,max(0.,.5+.5*(v-o)/k));hb[y,x]=o+(v-o)*t+k*t*(1-t)*.6
                            if v>o: bb[y,x]=C[q,4]
@njit(parallel=True,cache=True,fastmath=True)
def shade(out,hb,bb,P,L,W,H,a0,a1,e0,e1,lay):
    sx=(a1-a0)/W;sy=(e1-e0)/H;sa,se=P[0],P[1];sd=np.array([np.cos(se)*np.cos(sa),np.sin(se),np.cos(se)*np.sin(sa)]);hz_=.50 if lay==0 else (.20 if lay==1 else .06);st=2 if W>3000 else 1;soft=.0030+.0022*lay
    for y in prange(2,H-2):
        e=e1-(y+.5)*sy
        if e<.004: continue
        ce=np.cos(e);dy=np.sin(e)
        for x in range(W):
            ph=a0+(x+.5)*sx;ax,az=np.cos(ph),np.sin(ph);f=26./(1+lay)
            w1=fbm(ax*f*2,az*f*2,e*f*2,60+lay,4)-.5;w2=fbm(ax*f*2+7,az*f*2,e*f*2+3,64+lay,4)-.5;am=.010*(1+lay*.7)
            X=int(x+w1*am/sx);Y=int(y+w2*am/sy)
            if X<st or Y<st or X>=W-st or Y>=H-st: continue
            h=hb[Y,X]
            if h<=0: continue
            b=bb[Y,X];A=ss(.0,soft*2.2,h)*ss(b-.004-.004*lay,b+.012+.022*lay,e+w1*.03*(1+lay))
            dt=ax*ce*sd[0]+dy*sd[1]+az*ce*sd[2];ang=np.arccos(min(1.0,max(-1.0,dt)));near=ss(1.9,.10,ang);A*=1-.95*np.exp(-(ang/.075)**2)
            if A<=0.003: continue
            hl=hb[Y,X-st] if hb[Y,X-st]>0 else h-soft;hr=hb[Y,X+st] if hb[Y,X+st]>0 else h-soft;hu=hb[Y-st,X] if hb[Y-st,X]>0 else h-soft;hd=hb[Y+st,X] if hb[Y+st,X]>0 else h-soft
            gx=-(hr-hl)/(2*st*sx);gy=-(hu-hd)/(2*st*sy);n=1/np.sqrt(gx*gx+gy*gy+.8);nx,ny,nz=gx*n,gy*n,.894*n
            da=np.arctan2(np.sin(sa-ph),np.cos(sa-ph));lx=np.sin(da)*.9;ly=np.sin(se)*1.3+.42;lz=-np.cos(da)*.55+.18;ll=1/np.sqrt(lx*lx+ly*ly+lz*lz);dif=(nx*lx+ny*ly+nz*lz)*ll
            hh=min(1.0,max(0.0,(e-b)/(.055+.075*lay))) # 0 at the flat base, 1 high up
            s1=ss(-.18,.42,dif)*.60+ss(.38,.86,dif)*.40;s1*=.30+.70*hh
            rim=(1-ss(.0,soft*5.5,h))*near
            li=min(1.35,s1+rim*.65);hz=hz_+(1-hz_)*ss(.13,.0,e)*.62
            for k in range(3):
                shd=(L[6,k]+(L[7,k]-L[6,k])*(.5+.5*ny))*(.80+.32*hh)
                v=shd+(L[5,k]*(1+.45*near)-shd)*li+L[4,k]*rim*near*P[4]*1.1+L[4,k]*near*near*(1-hh)*.16*P[4]
                g=L[2,k]+(L[3,k]-L[2,k])*near;v=v+(g*1.02-v)*hz;out[y,x,k]=out[y,x,k]+(v-out[y,x,k])*A
@njit(cache=True,fastmath=True)
def smp(b,y,x):
    H,W=b.shape;x=min(W-1.001,max(0.,x));y=min(H-1.001,max(0.,y));i=int(y);j=int(x);u=x-j;v=y-i
    return (b[i,j]*(1-u)+b[i,j+1]*u)*(1-v)+(b[i+1,j]*(1-u)+b[i+1,j+1]*u)*v
@njit(cache=True,fastmath=True)
def bil(x,y,z,s): # billowy noise, round lumps with soft creases
    a=.5;r=0.;t=0.
    for i in range(4):
        r+=a*(1-abs(2*vn(x,y,z,s+i)-1));t+=a;a*=.52;x=x*2.07+3.1;y=y*2.07+1.7;z=z*2.07+5.3
    return r/t
@njit(parallel=True,cache=True,fastmath=True)
def vol(hb,bb,P,L,W,H,a0,a1,e0,e1,lay,Tb,Cb): # marches through soft cloud bodies; light fades and scatters inside them
    sx=(a1-a0)/W;sy=(e1-e0)/H;sa,se=P[0],P[1];sd=np.array([np.cos(se)*np.cos(sa),np.sin(se),np.cos(se)*np.sin(sa)]);sc=(.020,.048,.085)[lay];f=(46.,21.,12.5)[lay];hz_=(.52,.24,.08)[lay];N=20
    for y in prange(H):
        e=e1-(y+.5)*sy
        if e<.002: continue
        ce=np.cos(e);dy=np.sin(e)
        for x in range(W):
            h=hb[y,x]
            if h<=.0004: continue
            ph=a0+(x+.5)*sx;ax,az=np.cos(ph),np.sin(ph);b=bb[y,x];dt=ax*ce*sd[0]+dy*sd[1]+az*ce*sd[2];ang=np.arccos(min(1.0,max(-1.0,dt)));near=ss(1.9,.10,ang)
            da=np.arctan2(np.sin(sa-ph),np.cos(sa-ph));lx=np.sin(da)*.95;ly=np.sin(se)*1.2+.40;lz=-np.cos(da)*.55+.10;ll=1/np.sqrt(lx*lx+ly*ly+lz*lz);lx*=ll;ly*=ll;lz*=ll
            zm=h*1.05;dz=2*zm/N;T=1.;c0=0.;c1=0.;up=0.
            px=ax*f;pw=az*f;bot=ss(b-.012-.02*lay,b+.03+.05*lay,e+.05*sc/.085*(vn(px*1.3,e*f,pw*1.3,9)-.5))
            for i in range(N):
                z=zm-(i+.5)*dz;base=min(1.,(h-abs(z))/(sc*.95))*bot
                if base<=0: continue
                n=bil(px+z*f*.5,e*f*1.05,pw+z*f,40+lay);r=base-(1-n)*1.30*(1.12-.58*base)
                if r<=0: continue
                r=min(1.,r*2.3);tau=0.;st=0.
                for k in range(5):
                    st+=sc*(.10,.22,.40,.75,1.3)[k];q=smp(hb,y-ly*st/sy,x+lx*st/sx)-abs(z+lz*st)
                    if q>0: tau+=min(1.,q/sc)*(.12,.18,.32,.58,.9)[k]
                tau=tau*.75+r*.18
                lit=.66*np.exp(-tau*3.6)+.34*np.exp(-tau*.85);a=1-np.exp(-r*dz/sc*7.5)
                fw=1+near*near*1.9*np.exp(-tau*1.6) # silver lining toward the sun
                c0+=T*a*lit*fw;c1+=T*a*(.62+.38*min(1.,max(0.,(e-b)/(sc*3.2))))*(1-.35*lit);up+=T*a;T*=1-a
                if T<.012: T=0.;break
            if up<=0: continue
            hz=hz_+(1-hz_)*ss(.13,.0,e)*.62
            for k in range(3):
                shd=L[6,k]*.45+L[7,k]*.55;v=c0*L[5,k]*1.04*(1+.22*near)+c1*shd*.80+c0*L[4,k]*near*near*.30*P[4]
                g=(L[2,k]+(L[3,k]-L[2,k])*near)*1.02*up;Cb[y,x,k]=v+(g-v)*hz
            Tb[y,x]=T if up>0 else 1.
def blur(a,r):
    k=np.exp(-.5*(np.arange(-3*r,3*r+1)/r)**2) if r>0 else np.ones(1);k/=k.sum()
    for ax in(0,1): a=np.apply_along_axis(lambda v:np.convolve(np.pad(v,len(k)//2,'edge'),k,'valid'),ax,a)
    return a
SEED={'dawn':11,'day':5,'gold':8,'dusk':21,'night':3}
def paint(w,h,pre,a0=-np.pi,a1=np.pi,e0=-np.pi/2,e1=np.pi/2,seed=None):
    P,L=PRE[pre];im=np.zeros((h,w,3));P=np.array(P,float);L=np.array(L);bake(w,h,P,L,im,a0,a1,e0,e1);C=cloudset(seed or SEED[pre])
    q=max(1,round((a1-a0)/w<.0009 and 2 or 1));cw,ch=w//q,h//q;sx=(a1-a0)/cw
    for lay in range(3):
        hb=np.zeros((ch,cw),np.float32);bb=np.zeros((ch,cw),np.float32);raster(C,lay,cw,ch,a0,a1,e0,e1,hb,bb)
        r=max(1,int((.0024,.0055,.0095)[lay]/sx));m=blur((hb>0).astype(np.float64),r);bs=blur(bb.astype(np.float64),r)/np.maximum(m,1e-3);hs=blur(hb.astype(np.float64),r)*1.05
        Tb=np.ones((ch,cw));Cb=np.zeros((ch,cw,3));vol(hs,bs,P,L,cw,ch,a0,a1,e0,e1,lay,Tb,Cb)
        if q>1:
            import PIL.Image as I
            up=lambda c:np.asarray(I.fromarray(c.astype(np.float32)).resize((w,h),I.BICUBIC),dtype=np.float64)
            Tb=np.clip(up(Tb),0,1);Cb=np.maximum(0,np.stack([up(Cb[...,k]) for k in range(3)],-1))
        im=im*Tb[...,None]+Cb
    return im
if __name__=='__main__':
    out='game/hdr';import json
    if sys.argv[1]=='win': # win name preset offset(cam azimuth - sun azimuth) half el0 el1 [width]
        name,pre,off,half,e0,e1=sys.argv[2:8]
        off,half,e0,e1=map(float,(off,half,e0,e1));w=int(sys.argv[8]) if len(sys.argv)>8 else 4096;h=int(w*(e1-e0)/(2*half));P,L=PRE[pre];a0,a1=(90+off-half)*D,(90+off+half)*D
        t=time.time();im=paint(w,h,pre,a0,a1,e0*D,e1*D,int(sys.argv[9]) if len(sys.argv)>9 else None);write(f'{out}/w_{name}.hdr',im.astype(np.float32));json.dump([a0,a1,e0*D,e1*D],open(f'{out}/w_{name}.json','w'));print(name,w,h,round(time.time()-t,1),'s')
        import PIL.Image as I;os.makedirs('shots',exist_ok=True);v=im[::max(1,w//1300),::max(1,w//1300)]*.85;v=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);I.fromarray((np.clip(v,0,1)**(1/2.2)*255).astype(np.uint8)).save(f'shots/w_{name}.jpg')
    else:
        for n in sys.argv[1:]:
            t=time.time();P,L=PRE[n];im=paint(2048,1024,n);write(f'{out}/rom_{n}.hdr',im.astype(np.float32));json.dump([0,float(np.sin(P[1])),float(np.cos(P[1]))],open(f'{out}/rom_{n}.json','w'));print(n,round(time.time()-t,1),flush=True)
