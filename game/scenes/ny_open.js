// Opening: sunrise on the East River. Real skyline, real bridge position, player at the rail of the esplanade pier.
import {loadCity,brooklynBridge} from '/lib/city.js';import {Water} from 'three/addons/objects/Water.js';import * as C from '/lib/people.js';import * as N from '/lib/nyset.js';import {pigeon} from '/lib/pigeon.js';import {romance,birds,motes} from '/lib/romance.js';
export async function build(ctx){const {THREE,scene,q}=ctx;
 await romance(ctx,q.rom||'gold',{sunAz:+(q.az||324),win:q.win==='0'?null:(q.win||'open'),size:760,res:8192,target:[450,0,250],el:+(q.el||11)});const d=ctx.sunDir;
 await loadCity(ctx,{night:+(q.night||.42),lit:+(q.lit||.34)});scene.add(brooklynBridge());
 const Nm=await new THREE.TextureLoader().loadAsync('/tex/waternormals.jpg');Nm.wrapS=Nm.wrapT=THREE.RepeatWrapping;
 const w=new Water(new THREE.PlaneGeometry(14000,14000),{textureWidth:1600,textureHeight:1600,waterNormals:Nm,sunDirection:d.clone(),sunColor:0xffa860,waterColor:+(q.wc?'0x'+q.wc:0x1b3f6b),distortionScale:+(q.ds||5),fog:false});w.rotation.x=-Math.PI/2;w.position.y=-2.4;w.material.uniforms.size.value=+(q.ws||9);const mt=w.material.uniforms.mirrorSampler.value;mt.generateMipmaps=true;mt.minFilter=THREE.LinearMipmapLinearFilter;scene.add(w);
 const p=(q.p||'1110,6.2,760').split(',').map(Number),l=(q.l||'560,72,230').split(',').map(Number);
 const camera=new THREE.PerspectiveCamera(+(q.f||40),1,.1,14000);camera.position.set(...p);camera.lookAt(...l);
 if(q.deck!=='0'){await C.ready(ctx);const st=N.stage(scene,p,l),dy=p[1]-+(q.eye||1.5);const deck=new THREE.Group();
  const wd=await ctx.pbr('wood_floor_deck',1,{metalness:0,color:0xa9a59c});for(const t of[wd.map,wd.normalMap,wd.roughnessMap])t.repeat.set(5,2.4);wd.roughnessMap=wd.metalnessMap=null;wd.roughness=.82;N.add(deck,new THREE.BoxGeometry(26,.3,11),wd,0,-.15,3.0);
  const R=N.M(0xf4f1ea,.35,{metalness:.1}),B=N.M(0xb98246,.45);for(let x=-13;x<=13;x+=1.45){N.add(deck,new THREE.CylinderGeometry(.034,.038,1.02,16),R,x,.51,8.2);}for(const y of[.18,.36,.54,.72])N.add(deck,new THREE.CylinderGeometry(.013,.013,26,10),R,0,y,8.2,0,0,Math.PI/2);N.add(deck,N.rb(26,.055,.13,.025),B,0,1.05,8.2);N.add(deck,N.rb(26,.10,.08,.01),R,0,.05,8.2);
  st.put(deck,0,0,dy);
  const me=C.CAST.player();C.pose(me,q.po||'stand');st.put(me,+(q.md||6.2),+(q.ms||-1.35),dy,+(q.mr||0));C.lookAtPoint(me,new THREE.Vector3(450,60,200));
  for(const[a,b,r]of[[8.2,.25,2.2],[8.2,.62,-2.5],[8.2,2.7,1.2]]){const g=pigeon({res:70});st.put(g,a,b,dy+1.075,r);}}
 const L=ctx.look;L.aoRadius=4;if(q.ex)L.exposure=+q.ex;if(q.fd)L.fog.density=+q.fd;
 birds(scene,new THREE.Vector3(1010,30,640),{n:36,span:1.5,spread:[90,22,70],dir:2.3,color:0xf6e6dc});birds(scene,new THREE.Vector3(1088,8.6,741),{n:7,span:1.25,spread:[9,2.4,6],dir:2.0,seed:7});
 return {camera};}
