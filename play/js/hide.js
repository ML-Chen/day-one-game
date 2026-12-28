// Which houses are hidden behind closer houses? In a narrow street the first row covers nearly the whole city, so most of it need not be drawn.
// From the eye, 1024 rays walk outward over the 1 m roof map and note how high the roofs reach into the sky. A piece of the city is left out
// only if it stays below that line in its whole width, seen from two places: a moment ago and a moment ahead. Work per frame: an eighth of a round, about 0.1 to 0.4 ms.
import * as THREE from 'three';
const N=1024,TAU=Math.PI*2,B=[10,16,24,36,54,80,115,165,235,335,480],NB=B.length,PARTS=8;
let H=null,w=0,h=0,X0=0,Z0=0,peak=1,eye=null,frame=-1,tick=0,count=0;const last=new THREE.Vector3(),vel=new THREE.Vector3(),now=new THREE.Vector3();
const mk=()=>({x:0,y:0,z:0,ok:false,e:new Float32Array(N*NB)});let A=mk(),P=mk(),C=mk(),row=-1;
export const stats={on:true,version:0,rounds:0,resets:0};
const SN=new Float32Array(N),CS=new Float32Array(N);for(let i=0;i<N;i++){SN[i]=Math.sin((i+.5)/N*TAU);CS[i]=Math.cos((i+.5)/N*TAU);}
// Roofs shrink by one cell on every side, so a house never hides more than it really does.
export function init(g,x0,z0){w=g.w;h=g.h;X0=x0;Z0=z0;const s=g.H,t=new Float32Array(w*h);H=new Float32Array(w*h);for(let z=0;z<h;z++)for(let x=1;x<w-1;x++){const i=z*w+x;t[i]=Math.min(s[i-1],s[i],s[i+1]);}for(let z=1;z<h-1;z++)for(let x=0;x<w;x++){const i=z*w+x,v=Math.min(t[i-w],t[i],t[i+w])-.8;H[i]=v;if(v>peak)peak=v;}}
function rays(S,a,b){const E=S.e;for(let i=a;i<b;i++){const sx=SN[i],sz=CS[i];let m=-9,k=0,d=1.2;for(;;){if(d>=B[k]){E[i*NB+k]=m;if(++k===NB)break;}if((peak-S.y)/d<m){for(;k<NB;k++)E[i*NB+k]=m;break;}
    const x=(S.x+sx*d-X0)|0,z=(S.z+sz*d-Z0)|0;if(x<=0||z<=0||x>=w||z>=h){for(;k<NB;k++)E[i*NB+k]=m;break;}const e=(H[z*w+x]-S.y)/d;if(e>m&&H[z*w+x]>1)m=e;d+=d<45?.9:d*.02;}}}
// box: [x0,z0,x1,z1,top,bottom]
function covers(S,q){const cx=Math.max(q[0]-S.x,0,S.x-q[2]),cz=Math.max(q[1]-S.z,0,S.z-q[3]),d=Math.hypot(cx,cz);if(d<B[0]+1)return false;let k=NB-1;while(B[k]>d-1)k--;const up=q[4]-S.y,far=Math.hypot(Math.max(Math.abs(q[0]-S.x),Math.abs(q[2]-S.x)),Math.max(Math.abs(q[1]-S.z),Math.abs(q[3]-S.z))),top=(up>0?up/d:up/far)+.006;
  const mid=Math.atan2((q[0]+q[2])/2-S.x,(q[1]+q[3])/2-S.z);let lo=0,hi=0;for(let c=0;c<4;c++){let a=Math.atan2((c&1?q[2]:q[0])-S.x,(c&2?q[3]:q[1])-S.z)-mid;if(a>Math.PI)a-=TAU;else if(a<-Math.PI)a+=TAU;if(a<lo)lo=a;if(a>hi)hi=a;}
  const i0=Math.floor((mid+lo)/TAU*N)-1,i1=Math.floor((mid+hi)/TAU*N)+1;for(let i=i0;i<=i1;i++)if(S.e[((i%N+N)%N)*NB+k]<=top)return false;return true;}
export const hides=q=>stats.on&&A.ok&&P.ok&&covers(A,q)&&covers(P,q);
export const isEye=c=>c===eye;
// Call once per picture with the camera that draws it. The first perspective camera that shows the city is the player's eye.
export function look(camera,f){if(!H||!camera.isPerspectiveCamera)return;if(!eye)eye=camera;if(camera!==eye||f===frame)return;frame=f;tick++;now.setFromMatrixPosition(camera.matrixWorld);vel.subVectors(now,last);const jump=vel.length();last.copy(now);if(jump>3)vel.set(0,0,0);
  const off=S=>Math.hypot(S.x-now.x,S.y-now.y,S.z-now.z);if(A.ok&&Math.min(off(A),off(P))>3.5){A.ok=P.ok=false;row=-1;stats.version++;stats.resets++;}
  if(row<0){if(A.ok&&P.ok&&off(A)<.06&&off(P)<.06)return;const k=Math.min(PARTS*1.6,2.2/Math.max(vel.length(),1e-3)),move=jump<.02?0:k;C.x=now.x+vel.x*move;C.y=now.y+vel.y*move;C.z=now.z+vel.z*move;C.ok=false;row=0;}
  const n=Math.ceil(N/PARTS),e=Math.min(N,row+n);rays(C,row,e);row=e;if(row>=N){row=-1;C.ok=true;const t=P;P=A;A=C;C=t;stats.version++;stats.rounds++;}}
// A mesh made of pieces, each with its own box; pieces out of view or hidden are left out. One draw call (several only on very old browsers).
// geo: attributes and index of the whole; size: edge of a piece in metres; mat4 of the mesh gives world positions.
export function pieces(geo,material,matrix,size){const p=geo.attributes.position,I=geo.index.array,n=I.length/3,v=new THREE.Vector3(),wx=new Float32Array(p.count),wy=new Float32Array(p.count),wz=new Float32Array(p.count);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);wx[i]=v.x;wy[i]=v.y;wz[i]=v.z;}
  const T=new Map();for(let t=0;t<n;t++){const a=I[t*3],b=I[t*3+1],c=I[t*3+2],x=(wx[a]+wx[b]+wx[c])/3,z=(wz[a]+wz[b]+wz[c])/3,y=Math.max(wy[a],wy[b],wy[c]),k=(Math.floor(x/size)+512)*4096+(Math.floor(z/size)+512)*4+(y<26?0:y<80?1:2);let l=T.get(k);if(!l)T.set(k,l=[]);l.push(t);}
  const stamp=new Int32Array(p.count).fill(-1),at=new Int32Array(p.count),parts=[];let nv=0,id=0;for(const l of T.values()){const ids=[],ix=[];const q=[1e9,1e9,-1e9,-1e9,-1e9,1e9];for(const t of l)for(let e=0;e<3;e++){const s=I[t*3+e];if(stamp[s]!==id){stamp[s]=id;at[s]=ids.length;ids.push(s);if(wx[s]<q[0])q[0]=wx[s];if(wz[s]<q[1])q[1]=wz[s];if(wx[s]>q[2])q[2]=wx[s];if(wz[s]>q[3])q[3]=wz[s];if(wy[s]>q[4])q[4]=wy[s];if(wy[s]<q[5])q[5]=wy[s];}ix.push(at[s]);}id++;nv+=ids.length;parts.push([ids,ix,q]);}
  const M=new THREE.BatchedMesh(parts.length,nv,I.length,material);M.sortObjects=false;M.boxes=[];
  for(const[ids,ix,q]of parts){const g=new THREE.BufferGeometry();for(const k in geo.attributes){const a=geo.attributes[k],s=a.itemSize,r=new a.array.constructor(ids.length*s);for(let i=0;i<ids.length;i++)for(let e=0;e<s;e++)r[i*s+e]=a.array[ids[i]*s+e];g.setAttribute(k,new THREE.BufferAttribute(r,s,a.normalized));}g.setIndex(ix);
    const c=new THREE.Vector3((q[0]+q[2])/2,(q[4]+q[5])/2,(q[1]+q[3])/2),r=Math.hypot(q[2]-q[0],q[4]-q[5],q[3]-q[1])/2,inv=matrix.elements[0];g.boundingSphere=new THREE.Sphere(new THREE.Vector3((c.x-matrix.elements[12])/inv,(c.y-matrix.elements[13])/inv,(c.z-matrix.elements[14])/inv),r/inv);g.boundingBox=new THREE.Box3();const i=M.addInstance(M.addGeometry(g));M.boxes.push({i,q,off:false});g.dispose();}
  M.boundingSphere=geo.boundingSphere.clone();M.matrix.copy(matrix);M.matrix.decompose(M.position,M.quaternion,M.scale);M.matrixAutoUpdate=false;M.updateMatrixWorld(true);let ver=-1,res=-1,seen=-99;const slot=count++%PARTS;
  const base=THREE.BatchedMesh.prototype.onBeforeRender;M.onBeforeRender=function(r,s,c,...o){look(c,r.info.render.frame);if(!isEye(c)){const L=M.boxes.filter(b=>b.off);for(const b of L)M.setVisibleAt(b.i,true);base.call(M,r,s,c,...o);for(const b of L)M.setVisibleAt(b.i,false);return;}
    if(ver!==stats.version&&(res!==stats.resets||tick-seen>2||tick%PARTS===slot)){ver=stats.version;res=stats.resets;for(const b of M.boxes){const f=hides(b.q);if(f!==b.off)M.setVisibleAt(b.i,!(b.off=f));}}seen=tick;base.call(M,r,s,c,...o);};
  return M;}
