// Day One cast library. Bodies, clothes, heads, hair and hands are sculpted as signed distance fields,
// meshed with surface nets, coloured per vertex and skinned to one shared bind skeleton.
// Shapes are cached by recipe, so a crowd mostly re-uses baked arrays and one shared material.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const smax=(a,b,k)=>-smin(-a,-b,k);
export function rng(seed){let s=(seed*2654435761)>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const len2=(x,y)=>Math.sqrt(x*x+y*y), len3=(x,y,z)=>Math.sqrt(x*x+y*y+z*z);
// ---------- SDF primitives
export const ell=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k0=len3(x/a,y/b,z/c),k1=len3(x/(a*a),y/(b*b),z/(c*c));return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1};
export const sph=(x,y,z,cx,cy,cz,r)=>len3(x-cx,y-cy,z-cz)-r;
export const cone=(x,y,z,a,b,r1,r2)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return len3(px-bx*t,py-by*t,pz-bz*t)-(r1+(r2-r1)*t)};
export const rbox=(x,y,z,cx,cy,cz,a,b,c,r)=>{const qx=Math.abs(x-cx)-a+r,qy=Math.abs(y-cy)-b+r,qz=Math.abs(z-cz)-c+r;return len3(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-r};
export const wob=(x,y,z)=>Math.sin(x*1.7+Math.sin(y*1.3+z*.7)*1.4)*Math.sin(y*1.9+Math.sin(z*1.1-x*.8)*1.3)*.6+Math.sin(z*2.3+x*1.2+Math.sin(y*2.1))*.4;
// ---------- surface nets with block culling and Newton projection to the exact surface
export function polygonize(f,lo,hi,h){
  const nx=Math.ceil((hi[0]-lo[0])/h)+1,ny=Math.ceil((hi[1]-lo[1])/h)+1,nz=Math.ceil((hi[2]-lo[2])/h)+1,B=6,sx=1,sy=nx,sz=nx*ny;
  const g=new Float32Array(nx*ny*nz).fill(NaN),vi=new Int32Array(nx*ny*nz).fill(-1);const blocks=[];const R=B*h*.87*1.35+h;
  for(let k=0;k<nz-1;k+=B)for(let j=0;j<ny-1;j+=B)for(let i=0;i<nx-1;i+=B)if(Math.abs(f(lo[0]+(i+B/2)*h,lo[1]+(j+B/2)*h,lo[2]+(k+B/2)*h))<R)blocks.push(i,j,k);
  const val=(i,j,k)=>{const o=i+j*sy+k*sz;let v=g[o];if(v!==v){v=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);g[o]=v}return v};
  const pos=[],cells=[];const c=new Float64Array(8);
  for(let b=0;b<blocks.length;b+=3){const i1=Math.min(blocks[b]+B,nx-1),j1=Math.min(blocks[b+1]+B,ny-1),k1=Math.min(blocks[b+2]+B,nz-1);
    for(let k=blocks[b+2];k<k1;k++)for(let j=blocks[b+1];j<j1;j++)for(let i=blocks[b];i<i1;i++){
      let m=0;for(let q=0;q<8;q++){c[q]=val(i+(q&1),j+(q>>1&1),k+(q>>2));if(c[q]<0)m|=1<<q}
      if(m===0||m===255)continue;let X=0,Y=0,Z=0,n=0;
      for(let q=0;q<8;q++)for(let a=0;a<3;a++){const q2=q|(1<<a);if(q2===q)continue;if(((m>>q)&1)===((m>>q2)&1))continue;const t=c[q]/(c[q]-c[q2]);X+=(q&1)+(a===0?t:0);Y+=(q>>1&1)+(a===1?t:0);Z+=(q>>2)+(a===2?t:0);n++}
      vi[i+j*sy+k*sz]=pos.length/3;pos.push(lo[0]+(i+X/n)*h,lo[1]+(j+Y/n)*h,lo[2]+(k+Z/n)*h);cells.push(i,j,k)}}
  const idx=[];const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?idx.push(a,c,b,a,d,c):idx.push(a,b,c,a,c,d)};
  for(let q=0;q<cells.length;q+=3){const i=cells[q],j=cells[q+1],k=cells[q+2],o=i+j*sy+k*sz,s=val(i,j,k)<0;
    if(j>0&&k>0&&s!==(val(i+1,j,k)<0))quad(vi[o],vi[o-sy],vi[o-sy-sz],vi[o-sz],!s);
    if(i>0&&k>0&&s!==(val(i,j+1,k)<0))quad(vi[o],vi[o-sz],vi[o-sz-sx],vi[o-sx],!s);
    if(i>0&&j>0&&s!==(val(i,j,k+1)<0))quad(vi[o],vi[o-sx],vi[o-sx-sy],vi[o-sy],!s)}
  const P=new Float32Array(pos),N=new Float32Array(pos.length),e=h*.45;
  for(let p=0;p<P.length;p+=3){let x=P[p],y=P[p+1],z=P[p+2],gx,gy,gz;const x0=x,y0=y,z0=z;
    for(let it=0;it<2;it++){gx=(f(x+e,y,z)-f(x-e,y,z))/(2*e);gy=(f(x,y+e,z)-f(x,y-e,z))/(2*e);gz=(f(x,y,z+e)-f(x,y,z-e))/(2*e);const g2=gx*gx+gy*gy+gz*gz;if(it===1||g2<.04)break;
      const s=clamp(f(x,y,z)/g2,-h*.6,h*.6);x-=gx*s;y-=gy*s;z-=gz*s}
    if(len3(x-x0,y-y0,z-z0)<h){P[p]=x;P[p+1]=y;P[p+2]=z}const l=len3(gx,gy,gz)||1;N[p]=gx/l;N[p+1]=gy/l;N[p+2]=gz/l}
  return{pos:P,nor:N,idx:new Uint32Array(idx)};
}
// project a point onto a surface along the gradient; march toward -z to find the front
export const snap=(f,p,off=0,it=5)=>{let [x,y,z]=p,e=1e-3*(Math.abs(p[1])>3?10:1),gx,gy,gz;for(let i=0;i<it;i++){const d=f(x,y,z);gx=(f(x+e,y,z)-f(x-e,y,z))/(2*e);gy=(f(x,y+e,z)-f(x,y-e,z))/(2*e);gz=(f(x,y,z+e)-f(x,y,z-e))/(2*e);const g=gx*gx+gy*gy+gz*gz||1;x-=gx*d/g*.9;y-=gy*d/g*.9;z-=gz*d/g*.9}const l=len3(gx,gy,gz)||1;const n=V(gx/l,gy/l,gz/l);return{p:V(x,y,z).addScaledVector(n,off),n}};
const front=(f,x,y,z0)=>{let z=z0;for(let i=0;i<70;i++){const d=f(x,y,z);if(d<.0005*(z0>1?20:1))break;z-=d*.8}return z};
// ---------- pieces: {pos,nor,idx,sa,sb,mx,sh} where sa/sb are palette slots
export const S={skin:0,lip:1,blush:2,mouth:3,hair:4,top:5,top2:6,top3:7,bottom:8,shoe:9,sole:10,accent:11,white:12,black:13,metal:14,hair2:15,refl:16,skinD:17};
export function paint(m,fn){const n=m.pos.length/3;m.sa=new Uint8Array(n);m.sb=new Uint8Array(n);m.mx=new Float32Array(n);m.sh=new Float32Array(n).fill(1);const isF=typeof fn==='function';
  for(let i=0;i<n;i++){const r=isF?fn(m.pos[i*3],m.pos[i*3+1],m.pos[i*3+2],m.nor[i*3],m.nor[i*3+1],m.nor[i*3+2]):fn;if(typeof r==='number'){m.sa[i]=m.sb[i]=r}else{m.sa[i]=r[0];m.sb[i]=r[1];m.mx[i]=r[2];m.sh[i]=r[3]??1}}return m}
export function geoPiece(g,slot){if(!g.attributes.normal)g.computeVertexNormals();const p=g.attributes.position.array;return paint({pos:new Float32Array(p),nor:new Float32Array(g.attributes.normal.array),idx:g.index?new Uint32Array(g.index.array):Uint32Array.from({length:p.length/3},(_,i)=>i)},slot)}
const ball=(p,r,slot,sq=[1,1,1])=>{const g=new THREE.SphereGeometry(r,14,10);g.scale(...sq);g.computeVertexNormals();g.translate(p.x,p.y,p.z);return geoPiece(g,slot)};
// flat ribbon with rounded cross-section swept along points with surface normals; w and t may be functions of 0..1
export function ribbonGeo(pts,nors,w,t,seg=8,closed=false){const n=pts.length,pos=[],idx=[];const W=typeof w==='function'?w:()=>w,T=typeof t==='function'?t:()=>t;
  for(let i=0;i<n;i++){const a=pts[closed?(i+n-1)%n:Math.max(i-1,0)],b=pts[closed?(i+1)%n:Math.min(i+1,n-1)],d=b.clone().sub(a).normalize(),nn=nors[i].clone();nn.addScaledVector(d,-nn.dot(d)).normalize();const s=d.clone().cross(nn);const u=i/(n-1);
    for(let k=0;k<seg;k++){const c=k/seg*Math.PI*2,cx=Math.cos(c),cy=Math.sin(c),e=.6;const px=Math.sign(cx)*Math.abs(cx)**e*W(u)/2,py=Math.sign(cy)*Math.abs(cy)**e*T(u)/2;pos.push(pts[i].x+s.x*px+nn.x*py,pts[i].y+s.y*px+nn.y*py,pts[i].z+s.z*px+nn.z*py)}}
  const m=closed?n:n-1;for(let i=0;i<m;i++)for(let k=0;k<seg;k++){const a=i*seg+k,b=i*seg+(k+1)%seg,i2=((i+1)%n)*seg,c=i2+k,d=i2+(k+1)%seg;idx.push(a,c,b,b,c,d)}
  if(!closed)for(let k=1;k<seg-1;k++){const o=(n-1)*seg;idx.push(0,k,k+1,o,o+k+1,o+k)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const ribbon=(pts,nors,w,t,slot,seg,cl)=>geoPiece(ribbonGeo(pts,nors,w,t,seg,cl),slot);
const curve=(pts,n)=>new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p))).getSpacedPoints(n);
const surfRibbon=(f,pts,n,off,w,t,slot,seg=8)=>{const c=curve(pts,n).map(p=>snap(f,[p.x,p.y,p.z],off));return ribbon(c.map(o=>o.p),c.map(o=>o.n),w,t,slot,seg)};
function xform(m,mat){const v=V(),nm=new THREE.Matrix3().getNormalMatrix(mat),o={...m,pos:new Float32Array(m.pos),nor:new Float32Array(m.nor)};for(let i=0;i<o.pos.length;i+=3){v.fromArray(o.pos,i).applyMatrix4(mat).toArray(o.pos,i);v.fromArray(o.nor,i).applyMatrix3(nm).normalize().toArray(o.nor,i)}if(mat.determinant()<0){o.idx=new Uint32Array(m.idx);for(let i=0;i<o.idx.length;i+=3){const t=o.idx[i];o.idx[i]=o.idx[i+1];o.idx[i+1]=t}}return o}
const mirror=m=>xform(m,new THREE.Matrix4().makeScale(-1,1,1));
const cache=new Map();export const memo=(k,fn)=>{let v=cache.get(k);if(!v)cache.set(k,v=fn());return v};
// ---------- shared material: vertex colour + per-vertex roughness / skin amount / metalness
export const castMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
castMaterial.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aMat;varying vec3 vMat;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=aMat;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMat;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vMat.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMat.z;')
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
   {float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);
    reflectedLight.indirectDiffuse*=1.+vMat.y*(vec3(.16,.05,.02)+fr*vec3(.95,.5,.36))+(1.-vMat.y)*step(.7,vMat.x)*fr*.55;
    reflectedLight.directDiffuse*=1.+vMat.y*vec3(.07,0.,-.02);}`)};
export function assemble(pieces,pal,skinned){let n=0,m=0;for(const p of pieces){n+=p.pos.length/3;m+=p.idx.length}
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),mat=new Float32Array(n*3),idx=new Uint32Array(m);let si,sw;if(skinned){si=new Uint16Array(n*4);sw=new Float32Array(n*4)}
  let o=0,q=0;for(const p of pieces){const c=p.pos.length/3;pos.set(p.pos,o*3);nor.set(p.nor,o*3);for(let i=0;i<p.idx.length;i++)idx[q+i]=p.idx[i]+o;
    for(let i=0;i<c;i++){const a=pal[p.sa[i]]||pal[5],b=pal[p.sb[i]]||a,t=p.mx[i],s=p.sh[i],j=(o+i)*3;col[j]=lerp(a.c.r,b.c.r,t)*s;col[j+1]=lerp(a.c.g,b.c.g,t)*s;col[j+2]=lerp(a.c.b,b.c.b,t)*s;mat[j]=lerp(a.r,b.r,t);mat[j+1]=lerp(a.s,b.s,t);mat[j+2]=lerp(a.m,b.m,t)}
    if(skinned){si.set(p.si,o*4);sw.set(p.sw,o*4)}o+=c;q+=p.idx.length}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('aMat',new THREE.BufferAttribute(mat,3));g.setIndex(new THREE.BufferAttribute(idx,1));
  if(skinned){g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4))}return g}
export const slotMat=(hex,r=.8,s=0,m=0)=>({c:new THREE.Color(hex),r,s,m});
// ---------- bind skeleton (reference body 1.70 m, scaled per person)
const AA=40*Math.PI/180,L1=.245,L2=.225,SH=[.15,1.262,-.005],AD=[Math.sin(AA),-Math.cos(AA)];
const BN=['hips','spine','chest','neck','head','shoulderL','elbowL','wristL','shoulderR','elbowR','wristR','hipL','kneeL','ankleL','hipR','kneeR','ankleR'];
const BP={hips:[0,.88,0],spine:[0,.98,0],chest:[0,1.12,-.005],neck:[0,1.325,-.012],head:[0,1.395,0]};
const PAR={spine:'hips',chest:'spine',neck:'chest',head:'neck',shoulderL:'chest',elbowL:'shoulderL',wristL:'elbowL',shoulderR:'chest',elbowR:'shoulderR',wristR:'elbowR',hipL:'hips',kneeL:'hipL',ankleL:'kneeL',hipR:'hips',kneeR:'hipR',ankleR:'kneeR'};
const HX=.083,KY=.46,AY=.075;
function makeBones(){const J={};for(const n of BN){J[n]=new THREE.Bone();J[n].name=n;if(PAR[n])J[PAR[n]].add(J[n])}
  for(const n of['hips','spine','chest','neck','head']){const p=BP[n],q=PAR[n]?BP[PAR[n]]:[0,0,0];J[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2])}
  for(const [s,k] of[['L',1],['R',-1]]){J['shoulder'+s].position.set(k*SH[0],SH[1]-BP.chest[1],SH[2]-BP.chest[2]);J['shoulder'+s].rotation.z=k*AA;J['elbow'+s].position.set(0,-L1,0);J['wrist'+s].position.set(0,-L2,0);
    J['hip'+s].position.set(k*HX,.845-.88,0);J['knee'+s].position.set(0,KY-.845,0);J['ankle'+s].position.set(0,AY-KY,-.008)}
  J.hips.updateMatrixWorld(true);return J}
let INV=null;const inverses=()=>{if(!INV){const J=makeBones();INV=BN.map(n=>J[n].matrixWorld.clone().invert())}return INV};
// ---------- skin weights
const armT=(x,y)=>(x-SH[0])*AD[0]+(y-SH[1])*AD[1];
const armD=(x,y,z)=>{const t=clamp(armT(x,y),0,L1+L2);return len3(x-SH[0]-AD[0]*t,y-SH[1]-AD[1]*t,z-SH[2])};
function weigh(m,kind){const n=m.pos.length/3;m.si=new Uint16Array(n*4);m.sw=new Float32Array(n*4);
  for(let i=0;i<n;i++){const x=m.pos[i*3],y=m.pos[i*3+1],z=m.pos[i*3+2],R=x<0,ax=Math.abs(x);const W=[];const add=(b,w)=>{if(w>.004)W.push([b,w])};
    if(typeof kind==='number')add(kind,1);
    else if(kind==='top'||kind==='coat'||kind==='arm'){const t=armT(ax,y);let a=ss(.115,.065,armD(ax,y,z))*ss(-.03,.075,t);if(y<.85&&kind!=='arm')a=0;if(kind==='arm')a=ss(-.05,.03,t);
      const e=ss(L1-.045,L1+.045,t),o=R?8:5;add(o,a*(1-e));add(o+1,a*e);const b=1-a;
      const c=ss(1.0,1.16,y),s=ss(.87,1.0,y),nk=ss(1.32,1.37,y)*ss(.10,.06,ax);let lg=0;if(y<.87){lg=(kind==='coat'?.92:.55)*ss(.87,.68,y);const l=ss(-.05,.05,x);add(11,b*lg*l);add(14,b*lg*(1-l))}
      const u=b*(1-lg);add(3,u*nk);add(2,u*(1-nk)*c);add(1,u*(1-nk)*(1-c)*s);add(0,u*(1-nk)*(1-c)*(1-s))}
    else if(kind==='neck'){const h=ss(1.36,1.42,y),k=ss(1.29,1.345,y);add(4,h);add(3,(1-h)*k);add(2,(1-h)*(1-k))}
    else if(kind==='leg'){const u=ss(.93,.77,y),l=u*ss(-.035,.035,x),r=u-l,k=ss(KY+.055,KY-.055,y),a=ss(.085,.05,y);const s=ss(.93,1.0,y);add(0,(1-u)*(1-s));add(1,(1-u)*s);add(11,l*(1-k));add(14,r*(1-k));add(12,l*k*(1-a));add(15,r*k*(1-a));add(13,l*k*a);add(16,r*k*a)}
    W.sort((a,b)=>b[1]-a[1]);W.length=Math.min(W.length,4);let s=0;for(const w of W)s+=w[1];for(let k=0;k<W.length;k++){m.si[i*4+k]=W[k][0];m.sw[i*4+k]=W[k][1]/s}}
  return m}
const wp=weigh;
// ---------- lofts
function table(keys){const N=96,y0=keys[0][0],y1=keys[keys.length-1][0],T=new Float32Array((N+1)*3);for(let i=0;i<=N;i++){const y=lerp(y0,y1,i/N);let k=0;while(k<keys.length-2&&y>keys[k+1][0])k++;const a=keys[Math.max(k-1,0)],b=keys[k],c=keys[k+1],d=keys[Math.min(k+2,keys.length-1)],t=(y-b[0])/(c[0]-b[0]);
    for(let q=1;q<4;q++){const m1=(c[q]-a[q])/((c[0]-a[0])||1)*(c[0]-b[0]),m2=(d[q]-b[q])/((d[0]-b[0])||1)*(c[0]-b[0]),t2=t*t,t3=t2*t;T[i*3+q-1]=(2*t3-3*t2+1)*b[q]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*c[q]+(t3-t2)*m2}}
  return y=>{const u=clamp((y-y0)/(y1-y0))*N,i=Math.min(u|0,N-1),f=u-i,o=i*3;return[lerp(T[o],T[o+3],f),lerp(T[o+1],T[o+4],f),lerp(T[o+2],T[o+5],f)]}}
const loftD=(x,z,abc)=>{const qx=x/abc[0],qz=(z-abc[2])/abc[1],x2=qx*qx,z2=qz*qz,m=.55*Math.sqrt(x2+z2)+.45*Math.sqrt(Math.sqrt(x2*x2+z2*z2));return(m-1)*Math.min(abc[0],abc[1])};
function torsoKeys(b,f,ease,hem,flare=0){const w=lerp(.90,1.20,b),d=lerp(.90,1.26,b),belly=Math.max(0,b-.5)*.09,e=ease;const K=[[.80,.159+f*.010,.110,-.002],[.88,.157+f*.010,.109,-.003],[.98,.134-f*.014,.092,0],[1.09,.146-f*.006,.102,.002],[1.19,.155-f*.012,.108+f*.008,.002],[1.265,.140-f*.008,.088,-.006],[1.305,.100,.066,-.010],[1.345,.056,.052,-.012]]
   .map(([y,a,c,z])=>{const B=belly*ss(.80,.93,y)*ss(1.24,1.05,y);return[y,a*(y>1.28?lerp(1,w,.4):w)+e*(y>1.3?.35:1)+B*.6,c*(y>1.28?1:d)+e*(y>1.3?.35:1)+B,z+B*.7]});
  if(hem<.8){const s=K[0];K.unshift([Math.min(hem,.62)-.02,s[1]+.012+flare,s[2]+.018+flare,s[3]+.004],[.70,s[1]+.006+flare*.45,s[2]+.008+flare*.45,s[3]])}else K.unshift([.74,K[0][1],K[0][2],K[0][3]]);return K}
const TOPS={tee:{ease:.013,hem:.795,sl:.165,sr:.020,neck:1},sweater:{ease:.020,hem:.80,sl:.462,sr:.018,neck:1.4,rib:1,folds:1.2},hoodie:{ease:.026,hem:.79,sl:.455,sr:.022,rib:1,hood:1,pocket:1,folds:1.3},
  jacket:{ease:.026,hem:.785,sl:.452,sr:.022,rib:1,open:.034,collar:.034,under:1,folds:1.4,zip:1},raincoat:{ease:.032,hem:.62,sl:.455,sr:.026,open:-.01,hood:1,collar:.02,flare:.03,buttons:4,folds:1},
  suit:{ease:.021,hem:.745,sl:.448,sr:.015,open:.0,lapel:1,under:1,shirt:1,tie:1,buttons:2,folds:.7},blazer:{ease:.021,hem:.755,sl:.448,sr:.015,open:.012,lapel:1,under:1,folds:.7,buttons:1},
  cardigan:{ease:.022,hem:.755,sl:.45,sr:.018,open:.022,vneck:1,under:1,shirt:1,rib:1,buttons:4,folds:1.1},scrubs:{ease:.022,hem:.78,sl:.18,sr:.026,neck:0,vee:1,pocket2:1},
  labcoat:{ease:.030,hem:.50,sl:.452,sr:.022,open:.028,lapel:1,under:1,flare:.028,folds:.9,pockets:1},coat:{ease:.032,hem:.42,sl:.452,sr:.022,open:-.01,lapel:.7,flare:.045,buttons:8,dbl:1,folds:.8,belt:1,shirt:1,tie:1,under:1},
  apron:{ease:.014,hem:.80,sl:.26,sr:.022,neck:1,apron:1,folds:1.2},vest:{ease:.026,hem:.80,sl:.462,sr:.018,open:.012,under:1,vest:1,vneck:1,folds:1},dress:{ease:.010,hem:.50,sl:.15,sr:.016,neck:.8,flare:.075,waist:1}};
function armR(b,ease){const s=lerp(.88,1.22,b);return t=>(t<L1?lerp(.050,.040,ss(0,L1,t)):lerp(.040,.030,(t-L1)/L2))*s+ease}
function topPieces(o,h){const T=TOPS[o.type]||TOPS.tee,b=o.b,f=o.f;return memo(`top|${o.type}|${b}|${f}|${h}|${o.sl||''}|${o.stripe||0}|${o.trim||0}|${o.floral||0}${o.flour||0}|${o.tie}`,()=>{
  const sl=o.sl||T.sl,out=[],hem=T.hem,flare=T.flare||0,F=(T.folds||.8);const prof=table(torsoKeys(b,f,T.ease,hem,flare)),AR=armR(b,T.sr);
  const inner=table(torsoKeys(b,f,T.under?.006:.002,.8,0));
  const openW=y=>{let w=T.open??-1;if(T.open===undefined)return-1;if(T.lapel){const k=ss(T.lapel===1?1.02:1.10,1.30,y);w=T.open+k*.052;if(T.open<=.012&&y<1.02)w=T.open+(T.lapel===1?ss(.93,.76,y)*.03:0)}else if(T.vneck)w=T.open+ss(1.06,1.30,y)*.05;else if(T.open>0)w=T.open+ss(1.12,1.32,y)*.016+ss(1.0,.8,y)*.016;else w=ss(1.24,1.33,y)*.04-.012;return w};
  const lapW=y=>T.lapel?ss(1.03,1.20,y)*ss(1.345,1.29,y)*.05:0;
  const torso=(x,y,z)=>{const yy=clamp(y,hem-.02,1.35),abc=prof(yy);let d=loftD(x,z,abc);const ax=Math.abs(x),zf=z-abc[2];
    d+=.0035*F*wob(x*16,y*26+ax*14,z*16)*ss(1.25,1.12,y)*ss(hem,hem+.06,y);
    if(hem<.7){const an=Math.atan2(x,zf);d+=(T.waist?.013:.006)*Math.sin(an*(T.waist?11:7)+.7)*ss(.86,hem,y)}
    if(T.waist)d+=.006*ss(.03,0,Math.abs(y-.985));
    if(T.rib)d+=.003*ss(hem+.045,hem+.028,y);
    if(T.pocket&&zf>0&&y<1.0&&y>.86)d-=.007*ss(.115,.105,ax+(y-.86)*.35)*ss(.862,.872,y)*ss(.995,.985,y);
    if(T.lapel&&zf>0){const w=openW(y),L=lapW(y);if(L>.004)d-=.0065*ss(w+L+.004,w+L-.003,ax)*(1-.8*ss(.012,.0,Math.abs(y-1.235-(ax-.06)*.5)))}
    if(T.pocket2&&zf>0)d-=.004*ss(.030,.026,Math.abs(x-.075))*ss(.034,.030,Math.abs(y-1.13));
    if(T.pockets&&zf>0)d-=.006*ss(.05,.045,Math.abs(ax-.10))*ss(.055,.05,Math.abs(y-.80));
    if(T.open!==undefined){const inn=loftD(x,z,inner(clamp(y,.78,1.35)))-(hem<.8&&y<.8?.02*ss(.8,.7,y)+flare*.5*ss(.8,.6,y):0);const w=openW(y);if(w>-.005)d=smax(d,-Math.max(inn-.001,ax-w-.035,-zf-.01),.004);if(zf>-.02){if(w>-.005)d=smax(d,(w-ax)*.9,.007);else d+=.004*ss(.004,0,ax)}}
    if(T.vee&&zf>0)d=smax(d,-(Math.max((ax-(y-1.17)*.42)*.9,1.17-y,-zf+.02)),.004);
    return smax(smax(d,hem-y,.010),y-1.335+(z>-.02?ss(-.02,.06,z)*.030:0),.012)};
  const arm=(x,y,z)=>{const ax=Math.abs(x),t=armT(ax,y),tc=clamp(t,-.01,sl);const px=ax-SH[0]-AD[0]*tc,py=y-SH[1]-AD[1]*tc,pz=z-SH[2];const q=len3(px,py,pz);let r=AR(tc);
    const an=Math.atan2(pz,-px*AD[1]+py*AD[0]);const bend=ss(.09,0,Math.abs(t-L1));
    r+=F*(.0028*Math.sin(t*95+an*1.6+(x>0?0:1.7))*bend+.0022*Math.sin(t*120+Math.sin(an*2)*1.5)*ss(sl-.10,sl-.03,t)*(sl>.3?1:0)+.0022*wob(px*30,t*22,pz*30+x*3));
    if(T.rib&&sl>.4)r-=.009*ss(sl-.042,sl-.030,t);else if(sl<.4)r+=.004*ss(sl*.4,sl,t)+(sl>.2?.004*ss(sl-.032,sl-.026,t):0);
    let d=q-r;d=smax(d,t-sl,.006);if(h>.008)return d;const c=Math.max(q-(r-.0105),sl-.022-t);return smax(d,-c,.004)};
  const sdf=(x,y,z)=>smin(torso(x,y,z),arm(x,y,z),.045);
  const col=(x,y,z,nx,ny,nz)=>{const ax=Math.abs(x),t=armT(ax,y);let s=1;const inArm=armD(ax,y,z)<AR(clamp(t,0,sl))+.012&&t>.06;
    if(T.rib&&((!inArm&&y<hem+.036)||(inArm&&sl>.4&&t>sl-.036)))s=.86;
    if(T.vest){if(inArm)return S.top2;const st=(Math.abs(y-.95)<.022)||(Math.abs(y-1.10)<.022)||(Math.abs(ax-.095)<.018&&y>1.1);return st?S.refl:S.top}
    if(o.stripe&&!inArm&&y<1.28&&Math.sin(y*150)>.1)return S.top2;if(o.stripe&&inArm&&Math.sin(t*150)>.1)return S.top2;
    if(T.waist&&Math.abs(y-.985)<.016)return S.top2;
    if(T.lapel===.7&&!inArm&&openW(y)+lapW(y)>ax&&lapW(y)>.004&&nz>.1)return[S.top,S.top,0,.7];
    return[S.top,S.top,0,s]};
  const kind=hem<.74||T.apron?'coat':'top';const X=.52;
  out.push(wp(paint(polygonize(sdf,[-X,hem-.03,-.27],[X,1.39,.30],h),col),kind));
  const outerS=(x,y,z)=>smin(loftD(x,z,prof(clamp(y,hem,1.35))),arm(x,y,z),.045);
  if(T.under){const u=(x,y,z)=>smax(smax(loftD(x,z,inner(clamp(y,.78,1.35))),.80-y,.01),y-1.34+(z>0?ss(0,.06,z)*(T.shirt?.012:.034):0),.01);out.push(wp(paint(polygonize(u,[-.27,.77,-.22],[.27,1.37,.28],h),S.top2),'top'));
    if(T.shirt){const c=(x,y,z)=>{const r=.057+(1.36-y)*.35,zz=z+.008,q=len2(x,zz);const d=Math.abs(q-r)-.0035;const gap=zz>0?Math.max(0,.028+(1.33-y)*.2):0;return smax(smax(d*.9,Math.abs(y-1.338+zz*.12)-.021,.004),gap?(gap*.55-Math.abs(x))*.8:-1,.004)};out.push(wp(paint(polygonize(c,[-.1,1.28,-.1],[.1,1.40,.11],Math.min(h,.006)),S.top2),'top'))}
    if(T.tie&&o.tie!==false){const c=[];for(let i=0;i<=14;i++){const y=lerp(1.318,1.0,i/14),yy=Math.min(y,1.30);c.push(V(0,y,front((x,y,z)=>loftD(x,z,inner(yy)),0,yy,.3)+.004+(i<2?.006:0)))}out.push(wp(ribbon(c,c.map(()=>V(0,.2,1)),u=>u<.09?.026:lerp(.018,.042,(u-.09)/.9),u=>u<.09?.016:.006,S.top3),'top'))}}
  if(T.neck){const c=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2,x=Math.sin(a)*.064,z=Math.cos(a)*.060-.006;c.push(snap(outerS,[x,1.335-Math.max(z,0)*.42,z],.000))}
     c.forEach(q=>{const l=len2(q.p.x,q.p.z+.01);q.n.set(q.p.x/l,.75,(q.p.z+.01)/l).normalize()});out.push(wp(ribbon(c.map(q=>q.p),c.map(q=>q.n),.020*T.neck,.010*T.neck,o.trim?S.top2:[S.top,S.top,0,.86],8,true),'top'))}
  if(T.collar){const H=T.collar,c=(x,y,z)=>{const zz=z+.012,q=len2(x,zz*1.05);const yt=(y-1.315)/H;const r=.066+.008*yt+Math.max(0,yt-.4)*.010;let d=Math.abs(q-r)-.0065;d=smax(d*.9,Math.abs(y-(1.312+H*.5)+Math.max(zz,0)*.35)-H*.62,.006);if(zz>0)d=smax(d,(.022+ss(1.30,1.36,y)*.012-Math.abs(x)),.006);return d};out.push(wp(paint(polygonize(c,[-.12,1.26,-.12],[.12,1.40,.12],Math.min(h,.007)),S.top),'top'))}
  if(T.hood){const c=(x,y,z)=>{const ax=Math.abs(x);const a=Math.atan2(x,-(z+.012)),q=len2(x,z+.012),back=ss(2.7,.6,Math.abs(a));const R=lerp(.072,.088,back),yc=lerp(1.292,1.325,back),rt=lerp(.017,.034,back);let d=len2(q-R,(y-yc)*.85)-rt;d=smin(d,ell(x,y,z,0,1.262,-.112,.088,.075,.042),.035);d=smax(d,-ell(x,y,z,0,1.352,-.055,.066,.045,.062),.014);if(z>.02)d=smax(d,(.010-ax),.006);return d+.002*wob(x*40,y*40,z*40)};out.push(wp(paint(polygonize(c,[-.16,1.15,-.20],[.16,1.40,.14],h),(x,y,z)=>[S.top,S.top,0,ell(x,y,z,0,1.352,-.055,.066,.045,.062)<.006?.72:1]),'top'));
     if(o.type==='hoodie')for(const k of[1,-1])out.push(wp(surfRibbon(outerS,[[k*.024,1.292,.09],[k*.026,1.25,.12],[k*.024,1.20,.13],[k*.027,1.165,.13]],10,.004,.006,.006,S.top2,6),'top'))}
  if(T.zip)for(const k of[1,-1]){const c=[];for(let i=0;i<=12;i++){const y=lerp(1.27,hem+.01,i/12),w=openW(y)+.004;c.push(V(k*w,y,front(outerS,k*w,y,.32)))}out.push(wp(ribbon(c,c.map(()=>V(0,0,1)),.008,.006,S.metal,6),'top'))}
  if(T.buttons){const nb=T.dbl?T.buttons/2:T.buttons,y0=o.type==='suit'||o.type==='blazer'?.99:o.type==='cardigan'?1.05:1.15,y1=T.dbl?.90:hem<.7?.72:hem+.05+(o.type==='suit'?.13:0);for(let i=0;i<nb;i++){const y=nb===1?.98:lerp(y0,y1,i/(nb-1));for(const k of T.dbl?[1,-1]:[1]){const x=T.dbl?k*.045:(T.open>0?openW(y)+.012:.012);const s=snap(outerS,[x,y,front(outerS,x,y,.32)],.0035);out.push(wp(ball(s.p,T.dbl?.0125:.0085,T.dbl?S.metal:[S.black,S.top,.35,1],[1,1,.45]),kind))}}}
  if(T.belt){const c=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,abc=prof(.985);c.push(snap((x,y,z)=>loftD(x,z,prof(y)),[Math.sin(a)*abc[0],.985,Math.cos(a)*abc[1]],.004))}out.push(wp(ribbon(c.map(q=>q.p),c.map(q=>q.n),.036,.010,[S.top,S.top,0,.7],8,true),'top'))}
  if(T.apron){for(const p of out){p.sa.fill(S.top2);p.sb.fill(S.top2)}
     const ap=table(torsoKeys(b,f,T.ease+.011,.5,.012));const c=(x,y,z)=>{const abc=ap(clamp(y,.5,1.33)),ax=Math.abs(x),zf=z-abc[2];let d=loftD(x,z,abc)+.003*wob(x*18,y*14,z*10)*ss(1.05,.9,y)+.004*Math.sin(x*42+1)*ss(.85,.55,y);d=Math.abs(d+(h>.008?h*.45:.003))-Math.max(.0065,h*.85);const w=y>1.03?lerp(.155,.075,ss(1.03,1.13,y)):abc[0]*1.02;d=smax(d,(ax-w),.006);d=smax(d,-zf-.01+(y>1.03?.03:0),.006);d=smax(d,Math.max(y-1.205,.555-y),.006);
       if(zf>0)d-=.004*ss(.085,.08,ax)*ss(.05,.045,Math.abs(y-.86));return d};out.push(wp(paint(polygonize(c,[-.30,.53,-.05],[.30,1.23,.32],h),(x,y,z)=>{if(o.floral){const u=x*26,v=y*26,cx=Math.floor(u),cy=Math.floor(v+(cx&1)*.5),dx=u-cx-.5,dy=v+(cx&1)*.5-cy-.5,q=len2(dx,dy);if(q<.13)return S.accent;if(q<.34+.05*Math.sin(Math.atan2(dy,dx)*5))return S.white}
         if(o.flour){const q=wob(x*40+3,y*34,0)+wob(x*90,y*80,1)*.5;const m=ss(.35,.8,q)*ss(1.14,.98,y);if(m>0)return[S.top,S.white,m*.85,1]}return S.top}),'coat'));
     for(const k of[1,-1])out.push(wp(surfRibbon(outerS,[[k*.068,1.198,.12],[k*.066,1.25,.10],[k*.062,1.31,.055],[k*.055,1.345,.0],[k*.035,1.348,-.045],[0,1.345,-.062]],16,.006,.018,.006,S.top,8),'top'));
     const c2=[];for(let i=0;i<32;i++){const a=lerp(.42,1.58,i/31)*Math.PI,abc=ap(1.0);c2.push(snap((x,y,z)=>loftD(x,z,ap(y)),[Math.sin(a)*abc[0],1.0,Math.cos(a)*abc[1]],-.002))}out.push(wp(ribbon(c2.map(q=>q.p),c2.map(q=>q.n),.018,.006,S.top,8),'top'))}
  out.surface=outerS;out.sl=sl;return out})}
function armSkin(b,from,h){return memo(`arm|${b}|${from}|${h}`,()=>{const R=armR(b,0);return wp(paint(polygonize((x,y,z)=>{const ax=Math.abs(x),t=armT(ax,y),tc=clamp(t,0,L1+L2+.012);const q=len3(ax-SH[0]-AD[0]*tc,y-SH[1]-AD[1]*tc,z-SH[2]);return smax(q-R(Math.min(tc,L1+L2))-.003*ss(.10,.0,Math.abs(t-L1-.05)),from-t,.004)},[-.52,.86,-.09],[.52,1.33,.08],h),(x,y,z)=>{const t=armT(Math.abs(x),y);return[S.skin,S.blush,.35*ss(.05,0,Math.abs(t-L1))*(z<0?1:.2),1]}),'arm')})}
function neckSkin(b,f,h){return memo(`neck|${b}|${f}|${h}`,()=>{const r=lerp(.044,.060,b)-f*.004;const inner=table(torsoKeys(b,f,-.004,.8,0));return wp(paint(polygonize((x,y,z)=>{const c=cone(x,y,z,[0,1.27,-.012],[0,1.47,.004],r*1.12,r*.96);const t=smax(smax(loftD(x,z,inner(clamp(y,1.1,1.35))),1.17-y,.01),y-1.345,.01);return smin(c,t,.05)},[-.22,1.15,-.16],[.22,1.53,.17],h),(x,y,z)=>[S.skin,S.skinD,ss(1.36,1.41,y)*.35*ss(-.02,.04,z),1]),'neck')})}
function bottomPieces(type,b,f,h){return memo(`bot|${type}|${b}|${f}|${h}`,()=>{const out=[];const P=table(torsoKeys(b,f,.008,.8,0));const w=lerp(.92,1.20,b);
  if(type==='skirt'){const S0=table(torsoKeys(b,f,.012,.52,.05));out.push(wp(paint(polygonize((x,y,z)=>{const abc=S0(clamp(y,.52,1.0));let d=loftD(x,z,abc)+.010*Math.sin(Math.atan2(x,z)*12)*ss(.9,.55,y);d=smax(d,Math.max(y-.975,.54-y),.008);return smax(d,-Math.max(loftD(x,z,abc)+.012,y-.6),.004)},[-.32,.5,-.28],[.32,1.0,.28],h),S.bottom),'coat'));return out}
  const sh=type==='shorts',end=sh?.50:.062,sk=sh?.018:.010;
  const leg=(x,y,z)=>{const ax=Math.abs(x),yc=clamp(y,end,.86),t=(.86-yc)/.78;const cz=.004*ss(.6,.46,y)-.008*ss(.4,.1,y);let r=(t<.51?lerp(.076+f*.004,.060,ss(-.05,.51,t)):lerp(.060,.053,ss(.51,1,t)))*w+sk*(sh?1+t*.5:1);const an=Math.atan2(z-cz,ax-HX);
     r+=.0035*Math.sin(y*90+Math.sin(an+.8)*2+(x>0?0:2))*ss(.10,0,Math.abs(y-KY-.01))+.0035*wob(ax*20,y*22,z*20+x*4);if(!sh)r+=.0045*Math.sin(y*150+Math.sin(an*2+1)*1.6)*ss(.22,.10,y);
     const rr=len2(ax-HX,z-cz),d=smax(rr-r,end-y,.006);return h>.008?d:smax(d,-Math.max(rr-(r-.0105),y-end-.03),.004)};
  const sdf=(x,y,z)=>{const p=smax(smax(loftD(x,z,P(clamp(y,.78,1.0))),y-.965,.008),.80-y,.03);const l=Math.max(leg(x,y,z),y-.90);return smin(p,l,.022)};
  out.push(wp(paint(polygonize(sdf,[-.29,end-.02,-.22],[.29,.98,.27],h),(x,y,z)=>[S.bottom,S.bottom,0,y>.94?.85:(!sh&&y<end+.022?.88:1)]),'leg'));return out})}
function legSkin(b,h){return memo(`legs|${b}|${h}`,()=>{const w=lerp(.92,1.18,b);return wp(paint(polygonize((x,y,z)=>{const ax=Math.abs(x),yc=clamp(y,.05,.80);const r=(yc>KY?lerp(.054,.076,(yc-KY)/.34):lerp(.036,.053,ss(.08,.32,yc))+.001)*w;const cz=.004-.012*ss(.44,.28,yc);return smax(len2(ax-HX,z-cz)-r,y-.80,.01)},[-.22,.04,-.13],[.22,.81,.13],h),(x,y,z)=>[S.skin,S.blush,.35*ss(.06,0,Math.abs(y-KY))*(z>0?1:0),1]),'leg')})}
function shoePieces(type,h){return memo(`shoe|${type}|${h}`,()=>{const boot=type==='boot',dress=type==='dress',topY=boot?.17:.094;const f=(x,y,z)=>{const u=(z+.055)/.235;x-=.006*Math.sin(clamp(u)*3.14);
    const fp=cone(x,0,z,[0,0,-.028],[0,0,.118],dress?.033:.038,dress?.040:.046);const sole=smax(fp-(dress?0:.004),Math.abs(y-.013)-.013,.010);
    let up=ell(x,y,z,0,.030,.098,dress?.040:.046,dress?.034:.042,.072);up=smin(up,ell(x,y,z,0,.046,-.012,.039,.050,.052),.030);up=smin(up,cone(x,y,z,[0,.055,.020],[0,topY,-.012],.038,boot?.046:.040),.030);up=smax(up,y-topY,.008);up=smax(up,.015-y,.004);
    if(!boot)up=smax(up,-cone(x,y,z,[0,.075,-.010],[0,.13,-.014],.030,.032),.004);return smin(sole,up,.004)};
  const m=paint(polygonize(f,[-.07,-.012,-.09],[.07,.20,.20],Math.min(h,.012)),(x,y,z)=>y<.026?S.sole:(!dress&&!boot&&y>.082)?[S.shoe,S.sole,.5,1]:S.shoe);const ps=[m];
  if(!dress&&h<.016)for(let i=0;i<4;i++){const z=.070-i*.021,y0=.076+i*.0105;const c=[];for(let k=-3;k<=3;k++)c.push(snap(f,[k*.0065,y0+.01,z+.004],.002));ps.push(ribbon(c.map(q=>q.p),c.map(q=>q.n),.0065,.005,S.sole,6))}
  const out=[];for(const p of ps){out.push(wp(xform(p,new THREE.Matrix4().makeTranslation(HX,0,-.004)),13));out.push(wp(xform(mirror(p),new THREE.Matrix4().makeTranslation(-HX,0,-.004)),16))}return out})}
// ---------- hands (wrist space: fingers -Y, thumb +Z, left palm faces -X)
const HANDS={relaxed:{c:[.35,.42,.5,.55],th:.35},open:{c:[.02,.0,.02,.05],th:-.2,sp:1},fist:{c:[1.45,1.5,1.5,1.5],th:1},point:{c:[.03,1.45,1.5,1.5],th:1},grip:{c:[.85,.9,.95,1.0],th:.6},flat:{c:[.12,.10,.12,.15],th:0},type:{c:[.55,.5,.5,.55],th:.2}};
function handGeo(name,side,h){return memo(`hand|${name}|${side}|${h}`,()=>{if(side==='R')return mirror(handGeo(name,'L',h));const H=HANDS[name]||HANDS.relaxed,F=[];const zs=[.0275,.0095,-.0085,-.0255],ln=[.038,.042,.039,.031],rr=[.0104,.0107,.0104,.0094];
  for(let i=0;i<4;i++){const a=H.c[i],sp=(H.sp||.25)*(1.5-i)*.09;let p=[0,-.088+(i===3?.006:i===0?.002:0),zs[i]],ang=a*.9;const segs=[];for(let s=0;s<3;s++){const L=ln[i]*(s===0?1:s===1?.72:.55);const q=[p[0]-Math.sin(ang)*L,p[1]-Math.cos(ang)*L,p[2]+sp*L*2.2];segs.push([p,q,rr[i]*(1-.06*s),rr[i]*(1-.06*(s+1))]);p=q;ang+=a*(s===0?1.05:.75)}F.push(segs)}
  const th=H.th,T=[[[-.002,-.022,.026],[-.012-.008*th,-.050,.050-.006*th],.0135,.0125],[[-.012-.008*th,-.050,.050-.006*th],[-.016-.022*th,-.084+.004*th,.058-.028*th],.0118,.0095]];
  const f=(x,y,z)=>{let d=rbox(x,y,z,0,-.056,.001,.0150,.040,.0375,.0145);d=smin(d,ell(x,y,z,-.006,-.045,.022,.016,.026,.018),.012);d=smin(d,cone(x,y,z,[0,.012,0],[0,-.03,0],.0285,.022),.022);let g=1;for(const s of F){let e=1;for(const [a,b,r1,r2] of s)e=smin(e,cone(x,y,z,a,b,r1,r2),.003);g=smin(g,e,.0028)}d=smin(d,g,.009);let t=1;for(const [a,b,r1,r2] of T)t=smin(t,cone(x,y,z,a,b,r1,r2),.006);return smin(d,t,.009)};
  return paint(polygonize(f,[-.085,-.225,-.055],[.035,.045,.085],h),(x,y,z,nx)=>[S.skin,S.blush,.3*ss(-.10,-.17,y)+.15*ss(.0,-1,nx),1])})}
// ---------- heads (centimetres, origin at head joint)
const EY=10.6,EX=4.25,EZ=6.0,ER=2.95,MY=3.55;
const FACE0={w:1,jaw:1,chin:1,cheek:1,nose:1,noseW:1,noseL:1,eye:1,ear:1,age:0,fem:0,tilt:0};
function skullF(F){return(x,y,z)=>smin(ell(x,y,z,0,14.6,-1.2,10.6*F.w,11,11.4),ell(x,y,z,0,7.6,1.4,8.2*F.w*lerp(1,F.jaw,.7),8.4,8.6),5)}
function lidShape(F){const o={open:[1.85,1.35],wide:[2.35,1.75],side:[1.75,1.3],tired:[1.05,1.2],happy:[0,0]}[F.eyes||'open']||[1.85,1.35];return{hu:o[0]*F.eye*(1-F.age*.12),hl:o[1]*F.eye,w:2.75*F.eye,tilt:F.tilt||0}}
function mouthShape(F){return{smile:{w:3.5,c:1.15},smirk:{w:3.2,c:.55,sk:.75},flat:{w:2.7,c:.05},frown:{w:2.6,c:-.75},grin:{w:3.9,c:1.35,up:.10,lo:2.25,open:1},open:{w:2.0,c:0,up:1.0,lo:1.7,open:1,o:1}}[F.mouth||'smile']||{w:3.5,c:1.15}}
function faceF(F){const sk=skullF(F),L=lidShape(F),M=mouthShape(F),er=ER*F.eye;
  const mcy=x=>{const u=clamp(x/M.w,-1.25,1.25);return MY+M.c*(u*u)-(M.open?0:M.c*.3)+(M.sk||0)*u};
  const base=(x,y,z)=>{const ax=Math.abs(x);let d=sk(x,y,z);
    d=smin(d,ell(x,y,z,0,.9,6.2,2.9*F.jaw,2.5*F.chin,2.8),4.2);
    d=smin(d,sph(ax,y,z,5.0,6.1+(M.c>0?M.c*.35:0),5.6,3.5*F.cheek),3.2);
    d=smax(d,-ell(ax,y,z,EX,EY+.3,10.9,3.4,2.9,2.5),2.2);
    d=smin(d,cone(ax,y,z,[1.6,14.0,8.6],[6.2,14.1,6.4],1.0,.8),2.4);
    const n=F.nose,ny=8.9-F.noseL*1.7;let ns=cone(x,y,z,[0,11.6,8.7],[0,ny+.25,10.6+n*.85],.72*n,1.32*n*lerp(1,F.noseW,.5));ns=smin(ns,ell(ax,y,z,1.35*F.noseW*n,ny-.15,10.0,.95*n,.85*n,1.15*n),.9);d=smin(d,ns,1.25);
    d=smax(d,-ell(ax,y,z,.72*F.noseW*n,ny-.95,10.6,.42,.5,.6),.35);
    const ex=ax-(10.35*F.w),ec=Math.cos(.42),es=Math.sin(.42),e1=ex*ec+(z+.6)*es,e3=-ex*es+(z+.6)*ec;let ear=ell(e1,y,e3,0,9.7,0,.85,3.0*F.ear,2.05*F.ear);ear=smax(ear,-ell(e1,y,e3,.95,9.95,.25,.75,1.95*F.ear,1.15*F.ear),.5);d=smin(d,ear,.8);
    if(F.age>.3&&z>5){const q=Math.abs(len2(ax-1.2,y-3.2)-4.4);d+=.12*F.age*ss(.5,0,q)*ss(3.2,5.4,y)*ss(8.6,7.6,y)}
    return d};
  const f=(x,y,z)=>{const ax=Math.abs(x);let d=base(x,y,z);
    const ex=ax-EX,ey=y-EY,ez=z-EZ;d=smin(d,len3(ex,ey,ez)-er*1.075,.55);
    if(L.hu>0){const u=ex/L.w,q=clamp(1-u*u,-1,1),yy=ey-ex*L.tilt*.12;const up=L.hu*(q>0?Math.pow(q,.62):q*2),lo=-L.hl*(q>0?Math.pow(q,.8):q*2);d=smax(d,-Math.max(Math.max(yy-up,lo-yy)*.75,-ez+.4),.22)}
    if(z>4&&y<8.2&&ax<6){const m=mcy(x),u=clamp(ax/M.w),fl=Math.sqrt(Math.max(0,1-u*u));
      if(M.open){const up=m+M.up*fl,lo=m-M.lo*fl;d-=.22*ss(.9,.1,Math.max(y-up,lo-y))*fl;d=smax(d,-Math.max(Math.max(y-up,lo-y,ax-M.w)*.8,6.0-z),.25)}
      else{d-=(.30*Math.exp(-(((y-m-.42)/.42)**2))+.42*Math.exp(-(((y-m+.62)/.55)**2)))*Math.max(0,1-u*u*1.35)*(1+F.fem*.25);const dl=len2(Math.max(ax-M.w,0),y-m);d+=.30*Math.exp(-((dl/.24)**2))*(1-.3*u);d+=.35*Math.exp(-(((ax-M.w-.35)**2+(y-m-.05)**2)/.35))*(M.c>.3?1:.3)}}
    return d};
  return{f,base,mcy,M,L,er}}
export const FACE_KEYS=['w','jaw','chin','cheek','nose','noseW','noseL','eye','ear','age','fem','tilt','eyes','mouth'];
function headPieces(F,h){return memo('head|'+h+FACE_KEYS.map(k=>F[k]).join(','),()=>{const Q=faceF(F),{f,M,L,mcy,er}=Q,out=[];
  out.push(paint(polygonize(f,[-13.5,-3.5,-14],[13.5,27,14.5],h),(x,y,z)=>{const ax=Math.abs(x);
    if(M.open&&z>5&&ax<M.w+.3&&y<8){const u=clamp(ax/M.w),fl=Math.sqrt(Math.max(0,1-u*u)),c=mcy(x),up=c+M.up*fl,lo=c-M.lo*fl;const q=Math.max(y-up,lo-y);if(q<.05&&Q.base(x,y,z)<-.38)return S.mouth;const t=ss(.75,.15,q)*fl;if(t>.02)return[S.skin,S.lip,t*(.45+F.fem*.5),1]}
    if(!M.open&&z>5&&y<7.5){const u=ax/M.w,c=mcy(x);if(u<1.1){const t=Math.exp(-(((y-c+.1)/.85)**2))*Math.max(0,1-u*u*.85);const ln=Math.exp(-(((y-c)/.17)**2))*ss(1.08,.95,u);if(t>.03||ln>.03)return[S.skin,S.lip,clamp(t*(.45+F.fem*.5)+ln*.4),1-ln*.45]}}
    const ex=ax-EX,ey=y-EY;const b=.62*Math.exp(-(((ax-5.9)/2.5)**2+((y-6.6)/1.9)**2))*(z>2?1:0)+.5*Math.exp(-(x*x+(y-7.2)**2)/2.4)*(z>9?1:0)+.55*ss(9.9,11,ax)*(y>6&&y<14?1:0);
    const lid=z>5?Math.exp(-((ex/3.1)**2+((ey-2.0)/1.0)**2)):0;return[S.skin,S.blush,clamp(b),1-.10*lid]}));
  const lash=(sg,cy,x0,x1,w,t,slot,off)=>{const p=[],n=[];for(let i=0;i<=20;i++){const u=lerp(x0,x1,i/20),ex=u*L.w,ey=cy(u)+ex*L.tilt*.12;const r=er*1.075+off;const z=Math.sqrt(Math.max(r*r-ex*ex-ey*ey,.2));p.push(V(sg*(EX+ex),EY+ey,EZ+z));n.push(V(sg*ex,ey,z).normalize())}return ribbon(p,n,w,t,slot,6)};
  for(const sg of[1,-1]){if(L.hu>0){const q=u=>Math.max(0,1-u*u);out.push(lash(sg,u=>L.hu*Math.pow(q(u),.62)-.02,-.985,.985,u=>lerp(.16,.42+F.fem*.16,u)*(u>.97?.4:1),.26,S.black,0));
      out.push(lash(sg,u=>L.hu*Math.pow(q(u),.62)+.62,-.86,.92,u=>.16*Math.sin(u*3.14),.10,[S.skinD,S.skinD,0,.8],-.10));
      if(F.fem>.4)for(const [u,l] of[[.72,.9],[.90,1.05]]){const ex=u*L.w,ey=L.hu*Math.pow(1-u*u,.62)+ex*L.tilt*.12,r=er*1.09,z=Math.sqrt(Math.max(r*r-ex*ex-ey*ey,.2));const a=V(sg*(EX+ex),EY+ey,EZ+z),d=V(sg*.75,.62,.12).multiplyScalar(l*.8);const pts=[a,a.clone().addScaledVector(d,.5),a.clone().add(d).add(V(0,.12,0))];out.push(ribbon(pts,pts.map(()=>V(0,0,1)),u=>.26*(1-u*.85),.16,S.black,6))}}
    else out.push(lash(sg,u=>.95*(1-u*u)-.35,-.95,.95,u=>.18+.26*Math.sin(u*3.14),.26,S.black,.03));}
  if(M.open){const zf=x=>front(Q.base,x,MY-.3,16);if(!M.o){const p=[],n=[];for(let i=0;i<=16;i++){const x=lerp(-M.w*.86,M.w*.86,i/16),u=x/M.w;p.push(V(x,mcy(x)+M.up*Math.sqrt(1-u*u)-.42,zf(x)-1.05));n.push(V(x*.12,0,1).normalize())}out.push(ribbon(p,n,u=>1.05*Math.pow(Math.sin(clamp(u,.04,.96)*3.14),.35),.5,S.white,8))}
    out.push(ball(V(0,MY-M.lo+.15,zf(0)-2.1),1.0,[S.lip,S.blush,.3,1],[M.w*.52,.62,1.2]))}
  out.Q=Q;return out})}
function browPieces(F,brow,h,thick=1){const Q=headPieces(F,h).Q;const B={neutral:[0,.55,0],up:[.75,.75,0],worried:[.35,.1,-.75],angry:[-.35,.25,.75],raised1:[.15,.55,0],soft:[.25,.7,-.2],flat:[-.1,.05,.1]}[brow||'neutral']||[0,.55,0];const out=[];
  for(const sg of[1,-1]){const up=brow==='raised1'&&sg>0?1.0:0;const p=[],n=[];for(let i=0;i<=14;i++){const u=i/14,x=lerp(1.75,7.0,u),y=14.0+B[0]+up+B[1]*Math.sin(u*2.5)+B[2]*(u-.4)*1.3-(u>.75?(u-.75)*2.0:0)+(F.eyes==='wide'?.6:0);const s=snap(Q.base,[sg*x,y,front(Q.base,sg*x,y,16)],.16);p.push(s.p);n.push(s.n)}out.push(ribbon(p,n,u=>thick*(.42+.80*Math.pow(1-u,.6))*ss(-.05,.12,u)*ss(1.06,.7,u)+.08,.62,S.hair2,8))}return out}
// eyes: ring sphere with painted iris; faces +Z
function eyeGeo(hex,scale){return memo(`eye|${hex}|${scale}`,()=>{const r=ER*scale,ir=.585,pu=.275;const rings=[[0,'p'],[pu,'p'],[pu+.015,'i1'],[ir*.72,'i2'],[ir*.90,'i2'],[ir*.97,'l'],[ir,'l'],[ir+.02,'w'],[.75,'w'],[.95,'w'],[1.2,'w'],[1.6,'w'],[2.2,'w']];const C=new THREE.Color(hex),seg=36,pos=[],nor=[],col=[],mat=[],idx=[];
  for(const [t,k] of rings)for(let s=0;s<seg;s++){const a=s/seg*6.28318,x=Math.sin(t)*Math.cos(a),y=Math.sin(t)*Math.sin(a),z=Math.cos(t);pos.push(x*r,y*r,z*r);nor.push(x,y,z);let c;const v=-y/Math.sin(ir)*.5+.5,m=k==='i1'?lerp(.45,1,v):lerp(.55,1.9,v);if(k==='p')c=[.006,.005,.006];else if(k==='i1'||k==='i2')c=[C.r*m,C.g*m,C.b*m];else if(k==='l')c=[C.r*.22,C.g*.22,C.b*.22];else{const e=ss(.75,1.3,t);c=[lerp(.86,.72,e),lerp(.83,.60,e),lerp(.80,.56,e)]}col.push(...c);mat.push(k==='w'?.32:.10,0,0)}
  for(let i=0;i<rings.length-1;i++)for(let s=0;s<seg;s++){const a=i*seg+s,b=i*seg+(s+1)%seg,c=a+seg,d=b+seg;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('aMat',new THREE.Float32BufferAttribute(mat,3));g.setIndex(idx);return g})}
const glintGeo=(()=>{const a=new THREE.CircleGeometry(.40,16);a.translate(-.62,.78,0);const b=new THREE.CircleGeometry(.17,12);b.translate(.62,-.62,0);const pos=[],nor=[],idx=[];for(const g of[a,b]){const o=pos.length/3,p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),r=ER*1.022,z=Math.sqrt(r*r-x*x-y*y);pos.push(x,y,z);nor.push(x/r,y/r,z/r)}for(const k of g.index.array)idx.push(k+o)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g})();
const glintMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.75,roughness:.2});
// ---------- hair
function clumpF(list,k){const B=list.map(c=>{let x=0,y=0,z=0;for(const p of c.pts){x+=p[0];y+=p[1];z+=p[2]}const n=c.pts.length;x/=n;y/=n;z/=n;let R=0;c.pts.forEach((p,i)=>R=Math.max(R,len3(p[0]-x,p[1]-y,p[2]-z)+c.r[i]));return[x,y,z,R]});
  return(x,y,z,d)=>{for(let i=0;i<list.length;i++){const b=B[i],q=len3(x-b[0],y-b[1],z-b[2])-b[3];if(q>d+k)continue;const c=list[i];let e=1e9;for(let j=0;j<c.pts.length-1;j++)e=Math.min(e,cone(x,y,z,c.pts[j],c.pts[j+1],c.r[j],c.r[j+1]));d=smin(d,e,k)}return d}}
const bez=(a,b,c,n=5)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;o.push([0,1,2].map(k=>u*u*a[k]+2*u*t*b[k]+t*t*c[k]))}return o};
const taper=(n,r0,r1,pk=.35)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return t<pk?lerp(r0*.75,r0,t/pk):lerp(r0,r1,(t-pk)/(1-pk))});
function hairPieces(style,F,h,seed,hat){if(style==='bald')return[];return memo(`hair|${style}|${h}|${seed}|${hat}|${F.w}|${F.jaw}`,()=>{const sk=skullF(F),R=rng(seed+7),r=(a,b)=>a+R()*(b-a);
  const line=(ax,z,fr=18.6,sb=8.8,np=2.6)=>z>7.4?fr:z>2.0?lerp(sb,fr,ss(2.0,7.4,z)):z>-1.2?lerp(12.8,sb,ss(-1.2,2.0,z)):lerp(np,12.8,ss(-5.0,-1.2,z));
  const cap=(x,y,z,t,fr,sb,np)=>smax(sk(x,y,z)-t,(line(Math.abs(x),z,fr,sb,np)-y)*.75,1.1);
  const C=[];let f,lo=[-16,-2,-17],hi=[16,33,16];
  const onSk=(az,el,t)=>{const d=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));let s=8;for(let i=0;i<30;i++)s-=(sk(d.x*s,14+d.y*s,-1+d.z*s)-t)*.8;return[d.x*s,14+d.y*s,-1+d.z*s]};
  const sweep=(az,el,az2,el2,t0,t1,lift,r0,r1)=>{const a=onSk(az,el,t0),c=onSk(az2,el2,t1),m=onSk((az+az2)/2,(el+el2)/2,Math.max(t0,t1)+lift);C.push({pts:bez(a,m,c,5),r:taper(5,r0,r1)})};
  if(style==='tousled'){for(let i=0;i<54;i++){const a=i*2.39996,e=lerp(1.45,.42,(i/54)**.8),az=a%(6.2832),fw=Math.cos(az)>.55;if(fw&&e<.62)continue;const tw=.55+r(-.15,.3);sweep(az,e,az+tw,e-r(.42,.62),.3,r(1.4,2.9),r(1.2,2.2),r(1.7,2.3),r(.25,.45))}
     for(const [x0,x1,yT] of[[-2,-7.6,15.8],[-.5,-5.0,15.1],[1.2,-2.3,15.0],[2.6,.7,15.7],[3.8,3.6,16.0],[5.2,7.0,15.6],[6.2,8.9,14.4],[-4,-9.2,14.2]]){const zT=front(sk,x1,yT,16)+.9;C.push({pts:bez([x0,24.0,3.5],[(x0+x1)/2+r(-.5,.5),23.4,11.6],[x1,yT,zT],6),r:taper(6,2.0,.28)})}
     for(let i=0;i<7;i++){const az=Math.PI+lerp(-1.0,1.0,i/6);sweep(az,-.1,az+.12,-.72,.3,.9,.6,1.7,.3)}
     const cl=clumpF(C,.55);f=(x,y,z)=>cl(x,y,z,cap(x,y,z,1.05,19.2,8.4,2.4))+.07*Math.sin(Math.atan2(x,z)*38+y*.8)}
  else if(style==='short'){for(let i=0;i<9;i++){const u=i/8,x0=lerp(-5.5,6.5,u),x1=x0+2.4;C.push({pts:bez([x0-1.5,21.5,5.5],[x0,25.2,9.2],[x1,lerp(20.3,19.0,Math.abs(u-.5)*2),front(sk,clamp(x1,-8.4,8.4),19.6,16)+.8],5),r:taper(5,1.9,.5)})}for(let i=0;i<16;i++)sweep(i*2.4,1.3-i*.03,i*2.4+.4,.85-i*.02,.6,1.7,1.0,2.0,.5);const cl=clumpF(C,1.1);f=(x,y,z)=>cl(x,y,z,cap(x,y,z,1.05+.7*ss(12,20,y),18.8,8.6,3))+.06*Math.sin(Math.atan2(x,z+3)*34+y*.5)}
  else if(style==='fade'){f=(x,y,z)=>cap(x,y,z,lerp(.18,1.9,ss(13,21,y)),18.9,9.2,3.5)+.14*wob(x*2.2,y*2.2,z*2.2)*ss(15,19,y)}
  else if(style==='bun'||style==='ponytail'){const g=(x,y,z)=>cap(x,y,z,1.0,18.4,10.4,4.0)+.11*Math.sin(len2(x,(y-19)*.8)*4.2+z*.25)*ss(-10,2,z);
     for(const s of[1,-1]){C.push({pts:bez([s*3.5,19.6,8.4],[s*9.4,18.2,5.2],[s*10.6,14.0,-3],6),r:taper(6,1.7,1.0)});C.push({pts:bez([s*1.0,20.6,7.9],[s*7.0,22.4,4.5],[s*8.4,19.0,-5],6),r:taper(6,1.9,1.1)});if(style==='bun')C.push({pts:bez([s*8.9,15.2,4.6],[s*10.4,12.5,4.8],[s*9.9,9.2,3.6],5),r:taper(5,.42,.10)})}
     if(style==='bun'){const by=22.6,bz=-9.5;for(let i=0;i<9;i++){const a=i/9*6.283;C.push({pts:bez([Math.cos(a)*1.2,by+Math.sin(a)*1.2+1.6,bz-3.6],[Math.cos(a+.7)*5.4,by+1.2+Math.sin(a+.7)*4.6,bz-1.8],[Math.cos(a+1.6)*3.6,by+Math.sin(a+1.6)*3.2,bz+1.2],5),r:taper(5,1.55,1.3)})}}
     else{for(let i=0;i<7;i++){const a=i/7*6.283,x=Math.cos(a)*1.1,z=Math.sin(a)*1.0;C.push({pts:[[x*.8,20.6,-11.2+z],[x*1.7,20.8,-14.6+z*1.4],[x*2.2,16,-17.4+z*1.8],[x*2.3+r(-.4,.4),9.5,-17.2+z*1.9],[x*1.8+r(-.6,.6),4,-15.6+z*1.2],[x*.7+r(-.6,.6),.2+r(-1,1.4),-14.6+z*.5]],r:[1.3,1.6,1.75,1.6,1.1,.25]})}lo=[-16,-3,-23]}
     const cl=clumpF(C,.8);f=(x,y,z)=>cl(x,y,z,g(x,y,z))}
  else if(style==='bob'||style==='long'){const bob=style==='bob',bot=bob?2.0:-15;lo=[-17,bot-3,-18];
     const n=bob?26:30;for(let i=0;i<n;i++){const u=i/(n-1),az=lerp(.82,2*Math.PI-.82,u),e0=.95+.2*Math.sin(i*2.2);const a=onSk(az,e0,.4),m=onSk(az,.05,2.3),end=[m[0]*(bob?.92:.86)+r(-.4,.4),bot+r(-.6,.6)+Math.cos(az)*(bob?1.2:3),m[2]*(bob?.86:.72)-(bob?0:2.4)];const p=bez(a,[m[0]*1.10,m[1]+4,m[2]*1.08],m,4);const q=bez(m,[m[0]*1.06,(m[1]+end[1])/2,m[2]*1.03-(bob?0:1.2)],end,5);C.push({pts:[...p,...q.slice(1)],r:[1.3,1.9,2.2,2.3,2.3,2.2,2.2,2.0,bob?1.7:1.3,bob?.9:.35]})}
     const pt=2.4;for(const [x0,x1,yT] of seed%2?[[-5,-6.8,14.4],[-3,-4.4,15.0],[-1,-1.8,15.3],[1,.8,15.3],[3,3.4,15.1],[5,5.9,14.6],[6.3,8.0,13.8]]:[[pt,-5.6,15.6],[pt+.4,-8.0,13.2],[pt+1,-9.0,10.8],[pt+1.6,7.6,14.8],[pt+2,9.0,12.2]]){const zT=front(sk,clamp(x1,-9,9),yT,16)+.8;C.push({pts:bez([x0,24.6,2.5],[(x0*.6+x1*.4),24.0,11.4],[x1,yT,zT],6),r:taper(6,2.1,.5)})}
     const cl=clumpF(C,.7);f=(x,y,z)=>cl(x,y,z,cap(x,y,z,1.3,19.0,10,3))+.06*Math.sin(Math.atan2(x,z)*40)}
  else if(style==='curly'){lo=[-19,-2,-19];hi=[19,34,17];const L=[];for(let i=0;i<235;i++){const e=Math.asin(lerp(1,-.62,(i+.5)/235)),az=i*2.39996,ff=Math.cos(az);if(ff>.42&&e<.50)continue;if(ff>.05&&e<-.05)continue;const p=onSk(az,Math.max(e,-.5),0),ex=e<-.35?1.06:1;const t=r(1.6,3.9)+ss(.3,-.4,e)*1.6;const d=V(p[0],p[1]-14,p[2]+1).normalize();L.push({pts:[[p[0]*ex+d.x*t+r(-.3,.3),p[1]+d.y*t+(e<-.3?-1.5:0),p[2]*ex+d.z*t],[p[0]*ex+d.x*t+r(-.9,.9),p[1]+d.y*t+r(-.9,.9),p[2]*ex+d.z*t+r(-.9,.9)]],r:[r(1.35,2.05),r(1.2,1.8)]})}
     for(const [x,y,q] of[[-6.6,17.2,1.5],[-4.4,18.0,1.6],[-1.9,18.6,1.7],[.8,18.5,1.55],[3.3,18.4,1.7],[5.8,17.6,1.5],[7.7,16.2,1.35],[-8.3,15.6,1.4],[-5.4,16.2,1.0],[2.1,17.2,1.05]]){const z=front(sk,x,y,16);L.push({pts:[[x,y+.6,z+.5],[x+r(-.6,.6),y-.4,z+.9]],r:[q,q*.85]})}
     const cl=clumpF(L,.42);f=(x,y,z)=>cl(x,y,z,cap(x,y,z,1.6,18.6,8.5,2.0))+.13*Math.sin(x*3.1+Math.sin(y*2.7)*1.4)*Math.sin(y*3.0+z*1.3)*Math.sin(z*2.9+1)}
  else if(style==='afro'){lo=[-21,-1,-21];hi=[21,38,18];const L=[];for(let i=0;i<210;i++){const e=Math.asin(lerp(1,-.55,(i+.5)/210)),az=i*2.39996,ff=Math.cos(az);if(ff>.35&&e<.52)continue;if(ff>0&&e<-.15)continue;const d=V(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e));L.push({pts:[[d.x*14.2,16.2+d.y*14,-2.2+d.z*13.2],[d.x*14.4,16.3+d.y*14.2,-2.2+d.z*13.4]],r:[r(2.0,2.8),2]})}const cl=clumpF(L,1.3);f=(x,y,z)=>{let d=ell(x,y,z,0,16.2,-2.4,14.6,14.6,13.6);d=smax(d,(line(Math.abs(x),z,18.6,9,3)-y)*.8,1.2);return cl(x,y,z,d)+.16*Math.sin(x*2.6)*Math.sin(y*2.6)*Math.sin(z*2.6)}}
  else if(style==='hijab'){lo=[-18,-14,-18];f=(x,y,z)=>{const ax=Math.abs(x);let d=smin(sk(x,y,z),ell(x,y,z,0,2,-2,9.2,9,10),5)-1.25;d=smin(d,ell(x,y,z,0,-5.5,-.6,12.8,5.6,11.6),4);d-=.28*Math.sin((y*.8+x*.35+Math.abs(z)*.2)*1.5)*ss(6,-2,y)+.14*Math.sin(y*.9+ax*.7)*ss(10,14,ax+4);d=smax(d,-ell(x,y,z,0,9.6,11,8.05,9.6,9),.7);return smax(d,-10-y,1)}}
  else f=(x,y,z)=>cap(x,y,z,1.2);
  let g=f;if(hat){const g1=g;g=(x,y,z)=>y>hat-1.5?smax(g1(x,y,z),lerp(-5,0,ss(hat-1.5,hat+.5,y))+sk(x,y,z)-.55,.5):g1(x,y,z)}
  if(style!=='hijab'){const g0=g;g=(x,y,z)=>smax(g0(x,y,z),-ell(Math.abs(x),y,z,EX,EY,EZ+4,3.4,2.8,5),.4)}
  return[paint(polygonize(g,lo,hi,h),(x,y,z)=>{if(style==='fade')return[S.skin,S.hair,ss(10,17,y)*.75+.25,1];if(style==='hijab')return S.hair;return[S.hair,S.hair,0,lerp(.62,1.18,ss(.6,4,sk(x,y,z)))]})]})}
// ---------- head-worn accessories (cm, head space)
const lathe=(pts,seg=40)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
function hatPieces(kind,F,h){return memo(`hat|${kind}|${F.w}|${F.jaw}|${h}`,()=>{const sk=skullF(F),out=[];
  if(kind==='cap'){const d=(x,y,z)=>smax(sk(x,y,z)-1.5,17-y-(z>0?z*.06:0),.5)+.10*ss(.25,0,Math.abs(x));
    const brim=(x,y,z)=>{const yb=17.4-.028*x*x-(z-9)*.10;const q=len2(x/9.4,(z-6.5)/12.6)-1;return smax(smax(q*8,Math.abs(y-yb)-.28,.2),7.4-z,.6)};out.push(paint(polygonize((x,y,z)=>Math.min(d(x,y,z),brim(x,y,z)),[-14,12,-15],[14,28.5,21],h),(x,y,z)=>[S.accent,S.accent,0,brim(x,y,z)<.1?.8:1]),ball(V(0,27.2,-1.2),.7,S.accent))}
  if(kind==='hardhat'){const d=(x,y,z)=>smax(ell(x,y,z,0,15.6,-1.0,12.6*F.w,12.9,13.6),16.4-y,.6)-.5*ss(1.3,.8,Math.abs(x))*ss(17,20,y);const br=(x,y,z)=>{const q=len2(x/(13.7*F.w),(z-.2)/(z>0?17.2:14.8))-1;return smax(q*11,Math.abs(y-16.9+.06*Math.max(z,0))-.38,.3)};out.push(paint(polygonize((x,y,z)=>smin(d(x,y,z),br(x,y,z),.9),[-17,14,-18],[17,31,19],h),S.accent))}
  if(kind==='peaked'){const d=(x,y,z)=>smin(smax(sk(x,y,z)-1.5,Math.max(17.2-y-z*.03,y-21.4),.3),ell(x,y,z,0,22.6+z*.10,-.8,14.0*F.w,2.6,14.4),.8);const br=(x,y,z)=>{const yb=17.3-.045*x*x-(z-9)*.34;const q=len2(x/8.8,(z-6)/9.6)-1;return smax(smax(q*7,Math.abs(y-yb)-.24,.2),7.6-z,.5)};out.push(paint(polygonize(d,[-16,15,-17],[16,28,16],h),(x,y)=>y<20.6?[S.accent,S.black,.55,1]:S.accent),paint(polygonize(br,[-10,10,6],[10,19,17],h),S.black));const c=[],n=[];for(let i=0;i<=20;i++){const a=lerp(-1.0,1.0,i/20),s=snap((x,y,z)=>sk(x,y,z)-1.5,[Math.sin(a)*9.6,18.3,Math.cos(a)*11],.25);c.push(s.p);n.push(s.n)}out.push(ribbon(c,n,.7,.4,S.metal,8));const s=snap((x,y,z)=>sk(x,y,z)-1.5,[0,20.2,12],.35);out.push(ball(s.p,1.25,S.metal,[1,1.15,.4]))}
  return out})}
function facePieces(acc,F,h,hair){const out=[],Q=headPieces(F,h).Q;
  if(acc.includes('glasses')){const zf=EZ+ER*F.eye+1.15;for(const s of[1,-1]){const p=[],n=[];for(let i=0;i<32;i++){const a=i/32*6.283,c=Math.cos(a),sn=Math.sin(a);p.push(V(s*(EX+.1)+Math.sign(c)*Math.abs(c)**.8*3.35,EY+.1+Math.sign(sn)*Math.abs(sn)**.8*2.95,zf-Math.abs(s*(EX+.1)+c*3.3)**2*.022));n.push(V(0,0,1))}out.push(ribbon(p,n,.46,.42,S.accent,8,true));
      const c=curve([[s*7.7,EY+.7,zf-1.3],[s*10.6*F.w,EY+.9,3.5],[s*10.9*F.w,EY+.6,-.6],[s*10.4*F.w,EY-1.2,-2.6]],14);out.push(ribbon(c,c.map(()=>V(s,0,0)),.45,.35,S.accent,6))}
    const c=curve([[-1.1,EY+.9,zf],[0,EY+1.25,zf+.25],[1.1,EY+.9,zf]],8);out.push(ribbon(c,c.map(()=>V(0,0,1)),.4,.4,S.accent,6))}
  if(acc.includes('mustache')){const m=(x,y,z)=>{const ax=Math.abs(x);let d=cone(ax,y,z,[.3,5.75,10.0],[2.2,5.35,9.4],1.0,1.15);d=smin(d,cone(ax,y,z,[2.2,5.35,9.4],[4.7,4.35,7.7],1.1,.22),.6);return d+.07*Math.sin(ax*5+y*3)};out.push(paint(polygonize(m,[-6,2.5,5],[6,8,12.5],Math.min(h,.4)),S.hair2))}
  if(acc.includes('beard')){const m=(x,y,z)=>{const ax=Math.abs(x);let d=Q.base(x,y,z)-.75-.15*wob(x*2,y*2,z*2);d=smax(d,y-lerp(4.2,9.4,ss(4.5,9.5,ax))+(ax<4.2?ss(4.2,2.5,ax)*2.4:0),.6);return smax(d,1.5-z,.8)};out.push(paint(polygonize(m,[-12,-4.5,0],[12,11,14],h),S.hair2))}
  if(acc.includes('headphones')){const big=hair==='curly'?1:0,c=[];for(let i=0;i<=30;i++){const a=lerp(-1.62,1.62,i/30);c.push(V(Math.sin(a)*(12.6*F.w+big*2),13.2+Math.cos(a)*(14.4+big*1.8),-1.0))}out.push(ribbon(c,c.map(p=>p.clone().sub(V(0,13,-1)).normalize()),2.4,.9,S.accent,8));const X=11.7*F.w+big*1.6;for(const s of[1,-1]){const g=lathe([[0,1.5],[2.6,1.45],[3.3,1.0],[3.5,.2],[3.5,-.4],[3.0,-1.2],[2.0,-1.3]].reverse(),32);g.rotateZ(-Math.PI/2);if(s<0)g.rotateY(Math.PI);g.scale(1,1.15,1);g.translate(s*X,10.4,-.8);out.push(geoPiece(g,(x)=>Math.abs(x)>X+.95?S.top2:S.accent));const g2=new THREE.TorusGeometry(2.5,1.0,10,28);g2.rotateY(Math.PI/2);g2.scale(1,1.15,1);g2.translate(s*(X-1.3),10.4,-.8);out.push(geoPiece(g2,S.black))}}
  if(acc.includes('earbud'))out.push(ball(V(-10.4*F.w,9.2,.9),.85,S.white,[.9,1,1]));
  if(acc.includes('sideFringe')){const sk=skullF(F),f=(x,y,z)=>{let d=sk(x,y,z)-1.0+.12*Math.sin(y*2.2+z);d=smax(d,Math.max(y-16.5+(z>0?z*.5:0),5-y),1);return smax(d,z-3.5,.8)};out.push(paint(polygonize(f,[-13,3,-14.5],[13,18,5],h),S.hair))}
  return out}
// ---------- body accessories (metres, bind space)
function bodyAcc(a,F,h){const out=[];
  if(a==='backpack'){const f=(x,y,z)=>{let d=rbox(x,y,z,0,1.10,-.205,.135,.185,.075,.055);d=smin(d,rbox(x,y,z,0,1.03,-.285,.098,.095,.030,.028),.012);d-=.003*wob(x*18,y*18,z*18);return d+.004*ss(.004,0,Math.abs(y-1.215+Math.abs(x)*.05))*(z<-.16?1:0)};out.push(wp(paint(polygonize(f,[-.16,.89,-.34],[.16,1.31,-.10],h),(x,y,z)=>y<.955?[S.accent,S.black,.4,1]:(Math.abs(y-1.115)<.006&&z<-.29?S.metal:S.accent)),2));
     const lp=curve([[-.03,1.275,-.20],[-.022,1.325,-.205],[.022,1.325,-.205],[.03,1.275,-.20]],14);out.push(wp(ribbon(lp,lp.map(()=>V(0,0,1)),.010,.014,S.black,8),2));
     for(const k of[1,-1])out.push(wp(surfRibbon(F,[[k*.070,1.27,-.13],[k*.080,1.33,-.06],[k*.085,1.34,.0],[k*.092,1.28,.09],[k*.100,1.18,.13],[k*.118,1.06,.12],[k*.160,.98,.04],[k*.140,.96,-.10]],34,.007,u=>u<.62?.036:lerp(.036,.016,ss(.62,.7,u)),u=>u<.62?.013:.007,S.accent,10),2))}
  if(a==='lanyard'||a==='badge'){if(a==='lanyard')for(const k of[1,-1])out.push(wp(surfRibbon(F,[[k*.052,1.342,-.02],[k*.055,1.31,.055],[k*.040,1.24,.12],[k*.018,1.14,.14],[0,1.08,.14]],20,.004,.010,.003,S.accent,6),'top'));
     const p=a==='lanyard'?[0,1.045]:[.085,1.17];const s=snap(F,[p[0],p[1],front(F,p[0],p[1],.35)],.006);const g=new THREE.BoxGeometry(.054,a==='badge'?.026:.074,.004,1,8,1);g.translate(s.p.x,s.p.y,s.p.z);out.push(wp(geoPiece(g,(x,y)=>a==='lanyard'&&y>s.p.y+.018?S.accent:S.white),2))}
  if(a==='stethoscope'){const c=curve([[-.050,1.20,.14],[-.062,1.27,.10],[-.058,1.33,.03],[-.045,1.352,-.03],[0,1.352,-.065],[.045,1.352,-.03],[.058,1.33,.03],[.066,1.26,.11],[.058,1.17,.14],[.040,1.12,.15]],50).map(p=>snap(F,[p.x,p.y,p.z],.011));out.push(wp(ribbon(c.map(q=>q.p),c.map(q=>q.n),.011,.011,S.black,8),'top'));out.push(wp(ball(c[c.length-1].p,.021,S.metal,[1,1,.4]),2),wp(ball(c[0].p,.008,S.metal),2))}
  if(a==='tote'){const f=(x,y,z)=>rbox(x,y,z,-.245,.80,-.01,.034,.165,.145,.026)+.004*wob(x*20,y*16,z*16);out.push(wp(paint(polygonize(f,[-.30,.61,-.18],[-.19,.99,.16],h),S.accent),1));const c=curve([[-.225,.96,.07],[-.20,1.10,.10],[-.135,1.33,.035],[-.13,1.335,-.03],[-.20,1.10,-.11],[-.225,.96,-.08]],30).map(p=>p.y>1.05?snap(F,[p.x,p.y,p.z],.007):{p,n:V(-1,0,0)});out.push(wp(ribbon(c.map(q=>q.p),c.map(q=>q.n),.020,.006,S.accent,8),1))}
  return out}
// ---------- Biscuit, the interpreter gadget
export function makeBiscuit(size=.06){const g=new THREE.Group(),r=size/2;const c=memo('biscuitG'+size,()=>{const q=lathe([[0,-.30],[.80,-.30],[.95,-.20],[1,0],[.95,.20],[.86,.30],[.80,.26],[0,.24]].map(p=>[p[0]*r,p[1]*r]),70);const P=q.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),a=Math.atan2(z,x);if(len2(x,z)>r*.7){const s=1+.022*Math.cos(a*14);P.setX(i,x*s);P.setZ(i,z*s)}}q.rotateX(Math.PI/2);q.computeVertexNormals();return q});
  const m=memo('biscuitM',()=>({b:new THREE.MeshStandardMaterial({color:0xf0d9ae,roughness:.55,side:2}),f:new THREE.MeshStandardMaterial({color:0x8a6238,roughness:.6}),e:new THREE.MeshStandardMaterial({color:0x9ff5ea,emissive:0x7ff0e2,emissiveIntensity:2.2})}));g.add(new THREE.Mesh(c,m.b));
  for(const s of[1,-1]){const e=new THREE.Mesh(memo('biscuitE',()=>new THREE.CapsuleGeometry(.095,.12,6,12)),m.e);e.scale.setScalar(r);e.position.set(s*r*.34,r*.08,r*.26);g.add(e)}
  for(let i=0;i<8;i++){const a=i/8*6.283+.3,e=new THREE.Mesh(memo('biscuitD',()=>new THREE.SphereGeometry(.05,8,6)),m.f);e.scale.set(r,r,r*.5);e.position.set(Math.cos(a)*r*.70,Math.sin(a)*r*.70,r*.262);g.add(e)}
  g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});return g}
// ---------- palette
function palette(o){const sk=new THREE.Color(o.skin),lum=(sk.r+sk.g+sk.b)/3,li=lum>.3;const blush=sk.clone().lerp(new THREE.Color(li?0xe8705a:0xa8402c),li?.55:.42);const lip=sk.clone().lerp(new THREE.Color(o.lip||(li?0xb8453f:0x7a2c2a)),.72);const P=[];const p=(s,c,r,k=0,m=0)=>P[s]={c:c.isColor?c:new THREE.Color(c),r,s:k,m};
  p(S.skin,sk,.56,1);p(S.skinD,sk.clone().multiplyScalar(.55),.6,1);p(S.lip,lip,.42,1);p(S.blush,blush,.55,1);p(S.mouth,0x4a1216,.5);p(S.hair,o.hair.color,o.hair.style==='hijab'?.85:.52);p(S.hair2,new THREE.Color(o.hair.brow??o.hair.color).multiplyScalar(.8),.72);
  const t=o.top;p(S.top,t.color,t.type==='raincoat'?.42:.86);p(S.top2,t.color2??0xf2efe8,.85);p(S.top3,t.color3??0x8d2a34,.6);p(S.bottom,o.bottom.color,.88);p(S.shoe,o.shoes.color,o.shoes.type==='dress'?.35:.72);p(S.sole,o.shoes.sole??0xf1eee6,.72);p(S.accent,o.accent??0x2a8a88,o.accentRough??.65);p(S.white,0xf6f3ec,.45);p(S.black,0x16130f,.42);p(S.metal,o.metal??0xc9a25a,.32,0,.85);p(S.refl,0xdfe6e2,.35);return P}
const q8=x=>Math.round(x*8)/8,HAT={cap:17,hardhat:17,peaked:17.5};
/** Build a person. See CAST for examples. opts.lod: 0 hero, 1 mid, 2 crowd. */
export function makePerson(opts={}){
  const o={height:1.7,build:.4,fem:0,skin:0xe8b48f,seed:1,accessories:[],lod:0,...opts};o.face={...(opts.face||{})};o.hair={style:'short',color:0x2a1c14,...o.hair};o.top={type:'tee',color:0x4a7fb0,...o.top};o.bottom={type:'pants',color:0x39465c,...o.bottom};o.shoes=typeof o.shoes==='number'?{type:'sneaker',color:o.shoes}:{type:'sneaker',color:0xf0ede6,...(o.shoes||{})};
  const lod=o.lod,hB=[.0068,.0105,.017][lod],hH=[.27,.42,.72][lod],hHand=[.0032,.005,.008][lod],b=q8(o.build),f=q8(o.fem),acc=o.accessories;
  const F={...FACE0,age:o.age??0,...o.face,fem:o.face.fem??o.fem};for(const k of Object.keys(F))if(typeof F[k]==='number')F[k]=Math.round(F[k]*25)/25;
  const P=palette(o),root=new THREE.Group();root.name=o.name||'person';const J=makeBones();const body=new THREE.Group();body.add(J.hips);root.add(body);
  const tp=topPieces({...o.top,b,f},hB),pcs=[...tp];if(o.top.type!=='dress')pcs.push(...bottomPieces(o.bottom.type,b,f,hB));if(o.bottom.type!=='pants'||o.top.type==='dress')pcs.push(legSkin(b,hB));
  pcs.push(neckSkin(b,f,hB),armSkin(b,Math.max(0,tp.sl-.04),hB),...shoePieces(o.shoes.type,hB));for(const a of acc)pcs.push(...memo(`acc|${a}|${o.top.type}|${b}|${f}|${hB}`,()=>bodyAcc(a,tp.surface,hB)));
  const mesh=new THREE.SkinnedMesh(assemble(pcs,P,true),castMaterial);mesh.bind(new THREE.Skeleton(BN.map(n=>J[n]),inverses()),new THREE.Matrix4());mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;body.add(mesh);
  const hs=(o.headScale??1)*.0108*Math.pow(1.7/o.height,.45),hg=new THREE.Group();hg.scale.setScalar(hs);J.head.add(hg);const hatK=o.hat||(acc.includes('cap')?'cap':null),hat=hatK?HAT[hatK]:0;
  const hp=[...headPieces(F,hH),...hairPieces(o.hair.style,F,hH*1.15,o.hair.seed??(o.seed%4),hat),...facePieces(acc,F,hH,o.hair.style)];if(o.brows!==false)hp.push(...browPieces(F,o.face.brow,hH,o.face.browT??1));if(hatK)hp.push(...hatPieces(hatK,F,hH));
  const pal=[...P];if(o.accent2!==undefined)pal[S.accent]=slotMat(o.accent2,.5);const hm=new THREE.Mesh(assemble(hp,pal,false),castMaterial);hm.castShadow=hm.receiveShadow=true;hg.add(hm);
  const eyes=[];if(F.eyes!=='happy')for(const s of[1,-1]){const e=new THREE.Group();e.position.set(s*EX,EY,EZ);const m=new THREE.Mesh(eyeGeo(o.eyeColor??0x5a3a22,F.eye),castMaterial);m.receiveShadow=true;const gl=new THREE.Mesh(glintGeo,glintMat);gl.scale.setScalar(F.eye);e.add(m,gl);hg.add(e);e.userData.ball=m;m.rotation.y=F.eyes==='side'?.42:0;eyes.push(e)}
  const hands={};for(const s of['L','R']){const g=handMesh('relaxed',s,o.skin,P,hHand);g.scale.setScalar((o.handScale??1.14)*lerp(.95,1.08,b)*(1-f*.08));J['wrist'+s].add(g);hands[s]=g;const a=new THREE.Group();a.position.set(s==='L'?-.032:.032,-.085,.012);J['wrist'+s].add(a);g.userData.anchor=a}
  body.scale.setScalar(o.height/1.7);
  const hold=new THREE.Group();hold.position.set(0,-.10,.32);J.chest.add(hold);
  root.userData={joints:J,opts:o,body,mesh,head:hg,eyes,hands,hold,anchorL:hands.L.userData.anchor,anchorR:hands.R.userData.anchor,setHand(side,name){hands[side].geometry=handMesh(name,side,o.skin,P,hHand,true)}};
  if(o.biscuit){const bi=makeBiscuit(.066);const c=snap(tp.surface,[.101,1.175,.14],.024);bi.position.set(c.p.x,c.p.y-BP.chest[1],c.p.z-BP.chest[2]);const d=V(c.n.x*.5+.02,c.n.y*.3+.12,1).normalize();bi.quaternion.setFromUnitVectors(V(0,0,1),d);J.chest.add(bi);root.userData.biscuit=bi}
  pose(root,'stand');return root}
function handMesh(name,side,skin,P,h,geoOnly){const g=memo(`hg|${name}|${side}|${new THREE.Color(skin).getHex()}|${h}`,()=>assemble([handGeo(name,side,h)],P,false));if(geoOnly)return g;const m=new THREE.Mesh(g,castMaterial);m.castShadow=m.receiveShadow=true;return m}
// ---------- posing
const _m=new THREE.Matrix4();
/** Two-bone arm IK. target and pole in chest space (metres at reference scale); fingers/palm optional directions in chest space. */
export function reach(person,side,target,{pole,fingers,palm,hand}={}){const J=person.userData.joints,k=side==='L'?1:-1,sh=J['shoulder'+side],T=V(...target),s=sh.position,v=T.clone().sub(s);const d=clamp(v.length(),.08,L1+L2-.004);v.normalize();const p=V(...(pole||[k*.6,-1,-.5]));p.addScaledVector(v,-p.dot(v)).normalize();const cA=clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1),sA=Math.sqrt(1-cA*cA);const u=v.clone().multiplyScalar(cA).addScaledVector(p,sA),e=s.clone().addScaledVector(u,L1),t=s.clone().addScaledVector(v,d),w=t.sub(e).normalize();
  let z=w.clone().addScaledVector(u,-w.dot(u));if(z.length()<.02)z=p.clone().negate();z.normalize();const y=u.clone().negate(),x=y.clone().cross(z);sh.quaternion.setFromRotationMatrix(_m.makeBasis(x,y,z));J['elbow'+side].rotation.set(-Math.acos(clamp(w.dot(u),-1,1)),0,0);
  if(fingers){const f=V(...fingers).normalize(),n=V(...palm);n.addScaledVector(f,-n.dot(f)).normalize();const Y=f.clone().negate(),X=n.clone().multiplyScalar(-k),Z=X.clone().cross(Y);const want=new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(X,Y,Z));const cur=sh.quaternion.clone().multiply(J['elbow'+side].quaternion);J['wrist'+side].quaternion.copy(cur.invert().multiply(want))}
  if(hand)person.userData.setHand(side,hand)}
/** Named poses. amount may also be {amount, phase}. */
export function pose(person,name='stand',amount=1,phase){let O={};if(typeof amount==='object'){O=amount;phase=amount.phase;amount=amount.amount??1}const U=person.userData,J=U.joints,a=amount;const jr=rng((U.opts.seed||1)+31),jit=s=>(jr()-.5)*2*s;
  for(const n of BN)J[n].rotation.set(0,0,0);J.hips.position.set(0,.88,0);for(const [s,k] of[['L',1],['R',-1]])J['shoulder'+s].position.set(k*SH[0],SH[1]-BP.chest[1],SH[2]-BP.chest[2]);U.setHand('L','relaxed');U.setHand('R','relaxed');
  const el=(U.opts.age||0)>.7,wide=Math.max(0,U.opts.build-.6)*.25;
  for(const [s,k] of[['L',1],['R',-1]]){J['shoulder'+s].rotation.set(-.02+jit(.05),0,k*(.17+wide+jit(.03)));J['elbow'+s].rotation.set(-.22-jit(.08),0,0);J['wrist'+s].rotation.set(0,k*-.25,k*-.06)}
  {const k=jr()>.5?1:-1;J.hips.rotation.z=.045*k;J.hips.position.x=-.018*k;J.spine.rotation.z=-.05*k;J.chest.rotation.z=-.02*k;J.neck.rotation.z=.03*k;for(const [s,q] of[['L',1],['R',-1]]){const free=q===k;J['hip'+s].rotation.set(free?-.10:0,q*.16,q*.055-.045*k);J['knee'+s].rotation.x=free?.16:0;J['ankle'+s].rotation.set(free?-.06:0,0,-q*.045)}}
  if(el){J.spine.rotation.x=.10;J.chest.rotation.x=.12;J.neck.rotation.x=-.05;J.head.rotation.x=-.12}
  const ph=(phase??.12)*Math.PI*2;
  switch(name){
  case'walk':case'run':{const R=name==='run',A=(R?.85:.50)*a;J.hips.rotation.set(R?.16:.03,Math.sin(ph)*.10*a,0);J.hips.position.x=0;J.spine.rotation.set(R?.08:.02,-Math.sin(ph)*.10*a,0);J.chest.rotation.set(0,-Math.sin(ph)*.12*a,0);J.neck.rotation.set(0,Math.sin(ph)*.10*a,0);J.head.rotation.set(R?-.14:-.02,0,0);
    for(const [s,k] of[['L',0],['R',Math.PI]]){const t=ph+k,sw=Math.sin(t),lift=Math.max(0,Math.cos(t)),q=s==='L'?1:-1;J['hip'+s].rotation.set(-sw*A-(R?.25:.04)*a,q*.05,0);J['knee'+s].rotation.x=(R?1.35:.95)*lift*a+(sw<0?-sw*.35:.06)*a;J['ankle'+s].rotation.set(sw>0?-.18*sw*a:-sw*.45*a*(1-lift),0,0);J['shoulder'+s].rotation.set(sw*(R?.95:.55)*a,0,q*(.13+wide));J['elbow'+s].rotation.x=-(R?1.55:.32+Math.max(0,-sw)*.35)*a}
    person.updateMatrixWorld(true);let low=9;const v=V();for(const s of['L','R'])for(const p of[[0,-.075,-.06],[0,-.075,.14]]){v.set(...p).applyMatrix4(J['ankle'+s].matrixWorld);U.body.worldToLocal(v);low=Math.min(low,v.y)}J.hips.position.y=.88-low+(R?.03:0);if(R){U.setHand('L','fist');U.setHand('R','fist')}break}
  case'wave':reach(person,'R',[-.33-.02*a,.40,.10],{pole:[-1,-.5,-.1],fingers:[-.12,1,.05],palm:[0,0,1],hand:'open'});J.head.rotation.z=.07;J.shoulderR.position.y+=.012;break;
  case'lean':{const sc=U.body.scale.x,rail=(O.rail??U.opts.height*.63)/sc,Lz=clamp((1.24-rail)/.20,.12,1)*a;J.hips.position.set(0,.88-.008*Lz,-.20*Lz);J.hips.rotation.set(.36*Lz,0,0);J.spine.rotation.set(.22*Lz+.03,0,0);J.chest.rotation.set(.10*Lz+.03,0,0);J.neck.rotation.set(-.18*Lz,0,0);J.head.rotation.set(-.30*Lz,0,0);for(const [s,k] of[['L',1],['R',-1]]){J['hip'+s].rotation.set(-.36*Lz-(k>0?.30:-.10),k*.10,k*.03);J['knee'+s].rotation.x=k>0?.34:.02;J['ankle'+s].rotation.set(k>0?-.04:-.10,0,0)}
    // rest both forearms on the rail: try elbow directions until elbow and wrist sit at rail height
    J.hips.updateMatrixWorld(true);const inv=J.chest.matrixWorld.clone().invert(),bi=U.body.matrixWorld.clone(),toC=v=>v.applyMatrix4(bi).applyMatrix4(inv),dirC=v=>v.applyMatrix3(new THREE.Matrix3().setFromMatrix4(inv.clone().multiply(bi))).normalize(),y=rail+.046;U.body.updateWorldMatrix(true,true);const S=J.shoulderL.getWorldPosition(V()).applyMatrix4(bi.clone().invert()),e=V();
    let best=[9];for(const dz of[.10,.14,.18,.22])for(let py=-1;py<=1;py+=.1){const T=toC(V(.045,y+.004,S.z+dz)),P=dirC(V(1,py,.1));reach(person,'L',T.toArray(),{pole:P.toArray()});J.hips.updateMatrixWorld(true);J.elbowL.getWorldPosition(e).applyMatrix4(bi.clone().invert());const er=Math.abs(e.y-y)*3+Math.abs(e.z-S.z-dz);if(er<best[0])best=[er,dz,py]}
    const [,dz,py]=best;for(const [s,k] of[['L',1],['R',-1]])reach(person,s,toC(V(k*.045,y+.004+(k>0?.022:0),S.z+dz+k*.02)).toArray(),{pole:dirC(V(k,py,.1)).toArray(),fingers:dirC(V(-k,-.05,.10)).toArray(),palm:dirC(V(0,-1,0)).toArray(),hand:'relaxed'});U.railZ=(S.z+dz)*sc;break}
  case'sit':case'sitType':{const seat=(O.seat??.45)/U.body.scale.x,hy=clamp(seat+.125,.40,.86),th=Math.asin(clamp((hy-.035-.075-.385)/.385,-.5,.95));J.hips.position.set(0,hy,0);J.hips.rotation.set(-.04,0,0);J.spine.rotation.set(.06,0,0);J.chest.rotation.set(.06,0,0);J.neck.rotation.set(.02,0,0);for(const [s,k] of[['L',1],['R',-1]]){J['hip'+s].rotation.set(-(1.571-th)+.04,k*.12,0);J['knee'+s].rotation.x=1.571-th+jit(.08);J['ankle'+s].rotation.set(0,0,0);if(name==='sit')reach(person,s,[k*.11,-.40,.24],{pole:[k*1,-.35,-.6],fingers:[-k*.12,-.35,1],palm:[0,-1,0],hand:'flat'});else reach(person,s,[k*.095,-.235,.30],{pole:[k*.7,-1,-.3],fingers:[-k*.12,-.18,1],palm:[0,-1,.0],hand:'type'})}if(name==='sitType'){J.head.rotation.x=.14;J.chest.rotation.x=.12}break}
  case'point':reach(person,'R',[-.22,.13,.44],{pole:[-1,-.8,-.2],fingers:[-.15,.12,1],palm:[1,-.2,0],hand:'point'});J.chest.rotation.y=.12*a;break;
  case'hold':for(const [s,k] of[['L',1],['R',-1]])reach(person,s,[k*.135,-.115,.255],{pole:[k*.7,-1,-.4],fingers:[-k*.28,.02,1],palm:[-k*.55,.85,0],hand:'flat'});break;
  case'phone':reach(person,'R',[-.075,-.015,.235],{pole:[-.6,-1,-.2],fingers:[.25,.90,.35],palm:[.25,.25,-1],hand:'grip'});J.neck.rotation.x=.14*a;J.head.rotation.x=.22*a;J.head.rotation.y=-.12*a;break;
  case'shrug':for(const [s,k] of[['L',1],['R',-1]]){J['shoulder'+s].position.y+=.028*a;reach(person,s,[k*.34,-.02,.17],{pole:[k*.2,-1,-.35],fingers:[k*.95,.12,.45],palm:[0,1,.15],hand:'open'})}J.head.rotation.z=.12*a;break;
  case'cheer':for(const [s,k] of[['L',1],['R',-1]]){J['shoulder'+s].position.y+=.03*a;reach(person,s,[k*.29,.56,.05],{pole:[k*1,-.1,-.1],fingers:[-k*.1,1,0],palm:[-k*.4,0,1],hand:'fist'})}J.chest.rotation.x=-.08*a;J.head.rotation.x=-.10*a;break;
  case'crossed':reach(person,'L',[-.095,-.055,.175],{pole:[.9,-.9,.25],fingers:[-1,.10,.05],palm:[0,-.1,-1],hand:'flat'});reach(person,'R',[.085,-.085,.205],{pole:[-.9,-.9,.25],fingers:[1,.16,-.12],palm:[0,-.1,-1],hand:'grip'});break;
  case'armsWide':for(const [s,k] of[['L',1],['R',-1]])reach(person,s,[k*.52,.06,.22],{pole:[k*.1,-1,-.3],fingers:[k*.9,.18,.45],palm:[-k*.2,.55,1],hand:'open'});break;
  case'cook':case'ladle':reach(person,'R',[-.10,-.06,.33],{pole:[-1,-.6,-.1],fingers:[.35,-.25,1],palm:[.7,-.7,0],hand:'fist'});reach(person,'L',[.16,-.17,.26],{pole:[.8,-1,-.3],fingers:[-.35,-.05,1],palm:[-.4,.9,0],hand:'grip'});J.spine.rotation.x=.08;J.head.rotation.x=.08;break;
  case'talk':reach(person,'R',[-.20,-.05,.27],{pole:[-.7,-1,-.3],fingers:[-.35,.35,1],palm:[.25,1,.1],hand:'open'});J.head.rotation.set(.02,.06,.07);J.chest.rotation.y=-.05;break;
  case'order':reach(person,'R',[-.10,-.02,.36],{pole:[-.8,-1,-.1],fingers:[.05,-.12,1],palm:[.6,-.8,0],hand:'point'});J.spine.rotation.x=.07;J.chest.rotation.x=.05;J.neck.rotation.x=-.04;J.head.rotation.set(-.04,0,.07);break;
  case'lookUp':J.neck.rotation.x=-.22*a;J.head.rotation.x=-.38*a;J.chest.rotation.x=-.07*a;break;
  case'hipHands':for(const [s,k] of[['L',1],['R',-1]])reach(person,s,[k*.205,-.215,.03],{pole:[k*1,.1,-.55],fingers:[-k*.5,-.5,.55],palm:[-k*.8,-.3,-.35],hand:'grip'});break;
  case'folder':reach(person,'L',[.09,-.13,.17],{pole:[.9,-.9,-.2],fingers:[-.95,.05,.25],palm:[-.1,.1,-1],hand:'grip'});break;
  case'tablet':reach(person,'L',[.10,-.10,.27],{pole:[.7,-1,-.2],fingers:[-.8,.15,.5],palm:[0,.9,-.4],hand:'flat'});reach(person,'R',[-.06,-.055,.285],{pole:[-.9,-.8,-.2],fingers:[.55,-.35,.7],palm:[.2,-1,-.1],hand:'point'});J.head.rotation.x=.14;break;
  case'think':reach(person,'R',[-.035,.135,.155],{pole:[-.4,-1,.1],fingers:[.2,.9,.2],palm:[.2,.1,-1],hand:'point'});reach(person,'L',[-.05,-.10,.19],{pole:[.9,-.9,.1],fingers:[-1,.1,.1],palm:[0,.8,-.5],hand:'relaxed'});J.head.rotation.set(-.06,.12,.12);break;
  case'bike':J.hips.position.set(0,.98,-.12);J.hips.rotation.set(.35,0,0);J.spine.rotation.set(.22,0,0);J.chest.rotation.set(.12,0,0);J.neck.rotation.x=-.25;J.head.rotation.x=-.34;for(const [s,k] of[['L',1],['R',-1]]){reach(person,s,[k*.24,-.16,.41],{pole:[k*1,-.7,0],fingers:[0,-.35,1],palm:[0,-1,-.3],hand:'fist'});const up=k>0;J['hip'+s].rotation.set(up?-1.55:-.85,0,0);J['knee'+s].rotation.x=up?1.45:.55;J['ankle'+s].rotation.set(up?.15:.1,0,0)}break}
  J.hips.updateMatrixWorld(true);return person}
/** Turn head, neck and eyes toward a world-space point, within a comfortable range. */
export function lookAtPoint(person,pt,strength=1){const U=person.userData,J=U.joints;J.neck.rotation.set(0,0,J.neck.rotation.z);J.head.rotation.set(0,0,J.head.rotation.z);person.updateMatrixWorld(true);const e=V(0,.11,.06).applyMatrix4(J.head.matrixWorld);const d=pt.clone().sub(e).transformDirection(J.chest.matrixWorld.clone().invert());const yaw=Math.atan2(d.x,d.z),pit=-Math.asin(clamp(d.y,-1,1)),y=clamp(yaw,-1.15,1.15)*.86*strength,p=clamp(pit,-.65,.6)*.86*strength;
  J.neck.rotation.set(p*.35,y*.4,J.neck.rotation.z,'YXZ');J.head.rotation.set(p*.65,y*.6,J.head.rotation.z,'YXZ');const ey=clamp(yaw-y,-.4,.4),ep=clamp(pit-p,-.25,.25);for(const q of U.eyes)q.userData.ball.rotation.set(ep,ey,0);person.updateMatrixWorld(true);return person}
// ---------- named cast
const R=(d)=>(over={})=>makePerson({...d,...over});
export const CAST={
  player:R({name:'player',height:1.60,build:.25,fem:.25,skin:0xdba27a,eyeColor:0x6b4020,seed:3,hair:{style:'tousled',color:0x2b1a14},top:{type:'jacket',color:0xe0a326,color2:0xf4f0e6},bottom:{type:'pants',color:0x3d5470},shoes:{color:0xf3efe6,sole:0xffffff},accessories:['backpack','earbud'],accent:0x1f8f8c,biscuit:true,face:{jaw:.88,chin:.92,eye:1.08,nose:.86,cheek:1.04,mouth:'smile',brow:'soft'}}),
  friend:R({name:'friend',height:1.57,build:.25,fem:1,skin:0x9a6242,eyeColor:0x4a2a16,seed:8,hair:{style:'curly',color:0x33201a},top:{type:'hoodie',color:0xe2735c,color2:0xfbeee0},bottom:{type:'pants',color:0xe6d9bf},shoes:{color:0x6fb7a8},accessories:['headphones'],accent2:0xf3cf5b,face:{jaw:.86,chin:.9,eye:1.08,nose:.88,noseW:1.12,mouth:'grin',brow:'up',tilt:.5}}),
  sal:R({name:'sal',height:1.73,build:.95,skin:0xe0a57e,eyeColor:0x4c3420,seed:5,age:.55,hair:{style:'short',color:0x4a4038},top:{type:'apron',color:0xe9e0cc,color2:0x7c2f2c,sl:.30,flour:1},bottom:{type:'pants',color:0x33363d},shoes:{color:0x3a3431,sole:0x24201e},accessories:['mustache'],face:{w:1.04,jaw:1.22,chin:1.12,nose:1.28,noseW:1.18,cheek:1.12,eye:.90,mouth:'smile',brow:'up',browT:1.45}}),
  dentist:R({name:'dentist',height:1.78,build:.2,skin:0xf0c4a4,eyeColor:0x4f7d8c,seed:6,age:.35,hair:{style:'short',color:0xa8743c,seed:2},top:{type:'labcoat',color:0xf4f6f6,color2:0x9fd0d6},bottom:{type:'pants',color:0x6d7580},shoes:{color:0x5d4636,type:'dress',sole:0x2b211b},accessories:['glasses','badge'],accent2:0x2b2a33,face:{w:.94,jaw:.95,nose:1.18,noseL:1.1,eyes:'wide',mouth:'open',brow:'raised1'}}),
  auntieFang:R({name:'auntieFang',height:1.55,build:.62,fem:.9,skin:0xecbd94,eyeColor:0x35211a,seed:11,age:.45,hair:{style:'bun',color:0x1d1917},top:{type:'apron',color:0xc8403a,color2:0x4f8d92,sl:.31,floral:1},accent:0xf2c24b,bottom:{type:'pants',color:0x3b3a45},shoes:{color:0x2e2a2c,sole:0xd8cfc0},face:{w:1.02,jaw:1.06,cheek:1.14,nose:.92,noseW:1.12,eye:.94,mouth:'grin',brow:'soft',tilt:.4}}),
  captain:R({name:'captain',height:1.68,build:.5,fem:.8,skin:0xd9a07c,eyeColor:0x4a7a94,seed:12,age:.8,hair:{style:'bob',color:0xc3c4c6,brow:0x9a9a9c,seed:1},top:{type:'jacket',color:0x22345a,color2:0xf0ece2},bottom:{type:'pants',color:0x2a2e39},shoes:{type:'boot',color:0x33291f,sole:0x1d1814},hat:'peaked',accent:0x22345a,accent2:0xf2efe6,face:{jaw:1.05,nose:1.05,mouth:'smirk',brow:'neutral',eye:.95}}),
  teacher:R({name:'teacher',height:1.76,build:.5,skin:0x7a4d33,eyeColor:0x3a2416,seed:14,age:.4,hair:{style:'fade',color:0x1c1512},top:{type:'cardigan',color:0x5e7f5a,color2:0xf2e8d2},bottom:{type:'pants',color:0x8a6d4c},shoes:{type:'dress',color:0x4e3322,sole:0x2a1d15},accessories:['glasses','beard','lanyard'],accent:0xd9803a,accent2:0x3c2a1e,face:{jaw:1.1,noseW:1.25,nose:1.02,mouth:'smile',brow:'up',browT:1.2}}),
  doctor:R({name:'doctor',height:1.67,build:.35,fem:1,skin:0xb87a50,eyeColor:0x3a2214,seed:15,age:.3,hair:{style:'ponytail',color:0x1b1312},top:{type:'labcoat',color:0xf5f7f7,color2:0x2f8f97},bottom:{type:'pants',color:0x2f8f97},shoes:{color:0xf2f2f0},accessories:['stethoscope','badge'],face:{jaw:.94,nose:.98,mouth:'smile',brow:'soft',tilt:.5}}),
  nurse:R({name:'nurse',height:1.74,build:.5,skin:0xc98d62,eyeColor:0x3f2716,seed:16,hair:{style:'fade',color:0x17120f},top:{type:'scrubs',color:0x3f63b0},bottom:{type:'pants',color:0x3f63b0},shoes:{color:0xf0744f,sole:0xffffff},accessories:['stethoscope','lanyard'],accent:0xf2c04a,face:{jaw:1.05,noseW:1.12,mouth:'grin',brow:'up'}}),
  neighbor:R({name:'neighbor',height:1.55,build:.45,fem:.9,skin:0xe9c0a2,eyeColor:0x5d86a0,seed:18,age:1,hair:{style:'curly',color:0xe6e3dc,brow:0xb9b2a6,seed:3},headScale:1.0,top:{type:'cardigan',color:0x9a77b8,color2:0xf7ead6,tie:false},bottom:{type:'skirt',color:0x57607a},shoes:{color:0xe79aa8,sole:0xf4e6dc},accessories:['glasses'],accent2:0xb4413c,face:{jaw:1.02,cheek:1.12,nose:1.08,mouth:'smile',brow:'soft',eye:.96,ear:1.12}}),
  lawyer:R({name:'lawyer',height:1.70,build:.3,fem:1,skin:0xf1c9a8,eyeColor:0x34241c,seed:19,hair:{style:'bob',color:0x191416,seed:0},top:{type:'suit',color:0x25345c,color2:0xf7f5f0,tie:false},bottom:{type:'pants',color:0x25345c},shoes:{type:'dress',color:0x1b1a20,sole:0x111111},face:{jaw:.94,nose:.86,mouth:'smirk',brow:'neutral',tilt:.6}}),
  engineer:R({name:'engineer',height:1.75,build:.5,fem:.2,skin:0xcf9468,eyeColor:0x46301c,seed:20,hair:{style:'short',color:0x3a2317},hat:'hardhat',accent2:0xf4f1ea,top:{type:'vest',color:0xf0641e,color2:0x3f5a78},bottom:{type:'pants',color:0x6a5a44},shoes:{type:'boot',color:0xa8713a,sole:0x2a211a},face:{jaw:1.08,nose:1.05,mouth:'smile',brow:'neutral'}}),
  doorman:R({name:'doorman',height:1.80,build:.65,skin:0x8a5838,eyeColor:0x35231a,seed:21,age:.8,hair:{style:'fade',color:0xb9b5ae},hat:'peaked',accent2:0x5a1f2c,top:{type:'coat',color:0x5a1f2c,color2:0xf4f0e8,color3:0x1c1c22},metal:0xe0b04c,bottom:{type:'pants',color:0x22222a},shoes:{type:'dress',color:0x15141a,sole:0x0c0c0c},accessories:['mustache'],face:{jaw:1.14,noseW:1.25,nose:1.12,mouth:'smile',brow:'up',browT:1.3}}),
  clerk:R({name:'clerk',height:1.66,build:.4,fem:.9,skin:0xe6b48c,seed:22,hair:{style:'long',color:0x4a2a1c,seed:0},top:{type:'apron',color:0x2f6d56,color2:0xf4ead2,sl:.17},bottom:{type:'pants',color:0x44506a},shoes:0xf0ede6,accessories:['badge'],face:{mouth:'smile',brow:'up',jaw:.92}}),
  developer:R({name:'developer',height:1.77,build:.35,skin:0xb57d55,seed:23,hair:{style:'short',color:0x15110f,seed:3},top:{type:'hoodie',color:0x4c5568,color2:0xe9e4d8},bottom:{type:'pants',color:0x2c3648},shoes:0x7ec4a4,accessories:['headphones','glasses'],accent2:0x25262c,face:{eyes:'tired',mouth:'smirk',brow:'flat',jaw:1.02}}),
  accountant:R({name:'accountant',height:1.64,build:.45,fem:.9,skin:0x6f4530,seed:24,age:.4,hair:{style:'afro',color:0x1d1614},top:{type:'blazer',color:0xb0632f,color2:0xf6eedd},bottom:{type:'pants',color:0x3a3340},shoes:{type:'dress',color:0x5a2f22,sole:0x201512},accessories:['glasses'],accent2:0xc99a3a,face:{noseW:1.2,mouth:'smile',brow:'up'}}),
  manager:R({name:'manager',height:1.70,build:.55,fem:.5,skin:0xeabf9c,seed:25,age:.35,hair:{style:'short',color:0x5c3a22,seed:1},top:{type:'sweater',color:0x2f6f8c,color2:0xffffff},bottom:{type:'pants',color:0x6b6458},shoes:0xe9e3d6,accessories:['lanyard'],accent:0xe2574a,face:{mouth:'grin',brow:'up'}}),
  support:R({name:'support',height:1.65,build:.6,fem:.9,skin:0xc28a62,seed:26,hair:{style:'hijab',color:0x5aa39a,brow:0x2a1a14},top:{type:'sweater',color:0xf0c35a},bottom:{type:'skirt',color:0x43506d},shoes:0xf0ede6,face:{mouth:'smile',brow:'soft',tilt:.4}}),
};
// ---------- passers-by
const SKINS=[0xf5d3b8,0xf0c6a0,0xe9b88e,0xdca078,0xc98d62,0xb0764e,0x8d5a3b,0x6f4530,0x553425],HAIRC=[0x17120f,0x1d1614,0x2b1a14,0x3a2317,0x5c3a22,0x8a5a30,0xb98a4c,0x7a2f1c],CLOTH=[0x2f6f8c,0xc8553d,0xe0a326,0x5e7f5a,0x7a5a86,0xd9cdb8,0x39465c,0x8c2f39,0x3f8f86,0xe58f7a,0xf2efe6,0x4c5568,0x9bb7c9,0x6b4a34],DARK=[0x25304a,0x2c2c34,0x39465c,0x4a4a50,0x5f5444,0x3d5470,0x8a7a60,0x1f2a2a];
export function randomPerson(seed=1,over={}){const r=rng(seed*7+3),pick=a=>a[Math.floor(r()*a.length)],ch=p=>r()<p;for(let i=0;i<3;i++)r();
  const age=(()=>{const x=r();return x<.09?'kid':x<.24?'teen':x<.80?'adult':'elder'})(),fem=ch(.5)?1:0,kid=age==='kid',old=age==='elder';const skin=pick(SKINS),dark=SKINS.indexOf(skin)>=5;
  const styles=fem?(dark?['curly','afro','bun','bob','hijab','ponytail']:['bob','long','ponytail','bun','curly','long','hijab']):(dark?['fade','fade','afro','bald','short']:['short','short','tousled','fade','bald','short']);let style=pick(kid?(fem?['ponytail','bob','curly']:['tousled','short']):styles);if(old&&fem)style=pick(['bob','curly','bun']);
  const gray=old||(age==='adult'&&ch(.12));let hc=gray?pick([0xd9d6cf,0xa9a5a0,0x8b8783]):dark?pick(HAIRC.slice(0,3)):pick(HAIRC);if(style==='hijab')hc=pick([0x5aa39a,0x8d6a86,0x3b4a66,0xd8c8ae,0xb0574a]);
  const role=kid?'kid':age==='teen'?'student':old?'elder':pick(['office','office','office','casual','casual','casual','trade','nurse','creative']);
  let top,bottom={type:'pants',color:pick(DARK)},shoes={type:'sneaker',color:pick([0xf0ede6,0x2c2c34,0xc8553d,0x7ec4a4,0xd9cdb8])},acc=[];
  if(role==='office'){top={type:pick(['suit','blazer','cardigan','coat','sweater']),color:pick([0x25345c,0x2c2c34,0x5a5148,0x6d7580,0x7c3b3a,0x34504a]),color2:pick([0xf7f5f0,0xdce7f0,0xf6eedd]),color3:pick([0x8d2a34,0x2f6f8c,0xc99a3a]),tie:fem?false:undefined};shoes={type:'dress',color:pick([0x1b1a20,0x4e3322]),sole:0x14110f};if(ch(.45))acc.push('lanyard');if(ch(.35))acc.push('tote');if(top.type==='coat'||top.type==='suit')bottom.color=top.color}
  else if(role==='nurse'){const c=pick([0x3f63b0,0x2f8f97,0x7a5a86]);top={type:'scrubs',color:c};bottom.color=c;acc.push('lanyard')}
  else if(role==='trade'){top=ch(.6)?{type:'vest',color:pick([0xf0641e,0xd3e03a]),color2:0x3f5a78}:{type:'apron',color:pick([0x2f6d56,0x2c2c34,0xe9e0cc]),color2:pick(CLOTH),sl:.26};shoes={type:'boot',color:0xa8713a,sole:0x2a211a}}
  else{const t=fem&&ch(.28)?'dress':pick(['tee','hoodie','jacket','raincoat','sweater','tee','jacket']);top={type:t,color:pick(CLOTH),color2:pick([0xf4f0e6,0x2c2c34,0xe9d8b4]),stripe:t==='tee'&&ch(.4)?1:0};if(!kid||ch(.5))bottom.type=ch(.18)?'shorts':fem&&ch(.2)?'skirt':'pants';if(ch(role==='student'||kid?.75:.25))acc.push('backpack');else if(ch(.25))acc.push('tote');if(old&&ch(.6))top={type:'cardigan',color:pick(CLOTH),color2:0xf6eedd,tie:false}}
  if(ch(old?.6:.25))acc.push('glasses');if(role==='student'&&ch(.4))acc.push('headphones');if(!fem&&!kid&&age!=='teen'&&ch(.35))acc.push(ch(.5)?'beard':'mustache');if(ch(.10)&&style!=='hijab'&&style!=='afro'&&style!=='curly'&&!acc.includes('headphones'))acc.push('cap');if(ch(.2))acc.push('earbud');
  const h=kid?lerp(1.12,1.38,r()):(fem?lerp(1.54,1.74,r()):lerp(1.64,1.88,r()))-(old?.05:0);
  const o={seed,lod:1,height:h,build:kid?.25:pick(old?[.5,.75,.25]:[.25,.25,.5,.5,.75,1]),fem,skin,age:old?.96:age==='adult'?.2:0,hair:{style,color:hc,brow:style==='hijab'?0x2a1a14:undefined,seed:seed%2},top,bottom,shoes,accessories:acc,accent:pick(CLOTH),accent2:pick([0x2b2a33,0x3c2a1e,0x25345c,0xb4413c]),eyeColor:pick([0x3a2214,0x5a3a22,0x46301c,0x4f7d8c,0x5f7a4a]),
    face:{w:pick([.96,1,1.04]),jaw:pick(fem?[.88,.96]:[.96,1.08,1.16]),nose:pick([.84,.96,1.08,1.2]),noseW:dark?1.2:1,eye:kid?1.12:pick([.92,1]),mouth:pick(['smile','smile','flat','smirk','grin']),brow:pick(['neutral','up','soft','flat'])},...over};
  const p=makePerson(o);if(!kid&&!over.top&&seed%23===7){return inWheelchair(p,r)}return p}
function inWheelchair(p,r){const g=new THREE.Group(),m=memo('wc',()=>({f:new THREE.MeshStandardMaterial({color:0x2c6f8f,roughness:.35,metalness:.4}),t:new THREE.MeshStandardMaterial({color:0x1b1b1e,roughness:.85}),c:new THREE.MeshStandardMaterial({color:0xb9bec4,roughness:.3,metalness:.9})}));const add=(geo,mt,x,y,z,ry=0,rx=0,rz=0)=>{const q=new THREE.Mesh(geo,mt);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.castShadow=q.receiveShadow=true;g.add(q);return q};
  for(const s of[1,-1]){add(new THREE.TorusGeometry(.29,.016,10,40),m.t,s*.30,.305,-.10,Math.PI/2,0,0);add(new THREE.TorusGeometry(.26,.007,8,40),m.c,s*.33,.305,-.10,Math.PI/2);for(let i=0;i<9;i++)add(new THREE.CylinderGeometry(.002,.002,.56,4),m.c,s*.30,.305,-.10,0,i/9*Math.PI);add(new THREE.CylinderGeometry(.03,.03,.05,12),m.f,s*.30,.305,-.10,0,0,Math.PI/2);add(new THREE.TorusGeometry(.055,.014,8,20),m.t,s*.20,.07,.34,Math.PI/2);
    const tube=(pts,rad)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>V(...q)),false,'catmullrom',.1),30,rad,8),m.f,0,0,0);tube([[s*.235,.92,-.36],[s*.235,.90,-.25],[s*.235,.46,-.20],[s*.235,.44,.20],[s*.18,.12,.42],[s*.12,.08,.52]],.012);tube([[s*.24,.68,-.22],[s*.25,.69,.02],[s*.24,.62,.10],[s*.235,.45,.10]],.011)}
  add(new THREE.CapsuleGeometry(.03,.38,6,12),m.t,0,.43,.0,0,0,Math.PI/2).scale.set(1.2,1,7);add(new THREE.CapsuleGeometry(.02,.38,6,12),m.t,0,.68,-.23,0,0,Math.PI/2).scale.set(9,1,1);add(new THREE.BoxGeometry(.30,.015,.13),m.f,0,.085,.50,0,.15);
  pose(p,'sit');p.userData.joints.hips.position.y=.52*1.7/p.userData.opts.height;p.position.z=-.06;const J=p.userData.joints;for(const s of['L','R'])J['knee'+s].rotation.x=1.22;g.add(p);g.userData=p.userData;g.userData.wheelchair=true;return g}
