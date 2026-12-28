import numpy as np,scipy.io.wavfile as W,sys,glob
from lufs import lufs
SR=44100
for p in sorted(glob.glob(sys.argv[1])):
    x=W.read(p)[1].astype('f8')/32768;m=x.mean(1);f=np.fft.rfftfreq(1<<15,1/SR);S=0
    for i in range(0,len(m)-(1<<15),1<<14): S=S+abs(np.fft.rfft(m[i:i+(1<<15)]*np.hanning(1<<15)))**2
    b=[10*np.log10(S[(f>=c/1.414)&(f<c*1.414)].sum()/S.sum()+1e-12) for c in(31,63,125,250,500,1000,2000,4000,8000,14000)]
    # clicks: sample-to-sample jumps far above their neighbourhood in the top octave
    d=np.abs(np.diff(m,3));k=2205;n=len(d)//k;loc=d[:n*k].reshape(n,k);r=loc.max(1)/(np.median(loc,1)+1e-6)
    e=np.sqrt((m[:len(m)//4410*4410].reshape(-1,4410)**2).mean(1));act=e[:-30]
    side=((x[:,0]-x[:,1])**2).mean()/((x[:,0]+x[:,1])**2).mean()
    print(p.split('/')[-1][:-4].ljust(10),*lufs(p),'oct dB',' '.join(f'{v:.0f}' for v in b),'| quiet 0.1s blocks',int((act<1e-3).sum()),'| jump',round(r.max()),'at',round(np.argmax(r)*k/SR,2),'| side/mid',round(10*np.log10(side+1e-9),1),'dc',round(m.mean(),5))
