// Moving shadows near the player (people, birds, robots, trees) plus soft round contact shadows for everyone.
import * as THREE from 'three';import {U} from './shade.js';import {P} from './player.js';
const depth=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`#include <skinning_pars_vertex>
void main(){vec3 transformed=position,objectNormal=vec3(0.,1.,0.);
#include <skinbase_vertex>
#include <skinning_vertex>
vec4 w=vec4(transformed,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
gl_Position=projectionMatrix*modelViewMatrix*w;}`,fragmentShader:`void main(){gl_FragColor=vec4(1.);}`});
const R=24,cam=new THREE.OrthographicCamera(-R,R,R,-R,1,220);let rt=null,size=0,n=0,skip=1;cam.layers.set(3);const bias=new THREE.Matrix4(),dir=new THREE.Vector3(),c=new THREE.Vector3(),r=new THREE.Vector3(),u=new THREE.Vector3();
export const caster=o=>{o.traverse(q=>{if(q.isMesh)q.layers.enable(3);});return o;}; // seen by the shadow camera
export const shadowOnly=o=>{o.layers.set(3);return o;};
export function setShadowSize(s,every=1){skip=every;if(s===size)return;size=s;rt?.dispose();rt=null;U.uDynOn.value=0;if(!s)return;rt=new THREE.WebGLRenderTarget(s,s,{depthTexture:new THREE.DepthTexture(s,s,THREE.UnsignedIntType),minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});U.uDyn.value=rt.depthTexture;U.uDynPx.value=1/s;n=0;}
export function renderShadow(renderer,scene,every=skip){if(!size||U.uSun.value.y<.03||U.uSunC.value.length()<.4){U.uDynOn.value=0;return;}if(n++%every)return;dir.copy(U.uSun.value);if(dir.y<.16){dir.y=.16;dir.normalize();}
  c.set(P.x,P.y+.8,P.z);cam.position.copy(c).addScaledVector(dir,110);cam.lookAt(c);cam.updateMatrixWorld();const px=2*R/size;r.setFromMatrixColumn(cam.matrixWorld,0);u.setFromMatrixColumn(cam.matrixWorld,1);const a=c.dot(r),b=c.dot(u);cam.position.addScaledVector(r,Math.round(a/px)*px-a).addScaledVector(u,Math.round(b/px)*px-b);cam.updateMatrixWorld();
  U.uDynM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const t=renderer.getRenderTarget(),sw=[];scene.traverseVisible(o=>{if(o.isMesh&&(o.layers.mask&8)){sw.push([o,o.material]);o.material=o.userData.depth||depth;}});renderer.setRenderTarget(rt);renderer.clear();try{renderer.render(scene,cam);}finally{renderer.setRenderTarget(t);for(const[o,m]of sw)o.material=m;}U.uDynOn.value=1;}
// contact shadows
const MAX=80;let blob,k=0;const M=new THREE.Matrix4();
export function initBlobs(scene){const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);blob=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){float k=smoothstep(1.,.1,length(v));gl_FragColor=vec4(mix(vec3(1.),vec3(.42,.36,.46),k),1.);}`}),MAX);blob.frustumCulled=false;blob.renderOrder=3;scene.add(blob);}
export function blobAt(x,y,z,s=.7){if(k<MAX){M.makeScale(s,1,s).setPosition(x,y+.012,z);blob.setMatrixAt(k++,M);}}
export function flushBlobs(){blob.count=k;blob.instanceMatrix.needsUpdate=true;k=0;}
