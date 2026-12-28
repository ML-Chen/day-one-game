// The player told the robots "bagels for the office, 40". They heard 400, and the wrong door. Real consequence, real street.
import {loadCity} from '/lib/city.js';import * as C from '/lib/people.js';import * as N from '/lib/nyset.js';import * as P from '/lib/props.js';import {pigeon} from '/lib/pigeon.js';import {romance,birds,petals} from '/lib/romance.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await C.ready(ctx);
 const cam=(q.p||'538,1.45,359').split(',').map(Number),l=(q.l||'470,9.5,414').split(',').map(Number);
 await romance(ctx,q.rom||'dawn',{sunAz:+(q.az||62),win:q.win||'bagel',size:38,target:[525,0,370],el:+(q.el||27)});
 await loadCity(ctx,{night:.15,lit:.4});const st=N.stage(scene,cam,l),{at,put}=st;const G=.15;
 const pile=P.bagelPile(400,{seed:3,radius:1.35});pile.scale.set(1.75,2.5,1.75);put(pile,5.0,.1,0,.4);const top=(pile.userData.height||.8)*2.5;
 const king=pigeon({res:90});put(king,5.0,.1,top-.05,Math.PI*.8);
 const r=N.rng(4);for(let i=0;i<34;i++){const a=2.9+r()*5.5,b=-3+r()*5.4;const g=P.bagel(['plain','sesame','poppy','everything'][i%4]);g.scale.setScalar(1.6);put(g,a,b,.012,r()*6);}
 for(const[a,b,ry]of[[3.6,-1.5,2.4],[3.3,1.35,-2],[6.6,1.9,.5],[4.2,-2.1,3.4],[3.9,1.95,.6]]){const g=P.paperBag({text:"SAL'S",bagels:3});g.scale.setScalar(1.5);put(g,a,b,0,ry+Math.PI);}
 for(const[a,b,ry]of[[2.9,-.55,1],[3.0,.75,4],[4.6,-2.6,2],[7.4,-1.6,5],[3.1,2.0,3.3],[2.6,-1.7,1.1],[6.9,1.2,2.2]])put(pigeon({res:70}),a,b,.012,ry);
 // robots keep coming
 let i=0;for(const[a,b,ry]of[[7.9,1.0,Math.PI*.92],[9.9,.7,Math.PI*.95],[12.2,.5,Math.PI],[15,.4,Math.PI],[18.4,.4,Math.PI]]){const m=P.deliveryBot({color:[0xf2b632,0xe2574a,0x3f8f86][i++%3]});m.scale.setScalar(1.25);put(m,a,b,0,ry);const h=P.bagelPile(40,{seed:i+9,radius:.24});h.position.y=(m.userData.height||.62);m.add(h);}
 const den=C.CAST.dentist();C.pose(den,'armsWide');put(den,6.7,-1.35,0,Math.PI*.95);const me=C.CAST.player();C.pose(me,'shrug');put(me,4.7,2.0,0,Math.PI*.82);const fr=C.CAST.friend();C.pose(fr,'phone');put(fr,6.5,2.75,0,Math.PI*1.1);
 for(const[a,b,s,po,ry]of[[12.5,-3.2,51,'lookUp',Math.PI],[14,-.6,62,'phone',Math.PI*1.05],[17,1.8,23,'walk',Math.PI],[24,-1,84,'walk',0],[29,2,45,'walk',Math.PI]]){const p=C.randomPerson(s);C.pose(p,po,1,s*.13%1);put(p,a,b,0,ry);}
 // tooth sign: a picture, not a word
 {const g=new THREE.Group(),sh=new THREE.Shape();sh.moveTo(0,.42);sh.bezierCurveTo(.20,.62,.58,.52,.56,.12);sh.bezierCurveTo(.54,-.20,.40,-.30,.36,-.62);sh.bezierCurveTo(.33,-.86,.16,-.84,.13,-.55);sh.bezierCurveTo(.10,-.30,-.10,-.30,-.13,-.55);sh.bezierCurveTo(-.16,-.84,-.33,-.86,-.36,-.62);sh.bezierCurveTo(-.40,-.30,-.54,-.20,-.56,.12);sh.bezierCurveTo(-.58,.52,-.20,.62,0,.42);
  const t=N.add(g,new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:4}),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.18,clearcoat:.8,emissive:0xdff2ff,emissiveIntensity:.25}),0,3.25,0);for(const x of[-.2,.2])N.add(g,new THREE.SphereGeometry(.055,16,12),N.M(0x26323c,.3),x,3.32,.22);const m=N.add(g,new THREE.TorusGeometry(.14,.024,10,24,Math.PI),N.M(0x26323c,.3),0,3.16,.215,0,0,Math.PI);
  N.add(g,new THREE.CylinderGeometry(.045,.055,4.1,16),N.M(0x2a2d2f,.5,{metalness:.5}),.95,2.05,0);N.add(g,new THREE.CylinderGeometry(.03,.03,1.1,12),N.M(0x2a2d2f,.5,{metalness:.5}),.45,4.0,0,0,0,Math.PI/2);put(g,9.4,-2.5,0,Math.PI);}
 birds(scene,at(15,3,8),{n:18,span:.62,spread:[13,5,9],dir:st.face+1.1,color:0x9aa2b2});
 const camera=new THREE.PerspectiveCamera(+(q.f||56),1,.1,6000);camera.position.set(...cam);camera.lookAt(...l);ctx.look.aoRadius=.7;if(q.ex)ctx.look.exposure=+q.ex;return {camera};}
