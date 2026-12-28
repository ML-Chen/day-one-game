// The city's small lives: pigeons, gulls, sparrows, squirrels, butterflies, fireflies, a shop cat and dogs on a leash.
//   const animals=createAnimals({scene,nav,mat,P,U,World,on,spots,camera}); animals.setQuality(0..5); animals.update(dt,{P,people,cars});
//   animals.special: ten pigeons to photograph {id,x,y,z,tame,home}. animals.portrait(id). animals.pigeons: every bird. animals.nearestPigeon(camera).
//   animals.walkDog(person,{breed,color,seed,hand}).remove(). animals.feed(x,z).
// Every kind is one instanced mesh; wings, legs, head bob and pecking happen in the vertex shader.
import * as THREE from 'three';
import {Geo,makePet,followPet,clamp,mix,ss,hex,cm,smin,ell,cone,n3} from './pets.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,{sin,cos,abs,hypot,atan2,min,max,floor,exp,PI}=Math,turn=(a,b)=>atan2(sin(b-a),cos(b-a));
const rng=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// real colour patterns of New York street pigeons
export const PIGEONS=[{id:'bluebar',label:'Blue bar'},{id:'checker',label:'Checker'},{id:'darkcheck',label:'Dark checker'},{id:'redbar',label:'Red bar'},{id:'redcheck',label:'Red checker'},{id:'white',label:'White'},{id:'pied',label:'Pied'},{id:'spread',label:'Black'},{id:'grizzle',label:'Grizzle'},{id:'brown',label:'Brown'}];
const PID=Object.fromEntries(PIGEONS.map((p,i)=>[p.id,i])),COMMON=[0,0,0,0,1,1,1,1,2,2,0,1,3,4,8]; // most of a flock is plain
const HOMES=[['bluebar',-71,668],['redbar',-97,690],['pied',-60,640],['brown',-110,655],['checker',482,415],['white',505,432],['darkcheck',636,303],['redcheck',652,288],['spread',684,455],['grizzle',700,440]];
// ---------- bird shape. aP: part (0 body, 1/2 wings, 3/4 legs, 5 tail, 6 beak, 7 eye), head weight, u, v. aO: the same point with the wings open
function birdGeo(o={}){const{lod=0,hy=.290,hr=.0265,bx=.061,by=.066,bz=.108,span=.31,chord=1,wide=1,col=()=>[1,1,1],leg=1,beak=.024}=o,G=new Geo(3),AP=[],AO=[],W=[[0,1]],N=()=>G.p.length/3;const put=(n,part,f)=>{for(let i=AP.length/4;i<n;i++){const p=[G.p[i*3],G.p[i*3+1],G.p[i*3+2]],[h,u,v,q]=f(p,i);AP.push(part,h,u,v);AO.push(...(q||p));}};
  const f=(x,y,z)=>{let d=ell(x,y,z,0,.168,-.005,bx*wide,by,bz);d=smin(d,ell(x,y,z,0,.178,.05,.05*wide,.058,.055),.05);d=smin(d,cone(x,y,z,[0,.205,.062],[0,hy-.018,.080],.041*wide,.0245*wide),.045);d=smin(d,ell(x,y,z,0,hy,.088,hr,hr*1.04,hr*1.16),.018);return smin(d,cone(x,y,z,[0,.165,-.08],[0,.155,-.135],.030,.012),.03);};
  const path=lod?[[0,.160,-.105],[0,.168,-.02],[0,.186,.05],[0,(hy+.2)/2,.074],[0,hy,.088]]:[[0,.158,-.118],[0,.163,-.075],[0,.168,-.02],[0,.176,.032],[0,.200,.060],[0,(hy+.2)/2,.074],[0,hy-.010,.084],[0,hy+.003,.091]];
  G.wrap(f,path,{sides:lod?6:10,fan:lod?0:1,reach:.14,w:()=>W,col:(x,y,z,a,b,c)=>col('b',x,y,z,a,b,c)});put(N(),0,p=>[ss(.205,hy-.02,p[1]),0,0]);
  // wings: folded along the body, or spread. u goes from the leading to the trailing edge, v from shoulder to tip
  const us=lod?[0,.55,1]:[0,.34,.68,1],vs=lod?[0,.5,1]:[0,.26,.52,.76,1],lead=v=>.045+.034*sin(min(1,v*1.5)*PI*.8)-.16*v**2.6,trail=v=>(-.085-.012*sin(v*PI)-.05*v**3)*chord,S=.036;
  for(const s of[1,-1]){const id=vs.map(v=>us.map(u=>{const inn=min(1,v/.52),out=clamp((v-.52)/.48),z0=.052-.152*u,y0=mix(.226,.128+.018*u,inn),k=Math.sqrt(max(0,1-((y0-.172)/.078)**2)),x0=(bx*1.05+.002)*wide*k*(1-.55*max(0,-(z0+.02)/.1)**1.6)+.004,F=out>0?[mix(x0,.010+.012*(1-u),out)*s,mix(y0,.158+.012*(1-u),out),mix(z0,-.115-.085*u,out)]:[x0*s,y0,z0],O=[s*(S+v*span),.205,mix(lead(v),trail(v),u)],i=G.v(...F,s*.9,.35,-.1,col('w',u,v,0,0,0,0),W);AP.push(s>0?1:2,0,u,v);AO.push(...O);return i;}));for(let i=0;i<vs.length-1;i++)for(let j=0;j<us.length-1;j++){const a=id[i][j],b=id[i][j+1],c=id[i+1][j],d=id[i+1][j+1];s>0?G.t(a,c,b,c,d,b):G.t(a,b,c,c,b,d);}}
  // tail fan
  {const n=lod?1:3,r=[];for(let i=0;i<=n;i++){const u=i/n*2-1,c=k=>col('t',u,k,0,0,1,0),a=G.v(u*.017,.157-abs(u)*.004,-.10,u*.3,1,0,c(0),W);AP.push(5,0,u,0);AO.push(u*.020,.160,-.10);const b=G.v(u*.030,.143-abs(u)*.006,-.208+abs(u)*.006,u*.3,1,0,c(1),W);AP.push(5,0,u,1);AO.push(u*.085,.158,-.195+abs(u)*.03);r.push([a,b]);}for(let i=0;i<n;i++)G.t(r[i][0],r[i+1][0],r[i][1],r[i+1][0],r[i+1][1],r[i][1]);}
  for(const s of[1,-1]){const c=col('l',0,0,0,0,0,0),x=.024*wide*s,P=[[x,.125,.0],[x,.060*leg,-.014],[x,.005,.006]],r=[.0060,.0038,.0036],R=[];if(lod){const a=G.v(x-.004,.12,0,0,0,1,c,W),b=G.v(x+.004,.12,0,0,0,1,c,W),d=G.v(x,.0,.012,0,0,1,c,W);G.t(a,b,d);}else{P.forEach((p,i)=>R.push([0,1,2].map(j=>{const q=j/3*TAU;return G.v(p[0]+cos(q)*r[i],p[1],p[2]+sin(q)*r[i],cos(q),0,sin(q),c,W);})));for(let i=0;i<2;i++)for(let j=0;j<3;j++){const k=(j+1)%3;G.t(R[i][j],R[i][k],R[i+1][j],R[i][k],R[i+1][k],R[i+1][j]);}for(const[q,l]of[[0,.040],[.55,.034],[-.55,.034],[PI,.020]]){const a=G.v(x+cos(q)*.0036,.006,.006-sin(q)*.0036,0,1,0,c,W),b=G.v(x-cos(q)*.0036,.006,.006+sin(q)*.0036,0,1,0,c,W),d=G.v(x+sin(q)*l,.002,.006+cos(q)*l,0,1,0,c,W);G.t(a,d,b);}}put(N(),s>0?3:4,()=>[0,0,0]);}
  {const z=.088+hr*1.05,n=lod?3:5,ring=[...Array(n)].map((_,j)=>{const q=j/n*TAU+.5;return G.v(cos(q)*hr*.27,hy-.004+sin(q)*hr*.25,z,cos(q),sin(q),.4,col('k',0,0,0,0,0,0),W);});put(N(),6,()=>[1,0,0]);const t=G.v(0,hy-.012,z+beak,0,-.2,1,col('k',1,0,0,0,0,0),W);put(N(),6,()=>[1,1,0]);for(let j=0;j<n;j++)G.t(ring[j],ring[(j+1)%n],t);}
  if(!lod)for(const s of[1,-1]){const c=[s*hr*.90,hy+hr*.12,.088+hr*.38],n=V(s,.10,.42).normalize(),a=V(0,1,0).cross(n).normalize(),b=n.clone().cross(a),r=hr*.30,m=G.v(c[0]+n.x*r*.55,c[1]+n.y*r*.55,c[2]+n.z*r*.55,n.x,n.y,n.z,[.02,.015,.015],W);put(N(),7,()=>[1,0,0]);const k=[];for(let j=0;j<8;j++){const q=j/8*TAU,p=V(...c).addScaledVector(a,cos(q)*r).addScaledVector(b,sin(q)*r);k.push(G.v(p.x,p.y,p.z,n.x,n.y,n.z,col('e',0,0,0,0,0,0),W));}put(N(),7,()=>[1,1,0]);for(let j=0;j<8;j++)G.t(m,k[j],k[(j+1)%8]);}
  const g=new THREE.InstancedBufferGeometry(),F=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));F('position',G.p,3);F('normal',G.n,3);F('color',G.c,3);F('uv',new Float32Array(N()*2),2);F('aP',AP,4);F('aO',AO,3);g.setIndex(G.i);return g;}
// ---------- vertex motion shared by all birds. iA: open, flap phase, flap size, head shift. iB: peck, leg phase, pattern, seed
const BIRD_V=`attribute vec4 aP;attribute vec3 aO;attribute vec4 iA,iB;varying vec3 vO;varying vec4 vQ;varying vec2 vI;uniform float uHinge;
vec2 r2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void bird(inout vec3 p,inout vec3 n){vO=p;vQ=aP;vI=iB.zw;float k=aP.x;
 if(k>.5&&k<2.5){float s=k<1.5?1.:-1.;vec3 q=mix(p,aO,iA.x);float d=max(abs(q.x)-.036,0.),i=min(d,uHinge),e=d-i,a=(iA.z*sin(iA.y)+.10)*iA.x,b=a+iA.z*.75*sin(iA.y-1.1)*iA.x;if(iA.x>.02){q.x=s*(min(abs(q.x),.036)+i*cos(a)+e*cos(b));q.y+=i*sin(a)+e*sin(b);n=normalize(mix(n,vec3(-s*sin(b),cos(b),0.),iA.x));}p=q;}
 else if(k>4.5&&k<5.5)p=mix(p,aO,iA.x*.8);
 else if(k>2.5&&k<4.5){float s=k<3.5?0.:3.1416,h=max(.125-p.y,0.),w=step(.001,abs(iB.y));p.z+=sin(iB.y+s)*h*.42*(1.-iA.x)*w;p.y+=max(0.,cos(iB.y+s))*w*h*.16*(1.-iA.x);p.y=mix(p.y,.120+h*.10,iA.x*.9);p.z-=h*.8*iA.x;}
 if(k<2.5||k>4.5){float a=iB.x*.78;vec2 o=vec2(.118,-.005);p.yz=o+r2(p.yz-o,a);n.yz=r2(n.yz,a);float w=aP.y;if(w>0.){vec2 c=o+r2(vec2(.205,.055)-o,a);float g=iB.x*1.15*w;p.yz=c+r2(p.yz-c,g);n.yz=r2(n.yz,g);p.z+=iA.w*w;}}}
`;
const PIGEON_F=`varying vec3 vO;varying vec4 vQ;varying vec2 vI;
float ph(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+1.),f.x),f.y);}
vec3 pig(vec3 N,vec3 V){float P=floor(vI.x+.5),sd=vI.y,k=vQ.x;vec3 B=vec3(.27,.31,.38),W=vec3(.46,.50,.56),H=vec3(.16,.19,.25),K=vec3(.045,.047,.06),T=vec3(.30,.34,.41);float bars=1.,chk=0.,sheen=1.;
 if(P==1.)chk=.55;if(P==2.){chk=.88;W=vec3(.36,.40,.46);}if(P==3.){B=vec3(.58,.47,.43);W=vec3(.72,.63,.57);H=vec3(.40,.20,.16);K=vec3(.40,.13,.08);T=vec3(.62,.52,.48);}if(P==4.){B=vec3(.50,.31,.25);W=vec3(.68,.52,.45);H=vec3(.36,.15,.11);K=vec3(.36,.11,.07);T=vec3(.52,.36,.31);chk=.62;}
 if(P==5.){B=W=H=K=T=vec3(.86,.85,.82);bars=0.;sheen=.12;}if(P==7.){B=vec3(.060,.062,.075);W=vec3(.055,.056,.066);H=vec3(.045,.045,.055);T=vec3(.05);bars=0.;}if(P==8.){H=vec3(.62,.63,.65);B=vec3(.52,.55,.59);W=vec3(.72,.74,.76);}if(P==9.){B=vec3(.36,.29,.23);W=vec3(.54,.46,.38);H=vec3(.22,.15,.11);K=vec3(.17,.09,.055);T=vec3(.38,.31,.25);}
 vec3 c;if(k<.5||(k>2.5&&k<4.5&&vO.y>.095)){c=mix(B,H,smoothstep(.255,.272,vO.y));float nk=smoothstep(.190,.215,vO.y)*(1.-smoothstep(.250,.266,vO.y))*smoothstep(-.005,.035,vO.z);float q=.5+.5*sin(dot(N,V)*7.+vO.y*85.+sd*3.);c=mix(c,mix(vec3(.05,.34,.22),vec3(.40,.13,.40),q),nk*.80*sheen);if(vO.z<-.05&&vO.y>.17&&P<3.)c=mix(c,vec3(.62,.64,.67),.7);}
 else if(k<2.5){float u=vQ.z,v=vQ.w;c=W;if(chk>0.){vec2 g=vec2(u*7.,v*9.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float t=step(f.x+abs(f.y-.5)*1.1,chk+.18);c=mix(c,K,t*step(v,.60)*step(.06,u));}float b=max(smoothstep(.060,.035,abs(u-.60)),smoothstep(.070,.045,abs(u-.84)));c=mix(c,K,b*bars*step(v,.58));float pr=smoothstep(.56,.66,v);c=mix(c,P==3.||P==4.?W*.92:mix(K,vec3(.20,.21,.24),.45),pr*(P==5.?0.:P==7.?0.:.9));c*=.94+.10*sin(v*60.+u*2.);}
 else if(k<4.5)c=vec3(.60,.15,.14);
 else if(k<5.5){c=mix(T,K,smoothstep(.74,.80,vQ.w)*(1.-smoothstep(.93,.97,vQ.w)*.5)*(P==5.?0.:P==3.||P==4.?.35:1.));c*=.95+.08*step(.5,fract(vQ.z*3.));}
 else if(k<6.5)c=vQ.z<.22?vec3(.78,.76,.74):P==5.||P==3.||P==4.?vec3(.62,.42,.38):vec3(.07,.065,.07);
 else c=vQ.z<.50?vec3(.012):vQ.z<.80?vec3(.92,.30,.04):vec3(.55,.52,.52);
 if(P==6.&&k<5.6){vec2 q=k<2.5&&k>.5?vec2(vQ.z*2.2+k*3.,vQ.w*3.):vO.zy*vec2(18.,16.)+vO.x*9.;c=mix(c,vec3(.86,.85,.83),smoothstep(.50,.56,pn(q+sd*37.)));}
 if(P==8.&&k<5.6)c=mix(c,vec3(.84,.84,.83),.75*step(.52,ph(floor(vec2(vO.z*230.+vO.x*90.,vO.y*230.)))));
 return c*(.93+.14*sd);}
`;
const TIP=/vec3 objectNormal\s*=\s*normal;\s*vec3 transformed\s*=\s*position;/;
function lively(m,decl,call){if(!TIP.test(m.vertexShader))console.warn('animals: shade.js changed, animals will not move their wings');m.vertexShader=m.vertexShader.replace('void main(){',decl+'void main(){').replace(TIP,`vec3 objectNormal=normal;vec3 transformed=position;${call}`);return m;}
class Herd{constructor(scene,g,m,max,name){this.max=max;this.A=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.B=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.A.usage=this.B.usage=THREE.DynamicDrawUsage;g.setAttribute('iA',this.A);g.setAttribute('iB',this.B);this.m=new THREE.InstancedMesh(g,m,max);this.m.instanceMatrix.usage=THREE.DynamicDrawUsage;this.m.frustumCulled=false;this.m.count=0;this.m.name=name;this.n=0;scene?.add(this.m);this.tris=g.index.count/3;}
  put(M,a,b,c,d,e,f,g,h){if(this.n>=this.max)return false;const i=this.n++,A=this.A.array,B=this.B.array,k=i*4;this.m.setMatrixAt(i,M);A[k]=a;A[k+1]=b;A[k+2]=c;A[k+3]=d;B[k]=e;B[k+1]=f;B[k+2]=g;B[k+3]=h;return true;}
  flush(){this.m.count=this.n;this.m.visible=this.n>0;if(this.n)for(const a of[this.m.instanceMatrix,this.A,this.B])a.needsUpdate=true;this.n=0;}}
