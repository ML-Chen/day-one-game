import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm';
export async function build(ctx){const {THREE,scene,q}=ctx;
 const names=(q.m||'dshibu,femv,fumi,hairf,hairm,mascv,sampA,sampB,sampC,seed,shibu,shino,victoria,vita,vivi').split(',');
 scene.background=new THREE.Color(0x9fb0c0);scene.add(new THREE.HemisphereLight(0xffffff,0x888888,2));const s=new THREE.DirectionalLight(0xffffff,2);s.position.set(1,2,3);scene.add(s);
 const cols=q.cols?+q.cols:8;let i=0;
 for(const n of names){const l=new GLTFLoader();l.register(p=>new VRMLoaderPlugin(p));const g=await l.loadAsync('/models/vrm/'+n+'.vrm');const v=g.userData.vrm;VRMUtils.rotateVRM0(v);
  for(const [b,sg] of [['leftUpperArm',-1],['rightUpperArm',1]]){const o=v.humanoid.getNormalizedBoneNode(b);if(o)o.rotation.z=sg*(v.meta.metaVersion==='0'?1:-1)*-1.2*(1);}
  v.update(0);v.scene.position.set((i%cols-(cols-1)/2)*.95,-Math.floor(i/cols)*1.95,0);scene.add(v.scene);
  const head=v.humanoid.getNormalizedBoneNode('head').getWorldPosition(new THREE.Vector3());const hip=v.humanoid.getNormalizedBoneNode('hips').getWorldPosition(new THREE.Vector3());
  console.log(n,'headY',(head.y-v.scene.position.y).toFixed(3),'hipY',(hip.y-v.scene.position.y).toFixed(3));
  if(q.v)v.scene.traverse(o=>{if(o.isMesh)console.log('  ',o.name,o.isSkinnedMesh?'skin':'',o.geometry.index?.count/3,[].concat(o.material).map(m=>m.name+':'+(m.map?.image?.width||0)+(m.isOutline?'O':'')).join(' '),Object.keys(o.morphTargetDictionary||{}).length)});
  i++;}
 const rows=Math.ceil(names.length/cols);const camera=new THREE.PerspectiveCamera(20,1,.1,100);const cy=.85-(rows-1)*1.95/2;const y=q.y?+q.y:cy;camera.position.set(0,y,q.d?+q.d:rows*6.2);camera.lookAt(0,y,0);ctx.look.ao=0;ctx.look.fog.density=0;ctx.look.exposure=.8;return {camera};}
