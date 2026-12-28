// Realistic people built from Microsoft Rocketbox avatars (MIT licence, see /models/real/LICENSES.md).
// Same interface as cast.js, plus: await ready(ctx) once before using anything. Metres, y up, facing +Z, feet at y=0.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const DIR='/models/real/';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rng=s=>{let a=(s*2654435761)>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const MODELS={},TEX={};let META={},POSES={},loading=null;
const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_v=V(),_m=new THREE.Matrix4();
// ---------- loading
export async function ready(ctx){return loading??=load(ctx)}
async function load(ctx){const J=async u=>(await fetch(DIR+u)).json();[META,POSES]=await Promise.all([J('meta.json'),J('poses.json')]);
  const only=ctx?.q?.only?.split(',');const L=new GLTFLoader(),T=new THREE.TextureLoader();const names=Object.keys(META).filter(n=>!only||only.includes(n));
  await Promise.all(names.map(async n=>{const M=META[n],g=await L.loadAsync(DIR+n+'.glb');const o={name:n,code:M.code,mean:M.mean,parts:{},bones:[]};
    g.scene.updateMatrixWorld(true);g.scene.traverse(x=>{if(x.isSkinnedMesh){const k=x.name;o.parts[k]={geo:x.geometry,morph:x.morphTargetDictionary,inv:x.skeleton.boneInverses,names:x.skeleton.bones.map(b=>b.name)};if(!x.geometry.boundingSphere)x.geometry.computeBoundingSphere()}});
    const root=g.scene.getObjectByName('Bip01');root.traverse(b=>{if(b.isBone)o.bones.push({name:b.name,parent:b===root?null:b.parent.name,p:b.position.clone(),q:b.quaternion.clone(),w:b.matrixWorld.clone()})});o.rest=Object.fromEntries(o.bones.map(b=>[b.name,b]));
    let top=0;const hp=o.parts.head.geo.attributes.position;for(let i=0;i<hp.count;i++)top=Math.max(top,hp.getY(i));o.height=top;
    const bp=o.parts.body.geo.attributes.position,sole=[];for(let i=0;i<bp.count;i++)if(bp.getY(i)<.035)sole.push(i);o.sole=sole;MODELS[n]=o;
    const tx=[];for(const p of Object.keys(o.parts))for(const k of['color','normal','specular'])if(M.tex.includes(p+'_'+k))tx.push([`${M.code}_${p}_${k}`,p==='opacity'?'png':'jpg',k==='color']);tx.push([M.code+'_bmask','png'],[M.code+'_hmask','png']);
    await Promise.all(tx.map(async([f,e,srgb])=>{const t=await T.loadAsync(DIR+f+'.'+e);t.flipY=false;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;TEX[f]=t}));}));
}
// ---------- material: photo texture recoloured per region through a mask (R top, G bottom, B skin, RG shoes, RB second top colour)
const matCache=new Map();
function regionMaterial(model,part,look){const M=MODELS[model],c=M.code,mm=M.mean,head=part==='head',hair=part==='opacity';const key=[model,part,JSON.stringify(look)].join('|');if(matCache.has(key))return matCache.get(key);
  const m=new THREE.MeshPhysicalMaterial({map:TEX[`${c}_${part}_color`],normalMap:TEX[`${c}_${part}_normal`]||null,roughness:.8,metalness:0,specularIntensity:.8});if(hair){m.alphaTest=.42;m.side=THREE.DoubleSide;m.roughness=.55}
  if(m.normalMap)m.normalScale.set(1,-1).multiplyScalar(head?.8:1);
  const spec=TEX[`${c}_${part}_specular`],mask=head?TEX[c+'_hmask']:part==='body'?TEX[c+'_bmask']:null;
  const lin=h=>h==null?null:new THREE.Color(h);const t=(h,mean)=>h==null?new THREE.Vector4(0,0,0,0):(()=>{const k=lin(h);return new THREE.Vector4(k.r,k.g,k.b,1)})();
  const lum=a=>Math.max(.004,a[0]*.2126+a[1]*.7152+a[2]*.0722);const sk=lin(look.skin);const face=mm.face,hand=mm.skin;const sm=head?face:hand;
  const U={uMask:{value:mask},uSpec:{value:spec||null},uTop:{value:t(look.top)},uBot:{value:t(look.bottom)},uSho:{value:t(look.shoes)},uTop2:{value:t(look.top2)},uHair:{value:t(look.hair)},
    uLum:{value:new THREE.Vector4(lum(mm.top),lum(mm.bottom),lum(mm.shoes),lum(mm.top2))},uHL:{value:lum(mm.hair)},uSkin:{value:sk?new THREE.Vector3(sk.r/sm[0],sk.g/sm[1],sk.b/sm[2]):new THREE.Vector3(1,1,1)},uEye:{value:new THREE.Vector3(...lin(look.eye??0x5a3a22).toArray())},uAge:{value:look.age||0},uCon:{value:look.con??.85}};
  m.defines={...m.defines,...(mask?{HAS_RM:1}:{}),...(head?{IS_HEAD:1}:{}),...(hair?{IS_HAIR:1}:{}),...(spec?{HAS_SPEC:1}:{})};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uMask,uSpec;uniform vec4 uTop,uBot,uSho,uTop2,uHair,uLum;uniform vec3 uSkin,uEye;uniform float uHL,uAge;float gSkin,gHair,gEye;uniform float uCon,uGray;
vec3 dye(vec3 c,vec4 t,float ml,float con){float l=pow(max(dot(c,vec3(.2126,.7152,.0722))/ml,.0),con);l=l>1.?1.+(l-1.)*.5:l;vec3 q=t.rgb*l;float m=max(q.r,max(q.g,q.b));q*=m>.8?(.8+.12*(1.-exp((.8-m)*4.)))/m:1.;return mix(c,q,t.a);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h11(i),h11(i+1.),f);}`)
   .replace('#include <map_fragment>',`#include <map_fragment>
gSkin=0.;gHair=0.;gEye=0.;
#ifdef HAS_RM
 {vec3 k=texture2D(uMask,vMapUv).rgb;vec3 c=diffuseColor.rgb;
 #ifdef IS_HEAD
  gHair=k.r;gEye=k.g;gSkin=k.b*(1.-gHair);vec3 sc=c*uSkin;float sl=dot(sc,vec3(.3,.6,.1));sc=mix(vec3(sl),sc,1.-.35*uAge);c=mix(c,sc,gSkin);
  if(gEye>.5){vec2 e=vMapUv-vec2(.2627,.9317);float d=length(e),a=atan(e.y,e.x),fw=fwidth(d)*1.2+.0002;vec3 w=mix(c*1.35,vec3(.80,.77,.74),.55)*mix(1.,.72,smoothstep(.02,.052,d));
   float fib=.55*n1(a*9.+40.)+.45*n1(a*23.+90.);float rr=d/.0178;vec3 ir=uEye*(.55+1.1*fib*smoothstep(.25,.6,rr))*(1.+.9*smoothstep(.75,.35,rr))*mix(1.,.25,smoothstep(.78,1.,rr));ir*=.75+.5*smoothstep(-.012,.016,e.y);
   ir=mix(vec3(.004),ir,smoothstep(.0062-fw,.0066+fw,d));w=mix(ir,w,smoothstep(.0172-fw,.0182+fw,d));c=d<.075?w:c;}c=mix(c,dye(diffuseColor.rgb,uHair,uHL,.8),gHair);
 #else
  float sh=min(k.r,k.g),t2=min(k.r,k.b),t=max(k.r-sh-t2,0.),b=max(k.g-sh,0.);gSkin=max(k.b-t2,0.);vec3 o=c;c=mix(c,dye(o,uTop,uLum.x,uCon),t);c=mix(c,dye(o,uBot,uLum.y,.85),b);c=mix(c,dye(o,uSho,uLum.z,.8),sh);c=mix(c,dye(o,uTop2,uLum.w,.8),t2);c=mix(c,o*uSkin,gSkin);
 #endif
 diffuseColor.rgb=c;}
#endif
#ifdef IS_HAIR
 gHair=1.;diffuseColor.rgb=dye(diffuseColor.rgb,uHair,uHL,.8);
#endif`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
#ifdef HAS_SPEC
 float sp=texture2D(uSpec,vMapUv).g;roughnessFactor=mix(.95,.55,clamp(sp*1.6,0.,1.));
#endif
 roughnessFactor=mix(roughnessFactor,.50,gSkin*.75);roughnessFactor=mix(roughnessFactor,.55,gHair*.7);roughnessFactor=mix(roughnessFactor,.07,gEye);`)
   .replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`vec3 wr=vec3(.38,.14,.07)*gSkin;vec3 wrap=clamp((vec3(dot(geometryNormal,directLight.direction))+wr)/((1.+wr)),0.,1.);reflectedLight.directDiffuse+=wrap*directLight.color*BRDF_Lambert(material.diffuseColor);`))
   .replace('#include <opaque_fragment>',`
 if(gEye>.5){float g=smoothstep(.9962,.9982,dot(normalize(vNormal),normalize(vec3(-.17,.21,.96))))+.35*smoothstep(.9985,.9994,dot(normalize(vNormal),normalize(vec3(.13,-.12,.98))));outgoingLight+=vec3(.95)*g;}
 #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'rb'+(mask?1:0)+(head?1:0)+(hair?1:0)+(spec?1:0);matCache.set(key,m);return m}
// ---------- building
const isFace=n=>/Eye|Jaw|Lip|Tongue|Mouth|Masseter|Caninus|Cheek|brow|Nose/i.test(n);
const hideInAO={onBeforeRender(r,s,c,g,mt){if(mt.isMeshNormalMaterial){this._dr=g.drawRange.count;g.setDrawRange(0,0)}},onAfterRender(r,s,c,g,mt){if(mt.isMeshNormalMaterial)g.setDrawRange(0,Infinity)}};
function build(o){const B=MODELS[o.body],H=MODELS[o.head||o.body];if(!B||!H)throw new Error('real.js: model not loaded '+o.body+' '+o.head);
  const root=new THREE.Group();root.name=o.name||'person';const body=new THREE.Group();root.add(body);
  // skeleton: body bones from the body model, face bones from the head model
  const J={};let top;for(const b of B.bones){if(isFace(b.name)&&H!==B)continue;const n=new THREE.Bone();n.name=b.name;n.position.copy(b.p);n.quaternion.copy(b.q);J[b.name]=n;b.parent?J[b.parent].add(n):top=n}
  if(H!==B)for(const b of H.bones)if(isFace(b.name)){const n=new THREE.Bone();n.name=b.name;n.position.copy(b.p);n.quaternion.copy(b.q);J[b.name]=n;J[b.parent].add(n)}
  body.add(top);const s=o.shape||{};
  const scl=(n,k)=>{for(const q of['L','R'])J[`Bip01_${q}_${n}`].position.multiplyScalar(k)};if(s.shoulder)scl('UpperArm',s.shoulder);if(s.neck)J.Bip01_Head.position.multiplyScalar(s.neck);if(s.head)J.Bip01_Head.scale.setScalar(s.head);if(s.legs){scl('Calf',s.legs);scl('Foot',s.legs)}if(s.arms){scl('Forearm',s.arms);scl('Hand',s.arms)}if(s.hand)for(const q of['L','R'])J[`Bip01_${q}_Hand`].scale.setScalar(s.hand);if(s.torso)for(const n of['Spine1','Spine2','Neck'])J['Bip01_'+n].position.multiplyScalar(s.torso);
  const meshes={},look=o.look||{};const add=(M,p,geo)=>{const P=M.parts[p];if(!P)return;const skel=new THREE.Skeleton(P.names.map(n=>J[n]||J.Bip01_Head),P.inv);const m=new THREE.SkinnedMesh(geo||P.geo,regionMaterial(M.name,p,look));m.name=p;if(P.morph&&m.geometry.morphAttributes.position){m.morphTargetDictionary=P.morph;m.morphTargetInfluences=Object.keys(P.morph).map(()=>0)}m.bind(skel,new THREE.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;if(p==='opacity')Object.assign(m,hideInAO);body.add(m);meshes[p]=m};
  for(const p of Object.keys(B.parts))if(p!=='head'&&p!=='opacity'&&!(o.hide||[]).includes(p))add(B,p,p==='body'&&s.deform?deformed(B,s.deform):null);add(H,'head');if(!(o.hide||[]).includes('opacity'))add(H,'opacity');
  root.userData={bones:J,joints:{},opts:o,body,meshes,B,H,top};joints(root);
  // height
  const nat=B.height+(H===B?0:(H.height-H.rest.Bip01_Head.w.elements[13])-(B.height-B.rest.Bip01_Head.w.elements[13]));root.userData.k=(o.height||nat)/nat;body.scale.setScalar(root.userData.k);
  express(root,o.face||{});pose(root,'stand');for(const a of o.extras||[])EXTRA[a.type||a]?.(root,a);return root}
export function express(p,f){for(const m of Object.values(p.userData.meshes))if(m.morphTargetDictionary)for(const[k,v]of Object.entries(f)){const i=m.morphTargetDictionary[k];if(i!==undefined)m.morphTargetInfluences[i]=v}return p}
// y-up frames on the main joints, so scenes written for cast.js can attach props or call joint.rotation.set(x,y,z)
const JN={hips:'Pelvis',spine:'Spine1',chest:'Spine2',neck:'Neck',head:'Head',shoulderL:'L_UpperArm',elbowL:'L_Forearm',wristL:'L_Hand',shoulderR:'R_UpperArm',elbowR:'R_Forearm',wristR:'R_Hand',hipL:'L_Thigh',kneeL:'L_Calf',ankleL:'L_Foot',hipR:'R_Thigh',kneeR:'R_Calf',ankleR:'R_Foot'},JP={spine:'hips',chest:'spine',neck:'chest',head:'neck',shoulderL:'chest',elbowL:'shoulderL',wristL:'elbowL',shoulderR:'chest',elbowR:'shoulderR',wristR:'elbowR',hipL:'hips',kneeL:'hipL',ankleL:'kneeL',hipR:'hips',kneeR:'hipR',ankleR:'kneeR'};
function joints(p){const U=p.userData,Q=n=>new THREE.Quaternion().setFromRotationMatrix((U.B.rest[n]).w).invert();for(const n in JN){const bn='Bip01_'+JN[n],g=new THREE.Group();g.name='joint_'+n;g.quaternion.copy(Q(bn));U.bones[bn].add(g);U.joints[n]=g;const st={x:0,y:0,z:0},ap=()=>{p.updateMatrixWorld(true);const D=JP[n]?turnOf(p,'Bip01_'+JN[JP[n]]):new THREE.Quaternion();setTurn(p,bn,D.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(st.x,st.y,st.z))))};
   Object.defineProperty(g,'rotation',{value:{set(x,y,z){Object.assign(st,{x,y,z});ap()},get x(){return st.x},set x(v){st.x=v;ap()},get y(){return st.y},set y(v){st.y=v;ap()},get z(){return st.z},set z(v){st.z=v;ap()},order:'XYZ'}})}
  const hp=U.joints.hips,f=()=>(U.opts.height||1.7)/1.7/U.k;const real=hp.position;Object.defineProperty(hp,'position',{value:{get x(){return U.top.position.x/f()},get y(){return U.top.position.y/f()},get z(){return U.top.position.z/f()},set x(v){U.top.position.x=v*f()},set y(v){U.top.position.y=v*f()},set z(v){U.top.position.z=v*f()},set(x,y,z){U.top.position.set(x*f(),y*f(),z*f())}}});
  U.setHand=(s,n)=>setHand(p,s,n);const F=(s)=>{const g=new THREE.Group(),h=handFrame(U,s),H=restP(U,`Bip01_${s}_Hand`);g.position.copy(h.f.clone().multiplyScalar(.095).addScaledVector(h.n,.03));U.joints['wrist'+s].add(g);return g};U.anchorL=F('L');U.anchorR=F('R');U.hold=new THREE.Group();U.hold.position.set(0,-.10,.34);U.joints.chest.add(U.hold);U.head=U.joints.head;U.eyes=[]}
const EXTRA={};
const defCache=new Map();function deformed(B,fn){const k=B.name+fn.toString();if(defCache.has(k))return defCache.get(k);const g=B.parts.body.geo.clone(),p=g.attributes.position;for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i);fn(_v);p.setXYZ(i,_v.x,_v.y,_v.z)}defCache.set(k,g);return g}
// ---------- posing
function applyClip(p,clip,i=0,w=1,filter){const U=p.userData,J=U.bones,R=POSES[clip][i];for(const n in R.b){const b=J[n];if(!b||isFace(n)||(filter&&!filter(n)))continue;_q.fromArray(R.b[n]);w>=1?b.quaternion.copy(_q):b.quaternion.slerp(_q,w)}if(!filter){const r=U.B.rest.Bip01.w.elements[13];U.top.position.set(R.p[0],R.p[1]*r/.9,R.p[2])}}
function ground(p){const U=p.userData;p.updateMatrixWorld(true);const m=U.meshes.body;m.skeleton.update();let lo=9;const inv=_m.copy(p.matrixWorld).invert();for(const i of U.B.sole){m.getVertexPosition(i,_v);_v.applyMatrix4(m.matrixWorld).applyMatrix4(inv);lo=Math.min(lo,_v.y)}U.top.position.y-=lo/U.k;p.updateMatrixWorld(true)}
const REF={chest:[0,1.12,-.005],sh:[.15,1.262,-.005]};
function posMS(p,name){const U=p.userData;return _v.setFromMatrixPosition(U.bones[name].matrixWorld).applyMatrix4(_m.copy(U.body.matrixWorld).invert()).clone()}
const basis=(a,b)=>{const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize(),z=x.clone().cross(y);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))};
const restP=(U,n)=>V().setFromMatrixPosition(U.B.rest[n].w);
const HANDS={relaxed:[.30,.35,.25,.15],flat:[.04,.05,.04,0],open:[-.06,.06,.05,-.25],fist:[1.25,1.55,1.0,.75],grip:[.75,.95,.6,.45],point:[1.2,1.5,.9,.6],type:[.35,.55,.35,.1]};
function handFrame(U,s){const b=`Bip01_${s}_`,H=restP(U,b+'Hand'),f=restP(U,b+'Finger22').sub(H).normalize(),a=restP(U,b+'Finger1').sub(restP(U,b+'Finger4'));const n=f.clone().cross(a).multiplyScalar(s==='L'?1:-1);n.addScaledVector(f,-n.dot(f)).normalize();return{f,n,flex:f.clone().cross(n).normalize(),thumb:a.normalize().clone().cross(n).normalize()}}
/** Hand shape: relaxed flat open fist grip point type */
export function setHand(p,s,shape='relaxed'){const U=p.userData,h=HANDS[shape]||HANDS.relaxed,F=handFrame(U,s),b=`Bip01_${s}_`;p.updateMatrixWorld(true);const D=turnOf(p,b+'Hand');for(let i=1;i<5;i++){let d=D.clone();const c=shape==='point'&&i===1?[.02,.05,.05]:h;for(const[j,n]of[['',0],['1',1],['2',2]]){d.multiply(_q.setFromAxisAngle(F.flex,c[n]*(1+(i-2.5)*.05)));setTurn(p,`${b}Finger${i}${j}`,d)}}
  let d=D.clone();for(const[j,k]of[['',1],['1',.6],['2',.8]]){d.multiply(_q.setFromAxisAngle(F.thumb,h[3]*k));setTurn(p,`${b}Finger0${j}`,d)}}
/** Two-bone arm reach, same convention as cast.js: target = wrist position in chest space (metres on a 1.7 m person). */
export function reach(p,s,target,{pole,fingers,palm,hand}={}){const U=p.userData,k=s==='L'?1:-1,b=`Bip01_${s}_`;p.updateMatrixWorld(true);const Dc=turnOf(p,'Bip01_Spine2'),f=(U.opts.height||1.7)/1.7/U.k;const C=posMS(p,'Bip01_L_UpperArm').add(posMS(p,'Bip01_R_UpperArm')).multiplyScalar(.5);
  const T=V(target[0],target[1]+REF.chest[1]-REF.sh[1],target[2]+REF.chest[2]-REF.sh[2]+(U.opts.reachZ||0)).multiplyScalar(f).applyQuaternion(Dc).add(C),S=posMS(p,b+'UpperArm');
  const r0=restP(U,b+'UpperArm'),r1=restP(U,b+'Forearm'),r2=restP(U,b+'Hand'),u0=r1.clone().sub(r0),w0=r2.clone().sub(r1),L1=u0.length(),L2=w0.length()*(U.opts.shape?.arms||1);const v=T.clone().sub(S),d=clamp(v.length(),.1,L1+L2-.004);v.normalize();const P=V(...(pole||[k*.6,-1,-.5])).applyQuaternion(Dc);P.addScaledVector(v,-P.dot(v)).normalize();
  const cA=clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1),sA=Math.sqrt(1-cA*cA),u=v.clone().multiplyScalar(cA).addScaledVector(P,sA),e=S.clone().addScaledVector(u,L1),w=S.clone().addScaledVector(v,d).sub(e).normalize(),h=u.clone().cross(P.clone().negate()),h0=u0.clone().cross(w0);
  setTurn(p,b+'UpperArm',basis(u,h).multiply(basis(u0,h0).invert()));let D2=basis(w,h).multiply(basis(w0,h0).invert());const F=handFrame(U,s);
  if(fingers){const ff=V(...fingers).applyQuaternion(Dc),nn=V(...palm).applyQuaternion(Dc);const D3=basis(ff,nn).multiply(basis(F.f,F.n).invert());const q=D2.clone().invert().multiply(D3),ax=w0.clone().normalize();let t=2*Math.atan2(q.x*ax.x+q.y*ax.y+q.z*ax.z,q.w);t=Math.atan2(Math.sin(t),Math.cos(t));D2=D2.multiply(new THREE.Quaternion().setFromAxisAngle(ax,t*.5));setTurn(p,b+'Forearm',D2);setTurn(p,b+'Hand',D3)}else{setTurn(p,b+'Forearm',D2);setTurn(p,b+'Hand',D2)}
  setHand(p,s,hand||'relaxed');return p}
const bend=(p,n,x=0,y=0,z=0)=>{p.updateMatrixWorld(true);setTurn(p,n,turnOf(p,n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'))))};
function clipAt(p,clip,t){const n=POSES[clip].length,x=((t%1)+1)%1*n,i=Math.floor(x);applyClip(p,clip,i);applyClip(p,clip,(i+1)%n,x-i,()=>true)}
/** Named poses. amount may also be {amount, phase, seat}. */
export function pose(person,name='stand',amount=1,phase){let opt={};if(typeof amount==='object'){opt=amount;phase=amount.phase;amount=amount.amount??1}const U=person.userData,g=(U.opts.fem??0)>.5?'f':'m',r=rng((U.opts.seed||1)+31),a=amount,j=()=>r()*2-1,K=[['L',1],['R',-1]];const S=['stand_','stand2_','stand3_'][Math.floor(r()*3)]+g,Si=r()>.5?1:0;
  const E=n=>applyClip(person,n+'_'+g,0);let head=[j()*.12,j()*.03,j()*.03],gr=true;applyClip(person,S,Si);U.poseName=name;
  switch(name){
  case'walk':case'run':clipAt(person,name+'_'+g,phase??.12);U.top.position.x=0;U.top.position.z=0;head=[0,name==='run'?-.04:.02,0];break;
  case'wave':applyClip(person,'wave_'+g,1);head=[0,-.03,.07];break;
  case'sit':applyClip(person,'sit_'+g,Si);break;
  case'sitType':applyClip(person,'sitTable_'+g,Si);bend(person,'Bip01_Spine1',.08);for(const[s,k]of K)reach(person,s,[k*.095,-.20,.33],{pole:[k*.7,-1,-.3],fingers:[-k*.12,-.18,1],palm:[0,-1,0],hand:'type'});head=[0,.22,0];break;
  case'phone':applyClip(person,'phone_'+g,1);head=null;break;
  case'shrug':applyClip(person,'shrug_'+g,1);head=[0,-.03,.12*a];break;
  case'cheer':for(const[s,k]of K){bend(person,`Bip01_${s}_Clavicle`,0,0,k*.35*a);reach(person,s,[k*.27,.52,.06],{pole:[k*1,-.1,.1],fingers:[-k*.1,1,.1],palm:[-k*.4,0,1],hand:'fist'})}head=[0,-.14,0];break;
  case'lean':U.top.position.z-=.16*a;bend(person,'Bip01_Spine',.45*a);bend(person,'Bip01_Spine1',.12*a);for(const[s,k]of K)reach(person,s,[k*.07,-.16,.36],{pole:[k*1,-.55,.1],fingers:[-k*.9,-.12,.25],palm:[0,-1,0],hand:'relaxed'});head=[0,.0,0];break;
  case'point':bend(person,'Bip01_Spine2',0,.10*a);reach(person,'R',[-.20,.13,.46],{pole:[-1,-.8,-.2],fingers:[-.15,.12,1],palm:[1,-.2,0],hand:'point'});break;
  case'hold':for(const[s,k]of K)reach(person,s,[k*.145,-.115,.28],{pole:[k*.7,-1,-.4],fingers:[-k*.28,.02,1],palm:[-k*.55,.85,0],hand:'flat'});break;
  case'crossed':reach(person,'L',[-.075,-.075,.205],{pole:[1,-.75,.25],fingers:[-1,.12,-.05],palm:[0,-.1,-1],hand:'flat'});reach(person,'R',[.085,-.105,.235],{pole:[-1,-.75,.25],fingers:[1,.20,-.22],palm:[0,-.1,-1],hand:'grip'});break;
  case'armsWide':for(const[s,k]of K)reach(person,s,[k*.48,.04,.22],{pole:[k*.1,-1,-.3],fingers:[k*.9,.18,.45],palm:[-k*.2,.55,1],hand:'open'});break;
  case'ladle':bend(person,'Bip01_Spine1',.08);reach(person,'R',[-.10,-.06,.35],{pole:[-1,-.6,-.1],fingers:[.35,-.25,1],palm:[.7,-.7,0],hand:'fist'});reach(person,'L',[.16,-.17,.28],{pole:[.8,-1,-.3],fingers:[-.35,-.05,1],palm:[-.4,.9,0],hand:'grip'});head=[0,.22,0];break;
  case'talk':reach(person,'R',[-.20,-.05,.29],{pole:[-.7,-1,-.3],fingers:[-.35,.35,1],palm:[.25,1,.1],hand:'open'});head=[.06,.02,.07];break;
  case'lookUp':bend(person,'Bip01_Spine2',-.08*a);head=[0,-.55*a,0];break;
  case'hipHands':for(const[s,k]of K)reach(person,s,[k*.215,-.235,.03],{pole:[k*1,.1,-.55],fingers:[-k*.5,-.5,.55],palm:[-k*.8,-.3,-.35],hand:'grip'});break;
  case'folder':reach(person,'L',[.09,-.13,.20],{pole:[.9,-.9,-.2],fingers:[-.95,.05,.25],palm:[-.1,.1,-1],hand:'grip'});break;
  case'tablet':reach(person,'L',[.10,-.10,.29],{pole:[.7,-1,-.2],fingers:[-.8,.15,.5],palm:[0,.9,-.4],hand:'flat'});reach(person,'R',[-.06,-.035,.305],{pole:[-.9,-.8,-.2],fingers:[.55,-.35,.7],palm:[.2,-1,-.1],hand:'point'});head=[0,.24,0];break;
  case'think':reach(person,'R',[-.045,.10,.20],{pole:[-.4,-1,.1],fingers:[.25,.85,.1],palm:[.2,.1,-1],hand:'point'});reach(person,'L',[-.05,-.12,.21],{pole:[.9,-.9,.1],fingers:[-1,.1,.1],palm:[0,.8,-.5],hand:'relaxed'});head=[.12,-.06,.10];break;
  case'bike':{U.top.position.set(0,.98*(U.B.rest.Bip01.w.elements[13]/.9),-.12);bend(person,'Bip01_Spine',.45);bend(person,'Bip01_Spine1',.15);for(const[s,k]of K){const up=k>0;const q=(x)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,0,0));setTurn(person,`Bip01_${s}_Thigh`,q(up?-1.45:-.70));setTurn(person,`Bip01_${s}_Calf`,q(up?.05:.05));setTurn(person,`Bip01_${s}_Foot`,q(.12));reach(person,s,[k*.24,-.16,.41],{pole:[k*1,-.7,0],fingers:[0,-.35,1],palm:[0,-1,-.3],hand:'fist'})}head=[0,.02,0];gr=false;break}
  }
  if(gr)ground(person);else person.updateMatrixWorld(true);
  if((U.opts.armsOut||0)&&/stand|walk|sit$|lookUp/.test(name))for(const[s,k]of K)bend(person,`Bip01_${s}_UpperArm`,0,0,k*U.opts.armsOut);
  if(opt.seat){const y=opt.seat+.10*U.k;U.top.position.y+=(y-posMS(person,'Bip01_Pelvis').y*U.k)/U.k;person.updateMatrixWorld(true)}
  if(head)face(person,...head);return person}
// Rotate a bone so that, in the person's own frame, it is turned by quaternion D away from its rest (A-pose) orientation.
const E=new THREE.Euler(0,0,0,'YXZ');
function setTurn(p,name,D){const U=p.userData,b=U.bones[name],rest=(isFace(name)?U.H:U.B).rest[name]||U.B.rest[name];_m.copy(p.matrixWorld).invert().multiply(b.parent.matrixWorld);_m.decompose(_v,_q2,V());_q.setFromRotationMatrix(rest.w);b.quaternion.copy(_q2.invert()).multiply(D).multiply(_q);b.updateMatrixWorld(true)}
function turnOf(p,name){const U=p.userData,b=U.bones[name],rest=U.B.rest[name];_m.copy(p.matrixWorld).invert().multiply(b.matrixWorld);const q=new THREE.Quaternion();_m.decompose(_v,q,V());return q.multiply(_q.setFromRotationMatrix(rest.w).invert())}
/** Head direction in the person's frame: yaw to their left (+), pitch down (+), tilt; eyes add a little extra. */
export function face(p,yaw=0,pitch=0,tilt=0,ey=0,ep=0){p.updateMatrixWorld(true);const c=turnOf(p,'Bip01_Spine2'),h=new THREE.Quaternion().setFromEuler(E.set(pitch,yaw,tilt));setTurn(p,'Bip01_Neck',c.clone().slerp(h,.45));setTurn(p,'Bip01_Head',h);const e=new THREE.Quaternion().setFromEuler(E.set(pitch+ep,yaw+ey,tilt));for(const s of['L','R'])setTurn(p,`Bip01_${s}Eye`,e);p.userData.gaze={yaw,pitch,tilt};return p}
/** Turn head, neck and eyes toward a world-space point, within a comfortable range. */
export function lookAtPoint(person,pt,strength=1){person.updateMatrixWorld(true);const U=person.userData,e=V().setFromMatrixPosition(U.bones.Bip01_LEye.matrixWorld).add(V().setFromMatrixPosition(U.bones.Bip01_REye.matrixWorld)).multiplyScalar(.5);const d=person.worldToLocal(pt.clone()).sub(person.worldToLocal(e)).normalize();const f=V(0,0,1).applyQuaternion(turnOf(person,'Bip01_Spine2')),cy=Math.atan2(f.x,f.z);let yaw=Math.atan2(d.x,d.z)-cy;yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));const pit=-Math.asin(clamp(d.y,-1,1)),y=clamp(yaw,-1.1,1.1)*.88*strength,q=clamp(pit,-.6,.6)*.85*strength;
  return face(person,cy+y,q,U.gaze?.tilt||0,clamp(yaw-y,-.35,.35),clamp(pit-q,-.22,.22))}
// ---------- cast
const R=d=>(over={})=>makePerson({...d,...over});
export function makePerson(o){return build(o)}
export const CAST={
  player:R({name:'player',body:'Male_Adult_12',head:'Male_Child_01',height:1.60,fem:0,seed:3,look:{skin:0xd9a27c,top:0xdc9c1e,top2:0xf2efe8,bottom:0x4a6488,shoes:0xf0ede6,hair:0x3a241a},shape:{shoulder:.86,head:1.17,arms:.97},face:{smile:.55,squint:.15,browUp:.2}}),
  friend:R({name:'friend',body:'Female_Child_01',head:'Female_Party_02',height:1.57,fem:1,seed:8,look:{skin:0x9c6644,top:0xe2735c,top2:0xe2735c,bottom:0xd9cfb8,shoes:0x6fb7a8,hair:0x2a1a14},shape:{head:.86},face:{smile:.7,squint:.2,browUp:.3}}),
  sal:R({name:'sal',body:'Male_Adult_14',head:'Medical_Male_03',height:1.73,fem:0,seed:5,look:{skin:0xd89c78,top:0x7c2f2c,bottom:0x33363d,shoes:0x3a3431,hair:0x4a4038},face:{smile:.6,squint:.3,browUp:.2}}),
};
export function randomPerson(seed=1,o={}){return CAST.player()}
