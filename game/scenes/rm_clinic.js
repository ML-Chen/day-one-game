// Hospital room, about 2042. The player is a nurse now. Bed head and window on the back wall z=-2.6, door at the right.
import * as K from '/lib/rooms.js';import {pigeon} from '/lib/pigeon.js';
// Slim linen robot: a waist-high cart with a calm face. Faces +z.
function linenBot(mats){const g=K.grp(),w=K.mat(0xf5f1e6,.38),t=K.mat(0x7fb3a6,.45),d=K.mat(0x23272b,.25),rub=K.mat(0x2b2c2f,.85);
  g.add(K.rbox(.44,.16,.50,.07,w,0,.15,0,0,6),K.rbox(.445,.03,.505,.014,t,0,.12,0,0,4));for(const x of[-1,1])for(const z of[-1,1])g.add(K.sph(.038,rub,x*.16,.038,z*.18));
  for(const x of[-1,1])g.add(K.rbox(.035,.74,.05,.016,w,x*.19,.58,-.19,0,4));
  g.add(K.rbox(.42,.022,.44,.01,w,0,.44,0,0,3),K.rbox(.42,.022,.44,.01,w,0,.76,0,0,3));for(const y of[.47,.79])g.add(K.tube([[-.195,y,-.18],[-.195,y,.19],[-.17,y,.205],[.17,y,.205],[.195,y,.19],[.195,y,-.18]],.005,K.mat(0xc7ccce,.3,{metalness:.8}),40,8));
  const a=K.folded(.34,.13,.33,mats.white,4);a.position.y=.775;const b=K.folded(.33,.09,.32,mats.blue,3);b.position.y=.905;const c=K.folded(.35,.17,.34,mats.white,4);c.position.y=.455;const e=K.folded(.32,.07,.32,mats.yellow,2);e.position.y=.625;g.add(a,b,c,e);
  const neck=K.rbox(.06,.40,.05,.02,t,0,1.10,-.19,0,4);g.add(neck);const h=K.grp();h.position.set(0,1.33,-.15);h.add(K.rbox(.27,.19,.10,.05,w,0,0,0,0,6),K.rbox(.225,.145,.02,.03,d,0,0,.044,0,5));const eye=K.glow(0xbff3e6,1.7);
  for(const s of[-1,1]){const q=K.sph(.017,eye,s*.052,.012,.054,[1,1.15,.25]);q.castShadow=false;h.add(q);}const sm=K.tube([[-.026,-.030,.0555],[0,-.040,.056],[.026,-.030,.0555]],.0042,eye,16,8);sm.castShadow=false;h.add(sm);
  // a knitted headband somebody made for it, with a flower
  h.add(K.rbox(.282,.032,.112,.015,K.mat(0xe58f7a,.95),0,.072,0,0,4));for(let i=0;i<6;i++){const a=i/6*6.283;h.add(K.sph(.013,K.mat(0xfff3da,.9),-.09+Math.cos(a)*.017,.08+Math.sin(a)*.017,.062,[1,1,.5],12));}h.add(K.sph(.010,K.mat(0xf2c14a,.9),-.09,.08,.068,[1,1,.6],12));
  g.add(h);g.userData.head=h;return K.shOnly(g);}
export async function build(ctx){const {THREE,scene,q}=ctx,V=K.V;
  const H=2.72,X0=-3.1,X1=2.9,Z0=-2.6,Z1=3.6;
  K.patchShaders({min:[X0,0,Z0],max:[X1,H,Z1],probe:[-.2,1.45,.3],diff:+(q.diff||.55)});const C=await K.people(ctx),{reachW,rot}=C;
  const [stucco,ash,linen,terry,jersey]=await Promise.all([K.tex('white_stucco',.7,{gray:true,color:0xfbf4e6,nor:.25}),K.tex('oak_veneer_01',1.2,{color:0xf4e8d2,rough:.6}),K.tex('rough_linen',4,{gray:true,color:0xfbfaf4,nor:.7}),K.tex('terry_cloth',3,{gray:true,color:0xffffff,nor:1}),K.tex('cotton_jersey',5,{gray:true,color:0xcfe0e6,nor:.8})]);
  const tint=(m,c)=>{const k=m.clone();k.color.set(c);return k;};
  const white=K.mat(0xf3f0e8,.4),alu=K.mat(0xc9cdce,.32,{metalness:.8}),dk=K.mat(0x3a3f44,.6),sage=tint(stucco,0xb9cdbd);
  // ---- shell
  const WX=-1.45,WW=2.7,WH=1.55,WY=1.72,DX=1.72,DW=1.14,DH=2.12;
  scene.add(K.wall([X0,Z0],[X1,Z0],H,[0,-1],[{s:WX-X0,y:WY,w:WW,h:WH},{s:DX-X0,y:DH/2,w:DW,h:DH}],stucco,{t:.25}),K.wall([X0,Z0],[X0,Z1],H,[-1,0],[],stucco),K.wall([X1,Z0],[X1,Z1],H,[1,0],[],stucco),K.wall([X0,Z1],[X1,Z1],H,[0,1],[],stucco));
  const fl=K.canvas(1024,1024,(g,w,h)=>{const r=K.rng(2);g.fillStyle='#d9cfbd';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){g.fillStyle=['rgba(255,250,238,.5)','rgba(150,135,112,.28)','rgba(127,179,166,.35)'][i%3];g.fillRect(r()*w,r()*h,1+r()*4,1+r()*4);}});fl.wrapS=fl.wrapT=THREE.RepeatWrapping;fl.repeat.setScalar(.6);
  scene.add(K.slab(X0,X1,Z0,Z1,0,new THREE.MeshStandardMaterial({map:fl,roughness:.34}),{uv:1}),K.slab(.6,X1,Z0-2.4,Z0,0,new THREE.MeshStandardMaterial({map:fl,roughness:.34}),{uv:1}),K.slab(.6,X1,Z0-2.4,Z0,H,tint(stucco,0xfdfaf2),{up:false}),K.slab(X0,X1,Z0,Z1,H,tint(stucco,0xfdfaf2),{up:false}));
  // lower wall colour, rail, skirting
  const seg=[[X0,DX-DW/2-.07],[DX+DW/2+.07,X1]];for(const [a,b]of seg)scene.add(K.box(b-a,.86,.012,sage,(a+b)/2,.43,Z0+.006),K.rbox(b-a,.09,.03,.012,ash,(a+b)/2,.88,Z0+.03),K.box(b-a,.1,.02,dk,(a+b)/2,.05,Z0+.012));
  scene.add(K.box(.012,.86,Z1-Z0,sage,X0+.006,.43,.5),K.rbox(.03,.09,Z1-Z0,.012,ash,X0+.03,.88,.5));
  // corridor
  scene.add(K.wall([.55,Z0-2.3],[X1,Z0-2.3],H,[0,-1],[],tint(stucco,0xf6e2c4)),K.wall([X1,Z0-2.3],[X1,Z0],H,[1,0],[],stucco),K.wall([.55,Z0-2.3],[.55,Z0-.25],H,[-1,0],[],stucco,{t:.1}));
  for(const s of[-1,1])scene.add(K.box(.07,DH+.07,.31,ash,DX+s*(DW/2+.035),(DH+.07)/2,Z0-.11));scene.add(K.box(DW+.14,.07,.31,ash,DX,DH+.035,Z0-.11));scene.add(K.rbox(1.6,.09,.03,.012,ash,DX,.88,Z0-2.27));
  {const o=new THREE.Group();const f=[[0xe58a5b,0],[0x6d93b8,.44]];for(const [c,x]of f)o.add(K.box(.36,.46,.02,ash,x,0,0),K.mesh(new THREE.PlaneGeometry(.30,.40),new THREE.MeshStandardMaterial({roughness:.8,map:K.canvas(300,400,(g,w,h)=>{g.fillStyle='#fbf6e9';g.fillRect(0,0,w,h);g.fillStyle='#'+new THREE.Color(c).getHexString();g.beginPath();g.arc(w/2,h*.42,86,0,7);g.fill();g.fillStyle='#7fb3a6';g.fillRect(0,h*.70,w,h*.3);})}),x,0,.012));o.position.set(1.5,1.62,Z0-2.28);scene.add(o);}
  // ---- window
  {const w=K.alumWindow(WW,WH,white,{t:.25,split:.24});w.position.set(WX,WY,Z0);w.rotation.y=Math.PI;scene.add(w,K.rbox(WW+.1,.035,.30,.012,white,WX,WY-WH/2-.015,Z0+.05));}
  await K.backdrop(ctx,q.plate||'city_day',{dir:+(q.bd||-.22),R:60,arc:+(q.ba||1.25),y:+(q.by||6),gain:+(q.bg||1.75),sky:0xbcd4ea,tint:0xfff6ea});
  scene.add(K.box(X1-X0,.08,.5,K.mat(0xc9bda8,.9),WX,WY-WH/2-.07,Z0-.5));
  {const p=pigeon();p.position.set(+(q.px||-1.92),WY-WH/2-.03,Z0-.40);p.rotation.y=.95;p.scale.setScalar(1.2);K.sh(p);scene.add(p);}
  // sheer curtain gathered at the left, privacy curtain at the far left edge
  const drape=(x,y0,y1,z,w,folds,m,amp=.035)=>{const o=K.clothSheet(w,y1-y0,(u,v)=>[x+(u-.5)*w,lerpY(y0,y1,v),z+Math.sin(u*folds*6.283+Math.sin(v*3)*.35)*amp*(.55+.45*v)],m,{sx:folds*10,sz:12});function lerpY(a,b,t){return b+(a-b)*t;}scene.add(o);return o;};
  drape(-2.62,.95,2.58,Z0+.14,.52,7,new THREE.MeshStandardMaterial({color:0xfdf8ec,roughness:.95,transparent:true,opacity:.86}));drape(.02,.95,2.58,Z0+.14,.26,4,new THREE.MeshStandardMaterial({color:0xfdf8ec,roughness:.95,transparent:true,opacity:.86}));
  {const r=K.cyl(.012,.012,WW+.5,alu,WX+.1,2.59,Z0+.14);r.rotation.z=Math.PI/2;scene.add(r);}
  // ---- bed (long axis along z), player and patient at its right side
  const BX=-1.62,BW=.96,B0=-2.42,B1=-.36,BT=.55;const bed=new THREE.Group();scene.add(bed);const by=(B0+B1)/2,bl=B1-B0;
  bed.add(K.rbox(BW,.07,bl,.02,white,BX,.33,by),K.rbox(BW-.02,.17,bl-.06,.06,linen,BX,.46,by,0,5),K.rbox(.06,.18,1.2,.02,dk,BX,.18,by));for(const x of[-1,1])for(const z of[-1,1]){const w=K.cyl(.06,.06,.035,dk,BX+x*.36,.06,by+z*.82);w.rotation.z=Math.PI/2;bed.add(w,K.rbox(.05,.22,.05,.01,alu,BX+x*.36,.20,by+z*.82));}
  bed.add(K.rbox(BW+.04,.60,.05,.05,white,BX,.66,B0-.02,0,5),K.rbox(BW-.16,.28,.055,.03,K.mat(0x9cc4b8,.5),BX,.74,B0-.02,0,4),K.rbox(BW+.04,.46,.045,.05,white,BX,.50,B1+.03,0,5),K.rbox(BW-.2,.20,.05,.03,K.mat(0x9cc4b8,.5),BX,.55,B1+.03,0,4));
  {const pl=K.sph(.30,linen,BX-.02,BT+.15,B0+.27,[1.18,.34,.66]);pl.rotation.x=-.75;bed.add(pl);const p2=K.sph(.28,tint(linen,0xdfe9ee),BX+.02,BT+.06,B0+.42,[1.2,.30,.62]);p2.rotation.x=-.18;bed.add(p2);}
  {const m=tint(jersey,0x8fb9c4);const o=K.clothSheet(1.16,1.15,(u,v,x,z)=>{const n=Math.sin(u*9+v*5)*.012+Math.sin(u*4-v*11)*.014+Math.sin(v*17+u*3)*.006;const ed=Math.max(0,Math.abs(u-.5)-.40)/.10;const fold=v<.16?(.16-v)*.35:0;return [BX-.05+x*.92,BT+.022+n+.02+fold-ed*ed*.24,B1-.55+z*.80];},m,{sx:60,sz:50});bed.add(o);}
  // side rail, lowered, and a call button on a cord
  bed.add(K.tube([[BX-BW/2-.03,.40,-2.05],[BX-BW/2-.03,.82,-2.0],[BX-BW/2-.03,.82,-1.35],[BX-BW/2-.03,.40,-1.3]],.014,white,40,10));bed.add(K.tube([[BX+.12,BT+.05,B0+.55],[BX+.28,BT+.045,-1.65],[BX+.38,BT+.04,-1.5]],.004,dk,20,8),K.rbox(.03,.02,.08,.008,white,BX+.40,BT+.05,-1.45,.6),K.sph(.009,K.mat(0xe2574a,.4),BX+.40,BT+.061,-1.46));
  // ---- people
  const PP=V(-1.02,0,-.98),NP=V(-.33,0,-.66);
  const patient=C.CAST.neighbor({height:1.56,top:{type:'cardigan',color:0x9a77b8,color2:0xd9e9ee,tie:false},bottom:{type:'pants',color:0xd3e4ea},shoes:{type:'sneaker',color:0xf0bf45,sole:0xe2ab2e},face:{jaw:1.02,cheek:1.10,nose:1.08,mouth:q.pm||'frown',brow:'worried',raw:{BRW_Sorrow:1,MTH_Sorrow:.45,EYE_Sorrow:.35},eye:1.0,ear:1.12}});
  C.pose(patient,'sit');C.hips(patient,BT+.045);patient.position.copy(PP);patient.rotation.y=Math.PI/2-.52;scene.add(patient);rot(patient,'spine',.12);rot(patient,'chest',.10);
  const nurse=C.CAST.player({name:'playerNurse',height:1.68,build:.3,age:.22,top:{type:'scrubs',color:0x2b8c8f,color2:0xf6f1e6,long:true},bottom:{type:'pants',color:0x2b8c8f},shoes:{color:0xf3efe6,sole:0xf2c04a},accessories:['stethoscope','lanyard'],accent:0xf2c04a,face:{jaw:.98,chin:.98,eye:1.0,nose:.94,cheek:.98,mouth:'smile',brow:'worried',raw:{BRW_Sorrow:.25,BRW_Joy:.3,MTH_Fun:1,MTH_Joy:.2}}});
  C.pose(nurse,'sit');C.hips(nurse,.545);nurse.position.copy(NP);nurse.rotation.y=-Math.PI/2+.62;scene.add(nurse);rot(nurse,'spine',.14);rot(nurse,'chest',.10);
  scene.updateMatrixWorld(true);const M=V(-.665,.80,-.66);
  // one worried hand, held between two steady ones; the other hand stays on the knee
  reachW(patient,'R',M.clone().add(V(-.055,.012,0)),{pole:[-.35,-1,-.2],fingers:[.95,-.10,.25],palm:[0,-1,0],hand:'relaxed'});reachW(patient,'L',V(-.83,.675,-1.03),{pole:[.8,-1,-.3],fingers:[.75,-.35,.3],palm:[0,-1,0],hand:'relaxed'});
  reachW(nurse,'L',M.clone().add(V(.085,-.030,.045)),{pole:[.35,-1,-.2],fingers:[-.95,.05,-.30],palm:[0,1,0],hand:'flat'});reachW(nurse,'R',M.clone().add(V(.075,.050,-.035)),{pole:[-.35,-1,-.2],fingers:[-.95,-.12,.25],palm:[0,-1,0],hand:'relaxed'});
  C.lookAtPoint(patient,V(-.36,1.24,-.38),.95);C.lookAtPoint(nurse,V(-.98,1.17,-.30),.95);
  // rolling stool
  scene.add(K.cyl(.19,.18,.07,K.mat(0x3f6f78,.6),NP.x,.455,NP.z-.03,36),K.cyl(.022,.022,.32,alu,NP.x,.26,NP.z-.03));for(let i=0;i<5;i++){const a=i/5*6.283+.3;const e=[NP.x+Math.cos(a)*.24,.075,NP.z-.03+Math.sin(a)*.24];scene.add(K.between([NP.x,.10,NP.z-.03],e,.014,alu),K.sph(.03,dk,e[0],.03,e[2]));}
  // bunny slippers, parked neatly
  for(const s of[0,1]){const g=new THREE.Group(),p=K.mat(0xf0b7bd,.95),i=K.mat(0xfbe9e4,.95);g.add(K.sph(.05,p,0,.035,.02,[.9,.72,1.35]),K.sph(.038,i,0,.045,-.035,[.8,.5,.9]));for(const k of[-1,1]){const e=K.sph(.016,p,k*.018,.095,.035,[.8,2.4,.5]);e.rotation.z=-k*.25;e.rotation.x=-.35;g.add(e,K.sph(.0055,K.mat(0x1d1a18,.2),k*.016,.052,.083));}g.add(K.sph(.007,K.mat(0xd9705a,.5),0,.042,.09));g.position.set(-.86+s*.115,0,-.42+s*.012);g.rotation.y=.55;g.scale.setScalar(1.15);scene.add(K.sh(g));}
  // doctor and robot wait by the door
  const doc=C.CAST.doctor({face:{jaw:.94,nose:.98,mouth:'smile',brow:'soft',tilt:.5}});C.pose(doc,'tablet');doc.position.set(1.10,0,-2.02);doc.rotation.y=-.42;scene.add(doc);doc.updateMatrixWorld(true);C.lookAtPoint(doc,V(-.5,1.2,-.8),.8);
  {const t=K.rbox(.17,.012,.23,.006,K.mat(0x2b2d33,.3),0,0,0);const a=doc.userData.hold;if(a){t.position.set(.0,.035,.0);t.rotation.x=.75;a.add(t);}}
  const bot=linenBot({white:tint(terry,0xfaf7ee),blue:tint(terry,0x9cc3d4),yellow:tint(terry,0xf2d489)});bot.position.set(1.72,0,-1.86);bot.rotation.y=-.62;bot.scale.setScalar(1.02);bot.userData.head.rotation.set(-.10,.12,.12);scene.add(bot);
  // ---- wall screen: heartbeat, sleep bars, water drops, no words
  {const t=K.canvas(1280,800,(g,w,h)=>{g.fillStyle='#f4faf7';g.fillRect(0,0,w,h);const card=(x,y,W,Hh,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,W,Hh,34);g.fill();};card(40,40,1200,390,'#ffffff');card(40,470,580,290,'#fff4dc');card(660,470,580,290,'#e4f1f8');
    g.strokeStyle='#dfe9e6';g.lineWidth=3;for(let i=1;i<5;i++){g.beginPath();g.moveTo(80,40+i*78);g.lineTo(1200,40+i*78);g.stroke();}g.strokeStyle='#e0604f';g.lineWidth=11;g.lineJoin='round';g.beginPath();g.moveTo(220,250);for(let b=0;b<4;b++){const x=260+b*235;for(const [dx,dy]of[[0,0],[34,-22],[62,0],[84,18],[108,-140],[134,74],[156,0],[196,-34],[228,0]])g.lineTo(x+dx,250+dy);}g.stroke();g.fillStyle='#e0604f';g.save();g.translate(130,236);g.scale(1.35,1.35);g.beginPath();g.moveTo(0,32);g.bezierCurveTo(-52,-6,-26,-42,0,-16);g.bezierCurveTo(26,-42,52,-6,0,32);g.fill();g.restore();
    const B=[.42,.60,.52,.72,.66,.84,.9];B.forEach((v,i)=>{g.fillStyle=i===6?'#e9a13b':'#f3c878';g.beginPath();g.roundRect(190+i*56,735-v*225,36,v*225,14);g.fill();});g.fillStyle='#e9a13b';g.beginPath();g.arc(115,560,36,0,7);g.fill();g.fillStyle='#fff4dc';g.beginPath();g.arc(131,548,31,0,7);g.fill();
    for(let i=0;i<6;i++){g.fillStyle=i<4?'#4f9cc4':'#bcd9e8';g.save();g.translate(745+(i%6)*82,625);g.beginPath();g.moveTo(0,-56);g.bezierCurveTo(44,0,36,42,0,42);g.bezierCurveTo(-36,42,-44,0,0,-56);g.fill();g.restore();}});
   const x=.58,y=1.66;scene.add(K.rbox(.86,.55,.035,.018,white,x,y,Z0+.035,0,4));const s=K.mesh(new THREE.PlaneGeometry(.80,.50),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(.86,.86,.86)}),x,y,Z0+.055);s.castShadow=false;scene.add(s);}
  // headwall rail, IV pole, small monitor
  
  {const x=-2.42,z=-1.25;scene.add(K.cyl(.012,.012,1.95,alu,x,1.02,z),K.tube([[x-.11,1.93,z],[x-.10,1.97,z],[x,1.99,z],[x+.10,1.97,z],[x+.11,1.93,z]],.006,alu));for(let i=0;i<5;i++){const a=i/5*6.283;scene.add(K.between([x,.09,z],[x+Math.cos(a)*.25,.05,z+Math.sin(a)*.25],.012,alu));}const b=new THREE.MeshPhysicalMaterial({color:0xeaf6f8,roughness:.12,transparent:true,opacity:.55});const bag=K.sph(.09,b,x+.10,1.76,z,[.72,1.35,.3]);bag.castShadow=false;scene.add(bag,K.tube([[x+.10,1.64,z],[x+.10,1.45,z+.02],[x+.02,1.2,z+.06],[x+.18,.85,z+.05],[x+.45,.68,z+.02]],.003,K.mat(0xdff0f2,.2),40,6),K.rbox(.13,.18,.10,.02,white,x,1.28,z+.05),K.box(.09,.05,.004,K.glow(0x86d3b8,.8),x,1.31,z+.102));}
  // ---- overbed table, near left: tea, jelly, puzzle book, family photo, granddaughter's drawing
  {const g=new THREE.Group();g.position.set(-1.98,0,.22);g.rotation.y=.22;scene.add(g);const y=.80;g.add(K.rbox(.78,.028,.40,.012,ash,0,y,0),K.rbox(.05,.72,.07,.015,alu,-.34,.42,0),K.rbox(.60,.045,.05,.015,white,-.06,.07,.14),K.rbox(.60,.045,.05,.015,white,-.06,.07,-.14),K.rbox(.05,.045,.33,.015,white,-.34,.07,0));
    const cup=K.lathe([[0,0],[.034,0],[.042,.02],[.044,.085],[.040,.085],[.037,.02],[0,.015]],K.mat(0xe58a5b,.3));cup.position.set(.26,y+.014,.05);const tea=K.cyl(.040,.040,.003,K.mat(0x9a5a2a,.12),.26,y+.088,.05);g.add(cup,tea,K.tube([[.30,y+.085,.05],[.335,y+.075,.05],[.335,y+.04,.05],[.298,y+.032,.05]],.006,K.mat(0xe58a5b,.3),16,8));
    const jm=new THREE.MeshPhysicalMaterial({color:0x4fbf5a,roughness:.08,transparent:true,opacity:.82,clearcoat:1});const j=K.lathe([[0,.055],[.02,.054],[.036,.045],[.044,.02],[.048,.0],[0,0]],jm);j.position.set(.08,y+.022,.08);g.add(j,K.cyl(.075,.055,.008,white,.08,y+.018,.08,32),K.between([.14,y+.03,.06],[.20,y+.03,.14],.004,alu));
    const bk=K.rbox(.17,.012,.23,.004,K.mat(0xf2c14a,.7),-.14,y+.02,.03,.25);const sp=await K.model('round_spectacles',{x:-.13,y:y+.027,z:.06,ry:.5});g.add(bk,sp);
    const ph=K.grp(K.rbox(.15,.19,.012,.005,ash,0,.095,0));const t=K.canvas(260,340,(c,w,h)=>{c.fillStyle='#cfe3ea';c.fillRect(0,0,w,h);c.fillStyle='#9cc27a';c.fillRect(0,h*.68,w,h);for(const [x,y2,r,k,b]of[[.34,.40,38,'#e9c0a2','#9a77b8'],[.68,.52,28,'#dcaf8c','#f2c14a']]){c.fillStyle=b;c.beginPath();c.ellipse(w*x,h*y2+r*2.3,r*1.15,r*1.5,0,0,7);c.fill();c.fillStyle=k;c.beginPath();c.arc(w*x,h*y2,r,0,7);c.fill();c.fillStyle=x<.5?'#e6e3dc':'#5c3a22';c.beginPath();c.arc(w*x,h*y2-r*.35,r*1.02,3.14,6.28);c.fill();}});ph.add(K.mesh(new THREE.PlaneGeometry(.125,.165),new THREE.MeshStandardMaterial({map:t,roughness:.5}),0,.095,.0075));ph.position.set(-.27,y+.014,-.08);ph.rotation.set(-.16,.35,0,'YXZ');g.add(ph);}
  // flowers on the sill
  {const v=await K.model('ceramic_vase_01',{x:-.87,y:WY-WH/2+.004,z:Z0+.10,h:.17,tint:0xf6e3cf});scene.add(v);const r=K.rng(9),st=K.mat(0x5f8a4a,.7),cs=[0xf2c14a,0xe58a5b,0xf6efe0,0xe58f9a];for(let i=0;i<9;i++){const a=r()*6.283,d=.04+r()*.09,h=.30+r()*.12,p=[-.87+Math.cos(a)*d,WY-WH/2+h,Z0+.12+Math.abs(Math.sin(a))*d*.7];scene.add(K.tube([[-.87,WY-WH/2+.15,Z0+.10],[(-.87+p[0])/2,WY-WH/2+.24,(Z0+.10+p[2])/2],p],.0028,st,10,6));const pc=K.mat(cs[i%4],.8);for(let k=0;k<7;k++){const b=k/7*6.283;scene.add(K.sph(.0135,pc,p[0]+Math.cos(b)*.019,p[1]+Math.sin(b)*.019*.8,p[2]+.004,[1,1,.5],10));}scene.add(K.sph(.011,K.mat(0x8a5a30,.9),p[0],p[1],p[2]+.012,[1,1,.7],10));}
   for(let i=0;i<7;i++){const a=r()*6.283;const l=K.sph(.03,K.mat(0x6d9a55,.7),-.87+Math.cos(a)*.06,WY-WH/2+.20+r()*.06,Z0+.12+Math.sin(a)*.03,[.45,1.3,.2],10);l.rotation.z=(r()-.5)*2;scene.add(l);}}
  // granddaughter's drawing taped to the wall between window and door
  {const t=K.canvas(300,220,(g,w,h)=>{g.fillStyle='#fffaf0';g.fillRect(0,0,w,h);g.fillStyle='#f2c14a';g.beginPath();g.arc(250,44,24,0,7);g.fill();g.fillStyle='#e0604f';g.beginPath();g.moveTo(150,180);g.bezierCurveTo(50,110,95,40,150,86);g.bezierCurveTo(205,40,250,110,150,180);g.fill();g.fillStyle='#8d95a3';g.beginPath();g.ellipse(70,176,30,20,0,0,7);g.fill();g.beginPath();g.arc(98,152,13,0,7);g.fill();});scene.add(K.mesh(new THREE.PlaneGeometry(.27,.20),new THREE.MeshStandardMaterial({map:t,roughness:.9}),.58,1.22,Z0+.012));scene.children.at(-1).rotation.z=.04;}
  // ceiling light panels, off by day, and a curtain rail
  for(const x of[-1.6,.6]){const d=K.box(1.18,.012,.58,K.mat(0xfffaf0,.5,{emissive:0xfff3e0,emissiveIntensity:.25}),x,H-.008,.3);d.castShadow=false;scene.add(d);}
  // ---- camera and light
  const cam=new THREE.PerspectiveCamera(+(q.fov||31.5),1,.08,300);const cp=(q.cp||'-.22,1.34,2.35').split(',').map(Number),cl=(q.cl||'-.13,1.03,-.9').split(',').map(Number);cam.position.set(...cp);cam.lookAt(...cl);
  const rig=new K.Rig(ctx,{center:V(-.1,1.3,-.4),radius:5.4,vpl:2,vplGain:1.1,windows:[{c:[WX,WY,Z0-.3],n:[0,0,-1],w:WW-.1,h:WH-.1}],sun:{dir:[-.62,.62,-.70],e:+(q.sun||9),color:0xffe6c4,size:.02},sky:{color:0xe3eeff,low:0xf6ecdc,e:+(q.sky||2.6),k:2},amb:{up:0xfffaf2,side:0xf7efe2,down:0xd9cdb8,e:+(q.amb||.30),k:2},
    lamps:[{p:[1.0,2.3,3.2],dir:[-.30,-.32,-1],angle:1.0,i:+(q.fill||9),color:0xffeedd,box:[2.4,.8,.1],nobounce:true},{p:[1.7,H-.08,Z0-1.3],dir:[0,-1,.12],angle:1.3,i:+(q.hall||5),color:0xffe2b8,box:[1.2,.02,.6],nobounce:true}]});
  Object.assign(ctx.look,{exposure:+(q.ex||1.05),ao:0,bloom:.14,bloomThreshold:1.6,bloomRadius:.7});ctx.look.fog.density=0;Object.assign(ctx.look.grade,{sat:1.05,con:1.04,vig:.16,tint:[1.015,1,.985]});
  rig.prepare();rig.probe([-.2,1.45,.3],{n:+(q.pn||5),bounces:+(q.pb||2),res:128});rig.install(cam,+(q.n||12),{aperture:+(q.ap||0),focus:+(q.focus||3.2)});
  return {camera:cam};}
