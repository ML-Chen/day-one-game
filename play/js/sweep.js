// Sun shadows for the whole neighbourhood, on a 1 m grid. Runs in a worker, or directly when the page needs the answer at once.
// Result per cell: height of the shade (anything lower is in shade), and how much sunny street and wall is nearby (for bounced light). Half floats.
const F32=new Float32Array(1),I32=new Int32Array(F32.buffer);
const half=x=>{F32[0]=x;const b=I32[0],e=(b>>23&255)-112;return e<=0?0:e>30?31743:(e<<10|b>>13&1023);};
let X=0,Z=0,C=1,R=12,H=null,open=null,out=null,b0=null,b1=null,W=null;
// Towers throw shorter shadows than in reality. With real heights, no evening sun would ever reach these streets.
export const lower=h=>h<14?h:14+(h-14)*.12;
export function init(o){X=o.w;Z=o.h;C=o.c;R=Math.round(12/C);const n=X*Z;H=new Float32Array(n);open=new Uint8Array(n);for(let i=0;i<n;i++){H[i]=lower(o.H[i]);open[i]=o.H[i]<1.5?1:0;}out=new Float32Array(n);b0=new Float32Array(n);b1=new Float32Array(n);
  W=new Float32Array(n);for(let i=0;i<n;i++)W[i]=open[i];for(let k=0;k<2;k++){blur(W,b1,1,X,X,Z);blur(b1,W,X,1,Z,X);}}
function blur(a,o,dx,dy,n,m){for(let j=0;j<m;j++){let s=0;const b=j*dy;for(let i=0;i<R;i++)s+=a[b+i*dx];for(let i=0;i<n;i++){if(i+R<n)s+=a[b+(i+R)*dx];if(i-R-1>=0)s-=a[b+(i-R-1)*dx];o[b+i*dx]=s/(2*R+1);}}}
export function sweep(dir){const l=Math.hypot(dir[0],dir[2])||1e-4,tx=dir[0]/l,tz=dir[2]/l,tan=Math.max(dir[1],.02)/l,major=Math.abs(tx)>Math.abs(tz),step=1/Math.max(Math.abs(tx),Math.abs(tz)),drop=step*C*tan,sx=major?Math.sign(tx):tx*step,sz=major?tz*step:Math.sign(tz),pos=(major?tx:tz)>0,A=major?X:Z,B=major?Z:X,s0=pos?A-1:0,ds=pos?-1:1;
  for(let a=0,i=s0;a<A;a++,i+=ds)for(let j=0;j<B;j++){const x=major?i:j,z=major?j:i,px=x+sx,pz=z+sz;let v=0;if(px>=0&&pz>=0&&px<X-1&&pz<Z-1){const ix=px|0,iz=pz|0,f=major?pz-iz:px-ix,q=iz*X+ix,r=major?q+X:q+1;const h=H[q]*(1-f)+H[r]*f,o=out[q]*(1-f)+out[r]*f;v=(h>o?h:o)-drop;}out[z*X+x]=v>0?v:0;}
  const n=X*Z;for(let i=0;i<n;i++)b0[i]=open[i]?(out[i]<1?1:out[i]<9?.55:.12):0;for(let k=0;k<2;k++){blur(b0,b1,1,X,X,Z);blur(b1,b0,X,1,Z,X);}
  const r=new Uint16Array(n*2);for(let i=0;i<n;i++){r[i*2]=half(out[i]);const w=W[i];r[i*2+1]=half(w>.02?Math.min(1,b0[i]/w):.4);}return r;}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=e=>{const m=e.data;if(m.H)init(m);else{const r=sweep(m.dir);self.postMessage({id:m.id,r},[r.buffer]);}};
