// Small solid-body physics: every piece of food is a handful of balls held in shape. Good enough for real stacking, tossing and rolling.
import * as THREE from 'three';import {V,clamp,lerp,ss} from './geo.js';import {centre,slice,build,KINDS} from './food.js';
const g=9.2,SUB=4;export const pieces=[];export const conts=[];export const hooks={hit:()=>{},lost:()=>{}};
let nid=1;
// ---- one piece
export class Piece{constructor(D,pos,quat,from){const k=this.k=KINDS[D.id];this.D=D;this.kid=D.id;this.nid=nid++;const c=centre(D);this.vol=c.v;const p=D.p;for(let i=0;i<p.length;i+=3){p[i]-=c.c[0];p[i+1]-=c.c[1];p[i+2]-=c.c[2];}this.off=c.c;
   this.pos=pos.clone();this.q=quat?quat.clone():new THREE.Quaternion();this.pos.add(V(...c.c).applyQuaternion(this.q));
   let x0=9,x1=-9,y0=9,y1=-9,z0=9,z1=-9;for(let i=0;i<p.length;i+=3){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1]);z0=Math.min(z0,p[i+2]);z1=Math.max(z1,p[i+2]);}this.box=[x0,x1,y0,y1,z0,z1];this.dim=[x1-x0,y1-y0,z1-z0];
   this.balls();this.whole=from?from.whole:c.v;this.asleep=0;this.held=false;this.inC=null;this.spinHelp=null;this.sear=from?from.sear.slice():[0,0,0,0,0,0];this.boil=from?from.boil:0;this.temp=from?from.temp:(k.cold?-.8:0);this.melted=from?from.melted:0;this.wet=from?from.wet:0;this.sauce=from?{...from.sauce}:{};this.age=0;this.sx=1;this.sy=1;this.pop=Math.random()*3+1.2;this.touch=0;this.cuts=from?from.cuts+1:0;this.burn=from?from.burn:0;}
  balls(){const[a,b,c]=this.dim,m=Math.min(a,b,c),r=clamp(m*.48,.003,.05),S=[],n=d=>clamp(Math.round((d-2*r)/(1.7*r))+1,1,5);let nx=n(a),ny=n(b),nz=n(c);const mx=this.vol>3e-5?14:this.vol>9e-6?10:6;while(nx*ny*nz>mx){if(nx>=ny&&nx>=nz)nx--;else if(ny>=nz)ny--;else nz--;}const B=this.box,p=this.D.p,at=(i,n,lo,hi)=>n<2?(lo+hi)/2:lerp(lo+r,hi-r,i/(n-1));
    const fit=(x,y,z,R)=>{const l=Math.hypot(x,y,z);if(l<1e-6)return[x,y,z,R];const d=[x/l,y/l,z/l];let h=0;for(let i=0;i<p.length;i+=3){const q=p[i]*d[0]+p[i+1]*d[1]+p[i+2]*d[2];if(q>h)h=q;}const L=clamp(h-R,0,l);return[d[0]*L,d[1]*L,d[2]*L,R];};
    if(nx*ny*nz===1&&this.vol<6e-6){const R=r*.7;for(const e of[[.62,.62,.62],[-.62,-.62,.62],[-.62,.62,-.62],[.62,-.62,-.62],[1,0,0],[0,0,-1]])S.push(fit(e[0]*a,e[1]*b,e[2]*c,R));}else if(nx*ny*nz===1){const R=r*.62;for(const e of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.58,.58,.58],[-.58,-.58,-.58]])S.push(fit(e[0]*a,e[1]*b,e[2]*c,R));}
    else for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++)S.push(fit(at(i,nx,B[0],B[1]),at(j,ny,B[2],B[3]),at(k,nz,B[4],B[5]),r));
    const mm=[0,0,0];for(const s of S)for(let e=0;e<3;e++)mm[e]+=s[e]/S.length;this.cm=mm;this.S=S;this.nb=S.length;this.R=Math.max(...S.map(s=>Math.hypot(s[0],s[1],s[2])+s[3]));
    this.x=new Float32Array(this.nb*3);this.px=new Float32Array(this.nb*3);this.v=new Float32Array(this.nb*3);this.place();}
  // write balls from position and turn
  place(keep=false){const o=V();for(let i=0;i<this.nb;i++){const s=this.S[i];o.set(s[0],s[1],s[2]).applyQuaternion(this.q).add(this.pos);this.x[i*3]=o.x;this.x[i*3+1]=o.y;this.x[i*3+2]=o.z;}if(!keep)this.v.fill(0);this.px.set(this.x);}
  wake(){this.asleep=0;}
  push(vx,vy,vz,wx=0,wy=0,wz=0){this.wake();for(let i=0;i<this.nb;i++){const a=this.x[i*3]-this.pos.x,b=this.x[i*3+1]-this.pos.y,c=this.x[i*3+2]-this.pos.z;this.v[i*3]+=vx+wy*c-wz*b;this.v[i*3+1]+=vy+wz*a-wx*c;this.v[i*3+2]+=vz+wx*b-wy*a;}}
  set(vx,vy,vz,wx=0,wy=0,wz=0){this.v.fill(0);this.push(vx,vy,vz,wx,wy,wz);}
  speed(){let m=0;for(let i=0;i<this.nb*3;i+=3)m=Math.max(m,Math.hypot(this.v[i],this.v[i+1],this.v[i+2]));return m;}
  low(){let m=9;for(let i=0;i<this.nb;i++)m=Math.min(m,this.x[i*3+1]-this.S[i][3]);return m;}}
// ---- containers: round, with a profile height(r). kinds: plate, bowl, pan, pot
export class Round{constructor(kind,o){Object.assign(this,{kind,R:.13,wall:.02,rim:.13,flat:.09,mu:.7,on:true},o);this.pos=V();this.q=new THREE.Quaternion();this.pp=V();this.pq=new THREE.Quaternion();this.inv=new THREE.Quaternion();this.water=-1;this.swirl=0;this.swv=V();}
  set(x,y,z){this.pos.set(x,y,z);this.pp.copy(this.pos);return this;}
  h(r){if(r<this.flat)return this.base;const t=(r-this.flat)/(this.rim-this.flat);return this.base+(this.wall-this.base)*Math.pow(clamp(t),1.6);}}
export const box={board:{on:true,x:-.18,z:.205,w:.33,d:.25,h:.022},ledge:.071,ledgeZ:-.43};
const LP=V(),LQ=V(),NV=V(),TV=V();
function collide(P,i,h){const o=i*3,s=P.S[i],r=s[3];let x=P.x[o],y=P.x[o+1],z=P.x[o+2];
  for(const c of conts){if(!c.on)continue;const dx=x-c.pos.x,dz=z-c.pos.z,rr=Math.hypot(dx,dz);if(rr>c.rim+r+.02||y-r>c.pos.y+c.wall+.05)continue;LP.set(dx,y-c.pos.y,dz).applyQuaternion(c.inv);const q=Math.hypot(LP.x,LP.z);if(LP.y<-.012||q>c.rim+r)continue;
    let nx=0,ny=1,nz=0,d=0;
    if(c.kind==='pot'){if(LP.y<c.wall+r*.6&&q<c.rim){const lim=c.flat-r;if(q>lim){const m=q-lim;if(m<.05||q<c.flat){const ix=-LP.x/q,iz=-LP.z/q;LP.x+=ix*m;LP.z+=iz*m;}}if(LP.y-r<c.base){d=c.base-(LP.y-r);LP.y+=d;}}else continue;}
    else{if(q>c.rim)continue;const H=c.h(q);if(LP.y-r>=H)continue;if(q>c.flat){const e=.002,sl=(c.h(q+e)-H)/e;const l=Math.hypot(sl,1);nx=-sl/l*LP.x/q;nz=-sl/l*LP.z/q;ny=1/l;}d=(H-(LP.y-r))*ny;if(d>.03&&LP.y<H-.02)continue;LP.x+=nx*d;LP.y+=ny*d;LP.z+=nz*d;}
    LQ.copy(LP).applyQuaternion(c.q).add(c.pos);const mx=LQ.x-x,my=LQ.y-y,mz=LQ.z-z;x=LQ.x;y=LQ.y;z=LQ.z;P.inC=c;P.touch=.12;
    // rub against the moving metal
    if(d>0){LP.copy(LQ).sub(c.pos).applyQuaternion(c.inv);TV.copy(LP).applyQuaternion(c.pq).add(c.pp);const cx=(LQ.x-TV.x)/SUB,cy=(LQ.y-TV.y)/SUB,cz=(LQ.z-TV.z)/SUB;let tx=x-P.px[o]-cx,ty=0,tz=z-P.px[o+2]-cz;const l=Math.hypot(tx,tz);if(l>1e-7){const f=Math.min(1,(c.mu*d*2+c.mu*.00006)/l);x-=tx*f;z-=tz*f;}}}
  // flat things
  let H=0,zone=0;const b=box.board;if(b.on&&Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2){H=b.h;zone=1;}else if(z<box.ledgeZ&&z>-.73){H=box.ledge;zone=2;}else if(z<=-.73||z>.62){H=-9;}
  if(y-r<H&&y>H-.045){const d=H-(y-r);y=H+r;if(P.vy<-.35&&P.age>.05)hooks.hit(P,-P.vy,zone);P.touch=.12;P.flat=.12;if(zone===1)P.onB=true;const tx=x-P.px[o],tz=z-P.px[o+2],l=Math.hypot(tx,tz);if(l>1e-7){const f=Math.min(1,(.8*d*2+.00006)/l);x-=tx*f;z-=tz*f;}}
  P.x[o]=x;P.x[o+1]=y;P.x[o+2]=z;}
const Aq=new THREE.Quaternion(),om=V(),cx=V(),cy=V(),cz=V(),ax=V(),ay=V(),az=V(),t0=V();
function match(P){const n=P.nb;let X=0,Y=0,Z=0;for(let i=0;i<n;i++){X+=P.x[i*3];Y+=P.x[i*3+1];Z+=P.x[i*3+2];}X/=n;Y/=n;Z/=n;ax.set(0,0,0);ay.set(0,0,0);az.set(0,0,0);const cm=P.cm;for(let i=0;i<n;i++){const s=P.S[i],a=P.x[i*3]-X,b=P.x[i*3+1]-Y,c=P.x[i*3+2]-Z,u=s[0]-cm[0],v=s[1]-cm[1],w=s[2]-cm[2];ax.x+=a*u;ax.y+=b*u;ax.z+=c*u;ay.x+=a*v;ay.y+=b*v;ay.z+=c*v;az.x+=a*w;az.y+=b*w;az.z+=c*w;}
  for(let k=0;k<3;k++){cx.set(1,0,0).applyQuaternion(P.q);cy.set(0,1,0).applyQuaternion(P.q);cz.set(0,0,1).applyQuaternion(P.q);om.crossVectors(cx,ax).add(t0.crossVectors(cy,ay)).add(t0.crossVectors(cz,az));// one exact step: solve (trace*I - B) w = twist, so long thin pieces spin as freely as round ones
    const bx=ax.x*cx.x+ay.x*cy.x+az.x*cz.x,by=ax.y*cx.y+ay.y*cy.y+az.y*cz.y,bz=ax.z*cx.z+ay.z*cy.z+az.z*cz.z,xy=-.5*(ax.x*cx.y+ay.x*cy.y+az.x*cz.y+ax.y*cx.x+ay.y*cy.x+az.y*cz.x),xz=-.5*(ax.x*cx.z+ay.x*cy.z+az.x*cz.z+ax.z*cx.x+ay.z*cy.x+az.z*cz.x),yz=-.5*(ax.y*cx.z+ay.y*cy.z+az.y*cz.z+ax.z*cx.y+ay.z*cy.y+az.z*cz.y),e=(Math.abs(bx)+Math.abs(by)+Math.abs(bz))*.004+1e-10,a1=by+bz+e,b1=bx+bz+e,c1=bx+by+e;
    const c00=b1*c1-yz*yz,c01=xz*yz-xy*c1,c02=xy*yz-xz*b1,det=a1*c00+xy*c01+xz*c02;if(!(Math.abs(det)>1e-30))break;const X0=om.x,Y0=om.y,Z0=om.z;om.set((c00*X0+c01*Y0+c02*Z0)/det,(c01*X0+(a1*c1-xz*xz)*Y0+(xy*xz-a1*yz)*Z0)/det,(c02*X0+(xy*xz-a1*yz)*Y0+(a1*b1-xy*xy)*Z0)/det);
    const w=om.length();if(w<1e-6)break;Aq.setFromAxisAngle(om.multiplyScalar(1/w),Math.min(w,.9));P.q.premultiply(Aq).normalize();}
  t0.set(cm[0],cm[1],cm[2]).applyQuaternion(P.q);P.pos.set(X-t0.x,Y-t0.y,Z-t0.z);for(let i=0;i<n;i++){const s=P.S[i];t0.set(s[0],s[1],s[2]).applyQuaternion(P.q).add(P.pos);P.x[i*3]=t0.x;P.x[i*3+1]=t0.y;P.x[i*3+2]=t0.z;}}
export function step(dt){dt=Math.min(dt,.034);const h=dt/SUB;for(const c of conts){c.inv.copy(c.q).invert();}
  for(const P of pieces){P.age+=dt;if(P.asleep>.5)P.touch=.12;else{P.touch-=dt;P.inC=null;}}
  for(let s=0;s<SUB;s++){
    for(const P of pieces){if(P.asleep>.5&&!P.held)continue;let vy=0;for(let i=0;i<P.nb;i++)vy+=P.v[i*3+1];P.vy=vy/P.nb;P.px.set(P.x);
      let buoy=0,pot=null;for(const c of conts)if(c.on&&c.water>0&&Math.hypot(P.pos.x-c.pos.x,P.pos.z-c.pos.z)<c.flat&&P.pos.y>c.pos.y-.01&&P.pos.y<c.pos.y+c.wall+.02){pot=c;const top=c.pos.y+c.water;buoy=clamp((top-(P.pos.y-P.R*.6))/(P.R*1.2));}
      for(let i=0;i<P.nb;i++){const o=i*3;if(P.held){P.v[o]*=.90;P.v[o+1]*=.90;P.v[o+2]*=.90;}else P.v[o+1]-=g*h*(P.gk??1);if(buoy>0){const k=P.k.den??.6;P.v[o+1]+=g*h*buoy*Math.min(2.2,1/k)*.98;const dr=Math.exp(-h*5*buoy);const dx=P.x[o]-pot.pos.x,dz=P.x[o+2]-pot.pos.z,w=pot.swirl;P.v[o]=-dz*w+(P.v[o]+dz*w)*dr;P.v[o+2]=dx*w+(P.v[o+2]-dx*w)*dr;P.v[o+1]*=dr;P.v[o+1]+=(Math.random()-.5)*(pot.boil||0)*.5*buoy;P.wet=1;P.inC=pot;P.touch=.2;}
        P.x[o]+=P.v[o]*h;P.x[o+1]+=P.v[o+1]*h;P.x[o+2]+=P.v[o+2]*h;}
      if(P.held&&P.to){const k=1-Math.exp(-h*26);const dx=(P.to.x-P.pos.x)*k,dy=(P.to.y-P.pos.y)*k,dz=(P.to.z-P.pos.z)*k;for(let i=0;i<P.nb;i++){P.x[i*3]+=dx;P.x[i*3+1]+=dy;P.x[i*3+2]+=dz;}}}
    // pieces against pieces
    for(let a=0;a<pieces.length;a++){const A=pieces[a];for(let b=a+1;b<pieces.length;b++){const B=pieces[b];if(A.asleep>.5&&B.asleep>.5)continue;if(A.ghost||B.ghost)continue;const dx=A.pos.x-B.pos.x,dy=A.pos.y-B.pos.y,dz=A.pos.z-B.pos.z,RR=A.R+B.R;if(dx*dx+dy*dy+dz*dz>RR*RR)continue;const wa=A.held?.9:A.asleep>.5?.25:.5,wb=1-wa;let hit=false;
        for(let i=0;i<A.nb;i++){const ra=A.S[i][3],o=i*3;{const x=A.x[o]-B.pos.x,y=A.x[o+1]-B.pos.y,z=A.x[o+2]-B.pos.z,q=ra+B.R;if(x*x+y*y+z*z>q*q)continue;}for(let j=0;j<B.nb;j++){const q=j*3,rs=ra+B.S[j][3];let x=A.x[o]-B.x[q],y=A.x[o+1]-B.x[q+1],z=A.x[o+2]-B.x[q+2];const l2=x*x+y*y+z*z;if(l2>=rs*rs||l2<1e-12)continue;const l=Math.sqrt(l2),d=Math.min(.004,rs-l);x*=d/l;y*=d/l;z*=d/l;const ka=B.held?0:1-wa,kb=A.held?0:wa;const KA=A.held?0:.5,KB=B.held?0:.5;A.x[o]+=x*KA;A.x[o+1]+=y*KA;A.x[o+2]+=z*KA;B.x[q]-=x*KB;B.x[q+1]-=y*KB;B.x[q+2]-=z*KB;hit=true;
            // friction between pieces
            const tx=(A.x[o]-A.px[o])-(B.x[q]-B.px[q]),tz=(A.x[o+2]-A.px[o+2])-(B.x[q+2]-B.px[q+2]),L=Math.hypot(tx,tz);if(L>1e-7){const f=Math.min(1,(.9*d+.00003)/L)*.5;if(!A.held){A.x[o]-=tx*f;A.x[o+2]-=tz*f;}if(!B.held){B.x[q]+=tx*f;B.x[q+2]+=tz*f;}}}}
        if(hit){if(A.asleep>.5&&(B.held||B.fast>.12))A.asleep=0;if(B.asleep>.5&&(A.held||A.fast>.12))B.asleep=0;if(A.inC&&!B.inC)B.inC=A.inC;else if(B.inC&&!A.inC)A.inC=B.inC;A.on=B.nid;}}}
    for(const P of pieces){if(P.asleep>.5&&!P.held)continue;for(let i=0;i<P.nb;i++)collide(P,i,h);match(P);const ih=1/h;for(let i=0;i<P.nb*3;i++)P.v[i]=clamp((P.x[i]-P.px[i])*ih*.9985,-6,6);
      if(P.held)P.onB=false;
      // things on wood do not roll off: turning dies out quickly and the board has a gentle invisible lip
      if(P.flat>0&&!P.held){P.flat-=h;let a=0,b=0,c=0;for(let i=0;i<P.nb;i++){a+=P.v[i*3];b+=P.v[i*3+1];c+=P.v[i*3+2];}a/=P.nb;b/=P.nb;c/=P.nb;const k=.10;for(let i=0;i<P.nb;i++){P.v[i*3]+=(a-P.v[i*3])*k-a*.02;P.v[i*3+1]+=(b-P.v[i*3+1])*k;P.v[i*3+2]+=(c-P.v[i*3+2])*k-c*.02;}}
      if(P.onB&&!P.held&&box.board.on&&P.pos.y<.13){const B=box.board,e=Math.min(.03,P.R*.7),X=clamp(P.pos.x,B.x-B.w/2+e,B.x+B.w/2-e)-P.pos.x,Z=clamp(P.pos.z,B.z-B.d/2+e,B.z+B.d/2-e)-P.pos.z;if(X||Z){P.pos.x+=X;P.pos.z+=Z;for(let i=0;i<P.nb;i++){P.x[i*3]+=X;P.x[i*3+2]+=Z;if(X*P.v[i*3]<0)P.v[i*3]*=.2;if(Z*P.v[i*3+2]<0)P.v[i*3+2]*=.2;}}}}
  }
  for(let i=pieces.length-1;i>=0;i--){const P=pieces[i];const v=P.speed();P.fast=v;if(!P.held){if(v<.035&&P.touch>0&&!(P.inC&&P.inC.busy))P.asleep+=dt;else if(P.asleep<=.5)P.asleep=0;if(P.inC&&P.inC.busy)P.asleep=0;}else P.asleep=0;if(P.pos.y<-.35){hooks.lost(P);continue;}}
  for(const c of conts){c.pp.copy(c.pos);c.pq.copy(c.q);}}
export {V};
