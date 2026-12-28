# Builds the compact world files for play/ from the full city (game/data/city.bin, ground.bin).
# python3 tools/play_world.py [game/data folder]     Needs numpy, scipy, numba, pillow.
# Output: play/data/near.bin.gz, far.bin.gz (buildings), ground.bin.gz, masks.bin.gz, height.bin.gz, world.json, play/img/ao.png
import numpy as np,json,gzip,sys,os,math
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from numba import njit,prange
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'../play/data/');SRC=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'../game/data')
J=json.load(open(SRC+'/city.json'));n=J['n'];b=np.memmap(SRC+'/city.bin','<f4','r')
P=np.array(b[:n*3]).reshape(-1,3,3);N=np.array(b[n*3:n*6]).reshape(-1,3,3);U=np.array(b[n*6:n*9]).reshape(-1,3,3);M=np.array(b[n*9:]).reshape(n,4)[::3]
g=np.fromfile(SRC+'/ground.bin','<f4');sec=lambda k:g[J['ground'][k][0]:sum(J['ground'][k])]
R=(-330,60,830,900)   # walkable rectangle x0,z0,x1,z1
meta={'rect':R}
def save(name,raw):
    with open(OUT+name,'wb') as f:f.write(gzip.compress(raw,9,mtime=0))
    print(name,len(raw),'->',os.path.getsize(OUT+name))
c=P.mean(1);w=U[:,0,2];trim=w<-1.5;roof=(w<-.5)&~trim
dx=np.maximum(np.maximum(R[0]-c[:,0],c[:,0]-R[2]),0);dz=np.maximum(np.maximum(R[1]-c[:,2],c[:,2]-R[3]),0);d=np.hypot(dx,dz);H=M[:,2]
bk=c[:,0]>880
near=(d<=45)&~bk
far=~near&~trim&((~bk&((d<=160)|((H>32)&(d<=1000))|((H>70)&(d<=1700))))|(bk&(c[:,0]<1500)&(H>16)&(c[:,2]>-250)))
print('near',near.sum(),'far',far.sum())
def pack(sel,cell,name):
    idx=np.where(sel)[0];cx=np.floor(c[idx,0]/cell).astype(int);cz=np.floor(c[idx,2]/cell).astype(int);key=cx*10000+cz;chunks=[];blob=[]
    for k in np.unique(key):
        t=idx[key==k];ox=(cx[key==k][0]+.5)*cell;oz=(cz[key==k][0]+.5)*cell
        p=P[t].reshape(-1,3);q=np.empty((len(p),3),'<i2');q[:,0]=np.clip(np.round((p[:,0]-ox)*50),-32767,32767);q[:,1]=np.round(p[:,1]*50);q[:,2]=np.clip(np.round((p[:,2]-oz)*50),-32767,32767)
        nn=np.round(N[t].reshape(-1,3)*127).astype('i1');u=U[t].reshape(-1,3);kind=np.where(trim[t],2,np.where(roof[t],1,0)).repeat(3).astype('u1')
        uu=np.where(kind==1,0,np.round(np.clip(u[:,0],0,2000)*32)).astype('<u2');ww=np.where(kind==0,np.round(np.clip(u[:,2],0,2000)*32),0).astype('<u2')
        m=M[t].repeat(3,0);st=(m[:,0].astype('u1')|(kind<<4)).astype('u1');sd=np.round(m[:,1]*255).astype('u1');hh=np.round(np.clip(m[:,2],0,650)*100).astype('<u2')
        rec=np.zeros(len(p),dtype=[('p','<i2',3),('s','u1'),('d','u1'),('n','i1',3),('z','u1'),('u','<u2'),('w','<u2'),('h','<u2'),('y','<u2')])
        rec['p']=q;rec['s']=st;rec['d']=sd;rec['n']=nn;rec['u']=uu;rec['w']=ww;rec['h']=hh
        uq,inv=np.unique(rec,return_inverse=True)
        # keep first-seen order so gzip and the vertex cache both do well
        first=np.full(len(uq),1<<30);np.minimum.at(first,inv,np.arange(len(inv)));order=np.argsort(first);rank=np.empty_like(order);rank[order]=np.arange(len(order));uq=uq[order];ix=rank[inv].astype('<u4')
        T=ix.reshape(-1,3);T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
        # numbers are stored as differences, one attribute after another: gzip packs them better
        fi=T.reshape(-1).astype('<i4');di=np.diff(fi,prepend=0).astype('<i4')
        parts=[np.diff(uq['p'],axis=0,prepend=np.zeros((1,3),'<i2')).astype('<i2').T.copy().tobytes(),uq['u'].tobytes(),uq['w'].tobytes(),uq['h'].tobytes(),di.tobytes(),uq['s'].tobytes(),uq['d'].tobytes(),uq['n'].T.copy().tobytes()]
        raw=b''.join(parts);raw+=b'\0'*(-len(raw)%4)
        chunks.append(dict(x=float(ox),z=float(oz),v=len(uq),i=len(fi),y=round(float(p[:,1].max()),1),r=round(float(np.hypot(p[:,0]-ox,p[:,2]-oz).max()),1)));blob.append(raw)
    meta[name]=chunks;save(name+'.bin.gz',b''.join(blob));print(name,'chunks',len(chunks),'verts',sum(q['v'] for q in chunks),'tris',sum(q['i'] for q in chunks)//3)
pack(near,150,'near');pack(far,420,'far')
# ---- ground
def quant(a):return np.round(a*16).astype('<i2')
gb=[];gm={}
def putg(k,a):
    r=a.tobytes();r+=b'\0'*(-len(r)%4);gm[k]=[sum(len(x) for x in gb),int(a.size)];gb.append(r)
cross=lambda t:np.abs((t[:,1,0]-t[:,0,0])*(t[:,2,1]-t[:,0,1])-(t[:,1,1]-t[:,0,1])*(t[:,2,0]-t[:,0,0]))/2
for k in ['road','sett','ped','walk','green']:
    t=sec(k).reshape(-1,3,2);ex=np.maximum(np.maximum(R[0]-60-t[:,:,0].max(1),t[:,:,0].min(1)-R[2]-60),np.maximum(R[1]-60-t[:,:,1].max(1),t[:,:,1].min(1)-R[3]-60))
    s=ex<=0;area=cross(t);t2=[t[s&(area>.02)],t[~s&(area>(8 if k!='road' else 3))] if k in('walk','road','green') else t[:0]]
    for q,suf in zip(t2,('','f')):
        uq,inv=np.unique(quant(q.reshape(-1,2)),axis=0,return_inverse=True) if len(q) else (np.zeros((0,2),'<i2'),np.zeros(0,int));inv=inv.reshape(-1).astype('<u4');putg(k+suf+'_v',uq);putg(k+suf+'_i',inv);print(k+suf,len(uq),len(inv)//3)
inr=lambda x,z,m=30:(x>R[0]-m)&(x<R[2]+m)&(z>R[1]-m)&(z<R[3]+m)
e=sec('curb').reshape(-1,4);e=e[inr(e[:,0],e[:,1])];putg('curb',quant(e))
e=sec('shore').reshape(-1,4);putg('shore',quant(e))
m=sec('marks').reshape(-1,6);m=m[inr(m[:,0],m[:,1])];mm=np.empty((len(m),6),'<i2');mm[:,:2]=np.round(m[:,:2]*16);mm[:,2:4]=np.round(m[:,2:4]*1000);mm[:,4:]=np.round(m[:,4:]*100);putg('marks',mm);print('marks',len(m))
t=sec('trees').reshape(-1,4);t=t[inr(t[:,0],t[:,1],250)];mm=np.empty((len(t),4),'<i2');mm[:,:2]=np.round(t[:,:2]*16);mm[:,2:]=np.round(t[:,2:]*100);putg('trees',mm);print('trees',len(t))
meta['ground']=gm;save('ground.bin.gz',b''.join(gb))
meta['items']={k:[[round(q,1) for q in t[:3]]+[round(t[3],2),round(t[4],2)] for t in v if inr(t[0],t[2],60)] for k,v in J['items'].items()}
# ---- masks at half a metre
Q=2;W,Hh=int((R[2]-R[0])*Q),int((R[3]-R[1])*Q)
def raster(ts,X0,Z0,q,wh,val=1):
    im=Image.new('L',wh,0);dr=ImageDraw.Draw(im)
    for t in ts:
        a=[((x-X0)*q-.5,(z-Z0)*q-.5) for x,z in t];xs=[p[0] for p in a];zs=[p[1] for p in a]
        if max(xs)<0 or min(xs)>wh[0] or max(zs)<0 or min(zs)>wh[1]:continue
        dr.polygon(a,fill=val,outline=val)
    return np.asarray(im)>0
land=ndi.binary_closing(raster(np.concatenate([sec(k).reshape(-1,3,2) for k in('road','walk','green')]),R[0],R[1],Q,(W,Hh)),iterations=2)
road=raster(sec('road').reshape(-1,3,2),R[0],R[1],Q,(W,Hh))
rf=roof&(P[:,:,1].min(1)>2.2);bld=raster(P[rf][:,:,[0,2]],R[0],R[1],Q,(W,Hh))
bld=ndi.binary_opening(ndi.binary_closing(bld,iterations=2),iterations=2)
walk=land&~bld
walk&=ndi.binary_erosion(np.ones_like(walk),iterations=6)
lab,nl=ndi.label(ndi.binary_erosion(walk,iterations=1));k=lab[int((646-R[1])*Q),int((-60-R[0])*Q)];main=lab==k;print('walk cells',walk.sum(),'main',main.sum(),'label',k)
walk=ndi.binary_dilation(main,iterations=1)&walk
def sdf(m):return ndi.distance_transform_edt(m)/Q-ndi.distance_transform_edt(~m)/Q
enc=lambda d:np.clip(np.round((d+1)*28),0,255).astype('u1')
ws=enc(sdf(walk));bs=enc(sdf(~bld))
delta=lambda a:np.diff(a.astype('i2'),axis=1,prepend=0).astype('u1')
save('masks.bin.gz',delta(ws).tobytes()+delta(bs).tobytes()+np.packbits(road).tobytes());meta['mask']=[W,Hh,Q]
Image.fromarray(np.where(walk,200,0).astype('u1')+np.where(bld,90,0).astype('u1')).save('./play/walk.png')
# ---- height map of the whole visible city for sun shadows, 2 m cells
X0,Z0,S,C=-850,-1050,1024,2
hm=np.zeros((S,S),'f4')
@njit
def splat(hm,T,X0,Z0,C):
    S=hm.shape[0]
    for k in range(len(T)):
        ax,ay,az=T[k,0];bx,by,bz=T[k,1];cx,cy,cz=T[k,2]
        ax=(ax-X0)/C-.5;bx=(bx-X0)/C-.5;cx=(cx-X0)/C-.5;az=(az-Z0)/C-.5;bz=(bz-Z0)/C-.5;cz=(cz-Z0)/C-.5
        x0=max(0,int(math.ceil(min(ax,bx,cx))));x1=min(S-1,int(math.floor(max(ax,bx,cx))));z0=max(0,int(math.ceil(min(az,bz,cz))));z1=min(S-1,int(math.floor(max(az,bz,cz))))
        D=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
        if abs(D)<1e-9:continue
        for z in range(z0,z1+1):
            for x in range(x0,x1+1):
                l0=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/D;l1=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/D;l2=1-l0-l1
                if l0>=-1e-6 and l1>=-1e-6 and l2>=-1e-6:
                    y=l0*ay+l1*by+l2*cy
                    if y>hm[z,x]:hm[z,x]=y
splat(hm,P[roof],X0,Z0,C)
zz,xx=np.mgrid[0:S,0:S];wx=xx*C+X0+1;wz=zz*C+Z0+1;hm[np.hypot(wx+354,wz+244)<33]=400   # One World Trade Center is modelled by hand in the game
hq=np.round(hm*8).astype('<u2');dd=np.diff(hq.astype('i4'),axis=1,prepend=0).astype('<u2');save('height.bin.gz',(dd&255).astype('u1').tobytes()+(dd>>8).astype('u1').tobytes());meta['height']=[X0,Z0,S,C]
# ---- sky visibility at street level, 2 m cells over the walkable rectangle
AW,AH=(R[2]-R[0])//2,(R[3]-R[1])//2
@njit(parallel=True)
def skyvis(hm,AW,AH,ox,oz):
    o=np.zeros((AH,AW),'f4');S=hm.shape[0]
    for j in prange(AH):
        for i in range(AW):
            x=i+ox;z=j+oz;acc=0.
            for a in range(24):
                ca=math.cos(a*math.pi/12);sa=math.sin(a*math.pi/12);t=0.
                for r in range(1,60):
                    xx=int(x+ca*r+.5);zz=int(z+sa*r+.5)
                    if xx<0 or zz<0 or xx>=S or zz>=S:break
                    q=(hm[zz,xx]-1.)/(r*2.)
                    if q>t:t=q
                acc+=1.-t/math.sqrt(1+t*t)
            o[j,i]=acc/24
    return o
ao=skyvis(hm,AW,AH,(R[0]-X0)//2,(R[1]-Z0)//2);op=ndi.zoom((~bld).astype('f4'),.25,order=1)[:AH,:AW]>.3;ao=ndi.gaussian_filter(ao*op,1)/np.maximum(ndi.gaussian_filter(op.astype('f4'),1),.05)
Image.fromarray((np.clip(ao,0,1)*255).astype('u1')).save(OUT+'../img/ao.png',optimize=True);meta['ao']=[AW,AH]
json.dump(meta,open(OUT+'world.json','w'),separators=(',',':'));print('world.json',os.path.getsize(OUT+'world.json'))
