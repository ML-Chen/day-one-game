// Shared rendering setup. Scene modules export: async build(ctx) -> {camera, sky?, ...}
// ctx: {THREE, scene, renderer, q, tex(name,rep), setSky(opts), post(opts)}
import * as THREE from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const texLoader=new THREE.TextureLoader();
// Poly Haven PBR set stored in /tex/<name>_{diff,nor,arm}.jpg (arm = AO, roughness, metalness)
export async function pbr(name,rep=1,extra={}){
  const L=async(s,srgb)=>{const t=await texLoader.loadAsync(`/tex/${name}_${s}.jpg`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.setScalar(rep);t.anisotropy=16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
  const [map,normalMap,arm]=await Promise.all([L('diff',true),L('nor'),L('arm')]);
  return new THREE.MeshStandardMaterial({map,normalMap,roughnessMap:arm,aoMap:arm,metalnessMap:arm,metalness:1,roughness:1,...extra});
}
// Load an HDR sky; finds the sun in it so the shadow light matches the picture.
export async function setSky(ctx,name,{rotate=0,sunAz=null,sunCap=60,envIntensity=1,bgIntensity=1,sunIntensity=3.5,sunColor=null,sunDir=null,shadowSize=120,shadowRes=4096,target=[0,0,0],background=true,win=null}={}){
  const {scene,renderer}=ctx;
  const t=await new HDRLoader().setDataType(THREE.FloatType).loadAsync(`/hdr/${name}.hdr`);
  t.mapping=THREE.EquirectangularReflectionMapping;
  const {data,width:w,height:h}=t.image;let best=-1,bi=0;
  for(let y=0;y<h/2;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,l=data[i]+data[i+1]+data[i+2];if(l>best){best=l;bi=i;}}
  const px=(bi/4)%w,py=Math.floor(bi/4/w);
  const u=(px+.5)/w,v=1-(py+.5)/h,th=(1-v)*Math.PI,ph=(u-.5)*2*Math.PI;
  let d=new THREE.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
  if(name.startsWith('rom_'))d.set(...await(await fetch(`/hdr/${name}.json`)).json()); // painted skies know where their sun is
  if(sunAz!==null){const cur=Math.atan2(d.x,-d.z);rotate=cur-sunAz*Math.PI/180;} // sunAz: compass degrees (0 north, 90 east)
  d.applyAxisAngle(new THREE.Vector3(0,1,0),rotate);
  if(sunDir)d.set(...sunDir).normalize();
  const cap=sunCap;for(let i=0;i<data.length;i++)if(data[i]>cap)data[i]=cap; // avoid fireflies
  t.needsUpdate=true;
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(t).texture;
  if(background)scene.background=t;
  scene.backgroundRotation.y=scene.environmentRotation.y=rotate;
  scene.environmentIntensity=envIntensity;scene.backgroundIntensity=bgIntensity;
  const sun=new THREE.DirectionalLight(sunColor??0xfff1dc,sunIntensity);
  const T=new THREE.Vector3(...target);sun.position.copy(T).addScaledVector(d,shadowSize*4);sun.target.position.copy(T);
  sun.castShadow=true;sun.shadow.mapSize.set(shadowRes,shadowRes);const c=sun.shadow.camera;c.left=c.bottom=-shadowSize;c.right=c.top=shadowSize;c.near=1;c.far=shadowSize*9;sun.shadow.bias=-.0004;sun.shadow.normalBias=.04*shadowSize/60;sun.shadow.radius=3;
  if(win){ // sharp painted sky for the part the camera sees; same coordinates as the full sky
    const wt=await new HDRLoader().setDataType(THREE.HalfFloatType).loadAsync(`/hdr/w_${win}.hdr`),b=await(await fetch(`/hdr/w_${win}.json`)).json();wt.minFilter=THREE.LinearFilter;wt.generateMipmaps=false;
    const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,depthTest:false,depthWrite:false,uniforms:{t:{value:wt},b:{value:new THREE.Vector4(...b)},r:{value:rotate},k:{value:bgIntensity},c:{value:sunCap}},vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader:`uniform sampler2D t;uniform vec4 b;uniform float r,k,c;varying vec3 d;void main(){vec3 n=normalize(d);float s=sin(r),q=cos(r);n=vec3(n.x*q-n.z*s,n.y,n.x*s+n.z*q);float a=atan(n.z,n.x);if(a<b.x)a+=6.2831853;if(a>b.x+6.2831853)a-=6.2831853;vec2 u=vec2((a-b.x)/(b.y-b.x),(asin(clamp(n.y,-1.,1.))-b.z)/(b.w-b.z));if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)discard;gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(c))*k,1.);}`});
    const o=new THREE.Mesh(new THREE.SphereGeometry(10,64,32),m);o.frustumCulled=false;o.renderOrder=-100;o.userData.noAO=true;o.name='skywindow';scene.add(o);}
  scene.add(sun,sun.target);ctx.sun=sun;ctx.sunDir=d;return {sun,dir:d};
}
const Atmos={uniforms:{tDiffuse:{value:null},tDepth:{value:null},invP:{value:new THREE.Matrix4()},camW:{value:new THREE.Matrix4()},camP:{value:new THREE.Vector3()},
  sunDir:{value:new THREE.Vector3(0,1,0)},fogColor:{value:new THREE.Color(0xa9bdd4)},sunCol:{value:new THREE.Color(0xffd2a0)},density:{value:.0004},heightFall:{value:.004},skyFog:{value:.0},maxFog:{value:.95},sunPow:{value:8}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tDiffuse,tDepth;uniform mat4 invP,camW;uniform vec3 camP,sunDir,fogColor,sunCol;uniform float density,heightFall,skyFog,maxFog,sunPow;varying vec2 vUv;
 void main(){vec4 c=texture2D(tDiffuse,vUv);float d=texture2D(tDepth,vUv).x;vec4 p=invP*vec4(vec3(vUv,d)*2.-1.,1.);p/=p.w;vec3 w=(camW*vec4(p.xyz,1.)).xyz;vec3 r=w-camP;float L=length(r);vec3 v=r/L;
 float k=heightFall*v.y;float od=density*exp(-heightFall*max(camP.y,0.))*(abs(k)<1e-5?L:(1.-exp(-k*L))/k);
 float f=min(1.-exp(-od),maxFog);if(d>=.99999)f=skyFog*exp(-max(v.y,0.)*14.);
 float s=pow(max(dot(v,sunDir),0.),sunPow);vec3 fc=mix(fogColor,sunCol,s);gl_FragColor=vec4(mix(c.rgb,fc,f),c.a);}`};
const Rays={uniforms:{tDiffuse:{value:null},tDepth:{value:null},s:{value:new THREE.Vector2(.5,.5)},amt:{value:0},col:{value:new THREE.Color(1,.8,.55)},len:{value:.85},asp:{value:1.78}},vertexShader:Atmos.vertexShader,
 fragmentShader:`uniform sampler2D tDiffuse,tDepth;uniform vec2 s;uniform float amt,len,asp;uniform vec3 col;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 st=(s-vUv)*len/56.;vec2 u=vUv+st*h(gl_FragCoord.xy);float a=0.,w=1.,W=0.;for(int i=0;i<56;i++){vec2 q=clamp(u,.001,.999);float sky=step(.99999,texture2D(tDepth,q).x);vec3 k=texture2D(tDiffuse,q).rgb;a+=w*sky*min(max(dot(k,vec3(.33))-.75,0.),2.5)*smoothstep(.85,.0,length((q-s)*vec2(asp,1.)));W+=w;w*=.972;u+=st;}
 float here=step(.99999,texture2D(tDepth,vUv).x);gl_FragColor=vec4(c.rgb+col*(a/W)*amt*(1.-.75*here),c.a);}`};
const Grade={uniforms:{shC:{value:new THREE.Color(1,1,1)},hiC:{value:new THREE.Color(1,1,1)},tDiffuse:{value:null},sat:{value:1.06},con:{value:1.04},vig:{value:.18},tint:{value:new THREE.Color(1,1,1)},grain:{value:.012}},vertexShader:Atmos.vertexShader,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float sat,con,vig,grain;uniform vec3 tint,shC,hiC;varying vec2 vUv;
 void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*tint;float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(shC,hiC,smoothstep(.12,.72,l));c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;vec2 q=vUv-.5;c*=1.-vig*dot(q,q)*2.;
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*grain;gl_FragColor=vec4(max(c,0.),1.);}`};
export async function start(mod,q){
  const W=innerWidth,H=innerHeight;
  const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(+(q.pr||1));renderer.setSize(W,H);document.body.append(renderer.domElement);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  const scene=new THREE.Scene();
  const ctx={THREE,scene,renderer,q,W,H,pbr,setSky:(n,o)=>setSky(ctx,n,o),
    look:{exposure:1,ao:1,aoRadius:1.2,bloom:.18,bloomThreshold:1,bloomRadius:.6,fog:{density:.0003,heightFall:.003,color:0xa9bdd4,sun:0xffd2a0,sky:.0,max:.95,sunPow:8},grade:{sat:1.06,con:1.04,vig:.18,tint:[1,1,1],grain:.012},aa:4}};
  const r=await mod.build(ctx);const cam=r.camera;cam.aspect=W/H;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const L=ctx.look;renderer.toneMappingExposure=L.exposure;if(L.tone)renderer.toneMapping={neutral:THREE.NeutralToneMapping,agx:THREE.AgXToneMapping,aces:THREE.ACESFilmicToneMapping}[L.tone];
  const S=renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt=new THREE.WebGLRenderTarget(S.x,S.y,{type:THREE.HalfFloatType,samples:L.aa});
  const comp=new EffectComposer(renderer,rt);comp.addPass(new RenderPass(scene,cam));
  const ao=new GTAOPass(scene,cam,W,H);ao.blendIntensity=L.ao;ao.updateGtaoMaterial({radius:L.aoRadius,distanceExponent:1.4,thickness:1,scale:1.1,samples:16});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});
  // leaves, hair and other cut-out cards: draw their real outline into the depth and normal buffer, not solid squares
  {const cards=[];scene.traverse(o=>{const m=o.material;if(o.isMesh&&m&&!Array.isArray(m)&&m.alphaTest>0&&m.map)cards.push(o);});
   const skip=[];scene.traverse(o=>{if(o.userData.noAO)skip.push(o);});if((cards.length||skip.length)&&ao._renderOverride){const orig=ao._renderOverride.bind(ao),mats=new Map();const nm=t=>{if(!mats.has(t)){const n=new THREE.MeshNormalMaterial({side:THREE.DoubleSide});n.blending=THREE.NoBlending;n.onBeforeCompile=s=>{s.uniforms.aM={value:t};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vCut;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCut=uv;');s.fragmentShader=s.fragmentShader.replace('void main() {','uniform sampler2D aM;varying vec2 vCut;\nvoid main() {\nif(texture2D(aM,vCut).a<.45)discard;');};mats.set(t,n);}return mats.get(t);};
    ao._renderOverride=(r,m,rt2,cc,ca)=>{const vis=cards.map(o=>o.visible);const sv=skip.map(o=>o.visible);cards.forEach(o=>o.visible=false);skip.forEach(o=>o.visible=false);orig(r,m,rt2,cc,ca);const bg=scene.background,ac=r.autoClear,lm=cam.layers.mask,old=cards.map(o=>o.material);cards.forEach((o,i)=>{o.visible=vis[i];o.layers.enable(9);o.material=nm(o.material.map);});scene.background=null;r.autoClear=false;cam.layers.set(9);r.setRenderTarget(rt2);r.render(scene,cam);cam.layers.mask=lm;scene.background=bg;r.autoClear=ac;cards.forEach((o,i)=>o.material=old[i]);skip.forEach((o,i)=>o.visible=sv[i]);};}}
  comp.addPass(ao);
  const at=new ShaderPass(Atmos),u=at.uniforms;u.tDepth.value=ao.normalRenderTarget.depthTexture;u.invP.value.copy(cam.projectionMatrixInverse);u.camW.value.copy(cam.matrixWorld);u.camP.value.setFromMatrixPosition(cam.matrixWorld);
  if(ctx.sunDir)u.sunDir.value.copy(ctx.sunDir);const F=L.fog;u.fogColor.value.set(F.color);u.sunCol.value.set(F.sun);u.density.value=F.density;u.heightFall.value=F.heightFall;u.skyFog.value=F.sky;u.maxFog.value=F.max;u.sunPow.value=F.sunPow??8;comp.addPass(at);
  if(L.rays&&ctx.sunDir){const sp=ctx.sunDir.clone().multiplyScalar(1e4).add(cam.position).project(cam);const ry=new ShaderPass(Rays),v=ry.uniforms;v.tDepth.value=ao.normalRenderTarget.depthTexture;v.s.value.set(sp.x*.5+.5,sp.y*.5+.5);v.amt.value=(sp.z<1?1:0)*(L.rays.amt??.4);v.asp.value=W/H;if(L.rays.color)v.col.value.set(L.rays.color);if(L.rays.len)v.len.value=L.rays.len;comp.addPass(ry);}
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(W,H),L.bloom,L.bloomRadius,L.bloomThreshold));
  comp.addPass(new OutputPass());
  const g=new ShaderPass(Grade);Object.assign(g.uniforms.sat,{value:L.grade.sat});g.uniforms.con.value=L.grade.con;g.uniforms.vig.value=L.grade.vig;g.uniforms.grain.value=L.grade.grain;g.uniforms.tint.value.setRGB(...L.grade.tint);if(L.grade.sh)g.uniforms.shC.value.setRGB(...L.grade.sh);if(L.grade.hi)g.uniforms.hiC.value.setRGB(...L.grade.hi);comp.addPass(g);
  const t0=performance.now();if(r.update)r.update(+(q.t||0));comp.render();
  const gl=renderer.getContext();gl.finish();const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  const i=renderer.info;console.log('INFO',JSON.stringify({ms:Math.round(performance.now()-t0),geoms:i.memory.geometries,textures:i.memory.textures}));
  window.__cam=(p,l,f)=>{cam.position.set(...p);cam.fov=f;cam.lookAt(...l);cam.updateProjectionMatrix();cam.updateMatrixWorld();renderer.setRenderTarget(null);renderer.render(scene,cam);gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);};
  let tris=0;scene.traverseVisible(o=>{if(o.isMesh){const c=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position?.count||0;tris+=c/3*(o.isInstancedMesh?o.count:1);}});console.log('TRIS',Math.round(tris));
}
