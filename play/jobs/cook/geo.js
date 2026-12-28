// Small modelling kit: every shape is written into one big list of triangles with colour, shine and picture position per corner.
import * as THREE from 'three';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const rng=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hc=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
export function noise(x,y=0,z=0){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);const L=(a,b,t)=>a+(b-a)*t;return L(L(L(hc(X,Y,Z),hc(X+1,Y,Z),u),L(hc(X,Y+1,Z),hc(X+1,Y+1,Z),u),v),L(L(hc(X,Y,Z+1),hc(X+1,Y,Z+1),u),L(hc(X,Y+1,Z+1),hc(X+1,Y+1,Z+1),u),v),w);}
export const fbm=(x,y=0,z=0)=>noise(x,y,z)*.55+noise(x*2.1+7,y*2.1,z*2.1)*.28+noise(x*4.3,y*4.3+3,z*4.3)*.17;
const _c=new THREE.Color();export const lin=(h)=>{_c.set(h);return[_c.r,_c.g,_c.b];};
export const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
// A shape: p(osition) n(ormal) u(v) i(ndex), plain arrays
export class Shape{constructor(){this.p=[];this.n=[];this.u=[];this.i=[];this.c=null;this.m=null;}
  static from(g){const s=new Shape();s.p=Array.from(g.attributes.position.array);s.n=Array.from(g.attributes.normal.array);s.u=g.attributes.uv?Array.from(g.attributes.uv.array):new Array(s.p.length/3*2).fill(0);s.i=g.index?Array.from(g.index.array):s.p.length?Array.from({length:s.p.length/3},(_,i)=>i):[];return s;}
  get count(){return this.p.length/3;}
  map(f){for(let i=0;i<this.count;i++){const r=f(this.p[i*3],this.p[i*3+1],this.p[i*3+2],i);if(r){this.p[i*3]=r[0];this.p[i*3+1]=r[1];this.p[i*3+2]=r[2];}}return this;}
  normals(weld=true){const n=this.count,N=new Float64Array(n*3),key=new Map(),id=new Int32Array(n);if(weld)for(let i=0;i<n;i++){const k=Math.round(this.p[i*3]*2e4)+','+Math.round(this.p[i*3+1]*2e4)+','+Math.round(this.p[i*3+2]*2e4);if(!key.has(k))key.set(k,i);id[i]=key.get(k);}else for(let i=0;i<n;i++)id[i]=i;const p=this.p;
    for(let t=0;t<this.i.length;t+=3){const a=this.i[t],b=this.i[t+1],c=this.i[t+2],ux=p[b*3]-p[a*3],uy=p[b*3+1]-p[a*3+1],uz=p[b*3+2]-p[a*3+2],vx=p[c*3]-p[a*3],vy=p[c*3+1]-p[a*3+1],vz=p[c*3+2]-p[a*3+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of[a,b,c]){const k=id[q]*3;N[k]+=x;N[k+1]+=y;N[k+2]+=z;}}
    for(let i=0;i<n;i++){const k=id[i]*3,l=Math.hypot(N[k],N[k+1],N[k+2])||1;this.n[i*3]=N[k]/l;this.n[i*3+1]=N[k+1]/l;this.n[i*3+2]=N[k+2]/l;}return this;}
  tf(m){const q=V(),N=new THREE.Matrix3().getNormalMatrix(m);for(let i=0;i<this.count;i++){q.set(this.p[i*3],this.p[i*3+1],this.p[i*3+2]).applyMatrix4(m);this.p[i*3]=q.x;this.p[i*3+1]=q.y;this.p[i*3+2]=q.z;q.set(this.n[i*3],this.n[i*3+1],this.n[i*3+2]).applyMatrix3(N).normalize();this.n[i*3]=q.x;this.n[i*3+1]=q.y;this.n[i*3+2]=q.z;}if(m.determinant()<0)for(let t=0;t<this.i.length;t+=3){const a=this.i[t];this.i[t]=this.i[t+1];this.i[t+1]=a;}return this;}
  at(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){return this.tf(M(x,y,z,rx,ry,rz,s));}
  // paint: colour number, or a function of position and normal that returns [r,g,b] (linear)
  paint(col,rough=.6,metal=0,glow=0,soft=0){const n=this.count,c=this.c=new Float32Array(n*3),m=this.m=new Float32Array(n*4);const f=typeof col==='function'?col:null,k=f?null:lin(col);for(let i=0;i<n;i++){const q=f?f(this.p[i*3],this.p[i*3+1],this.p[i*3+2],this.n[i*3],this.n[i*3+1],this.n[i*3+2],i):k;c[i*3]=q[0];c[i*3+1]=q[1];c[i*3+2]=q[2];m[i*4]=typeof rough==='function'?rough(this.p[i*3],this.p[i*3+1],this.p[i*3+2]):rough;m[i*4+1]=metal;m[i*4+2]=glow;m[i*4+3]=soft;}return this;}
  // put uv 0..1 into a picture region [u0,v0,u1,v1]; without region the shape is plain
  region(r){const u=this.u;for(let i=0;i<u.length;i+=2){u[i]=lerp(r[0],r[2],u[i]);u[i+1]=lerp(r[1],r[3],u[i+1]);}this.tex=true;return this;}
  add(s){if(this.p.length&&!this.c)this.paint(0xffffff);if(this.p.length&&!this.tex&&!this.keepUV)for(let i=0;i<this.u.length;i+=2){this.u[i]=WHITE[0];this.u[i+1]=WHITE[1];}if(this.c&&!Array.isArray(this.c)){this.c=Array.from(this.c);this.m=Array.from(this.m);}const b=this.count,push=(a,q)=>{for(let i=0;i<q.length;i++)a.push(q[i]);};push(this.p,s.p);push(this.n,s.n);for(let i=0;i<s.count;i++){if(s.tex||s.keepUV){this.u.push(s.u[i*2],s.u[i*2+1]);}else this.u.push(WHITE[0],WHITE[1]);}for(let i=0;i<s.i.length;i++)this.i.push(s.i[i]+b);const n=s.count;if(!s.c)s.paint(0xffffff);this.c??=[];this.m??=[];push(this.c,s.c);push(this.m,s.m);this.keepUV=true;return this;}
  clone(){const s=new Shape();s.p=[...this.p];s.n=[...this.n];s.u=[...this.u];s.i=[...this.i];s.c=this.c?Float32Array.from(this.c):null;s.m=this.m?Float32Array.from(this.m):null;s.tex=this.tex;s.keepUV=this.keepUV;return s;}
  geometry(){const g=new THREE.BufferGeometry(),n=this.count;if(!this.c)this.paint(0xffffff);const uv=new Float32Array(n*2);for(let i=0;i<n;i++){uv[i*2]=this.tex||this.keepUV?this.u[i*2]:WHITE[0];uv[i*2+1]=this.tex||this.keepUV?this.u[i*2+1]:WHITE[1];}
    g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(this.p),3));g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(this.n),3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(Float32Array.from(this.c),3));const m=new Uint8Array(n*4);for(let i=0;i<n*4;i++)m[i]=clamp(this.m[i])*255;g.setAttribute('aM',new THREE.BufferAttribute(m,4,true));g.setIndex(n>65535?new THREE.BufferAttribute(Uint32Array.from(this.i),1):new THREE.BufferAttribute(Uint16Array.from(this.i),1));return g;}}
export const WHITE=[.5,.5];
const _e=new THREE.Euler(),_q=new THREE.Quaternion();
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),Array.isArray(s)?V(...s):V(s,s,s));
// ---- shapes
export const sphere=(r=1,a=16,b=10)=>{const s=Shape.from(new THREE.SphereGeometry(r,a,b));return s;};
export const ico=(r=1,d=2)=>{const g=new THREE.IcosahedronGeometry(r,d);const s=weld(Shape.from(g));return s.normals();};
export function weld(s,e=2e4){const key=new Map(),o=new Shape(),id=[];for(let i=0;i<s.count;i++){const k=Math.round(s.p[i*3]*e)+','+Math.round(s.p[i*3+1]*e)+','+Math.round(s.p[i*3+2]*e);if(!key.has(k)){key.set(k,o.p.length/3);o.p.push(s.p[i*3],s.p[i*3+1],s.p[i*3+2]);o.n.push(s.n[i*3],s.n[i*3+1],s.n[i*3+2]);o.u.push(s.u[i*2],s.u[i*2+1]);}id[i]=key.get(k);}for(let t=0;t<s.i.length;t+=3){const a=id[s.i[t]],b=id[s.i[t+1]],c=id[s.i[t+2]];if(a!==b&&b!==c&&a!==c)o.i.push(a,b,c);}return o;}
// profile [[r,y],...] from bottom to top, turned around y. sharp corners when an entry has a third value
export function lathe(pr,seg=24,arc=TAU,off=0){const s=new Shape(),pts=[];for(let i=0;i<pr.length;i++){pts.push([pr[i][0],pr[i][1]]);if(pr[i][2])pts.push([pr[i][0],pr[i][1]]);}
  const N=pts.length,nr=[];let k=0;const seg2=[];for(let i=0;i<pr.length-1;i++)seg2.push([pr[i+1][1]-pr[i][1],-(pr[i+1][0]-pr[i][0])]);
  let q=0;for(let i=0;i<pr.length;i++){const a=seg2[i-1],b=seg2[i],nm=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l];};if(pr[i][2]){nr.push(a?nm(a):nm(b),b?nm(b):nm(a));}else{const A=a?nm(a):[0,0],B=b?nm(b):[0,0];nr.push(nm([A[0]+B[0],A[1]+B[1]]));}}
  let L=0;const len=[0];for(let i=1;i<N;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);len.push(L);}
  for(let j=0;j<=seg;j++){const t=off+arc*j/seg,c=Math.cos(t),d=Math.sin(t);for(let i=0;i<N;i++){s.p.push(pts[i][0]*c,pts[i][1],pts[i][0]*d);s.n.push(nr[i][0]*c,nr[i][1],nr[i][0]*d);s.u.push(j/seg,len[i]/L);}}
  for(let j=0;j<seg;j++)for(let i=0;i<N-1;i++){const a=j*N+i,b=a+1,c=a+N,d=c+1;if(pts[i][0]===pts[i+1][0]&&pts[i][1]===pts[i+1][1])continue;if(pts[i+1][0]>1e-6)s.i.push(a,b,d);if(pts[i][0]>1e-6)s.i.push(a,d,c);}return s;}
export const cyl=(r0,r1,h,seg=16)=>lathe([[0,0,1],[r0,0,1],[r1,h,1],[0,h,1]],seg);
// box with bevelled edges: 6 faces, 12 edge strips, 8 corners
export function rbox(w,h,d,b=.004,uvw=false){const s=new Shape(),x=w/2,y=h/2,z=d/2;b=Math.min(b,x*.9,y*.9,z*.9);const P=[];const face=(ax,sg)=>{const u=(ax+1)%3,v=(ax+2)%3,H=[x,y,z],o=s.count;for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[ax]=sg*H[ax];p[u]=a*(H[u]-b);p[v]=c*(H[v]-b);s.p.push(...p);const n=[0,0,0];n[ax]=sg;s.n.push(...n);let U,W;if(ax===1){U=(p[0]/w+.5);W=(p[2]/d+.5);}else if(ax===0){U=p[2]/d+.5;W=p[1]/h+.5;}else{U=p[0]/w+.5;W=p[1]/h+.5;}s.u.push(U,W);}
    sg>0?s.i.push(o,o+1,o+2,o,o+2,o+3):s.i.push(o,o+2,o+1,o,o+3,o+2);P.push([ax,sg,o]);};for(let a=0;a<3;a++)for(const g of[-1,1])face(a,g);
  const find=(ax,sg,sx)=>{const f=P.find(q=>q[0]===ax&&q[1]===sg),u=(ax+1)%3,v=(ax+2)%3,a=sx[u],c=sx[v];return f[2]+(a<0?(c<0?0:3):(c<0?1:2));};
  const tri=(a,b,c)=>{const p=s.p,ux=p[b*3]-p[a*3],uy=p[b*3+1]-p[a*3+1],uz=p[b*3+2]-p[a*3+2],vx=p[c*3]-p[a*3],vy=p[c*3+1]-p[a*3+1],vz=p[c*3+2]-p[a*3+2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],m=[p[a*3]+p[b*3]+p[c*3],p[a*3+1]+p[b*3+1]+p[c*3+1],p[a*3+2]+p[b*3+2]+p[c*3+2]];n[0]*m[0]+n[1]*m[1]+n[2]*m[2]>0?s.i.push(a,b,c):s.i.push(a,c,b);};
  if(b>0){for(let ax=0;ax<3;ax++){const u=(ax+1)%3,v=(ax+2)%3;for(const a of[-1,1])for(const c of[-1,1]){const s0=[0,0,0],s1=[0,0,0];s0[ax]=-1;s1[ax]=1;s0[u]=s1[u]=a;s0[v]=s1[v]=c;const A=find(u,a,s0),B=find(u,a,s1),C=find(v,c,s0),D=find(v,c,s1);tri(A,B,D);tri(A,D,C);}}
    for(const a of[-1,1])for(const c of[-1,1])for(const e of[-1,1])tri(find(0,a,[a,c,e]),find(1,c,[a,c,e]),find(2,e,[a,c,e]));}
  return s;}
// flat grid in the xz plane (facing up) or xy plane (facing +z)
export function grid(w,h,nx=1,ny=1,up=true){const s=new Shape();for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=(i/nx-.5)*w,y=(j/ny-.5)*h;up?s.p.push(x,0,-y):s.p.push(x,y,0);up?s.n.push(0,1,0):s.n.push(0,0,1);s.u.push(i/nx,j/ny);}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;s.i.push(a,b,d,a,d,c);}return s;}
// tube along points, radius number or function(t)
export function tube(pts,r=.01,seg=8,closed=false,cap=true){const s=new Shape(),P=pts.map(p=>Array.isArray(p)?V(...p):p),n=P.length,T=[];for(let i=0;i<n;i++){const a=P[closed?(i-1+n)%n:Math.max(0,i-1)],b=P[closed?(i+1)%n:Math.min(n-1,i+1)];T.push(b.clone().sub(a).normalize());}let N=Math.abs(T[0].y)<.9?V(0,1,0):V(1,0,0);N.sub(T[0].clone().multiplyScalar(N.dot(T[0]))).normalize();
  const R=typeof r==='function'?r:()=>r;for(let i=0;i<n;i++){if(i){N.sub(T[i].clone().multiplyScalar(N.dot(T[i])));N.normalize();}const B=T[i].clone().cross(N),q=R(i/(n-1),i);for(let j=0;j<=seg;j++){const a=j/seg*TAU,x=N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B,Math.sin(a));s.p.push(P[i].x+x.x*q,P[i].y+x.y*q,P[i].z+x.z*q);s.n.push(x.x,x.y,x.z);s.u.push(i/(n-1),j/seg);}}
  const m=closed?n:n-1;for(let i=0;i<m;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,c=((i+1)%n)*(seg+1)+j,d=c+1;s.i.push(a,b,c,b,d,c);}
  if(cap&&!closed)for(const e of[0,n-1]){const o=s.count,t=T[e].clone().multiplyScalar(e?1:-1);s.p.push(P[e].x+t.x*R(e?1:0,e)*.35,P[e].y+t.y*R(e?1:0,e)*.35,P[e].z+t.z*R(e?1:0,e)*.35);s.n.push(t.x,t.y,t.z);s.u.push(0,0);const b=e*(seg+1);for(let j=0;j<seg;j++)e?s.i.push(o,b+j,b+j+1):s.i.push(o,b+j+1,b+j);}return s;}
export const curve=(pts,n=16,closed=false)=>new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),closed,'catmullrom',.5).getPoints(n);
export const torus=(R,r,a=24,b=8)=>Shape.from(new THREE.TorusGeometry(R,r,b,a));
// flat outline (list of [x,y]) with thickness and a soft edge; front faces +z
export function slab(o,t=.01,b=.002){const sh=new THREE.Shape(o.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.0001,t-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:1});g.translate(0,0,b);return Shape.from(g);}
