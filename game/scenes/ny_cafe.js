// First job: Sal's bagel café on Stone Street.
import {loadCity} from '/lib/city.js';import * as C from '/lib/people.js';import * as N from '/lib/nyset.js';import {pigeon} from '/lib/pigeon.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await C.ready(ctx);
 const cam=(q.p||'-59,1.62,646').split(',').map(Number),l=(q.l||'-92,2.5,674.5').split(',').map(Number);
 await ctx.setSky('kloofendal_48d_partly_cloudy_puresky',{sunAz:+(q.az||226),shadowSize:32,shadowRes:4096,target:[-68,0,653],sunIntensity:+(q.sun||5.4),sunColor:0xffd9a8,envIntensity:+(q.env||1.15),bgIntensity:1});
 await loadCity(ctx,{night:.12,lit:.5});const st=N.stage(scene,cam,l),{at,put}=st;
 // tables down the middle of the cobbles
 const T=(a,b,um,people=[])=>{const t=N.cafeTable();put(t,a,b);if(um)put(N.umbrella({a:um}),a+.62,b+.62);const R=.62;people.forEach(([ang,kind,seed,po])=>{const c=N.chair();const w=at(a,b).add(new THREE.Vector3(Math.sin(st.face+ang)*R,0,Math.cos(st.face+ang)*R));c.position.copy(w);c.rotation.y=st.face+ang+Math.PI;scene.add(c);if(kind){const p=C.randomPerson(seed);C.pose(p,po||'sit');p.position.copy(w);p.rotation.y=st.face+ang+Math.PI;scene.add(p);}const u=N.cup();u.position.copy(at(a,b,.755)).add(new THREE.Vector3(Math.sin(st.face+ang)*.17,0,Math.cos(st.face+ang)*.17));scene.add(u);});return t;};
 T(5.6,1.9,'#c8442f',[[1.7,1,41,'sit'],[-1.4,1,57,'sit']]);T(9.4,1.0,'#2f6d56',[[1.2,1,63,'sit'],[-1.9,1,22,'sit']]);T(13.5,1.8,'#c8442f',[[1.5,1,31,'sit'],[-1.6,1,77,'sit']]);T(17.5,.9,'#d99a2b',[[1.4,1,81],[-1.7,1,90]]);
 // Sal and the player with a tray of bagels
 const sal=C.CAST.sal();C.pose(sal,'hipHands');put(sal,6.0,-1.55,0,Math.PI*.86);const me=C.CAST.player({top:{type:'apron',color:0xe0a326,color2:0x2f6d56,sl:.3},accessories:['earbud']});C.pose(me,'hold');put(me,4.6,-.35,0,Math.PI*.93);
 const tray=new THREE.Group();N.add(tray,N.rb(.46,.025,.32,.01),N.M(0x9a6a3c,.55));const h=N.bagelHeap(26,{R:.15,H:.16,seed:4,scale:1.05});h.position.y=.012;tray.add(h);tray.position.copy(at(4.6-.40,-.31,1.04));tray.rotation.y=st.face;scene.add(tray);
 // a robot waiting its turn behind a person
 const p1=C.randomPerson(12);C.pose(p1,'phone');put(p1,8.3,-1.9,0,Math.PI*1.1);const rb=N.robot();put(rb,9.6,-1.75,0,Math.PI*1.05);const p2=C.randomPerson(33);C.pose(p2,'crossed');put(p2,10.8,-1.9,0,Math.PI*.95);
 for(const[a,b,s,po,r]of[[19,-1.6,14,'walk',Math.PI],[23,1.2,25,'walk',0],[27,-.8,36,'walk',Math.PI],[32,.9,47,'walk',.1]]){const p=C.randomPerson(s);C.pose(p,po,1,s*.13%1);put(p,a,b,0,r);}
 // chalkboard: the only words are prices next to pictures
 const bd=N.aBoard((x,w,h)=>{x.fillStyle='#23282a';x.fillRect(0,0,w,h);x.fillStyle='#f3efe2';x.textAlign='center';x.font=`700 ${w*.19}px "DejaVu Sans"`;x.fillText("SAL'S",w/2,h*.16);x.font=`700 ${w*.15}px "DejaVu Sans"`;const row=(y,t,f)=>{x.save();x.translate(w*.25,y);f();x.restore();x.textAlign='left';x.fillText(t,w*.48,y+w*.055);};const ring=(X,Y,r)=>{x.lineWidth=r*.75;x.strokeStyle='#d9a25a';x.beginPath();x.arc(X,Y,r,0,7);x.stroke();};const cupd=(robot)=>{x.fillStyle='#f3efe2';x.fillRect(-w*.09,-w*.07,w*.16,w*.15);x.lineWidth=w*.022;x.strokeStyle='#f3efe2';x.beginPath();x.arc(w*.09,0,w*.04,-1.4,1.4);x.stroke();};
   row(h*.32,'$3',()=>ring(0,0,w*.075));row(h*.53,'$5',()=>cupd());row(h*.74,'$9',()=>{cupd();x.fillStyle='#d9a25a';x.beginPath();x.arc(-w*.01,-w*.14,w*.045,0,7);x.fill();x.fillStyle='#5a3b28';x.fillRect(-w*.045,-w*.128,w*.07,w*.014);});x.textAlign='center';x.font=`600 ${w*.075}px "DejaVu Sans"`;x.fillStyle='#d9a25a';x.fillText('Coffee by Sal himself',w/2,h*.92);});put(bd,4.3,1.35,0,Math.PI*1.12);
 for(const[a,b,r]of[[3.6,.55,2.4],[3.9,.9,.4],[6.9,.35,4]])put(pigeon({res:80}),a,b,.01,r);
 for(let i=0;i<7;i++){const a=5+i*4.2;N.bulbs(scene,at(a,-4.4,4.6),at(a+1.8,4.6,4.7),{n:18,sag:.55});}
 const camera=new THREE.PerspectiveCamera(+(q.f||50),1,.1,6000);camera.position.set(...cam);camera.lookAt(...l);const L=ctx.look;L.aoRadius=.8;L.exposure=+(q.ex||1.05);L.bloom=.3;L.fog={density:.0011,heightFall:.01,color:0xc7cede,sun:0xffd7a4,sky:.05,max:.75,sunPow:5};L.grade={sat:1.12,con:1.05,vig:.22,tint:[1.02,1,.97],grain:.008};return {camera};}
