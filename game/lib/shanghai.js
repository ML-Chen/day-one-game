// Shanghai kit: OSM city, hand-modelled Lujiazui landmarks, night facade shader, river, boat, promenade.
// Building footprints and river: (c) OpenStreetMap contributors, ODbL.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const rng=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);

/* ---------- night facade shader ---------- */
// attributes: aW(u,len) metres along wall, aV(v,H) metres up, aB(seed,style,lit,crown), color
// styles: 0 curtain wall, 1 punched stone, 2 ribbon bands, 3 residential, 5 Shanghai Tower, 6 SWFC, 7 Jin Mao, 8 plain roof
export function facadeMaterial({glow=1}={}){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.6,side:THREE.DoubleSide});
  m.userData.glow={value:glow};m.onBeforeCompile=s=>{s.uniforms.uGlow=m.userData.glow;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec2 aW,aV;attribute vec4 aB;varying vec2 vW,vV;varying vec4 vB;varying vec3 vWP;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vW=aW;vV=aV;vB=aB;vWP=(modelMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uGlow;varying vec2 vW,vV;varying vec4 vB;varying vec3 vWP;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float bx(float f,float a,float b,float w){w=max(w,1e-4);return clamp((f-a)/w+.5,0.,1.)*clamp((b-f)/w+.5,0.,1.);}
vec3 tempC(float t){return t<.5?mix(vec3(1.,.55,.22),vec3(1.,.74,.44),t*2.):mix(vec3(1.,.74,.44),vec3(.86,.93,1.),t*2.-1.);}
vec3 fEm;float fGlass;float fFrame;
void facade(){float st=floor(vB.y+.5),sd=vB.x,len=vW.y,H=vV.y;float cw=1.5,fh=4.0;vec4 r=vec4(.05,.95,.1,.9);float rm=2.;
 if(st==1.){cw=3.4;fh=3.8;r=vec4(.24,.76,.22,.82);rm=1.;}else if(st==2.){cw=3.2;fh=4.2;r=vec4(.015,.985,.3,.88);rm=1.;}else if(st==3.){cw=3.6;fh=3.1;r=vec4(.16,.8,.24,.84);rm=1.;}
 else if(st==5.){cw=2.2;fh=4.5;r=vec4(.03,.97,.12,.94);rm=2.;}else if(st==6.){cw=2.6;fh=4.2;r=vec4(.02,.98,.2,.86);rm=2.;}else if(st==7.){cw=1.7;fh=4.;r=vec4(.2,.8,.16,.84);rm=3.;}
 float n=max(1.,floor(len/cw+.5));vec2 g=vec2(vW.x/len*n,vV.x/fh);vec2 c=floor(g),f=fract(g),w=fwidth(g);
 float msk=bx(f.x,r.x,r.y,w.x)*bx(f.y,r.z,r.w,w.y);float avg=(r.y-r.x)*(r.w-r.z);float fade=clamp((max(w.x,w.y*1.)-.45)/.6,0.,1.);msk=mix(msk,avg,fade);
 if(st<3.||st==5.||st==6.){float q0=h31(vec3(c.y,sd*61.,3.));rm=q0<.35?1.:q0<.7?3.:q0<.88?7.:16.;}vec2 rc=vec2(floor((c.x+floor(h31(vec3(c.y,sd*5.,1.))*7.))/rm),c.y);float a=h31(vec3(rc,sd*97.)),fl=h31(vec3(c.y,sd*31.,7.)),bl=h31(vec3(floor(c.x/12.),floor(c.y/5.),sd*13.));
 float lf=vB.z*(.25+.8*fl*fl+.75*bl*bl);if(fl>.955)lf=.92;float mech=step(.5,fract(sd*3.7))*step(fract((c.y+floor(sd*9.))/14.),.08)*step(3.,c.y);if(st<3.)lf*=1.-mech;float lit=step(a,lf);
 float b1=h31(vec3(rc.yx,sd*53.+1.)),b2=h31(vec3(rc,sd*11.+5.)),b3=h31(vec3(c,sd*3.+9.));
 vec3 col=tempC(clamp(sd*.34+b1*.42+(st==3.?-.3:-.10),0.,1.));float br=(.12+1.7*b2*b2*b2)*(.6+.8*b3);if(vV.x<13.&&st<3.){br=1.1;lit=1.;col=vec3(1.,.72,.42);}
 br*=mix(.55+.9*smoothstep(r.z,r.w,f.y),1.,fade); // ceiling lights sit high in each window
 if(st==3.)br*=mix(.5+.8*bx(f.x,.2+.3*b3,.6+.2*b3,w.x*2.),1.,fade);
 float litS=mix(lit,clamp(lf,0.,1.),fade*.75);
 fEm=col*msk*litS*br*1.25;if(st==0.){float fin=mix(bx(fract(g.x/4.),.0,.07,w.x/4.),.07,fade);fEm*=1.-fin;fEm+=vec3(.5,.62,.9)*fin*.10;}fGlass=msk;fFrame=1.-msk;
 if(vB.w>.5&&st<4.){float d=H-vV.x;float ty=fract(sd*7.31);vec3 cc=ty<.58?vec3(1.,.66,.28):ty<.75?vec3(.75,.88,1.):ty<.88?vec3(.35,.6,1.):vec3(1.,.38,.5);
   fEm+=cc*(smoothstep(9.,0.,d)*.8+bx(d,.6,2.4,fwidth(d))*2.2);
   float e=min(vW.x,len-vW.x);if(ty>.6)fEm+=cc*bx(e,-.2,.75,fwidth(e))*1.1*(.45+.55*smoothstep(0.,H,vV.x));
   if(ty<.25||ty>.8){float vs=bx(fract(g.x/6.),.0,.12,w.x/6.);fEm+=cc*vs*(.16+.22*sin(vV.x*.045+sd*40.)*sin(vV.x*.045+sd*40.));}}
 if(st==5.){float lx=vW.x/len;float ln=bx(f.y,.0,.13,w.y);ln=mix(ln,.13,fade);float z=vV.x/H*9.;float zf=fract(z);float ring=smoothstep(.055,.0,abs(zf-.02))+smoothstep(.05,.0,abs(zf-.98))*.6;
   vec3 lc=mix(vec3(.50,.78,1.),vec3(1.,.72,.42),.25+.25*sin(z*1.7+lx*6.283));
   fEm*=.75;fEm+=lc*ln*(.55+.6*smoothstep(.2,1.,vV.x/H))+lc*ring*.5;fEm+=vec3(.9,.95,1.)*smoothstep(.93,1.,vV.x/H)*.9;float nd_=abs(lx-.1671);float wl_=fwidth(lx);fEm+=vec3(.75,.88,1.)*(smoothstep(.012+wl_,.009,nd_)*smoothstep(.004-wl_,.007,nd_)*1.8);fEm*=1.-.55*smoothstep(.006+wl_,.003,nd_);float dg=abs(fract(lx*18.)-.5);fEm+=vec3(.5,.65,1.)*smoothstep(.47,.5,dg)*.22;}
 if(st==6.){float d=H-vV.x;fEm*=.8;fEm+=vec3(.55,.75,1.)*(bx(f.y,.0,.1,w.y)*.28+smoothstep(70.,0.,d)*.42);float e=min(vW.x,len-vW.x);fEm+=vec3(.7,.86,1.)*bx(e,-.2,.9,fwidth(e))*.9;}
 if(st==7.){float d=H-vV.x;fEm*=.9;float rib=mix(bx(f.x,.84,1.,w.x)+bx(f.x,0.,.12,w.x),.28,fade);fEm+=vec3(1.,.66,.3)*(rib*(.12+1.15*exp(-vV.x/9.)+.9*exp(-d/7.))+.55*exp(-d/2.5));}
 if(st==8.){fEm=vec3(0.);fGlass=0.;fFrame=1.;}
 fEm*=uGlow;}`)
    .replace('#include <roughnessmap_fragment>',`facade();float roughnessFactor=mix(.72,.09+.12*h31(vec3(floor(vV.x/4.),floor(vW.x/3.),vB.x*9.)),fGlass);`)
    .replace('#include <metalnessmap_fragment>',`float metalnessFactor=mix(.15,.82,fGlass);`)
    .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 k=diffuseColor.rgb;diffuseColor.rgb=k;}`)
    .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=fEm;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.26,.34)+diffuseColor.rgb*.12,fGlass*.8);`)
    // colour must be settled before lighting: facade() runs in roughness chunk, emissive chunk is before lights
  };
  return m;}

export class Geo{constructor(){this.p=[];this.w=[];this.v=[];this.b=[];this.c=[];this.i=[];}
  quad(a,b,c,d,w0,w1,len,H,B,col,va,vb,vc,vd){const n=this.p.length/3;for(const q of[a,b,c,d])this.p.push(q[0],q[1],q[2]);
    this.w.push(w0,len,w1,len,w1,len,w0,len);this.v.push(va??a[1],H,vb??b[1],H,vc??c[1],H,vd??d[1],H);for(let k=0;k<4;k++){this.b.push(...B);this.c.push(...col);}this.i.push(n,n+1,n+2,n,n+2,n+3);}
  tri(pts,faces,B,col){const n=this.p.length/3;for(const q of pts){this.p.push(...q);this.w.push(0,10);this.v.push(0,10);this.b.push(B[0],8,0,0);this.c.push(...col);}for(const f of faces)this.i.push(n+f[0],n+f[1],n+f[2]);}
  build(mat){const g=new THREE.BufferGeometry();const A=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));A('position',this.p,3);A('aW',this.w,2);A('aV',this.v,2);A('aB',this.b,4);A('color',this.c,3);g.setIndex(this.i);g.computeVertexNormals();
    const m=new THREE.Mesh(g,mat);m.frustumCulled=false;return m;}
  prism(ring,y0,y1,B,col,{vBase=0,roof=true}={}){const N=ring.length;for(let k=0;k<N;k++){const a=ring[k],b=ring[(k+1)%N];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)continue;
      this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],0,L,L,y1-vBase,B,col,y0-vBase,y0-vBase,y1-vBase,y1-vBase);}
    if(roof){const v=ring.map(q=>new THREE.Vector2(q[0],q[1]));const f=THREE.ShapeUtils.triangulateShape(v,[]);this.tri(ring.map(q=>[q[0],y1,q[1]]),f,B,col.map(x=>x*.5));}}
  // loft between rings of equal length
  loft(rings,ys,B,col,H,y0=0,cap=true){const N=rings[0].length;for(let j=0;j<rings.length-1;j++){const A=rings[j],C=rings[j+1];let per=0;const L=[];for(let k=0;k<N;k++){const a=A[k],b=A[(k+1)%N];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);L.push(l);per+=l;}
      let u=0;for(let k=0;k<N;k++){const n=(k+1)%N;const u1=u+L[k];this.quad([A[k][0],ys[j],A[k][1]],[A[n][0],ys[j],A[n][1]],[C[n][0],ys[j+1],C[n][1]],[C[k][0],ys[j+1],C[k][1]],u,u1,per,H,B,col,ys[j]-y0,ys[j]-y0,ys[j+1]-y0,ys[j+1]-y0);u=u1;}}
    if(cap){const R=rings.at(-1);const f=THREE.ShapeUtils.triangulateShape(R.map(q=>new THREE.Vector2(q[0],q[1])),[]);this.tri(R.map(q=>[q[0],ys.at(-1),q[1]]),f,B,col.map(x=>x*.5));}}
}
const G0=4.5; // Pudong ground level above river

export async function buildCity(ctx,mat){
  const D=await (await fetch('/lib/sh_city.json')).json();const g=new Geo(),R=rng(5);
  const tints=[[.42,.46,.52],[.5,.48,.45],[.36,.42,.5],[.55,.5,.44],[.4,.4,.44]];
  for(const b of D.b){const ring=[];for(let i=0;i<b.p.length;i+=2)ring.push([b.p[i],b.p[i+1]]);const sd=R();let col=tints[Math.floor(R()*5)];
    if(b.n==='Hopson International Tower')b.h=158;if(b.n==='Aurora Plaza'||b.c==='#CFB53B')col=[.75,.55,.22];
    const lit=b.s===3?.42:.28+.3*R();const crown=b.h>95&&R()<.72?1:(b.h>30&&b.h<95&&R()<.25?1:0);
    const B=[sd,b.s,lit,crown];const y0=G0+b.m,y1=G0+b.h;g.prism(ring,y0,y1,B,col,{vBase:G0});
    // roof plant, parapets and masts break up the flat tops
    if(b.h>60){let cx=0,cz=0;ring.forEach(q=>{cx+=q[0];cz+=q[1]});cx/=ring.length;cz/=ring.length;const k=.45+.25*R();const r2=ring.map(q=>[cx+(q[0]-cx)*k,cz+(q[1]-cz)*k]);g.prism(r2,y1,y1+5+7*R(),[sd,R()<.5?2:0,.5,0],col,{vBase:y1});
      if(R()<.35){const h=15+30*R();g.prism([[cx-.5,cz-.5],[cx+.5,cz-.5],[cx+.5,cz+.5],[cx-.5,cz+.5]],y1,y1+h,[sd,8,0,0],[.5,.5,.55]);}}
  }
  // far haze ring of generic towers so the horizon never ends in empty ground
  for(let i=0;i<900;i++){const a=(R()-.5)*2.6,d=2300+R()*4200;const x=d*Math.cos(a),z=d*Math.sin(a);if(z<-700&&x<2600)continue;const w=18+R()*26,l=18+R()*30,h=R()<.12?120+R()*110:35+R()*75;const c=Math.cos(R()*3),s=Math.sin(R()*3);
    const ring=[[-w,-l],[w,-l],[w,l],[-w,l]].map(q=>[x+(q[0]*c-q[1]*s)/2,z+(q[0]*s+q[1]*c)/2]);g.prism(ring,G0,G0+h,[R(),R()<.6?3:1,.4,0],tints[i%5],{vBase:G0});}
  const mesh=g.build(mat);ctx.scene.add(mesh);
  // land with river cut out, quay wall
  const riv=D.river;const shp=new THREE.Shape([[-3000,-3000],[9000,-3000],[9000,4000],[-3000,4000]].map(q=>new THREE.Vector2(...q)));const hole=riv.slice(0,-1).map(q=>new THREE.Vector2(...q));shp.holes.push(new THREE.Path(hole));
  const lg=new THREE.ShapeGeometry(shp);lg.rotateX(Math.PI/2);const idx=lg.index.array;for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t;}lg.computeVertexNormals();
  const land=new THREE.Mesh(lg,new THREE.MeshStandardMaterial({color:0x2a2c2c,roughness:.95,side:THREE.DoubleSide,emissive:0x2a1a0c,emissiveIntensity:.35}));land.position.y=G0-.05;land.name='land';ctx.scene.add(land);
  const q=new Geo();for(let i=0;i<riv.length-1;i++){const a=riv[i],b=riv[i+1];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.2)continue;q.quad([a[0],-1,a[1]],[b[0],-1,b[1]],[b[0],G0+.9,b[1]],[a[0],G0+.9,a[1]],0,L,L,6,[0,8,0,0],[.34,.33,.31]);}
  ctx.scene.add(q.build(mat));
  {const e=new Geo();for(let i=0;i<riv.length-1;i++){const a=riv[i],b=riv[i+1];if(Math.min(a[0],b[0])<250)continue;const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.2)continue;e.quad([a[0],G0-.1,a[1]],[b[0],G0-.1,b[1]],[b[0],G0+.45,b[1]],[a[0],G0+.45,a[1]],0,L,L,6,[0,8,0,0],[1,1,1]);}const m=e.build(new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.95,.5),side:2}));m.material.polygonOffset=true;m.material.polygonOffsetFactor=-2;m.material.polygonOffsetUnits=-2;ctx.scene.add(m);}
  return {D,land};
}

/* ---------- landmarks ---------- */
export function shanghaiTower(g,cx=1279,cz=431){
  // rounded triangle, 120 deg twist, 55% taper, one V notch that spirals to the open crown
  const N=108,H=632,rings=[],ys=[];const base=-2.913;const sec=t=>{const k=Math.pow(1-.45*t,1)*1.0,tw=base-t*2.094,o=[];for(let i=0;i<N;i++){const a=i/N*2*Math.PI;let r=43*(1+.115*Math.cos(3*a))*(1-.028*Math.cos(6*a));const d=Math.atan2(Math.sin(a-1.05),Math.cos(a-1.05));r-=6.2*Math.exp(-d*d/.0042);o.push([cx+k*r*Math.cos(a+tw),cz+k*r*Math.sin(a+tw)]);}return o;};
  const S=140;for(let j=0;j<=S;j++){const t=j/S;rings.push(sec(t));ys.push(G0+t*580);}
  g.loft(rings,ys,[.37,5,.42,0],[.5,.58,.68],H,G0,true);
  // spiral parapet: height rises around the plan from 580 to 632
  const R=sec(1);let per=0;const L=R.map((a,k)=>{const b=R[(k+1)%N];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);per+=l;return l;});let u=0;const st=Math.round((1.05)/(2*Math.PI)*N);
  for(let k=0;k<N;k++){const i=(st+k)%N,n=(i+1)%N;const h=q=>580+52*Math.pow(q/N,1.15);const a=R[i],b=R[n];g.quad([a[0],G0+580,a[1]],[b[0],G0+580,b[1]],[b[0],G0+h(k+1),b[1]],[a[0],G0+h(k),a[1]],u,u+L[i],per,H,[.37,5,.0,0],[.5,.58,.68],580,580,h(k+1),h(k));u+=L[i];}
}
export function swfc(g){
  const c=[1450.5,324],d1=[.65,-.76],d2=[.76,.65]; // d1 = ridge direction NE-SW, d2 = normal to broad faces
  const hr=41,H=492;const sec=(y,rr=hr,off=0)=>{const t=y/H;const e=THREE.MathUtils.lerp(41,7.5,Math.pow(t,1.55)); // half thickness across ridge
    const P=(a,b)=>[c[0]+d1[0]*a+d2[0]*b,c[1]+d1[1]*a+d2[1]*b];const w=Math.max(0,hr-e);return[P(hr-.01,-.01),P(hr-.01,.01),P(w,e),P(-w,e),P(-hr+.01,.01),P(-hr+.01,-.01),P(-w,-e),P(w,-e)];};
  const B=[.62,6,.45,0],col=[.5,.6,.72];const ys=[],r=[];for(let y=0;y<=425;y+=17){ys.push(G0+y);r.push(sec(y));}g.loft(r,ys,B,col,H,G0,true);
  // aperture: trapezoid wider at top. two posts + bridge
  const P=(a,b)=>[c[0]+d1[0]*a+d2[0]*b,c[1]+d1[1]*a+d2[1]*b];const T=y=>THREE.MathUtils.lerp(41,7.5,Math.pow(y/H,1.55));
  for(const s of[1,-1]){const R=[],Y=[];for(const y of[425,440,455,470,478]){const e=T(y);const inner=THREE.MathUtils.lerp(21,27.5,(y-425)/53);const o=Math.max(hr-e*.55,inner+2);R.push([P(s*inner,-e),P(s*o,-e),P(s*(hr),-e*.35),P(s*hr,e*.35),P(s*o,e),P(s*inner,e)]);Y.push(G0+y);}g.loft(R,Y,[.62,6,.3,0],col,H,G0,false);}
  const R=[],Y=[];for(const y of[477,484,492]){const e=T(y);R.push([P(hr,-e*.4),P(hr,e*.4),P(hr-5,e),P(-hr+5,e),P(-hr,e*.4),P(-hr,-e*.4),P(-hr+5,-e),P(hr-5,-e)]);Y.push(G0+y);}g.loft(R,Y,[.62,6,.8,0],col,H,G0,true);
  g.prism([P(-hr,-9),P(hr,-9),P(hr,9),P(-hr,9)].map(q=>q),G0+476.6,G0+477,[.62,8,0,0],[.6,.7,.8]);
}
export function jinMao(g,glowPts,cx=1294,cz=249){
  const seg=[62,56,49,43,37,30,24,18,13];let y=0,k=1;const B=[.21,7,.42,0],col=[.66,.6,.5];
  // stepped-corner cruciform plan
  const plan=(s,fl=1)=>{const a=26.5*s*fl,b=19.5*s*fl,c=13*s*fl;const q=[[c,-a],[c+2*s,-a+3*s],[b,-b],[a-3*s,-c-2*s],[a,-c]];const o=[];for(let i=0;i<4;i++){const an=i*Math.PI/2;for(const p of q)o.push([p[0]*Math.cos(an)-p[1]*Math.sin(an)+cx,p[0]*Math.sin(an)+p[1]*Math.cos(an)+cz]);}return o;};
  for(let i=0;i<seg.length;i++){const h=seg[i],y1=y+h;const rs=[plan(k),plan(k*.985),plan(k*.985),plan(k*1.03)];g.loft(rs,[G0+y,G0+y+h*.12,G0+y1-3.5,G0+y1],B.slice(),col,h,G0+y,true);
    for(let a=0;a<4;a++)glowPts.push([cx+Math.cos(a*Math.PI/2)*26*k,G0+y1+1,cz+Math.sin(a*Math.PI/2)*26*k,0]);y=y1;k*=(i<4?.955:.925);}
  // crown petals and spire
  for(let i=0;i<7;i++){const h=9.2-i*.7,s=k*(.86-i*.115);g.loft([plan(s*.9),plan(s*.86),plan(s*1.08)],[G0+y,G0+y+h*.6,G0+y+h],[.21,7,.7,0],[.8,.72,.58],h,G0+y,true);y+=h;}
  g.loft([1.5,1.1,.35].map(r=>[[cx-r,cz-r],[cx+r,cz-r],[cx+r,cz+r],[cx-r,cz+r]]),[G0+y,G0+y+12,G0+421],[.2,8,0,0],[.9,.8,.6],40,0,false);
}
export function orientalPearl(scene,cx=713,cz=-262){
  const G=new THREE.Group();G.position.set(cx,G0,cz);scene.add(G);
  const shader=(style,c1,c2,I)=>{const m=new THREE.MeshStandardMaterial({color:style?0xb8b4bc:0x7a2a48,roughness:style?.5:.22,metalness:style?.3:.6});m.customProgramCacheKey=()=>'pearl'+style;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{c1:{value:new THREE.Color(c1)},c2:{value:new THREE.Color(c2)},uI:{value:I}});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vU;varying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvU=uv;vP=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vU;varying vec3 vP;uniform vec3 c1,c2;uniform float uI;').replace('#include <emissivemap_fragment>',style?
        `{float t=vP.y;float ln=smoothstep(.7,.95,abs(sin(t*.55)));totalEmissiveRadiance+=mix(c1,c2,.5+.5*sin(t*.03))*uI*(.16+.5*ln);}`:
        `{vec2 g=vec2(vU.x*72.,vU.y*36.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;vec2 w=fwidth(g);float r=length(f*vec2(sin(vU.y*3.14159)*1.+.05,1.));float d=mix(1.-smoothstep(.2,.2+.7*max(w.x,w.y)+.08,r),.2,clamp(max(w.x,w.y)-.5,0.,1.));float lat=vU.y;float wv=.5+.5*sin(lat*9.+vU.x*12.566);
         vec3 c=mix(c1,c2,wv);float band=smoothstep(.03,.0,abs(lat-.5))+.5*smoothstep(.02,.0,abs(lat-.62))+.5*smoothstep(.02,.0,abs(lat-.38));totalEmissiveRadiance+=c*uI*(d*1.6+.13)+vec3(1.,.78,.5)*band*1.3;}`);};return m;};
  const sph=shader(0,0xff2f7a,0x8a3cff,.9),sph2=shader(0,0xff3a58,0xff5fb0,.9),col=shader(1,0x6a4cff,0xff4fa8,.8),small=shader(0,0x4c7dff,0xb04cff,.9);
  const S=(r,y,m,x=0,z=0)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,64,40),m);o.position.set(x,y,z);G.add(o);return o;};
  const cyl=(r0,r1,a,b,m)=>{const d=b.clone().sub(a),L=d.length();const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,L,28,1),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());G.add(o);return o;};
  S(25,93,sph);S(22.5,272.5,sph2);S(8,346,small);
  for(let i=0;i<3;i++){const a=i*2.0944+.35;const c=Math.cos(a),s=Math.sin(a);cyl(4.5,4.5,V3(c*9.5,0,s*9.5),V3(c*9.5,285,s*9.5),col); // three main columns
    const b=a+1.047;cyl(3.6,3.5,V3(Math.cos(b)*50,0,Math.sin(b)*50),V3(Math.cos(b)*14,96,Math.sin(b)*14),col);S(6.5,2,small,Math.cos(b)*50,Math.sin(b)*50);}
  for(const y of[143,163.5,184,205,226])for(let i=0;i<1;i++){S(7.6,y,small);}
  const steel=shader(1,0xffc27a,0xff6fa8,1.0);cyl(6.5,5.5,V3(0,285,0),V3(0,340,0),steel);cyl(3.2,2.4,V3(0,352,0),V3(0,380,0),steel);cyl(1.9,1.4,V3(0,380,0),V3(0,415,0),steel);cyl(1,.5,V3(0,415,0),V3(0,468,0),steel);
  // podium disc
  const pm=new THREE.MeshStandardMaterial({color:0x999088,emissive:0xffa860,emissiveIntensity:.35,roughness:.6});const pd=new THREE.Mesh(new THREE.CylinderGeometry(58,64,9,60),pm);pd.position.y=4.5;G.add(pd);const pd2=new THREE.Mesh(new THREE.CylinderGeometry(33,42,8,60),pm);pd2.position.y=13;G.add(pd2);
  return G;}
export function conventionGlobes(scene,mat){
  const m=new THREE.MeshStandardMaterial({color:0x2a4a66,roughness:.15,metalness:.8});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vU;').replace('#include <begin_vertex>','#include <begin_vertex>\nvU=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vU;').replace('#include <emissivemap_fragment>',`{vec2 g=vU*vec2(24.,14.);vec2 w=fwidth(g);vec2 f=abs(fract(g)-.5);float l=smoothstep(.5-.05-w.x,.5,f.x)+smoothstep(.5-.05-w.y,.5,f.y);float k=.5+.5*sin(vU.x*31.)*sin(vU.y*17.+vU.x*9.);totalEmissiveRadiance+=vec3(.3,.62,1.)*l*.8+vec3(1.,.75,.4)*smoothstep(.55,.75,k)*.35;}`);};
  for(const[r,x,z]of[[24,452,-300],[19,520,-190]]){const o=new THREE.Mesh(new THREE.SphereGeometry(r,48,30),m);o.position.set(x,G0+r*.72,z);scene.add(o);}
}

/* ---------- river: mirrored render sampled along physically perturbed rays ---------- */
export function makeRiver(ctx,{size=[9000,7000],center=[2200,0],res=1536,taps=28,rough=1,body=[.010,.020,.026],gain=1,stretch=1,lodB=1,vib=1}={}){
  const {scene,renderer}=ctx;const rt=new THREE.WebGLRenderTarget(res,Math.round(res*.75),{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const u={ppr:{value:res*.75/1.29},str:{value:stretch},lodB:{value:lodB},vib:{value:vib},tR:{value:rt.texture},vp:{value:new THREE.Matrix4()},cam:{value:new THREE.Vector3()},time:{value:0},rough:{value:rough},body:{value:new THREE.Color(...body)},gain:{value:gain}};
  const mat=new THREE.ShaderMaterial({uniforms:u,vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
   fragmentShader:`uniform sampler2D tR;uniform mat4 vp;uniform vec3 cam,body;uniform float time,rough,gain,ppr,str,lodB,vib;varying vec3 wp;
   float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);float a=h(i),b=h(i+vec2(1,0)),c=h(i+vec2(0,1)),d=h(i+1.);return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
   void main(){vec2 P=wp.xz;vec3 V=wp-cam;float L=length(V);V/=L;vec2 fx=dFdx(P),fy=dFdy(P);float fp=max(length(fx),length(fy));
    vec2 s=vec2(0.);float var=0.;float wl=26.;vec2 q=P;mat2 R=mat2(.8,.6,-.6,.8);mat2 A=mat2(1.);
    for(int i=0;i<7;i++){float am=(i<2?.018:(i<5?.05:.036))*rough;vec2 st=vec2(1.,1.55);vec2 pp=(A*q)*st/wl+time*(.25+float(i)*.2)*vec2(.6,.3)+float(i)*17.3;vec3 n=nd(pp);float k=smoothstep(.34,.07,fp/wl);s+=transpose(A)*(n.yz*st)*am*.55*k;var+=am*am*(1.-k*k)*.55;A=R*A;wl*=.48;}
    float gust=.6+.8*nd(P*.006+3.).x;s*=gust;float sg=sqrt(var+.00025)*gust;
    float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 acc=vec3(0.);float ws=0.;float lod=clamp(log2(4.*sg*ppr/float(${taps}))+lodB,0.,5.);
    for(int i=0;i<${taps};i++){float a=(float(i)+ph)*2.39996;float r=sqrt(-2.*log(1.-(float(i)+.5)/${taps}.*.985));vec2 o=vec2(cos(a),sin(a))*r*sg;vec3 n=normalize(vec3(-(s.x+o.x),1.,-(s.y+o.y)));float c=dot(n,-V);if(c<.004)c=.004;vec3 d=reflect(V,n);d.y=abs(d.y)*str+.0015;float F=.02+.98*pow(1.-c,5.);
      vec4 cp=vp*vec4(d,0.);vec2 uv=clamp(cp.xy/cp.w*.5+.5,.002,.998);vec3 rc=min(textureLod(tR,uv,lod).rgb,vec3(5.));acc+=rc*F*gain+body*(1.-F);ws+=1.;}
    acc/=ws;float lm=dot(acc,vec3(.3,.5,.2));acc=max(mix(vec3(lm),acc,vib),0.);acc*=mix(1.,smoothstep(0.,.55,lm)*1.35+.42,step(1.01,vib));gl_FragColor=vec4(acc,1.);}`});
  const g=new THREE.PlaneGeometry(size[0],size[1],1,1);g.rotateX(-Math.PI/2);const mesh=new THREE.Mesh(g,mat);mesh.position.set(center[0],0,center[1]);mesh.frustumCulled=false;scene.add(mesh);
  const render=(camera,t=0,hide=[])=>{camera.updateMatrixWorld();const p=new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),d=camera.getWorldDirection(new THREE.Vector3());d.y=0;d.normalize();
    const rc=new THREE.PerspectiveCamera(74,4/3,1,12000);rc.setViewOffset(1,1,0,-.42,1,1);rc.position.set(p.x,-p.y,p.z);rc.lookAt(p.x+d.x,-p.y,p.z+d.z);rc.updateMatrixWorld();
    const old=renderer.clippingPlanes;renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),-.02)];mesh.visible=false;hide.forEach(o=>o.visible=false);
    renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,rc);renderer.setRenderTarget(null);renderer.clippingPlanes=old;mesh.visible=true;hide.forEach(o=>o.visible=true);
    const rot=rc.matrixWorldInverse.clone();rot.setPosition(0,0,0);u.vp.value.multiplyMatrices(rc.projectionMatrix,rot);u.cam.value.copy(p);u.time.value=t;};
  return {mesh,mat,render,rt};}

/* ---------- small lights as camera-facing round points in world units ---------- */
export function lightDots(scene,pts,{size=1.6,I=4}={}){ // pts [x,y,z,colorHex]
  const g=new THREE.IcosahedronGeometry(1,1),m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:0xffffff}),pts.length);const M=new THREE.Matrix4(),C=new THREE.Color();pts.forEach((p,i)=>{const s=(p[4]??1)*size*.5;M.makeScale(s,s,s).setPosition(p[0],p[1],p[2]);m.setMatrixAt(i,M);m.setColorAt(i,C.set(p[3]||0xffc27a).multiplyScalar(I));});m.frustumCulled=false;scene.add(m);return m;}

/* ---------- sightseeing boat ---------- */
export function cruiseBoat({len=52,accent=0xffb45a}={}){const G=new THREE.Group();const white=new THREE.MeshStandardMaterial({color:0xe9e4da,roughness:.45}),dark=new THREE.MeshStandardMaterial({color:0x7c1f1c,roughness:.5});
  const W=11;const hs=(w,l,bow)=>{const s=new THREE.Shape();s.moveTo(-l/2,-w/2);s.lineTo(l/2-bow,-w/2);s.quadraticCurveTo(l/2-bow*.25,-w/2*.75,l/2,0);s.quadraticCurveTo(l/2-bow*.25,w/2*.75,l/2-bow,w/2);s.lineTo(-l/2,w/2);s.quadraticCurveTo(-l/2-1.5,0,-l/2,-w/2);return s;};
  const slab=(w,l,bow,y,h,m,x=0)=>{const g=new THREE.ExtrudeGeometry(hs(w,l,bow),{depth:h,bevelEnabled:false,curveSegments:16});g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.position.set(x,y,0);G.add(o);return o;};
  slab(W*.9,len*.96,13,-.5,1.4,dark);slab(W,len,15,.9,1.3,white);
  const win=new THREE.MeshStandardMaterial({color:0x222222,roughness:.2});win.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vN2;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN2=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vN2;').replace('#include <emissivemap_fragment>',`{float u=abs(vN2.z)>.5?vP.x:vP.z;float f=fract(u/2.2);float w=fwidth(u/2.2);float m=smoothstep(.06,.06+w+.01,f)*smoothstep(.94,.94-w-.01,f);float y=vP.y;float r=fract(sin(floor(u/2.2)*17.7)*431.);float ppl=smoothstep(.0,.25,abs(fract(u/1.1+r)-.5)-.12+max(0.,(y-1.35))*2.);totalEmissiveRadiance+=vec3(1.,.56,.24)*m*(.42+.42*r)*(.55+.4*y/2.2)*mix(.25,1.,ppl);}`);};
  const deck=(w,l,bow,y,h,x)=>{const o=slab(w,l,bow,y,h,win,x);slab(w+1.2,l+1.6,bow,y+h,.28,white,x);const pts=hs(w+1.3,l+1.7,bow).getPoints(24).map(p=>V3(p.x+x,y+h+.16,-p.y));const c=new THREE.CatmullRomCurve3(pts,true);G.add(new THREE.Mesh(new THREE.TubeGeometry(c,240,.17,6,true),new THREE.MeshBasicMaterial({color:new THREE.Color(accent).multiplyScalar(4)})));return o;};
  deck(W*.9,len*.84,9,2.2,2.6,-1.2);deck(W*.82,len*.68,8,5.1,2.5,-2.6);
  slab(W*.8,len*.6,7,7.95,.2,white,-3);// open top deck with rail and canopy
  for(let i=0;i<14;i++)for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.7,6),white);p.position.set(-len*.3+i*2-1.5,9.3,s*W*.36);G.add(p);}
  const sh=new THREE.Shape();sh.moveTo(-len*.32,0);sh.quadraticCurveTo(-len*.1,1.7,len*.06,.9);sh.quadraticCurveTo(len*.16,.55,len*.22,1.5);sh.lineTo(len*.2,1.1);sh.quadraticCurveTo(len*.12,.2,len*.05,.55);sh.quadraticCurveTo(-len*.1,1.35,-len*.32,-.3);
  const rg=new THREE.ExtrudeGeometry(sh,{depth:W*.84,bevelEnabled:false,curveSegments:20});const ro=new THREE.Mesh(rg,new THREE.MeshStandardMaterial({color:0xc9362e,roughness:.4,emissive:0xff5a2a,emissiveIntensity:.35}));ro.position.set(-1,10.2,-W*.42);G.add(ro);
  const pts=[];const R=rng(9);for(let i=0;i<34;i++)pts.push([-len*.3+i*.78,10.2+R()*.5,(i%2?1:-1)*W*.34,[0xffd08a,0xff7a5a,0xffe2b0][i%3],.35]);lightDots(G,pts,{size:1,I:5});
  // people on the top deck
  const pm=new THREE.MeshStandardMaterial({color:0x30343c,roughness:.9});for(let i=0;i<20;i++){const p=new THREE.Mesh(new THREE.CapsuleGeometry(.24,1,4,8),pm);p.position.set(-len*.32+R()*len*.5,8.9,(R()<.6?1:-1)*(W*.3+R()*.6));G.add(p);}
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.1,.16,5,8),white);mast.position.set(len*.2,10.5,0);G.add(mast);lightDots(G,[[len*.2,13.2,0,0xffffff,.6],[len*.42,3.4,-2,0x33ff66,.5]],{size:1,I:8});
  return G;}
export {Geo as Geo2};

/* ---------- east-bank waterfront: trees with uplights, lamps, park glow ---------- */
export function eastBank(scene,D){const R=rng(21);const riv=D.river,lamps=[],trees=[];
  for(let i=0;i<riv.length-1;i++){const a=riv[i],b=riv[i+1];if(Math.min(a[0],b[0])<270||a[1]<-420||a[1]>700)continue;const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;const sgn=(nx*1>0)?1:-1;
    for(let t=0;t<L;t+=15)lamps.push([a[0]+(b[0]-a[0])*t/L+nx*sgn*3,G0+5,a[1]+(b[1]-a[1])*t/L+nz*sgn*3,0xffc88a,1]);
    for(let t=0;t<L;t+=5.5){const k=8+R()*34;trees.push([a[0]+(b[0]-a[0])*t/L+nx*sgn*k,a[1]+(b[1]-a[1])*t/L+nz*sgn*k,4+R()*5]);if(R()<.22)lamps.push([trees.at(-1)[0]-2,G0+1.2,trees.at(-1)[1],[0xffb070,0x9affc0,0xffd9a0][Math.floor(R()*3)],.8]);}}
  const g=new THREE.SphereGeometry(1,40,26);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=1+.16*Math.sin(x*7+y*5)*Math.sin(z*8+y*3)+.09*Math.sin(x*17+z*13)*Math.sin(y*19+x*5)+.05*Math.sin(z*31+y*23)*Math.sin(x*29);p.setXYZ(i,x*k,y*k*.85,z*k);}g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({color:0x35452c,roughness:1});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vN2;varying float vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvN2=normal;vS=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vN2;varying float vS;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=mix(vec3(.5,.28,.10),vec3(.20,.30,.10),step(.7,vS))*max(0.,-vN2.y*.7+.35)*(.1+.8*vS*vS);');};
  const n=trees.length*3,im=new THREE.InstancedMesh(g,m,n),M=new THREE.Matrix4(),q=new THREE.Quaternion();trees.forEach((t,i)=>{for(let k=0;k<3;k++){const s=t[2]*(.42+.2*R());M.compose(new THREE.Vector3(t[0]+(R()-.5)*t[2]*.7,G0+t[2]*(.55+.3*R()),t[1]+(R()-.5)*t[2]*.7),q.setFromAxisAngle(new THREE.Vector3(0,1,0),R()*6),new THREE.Vector3(s,s,s));im.setMatrixAt(i*3+k,M);}});im.frustumCulled=false;scene.add(im);
  lightDots(scene,lamps,{size:1.25,I:5});}

/* ---------- Bund promenade. local frame: rail along Z at x=0, river side +x, walk level y=0 ---------- */
export async function promenade(ctx,{from=-140,to=60}={}){const G=new THREE.Group();const {pbr}=ctx;const L=to-from,mid=(from+to)/2;
  const uvScale=(geo,s)=>{const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));const a=ay>.6?[p.getX(i),p.getZ(i)]:ax>.6?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)];u.setXY(i,a[0]*s,a[1]*s);}return geo;};
  const pave=await pbr('large_grey_tiles',1,{color:0xb8b0a8});pave.roughness=.62;const fl=new THREE.Mesh(uvScale(new THREE.BoxGeometry(40,.3,L),.42),pave);fl.position.set(-20,-.15,mid);fl.receiveShadow=true;G.add(fl);
  const gran=await pbr('granite_tile',1,{color:0xc9c1b8});const pol=new THREE.MeshPhysicalMaterial({color:0x8f867d,roughness:.28,metalness:0,clearcoat:.4,clearcoatRoughness:.2});
  const box=(w,h,l,x,y,z,m,s=.6)=>{const o=new THREE.Mesh(uvScale(new THREE.BoxGeometry(w,h,l),s),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;G.add(o);return o;};
  box(.62,.34,L,-.02,.17,mid,gran);box(.7,.07,L,-.02,.375,mid,pol);box(1.2,8,L,.62,-3.72,mid,new THREE.MeshStandardMaterial({color:0x8a857d,roughness:.85})); // kerb + quay face
  const metal=new THREE.MeshStandardMaterial({color:0x3b3633,roughness:.42,metalness:.6});const brass=new THREE.MeshStandardMaterial({color:0x9a8468,roughness:.36,metalness:.85});
  const rail=(r,y,m,x=0)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,16),m);o.rotation.x=Math.PI/2;o.position.set(x,y,mid);o.castShadow=true;G.add(o);};rail(.045,1.17,brass);rail(.02,1.03,metal);rail(.02,.52,metal);
  const N=Math.floor(L/2.4),post=mergeGeometries([new THREE.BoxGeometry(.16,.78,.16).translate(0,.78,0).toNonIndexed(),new THREE.BoxGeometry(.21,.05,.21).translate(0,1.19,0).toNonIndexed(),new THREE.BoxGeometry(.2,.08,.2).translate(0,.45,0).toNonIndexed(),new THREE.SphereGeometry(.075,16,12).translate(0,1.27,0).toNonIndexed()]);
  const pi=new THREE.InstancedMesh(post,metal,N+1),M=new THREE.Matrix4();for(let i=0;i<=N;i++){M.setPosition(0,0,from+i*2.4);pi.setMatrixAt(i,M);}pi.castShadow=true;pi.frustumCulled=false;G.add(pi);
  const bars=[],B=Math.floor(L/.16);const bg=new THREE.CylinderGeometry(.0095,.0095,.51,6);const bi=new THREE.InstancedMesh(bg,metal,B);for(let i=0;i<B;i++){M.makeTranslation(0,.775,from+i*.16+.08);bi.setMatrixAt(i,M);}bi.frustumCulled=false;bi.castShadow=true;G.add(bi);
  // ring ornament in the middle of each bay
  const ri=new THREE.InstancedMesh(new THREE.TorusGeometry(.17,.013,8,32).rotateY(Math.PI/2),brass,N);for(let i=0;i<N;i++){M.makeTranslation(0,.775,from+i*2.4+1.2);ri.setMatrixAt(i,M);}ri.frustumCulled=false;G.add(ri);
  return {G,box,uvScale,metal,brass,gran,pol};}
export function lampPost({h=4.6,I=1}={}){const G=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0x3a423e,roughness:.45,metalness:.45});
  const pr=[[.24,0],[.24,.12],[.19,.16],[.17,.5],[.2,.55],[.13,.62],[.085,.9],[.07,1.2],[.085,1.24],[.06,1.3],[.048,h-.5],[.075,h-.46],[.05,h-.4],[.045,h],[.0,h+.02]].map(p=>new THREE.Vector2(...p));const p=new THREE.Mesh(new THREE.LatheGeometry(pr,24),m);p.castShadow=true;G.add(p);
  const gl=new THREE.MeshBasicMaterial({color:new THREE.Color(1,.66,.34).multiplyScalar(1.7*I)});const globe=(x,y,z,r)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),gl);o.position.set(x,y,z);G.add(o);const c=new THREE.Mesh(new THREE.CylinderGeometry(r*.5,r*.62,.07,16),m);c.position.set(x,y-r-.01,z);G.add(c);const t=new THREE.Mesh(new THREE.ConeGeometry(r*.4,.12,12),m);t.position.set(x,y+r+.03,z);G.add(t);};
  globe(0,h+.27,0,.2);for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3([V3(0,h-.55,0),V3(0,h-.75,s*.22),V3(0,h-.62,s*.44),V3(0,h-.38,s*.46)]);G.add(new THREE.Mesh(new THREE.TubeGeometry(c,20,.022,8),m));globe(0,h-.16,s*.46,.155);}
  return G;}
export function blueSky(scene,{top=[.36,.62,1.35],gain=1,lo=3,hi=42}={}){const t=scene.background,{data,width:w,height:h}=t.image;for(let y=0;y<h/2;y++){const e=90-(y+.5)/h*180;let k=Math.min(1,Math.max(0,(e-lo)/(hi-lo)));k=k*k*(3-2*k);for(let x=0;x<w;x++){const i=(y*w+x)*4;for(let c=0;c<3;c++)data[i+c]*=gain*(1+(top[c]-1)*k);}}t.needsUpdate=true;}

/* ---------- big public-art screen: koi and lotus, drawn, no brand ---------- */
export function koiScreen(w=512,h=1024){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0b1f5c');g.addColorStop(.55,'#0f5a7a');g.addColorStop(1,'#0a8f86');x.fillStyle=g;x.fillRect(0,0,w,h);const R=rng(4);
  for(let i=0;i<26;i++){x.strokeStyle=`rgba(160,230,255,${.05+.12*R()})`;x.lineWidth=2+R()*4;x.beginPath();x.ellipse(R()*w,R()*h,30+R()*120,12+R()*40,0,0,7);x.stroke();}
  const koi=(X,Y,s,a,c1,c2)=>{x.save();x.translate(X,Y);x.rotate(a);x.scale(s,s);x.fillStyle=c2;x.globalAlpha=.75;x.beginPath();x.moveTo(-70,0);x.quadraticCurveTo(-120,-40,-135,-34);x.quadraticCurveTo(-112,0,-135,34);x.quadraticCurveTo(-120,40,-70,0);x.fill();for(const k of[-1,1]){x.beginPath();x.moveTo(30,k*18);x.quadraticCurveTo(10,k*66,-16,k*58);x.quadraticCurveTo(0,k*30,8,k*18);x.fill();}x.globalAlpha=1;x.fillStyle='#fff4e6';x.beginPath();x.moveTo(82,0);x.bezierCurveTo(70,-34,-20,-34,-84,0);x.bezierCurveTo(-20,34,70,34,82,0);x.fill();x.fillStyle=c1;x.beginPath();x.ellipse(40,-3,22,20,.3,0,7);x.fill();x.beginPath();x.ellipse(-12,4,24,16,-.3,0,7);x.fill();x.beginPath();x.ellipse(-52,-1,12,8,0,0,7);x.fill();x.fillStyle='#111';x.beginPath();x.arc(66,-11,3.4,0,7);x.arc(66,11,3.4,0,7);x.fill();x.restore();};
  koi(w*.4,h*.27,1.9,-1.05,'#ff4b1f','#ffc9a0');koi(w*.62,h*.53,1.6,-2.1,'#ffae1a','#ffe3ad');koi(w*.33,h*.72,1.3,-.6,'#e8213c','#ffd0d0');
  const lot=(X,Y,s)=>{x.save();x.translate(X,Y);x.scale(s,s);for(let i=-3;i<=3;i++){x.save();x.rotate(i*.36);x.fillStyle=i%2?'#ff9cc4':'#ffc6dc';x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(-24,-52,0,-92);x.quadraticCurveTo(24,-52,0,0);x.fill();x.restore();}x.restore();};
  for(const[a,b,s]of[[.2,.95,1.5],[.78,.9,1.2],[.55,.99,1]]){x.fillStyle='#1fae6a';x.beginPath();x.ellipse(w*a+40,h*b+8,90*s,26*s,0,0,7);x.fill();lot(w*a,h*b,s);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}

/* ---------- lane kit (lilong / shikumen) ---------- */
export function boxUV(geo,s=1,ox=0,oy=0){const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));const a=ay>.6?[p.getX(i),p.getZ(i)]:ax>.6?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)];u.setXY(i,(a[0]+ox)*s,(a[1]+oy)*s);}return geo;}
export function mirrorPass(ctx,{res=1280,fov=60,shift=-.3}={}){const {renderer,scene}=ctx;const rt=new THREE.WebGLRenderTarget(res,Math.round(res*.6),{type:THREE.HalfFloatType,samples:4});const u={tR:{value:rt.texture},rvp:{value:new THREE.Matrix4()},rcam:{value:new THREE.Vector3()}};
  return {u,render(camera,hide=[]){camera.updateMatrixWorld();const p=new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),d=camera.getWorldDirection(new THREE.Vector3());d.y=0;d.normalize();const rc=new THREE.PerspectiveCamera(fov,1/.6,.05,6000);rc.setViewOffset(1,1,0,shift,1,1);rc.position.set(p.x,-p.y,p.z);rc.lookAt(p.x+d.x,-p.y,p.z+d.z);rc.updateMatrixWorld();
    const old=renderer.clippingPlanes;renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),-.012)];hide.forEach(o=>o.visible=false);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,rc);renderer.setRenderTarget(null);renderer.clippingPlanes=old;hide.forEach(o=>o.visible=true);
    const rot=rc.matrixWorldInverse.clone();rot.setPosition(0,0,0);u.rvp.value.multiplyMatrices(rc.projectionMatrix,rot);u.rcam.value.copy(p);}};}
const NOISE=`float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}`;
// wet stone paving with real planar reflections in the puddles
export function wetPaving(mat,mir,mask='0.'){mat.onBeforeCompile=s=>{Object.assign(s.uniforms,mir.u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D tR;uniform mat4 rvp;uniform vec3 rcam;varying vec3 vWP;float wetK,poolK;${NOISE}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{vec2 p=vWP.xz;float n=fb(p*.85+4.);float m=${mask};float lum=dot(diffuseColor.rgb,vec3(.33));wetK=smoothstep(.50,.62,n+m);poolK=smoothstep(.60,.655,n+m+(.18-lum)*.12);diffuseColor.rgb*=mix(1.,.42,wetK)*(.82+.36*fb(p*.5+20.));diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,1.,.93),.8);}`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(max(roughnessFactor,.55),.22,wetK*.8);roughnessFactor=mix(roughnessFactor,.16,poolK);`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
reflectedLight.directSpecular=min(reflectedLight.directSpecular*mix(1.,.10,max(poolK,wetK)),vec3(1.6));`)
  .replace('#include <opaque_fragment>',`{vec3 V=normalize(vWP-rcam);vec2 r=(vec2(vn(vWP.xz*9.),vn(vWP.xz*9.+31.))-.5)*mix(.035,.006,poolK);vec3 n=normalize(vec3(r.x,1.,r.y));vec3 acc=vec3(0.);for(int i=0;i<6;i++){float a=float(i)*2.4;vec3 nn=normalize(n+vec3(cos(a),0.,sin(a))*mix(.03,.004,poolK)*sqrt(float(i)/6.));vec3 d=reflect(V,nn);d.y=abs(d.y)+.001;vec4 c=rvp*vec4(d,0.);acc+=min(texture2D(tR,clamp(c.xy/c.w*.5+.5,.002,.998)).rgb,vec3(12.));}acc/=6.;float F=.03+.97*pow(1.-max(dot(n,-V),0.),4.);outgoingLight=mix(outgoingLight,acc,F*max(poolK,wetK*.45));}
#include <opaque_fragment>`);};return mat;}
// grey brick with red courses, soot, lime wash remnants. red=1 swaps the scheme
export function laneBrick(map,{red=0,bands=[[3.0,3.22],[4.05,4.3],[6.55,6.8]],wash=0}={}){const key='brick'+red+wash+JSON.stringify(bands);map.customProgramCacheKey=()=>key;map.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP;${NOISE}`).replace('#include <color_fragment>',`#include <color_fragment>
{vec3 k=diffuseColor.rgb;float l=dot(k,vec3(.4,.4,.2));float r=${red.toFixed(1)};${bands.map(b=>`r=mix(r,${(1-red).toFixed(1)},step(${b[0].toFixed(2)},vWP.y)*step(vWP.y,${b[1].toFixed(2)}));`).join('')}
vec3 gr=pow(vec3(l*1.5),vec3(1.25))*vec3(.90,.96,1.)*.62;vec3 rd=mix(vec3(l),k,.72)*vec3(.80,.62,.58);k=mix(gr,rd,r);vec2 q=vec2(vWP.z+vWP.x,vWP.y);float g=fb(q*vec2(.9,.35)+3.);float st=fb(q*vec2(3.5,.25)+11.);
k*=mix(1.,.55,smoothstep(.45,.75,g)*.8);k*=mix(1.,.72,smoothstep(.5,.75,st));k*=mix(.55,1.,smoothstep(0.,.9,vWP.y+.35*(g-.5)));float ws=smoothstep(.50-.3*${wash.toFixed(2)},.80-.3*${wash.toFixed(2)},fb(q*.7+31.)+.10*(fb(q*7.)-.5)+.12*(l-.3))*${wash>0?'1.':'0.'};k=mix(k,vec3(.52,.49,.43)*(.6+.5*g),ws*.6);float moss=smoothstep(.7,.0,vWP.y)*smoothstep(.45,.65,fb(q*3.));k=mix(k,vec3(.10,.13,.05),moss*.5);diffuseColor.rgb=k;}`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=max(roughnessFactor,.72);');};return map;}
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t;};
export const canvasTex=cvs;
export const CN="'WenQuanYi Zen Hei','Noto Sans CJK SC',sans-serif";
export function steamPoints(list,{color=[1,.93,.82],tex=null,scale=1}={}){ // list: [x,y,z,size,alpha]
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(list.flatMap(p=>p.slice(0,3)),3));g.setAttribute('sz',new THREE.Float32BufferAttribute(list.flatMap((p,i)=>[p[3],p[4],i*1.7]),3));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color(...color)},H:{value:scale}},vertexShader:`attribute vec3 sz;varying vec2 vA;uniform float H;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(1000.,sz.x*H*projectionMatrix[1][1]/-p.z);vA=sz.yz;}`,
   fragmentShader:`varying vec2 vA;uniform vec3 c;${NOISE}void main(){vec2 u=gl_PointCoord-.5;float r=length(u)*2.;float n=fb(u*vec2(4.5,2.6)+vA.y*9.1);float a=smoothstep(1.,.1,r)*smoothstep(.32,.72,n+.18*(1.-r))*vA.x;gl_FragColor=vec4(c*(.75+.6*n),a);}`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=5;return p;}

/* ---------- plane trees and climbing vines from leaf cards ---------- */
let leafT=null;function leafCard(){if(leafT)return leafT;const R=rng(77);return leafT=canvasTex(256,256,(x)=>{x.clearRect(0,0,256,256);for(let i=0;i<46;i++){const a=R()*6.28,r=Math.sqrt(R())*96,l=20+R()*14;x.save();x.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);x.rotate(R()*6.28);const g=60+R()*70;x.fillStyle=`rgb(${g*.62+R()*20},${g*1.25},${g*.34})`;x.beginPath();for(let k=0;k<=10;k++){const t=k/10*6.283,rr=l*(k%2?.55:1)*(.8+.2*Math.cos(t));x.lineTo(Math.cos(t)*rr*.8,Math.sin(t)*rr*.7);}x.fill();x.restore();}});}
export function leafCloud(blobs,{seed=3,size=.5,count=900,tint=0xffffff,flat=0,tex=null,glow=.10}={}){tex=tex||leafCard(); // blobs [x,y,z,rx,ry,rz]
  const R=rng(seed),g=new THREE.PlaneGeometry(1,1),m=new THREE.MeshStandardMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,roughness:.75,color:tint,emissive:tint,emissiveMap:tex,emissiveIntensity:glow});
  const im=new THREE.InstancedMesh(g,m,count),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();const vol=blobs.map(b=>b[3]*b[4]*b[5]),T=vol.reduce((a,b)=>a+b,0);
  for(let i=0;i<count;i++){let t=R()*T,k=0;while((t-=vol[k])>0&&k<blobs.length-1)k++;const b=blobs[k],a=R()*6.283,u=R()*2-1,r=.55+.45*Math.sqrt(R()),s=Math.sqrt(1-u*u);const z=size*(.6+.8*R());q.setFromEuler(e.set((R()-.5)*(flat?1:2.6),R()*6.28*(flat?0:1)+flat,(R()-.5)*6));M.compose(new THREE.Vector3(b[0]+Math.cos(a)*s*r*b[3],b[1]+u*r*b[4],b[2]+Math.sin(a)*s*r*b[5]),q,new THREE.Vector3(z,z,z));im.setMatrixAt(i,M);const c=.6+.55*R();im.setColorAt(i,new THREE.Color(c,c,c*.9));}
  im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;im.isPoints=true;return im;}
export function planeTree(h=9,seed=1,opt={}){const R=rng(seed*13+1),G=new THREE.Group(),bark=new THREE.MeshStandardMaterial({color:0x8d8570,roughness:.95});const bl=[];const limb=(a,b,r0)=>{const c=new THREE.CatmullRomCurve3([a,a.clone().lerp(b,.5).add(V3((R()-.5)*.4,.25,(R()-.5)*.4)),b]);const o=new THREE.Mesh(new THREE.TubeGeometry(c,10,r0,7),bark);o.castShadow=true;G.add(o);};
  const top=V3(0,h*.36,0);limb(V3(0,0,0),top,.19);for(let i=0;i<6;i++){const a=i/6*6.28+R(),l=h*(.2+.14*R());const e=V3(Math.cos(a)*l,h*(.6+.28*R()),Math.sin(a)*l);limb(top,e,.08);bl.push([e.x,e.y,e.z,h*.19,h*.14,h*.19]);}bl.push([0,h*.86,0,h*.2,h*.14,h*.2]);G.add(leafCloud(bl,{seed,size:h*.075,count:620,...opt}));return G;}

/* ---------- moon as a point sprite (skipped by the depth pass, so fog leaves it alone) ---------- */
export function moon(scene,dir,{px=30,I=1.5,crescent=0}={}){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(dir.clone().normalize().multiplyScalar(12500).toArray(),3));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{s:{value:px*4},I:{value:I},cr:{value:crescent}},vertexShader:`uniform float s;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s;}`,fragmentShader:`uniform float I,cr;${NOISE}void main(){vec2 u=(gl_PointCoord-.5)*8.;float r=length(u);float d=1.-smoothstep(.96,1.02,r);d*=mix(1.,smoothstep(.93,1.0,length(u-vec2(-.24,-.34))),cr);float n=fb(u*1.6+4.)*.6+fb(u*4.+9.)*.4;vec3 c=vec3(1.,.93,.80)*I*mix(.55,1.05,smoothstep(.3,.62,n))*sqrt(max(1.-r*r*.35,0.));float h=exp(-max(r-1.,0.)*1.7)*.16*(1.-d)*smoothstep(4.,2.6,r);gl_FragColor=vec4(mix(vec3(1.,.85,.72)*1.1,c,d),max(d,h));}`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;scene.add(p);return p;}

/* ---------- Auntie Fang's jianbing cart. Origin at floor centre; long axis Z (1.7 m), customers on -X, cook on +X, counter .86 ---------- */
export function baoGeo(r=.05){const g=new THREE.SphereGeometry(r,48,28),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const a=Math.atan2(z,x),h=(y/r+1)/2,k=Math.max(0,(h-.42)/.58);const rd=1+.07*Math.cos(14*(a+k*1.5))*Math.sin(Math.min(1,k*1.15)*Math.PI);y=y*.66;if(h>.93)y-=(h-.93)*r*2.4;if(h<.25)y=Math.max(y,-r*.36);p.setXYZ(i,x*rd,y+r*.36,z*rd);}g.computeVertexNormals();return g;}
export function jianbingCart(gltfTank){const G=new THREE.Group(),R=rng(17);const M=(c,r=.6,m=0,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x});
  const steel=M(0xc6cacc,.32,.85),steelD=M(0x7f868a,.45,.8),red=M(0xb3261e,.45),wood=M(0xc79a5d,.7),bam=M(0xd2a963,.65),bamD=M(0xa87b3d,.7),iron=M(0x1a1a1c,.42,.4),rub=M(0x17171a,.85);
  const A=(g,m,x=0,y=0,z=0,r)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(r)o.rotation.set(...r);o.castShadow=o.receiveShadow=true;G.add(o);return o;};const B=(w,h,d,m,x,y,z,r)=>A(new THREE.BoxGeometry(w,h,d),m,x,y,z,r),C=(a,b,h,m,x,y,z,n=32,r)=>A(new THREE.CylinderGeometry(a,b,h,n),m,x,y,z,r);
  const W=.78,L=1.7,H=.86;
  B(W,.035,L,steel,0,H-.0175,0);B(W+.03,.05,.02,steelD,0,H-.03,L/2);B(W+.03,.05,.02,steelD,0,H-.03,-L/2);B(.02,.05,L+.03,steelD,-W/2,H-.03,0);
  // body: painted panels on three sides with ribs, open shelf below on the camera end
  const pan=canvasTex(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c9382c');g.addColorStop(1,'#a3221b');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='#f7d774';x.lineWidth=9;x.strokeRect(24,24,w-48,h-48);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fdf0cf';x.font=`bold 190px ${CN}`;x.fillText('煎饼',w*.27,h*.42);x.fillText('豆浆',w*.73,h*.42);x.font=`bold 74px ${CN}`;x.fillStyle='#f7d774';x.fillText('热的！刚出锅！',w/2,h*.79);for(let i=0;i<900;i++){x.fillStyle=`rgba(60,20,10,${R()*.12})`;x.fillRect(R()*w,h*(.55+.45*R()),R()*30,2);}});
  const end=canvasTex(720,560,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c9382c');g.addColorStop(1,'#a3221b');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='#f7d774';x.lineWidth=9;x.strokeRect(22,22,w-44,h-44);x.fillStyle='#ffe9b0';x.beginPath();x.arc(w/2,h*.47,168,0,7);x.fill();x.strokeStyle='#ffe9b0';x.lineWidth=13;x.lineCap='round';for(let i=0;i<24;i++){const a=i/24*6.283;x.beginPath();x.moveTo(w/2+Math.cos(a)*190,h*.47+Math.sin(a)*190);x.lineTo(w/2+Math.cos(a)*(i%2?212:228),h*.47+Math.sin(a)*(i%2?212:228));x.stroke();}x.fillStyle='#b3261e';x.textAlign='center';x.textBaseline='middle';x.font=`bold 232px ${CN}`;x.fillText('早',w/2,h*.485);for(let i=0;i<700;i++){x.fillStyle=`rgba(60,20,10,${R()*.13})`;x.fillRect(R()*w,h*(.6+.4*R()),R()*30,2);}});
  const pm=t=>M(0xffffff,.5,.05,{map:t});B(.02,.60,L-.06,[red,pm(pan),red,red,red,red],-W/2+.01,.52,0);A(new THREE.BoxGeometry(W-.04,.58,.02),[red,red,red,red,pm(end),red],0,.52,L/2-.01);B(W-.04,.58,.02,red,0,.52,-L/2+.01);B(.02,.60,L-.06,steelD,W/2-.01,.52,0);B(W-.02,.03,L-.02,steelD,0,.21,0);
  for(const x of[-1,1])for(const z of[-1,1]){B(.035,.70,.035,steelD,x*(W/2-.01),.53,z*(L/2-.01));}
  for(const x of[-1,1])for(const z of[-.52,.52]){const w=A(new THREE.TorusGeometry(.155,.03,12,36),rub,x*(W/2-.02),.185,z,[0,Math.PI/2,0]);C(.13,.13,.02,steel,x*(W/2-.02),.185,z,28,[0,0,Math.PI/2]);C(.03,.03,.06,red,x*(W/2-.02),.185,z,14,[0,0,Math.PI/2]);}
  // griddle with a crepe in progress
  const gz=.32,gx=.0;C(.27,.29,.085,steelD,gx,H+.042,gz,48);C(.262,.262,.02,iron,gx,H+.094,gz,64);const cr=canvasTex(512,512,(x,w)=>{x.clearRect(0,0,w,w);const g=x.createRadialGradient(256,256,20,256,256,246);g.addColorStop(0,'#f3d487');g.addColorStop(.72,'#ecc46a');g.addColorStop(.93,'#d79a42');g.addColorStop(1,'#a8642a');x.fillStyle=g;x.beginPath();for(let i=0;i<=60;i++){const a=i/60*6.283,r=238+6*Math.sin(a*7)+4*Math.sin(a*13);x.lineTo(256+Math.cos(a)*r,256+Math.sin(a)*r);}x.fill();for(let i=0;i<9;i++){x.strokeStyle='rgba(255,240,190,.45)';x.lineWidth=5;x.beginPath();x.arc(256,256,24+i*24,i,i+4.6);x.stroke();}const e=(a,b,r)=>{const k=x.createRadialGradient(a,b,4,a,b,r);k.addColorStop(0,'rgba(255,176,30,.95)');k.addColorStop(.6,'rgba(255,205,80,.8)');k.addColorStop(1,'rgba(255,250,230,.55)');x.fillStyle=k;x.beginPath();x.ellipse(a,b,r,r*.7,.5,0,7);x.fill();};e(200,220,88);e(320,300,74);for(let i=0;i<230;i++){const a=R()*6.283,r=Math.sqrt(R())*200;x.fillStyle=['#3f8a32','#58a944','#2b2320','#86c26a'][i%4];x.save();x.translate(256+Math.cos(a)*r,256+Math.sin(a)*r);x.rotate(R()*6);x.fillRect(0,0,i%4===2?4:11,i%4===2?4:6);x.restore();}});
  A(new THREE.CircleGeometry(.235,64).rotateX(-Math.PI/2),M(0xffffff,.55,0,{map:cr,alphaTest:.5}),gx,H+.1065,gz);
  {const h=C(.007,.007,.2,wood,gx-.10,H+.13,gz+.13,8,[1.2,0,.5]);C(.009,.009,.16,wood,gx-.06,H+.115,gz+.05,8,[Math.PI/2,0,.6]);}
  // bamboo steamers, top tier open and full of bao
  const sz=-.42,sx=.02,sr=.25;const slats=canvasTex(1024,64,(x,w,h)=>{x.fillStyle='#d8b06a';x.fillRect(0,0,w,h);for(let i=0;i<200;i++){x.fillStyle=`rgba(110,70,25,${.05+.12*R()})`;x.fillRect(R()*w,R()*h,30+R()*150,1+R()*2);}x.fillStyle='#9a6d33';x.fillRect(0,0,w,7);x.fillRect(0,h-7,w,7);for(let i=0;i<8;i++){x.fillStyle='#8a5e2a';x.fillRect(i*w/8+20,8,10,h-16);}});const sm=M(0xffffff,.7,0,{map:slats,side:2});
  C(.29,.29,.10,steel,sx,H+.05,sz,48);for(let i=0;i<3;i++){A(new THREE.CylinderGeometry(sr,sr,.098,56,1,true),sm,sx,H+.15+i*.105,sz);A(new THREE.TorusGeometry(sr,.008,8,56),bamD,sx,H+.199+i*.105,sz,[Math.PI/2,0,0]);A(new THREE.TorusGeometry(sr,.008,8,56),bamD,sx,H+.103+i*.105,sz,[Math.PI/2,0,0]);}
  const top=H+.15+2*.105+.012;C(sr-.01,sr-.01,.01,bam,sx,top-.005,sz,48);const bg=baoGeo(.058),bm=M(0xfbf4e6,.62,0,{emissive:0xfff0d8,emissiveIntensity:.06});const bp=[[0,0]];for(let i=0;i<6;i++)bp.push([Math.cos(i*1.047+.3)*.14,Math.sin(i*1.047+.3)*.14]);bp.forEach((q,i)=>{const o=A(bg,bm,sx+q[0],top+.012,sz+q[1],[0,i*1.3,0]);o.scale.setScalar(1+.06*R());});
  {const lid=new THREE.Group();lid.position.set(sx+.03,top+.02,sz-.30);lid.rotation.x=-1.12;G.add(lid);const a=new THREE.Mesh(new THREE.SphereGeometry(.36,48,12,0,6.283,0,.76),M(0xd2a963,.7,0,{side:2,map:slats}));a.position.y=-.27;a.castShadow=true;lid.add(a);const r=new THREE.Mesh(new THREE.TorusGeometry(.25,.012,8,48).rotateX(Math.PI/2),bamD);lid.add(r);}
  // condiments, eggs, youtiao, soy milk
  const bowl=(x,z,c,r=.052)=>{A(new THREE.LatheGeometry([[0,0],[r*.6,0],[r,r*.85],[r*.93,r*.85],[r*.55,r*.12],[0,r*.12]].map(p=>new THREE.Vector2(...p)),32),M(0xf3f1ea,.3),x,H,z);C(r*.86,r*.8,.008,M(c,.6),x,H+r*.62,z,28);};
  bowl(-.30,.02,0x4d9a3c);bowl(-.30,-.10,0x5e1a10);bowl(-.18,-.05,0x2a1c12);bowl(.28,.02,0x7fb35a);bowl(.28,.64,0xc43a1e);C(.006,.006,.17,wood,-.27,H+.09,-.09,8,[.2,0,-.5]);
  {const tr=B(.24,.03,.24,M(0xb9ab92,.95),-.235,H+.015,.68);const eg=new THREE.SphereGeometry(.0225,20,14);for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i===3&&j>1)continue;const o=A(eg,M([0xd9a273,0xe6b98d,0xcf9563][(i*2+j)%3],.6),-.32+i*.056,H+.05,.595+j*.056);o.scale.y=1.28;}}
  {const y=H+.02;B(.26,.02,.17,steel,.25,y,.42);const ym=M(0xc98435,.75);for(let i=0;i<6;i++){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-.12,0,0),V3(-.05,.012,.006*(i%2?1:-1)),V3(.03,.004,-.004),V3(.12,.01,0)]),20,.0165,10);const o=A(g,ym,.25,y+.028+(i>3?.028:0),.36+(i%4)*.036+(i>3?.02:0),[0,(R()-.5)*.25,0]);const o2=A(g,ym,.25,y+.030+(i>3?.028:0),.377+(i%4)*.036+(i>3?.02:0),[Math.PI*.2,(R()-.5)*.2,0]);}}
  for(let i=0;i<5;i++){const x=-.33+(i%2)*.08,z=-.30-i*.075;A(new THREE.CylinderGeometry(.036,.028,.105,28,1,true),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.15,transparent:true,opacity:.35,side:2}),x,H+.053,z);C(.033,.028,.09,M(0xfaf3df,.4),x,H+.048,z,24);C(.0375,.0375,.004,M(0xd94f3f,.4),x,H+.107,z,24);C(.0035,.0035,.12,M(0x3d9b7a,.4),x+.006,H+.14,z,8,[.12,0,.1]);}
  // little pay stand with a made-up code
  {const t=canvasTex(256,330,(x,w,h)=>{x.fillStyle='#2f8f6b';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(24,24,208,208);x.fillStyle='#123';const n=15,c=208/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(R()<.48)x.fillRect(24+i*c,24+j*c,c,c);x.fillStyle='#fff';x.font=`bold 52px ${CN}`;x.textAlign='center';x.fillText('扫码付钱',w/2,296);});B(.13,.168,.008,[steel,steel,steel,steel,M(0xffffff,.4,0,{map:t}),steel],-.31,H+.10,.40,[-.18,-.75,0]);}
  // hanging ladles and a cloth
  const rail=C(.008,.008,W,steel,0,H-.11,L/2+.03,10,[0,0,Math.PI/2]);{const g=new THREE.PlaneGeometry(.2,.26,10,10),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.012*Math.sin(p.getX(i)*50)*(1-p.getY(i)*2));g.computeVertexNormals();const t=canvasTex(128,160,(x,w,h)=>{x.fillStyle='#f4efe2';x.fillRect(0,0,w,h);x.fillStyle='#4f86b8';for(let i=0;i<4;i++){x.fillRect(0,18+i*36,w,8);x.fillRect(14+i*32,0,8,h);}});A(g,M(0xffffff,.95,0,{map:t,side:2}),.26,H-.235,L/2+.045);}
  return G;}
export function bicycle({color=0x1f4f46,basket=true}={}){const G=new THREE.Group(),M=(c,r=.5,m=.3)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});const f=M(color,.35,.4),c=M(0xc4c8ca,.25,.95),b=M(0x151517,.85,0);const A=(g,m,x=0,y=0,z=0,r)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(r)o.rotation.set(...r);o.castShadow=true;G.add(o);return o;};const T=(m,r,...p)=>A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V3(...q)),false,'catmullrom',.15),20,r,8),m);
  for(const z of[-.54,.54]){A(new THREE.TorusGeometry(.325,.019,10,56),b,0,.345,z,[0,Math.PI/2,0]);A(new THREE.TorusGeometry(.305,.010,8,56),c,0,.345,z,[0,Math.PI/2,0]);for(let i=0;i<14;i++)A(new THREE.CylinderGeometry(.0013,.0013,.6,4),c,(i%2-.5)*.02,.345,z,[i/14*Math.PI,0,0]);A(new THREE.CylinderGeometry(.022,.022,.09,14),c,0,.345,z,[0,0,Math.PI/2]);A(new THREE.TorusGeometry(.352,.022,6,40,2.7),f,0,.345,z,[0,Math.PI/2,0]).rotation.z=.25;}
  T(f,.016,[0,.345,.54],[0,.62,.44],[0,.92,.35]);T(f,.017,[0,.84,.37],[0,.30,-.05]);T(f,.017,[0,.30,-.05],[0,.80,-.20]);T(f,.014,[0,.76,.40],[0,.46,.05],[0,.45,-.09]);for(const s of[-1,1]){T(f,.010,[s*.05,.345,-.54],[s*.02,.30,-.05]);T(f,.010,[s*.05,.345,-.54],[s*.02,.74,-.18]);T(c,.011,[0,.98,.33],[s*.14,1.05,.33],[s*.27,1.02,.16]);A(new THREE.CapsuleGeometry(.017,.09,4,10),b,s*.275,1.015,.11,[Math.PI/2,0,0]);A(new THREE.BoxGeometry(.09,.022,.07),b,s*.13,.30+s*.14,-.05+s*.09);T(c,.009,[s*.06,.30,-.05],[s*.07,.30+s*.14,-.05+s*.09]);}
  A(new THREE.CylinderGeometry(.085,.085,.008,32),c,.055,.30,-.05,[0,0,Math.PI/2]);T(c,.012,[0,.80,-.20],[0,.92,-.23]);const sd=A(new THREE.SphereGeometry(.12,24,14),M(0x4a2a1a,.6,0),0,.94,-.25);sd.scale.set(.85,.32,1.15);for(const s of[-1,1])T(c,.007,[s*.06,.72,-.30],[s*.06,.73,-.72],[s*.05,.345,-.55]);A(new THREE.BoxGeometry(.13,.01,.42),c,0,.735,-.52);
  if(basket){const m=M(0xb58a4c,.8,0),bk=new THREE.Group();bk.position.set(0,.80,.58);G.add(bk);for(let i=0;i<6;i++){const o=new THREE.Mesh(new THREE.TorusGeometry(.15+.006*i,.007,6,4),m);o.rotation.set(Math.PI/2,0,Math.PI/4);o.rotation.z=Math.PI/4;o.position.y=i*.036;o.scale.set(1.25,1,1);bk.add(o);}for(let i=0;i<24;i++){const a=i/24*6.283,k=1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));const o=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.2,5),m);o.position.set(Math.cos(a)*.118*k,.09,Math.sin(a)*.112*k);bk.add(o);}bk.traverse(o=>o.castShadow=true);}
  return G;}
export function lantern(r=.17){const G=new THREE.Group();const g=new THREE.SphereGeometry(r,48,24),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1-.035*Math.pow(Math.abs(Math.cos(a*8)),6);p.setXYZ(i,p.getX(i)*k,p.getY(i)*.8,p.getZ(i)*k);}g.computeVertexNormals();const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xc81e1a,roughness:.55,emissive:0xff3a18,emissiveIntensity:.22}));G.add(o);const gd=new THREE.MeshStandardMaterial({color:0xd9a93a,roughness:.35,metalness:.7});for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(r*.42,r*.42,.03,24),gd);c.position.y=s*r*.78;G.add(c);}const t=new THREE.Mesh(new THREE.CylinderGeometry(.012,.022,.2,12),new THREE.MeshStandardMaterial({color:0xd9382a,roughness:.9}));t.position.y=-r*.78-.12;G.add(t);G.traverse(o=>o.castShadow=true);return G;}

/* ---------- romance kit: petals, motes, sunbeams, birds, blossom, lantern strings, river lights ---------- */
// flag: drawn normally, but skipped by the AO/normal/depth pass (it hides anything marked as points)
export const ghost=o=>{o.traverse(k=>{if(k.isMesh)k.isPoints=true;});return o;};
export function petals(list,{px=1080,colors=['#ffc4d6','#ffe3ec','#ff9dbb'],I=1,shape=0}={}){ // [x,y,z,size]
  const R=rng(31),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(list.flatMap(p=>p.slice(0,3)),3));g.setAttribute('a',new THREE.Float32BufferAttribute(list.flatMap(p=>[p[3],R()*6.28,.25+.75*R(),R()]),4));const C=new THREE.Color();g.setAttribute('color',new THREE.Float32BufferAttribute(list.flatMap(()=>C.set(colors[Math.floor(R()*colors.length)]).multiplyScalar(I*(.75+.5*R())).toArray()),3));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{H:{value:px}},vertexShader:`attribute vec4 a;attribute vec3 color;varying vec4 vA;varying vec3 vC;varying float vS;uniform float H;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(400.,a.x*1.5*H*.5*projectionMatrix[1][1]/-p.z);vS=gl_PointSize;vA=a;vC=color;}`,
   fragmentShader:`varying vec4 vA;varying vec3 vC;varying float vS;void main(){vec2 u=(gl_PointCoord-.5)*2.;float c=cos(vA.y),s=sin(vA.y);u=mat2(c,s,-s,c)*u;u.y/=vA.z;u.x+=.25*u.y*u.y;float w=.52*sqrt(max(1.-u.x*u.x,0.))*(1.+.35*u.x);float notch=smoothstep(.0,.16,abs(u.y)-(u.x-.72)*.6);float e=3./vS+.04+.12*vA.w;float al=smoothstep(w,w-e,abs(u.y)*.75)*smoothstep(1.,1.-e,abs(u.x))*mix(1.,notch,step(.6,u.x));if(al<.01)discard;gl_FragColor=vec4(vC*(.8+.35*u.x),al*.95);}`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=6;return p;}
export function motes(list,{px=1080,color=[1.6,1.15,.6],near=1}={}){const R=rng(9),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(list.flatMap(p=>p.slice(0,3)),3));g.setAttribute('a',new THREE.Float32BufferAttribute(list.flatMap(p=>[p[3],p[4]??1]),2));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{H:{value:px},B:{value:near},c:{value:new THREE.Color(...color)}},vertexShader:`attribute vec2 a;varying float v;uniform float H,B;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vec4 b=projectionMatrix*vec4(p.xyz*B,1.);gl_Position.z=b.z/b.w*gl_Position.w;gl_PointSize=clamp(a.x*H*.5*projectionMatrix[1][1]/-p.z,1.5,300.);v=a.y;}`,fragmentShader:`uniform vec3 c;varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*smoothstep(1.,.7,r);gl_FragColor=vec4(c*v,a);}`});const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=7;return p;}
export function sunbeams(list,dir,cam,{color=[1,.72,.36],I=.12}={}){ // [x,y,z,width,strength] = a point the shaft passes through
  const G=new THREE.Group(),d=dir.clone().normalize();list.forEach((b,i)=>{const P=new THREE.Vector3(b[0],b[1],b[2]),side=new THREE.Vector3().crossVectors(d,cam.clone().sub(P)).normalize();const L=22,g=new THREE.PlaneGeometry(1,1,1,1),p=g.attributes.position;for(let k=0;k<4;k++){const u=p.getX(k),v=p.getY(k);const q=P.clone().addScaledVector(d,v*L).addScaledVector(side,u*b[3]);p.setXYZ(k,q.x,q.y,q.z);}
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(...color).multiplyScalar(I*(b[4]??1))},s:{value:i*3.7}},vertexShader:`varying vec2 vU;varying float vD;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform vec3 c;uniform float s;varying vec2 vU;varying float vD;${NOISE}void main(){float x=abs(vU.x-.5)*2.;float a=pow(1.-x,1.6)*(.45+.9*vn(vec2(vU.x*9.+s,s)))*smoothstep(.0,.4,vU.y)*smoothstep(1.,.75,vU.y)*smoothstep(.8,3.,vD);gl_FragColor=vec4(c*a,1.);}`});
    const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=4;G.add(o);});return ghost(G);}
export function birds(list,{color=0x2a2030}={}){ // [x,y,z,span,heading,phase]
  const g=new Float32Array(list.length*18);const u=new THREE.Vector3();list.forEach((b,i)=>{const[x,y,z,s,h,f]=b;const c=Math.cos(h),n=Math.sin(h),w=Math.sin(f)*.45;const P=(a,e,l)=>[x+c*l*s-n*a*s,y+e*s,z+n*l*s+c*a*s];const v=[P(0,0,.22),P(0,0,-.2),P(.5,w,-.12),P(0,0,.22),P(-.5,w,-.12),P(0,0,-.2)];v.forEach((q,k)=>g.set(q,i*18+k*3));});const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(g,3));const o=new THREE.Mesh(b,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));o.frustumCulled=false;return o;}
let blossomT=null;export function blossomCard(cols=['#ffd3e0','#ff9fbe','#fff0f4','#f7779f']){const R=rng(19);return canvasTex(256,256,x=>{x.clearRect(0,0,256,256);x.strokeStyle='#4a2c28';x.lineWidth=4;for(let i=0;i<3;i++){x.beginPath();x.moveTo(128,250);x.quadraticCurveTo(60+R()*140,140,30+R()*196,30+R()*60);x.stroke();}for(let i=0;i<30;i++){const a=R()*6.28,r=Math.sqrt(R())*104,X=128+Math.cos(a)*r,Y=128+Math.sin(a)*r,s=9+R()*9,q=R()*6;x.fillStyle=cols[Math.floor(R()*cols.length)];for(let k=0;k<5;k++){x.beginPath();x.ellipse(X+Math.cos(q+k*1.257)*s*.72,Y+Math.sin(q+k*1.257)*s*.72,s*.62,s*.5,q+k*1.257,0,7);x.fill();}x.fillStyle='#d8315f';x.beginPath();x.arc(X,Y,s*.24,0,7);x.fill();x.fillStyle='#ffd75a';for(let k=0;k<5;k++){x.beginPath();x.arc(X+Math.cos(q+k*1.257+.6)*s*.36,Y+Math.sin(q+k*1.257+.6)*s*.36,1.5,0,7);x.fill();}}});}
export function cards(pts,tex,{size=.3,seed=2,glow=.12,tint=0xffffff}={}){const R=rng(seed),im=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,roughness:.8,color:tint,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:glow}),pts.length),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();pts.forEach((p,i)=>{const s=size*(.6+.8*R());q.setFromEuler(e.set((R()-.5)*2.4,R()*6.28,R()*6.28));M.compose(new THREE.Vector3(...p),q,new THREE.Vector3(s,s,s));im.setMatrixAt(i,M);const c=.75+.4*R();im.setColorAt(i,new THREE.Color(c,c,c));});im.castShadow=true;im.frustumCulled=false;im.isPoints=true;return im;}
// a branch that forks; returns mesh group and points to hang blossom on
export function branch(from,dir,len,{r=.05,depth=3,seed=1,color=0x3a2622}={}){const R=rng(seed),G=new THREE.Group(),m=new THREE.MeshStandardMaterial({color,roughness:.95}),pts=[];const go=(a,d,l,rr,n)=>{const P=[a];let p=a.clone(),v=d.clone().normalize();for(let i=0;i<5;i++){v.add(new THREE.Vector3((R()-.5)*.55,(R()-.42)*.45,(R()-.5)*.55)).normalize();p=p.clone().addScaledVector(v,l/5);P.push(p);if(n<=2)for(let k=0;k<(n===1?5:2);k++)pts.push([p.x+(R()-.5)*.16,p.y+(R()-.5)*.16,p.z+(R()-.5)*.16]);if(n>1&&i>0&&R()<.8)go(p,v.clone().add(new THREE.Vector3((R()-.5)*1.7,(R()-.35)*1.2,(R()-.5)*1.7)),l*.52,rr*.55,n-1);}const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),14,rr,6);const o=new THREE.Mesh(g,m);o.castShadow=true;G.add(o);};go(from,dir,len,r,depth);return {G,pts};}
export function lanternString(a,b,n,{sag=.5,r=.11,glow=1}={}){const G=new THREE.Group(),mid=a.clone().lerp(b,.5);mid.y-=sag;const c=new THREE.QuadraticBezierCurve3(a,mid,b);G.add(new THREE.Mesh(new THREE.TubeGeometry(c,30,.006,5),new THREE.MeshStandardMaterial({color:0x2a1a14})));for(let i=1;i<=n;i++){const p=c.getPoint(i/(n+1));const l=lantern(r);l.position.copy(p);l.position.y-=r*.95;l.children[0].material.emissiveIntensity=.22*glow;if(i%3===0){l.children[0].material.color.set(0xe8a02a);l.children[0].material.emissive.set(0xff9a20);}G.add(l);}return G;}
// lotus lights drifting on the river: [x,z,scale]
export function riverLotus(scene,list){const pet=new THREE.SphereGeometry(1,10,8);pet.scale(.17,.30,.06);pet.translate(0,.26,.0);const gs=[];for(let ring=0;ring<2;ring++)for(let i=0;i<8;i++){const g=pet.clone();g.rotateX(.95-ring*.45);g.translate(0,.02,.12-ring*.03);g.rotateY(i/8*6.283+ring*.39);gs.push(g);}const g=mergeGeometries(gs);const im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0xffa8c4,emissive:0xff6a5a,emissiveIntensity:1.1,roughness:.7,side:THREE.DoubleSide}),list.length),M=new THREE.Matrix4();list.forEach((p,i)=>{M.makeScale(p[2],p[2],p[2]).setPosition(p[0],.04,p[1]);im.setMatrixAt(i,M);});im.frustumCulled=false;scene.add(im);lightDots(scene,list.map(p=>[p[0],.22*p[2],p[1],0xffb45a,p[2]*.30]),{size:1,I:9});return im;}
// painted tour boat with sweeping double roof and lanterns
export function paintedBoat({len=40}={}){const G=new THREE.Group();const M=(c,r=.55,m=0,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x});const hull=M(0x7a1f1a),gold=M(0xd9a441,.35,.7,{emissive:0xff9a30,emissiveIntensity:.35}),wood=M(0x9c3a26,.6),tile=M(0x2f6a5c,.45,.1,{emissive:0x0f3a30,emissiveIntensity:.5});
  const W=9;const hs=new THREE.Shape();hs.moveTo(-len/2,1.9);hs.quadraticCurveTo(-len*.42,-.6,-len*.3,-.6);hs.lineTo(len*.3,-.6);hs.quadraticCurveTo(len*.44,-.4,len/2+1.6,3.2);hs.quadraticCurveTo(len*.4,1.7,len*.28,1.6);hs.lineTo(-len*.34,1.6);hs.quadraticCurveTo(-len*.44,1.7,-len/2,1.9);const hg=new THREE.ExtrudeGeometry(hs,{depth:W*.8,bevelEnabled:true,bevelSize:.3,bevelThickness:.5,bevelSegments:3,curveSegments:16});const h=new THREE.Mesh(hg,hull);h.position.z=-W*.4;G.add(h);const st=new THREE.Mesh(new THREE.BoxGeometry(len*.72,.16,W+.2),gold);st.position.y=1.55;G.add(st);
  const win=new THREE.MeshStandardMaterial({color:0x3a1a10,roughness:.5});win.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vN2;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN2=normal;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vN2;').replace('#include <emissivemap_fragment>',`{float u=abs(vN2.z)>.5?vP.x:vP.z;vec2 g=vec2(u/1.6,vP.y/2.4+.5);vec2 f=fract(g);vec2 w=fwidth(g);float a=smoothstep(.08,.08+w.x+.02,f.x)*smoothstep(.92,.92-w.x-.02,f.x)*step(.14,f.y)*step(f.y,.86);vec2 l=abs(fract(vec2(f.x*3.,f.y*4.))-.5);float lat=smoothstep(.5,.5-.1-w.x*2.,max(l.x,l.y));totalEmissiveRadiance+=vec3(1.,.55,.20)*a*mix(.45,1.,lat)*1.25;}`);};win.customProgramCacheKey=()=>'pboat';
  const roof=(L,D,y)=>{const nx=48,nz=16,g=new THREE.PlaneGeometry(1,1,nx,nz),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=p.getY(i)*2;const e=Math.pow(Math.abs(v),1.5);const lift=1.5*Math.pow(Math.abs(u),4)*Math.pow(Math.abs(v),2.);p.setXYZ(i,u*L/2*(1+.05*Math.abs(v)),y+1.75*(1-e)*(1-.15*u*u)+lift+.35*Math.pow(Math.abs(u),6),v*D/2);}g.computeVertexNormals();const o=new THREE.Mesh(g,tile);o.material.side=THREE.DoubleSide;G.add(o);const edge=[];for(let i=0;i<=40;i++){const u=i/20-1;edge.push(V3(u*L/2*1.05,y+1.5*Math.pow(Math.abs(u),4)+.35*Math.pow(Math.abs(u),6)+.02,D/2));}for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3(edge.map(q=>V3(q.x,q.y,q.z*s)));G.add(new THREE.Mesh(new THREE.TubeGeometry(c,60,.12,6),new THREE.MeshBasicMaterial({color:new THREE.Color(3.4,1.9,.7)})));}
    const rd=[];for(let i=0;i<=20;i++){const u=i/10-1;rd.push(V3(u*L/2,y+1.75*(1-.15*u*u)+.35*Math.pow(Math.abs(u),6)+.1,0));}G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rd),40,.16,6),gold));};
  const cab=(L,D,y)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(L,2.4,D),win);o.position.y=y+1.2;G.add(o);const n=Math.round(L/3.2);for(let i=0;i<=n;i++)for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,2.5,8),wood);c.position.set(-L/2+i*L/n,y+1.25,s*(D/2+.5));G.add(c);}};
  cab(len*.6,W*.68,1.65);roof(len*.72,W*1.18,4.15);cab(len*.34,W*.5,5.3);roof(len*.45,W*.95,7.8);
  const dots=[];for(let i=0;i<14;i++)for(const s of[-1,1])dots.push([-len*.33+i*len*.66/13,3.75,s*W*.57,i%2?0xff5a2a:0xffa040,.62]);for(let i=0;i<8;i++)for(const s of[-1,1])dots.push([-len*.2+i*len*.4/7,7.45,s*W*.46,i%2?0xffa040:0xff5a2a,.55]);dots.push([len/2+1.2,3.6,0,0xffc060,.8],[-len/2+.4,2.6,0,0xffc060,.7]);lightDots(G,dots,{size:1,I:4});return G;}
// dragon kite: a chain of painted lit discs behind a dragon face. pts = curve points from tail to head, eye = camera position
export function dragonKite(pts,eye,{n=24,r=1,head=3.6,I=1.25}={}){const G=new THREE.Group(),c=new THREE.CatmullRomCurve3(pts),disc=h=>canvasTex(256,256,x=>{x.clearRect(0,0,256,256);const g=x.createRadialGradient(128,128,10,128,128,120);g.addColorStop(0,'#fff2b8');g.addColorStop(.42,h?'#ffb52e':'#ff7a3c');g.addColorStop(.8,h?'#f0532d':'#d8232f');g.addColorStop(1,'#8e1230');x.fillStyle=g;x.beginPath();x.arc(128,128,120,0,7);x.fill();x.strokeStyle='#ffd75a';x.lineWidth=9;x.beginPath();x.arc(128,128,112,0,7);x.stroke();x.lineWidth=7;for(let i=0;i<8;i++){const a=i*.785;x.beginPath();x.arc(128+Math.cos(a)*62,128+Math.sin(a)*62,26,a+1.9,a+5.1);x.stroke();}x.fillStyle='#1f8f8a';x.beginPath();x.arc(128,128,22,0,7);x.fill();});
  const T=[disc(0),disc(1)];const up=new THREE.Vector3(0,1,0);
  for(let i=0;i<n;i++){const t=i/n,p=c.getPoint(t*.95),d=c.getTangent(t*.95),v=eye.clone().sub(p).normalize();const s=r*(.42+.6*Math.min(1,t*1.5));const o=new THREE.Mesh(new THREE.CircleGeometry(s,36),new THREE.MeshBasicMaterial({map:T[i%2],alphaTest:.5,side:2,color:new THREE.Color(I,I,I)}));o.position.copy(p);o.lookAt(p.clone().add(v.multiplyScalar(1).add(d.multiplyScalar(.75))));G.add(o);
    const st=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,s*4.2,5).rotateZ(Math.PI/2),new THREE.MeshBasicMaterial({color:0xffc060}));st.position.copy(p);st.quaternion.copy(o.quaternion);G.add(st);for(const k of[-1,1]){const f=new THREE.Mesh(new THREE.CircleGeometry(s*.26,14),new THREE.MeshBasicMaterial({color:new THREE.Color(i%2?0x3fd0c0:0xffd040).multiplyScalar(1.3),side:2}));f.position.copy(new THREE.Vector3(k*s*2.1,0,0).applyQuaternion(o.quaternion).add(p));f.quaternion.copy(o.quaternion);G.add(f);}}
  G.add(new THREE.Mesh(new THREE.TubeGeometry(c,80,.03,5),new THREE.MeshBasicMaterial({color:0xffb060})));
  const face=canvasTex(512,512,x=>{x.clearRect(0,0,512,512);const E=(a,b,rx,ry,col,rot=0)=>{x.fillStyle=col;x.beginPath();x.ellipse(a,b,rx,ry,rot,0,7);x.fill();};for(let i=0;i<15;i++){const a=Math.PI*(.9+i/14*1.2)+(i%2?.02:0);x.fillStyle=['#ffcf3a','#ff7a2a','#25b0a0'][i%3];x.beginPath();x.moveTo(256+Math.cos(a-.12)*120,270+Math.sin(a-.12)*120);x.lineTo(256+Math.cos(a)*246,270+Math.sin(a)*236);x.lineTo(256+Math.cos(a+.12)*120,270+Math.sin(a+.12)*120);x.fill();}
    x.strokeStyle='#ffe08a';x.lineCap='round';for(const s of[-1,1]){x.lineWidth=22;x.beginPath();x.moveTo(256+s*60,150);x.quadraticCurveTo(256+s*90,70,256+s*150,40);x.stroke();x.lineWidth=14;x.beginPath();x.moveTo(256+s*100,95);x.lineTo(256+s*86,46);x.stroke();}
    E(256,270,150,142,'#d8232f');E(256,372,112,82,'#f0532d');E(256,404,84,40,'#5a0a18');x.fillStyle='#fffbe8';for(let i=0;i<7;i++){x.beginPath();x.moveTo(184+i*21,378);x.lineTo(204+i*21,378);x.lineTo(194+i*21,404);x.fill();}E(256,432,46,20,'#ff8aa0');for(const s of[-1,1]){E(256+s*66,228,48,44,'#fff8e0');E(256+s*58,234,24,26,'#141018');E(256+s*50,224,8,8,'#fff');x.strokeStyle='#ffd23a';x.lineWidth=18;x.beginPath();x.moveTo(256+s*20,196);x.quadraticCurveTo(256+s*70,150,256+s*128,184);x.stroke();E(256+s*32,322,28,22,'#ffb52e');E(256+s*32,326,11,9,'#5a0a18');x.strokeStyle='#ffe08a';x.lineWidth=9;x.beginPath();x.moveTo(256+s*64,336);x.bezierCurveTo(256+s*150,330,256+s*170,400,256+s*226,372);x.stroke();}E(256,176,26,26,'#25b0a0');E(256,176,12,12,'#fff2b8');});
  const h=c.getPoint(1),m=new THREE.Mesh(new THREE.PlaneGeometry(head,head),new THREE.MeshBasicMaterial({map:face,alphaTest:.5,side:2,color:new THREE.Color(I,I,I)}));m.position.copy(h).addScaledVector(eye.clone().sub(h).normalize(),.8);m.lookAt(eye);m.rotateZ(.12);G.add(m);return G;}
// golden autumn-touched plane leaf and a small iron balcony packed with pots; balcony faces +Z, floor at y 0
let goldT=null;export function goldLeaf(){if(goldT)return goldT;const R=rng(78);return goldT=canvasTex(256,256,x=>{x.clearRect(0,0,256,256);for(let i=0;i<46;i++){const a=R()*6.28,r=Math.sqrt(R())*96,l=20+R()*14;x.save();x.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);x.rotate(R()*6.28);x.fillStyle=['#ffcf4a','#f7b02e','#ffe07a','#b9c74a','#8fb544','#f29a35'][Math.floor(R()*6)];x.beginPath();for(let k=0;k<=10;k++){const t=k/10*6.283,rr=l*(k%2?.55:1)*(.8+.2*Math.cos(t));x.lineTo(Math.cos(t)*rr*.8,Math.sin(t)*rr*.7);}x.fill();x.restore();}});}
export function balcony({w=1.5,d=.5,seed=1,flowers=['#ff4a5a','#ff7a88','#ffd0d8','#e8283c']}={}){const R=rng(seed*7+3),G=new THREE.Group(),iron=new THREE.MeshStandardMaterial({color:0x24382f,roughness:.5,metalness:.5}),slab=new THREE.MeshStandardMaterial({color:0xa79b8a,roughness:.9});const gs=[];const bar=(x,y,z,sx,sy,sz)=>{const g=new THREE.BoxGeometry(sx,sy,sz);g.translate(x,y,z);gs.push(g);};
  const s=new THREE.Mesh(new THREE.BoxGeometry(w,.09,d),slab);s.position.set(0,-.045,d/2);s.castShadow=true;G.add(s);const n=Math.round(w/.11);for(let i=0;i<=n;i++)bar(-w/2+i*w/n,.4,d-.02,.014,.8,.014);for(const k of[-1,1])for(let i=0;i<4;i++)bar(k*w/2,.4,i*d/4,.014,.8,.014);for(const y of[.06,.8]){bar(0,y,d-.02,w+.03,.03,.035);for(const k of[-1,1])bar(k*w/2,y,d/2,.035,.03,d);}
  const m=new THREE.Mesh(mergeGeometries(gs),iron);m.castShadow=true;G.add(m);
  const pots=[[0xb8623c],[0x3f7f8c],[0xe9e0cc],[0xc98a3a]],bl=[],fl=[];const k=Math.round(w/.36);for(let i=0;i<k;i++){const x=-w/2+.2+i*(w-.4)/(k-1),r=.085+.03*R(),h=.17+.06*R(),top=i%2;const y=top?.82:.0,z=d-.14+(top?.05:0);const p=new THREE.Mesh(new THREE.CylinderGeometry(r*1.15,r*.8,h,18),new THREE.MeshStandardMaterial({color:pots[Math.floor(R()*4)][0],roughness:.7}));p.position.set(x,y+h/2,z);p.castShadow=true;G.add(p);const c=[x,y+h+.14,z+.02,.19,.17,.17];bl.push(c);if(R()<.7)bl.push([x+.05,y+h-.18,z+.12,.10,.26,.07]);for(let q=0;q<7;q++)fl.push([x+(R()-.5)*.36,y+h+.12+R()*.22,z+.05+(R()-.3)*.2]);if(R()<.6)for(let q=0;q<4;q++)fl.push([x+(R()-.5)*.2,y+h-.30+R()*.3,z+.15]);}
  G.add(leafCloud(bl,{seed:seed+20,size:.17,count:Math.round(70*k),glow:.16}));G.add(cards(fl,blossomCard(flowers),{size:.15,seed:seed+4,glow:.25}));return G;}
