// Indoor toolkit: room shells, furniture, small props, and an accumulated-light renderer.
// The light rig averages N passes. Each pass moves the sun, sky, lamp and bounce lights a little, so the
// average has soft shadows and real bounce light. In a shipped game this is what a baked lightmap would hold.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
// The rig already shadows ambient light with real rays, so screen-space AO (which also leaves dotted edges behind depth of field) becomes a plain copy here.
{let q=null;GTAOPass.prototype.render=function(R,write,read){q=q||new FullScreenQuad(new THREE.ShaderMaterial({uniforms:{t:{value:null}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=texture2D(t,v);}',depthTest:false,depthWrite:false,toneMapped:false}));q.material.uniforms.t.value=read.texture;R.setRenderTarget(this.renderToScreen?null:write);q.render(R);};}
// People come through lib/people.js so the art style can be swapped with ?who=
export async function people(ctx){const C=await import('/lib/people.js');await C.ready(ctx);let X={};try{X=await import(`/lib/${C.WHO}.js`);}catch(e){}
  return {...C,reach:X.reach||(()=>{}),rot:(p,n,x=0,y=0,z=0)=>{const j=p.userData.joints?.[n];if(j)j.rotation.set(x,y,z);},reachW:(p,side,pt,o)=>{const j=p.userData.joints?.chest;if(!j||!X.reach)return;p.updateWorldMatrix(true,true);const v=j.worldToLocal(pt.clone());X.reach(p,side,[v.x,v.y,v.z],o);},hips:(p,y)=>{const j=p.userData.joints?.hips;if(j)j.position.y=y*1.7/(p.userData.opts?.height||1.7);}};}

export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function rng(seed=1){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export const lerp=(a,b,t)=>a+(b-a)*t;

// ---------- shader patches (must run before any material compiles) ----------
export function patchShaders({min,max,probe,diff=.6,spec=1}){
  const C=THREE.ShaderChunk,f=v=>`vec3(${v.map(n=>n.toFixed(4)).join(',')})`;
  if(!C.__rm){C.__rm=C.envmap_physical_pars_fragment;C.__rl=C.lights_pars_begin;}
  C.envmap_physical_pars_fragment=C.__rm
   .replace('vec3 getIBLIrradiance(',`vec3 rmBox(vec3 d){vec3 wp=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;wp=clamp(wp,${f(min)}+.02,${f(max)}-.02);d+=vec3(1e-5);vec3 a=(${f(max)}-wp)/d,b=(${f(min)}-wp)/d;vec3 m=max(a,b);float t=min(min(m.x,m.y),m.z);return normalize(wp+d*max(t,0.)-${f(probe)});}
  vec3 getIBLIrradiance(`)
   .replace('envMapRotation * worldNormal','envMapRotation * normalize(mix(worldNormal,rmBox(worldNormal),.55))')
   .replace('return PI * envMapColor.rgb * envMapIntensity;',`return PI * envMapColor.rgb * envMapIntensity * ${diff.toFixed(3)};`)
   .replace('envMapRotation * reflectVec','envMapRotation * rmBox(reflectVec)')
   .replace('return envMapColor.rgb * envMapIntensity;',`return envMapColor.rgb * envMapIntensity * ${spec.toFixed(3)};`);
  C.lights_pars_begin=C.__rl
   .replace('return smoothstep( coneCosine, penumbraCosine, angleCosine );','return penumbraCosine>.99999 ? max(angleCosine,0.)*step(coneCosine,angleCosine) : smoothstep( coneCosine, penumbraCosine, angleCosine );')
   .replace('max( pow( lightDistance, decayExponent ), 0.01 )','max( pow( lightDistance, decayExponent ), 0.34 )');
}

// ---------- light rig ----------
const avgCache=new Map();
function texAvg(t){if(!t||!t.image)return new THREE.Color(1,1,1);if(avgCache.has(t.uuid))return avgCache.get(t.uuid);
  let c=new THREE.Color(.5,.5,.5);try{const k=document.createElement('canvas');k.width=k.height=8;const g=k.getContext('2d');g.drawImage(t.image,0,0,8,8);const d=g.getImageData(0,0,8,8).data;let r=0,gg=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2];}c=new THREE.Color().setRGB(r/64/255,gg/64/255,b/64/255,THREE.SRGBColorSpace);}catch(e){}
  avgCache.set(t.uuid,c);return c;}
export class Rig{
  // windows:[{c:[x,y,z],n:[x,y,z] outward,w,h}], sun:{dir,e,color,size}, sky:{color,e,low,k}, lamps:[{p,dir,angle,i,color,size,soft}]
  constructor(ctx,o){this.ctx=ctx;Object.assign(this,{windows:[],sun:null,sky:null,lamps:[],center:V(0,1.4,0),radius:6.5,vpl:2,vplGain:1,sunRes:2048,skyRes:1024},o);
    const s=ctx.scene;const dl=(res)=>{const l=new THREE.DirectionalLight(0xffffff,1);l.castShadow=true;l.shadow.mapSize.set(res,res);const c=l.shadow.camera;c.left=c.bottom=-this.radius;c.right=c.top=this.radius;c.near=.5;c.far=this.radius*2+14;l.shadow.bias=-.0006;l.shadow.normalBias=.022;s.add(l,l.target);return l;};
    const sl=(res,ang)=>{const l=new THREE.SpotLight(0xffffff,1,0,ang,1,2);l.castShadow=true;l.shadow.mapSize.set(res,res);l.shadow.camera.near=.03;l.shadow.camera.far=16;l.shadow.bias=-.0015;l.shadow.normalBias=.03;s.add(l,l.target);return l;};
    if(this.sun){this.sunL=dl(this.sunRes);this.sunL.shadow.normalBias=.012;}
    this.skyL=[];if(this.sky)for(let i=0;i<(this.sky.k??2);i++)this.skyL.push(dl(this.skyRes));
    this.ambL=[];if(this.amb)for(let i=0;i<(this.amb.k??2);i++){const l=dl(this.skyRes);l.shadow.camera.userData.amb=true;this.ambL.push(l);}
    this.lampL=this.lamps.map(L=>{const l=sl(L.res||1024,L.angle??1);l.penumbra=L.penumbra??1;l.decay=L.decay??2;if(L.map)l.map=L.map;l.shadow.normalBias=.012;return l;});
    this.vplL=[];for(let i=0;i<this.vpl;i++)this.vplL.push(sl(512,1.38));
    this.ray=new THREE.Raycaster();this.r=rng(7);this.nVpl=0;
  }
  prepare(){const m=[];this.ctx.scene.updateMatrixWorld(true);this.ctx.scene.traverse(o=>{if(o.isMesh&&o.castShadow&&!o.isSkinnedMesh&&!o.isInstancedMesh)m.push(o);});this.meshes=m;
    // the room shell does not block ambient light (it is where that light comes from); furniture and people do
    this.ctx.scene.traverse(o=>{if(o.isMesh&&o.userData.shell&&!o.userData.sb){o.userData.sb=1;o.onBeforeShadow=(R,ob,cam,sc,g)=>{if(sc.userData.amb)g.setDrawRange(0,0);};o.onAfterShadow=(R,ob,cam,sc,g)=>{g.setDrawRange(0,Infinity);};}});}
  placeDir(l,dir,j){const r=this.r;const c=this.center;l.target.position.copy(c);l.target.position.x+=(r()-.5)*.03;l.target.position.y+=(r()-.5)*.03;l.target.position.z+=(r()-.5)*.03;l.position.copy(l.target.position).addScaledVector(dir,this.radius+10);}
  hit(o,d,far=30){this.ray.set(o,d);this.ray.far=far;const h=this.ray.intersectObjects(this.meshes,false);for(const x of h){const n=x.face.normal.clone().transformDirection(x.object.matrixWorld);if(n.dot(d)>0)n.negate();const mt=Array.isArray(x.object.material)?x.object.material[x.face.materialIndex||0]:x.object.material;if(mt.transparent&&mt.opacity<.6)continue;const c=(mt.color||new THREE.Color(1,1,1)).clone();if(mt.map)c.multiply(texAvg(mt.map));return {p:x.point,n,c};}return null;}
  setV(l,h,flux,col){if(!h){l.intensity=0;return;}l.position.copy(h.p).addScaledVector(h.n,.04);l.target.position.copy(l.position).add(h.n);l.color.copy(col).multiply(h.c);l.intensity=flux/Math.PI*this.vplGain;}
  step(i,N){const r=this.r;const seq=(k,b)=>{let f=1,x=0,n=i*b.m+k+1;while(n>0){f/=b.b;x+=f*(n%b.b);n=Math.floor(n/b.b);}return x;};
    const T=this.windows.reduce((a,w)=>a+w.w*w.h,0);
    const pickW=()=>{let u=r()*T;for(const w of this.windows){u-=w.w*w.h;if(u<=0)return w;}return this.windows[0];};
    const onW=w=>{const n=V(...w.n),t=V(-n.z,0,n.x);return V(...w.c).addScaledVector(t,(r()-.5)*w.w).add(V(0,(r()-.5)*w.h,0));};
    const S=[];
    if(this.sun){const d=V(...this.sun.dir).normalize();const z=this.sun.size??.012;d.add(V(r()-.5,r()-.5,r()-.5).multiplyScalar(z*2)).normalize();this.placeDir(this.sunL,d);this.sunL.color.set(this.sun.color);this.sunL.intensity=this.sun.e;S.push('sun');}
    if(this.sky){const K=this.skyL.length;const ns=[...new Map(this.windows.map(w=>[w.n.join(),w])).values()];
      this.skyL.forEach((l,k)=>{const w=ns[(i*K+k)%ns.length],n=V(...w.n),t=V(-n.z,0,n.x);const u=seq(k,{m:K,b:2}),v=seq(k,{m:K,b:3});
        const th=Math.acos(1-u*.93),ph=v*Math.PI*2;const d=n.clone().multiplyScalar(Math.cos(th)).addScaledVector(t,Math.sin(th)*Math.cos(ph)).add(V(0,Math.sin(th)*Math.sin(ph),0)).normalize();
        this.placeDir(l,d);const up=THREE.MathUtils.smoothstep(d.y,-.25,.45);l.color.set(this.sky.low).lerp(new THREE.Color(this.sky.color),up);l.intensity=this.sky.e*2*Math.PI*.93/K*ns.length*lerp(this.sky.lowK??.45,1,up);l.userData={d,n};});}
    this.ambL.forEach((l,k)=>{const K=this.ambL.length,u=seq(k,{m:K,b:3}),v=seq(k,{m:K,b:5}),y=lerp(-.75,1,u),a=v*Math.PI*2,s=Math.sqrt(1-y*y);this.placeDir(l,V(s*Math.cos(a),y,s*Math.sin(a)));const A=this.amb,c=l.color.set(A.side);if(y>0)c.lerp(new THREE.Color(A.up),y);else c.lerp(new THREE.Color(A.down),-y/.75);l.intensity=A.e*4*Math.PI*.875/K;});
    this.lampL.forEach((l,k)=>{const L=this.lamps[k];const z=L.size??.04;const a=L.box;const p=V(...L.p);if(a)p.add(V((r()-.5)*a[0],(r()-.5)*a[1],(r()-.5)*a[2]));else p.add(V(r()-.5,r()-.5,r()-.5).multiplyScalar(z*2));l.position.copy(p);l.target.position.copy(p).add(V(...L.dir));l.color.set(L.color);l.intensity=L.i;S.push(k);});
    // bounce lights: trace from a light source into the room, put a small cosine light where the ray lands
    this.vplL.forEach((l,k)=>{const kinds=[];if(this.sun)kinds.push('sun');if(this.sky)kinds.push('sky');this.lamps.forEach((L,q)=>{if(!L.nobounce)kinds.push(q);});
      const kind=kinds[(i*this.vplL.length+k)%kinds.length],m=kinds.length/this.vplL.length;
      if(kind==='sun'){const w=pickW(),d=V(...this.sun.dir).normalize();const c=Math.max(0,d.dot(V(...w.n)));this.setV(l,this.hit(onW(w),d.clone().negate()),this.sun.e*T*c*m,new THREE.Color(this.sun.color));}
      else if(kind==='sky'){const s=this.skyL[(i+k)%this.skyL.length];const w=pickW();const c=Math.max(0,s.userData.d.dot(V(...w.n)));this.setV(l,this.hit(onW(w),s.userData.d.clone().negate()),s.intensity*this.skyL.length*T*c*m,s.color);}
      else{const L=this.lamps[kind],s=this.lampL[kind];const ang=L.angle??1;const u=r(),ph=r()*6.283;const ct=1-u*(1-Math.cos(ang)),st=Math.sqrt(1-ct*ct);const z=V(...L.dir).normalize(),x=Math.abs(z.y)<.9?V(0,1,0).cross(z).normalize():V(1,0,0).cross(z).normalize(),y=z.clone().cross(x);const d=z.multiplyScalar(ct).addScaledVector(x,st*Math.cos(ph)).addScaledVector(y,st*Math.sin(ph));
        const om=2*Math.PI*(1-Math.cos(ang));this.setV(l,this.hit(s.position.clone().addScaledVector(d,.12),d),L.i*(l.penumbra===1?Math.abs(ct):1)*om*m,s.color);}});
    for(const l of [this.sunL,...this.skyL,...this.ambL,...this.lampL,...this.vplL])if(l){l.updateMatrixWorld();l.target.updateMatrixWorld();}
  }
  accumulate(camera,w,h,N,{aperture=0,focus=3,jitter=true}={}){const R=this.ctx.renderer,scene=this.ctx.scene;const raw=this.raw||(this.raw=R.render.bind(R));
    const T=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:0}),A=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    const quad=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:{t:{value:T.texture},k:{value:1/N}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(24.))*k,k);}',depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation,toneMapped:false}));
    const ac=R.autoClear,cc=new THREE.Color();R.getClearColor(cc);const ca=R.getClearAlpha();
    R.setRenderTarget(A);R.setClearColor(0,0);R.clear();
    const p0=camera.position.clone();const right=V(0,0,0),up=V(0,0,0),bk=V(0,0,0);camera.updateMatrixWorld();camera.matrixWorld.extractBasis(right,up,bk);
    const quadRender=(m)=>{raw(m._mesh,quadCam);};const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const q=rng(99),au=scene.matrixWorldAutoUpdate;
    for(let i=0;i<N;i++){this.step(i,N);
      if(jitter){const jx=((i*.7548776662)%1)-.5,jy=((i*.5698402910)%1)-.5;camera.setViewOffset(w,h,jx*1.15,jy*1.15,w,h);
        if(aperture>0){const a=q()*6.283,rr=Math.sqrt(q())*aperture,lx=rr*Math.cos(a),ly=rr*Math.sin(a);camera.position.copy(p0).addScaledVector(right,lx).addScaledVector(up,ly);const e=camera.projectionMatrix.elements;e[8]-=e[0]*lx/focus;e[9]-=e[5]*ly/focus;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();}
        camera.updateMatrixWorld();}
      R.autoClear=true;R.setClearColor(cc,1);R.setRenderTarget(T);raw(scene,camera);scene.matrixWorldAutoUpdate=false;
      R.autoClear=false;R.setRenderTarget(A);quad.render({render:raw,autoClear:false});}
    scene.matrixWorldAutoUpdate=au;R.autoClear=ac;R.setClearColor(cc,ca);if(jitter){camera.position.copy(p0);camera.clearViewOffset();camera.updateMatrixWorld();}
    T.dispose();return A;}
  blit(A){const R=this.ctx.renderer;const q=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:{t:{value:A.texture}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}',depthTest:false,depthWrite:false,toneMapped:false}));q.render({render:this.raw});}
  // capture the lit room into an environment map (indirect light + reflections)
  probe(pos,{n=6,bounces=2,res=128,intensity=1}={}){const R=this.ctx.renderer,s=this.ctx.scene;const pm=new THREE.PMREMGenerator(R);s.environmentIntensity=intensity;s.environmentRotation.set(0,0,0);
    if(!s.environment){const e=new THREE.Scene();e.background=new THREE.Color(.02,.02,.02);s.environment=pm.fromScene(e).texture;}
    for(let b=0;b<bounces;b++){const cr=new THREE.WebGLCubeRenderTarget(res,{type:THREE.HalfFloatType,generateMipmaps:false,minFilter:THREE.LinearFilter});const cc=new THREE.CubeCamera(.08,120,cr);cc.position.set(...pos);cc.coordinateSystem=R.coordinateSystem;cc.updateCoordinateSystem();cc.updateMatrixWorld(true);
      cc.children.forEach((c,f)=>{const A=this.accumulate(c,res,res,n,{jitter:false});R.setRenderTarget(cr,f);this.blit(A);A.dispose();});
      R.setRenderTarget(null);const old=s.environment;s.environment=pm.fromCubemap(cr.texture).texture;cr.dispose();old?.dispose?.();}
  }
  install(camera,N,opt={}){const R=this.ctx.renderer,raw=this.raw||(this.raw=R.render.bind(R));const self=this;this.prepare();
    R.render=function(scene,cam){if(scene!==self.ctx.scene||cam!==camera||scene.overrideMaterial||self.busy)return raw(scene,cam);
      self.busy=true;const T=R.getRenderTarget();const S=T?{x:T.width,y:T.height}:R.getDrawingBufferSize(new THREE.Vector2());const t0=performance.now();const A=self.accumulate(cam,S.x,S.y,N,opt);R.setRenderTarget(T);self.blit(A);A.dispose();self.busy=false;console.log('ACC',N,Math.round(performance.now()-t0)+'ms');};
  }
}

// ---------- materials ----------
const TL=new THREE.TextureLoader();const tcache={};
async function tx(u,srgb,rep){const t=(tcache[u]||(tcache[u]=await TL.loadAsync(u))).clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;if(Array.isArray(rep))t.repeat.set(...rep);else t.repeat.setScalar(rep);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;}
// Poly Haven set, only the maps we need (keeps texture units free for shadows). gray:true drops the colour map so `color` rules.
export async function tex(name,rep=1,{gray=false,nor=1,color=0xffffff,rough=1,...x}={}){const [m,n,a]=await Promise.all([gray?null:tx(`/tex/${name}_diff.jpg`,true,rep),nor?tx(`/tex/${name}_nor.jpg`,false,rep):null,tx(`/tex/${name}_arm.jpg`,false,rep)]);
  return new THREE.MeshStandardMaterial({map:m,normalMap:n,roughnessMap:a,roughness:rough,metalness:0,color,normalScale:new THREE.Vector2(nor,nor),...x});}
export const mat=(color,rough=.6,x={})=>new THREE.MeshStandardMaterial({color,roughness:rough,...x});
export const phys=(color,rough,x={})=>new THREE.MeshPhysicalMaterial({color,roughness:rough,...x});
export const glow=(c,k=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)});
export function canvas(w,h,fn,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}

// ---------- geometry ----------
export function sh(o,c=true,r=true){o.traverse(m=>{if(m.isMesh){m.castShadow=c;m.receiveShadow=r;}});return o;}
export function mesh(g,m,x=0,y=0,z=0,ry=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;return o;}
export const box=(w,h,d,m,x,y,z,ry)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,ry);
export const rbox=(w,h,d,r,m,x,y,z,ry,seg=3)=>mesh(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.01,h/2.01,d/2.01)),m,x,y,z,ry);
export const cyl=(r1,r2,h,m,x,y,z,seg=24)=>mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m,x,y,z);
export const sph=(r,m,x,y,z,s=[1,1,1],seg=28)=>{const o=mesh(new THREE.SphereGeometry(r,seg,Math.round(seg*.7)),m,x,y,z);o.scale.set(...s);return o;};
export const tube=(pts,r,m,seg=32,rs=10,closed=false)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?V(...p):p),closed),seg,r,rs,closed),m);
export const lathe=(pts,m,seg=36)=>mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg),m);
export function between(a,b,r,m,seg=12){a=Array.isArray(a)?V(...a):a;b=Array.isArray(b)?V(...b):b;const d=b.clone().sub(a);const o=cyl(r,r,d.length(),m,0,0,0,seg);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;}
export const shOnly=o=>{o.traverse(m=>{if(m.isMesh&&!m.material.isMeshBasicMaterial){m.castShadow=m.receiveShadow=true;}});return o;};
export const grp=(...a)=>{const g=new THREE.Group();for(const o of a.flat())if(o)g.add(o);return g;};
export function worldUV(g,s=1){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(ay>ax&&ay>az){u[i*2]=x*s;u[i*2+1]=z*s;}else if(ax>az){u[i*2]=z*s;u[i*2+1]=y*s;}else{u[i*2]=x*s;u[i*2+1]=y*s;}}g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g;}
// Wall in the plane from a to b (x,z), outward side = left-hand thickness `t` along `n`. Holes: {s: distance along, y, w, h}
export function wall(a,b,h,n,holes,m,{t=.35,y0=0,uv=.5}={}){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;const xs=[-t,...holes.flatMap(o=>[o.s-o.w/2,o.s+o.w/2]),L+t].sort((p,q)=>p-q);const gs=[];
  const add=(s0,s1,q0,q1)=>{if(s1-s0<.001||q1-q0<.001)return;const g=new THREE.BoxGeometry(s1-s0,q1-q0,t);const M=new THREE.Matrix4().makeBasis(V(dx,0,dz),V(0,1,0),V(dx,0,dz).cross(V(0,1,0)));g.applyMatrix4(M);const s=(s0+s1)/2;g.translate(a[0]+dx*s+n[0]*t/2,(q0+q1)/2,a[1]+dz*s+n[1]*t/2);gs.push(worldUV(g,uv));};
  for(let i=0;i<xs.length-1;i++){const s0=xs[i],s1=xs[i+1],c=(s0+s1)/2,o=holes.find(o=>Math.abs(c-o.s)<o.w/2);if(!o)add(s0,s1,y0,h);else{add(s0,s1,y0,Math.max(y0,o.y-o.h/2));add(s0,s1,Math.min(h,o.y+o.h/2),h);}}
  const o=new THREE.Mesh(mergeGeometries(gs),m);o.castShadow=o.receiveShadow=true;o.userData.shell=true;return o;}
export function slab(x0,x1,z0,z1,y,m,{t=.3,up=true,uv=.5}={}){const g=worldUV(new THREE.BoxGeometry(x1-x0+.7,t,z1-z0+.7).translate((x0+x1)/2,y+(up?-t/2:t/2),(z0+z1)/2),uv);const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.userData.shell=true;return o;}
// Curved city plate outside the windows. dir = angle the view looks toward (radians, 0 = -z)
export async function backdrop(ctx,name,{dir=0,R=60,arc=1.9,y=2,gain=1.6,x=0,z=0,flip=false,tint=0xffffff,sky=null}={}){let t;try{t=await TL.loadAsync(name.includes('/')?name:`/plates/${name}.jpg`);t.colorSpace=THREE.SRGBColorSpace;}catch(e){}
  const H=R*arc*760/1600;const g=new THREE.PlaneGeometry(1,1,64,1),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const a=dir+(u.getX(i)-.5)*arc;p.setXYZ(i,Math.sin(a)*R,(u.getY(i)-.5)*H,-Math.cos(a)*R);if(flip)u.setX(i,1-u.getX(i));}
  const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t||null,color:new THREE.Color(tint).multiplyScalar(gain),side:2}));o.position.set(x,y,z);o.castShadow=false;ctx.scene.add(o);
  if(sky)ctx.scene.background=new THREE.Color(sky);return o;}

// Old wooden double-hung window, centred at the hole centre, built in local XY, +z = outside
export function sashWindow(w,h,m,{t=.35,open=.0,mx=2,my=2,sill=true,glass=true,paint2}={}){const g=new THREE.Group(),f=.055;const add=(...a)=>g.add(box(...a));
  add(f,h,.12,m,-w/2+f/2,0,t*.45);add(f,h,.12,m,w/2-f/2,0,t*.45);add(w,f,.12,m,0,h/2-f/2,t*.45);add(w,f,.12,m,0,-h/2+f/2,t*.45);
  const sash=(y0,y1,z)=>{const W=w-2*f,H=y1-y0,s=.05;add(s,H,.04,m,-W/2+s/2,(y0+y1)/2,z);add(s,H,.04,m,W/2-s/2,(y0+y1)/2,z);add(W,s,.04,m,0,y1-s/2,z);add(W,s*1.2,.04,m,0,y0+s*.6,z);
    for(let i=1;i<mx;i++)add(.022,H,.03,m,-W/2+W*i/mx,(y0+y1)/2,z);for(let i=1;i<my;i++)add(W,.022,.03,m,0,y0+H*i/my,z);
    if(glass){const q=mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.07,roughness:.03,metalness:0}),0,(y0+y1)/2,z);q.rotation.y=Math.PI;q.castShadow=false;q.receiveShadow=false;g.add(q);}};
  sash(-.02,h/2-f,t*.5);sash(-h/2+f+open,.03+open,t*.36);
  // inside casing + stool
  const c=.11;add(c,h+c,.03,m,-w/2-c/2,c/2,-.015);add(c,h+c,.03,m,w/2+c/2,c/2,-.015);rboxInto(g,w+2*c+.06,.14,.045,m,0,h/2+c/2+.01,-.02);
  if(sill){rboxInto(g,w+2*c+.08,.04,.2,m,0,-h/2-.02,-.05);add(w+2*c,.1,.025,m,0,-h/2-.09,-.012);}
  add(w,.06,t*.5,m,0,-h/2-.02,t*.75);return g;}
function rboxInto(g,w,h,d,m,x,y,z){g.add(rbox(w,h,d,.01,m,x,y,z));}
// 1990s aluminium window: one big fixed pane over two hoppers. Same convention as sashWindow.
export function alumWindow(w,h,m,{t=.35,split=.3}={}){const g=new THREE.Group(),f=.06,z=t*.45,add=(...a)=>g.add(rbox(a[0],a[1],a[2],.006,m,a[3],a[4],a[5],0,2));const y1=-h/2+h*split;
  add(f,h,.10,-w/2+f/2,0,z);add(f,h,.10,w/2-f/2,0,z);add(w,f,.10,0,h/2-f/2,z);add(w,f,.10,0,-h/2+f/2,z);add(w,f,.10,0,y1,z);add(f*.8,h*split,.09,0,-h/2+h*split/2,z);add(f*.8,h*(1-split),.09,0,y1+h*(1-split)/2,z);
  for(const s of[-1,1]){const W=w/2-f*1.5,x=s*(w/4),H=h*split-f*1.5,y=-h/2+h*split/2;for(const k of[-1,1]){add(.028,H,.04,x+k*(W/2-.02),y,z-.05);add(W,.028,.04,x,y+k*(H/2-.014),z-.05);}add(.10,.022,.03,x,y+H/2-.05,z-.085);}
  for(const [y,H]of[[-h/2+h*split/2,h*split],[y1+h*(1-split)/2,h*(1-split)]]){const q=mesh(new THREE.PlaneGeometry(w-f,H-f),new THREE.MeshPhysicalMaterial({color:0xdff0ee,transparent:true,opacity:.06,roughness:.03}),0,y,z+.02);q.rotation.y=Math.PI;q.castShadow=q.receiveShadow=false;g.add(q);}return g;}
export function trophy(h=.3,c=0xd9a63a){const k=h/.3,g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:c,roughness:.22,metalness:.95,side:2});g.add(rbox(.09,.05,.09,.006,mat(0x2a1d18,.35),0,.025,0));g.add(lathe([[0,.05],[.03,.052],[.012,.075],[.010,.11],[.022,.13],[.05,.17],[.058,.25],[.060,.27],[.055,.268],[.045,.18],[0,.15]],m));for(const s of[-1,1])g.add(tube([[s*.055,.25,0],[s*.09,.245,0],[s*.088,.20,0],[s*.045,.165,0]],.005,m,16,8));g.scale.setScalar(k);return g;}
export function rover(){const g=new THREE.Group(),b=mat(0xe07a35,.45),d=mat(0x26282b,.7),s=mat(0xb9bec2,.35,{metalness:.8}),y=mat(0xf2c14a,.5);g.add(rbox(.20,.035,.26,.008,s,0,.075,0),rbox(.15,.05,.16,.008,b,0,.115,-.02));for(const x of[-1,1])for(const z of[-1,1]){const w=cyl(.045,.045,.03,d,x*.118,.045,z*.085);w.rotation.z=Math.PI/2;const h=cyl(.02,.02,.034,y,x*.118,.045,z*.085);h.rotation.z=Math.PI/2;g.add(w,h);}
  for(const x of[-1,1]){g.add(cyl(.0025,.0025,.09,s,x*.03,.185,-.02),sph(.024,mat(0xffffff,.2),x*.03,.24,-.01),sph(.011,mat(0x111111,.1),x*.03,.238,.012));}g.add(between([.06,.13,.05],[.10,.24,.10],.008,s),between([.10,.24,.10],[.06,.21,.22],.007,s),between([.06,.21,.22],[.045,.18,.25],.004,b),between([.06,.21,.22],[.085,.18,.25],.004,b),tube([[-.05,.14,-.05],[-.09,.19,-.02],[-.03,.17,.04],[-.06,.10,.10]],.003,mat(0xd23c35,.5)),tube([[-.04,.14,-.05],[-.07,.21,-.05],[-.01,.17,.05],[-.03,.10,.10]],.003,mat(0x2f78c4,.5)));return g;}
export function radiator(n,m,{h=.62,d=.17,p=.062}={}){const g=new THREE.Group();const s=[];for(let i=0;i<n;i++){const x=(i-(n-1)/2)*p;for(const z of [-d*.32,0,d*.32]){s.push(new THREE.CapsuleGeometry(.0165,h-.1,4,10).translate(x,h/2+.05,z));}s.push(new RoundedBoxGeometry(.045,.06,d,3,.02).translate(x,h+.03,0),new RoundedBoxGeometry(.045,.06,d,3,.02).translate(x,.1,0));}
  g.add(mesh(mergeGeometries(s.map(x=>x.index?x.toNonIndexed():x)),m));g.add(cyl(.018,.018,.3,m,-(n/2)*p-.03,.13,0),box(.03,.08,d,m,-(n-1)/2*p,.04,0),box(.03,.08,d,m,(n-1)/2*p,.04,0));return g;}
export function schoolLamp(H,m){const g=new THREE.Group();g.add(cyl(.008,.008,H,m,0,H/2+.16,0),cyl(.07,.07,.03,m,0,H+.15,0),cyl(.05,.09,.07,m,0,.15,0));const o=lathe([[0,-.17],[.07,-.165],[.14,-.12],[.18,-.03],[.17,.05],[.1,.11],[.085,.13]],mat(0xfff6e6,.35,{emissive:0xffe9c8,emissiveIntensity:.35,side:2}));g.add(o);return g;}
export function books(n,seed,{h=.24,colors=[0xb5533c,0x3c6e8f,0xe0b050,0x4d7a53,0x8b5a83,0xd8d0bd,0x2f3e55,0xd97b4a]}={}){const r=rng(seed),g=new THREE.Group();let x=0;const pg=mat(0xeee6d2,.9);for(let i=0;i<n;i++){const t=.016+r()*.03,H=h*(.72+r()*.3),D=.15+r()*.04,m=mat(colors[Math.floor(r()*colors.length)],.65);const b=new THREE.Group();b.add(rbox(t,H,D,.004,m,0,H/2,0,0,2));const p=box(t*.75,H-.012,.01,pg,0,H/2,-D/2+.004);b.add(p);b.add(box(t*1.01,.012,D*.9,mat(0xf1e4bd,.5),0,H*.8,.004));b.position.x=x+t/2;if(i>1&&r()<.12){b.rotation.z=-.16;x+=.03;}g.add(b);x+=t+.0015;}g.userData.w=x;return g;}
export function paperStack(n,m,w=.21,d=.297,seed=3){const r=rng(seed),g=new THREE.Group();for(let i=0;i<n;i++){const p=box(w,.0012,d,m,(r()-.5)*.012,.0006+i*.0014,(r()-.5)*.012,(r()-.5)*.1);g.add(p);}return g;}
// Soft cloth lump (laundry, blanket): a sphere-ish or sheet surface displaced by folds
export function clothSheet(w,d,fn,m,{sx=60,sz=60}={}){const g=new THREE.PlaneGeometry(w,d,sx,sz).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=fn(p.getX(i)/w+.5,p.getZ(i)/d+.5,p.getX(i),p.getZ(i));p.setXYZ(i,q[0],q[1],q[2]);}g.computeVertexNormals();const o=mesh(g,m);m.side=2;return o;}

// ---------- swim kit: a cap and goggles wrapped around any head by casting rays at it
export function swimKit(person,{cap=0x1f6b45,stripe=0xf2c14a,lens=0x2b8f9c,goggles='up'}={}){const J=person.userData.joints;if(!J?.head)return;person.updateMatrixWorld(true);const hs=[];person.traverse(o=>{if(o.isMesh)hs.push(o);});const inv=J.head.matrixWorld.clone().invert(),sc=J.head.getWorldScale(new THREE.Vector3()).x,C=V(0,.112,-.004),ray=new THREE.Raycaster();
  const surf=(d,off,mx=.125)=>{const D=d.clone().normalize(),o=C.clone().addScaledVector(D,.32).applyMatrix4(J.head.matrixWorld),dir=D.clone().transformDirection(J.head.matrixWorld).negate();ray.set(o,dir);ray.far=.32*sc;const h=ray.intersectObjects(hs,false)[0];const p=h?h.point.clone().applyMatrix4(inv):C.clone().addScaledVector(D,.10);const l=Math.min(mx,Math.max(.078,p.clone().sub(C).length()));return C.clone().addScaledVector(D,l+off);};
  const nu=72,nv=22,pos=[],uv=[],idx=[],grid=[];const tm=a=>{const c=Math.cos(a);return 1.72+(c>0?-.03:.40)*c*c;};
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu*Math.PI*2,t=j/nv*tm(a);grid.push(surf(V(Math.sin(t)*Math.sin(a),Math.cos(t),Math.sin(t)*Math.cos(a)),.004+(j===nv?.0022:0),.112));}
  for(let k0=0;k0<2;k0++)for(let j=1;j<nv;j++)for(let i=0;i<nu;i++){const k=j*(nu+1)+i,g=grid[k],a=grid[k-nu-1],b=grid[k+nu+1],c=grid[j*(nu+1)+(i+nu-1)%nu],d=grid[j*(nu+1)+(i+1)%nu];g.multiplyScalar(2).add(a).add(b).add(c).add(d).multiplyScalar(1/6);if(i===0)grid[k+nu].copy(g);}
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const k=j*(nu+1)+i,g=grid[k];pos.push(g.x,g.y,g.z);uv.push(g.x/.24+.5,j/nv);if(j<nv&&i<nu)idx.push(k,k+nu+1,k+1,k+1,k+nu+1,k+nu+2);}
  const hx=c=>'#'+new THREE.Color(c).getHexString(),t=canvas(512,8,(g,w,h)=>{g.fillStyle=hx(cap);g.fillRect(0,0,w,h);g.fillStyle=hx(stripe);g.fillRect(w/2-24,0,48,h);g.fillRect(w/2-46,0,10,h);g.fillRect(w/2+36,0,10,h);});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(idx);G.computeVertexNormals();const add=o=>{o.castShadow=o.receiveShadow=true;J.head.add(o);return o;};add(new THREE.Mesh(G,new THREE.MeshPhysicalMaterial({map:t,roughness:.32,clearcoat:.5,clearcoatRoughness:.25,side:2})));
  const el=goggles==='up'?.36:-.50,band=[];const lm=new THREE.MeshPhysicalMaterial({color:lens,roughness:.06,metalness:.35,clearcoat:1}),rm=mat(0x16181b,.45);for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,c=Math.cos(a),e=goggles==='up'?el*(c>0?.25+.75*c:.25+.35*c):el*(c>0?.35+.65*c:.35+.75*c);band.push(surf(V(Math.sin(a)*Math.cos(e),Math.sin(e),c*Math.cos(e)),.0085,.118));}add(tube(band,.0042,rm,96,8,true));
  for(const k of[-1,1]){const d=V(k*Math.sin(.34)*Math.cos(el),Math.sin(el),Math.cos(.34)*Math.cos(el)),p=surf(d,.010),g=new THREE.Group();g.position.copy(p);g.quaternion.setFromUnitVectors(V(0,0,1),d.clone().normalize());g.add(sph(1,rm,0,0,0,[.033,.023,.013],24),sph(1,lm,0,0,.006,[.027,.018,.0115],24));J.head.add(sh(g));}
  add(between(surf(V(-.05,Math.tan(el),1),.014),surf(V(.05,Math.tan(el),1),.014),.003,rm));}
// turn street clothes on an "anime" person into a rash guard with side panels, knee-length swim shorts, bare calves and feet
export function swimSuit(person,{top=0x1f6b45,panel=0xf2c14a,short=0x173f2c,skin=0xe9b48c}={}){const U=person.userData,T=U.T;if(!U.P?.addSkin||!T?.kneeL)return false;const m=[];U.body.traverse(o=>{if(o.isSkinnedMesh)m.push(o);});const [tee,slv,pants,shoes,body]=m;if(!shoes)return false;
  const wet=(c,r=.52)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:.18,clearcoatRoughness:.4,side:2}),K=T.kneeL[1];const edit=(o,fn)=>{const g=o.geometry=o.geometry.clone(),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)];fn(v,i);p.setXYZ(i,...v);}g.computeVertexNormals();return g;};
  const spine=T.spine,tc=[];const cT=new THREE.Color(top),cP=new THREE.Color(panel);edit(tee,(v,i)=>{const side=Math.abs(v[2]-spine[2])<.030&&Math.abs(v[0])>.07&&Math.abs(v[0])<T.shoulderL[0]+.02&&v[1]<T.shoulderL[1]-.05;const c=side?cP:cT;tc.push(c.r,c.g,c.b);if(Math.abs(v[0])<T.shoulderL[0]-.01){v[0]*=.93;v[2]=spine[2]+(v[2]-spine[2])*.92;}});tee.geometry.setAttribute('color',new THREE.Float32BufferAttribute(tc,3));tee.material=wet(0xffffff);tee.material.vertexColors=true;slv.material=wet(top);
  const acl=body?.geometry.attributes.acl;if(acl){const g=body.geometry=body.geometry.clone(),p=g.attributes.position,a=g.attributes.acl;for(let i=0;i<p.count;i++)if(p.getY(i)<T.neck[1]+.004&&Math.abs(p.getX(i))<.12)a.setXYZW(i,cT.r,cT.g,cT.b,1);}
  const ax=v=>{const s=v[0]>0?'L':'R',a=T['knee'+s],b=T['ankle'+s],t=Math.max(-.3,Math.min(1.1,(a[1]-v[1])/(a[1]-b[1])));return [lerp(a[0],b[0],t),lerp(a[2],b[2],t),t];};
  const pc=[],cs=new THREE.Color(short),ck=new THREE.Color(skin),cg=new THREE.Color(panel);edit(pants,v=>{const cut=K-.035;const c=v[1]<cut?ck:v[1]<cut+.028?cg:cs;pc.push(c.r,c.g,c.b);if(v[1]<cut){const [x,z,t]=ax(v),f=lerp(.80,.60,Math.min(1,Math.max(0,t)))*(1+.10*Math.sin(Math.min(1,Math.max(0,t*1.3))*Math.PI));v[0]=x+(v[0]-x)*f;v[2]=z+(v[2]-z)*f;}});pants.geometry.setAttribute('color',new THREE.Float32BufferAttribute(pc,3));pants.material=wet(0xffffff,.5);pants.material.vertexColors=true;
  edit(shoes,v=>{const s=v[0]>0?'L':'R',a=T['ankle'+s];v[0]=a[0]+(v[0]-a[0])*.76;v[2]=a[2]+(v[2]-a[2])*.88;if(v[1]>.03)v[1]=.03+(v[1]-.03)*.72;});shoes.material=mat(skin,.5);return true;}
// bend a leg so the ankle lands on a world point; `foot` is the direction the toes point
export function legW(p,side,target,{pole=[0,0,1],foot=null}={}){const J=p.userData.joints,H=J['hip'+side],Kn=J['knee'+side],A=J['ankle'+side];p.updateMatrixWorld(true);const P=H.parent,iq=P.getWorldQuaternion(new THREE.Quaternion()).invert(),h=H.getWorldPosition(V(0,0,0)),k=Kn.getWorldPosition(V(0,0,0)),a=A.getWorldPosition(V(0,0,0)),L1=h.distanceTo(k),L2=k.distanceTo(a),v=target.clone().sub(h),d=Math.min(L1+L2-.002,Math.max(.1,v.length()));v.normalize();const q=V(...pole);q.addScaledVector(v,-q.dot(v)).normalize();const c=Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))),s=Math.sqrt(1-c*c),u=v.clone().multiplyScalar(c).addScaledVector(q,s),e=h.clone().addScaledVector(u,L1),w=h.clone().addScaledVector(v,d).sub(e).normalize();
  const y=u.clone().negate(),x=y.clone().cross(q).normalize(),z=x.clone().cross(y);H.quaternion.copy(iq.multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))));Kn.rotation.set(Math.acos(Math.max(-1,Math.min(1,w.dot(u)))),0,0);p.updateMatrixWorld(true);
  if(foot){const f=V(...foot).normalize(),X=V(0,1,0).cross(f).normalize(),Y=f.clone().cross(X);A.quaternion.copy(Kn.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,f))));}p.updateMatrixWorld(true);}
// picture of the room mirrored in a horizontal surface at height y (rendered once, then sampled by the water)
export function mirrorShot(ctx,rig,cam,y,w,h,n,hide=[]){const m=new THREE.PerspectiveCamera(cam.fov,ctx.W/ctx.H,cam.near,cam.far);m.position.set(cam.position.x,2*y-cam.position.y,cam.position.z);const f=V(0,0,-1).applyQuaternion(cam.quaternion);f.y*=-1;m.lookAt(m.position.clone().add(f));m.updateMatrixWorld(true);m.matrixWorldInverse.copy(m.matrixWorld).invert();m.updateProjectionMatrix();
  const pl=new THREE.Plane(V(0,1,0),-y).applyMatrix4(m.matrixWorldInverse),c=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=m.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(c.x)+e[8])/e[0],(Math.sign(c.y)+e[9])/e[5],-1,(1+e[10])/e[14]);c.multiplyScalar(2/c.dot(q));e[2]=c.x;e[6]=c.y;e[10]=c.z+1-.003;e[14]=c.w;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
  const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const A=rig.accumulate(m,w,h,n,{jitter:false});ctx.renderer.setRenderTarget(null);hide.forEach((o,i)=>o.visible=vis[i]);A.texture.wrapS=A.texture.wrapT=THREE.ClampToEdgeWrapping;return A.texture;}

// flat mirror anywhere in the room: `o` is a mesh whose +z faces the room. Rendered once at `ss` times the frame size.
export function mirrorPlane(ctx,rig,cam,o,{n=6,ss=1.5,tint=[.93,.96,.94]}={}){o.updateWorldMatrix(true,false);const P=o.getWorldPosition(V(0,0,0)),N=V(0,0,1).transformDirection(o.matrixWorld),refl=v=>v.clone().addScaledVector(N,-2*v.dot(N));
  const m=new THREE.PerspectiveCamera(cam.fov,ctx.W/ctx.H,cam.near,cam.far);m.position.copy(P).add(refl(cam.position.clone().sub(P)));m.lookAt(m.position.clone().add(refl(V(0,0,-1).applyQuaternion(cam.quaternion))));m.updateMatrixWorld(true);m.matrixWorldInverse.copy(m.matrixWorld).invert();m.updateProjectionMatrix();
  const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(N,P).applyMatrix4(m.matrixWorldInverse),c=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=m.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(c.x)+e[8])/e[0],(Math.sign(c.y)+e[9])/e[5],-1,(1+e[10])/e[14]);c.multiplyScalar(2/c.dot(q));e[2]=c.x;e[6]=c.y;e[10]=c.z+1-.003;e[14]=c.w;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
  o.visible=false;const A=rig.accumulate(m,Math.round(ctx.W*ss),Math.round(ctx.H*ss),n,{jitter:false});ctx.renderer.setRenderTarget(null);o.visible=true;
  o.material=new THREE.ShaderMaterial({uniforms:{t:{value:A.texture},k:{value:V(...tint)}},vertexShader:'varying vec4 c;void main(){c=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=c;}',fragmentShader:'uniform sampler2D t;uniform vec3 k;varying vec4 c;void main(){vec2 u=c.xy/c.w*.5+.5;u.x=1.-u.x;gl_FragColor=vec4(texture2D(t,u).rgb*k,1.);}',toneMapped:false});o.castShadow=o.receiveShadow=false;return A.texture;}

// ---------- models ----------
const GL=new GLTFLoader(),mcache={};
export async function model(name,{h=null,s=1,x=0,y=0,z=0,ry=0,only=null,drop=null,tint=null,rough=null}={}){const src=await(mcache[name]||(mcache[name]=GL.loadAsync(`/models/rm/${name}/${name}.gltf`)));const o=src.scene.clone(true);const G=new THREE.Group();G.add(o);
  if(only)o.children.slice().forEach(c=>{if(!only.some(k=>c.name.includes(k)))o.remove(c);});if(drop)o.children.slice().forEach(c=>{if(drop.some(k=>c.name.includes(k)))o.remove(c);});
  o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;const fix=q=>{q=q.clone();q.aoMap=null;if(q.metalness<.01||(!q.metalnessMap))q.metalnessMap=null;if(tint!==null)q.color=new THREE.Color(tint);if(rough!==null)q.roughness=rough;return q;};m.material=Array.isArray(m.material)?m.material.map(fix):fix(m.material);}});
  if(h){const b=new THREE.Box3().setFromObject(o);s=h/(b.max.y-b.min.y);}o.scale.setScalar(s);G.position.set(x,y,z);G.rotation.y=ry;return G;}

// ---------- chalk ----------
export function chalker(g,seed=5){const r=rng(seed);const line=(pts,c='#f4f1e6',w=6,a=.85)=>{g.fillStyle=c;for(let i=0;i<pts.length-1;i++){const[x0,y0]=pts[i],[x1,y1]=pts[i+1],L=Math.hypot(x1-x0,y1-y0),n=Math.max(2,L*1.1);const wob=(r()-.5)*2;for(let k=0;k<n;k++){const t=k/n,ox=Math.sin(t*3.1)*wob*1.6;for(let q=0;q<Math.ceil(w*.9);q++){g.globalAlpha=a*(.25+r()*.75);const an=r()*6.28,rr=Math.sqrt(r())*w/2;g.fillRect(x0+(x1-x0)*t+Math.cos(an)*rr+ox,y0+(y1-y0)*t+Math.sin(an)*rr+ox,1.7,1.7);}}}g.globalAlpha=1;};
  const D={'x':[[[0,.35],[.55,.9]],[[.55,.35],[0,.9]]],'2':[[[.02,.25],[.15,.05],[.4,.03],[.55,.2],[.5,.42],[.2,.75],[0,1],[.6,.98]]],'4':[[[.45,1],[.42,0],[0,.66],[.65,.64]]],'8':[[[.5,.12],[.28,.02],[.08,.16],[.16,.38],[.42,.52],[.56,.74],[.4,.97],[.14,.95],[.04,.74],[.2,.52],[.46,.36],[.5,.12]]]};
  const num=(s,x,y,h,c,w)=>{let X=x;for(const ch of s){for(const st of D[ch])line(st.map(p=>[X+p[0]*h*.8,y+p[1]*h]),c,w,.95);X+=h*.75;}};
  const arc=(x,y,rx,ry,a0,a1,c,w)=>{const p=[];for(let i=0;i<=26;i++){const a=a0+(a1-a0)*i/26;p.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry]);}line(p,c,w);};
  const fill=(poly,c,a=.16)=>{g.save();g.beginPath();poly.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);for(let s=x0-(y1-y0);s<x1;s+=9)line([[s,y1],[s+(y1-y0),y0]],c,6,a*2.4);g.restore();};
  return {line,num,arc,fill,r};}

// ---------- clay elephants on stick legs. thick:true gives sensible legs.
export function clayKit(nm){const clay=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.62,normalMap:nm,normalScale:new THREE.Vector2(.9,.9),clearcoat:.12,clearcoatRoughness:.5});return {clay,wood:mat(0xe3bf86,.7)};}
export function elephantMaker(clay,wood){return (s,c,{fallen=false,thick=false}={})=>{const m=clay(c),g=new THREE.Group(),b=new THREE.Group();
    b.add(sph(.062,m,0,0,0,[1,.9,1.32]),sph(.05,m,0,.012,-.032,[1.05,.98,1]));const hd=new THREE.Group();hd.position.set(0,.028,.098);hd.add(sph(.043,m,0,0,0,[1,1.05,.95]));
    hd.add(tube(fallen?[[0,-.004,.03],[0,-.028,.058],[.004,-.058,.082],[.018,-.066,.112],[.034,-.062,.128]]:[[0,-.004,.03],[0,-.03,.054],[0,-.062,.062],[0,-.082,.078],[0,-.074,.098]],.0125,m,24,12));
    for(const k of[-1,1]){const e=sph(.036,m,k*.046,.006,-.008,[.95,1.12,.2]);e.rotation.y=k*-.55;e.rotation.z=k*(fallen?-.35:.1);hd.add(e,sph(.0082,mat(0xffffff,.25),k*.0175,.012,.0365),sph(.0047,mat(0x17130f,.15),k*.0185,.0125+(fallen?.0015:0),.0437));const br=rbox(.017,.0034,.005,.0015,mat(0x3c3230,.8),k*.0185,.0275,.0385);br.rotation.z=k*(fallen?-.45:.2);hd.add(br,between([k*.017,-.014,.032],[k*.024,-.034,.056],.0042,mat(0xf6efdc,.4)));}
    b.add(hd);if(fallen){hd.rotation.x=.34;hd.position.y=.012;}b.add(tube([[0,.02,-.08],[0,-.004,-.1],[.01,-.022,-.104]],.0042,m,12,8),sph(.007,m,.01,-.026,-.104));
    const st=[[.034,.052],[-.034,.052],[.034,-.05],[-.034,-.05]];
    if(!fallen){b.position.y=.125;for(const [x,z]of st)g.add(between([x,.085,z],[x*1.12,.002,z*1.08],.0058*(thick?3.2:1),thick?m:wood),sph(thick?.02:.0105,m,x,.083,z));}
    else{b.position.y=.053;b.rotation.set(.05,0,.10);// legs shot out sideways, some snapped
      g.add(between([.045,.03,.055],[.128,.006,.10],.0058,wood),between([-.045,.026,.05],[-.10,.030,.075],.0058,wood),between([-.10,.030,.075],[-.122,.005,.052],.0058,wood),between([.045,.026,-.05],[.105,.024,-.070],.0058,wood),between([.103,.024,-.07],[.142,.005,-.06],.0058,wood),between([-.045,.024,-.05],[-.13,.006,-.10],.0058,wood));}
    g.add(b);g.scale.setScalar(s);return sh(g);};}
// folded linen stack and a limp plant
export function folded(w,h,d,m,n=3){const g=new THREE.Group();for(let i=0;i<n;i++){const y=h/n;g.add(rbox(w*(1-i*.012),y*.98,d*(1-(i%2)*.02),y*.47,m,(i%2)*.004,y*(i+.5),0,(i%3-1)*.012,5));}return g;}
export function sadPlant(){const g=new THREE.Group(),pot=mat(0xc9704a,.85),so=mat(0x4a382a,1),st=mat(0x9a9350,.8),lf=mat(0xa8a04c,.75,{side:2}),br=mat(0x9a6a3a,.85,{side:2}),gr=mat(0x7f9a48,.7,{side:2});g.add(lathe([[0,0],[.045,0],[.058,.085],[.066,.085],[.066,.108],[.056,.108],[.052,.09],[0,.09]],pot),cyl(.053,.053,.01,so,0,.092,0));g.add(cyl(.085,.075,.012,pot,0,.004,0));
  const leaf=(p,rx,ry,rz,s,m)=>{const q=new THREE.PlaneGeometry(.06,.11,6,10),a=q.attributes.position;for(let i=0;i<a.count;i++){const v=a.getY(i)/.11+.5,x=a.getX(i)/.03,w=Math.sin(Math.PI*Math.pow(v,.75))*.028;a.setXYZ(i,x*w,-v*.11,Math.abs(x)*w*.45-.03*v*v);}q.computeVertexNormals();const o=mesh(q,m);o.position.set(...p);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);g.add(o);};
  const stems=[[[0,.09,0],[.01,.20,.0],[.05,.27,.01],[.10,.24,.02],[.125,.17,.02]],[[0,.09,0],[-.012,.18,.01],[-.05,.23,.02],[-.095,.20,.03],[-.11,.14,.03]],[[0,.09,0],[.0,.22,-.01],[.01,.31,.0],[.03,.36,.01]],[[.01,.09,.01],[.02,.15,.04],[.03,.17,.08],[.03,.12,.11]]];stems.forEach((q,i)=>g.add(tube(q,.0042,i===2?gr:st,20,8)));
  leaf([.125,.17,.02],.1,.5,.1,1.05,lf);leaf([.10,.235,.02],.2,-.4,-.3,.8,br);leaf([-.11,.14,.03],.1,.3,.0,1,br);leaf([-.075,.215,.02],.2,1.2,.2,.8,lf);leaf([.03,.36,.01],2.5,.6,.3,.75,gr);leaf([.03,.12,.11],-.2,.1,0,.85,lf);leaf([.02,.02,.13],1.35,.7,0,.9,br);
  g.add(between([.035,.09,-.02],[.03,.33,-.012],.0035,mat(0xe3bf86,.8)),mesh(new THREE.TorusGeometry(.017,.0035,8,18),mat(0xe2574a,.7),.02,.27,-.005));return sh(g);}
