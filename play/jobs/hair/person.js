// A customer in the chair: face with 17 mixable expressions, body in the chair, salon cape, and a map of the head used by the hair.
import {THREE,V,clamp,lerp,ss,U,GL,gz,image,lin} from './common.js';
const ROOT=new URL('./',import.meta.url);let IDX=null;
export const MORPHS=['BRW_Angry','BRW_Fun','BRW_Joy','BRW_Sorrow','BRW_Surprised','EYE_Close','EYE_Joy','EYE_Sorrow','EYE_Surprised','MTH_A','MTH_Down','MTH_E','MTH_Fun','MTH_I','MTH_Joy','MTH_O','MTH_Sorrow'];
const MI=Object.fromEntries(MORPHS.map((m,i)=>[m,i]));
// Faces are friendly: every mix stays well inside what the face can do.
export const FACES={
 calm:{MTH_Fun:.45,BRW_Joy:.3},smile:{MTH_Fun:.85,BRW_Joy:.5},happy:{MTH_Fun:1,BRW_Joy:.7},joy:{MTH_Joy:.85,EYE_Joy:1,BRW_Joy:.8},laugh:{MTH_Joy:1,EYE_Joy:1,BRW_Surprised:.35},
 wow:{EYE_Surprised:.7,BRW_Surprised:.9,MTH_O:.55,MTH_Joy:.25},shock:{EYE_Surprised:1,BRW_Surprised:1,MTH_O:1},eek:{EYE_Surprised:.8,BRW_Sorrow:.5,BRW_Surprised:.5,MTH_I:.8,MTH_Down:.3},worry:{BRW_Sorrow:.55,BRW_Surprised:.4,MTH_Down:.55,EYE_Sorrow:.2},sad:{BRW_Sorrow:.65,BRW_Surprised:.35,EYE_Sorrow:.55,MTH_Sorrow:.7},
 pout:{BRW_Angry:.45,MTH_Down:.8},hm:{BRW_Surprised:.35,BRW_Angry:.2,MTH_Down:.3},smug:{BRW_Fun:.7,MTH_Fun:1,EYE_Close:.25},relax:{EYE_Close:1,MTH_Fun:.7,BRW_Joy:.5},scared:{BRW_Sorrow:.6,BRW_Surprised:.5,EYE_Surprised:.45,MTH_Down:.6},squint:{EYE_Joy:.85,BRW_Sorrow:.3,MTH_I:.45},ticklish:{EYE_Joy:1,MTH_Joy:.6,BRW_Sorrow:.5}};
export async function index(){return IDX??=await(await fetch(new URL('p/people.json',ROOT))).json();}
const LIB=new Map();
export function loadPerson(name){if(!LIB.has(name))LIB.set(name,load(name).catch(e=>{LIB.delete(name);throw e;}));return LIB.get(name);}
async function load(name){const h=(await index())[name];const[b,im]=await Promise.all([gz(new URL(`p/${name}.bin`,ROOT)),image(new URL(`p/${name}.webp`,ROOT))]);const{n,nf,off,q:Q}=h;
  const un=(A,o,cnt,s,scale,delta)=>{const a=new A(b,o,cnt*s),r=new Float32Array(cnt*s);for(let k=0;k<s;k++){let v=0;for(let i=0;i<cnt;i++){v=delta?(A===Int16Array?(v+a[k*cnt+i])<<16>>16:A===Int8Array?(v+a[k*cnt+i])<<24>>24:(v+a[k*cnt+i])&65535):a[k*cnt+i];r[i*s+k]=v*scale;}}return r;};
  const pos=un(Int16Array,off[0],n,3,1/Q,1),nor=un(Int8Array,off[1],n,3,1/127,1),uv=un(Uint16Array,off[2],n,2,1/65535,1),id=new Uint8Array(b,off[3],n),w=new Uint8Array(b,off[4],n),arm=[un(Int16Array,off[5],n-nf,3,1/Q,1),un(Int16Array,off[6],n-nf,3,1/Q,1)];
  const mor=h.ms.map((s,i)=>un(Int8Array,off[7+i],nf,3,s,0));const ni=h.i0+h.i1,dI=new Int16Array(b,off[7+h.ms.length],ni),I=new Uint16Array(ni);{let v=0;for(let i=0;i<ni;i++)I[i]=v=(v+dI[i])&65535;}
  const tex=new THREE.Texture(im);tex.flipY=false;tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=4;tex.premultiplyAlpha=false;tex.needsUpdate=true;
  return{name,h,pos,nor,uv,id,w,arm,mor,I,tex,map:headMap(pos,id,w,I,h)};}
// ---------- how far the skin is from the middle of the head, in every direction
const HM=72;
const octEnc=(x,y,z)=>{const s=1/(Math.abs(x)+Math.abs(y)+Math.abs(z)+1e-9);x*=s;y*=s;z*=s;if(y<0){const a=(1-Math.abs(z))*(x>=0?1:-1),c=(1-Math.abs(x))*(z>=0?1:-1);x=a;z=c;}return[(x*.5+.5)*(HM-1),(z*.5+.5)*(HM-1)];};
function headMap(P,ID,W,I,h){let top=-9,back=9,front=-9,wide=0;const ey=h.eye[1];for(let i=0;i<ID.length;i++)if((ID[i]===1||ID[i]===2)&&W[i]>250){const y=P[i*3+1];top=Math.max(top,y);if(y>ey+.02){back=Math.min(back,P[i*3+2]);front=Math.max(front,P[i*3+2]);}if(y>ey+.03)wide=Math.max(wide,Math.abs(P[i*3]));}
  const c=[0,lerp(ey,top,.32),(back+front)/2],R=new Float32Array(HM*HM);
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],d=I[t+2];if(ID[a]!==1&&ID[a]!==2||W[a]<245||W[b]<245||W[d]<245)continue;const ax=P[a*3]-c[0],ay=P[a*3+1]-c[1],az=P[a*3+2]-c[2],bx=P[b*3]-c[0]-ax,by=P[b*3+1]-c[1]-ay,bz=P[b*3+2]-c[2]-az,dx=P[d*3]-c[0]-ax,dy=P[d*3+1]-c[1]-ay,dz=P[d*3+2]-c[2]-az;
    const n=Math.min(24,Math.ceil(Math.max(Math.hypot(bx,by,bz),Math.hypot(dx,dy,dz))/.0016));for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n,x=ax+bx*u+dx*v,y=ay+by*u+dy*v,z=az+bz*u+dz*v,[X,Y]=octEnc(x,y,z),k=Math.round(Y)*HM+Math.round(X),r=Math.hypot(x,y,z);if(r>R[k])R[k]=r;}}
  for(let pass=0;pass<60;pass++){let holes=0;const O=R.slice();for(let y=0;y<HM;y++)for(let x=0;x<HM;x++){const k=y*HM+x;if(O[k]>0)continue;let s=0,q=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){let X=x+i,Y=y+j;if(X<0||X>=HM){X=clamp(X,0,HM-1);Y=HM-1-Y;}if(Y<0||Y>=HM){Y=clamp(Y,0,HM-1);X=HM-1-X;}const v=O[clamp(Y,0,HM-1)*HM+clamp(X,0,HM-1)];if(v>0){s+=v;q++;}}if(q)R[k]=s/q;else holes++;}if(!holes)break;}
  const soft=a=>{const O=a.slice();for(let y=0;y<HM;y++)for(let x=0;x<HM;x++){let s=0,q=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=HM||Y>=HM)continue;const w=(i?1:2)*(j?1:2);s+=O[Y*HM+X]*w;q+=w;}a[y*HM+x]=s/q;}};soft(R);
  const rad=(x,y,z)=>{const s=1/(Math.abs(x)+Math.abs(y)+Math.abs(z)+1e-9);x*=s;y*=s;z*=s;if(y<0){const a=(1-Math.abs(z))*(x>=0?1:-1);z=(1-Math.abs(x))*(z>=0?1:-1);x=a;}const X=(x*.5+.5)*(HM-1),Y=(z*.5+.5)*(HM-1),i=Math.min(X|0,HM-2),j=Math.min(Y|0,HM-2),u=X-i,v=Y-j,k=j*HM+i;return(R[k]*(1-u)+R[k+1]*u)*(1-v)+(R[k+HM]*(1-u)+R[k+HM+1]*u)*v;};
  const at=(x,y,z,o=V())=>{const l=Math.hypot(x,y,z),r=rad(x,y,z);return o.set(c[0]+x/l*r,c[1]+y/l*r,c[2]+z/l*r);};
  const e=.05,A=V(),B=V(),D=V();const normal=(x,y,z,o=V())=>{const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;const t=Math.abs(y)<.9?[0,1,0]:[1,0,0];let ux=y*t[2]-z*t[1],uy=z*t[0]-x*t[2],uz=x*t[1]-y*t[0];const q=Math.hypot(ux,uy,uz);ux/=q;uy/=q;uz/=q;const vx=y*uz-z*uy,vy=z*ux-x*uz,vz=x*uy-y*ux;at(x+ux*e,y+uy*e,z+uz*e,A);at(x-ux*e,y-uy*e,z-uz*e,B);A.sub(B);at(x+vx*e,y+vy*e,z+vz*e,B);at(x-vx*e,y-vy*e,z-vz*e,D);B.sub(D);o.crossVectors(A,B).normalize();if(o.x*x+o.y*y+o.z*z<0)o.negate();return o;};
  return{c,R,rad,at,normal,top,back,front,wide,ey};}
// ---------- skin, eyes and clothes
const VERT=`attribute vec2 aI;attribute vec4 aCap;varying vec3 vP,vN,vL;varying vec2 vU;varying float vI;varying vec4 vCap;varying float vHide;uniform float uCape,uHem;uniform mat4 uHead,uBody;uniform vec2 uLook;uniform float uTime;
void main(){vU=uv;vI=aI.x;vCap=aCap;vec3 p=position;vL=p;if(aI.x>4.5&&aI.x<6.5)p.xy+=uLook*(aI.x>5.5?.55:1.);p+=normal*max(0.,aI.x-4.)*step(aI.x,8.5)*.00012;vec4 a=uHead*vec4(p,1.),b=uBody*vec4(p,1.);float w=aI.y*aI.y*(3.-2.*aI.y);vHide=uCape*step(aI.x,1.5)*step(aI.y,.30)*step(uHem,p.y);vec4 q=mix(b,a,w);vP=q.xyz;vN=mix(mat3(uBody)*normal,mat3(uHead)*normal,w);gl_Position=projectionMatrix*viewMatrix*q;}`;
const FRAG=`${GL}varying vec3 vP,vN,vL;varying vec2 vU;varying float vI;varying vec4 vCap;varying float vHide;uniform sampler2D uMap;uniform float uBrow,uWet,uBlush,uFlash;uniform vec3 uBrowC,uMouthP;uniform sampler2D uPaint;
void main(){if(vHide>.5)discard;vec4 t=texture2D(uMap,vU);float id=floor(vI+.5);vec3 a=t.rgb*t.rgb;float al=clamp((t.a-.3)/.7,0.,1.);bool ov=id>4.5&&id<8.5;
 #ifdef OVER
 if(!ov)discard;if(id==8.){if(uBrow<.02)discard;al*=uBrow;a=mix(a,uBrowC,.92);}if(al<.02)discard;
 #else
 if(ov||al<.5)discard;al=1.;
 #endif
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;bool skin=id==1.||id==2.;
 if(skin){float n=vno(vL.xz*900.)*.5+vno(vL.xy*900.+7.)*.5;float k=vCap.a;k=clamp(k*1.35-(1.-k)*n*.9,0.,1.);a=mix(a,vCap.rgb*vCap.rgb*(.75+.5*n),k);
  vec2 q=(vL.xy-uMouthP.xy);q.x=abs(q.x)-.040*uMouthP.z;q.y-=.020;a=mix(a,a*vec3(1.25,.72,.70),uBlush*(1.-smoothstep(.006,.022,length(q*vec2(.8,1.2))))*step(0.,vL.z)*step(1.5,id));}
 if(id==1.){float lo=1.-smoothstep(-.42,-.14,vL.y);a*=mix(vec3(1.),vec3(.93,.77,.68),lo);a=mix(a,a*vec3(1.08,.76,.68),lo*smoothstep(.45,1.,vno(vL.xz*70.))*.6);}
 float nl=dot(N,uL),sh=shadow(vP+N*.003,id>1.5?.0030:.0016);
 float d=skin||id>1.5&&id<9.?smoothstep(-.12,.38,nl)*mix(.30,1.,sh)*.58:smoothstep(-.04,.30,nl)*.55*sh+smoothstep(.3,1.,nl)*.25*sh;
 vec3 am=amb(N);am=mix(am,vec3(dot(am,vec3(.34))),.25);vec3 c=a*(uLC*d+am*(skin?1.18:.95));if(skin)c+=a*vec3(.30,.07,.03)*(1.-abs(d*2.-.75))*.5;
 float fr=pow(1.-max(dot(N,V),0.),3.);if(!ov){c+=a*uRC*fr*smoothstep(-.2,.6,dot(N,uRD))*1.5;}
 if(id==5.||id==6.||id==4.)c=a*(uLC*.36+.52)*(id==4.?mix(.80,1.,smoothstep(-.4,.3,nl)):1.);if(id==6.)c=vec3(1.6);
 if(id==9.){vec3 R=reflect(-V,N);c+=envr(R)*.12;}
 if(skin&&uWet>.01){vec3 H=normalize(V+uL);c+=uLC*pow(max(dot(N,H),0.),60.)*.35*uWet*sh;}
 c=mix(c,vec3(1.),uFlash);gl_FragColor=vec4(film(c),al);}`;
const DEPTH=`varying float vHide;void main(){if(vHide>.5)discard;gl_FragColor=vec4(1.);}`;
// faces that look sterner than their owners feel
// on these heads the wide open smile shows only the lower teeth, like a grimace: they smile with a closed mouth
const CLOSED=new Set(['theo','leo','anatol','kai','sam']);
const BIAS={theo:{BRW_Sorrow:.28,EYE_Surprised:.08},sam:{BRW_Sorrow:.45,EYE_Surprised:.12},anatol:{BRW_Sorrow:.25,EYE_Surprised:.10},kai:{EYE_Surprised:.10}};
export class Person{
  constructor(L){this.L=L;this.name=L.name;this.map=L.map;const h=L.h,n=h.n;this.h=h;const g=this.geo=new THREE.BufferGeometry();this.P=Float32Array.from(L.pos);const aI=new Float32Array(n*2);for(let i=0;i<n;i++){aI[i*2]=L.id[i];aI[i*2+1]=L.w[i]/255;}
    g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(L.nor,3));g.setAttribute('uv',new THREE.BufferAttribute(L.uv,2));g.setAttribute('aI',new THREE.BufferAttribute(aI,2));this.cap=new Uint8Array(n*4);g.setAttribute('aCap',this.ca=new THREE.BufferAttribute(this.cap,4,true).setUsage(THREE.DynamicDrawUsage));g.setIndex(new THREE.BufferAttribute(L.I,1));
    const u=this.u={...U,uMap:{value:L.tex},uLook:{value:new THREE.Vector2()},uBrow:{value:1},uBrowC:{value:lin(0x1a1518)},uWet:{value:0},uBlush:{value:0},uFlash:{value:0},uCape:{value:1},uHem:{value:h.hip[1]-.04},uMouthP:{value:V(h.mouth[0],h.mouth[1],h.h<1.5?1.05:1)}};
    const mk=(defs,tr)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VERT,fragmentShader:FRAG,defines:defs,transparent:tr,depthWrite:!tr,side:THREE.DoubleSide});
    this.root=new THREE.Group();const add=(a,b,m,o)=>{const gg=new THREE.BufferGeometry();for(const k in g.attributes)gg.setAttribute(k,g.attributes[k]);gg.setIndex(g.index);gg.setDrawRange(a,b);const q=new THREE.Mesh(gg,m);q.frustumCulled=false;q.renderOrder=o;this.root.add(q);return q;};
    this.solid=add(0,h.i0,mk({},false),2);this.over=add(h.i0,h.i1,mk({OVER:1},true),3);this.solid.customDepthMaterial=null;
    this.depthMat=new THREE.ShaderMaterial({uniforms:u,vertexShader:VERT,fragmentShader:DEPTH,side:THREE.DoubleSide});
    this.w=new Float32Array(MORPHS.length);this.tw=new Float32Array(MORPHS.length);this.arm=0;this.armK=0;this.armT=0;this.blinkT=2;this.blink=0;this.face='calm';this.talkT=0;this.look=new THREE.Vector2();this.lookT=new THREE.Vector2();this.setFace('calm');this.mouthK=0;}
  setFace(f){this.face=f;const p=FACES[f]||FACES.calm;this.tw.fill(0);for(const k in p)this.tw[MI[k]]=p[k];if(CLOSED.has(this.name)){const t=this.tw;if(t[MI.MTH_Joy]){if(f==='laugh')t[MI.MTH_O]=.75;else if(!t[MI.MTH_O])t[MI.MTH_Fun]=1;t[MI.MTH_Joy]=0;}if(t[MI.MTH_O])t[MI.MTH_Fun]=0;}const b=BIAS[this.name];if(b)for(const k in b)this.tw[MI[k]]=Math.min(1,this.tw[MI[k]]+b[k]);}
  talk(s){this.talkT=s;}
  setArm(k,v){if(k!==undefined)this.armK=k;this.armT=v;}
  update(dt){const L=this.L,w=this.w,t=this.tw,k=1-Math.exp(-dt*11);let ch=false;for(let i=0;i<w.length;i++){const d=t[i]-w[i];if(Math.abs(d)>.002){w[i]+=d*k;ch=true;}}
    this.blinkT-=dt;if(this.blinkT<0){this.blinkT=1.8+Math.random()*3.5;this.blink=1;}let bl=0;if(this.blink>0){this.blink-=dt*6.5;bl=Math.sin(clamp(this.blink)*Math.PI);ch=true;}
    let mo=0;if(this.talkT>0){this.talkT-=dt;const q=performance.now()*.001;mo=(.5+.5*Math.sin(q*17))*(.55+.45*Math.sin(q*6.1+1));ch=true;if(this.talkT<=0)this._last=1;}
    const a0=this.arm;if(this.arm!==this.armT){const d=this.armT-this.arm;this.arm=Math.abs(d)<.01?this.armT:this.arm+d*(1-Math.exp(-dt*9));}
    this.look.lerp(this.lookT,1-Math.exp(-dt*14));this.u.uLook.value.copy(this.look);
    if(ch||this._last){this._last=0;const nf=this.h.nf*3,P=this.P,B=L.pos;P.set(B.subarray(0,nf));const eyesShut=Math.max(w[MI.EYE_Close],w[MI.EYE_Joy]);for(let m=0;m<w.length;m++){let x=w[m];if(m===MI.EYE_Close)x=Math.max(x,bl*(1-eyesShut));if(m===MI.EYE_Surprised)x*=1-bl;if(m>=9&&mo){x*=1-mo*.6;if(CLOSED.has(this.name)){if(m===MI.MTH_O)x+=mo*.6;}else{if(m===MI.MTH_A)x+=mo*.45;if(m===MI.MTH_O)x+=mo*.12;}}if(x<.004)continue;const D=L.mor[m];for(let i=0;i<nf;i++)P[i]+=D[i]*x;}this.pa.clearUpdateRanges();this.pa.addUpdateRange(0,nf);this.pa.needsUpdate=true;}
    if(a0!==this.arm){const nf=this.h.nf*3,P=this.P,B=L.pos,D=L.arm[this.armK];for(let i=nf,j=0;i<P.length;i++,j++)P[i]=B[i]+D[j]*this.arm;this.pa.clearUpdateRanges();this.pa.needsUpdate=true;}}
  dispose(){this.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});this.geo.dispose();}
}
