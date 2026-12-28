import {loadCity,brooklynBridge} from '/lib/city.js';import {pigeon} from '/lib/pigeon.js';import * as C from '/lib/people.js';import {romance,birds} from '/lib/romance.js';import * as G from '/lib/green.js';import {lawns} from '/lib/ground.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await C.ready(ctx);
 await romance(ctx,q.rom||'day',{sunAz:+(q.az||245),win:'pigeon',size:75,res:4096,target:[655,0,305],el:+(q.el||38)});
 const pp0=(q.pp||'661,0,313').split(',').map(Number);await loadCity(ctx,{night:0,noTrees:[[pp0[0],pp0[2],17],[(pp0[0]+692)/2,(pp0[2]+349)/2,16]]});
 const P=pigeon({buckle:+(q.b||.85),shock:1,res:190});P.scale.setScalar(+(q.s||58));const pp=(q.pp||'661,0,313').split(',').map(Number);P.position.set(pp[0],.05,pp[2]);P.rotation.y=+(q.pr||1.2);scene.add(P);
 const cam=(q.p||'692,1.7,349').split(',').map(Number),l=(q.l||'655,9.2,307').split(',').map(Number);
 // people: spread in the plaza in front of the camera, some run, some film, some cheer
 const dir=new THREE.Vector3(l[0]-cam[0],0,l[2]-cam[2]).normalize(),side=new THREE.Vector3(-dir.z,0,dir.x),at=(d,s)=>new THREE.Vector3(cam[0],0,cam[2]).addScaledVector(dir,d).addScaledVector(side,s);
 const put=(m,d,s,ry)=>{const p=at(d,s);m.position.set(p.x,.02,p.z);m.rotation.y=ry;scene.add(m);return m;};const face=Math.atan2(dir.x,dir.z);
 scene.add(G.meadow(ctx,{heightAt:()=>.17,inside:await lawns(664,322,46),center:[668,325],radius:46,density:1,flowers:2,height:.2,seed:3,wind:40}));
 let n=0;const mk=(d,s,po,ry,a=1)=>{const m=C.randomPerson(100+ ++n*7);C.pose(m,po,a);put(m,d,s,ry);return m;};
 mk(9.5,-3.2,'armsWide',face+2.5);mk(10.4,-4.5,'phone',face+.3);mk(11.5,4.6,'cheer',face+2.7);mk(15,-7.5,'phone',face+.2);mk(17,-5.9,'cheer',face+Math.PI*.85);mk(21,-9.5,'run',face+2.6,.7);mk(24,-3.8,'run',face+Math.PI+.3,.3);mk(26,5.5,'run',face+Math.PI-.4,.8);mk(19,8.2,'phone',face-.3);mk(22,9.6,'lookUp',face-.3);mk(29,-7,'armsWide',face+3);mk(33,8,'run',face+2.2,.5);mk(34,2.4,'lookUp',face);mk(38,-11,'lookUp',face);mk(40,12,'phone',face-.3);
 const me=C.CAST.player();C.pose(me,q.po||'shrug');put(me,+(q.md||5.2),+(q.ms||1.55),face+Math.PI*(+(q.mr||.82)));
 const camera=new THREE.PerspectiveCamera(+(q.f||52),1,.1,9000);camera.position.set(...cam);camera.lookAt(...l);const L=ctx.look;L.aoRadius=1.5;if(q.ex)L.exposure=+q.ex;return {camera};}
