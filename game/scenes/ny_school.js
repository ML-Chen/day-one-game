// First day at Hudson Science, an invented high school inspired by Stuyvesant: ten stories beside West Street, with a footbridge over the traffic.
import {loadCity} from '/lib/city.js';import * as C from '/lib/people.js';import * as N from '/lib/nyset.js';import * as G from '/lib/green.js';import {romance,birds,petals} from '/lib/romance.js';import * as P from '/lib/props.js';import {lawns} from '/lib/ground.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await C.ready(ctx);
 const cam=(q.p||'-326.5,1.95,-772').split(',').map(Number),l=(q.l||'-345.5,10.5,-808').split(',').map(Number);
 await romance(ctx,q.rom||'day',{sunAz:+(q.az||128),win:q.win==='0'?null:(q.win||'school'),size:60,res:6144,target:[-342,0,-797],el:+(q.el||33)});
 await loadCity(ctx,{night:0,noTrees:[[-332.5,-791,5],[-330,-802,7]]});const st=N.stage(scene,cam,l),{at,put,d,s,face}=st;
 if(q.plain!=='1'){
 // name over the door, on the street side of the building
 const F=new THREE.Group();F.position.set(+(q.fx||-352.7),0,+(q.fz||-795.5));F.rotation.y=1.385;scene.add(F);const W=+(q.sw||17);
 const sg=N.sign(W,1.7,(x,w,h)=>{x.fillStyle='#164a38';x.fillRect(0,0,w,h);x.fillStyle='#f3c553';x.font=`700 ${h*.60}px Georgia,serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('HUDSON SCIENCE',w/2,h*.54);x.strokeStyle='#f3c553';x.lineWidth=h*.03;x.strokeRect(h*.09,h*.09,w-h*.18,h-h*.18);},{px:2048});sg.position.set(0,+(q.sy||6.6),.2);F.add(sg);
 // tall banners
 ['#1d6b4f','#f3b93c','#1d6b4f','#e2674a','#1d6b4f'].forEach((c,i)=>{const b=N.sign(2.0,7.2,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);x.strokeStyle='rgba(255,255,255,.92)';x.fillStyle='rgba(255,255,255,.92)';x.lineWidth=w*.05;x.lineCap='round';x.translate(w/2,h*.42);
   if(i===0||i===4){for(const e of[0,1,2]){x.save();x.rotate(e*Math.PI/3);x.beginPath();x.ellipse(0,0,w*.38,w*.14,0,0,7);x.stroke();x.restore();}x.beginPath();x.arc(0,0,w*.06,0,7);x.fill();}
   else if(i===1){for(let k=-1;k<=1;k++){x.beginPath();for(let t=-w*.36;t<=w*.36;t+=4)x.lineTo(t,k*w*.22+Math.sin(t/w*14)*w*.06);x.stroke();}}
   else if(i===2){x.lineJoin='round';x.beginPath();x.moveTo(-w*.11,-w*.42);x.lineTo(w*.11,-w*.42);x.moveTo(-w*.07,-w*.42);x.lineTo(-w*.07,-w*.12);x.lineTo(-w*.32,w*.34);x.lineTo(w*.32,w*.34);x.lineTo(w*.07,-w*.12);x.lineTo(w*.07,-w*.42);x.stroke();x.beginPath();x.moveTo(-w*.20,w*.12);x.lineTo(w*.20,w*.12);x.lineTo(w*.30,w*.32);x.lineTo(-w*.30,w*.32);x.fill();}
   else{x.beginPath();x.moveTo(-w*.34,w*.3);x.lineTo(0,-w*.36);x.lineTo(w*.34,w*.3);x.closePath();x.stroke();x.beginPath();x.moveTo(-w*.17,0);x.lineTo(w*.17,0);x.stroke();}
  },{px:512});b.scale.setScalar(.95);b.position.set(-9.6+i*4.8,12.6,.22);F.add(b);});
 // entrance: warm glass doors under a canopy
 {const g=new THREE.Group(),fr=N.M(0x2b3338,.4,{metalness:.6}),gl=new THREE.MeshStandardMaterial({color:0x5b4a30,emissive:0xffb865,emissiveIntensity:1.05,roughness:.15});N.add(g,new THREE.BoxGeometry(.3,4.4,14),fr,-.05,2.2,0);for(let i=0;i<6;i++)N.add(g,new THREE.BoxGeometry(.1,3.9,2.05),gl,.14,2.05,-5.6+i*2.24);for(let i=0;i<6;i++){N.add(g,new THREE.BoxGeometry(.06,.9,.05),N.M(0xf3efe4,.3,{metalness:.8}),.24,1.25,-5.6+i*2.24+.85);N.add(g,new THREE.BoxGeometry(.12,.07,2.05),fr,.16,2.75,-5.6+i*2.24);}N.add(g,N.rb(4.4,.36,16,.08),N.M(0xf2eee4,.5),2.1,4.9,0);N.add(g,N.rb(4.45,.10,16.05,.03),N.M(0xf3b93c,.5),2.1,4.72,0);for(const z of[-7,7])N.add(g,new THREE.CylinderGeometry(.11,.11,4.8,16),fr,3.9,2.4,z);g.scale.setScalar(.92);g.rotation.y=-Math.PI/2;g.position.set(0,.15,.1);F.add(g);}
 // footbridge over West Street
 {const g=new THREE.Group(),w=N.M(0xe9e6dc,.45),gr=N.M(0x2f8f86,.4,{metalness:.35}),gl=new THREE.MeshPhysicalMaterial({color:0xbfe3ea,roughness:.08,transparent:true,opacity:.34,side:THREE.DoubleSide}),z0=+(q.bz||-838),x0=-346.5,x1=+(q.bx||-272),L=x1-x0,y=6.2;
  N.add(g,new THREE.BoxGeometry(L,.55,4.4),w,x0+L/2,y,z0);for(const z of[-2.1,2.1]){N.add(g,new THREE.BoxGeometry(L,.18,.16),gr,x0+L/2,y+1.35,z0+z);N.add(g,new THREE.BoxGeometry(L,1.0,.03),gl,x0+L/2,y+.8,z0+z);}
  const n=Math.round(L/3.2),R=2.15;for(let i=0;i<=n;i++){const a=new THREE.Mesh(new THREE.TorusGeometry(R,.075,10,28,Math.PI),gr);a.rotation.y=Math.PI/2;a.position.set(x0+i*L/n,y+1.4,z0);a.castShadow=true;g.add(a);}
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(R,R,L,40,1,true,0,Math.PI),gl);roof.rotation.z=Math.PI/2;roof.rotation.y=0;roof.position.set(x0+L/2,y+1.4,z0);g.add(roof);
  for(const x of[x0+14,x1-16])for(const z of[-1.4,1.4])N.add(g,new THREE.CylinderGeometry(.34,.42,y,20),w,x,y/2,z0+z);
  for(let i=0;i<9;i++){const m=C.randomPerson(300+i*11,{height:1.52+(i%4)*.07,age:0});C.pose(m,'walk',.8,i*.17);m.position.set(x0+6+i*L/9.6,y+.28,z0+(i%2?.8:-.8));m.rotation.y=i%4===3?Math.PI/2:-Math.PI/2;g.add(m);}scene.add(g);}
 // flowers in the long bed
 const c0=at(14,2);scene.add(G.meadow(ctx,{heightAt:()=>.17,inside:await lawns(c0.x,c0.z,48),center:[c0.x,c0.z],radius:48,density:1,flowers:2,height:.2,seed:6,wind:120}));
 // students heading for the doors
 const door=F.localToWorld(new THREE.Vector3(0,0,2)),go=(m,p)=>{m.position.copy(p);m.position.y=.15;m.rotation.y=Math.atan2(door.x-p.x,door.z-p.z);scene.add(m);return m;};const r=N.rng(+(q.seed||5));
 for(let i=0;i<(+(q.n||24));i++){const t=.12+.80*r(),k=(r()-.5),p=at(6+t*27,-3.4-t*8.4+k*(4.5+5*(1-t)));const m=C.randomPerson(500+i*13,{height:1.50+r()*.24,age:0,hat:null,accessories:r()<.75?['backpack']:[]});C.pose(m,r()<.14?'phone':r()<.1?'run':'walk',.9,r());go(m,p).rotation.y+=(r()-.5)*.5;if(i%6===2){C.pose(m,['wave','phone','cheer','hipHands'][i%4]);m.rotation.y=Math.atan2(cam[0]-p.x,cam[2]-p.z)+(r()-.5)*.6;}}
 {const a=C.randomPerson(911,{height:1.6,age:0,hat:null,top:{type:'hoodie',color:0x3f8f86,color2:0xffffff},bottom:{type:'jeans',color:0x3d5a86}}),b=C.randomPerson(77,{height:1.52,age:0,hat:null,top:{type:'sweater',color:0xe98aa0},bottom:{type:'skirt',color:0x3a4a70}});C.pose(a,'armsWide',.8);C.pose(b,'shrug');put(a,9.6,3.0,.15,-Math.PI/2-.3);put(b,9.9,4.1,.15,Math.PI/2+.3);}
 const fr=C.CAST.friend();C.pose(fr,'wave');put(fr,8.2,-1.7,.15,Math.PI-.15);
 const me=C.CAST.player();C.pose(me,q.po||'lookUp',.8);put(me,+(q.md||4.1),+(q.ms||.55),.15,+(q.mr||.25));
 birds(scene,at(60,6,34),{n:22});petals(scene,cam,l,{n:70,colors:[0xffffff,0xffe3a0,0xffc3cf]});
 }
 const camera=new THREE.PerspectiveCamera(+(q.f||58),1,.1,9000);camera.position.set(...cam);camera.lookAt(...l);if(q.ex)ctx.look.exposure=+q.ex;return {camera};}
