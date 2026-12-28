import numpy as np,scipy.io.wavfile as W,glob
SR=44100
for p in sorted(glob.glob('r/*.wav')):
    x=W.read(p)[1].astype('f8')/32768;k=441;n=len(x)//k;e=abs(x[:n*k]).reshape(n,k*2).max(1);o=[]
    i=np.where(e>.4)[0];g=[]
    for j in i:
        if not g or j-g[-1][-1]>15:g.append([j,j])
        else:g[-1][-1]=j
    top=sorted(g,key=lambda q:-e[q[0]:q[1]+1].max())[:4]
    print(p[2:-4].ljust(11),'peaks>-8dB per min',round(len(g)/(len(x)/SR/60),1),[(round(q[0]/100,2),round(e[q[0]:q[1]+1].max(),2)) for q in top])
