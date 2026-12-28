// Shared numbers, light and small helpers of the hair salon.
import * as THREE from 'three';
export {THREE};
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const rng=(s=1)=>{s=(s*2654435761)>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};};
export const lin=c=>new THREE.Color(c); // three keeps colours linear
const v=(x,y,z)=>({value:V(x,y,z)});
export const HEADY=1.20; // height of the head joint above the floor; the chair is pumped up or down for small and tall people
export const U={uL:v(-.55,.62,.56),uLC:v(1.95,1.62,1.26),uAT:v(.52,.52,.62),uAB:v(.38,.25,.28),uRD:v(.75,.25,-.62),uRC:v(.95,.55,.85),uTime:{value:0},uExp:{value:1},uSh:{value:null},uShM:{value:new THREE.Matrix4()},uShOn:{value:0},uShPx:{value:1/768},uHead:{value:new THREE.Matrix4()},uBody:{value:new THREE.Matrix4()},uClip:{value:new THREE.Vector4(0,1,0,99)}};
U.uL.value.normalize();U.uRD.value.normalize();
export const GL=`
uniform vec3 uL,uLC,uAT,uAB,uRD,uRC;uniform float uTime,uExp,uShOn,uShPx;uniform mat4 uShM;uniform highp sampler2DShadow uSh;
float shadow(vec3 p,float b){if(uShOn<.5)return 1.;vec3 c=(uShM*vec4(p,1.)).xyz;if(c.x<.01||c.y<.01||c.x>.99||c.y>.99||c.z>1.)return 1.;c.z-=b;float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))-.5;s+=texture(uSh,vec3(c.xy+o*uShPx*2.2,c.z));}return s*.25;}
vec3 film(vec3 x){x*=uExp;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);float l=dot(x,vec3(.2126,.7152,.0722));x*=mix(vec3(.95,.96,1.08),vec3(1.04,1.,.95),smoothstep(.05,.6,l));x=max(mix(vec3(l),x,1.03),0.);return pow(x,vec3(1./2.2));}
vec3 amb(vec3 n){return mix(uAB,uAT,n.y*.5+.5);}
vec3 envr(vec3 d){vec3 c=mix(vec3(.10,.05,.05),vec3(.16,.34,.34),smoothstep(-.4,.3,d.y));c=mix(c,vec3(.65,.5,.42),smoothstep(.55,1.,d.y));float w=smoothstep(.25,.45,d.z)*smoothstep(-.15,.05,d.y)*smoothstep(.75,.6,d.y);w*=smoothstep(.04,.07,abs(fract(d.x*1.6)-.5));return c+vec3(3.2,2.4,1.5)*w*smoothstep(.5,-.6,d.x);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vno(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
// Everything solid that moves (chair, tools, cat, bottles) uses this one material: colour, gloss and metal are stored per vertex.
export function solid(o={}){return new THREE.ShaderMaterial({uniforms:{...U,...(o.uniforms||{})},side:o.double?2:0,transparent:!!o.transparent,vertexColors:true,defines:o.defines||{},
 vertexShader:`attribute vec2 aG;varying vec3 vP,vN,vC;varying vec2 vG;uniform float uTime;${o.vpars||''}
void main(){vC=color;vG=aG;vec3 p=position,n=normal;mat4 M=modelMatrix;
#ifdef USE_INSTANCING
 M=modelMatrix*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
${o.vert||''}
 vec4 w=M*vec4(p,1.);vP=w.xyz;vN=mat3(M)*n;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`${GL}varying vec3 vP,vN,vC;varying vec2 vG;${o.pars||''}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;vec3 a=vC;float al=1.;float g=vG.x,m=vG.y;vec3 em=vec3(0.);${o.frag||''}
 float sh=shadow(vP+N*.004,.0012);float nl=dot(N,uL);vec3 c=a*(1.-m*.75)*(uLC*max(nl,0.)*sh+amb(N)*1.05);vec3 R=reflect(-V,N);float F=pow(1.-max(dot(N,V),0.),4.);vec3 f0=mix(vec3(.04),a*1.1,m);
 c+=envr(R)*(f0+(1.-f0)*F*.8)*g*(m>.5?1.:.8);vec3 H=normalize(V+uL);c+=uLC*(f0*2.+.06)*pow(max(dot(N,H),0.),mix(8.,160.,g))*g*sh*step(0.,nl)*2.;c+=a*uRC*pow(max(dot(N,uRD),0.),2.)*.5;c+=em;gl_FragColor=vec4(film(c),al);}`});}
// Join many small shapes into one mesh. part: [geometry, colour, {p,r,s,g,m}] g gloss, m metal
export function join(parts){let nv=0,ni=0;const L=parts.filter(Boolean).map(([g,c,o={}])=>{if(!g.index){const n=g.attributes.position.count,ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;g.setIndex(new THREE.BufferAttribute(ix,1));}nv+=g.attributes.position.count;ni+=g.index.count;return[g,c,o];});
 const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),G=new Float32Array(nv*2),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let a=0,b=0;const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),t=V(),n3=new THREE.Matrix3(),cc=new THREE.Color();
 for(const[g,c,o]of L){const s=o.s??1;if(o.M)M.copy(o.M);else M.compose(V(...(o.p||[0,0,0])),q.setFromEuler(e.set(...(o.r||[0,0,0]))),Array.isArray(s)?V(...s):V(s,s,s));n3.getNormalMatrix(M);const p=g.attributes.position,n=g.attributes.normal,vc=g.attributes.color,k=p.count,fl=M.determinant()<0;typeof c==='object'&&c.isColor?cc.copy(c):cc.set(c);
  for(let i=0;i<k;i++){t.fromBufferAttribute(p,i).applyMatrix4(M).toArray(P,(a+i)*3);t.fromBufferAttribute(n,i).applyMatrix3(n3).normalize().toArray(N,(a+i)*3);const sh=o.shade?o.shade(t.fromBufferAttribute(p,i)):1;C[(a+i)*3]=cc.r*sh*(vc?vc.getX(i):1);C[(a+i)*3+1]=cc.g*sh*(vc?vc.getY(i):1);C[(a+i)*3+2]=cc.b*sh*(vc?vc.getZ(i):1);G[(a+i)*2]=o.g??.25;G[(a+i)*2+1]=o.m??0;}
  const ix=g.index.array;for(let i=0;i<ix.length;i+=3){I[b+i]=a+ix[i];I[b+i+1]=a+ix[i+(fl?2:1)];I[b+i+2]=a+ix[i+(fl?1:2)];}a+=k;b+=ix.length;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aG',new THREE.BufferAttribute(G,2));g.setIndex(new THREE.BufferAttribute(I,1));return g;}
// box with round edges
export function rbox(w,h,d,r=.01,s=3){r=Math.min(r,w/2,h/2,d/2);const g=new THREE.BoxGeometry(1,1,1,s*2+1,s*2+1,s*2+1),p=g.attributes.position,n=g.attributes.normal,q=V(),c=V(),H=[w/2,h/2,d/2];const m=x=>{const i=Math.round((x+.5)*(s*2+1));return i<=s?[-1,i/s]:[1,(2*s+1-i)/s];};
 for(let i=0;i<p.count;i++){const a=[p.getX(i),p.getY(i),p.getZ(i)].map(m);q.set(...a.map(([sg,t])=>sg*Math.tan((1-t)*Math.PI/4)));const mx=Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z));if(mx>0){const face=[0,1,2].filter(k=>a[k][1]===0);if(!face.length)q.set(...a.map(([sg,t])=>sg*(1-t)));q.normalize();}c.set(...a.map(([sg],k)=>sg*(H[k]-r)));n.setXYZ(i,q.x,q.y,q.z);p.setXYZ(i,c.x+q.x*r,c.y+q.y*r,c.z+q.z*r);}return g;}
export const lathe=(pts,seg=24)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
export const tube=(pts,r,n=20,m=8,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),closed),n,r,m,closed);
export async function gz(url){const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const b=await r.arrayBuffer(),u=new Uint8Array(b);if(u[0]!==31||u[1]!==139)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
export const image=url=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(Error('no picture '+url));i.src=url;});
