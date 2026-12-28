# Turns the painted HDR skies into small webp pictures. Brightness v is stored as sqrt(v/6). Upper half only.
# python3 -I tools/play_sky.py <folder with rom_*.hdr> [names]
import numpy as np,sys,os,json
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'../play/img/');SRC=sys.argv[1]
def hdr(p):
    b=open(p,'rb').read();i=b.index(b'\n\n')+2;j=b.index(b'\n',i);d=b[i:j].split();h,w=int(d[1]),int(d[3]);b=np.frombuffer(b,'u1',offset=j+1);o=np.empty((h,w,4),'u1')
    if len(b)==h*w*4:o[:]=b.reshape(h,w,4)
    else:
        k=0
        for y in range(h):
            k+=4
            for c in range(4):
                x=0
                while x<w:
                    n=int(b[k]);k+=1
                    if n>128:o[y,x:x+n-128,c]=b[k];k+=1;x+=n-128
                    else:o[y,x:x+n,c]=b[k:k+n];k+=n;x+=n
    e=o[...,3:].astype('f4');return o[...,:3]*np.exp2(e-136)
info={}
for n in sys.argv[2:] or ['gold','dusk','night','day','dawn']:
    a=hdr(f'{SRC}/rom_{n}.hdr');h=a.shape[0]//2;d=json.load(open(f'{SRC}/rom_{n}.json'));az=float(np.arctan2(d[2],d[0]))
    up=np.clip(a[:h],0,6);img=(np.sqrt(up/6)*255+.5).astype('u1');Image.fromarray(img).save(OUT+f'sky_{n}.webp',quality=88,method=6)
    # average light from the sky: top, sides, for the ambient colours
    th=(np.arange(h)+.5)/h*np.pi/2;w=np.sin(th)[:,None,None];top=(a[:h]*w*np.cos(th)[:,None,None]).sum((0,1))/(w*np.cos(th)[:,None,None]).sum()/a.shape[1];side=(a[:h]*w*np.sin(th)[:,None,None]).sum((0,1))/(w*np.sin(th)[:,None,None]).sum()/a.shape[1];hz=a[int(h*.93):h].mean((0,1))
    info[n]=dict(az=round(az,4),el=round(float(np.arcsin(d[1])),4),top=[round(float(x),3) for x in top],side=[round(float(x),3) for x in side],hz=[round(float(x),3) for x in hz]);print(n,a.shape,os.path.getsize(OUT+f'sky_{n}.webp'),info[n])
json.dump(info,open(OUT+'../data/skies.json','w'))
