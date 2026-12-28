import * as K from '/lib/rooms.js';import {pigeon} from '/lib/pigeon.js';
export async function build(ctx){const {THREE,scene,q}=ctx,V=K.V;const C=await K.people(ctx);
 scene.background=new THREE.Color(.55,.62,.66);ctx.look.fog.density=0;ctx.look.ao=0;ctx.look.bloom=0;
 const mk=(o,k,x,ry)=>{const p=C.makePerson({hair:{style:'bald',color:0x3a2a20},top:{type:'tee',color:0x1f6b45,color2:0xf2c14a},bottom:{type:'shorts',color:0x173f2c},accessories:[],...o});C.pose(p,'stand');p.position.set(x,0,0);p.rotation.y=ry;scene.add(p);p.updateMatrixWorld(true);
  const J=p.userData.joints,ray=new THREE.Raycaster(),hs=[];p.traverse(m=>{if(m.isMesh)hs.push(m);});const inv=J.head.matrixWorld.clone().invert();const f=(a,d)=>{const o=V(...a).applyMatrix4(J.head.matrixWorld);ray.set(o,V(...d).transformDirection(J.head.matrixWorld));ray.far=2;const h=ray.intersectObjects(hs,false)[0];return h?h.point.clone().applyMatrix4(inv).toArray().map(v=>+v.toFixed(3)):null;};
  console.log('HS',p.userData.T?.HS,'crown',JSON.stringify([-.08,-.04,0,.04].map(z=>f([0,.6,z],[0,-1,0]))),'front',JSON.stringify([0,.03,.06,.09,.12,.15,.18,.21].map(y=>f([0,y,.6],[0,0,-1]))),'back',JSON.stringify([.06,.12,.18].map(y=>f([0,y,-.6],[0,0,1]))),'side',JSON.stringify([.06,.12,.18].map(y=>f([.6,y,-.01],[-1,0,0]))));
  K.swimKit(p,k);return p;};
 mk({height:1.62,build:.25,fem:.25,skin:0xe9b48c,seed:3,face:{mouth:'grin',brow:'up'}},{},-.32,.5);mk({height:1.62,build:.25,fem:.25,skin:0xe9b48c,seed:3,face:{mouth:'grin',brow:'up'}},{},.06,1.5);mk({height:1.72,build:.35,fem:.8,skin:0x7a4d33,seed:61,top:{type:'tee',color:0x6a3a78},face:{mouth:'open',brow:'up'}},{cap:0x7a3f8a,stripe:0xf4f0e6,lens:0xd98a3c,goggles:'on'},.45,-.4);
 const l=new THREE.DirectionalLight(0xfff0dc,2.4);l.position.set(1,2,2);scene.add(l,new THREE.HemisphereLight(0xdfeaff,0x9a8a70,1.6));
 const pg=pigeon({res:150});pg.position.set(.82,1.35,.1);pg.rotation.y=.4;scene.add(pg);pg.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(pg);console.log('PIGEON',JSON.stringify(b),Object.keys(pg.userData));
 const cam=new THREE.PerspectiveCamera(26,1,.05,50);cam.position.set(.1,1.6,2.3);cam.lookAt(.1,1.48,0);return {camera:cam};}
