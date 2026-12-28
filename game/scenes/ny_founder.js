// The first customer: a folding table on Fulton Street at sunset, One World Trade Center at the end of the street.
import {loadCity} from '/lib/city.js';import * as C from '/lib/people.js';import * as N from '/lib/nyset.js';import * as G from '/lib/green.js';import * as P from '/lib/props.js';import {romance,birds,petals,motes} from '/lib/romance.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await C.ready(ctx);const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const cam=(q.p||'462,1.75,413').split(',').map(Number),l=(q.l||'318,24,250').split(',').map(Number);
 await romance(ctx,q.rom||'gold',{env:+(q.env||1.5),sunAz:+(q.az||296),win:q.win==='0'?null:'founder',size:42,res:4096,target:[cam[0]-5,0,cam[2]-6],el:+(q.el||24)});
 await loadCity(ctx,{night:.3,lit:.4});const st=N.stage(scene,cam,l),{at,put,d,s}=st,y0=+(q.y||.17);
 // the table
 const T=new THREE.Group(),wd=N.M(0xc98f55,.6),lg=N.M(0x3a4046,.4,{metalness:.6});N.add(T,N.rb(1.7,.045,.72,.015),wd,0,.76,0);for(const x of[-.72,.72])for(const z of[-.26,.26]){const g=new THREE.CylinderGeometry(.018,.018,.78,10);g.rotateX(z>0?-.18:.18);N.add(T,g,lg,x,.38,z*.7);}
 {const cl=N.sign(1.5,.52,(x,w,h)=>{x.fillStyle='#2b6f8f';x.fillRect(0,0,w,h);x.fillStyle='#fff7e2';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${h*.36}px Arial,sans-serif`;x.fillText('IS THERE A',w/2,h*.29);x.fillStyle='#ffd35c';x.fillText('BAGEL LEFT?',w/2,h*.70);},{px:1024});cl.position.set(0,.47,.37);T.add(cl);}
 const lap=P.laptop();lap.position.set(-.42,.785,-.05);lap.rotation.y=Math.PI;T.add(lap);{const g=N.bagelHeap(26,{R:.24,H:.2,seed:4,scale:1,sp:1});g.position.set(.44,.79,.02);T.add(g);}for(const[x,z]of[[-.02,.12],[.05,-.12]]){const c=P.coffeeCup({type:'paper'});c.position.set(x,.785,z);T.add(c);}
 put(T,+(q.ta||4.9),+(q.tb||-.35),y0,Math.PI-.12);
 // founder, partner at the laptop, first customer
 const me=C.CAST.playerAdult();C.pose(me,'armsWide',.75);put(me,5.85,-.2,y0,Math.PI+.55);
 const pa=C.CAST.partner();C.pose(pa,'lean',.7);put(pa,5.95,-1.15,y0,Math.PI-.1);
 const mom=C.CAST.mom({age:.5});C.pose(mom,'phone');put(mom,5.75,1.25,y0,1.95);
 const dad=C.CAST.dad({age:.55});C.pose(dad,'cheer',.8);put(dad,6.5,1.75,y0,2.2);
 const sib=C.CAST.kidSibling({height:1.48});C.pose(sib,'hipHands');put(sib,5.1,2.0,y0,1.75);
 const eye=o=>o.position.clone().add(V(0,(o.userData.height||1.65)*.92,0));C.lookAtPoint(me,eye(mom));C.lookAtPoint(pa,eye(mom));C.lookAtPoint(sib,at(4.8,.2,.9));
 // strangers who walk past, one who stops
 const r=N.rng(+(q.seed||3));for(let i=0;i<16;i++){const a=10+r()*34,b=(r()-.5)*9,m=C.randomPerson(840+i*17);C.pose(m,i%5===0?'phone':'walk',.9,r());put(m,a,b,y0,(r()<.5?0:Math.PI)+(r()-.5)*.4);}
 {const m=C.randomPerson(412);C.pose(m,'think');put(m,7.4,3.1,y0,2.1);}
 {const b=P.deliveryBot({seed:3});put(b,9.4,-2.6,y0,Math.PI-.3);}
 for(const[a,b,k]of[[8.6,-3.6,1],[11.8,-3.9,2],[9.8,4.0,3],[13.5,4.2,4]]){const p=P.planter({seed:k,flowers:[0xe2604f,0xf3b93c,0xd86fb0,0xffffff][k-1]});put(p,a,b,y0,Math.PI/2);}
 {const bd=N.aBoard((x,w,h)=>{x.fillStyle='#22302e';x.fillRect(0,0,w,h);x.fillStyle='#fff7e2';x.textAlign='center';x.font=`700 ${w*.17}px Arial`;x.fillText('FREE',w/2,h*.24);x.fillText('TO TRY',w/2,h*.40);x.fillStyle='#ffd35c';x.font=`700 ${w*.12}px Arial`;x.fillText('Customers',w/2,h*.64);x.fillText('so far: 0',w/2,h*.77);x.strokeStyle='#ff8a6a';x.lineWidth=w*.02;});put(bd,5.0,-2.35,y0,Math.PI+.3);}
 for(const[a,h]of[[9,5.6],[14,6.0],[20,6.4],[27,6.8]])N.bulbs(scene,at(a,-7.5,h),at(a+1.5,7.5,h),{n:18,sag:.7});
 for(const[a,b,I]of[[2.6,-1.2,17],[3.2,2.4,14],[7.6,-2.2,9],[8.2,2.6,9]]){const L=new THREE.PointLight(0xffd2a0,I,14,1.7);L.position.copy(at(a,b,3.0));scene.add(L);}
 birds(scene,at(120,-6,60),{n:18});petals(scene,cam,l,{n:60});motes(scene,cam,l,{n:60});
 const camera=new THREE.PerspectiveCamera(+(q.f||46),1,.1,9000);camera.position.set(...cam);camera.lookAt(l[0],+(q.ly||l[1]),l[2]);return {camera};}
