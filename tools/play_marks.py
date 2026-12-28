# Run after play_world.py: python3 tools/play_marks.py --write
# Clean the painted road marks in play/data/ground.bin: no two crosswalks across each other, no lane line through a crosswalk.
import json,gzip,sys,numpy as np
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../play/data/');W=json.load(open(D+'world.json'));IDX4=True;raw=bytearray(gzip.decompress(open((sys.argv[2] if len(sys.argv)>2 else D+'ground.bin'),'rb').read()));o,n=W['ground']['marks']
m=np.frombuffer(bytes(raw[o:o+n*2]),'<i2').reshape(-1,6).astype(float).copy();m[:,:2]/=16;m[:,2:4]/=1000;m[:,4:]/=100
bar=(m[:,4]>2)&(m[:,5]>.3);print(len(m),'marks',bar.sum(),'bars')
grp=np.full(len(m),-1);g=-1;last=None
for i in range(len(m)):
    if not bar[i]:last=None;continue
    if last is None or np.hypot(*(m[i,:2]-m[last,:2]))>1.35 or abs(m[i,2]*m[last,2]+m[i,3]*m[last,3])<.8:g+=1
    grp[i]=g;last=i
def hit(a,b,pad=.05):
    d=b[:2]-a[:2]
    for q,p in((a,b),(b,a)):
        for ax,h in(((q[2],q[3]),q[4]/2),((-q[3],q[2]),q[5]/2)):
            r=abs(p[2]*ax[0]+p[3]*ax[1])*p[4]/2+abs(-p[3]*ax[0]+p[2]*ax[1])*p[5]/2
            if abs(d[0]*ax[0]+d[1]*ax[1])>h+r+pad:return False
    return True
from collections import defaultdict
pos={}
for k in range(g+1):
    q=np.where(grp==k)[0]
    for j,i in enumerate(q):pos[i]=(min(j,len(q)-1-j),len(q))
cell=defaultdict(list)
for i in range(len(m)):cell[int(m[i,0]//4),int(m[i,1]//4)].append(i)
gone=set()
for i in range(len(m)):
    if m[i,4]<=0:continue
    cx,cz=int(m[i,0]//4),int(m[i,1]//4)
    for dx in(-1,0,1):
        for dz in(-1,0,1):
            for j in cell[cx+dx,cz+dz]:
                if j<=i or i in gone or j in gone or m[j,4]<=0 or grp[i]==grp[j]or not hit(m[i],m[j]):continue
                if bar[i]!=bar[j]:gone.add(j if bar[i] else i)     # a lane line stops at a crosswalk
                elif bar[i]:gone.add(min((i,j),key=lambda q:pos[q])) # the bar nearer to the end of its crosswalk goes
print('removed',sum(bar[i] for i in gone),'bars and',sum(not bar[i] for i in gone),'lane lines')
# cut every bar at the curb: paint belongs on the road only
from PIL import Image,ImageDraw
X0,Z0,X1,Z1=W['rect'];K=6;im=Image.new('1',((X1-X0)*K,(Z1-Z0)*K));dr=ImageDraw.Draw(im)
for k in('road','sett'):
    a,b=W['ground'][k+'_v'];v=np.frombuffer(bytes(raw[a:a+b*2]),'<i2').reshape(-1,2)/16;a,b=W['ground'][k+'_i'];big=len(v)>65535
    t=np.frombuffer(bytes(raw[a:a+b*(4 if IDX4 else 2)]),'<u4' if IDX4 else '<u2').reshape(-1,3)
    for q in v[t]:dr.polygon([((x-X0)*K,(z-Z0)*K) for x,z in q],fill=1)
im=np.asarray(im);cut=0
for i in np.where(bar)[0]:
    if i in gone:continue
    x,z,a,b,L=m[i,:5];t=np.linspace(-.5,.5,21)*L;px=((x+a*t-X0)*K).astype(int);pz=((z+b*t-Z0)*K).astype(int);inside=(px>=0)&(pz>=0)&(px<im.shape[1])&(pz<im.shape[0])
    if not inside.all():continue
    on=im[pz,px]
    if on.mean()>.93:continue
    best=(0,0);st=None
    for j,q in enumerate(list(on)+[False]):
        if q and st is None:st=j
        if not q and st is not None:best=max(best,(j-st,st));st=None
    cut+=1
    if best[0]<7:gone.add(i);continue
    lo,hi=t[best[1]],t[best[1]+best[0]-1];m[i,0]=x+a*(lo+hi)/2;m[i,1]=z+b*(lo+hi)/2;m[i,4]=hi-lo
print('cut at the curb',cut)
out=np.frombuffer(bytes(raw[o:o+n*2]),'<i2').reshape(-1,6).copy();out[:,:2]=np.round(m[:,:2]*16);out[:,4]=np.round(m[:,4]*100)
for i in gone:out[i,4:]=0   # size zero: invisible, and every offset in the file stays the same
raw[o:o+n*2]=out.tobytes()
if '--write' in sys.argv:open(D+'ground.bin','wb').write(gzip.compress(bytes(raw),9,mtime=0));print('written')
