// Draws all food with one draw call and keeps colours in step with cooking.
import * as THREE from 'three';import {uber} from './mat.js';import {V,clamp,lerp,ss,lin,noise} from './geo.js';import {build,slice,KINDS} from './food.js';import {pieces,Piece} from './phys.js';
export const extra=[];let B,mat;const MV=90000,MI=260000,MM=new THREE.Matrix4(),SC=V(),UP=V();
export function initFood(scene){mat=uber({key:'food'});B=new THREE.BatchedMesh(110,MV,MI,mat);B.perObjectFrustumCulled=false;B.sortObjects=false;B.frustumCulled=false;B.castShadow=B.receiveShadow=true;
  // optimize() forgets to start again from zero when no food is left; this one point never leaves
  B.addGeometry(toGeo({p:new Float32Array(3),n:new Float32Array(3),c:new Float32Array(3),m:[0,0,0,0],i:new Uint32Array(3)}));scene.add(B);return B;}
const toGeo=d=>{const g=new THREE.BufferGeometry(),n=d.p.length/3;g.setAttribute('position',new THREE.BufferAttribute(d.p,3));g.setAttribute('normal',new THREE.BufferAttribute(d.n,3));g.setAttribute('color',new THREE.BufferAttribute(d.c,3));const a=new Uint8Array(n*4);for(let i=0;i<n*4;i++)a[i]=clamp(d.m[i])*255;g.setAttribute('aM',new THREE.BufferAttribute(a,4,true));g.setIndex(new THREE.BufferAttribute(d.i,1));return g;};
function show(P){const g=toGeo(P.D);let id;try{id=B.addGeometry(g);}catch{B.optimize();try{id=B.addGeometry(g);}catch{return false;}}g.dispose();try{P.iid=B.addInstance(id);}catch{B.deleteGeometry(id);return false;}P.gid=id;P.c0=P.D.c;P.last=-1;return true;}
function hide(P){if(P.gid!=null){B.deleteInstance(P.iid);B.deleteGeometry(P.gid);P.gid=null;}}
export function spawn(id,x,y,z,q=null){const P=new Piece(build(id),V(x,y,z),q);if(!show(P))return null;pieces.push(P);return P;}
export function remove(P){for(const L of[pieces,extra]){const i=L.indexOf(P);if(i>=0)L.splice(i,1);}hide(P);P.dead=true;}
export function clear(){while(pieces.length)remove(pieces[0]);while(extra.length)remove(extra[0]);}
// take a piece out of the physics (it is carried on a plate or a fork)
export function park(P){const i=pieces.indexOf(P);if(i>=0)pieces.splice(i,1);if(!extra.includes(P))extra.push(P);P.held=false;}
// cut every piece on the board that the plane touches. point p, normal n (world)
export function cutAt(P,p,n,min=1.6e-7){const iq=P.q.clone().invert(),ln=n.clone().applyQuaternion(iq),lp=p.clone().sub(P.pos).applyQuaternion(iq),d=ln.dot(lp);const s=slice(P.D,ln.x,ln.y,ln.z,d);if(!s)return null;const o=V(-P.off[0],-P.off[1],-P.off[2]);const mk=D=>{const q=new Piece(D,P.pos,P.q,P);return q;};const a=mk(s[0]),b=mk(s[1]);if(a.vol<min||b.vol<min)return null;const ex=extra.includes(P);remove(P);for(const q of[a,b]){for(const e of['nm','coat','coatC','grains'])if(P[e]!=null)q[e]=P[e];q.sx=P.sx;q.sy=P.sy;if(show(q))(ex?extra:pieces).push(q);}return[a,b];}
// colour from heat: each side of the piece remembers its own browning
const DIR=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
export function recolour(P){const sum=P.sear.reduce((a,b)=>a+b,0)+P.boil*2+P.burn*4+P.wet+(P.coat||0);if(Math.abs(sum-P.last)<.05)return;P.last=sum;const D=P.D,k=P.k,r=B.getGeometryRangeAt(P.gid);if(!r)return;const C=B.geometry.attributes.color,A=C.array,M=B.geometry.attributes.aM,N=D.p.length/3,b=k.brown,s=P.sear,bo=P.boil,cc=P.coatC;
  for(let i=0;i<N;i++){const nx=D.n[i*3],ny=D.n[i*3+1],nz=D.n[i*3+2];let h=0;for(let q=0;q<6;q++){const e=DIR[q],d=nx*e[0]+ny*e[1]+nz*e[2];if(d>0)h+=d*d*s[q];}const x=D.o[i*3],y=D.o[i*3+1],z=D.o[i*3+2],no=noise(x*150+3,y*150,z*150);h*=.72+.56*no;const t=ss(.05,1,h)*(P.kid==='salmon'?clamp(.35+.95*no):1),dk=ss(1.15,2.1,h+(no-.5)*.4);let R=D.c[i*3],G=D.c[i*3+1],L=D.c[i*3+2];
    if(P.kid==='salmon'){const w=ss(.02,.45,h+bo+(P.core||0)),st=clamp((G-.22)*2.2);R=lerp(R,lerp(.82,.95,st),w*.85);G=lerp(G,lerp(.26,.62,st),w*.85);L=lerp(L,lerp(.13,.42,st),w*.85);}else if(P.kid==='meatball'||P.kid==='octopus'){const w=clamp(bo);R=lerp(R,.42,w*.6);G=lerp(G,.23,w*.6);L=lerp(L,.15,w*.6);}else if(P.kid==='shrimp'){const w=clamp(Math.max(bo*1.4,h*2,(P.core||0)*2)),l=(R+G+L)/3;R=lerp(R,.78+.2*l,w*.85);G=lerp(G,.20+.42*l,w*.85);L=lerp(L,.10+.36*l,w*.85);}else if(P.kid==='onion'){const w=clamp(bo*.8+h*.7);R=lerp(R,.86,w*.7);G=lerp(G,.56,w*.7);L=lerp(L,.25,w*.7);}else if(bo>0){R=lerp(R,R*.9+.03,bo);G=lerp(G,G*.93+.02,bo);}
    R=lerp(R,b[0]*(.8+.4*no),t*.92);G=lerp(G,b[1]*(.75+.5*no),t*.92);L=lerp(L,b[2]*(.75+.5*no),t*.92);R=lerp(R,.012,dk);G=lerp(G,.009,dk);L=lerp(L,.008,dk);if(cc&&P.coat){const w=clamp(P.coat*(.4+.9*ss(-.5,.7,ny+(no-.5))));R=lerp(R,cc[0],w);G=lerp(G,cc[1],w);L=lerp(L,cc[2],w);}
    const o=(r.vertexStart+i)*3;A[o]=R;A[o+1]=G;A[o+2]=L;const m=(r.vertexStart+i)*4;M.array[m]=clamp(lerp(D.m[i*4],.62,dk)*(1-.55*clamp(P.wet))*(cc&&P.coat?.6:1))*255;}
  C.addUpdateRange(r.vertexStart*3,N*3);C.needsUpdate=true;M.addUpdateRange(r.vertexStart*4,N*4);M.needsUpdate=true;}
// jelly: a little spring that answers to every push
const jig=P=>{const v=(P.pos.y-(P.jy??P.pos.y))*60,h=(P.pos.x-(P.jx??P.pos.x))*60;P.jy=P.pos.y;P.jx=P.pos.x;const a=(v-(P.jv||0))*.09+(h-(P.jh||0))*.05;P.jv=v;P.jh=h;P.js=(P.js||0)*.93-(P.ja||0)*.16+clamp(a,-.12,.12);P.ja=clamp((P.ja||0)+P.js,-.34,.34);SC.y*=1+P.ja;SC.x*=1-P.ja*.45;SC.z*=1-P.ja*.45;};
const one=P=>{if(P.gid==null)return;const q=P.squash||0;const k=P.sc??1;SC.set(P.sx*(1+q*.4)*k,P.sy*(1-q)*k,P.sx*(1+q*.4)*k);if(P.k.wobble)jig(P);MM.compose(P.pos,P.q,SC);B.setMatrixAt(P.iid,MM);if(P.squash)P.squash*=.82;};
export function draw(){for(const P of pieces)one(P);for(const P of extra)one(P);}
// which local side points down (for searing) and up
export function sideDown(P,up=false){UP.set(0,up?1:-1,0).applyQuaternion(P.q.clone().invert());const a=[UP.x,-UP.x,UP.y,-UP.y,UP.z,-UP.z];let b=0;for(let i=1;i<6;i++)if(a[i]>a[b])b=i;return b;}
export const batch=()=>B;
