// The Bund, blue hour, looking east to Lujiazui. x east, z south; origin 31.2395 N 121.4878 E
import * as S from '/lib/shanghai.js';
import * as C from '/lib/people.js';
let IK=()=>{};if(C.WHO==='cast')IK=(await import('/lib/cast.js')).reach;else{const m=await import(`/lib/${C.WHO}.js`);if(m.reach)IK=m.reach;}
const has=async f=>(await fetch(f)).ok;
export async function build(ctx){const {THREE,scene,q}=ctx;const V=(x,y,z)=>new THREE.Vector3(x,y,z),N=(k,d)=>+(q[k]??d);
  await C.ready(ctx);const rom=!q.sky&&await has('/hdr/rom_dusk.hdr'),sky=q.sky||(rom?'rom_dusk':'qwantani_dusk_2_puresky');
  const win=rom&&await has('/hdr/w_shbund.hdr')?'shbund':null;
  if(rom)await ctx.setSky(sky,{sunAz:N('saz',92),win,envIntensity:N('env',.75),bgIntensity:N('bg',.62),sunIntensity:N('sun',2.6),sunColor:0xff8f66,shadowSize:20,shadowRes:4096,target:[-130,7,60]});
  else{await ctx.setSky(sky,{rotate:+(q.rot||.12),envIntensity:+(q.env||.13),bgIntensity:+(q.bg||.15),sunIntensity:0,shadowSize:20,target:[-130,7,100]});ctx.sun.castShadow=false;S.blueSky(scene,{});scene.environmentRotation.y=+(q.er||2.7);}
  const mat=S.facadeMaterial({glow:+(q.glow||.95)});
  const {D}=await S.buildCity(ctx,mat);S.eastBank(scene,D);
  const g=new S.Geo2(),glow=[];S.shanghaiTower(g);S.swfc(g);S.jinMao(g,glow);scene.add(g.build(mat));S.orientalPearl(scene);S.conventionGlobes(scene);
  // curved public-art screen on the gold tower facing the river
  {const pts=[[691.4,309.6],[686,325.4],[685.5,333.7],[687,342.4],[692.4,353.6]];const cv=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],0,p[1])));const n=24,pg=new THREE.PlaneGeometry(1,1,n,1),a=pg.attributes.position;for(let i=0;i<a.count;i++){const c=cv.getPoint(pg.attributes.uv.getX(i));a.setXYZ(i,c.x-.4,4.5+(a.getY(i)>0?172:26),c.z);}pg.computeVertexNormals();const t=S.koiScreen(512,1600);const o=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({map:t,side:2,color:new THREE.Color(1.25,1.25,1.25)}));scene.add(o);}
  const riv=S.makeRiver(ctx,{res:2048,taps:+(q.taps||64),gain:N('gain',1.7),rough:N('rough',.62),stretch:N('str',.62),lodB:N('lod',.2),vib:N('vib',1.5),body:[.030,.012,.050]});
  {const a=N('maz',-7.5)*Math.PI/180,e=N('mel',21.5)*Math.PI/180;S.moon(scene,V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)),{px:ctx.H/720*(+(q.pr||1))*N('mpx',24),crescent:1,I:1.9});}
  // boats
  const b=S.paintedBoat({len:46});b.position.set(N('bx',-32),0,N('bz',54));b.rotation.y=N('br',.95);scene.add(b);
  const b2=S.cruiseBoat({len:44,accent:0xff9a4a});b2.position.set(205,0,-120);b2.rotation.y=-1.75;scene.add(b2);const b3=S.paintedBoat({len:40});b3.position.set(230,0,170);b3.rotation.y=-1.9;scene.add(b3);
  // promenade
  const Y=6.8,PX=-137,PZ=55;const P=await S.promenade(ctx,{from:-170,to:40});P.G.position.set(PX,Y,PZ);P.G.rotation.y=+(q.pr_||-.72);scene.add(P.G);P.G.updateMatrixWorld(true);
  for(let i=0;i<9;i++){const l=S.lampPost();l.position.set(-1.05,0,-3.6-i*11);P.G.add(l);if(i<3){const p=new THREE.PointLight(0xffb469,i?26:34,22,1.8);p.position.set(-1.05,4.7,-3.6-i*11);if(i<1){p.castShadow=true;p.shadow.mapSize.set(1024,1024);p.shadow.bias=-.002;p.shadow.radius=5;}P.G.add(p);}}
  const L2W=(x,y,z)=>P.G.localToWorld(V(x,y,z));
  // camera in promenade-local coordinates
  const cam=new THREE.PerspectiveCamera(+(q.fov||44),16/9,.1,14000);cam.position.copy(L2W(+(q.cx||-1.75),+(q.cy||1.62),+(q.cz||2.75)));const az=+(q.az||-12)*Math.PI/180;
  cam.lookAt(cam.position.x+Math.cos(az)*100,cam.position.y+(+(q.pit||4)),cam.position.z+Math.sin(az)*100);cam.setViewOffset(1,1,0,-(+(q.sh||.13)),1,1);
  // lantern strings between the lamps
  for(let i=0;i<4;i++){const g=S.lanternString(V(-1.05,4.0,-3.6-i*11),V(-1.05,4.0,-14.6-i*11),7,{sag:.75,r:.15,glow:5});P.G.add(g);}
  {const g=S.lanternString(V(-1.05,4.0,-3.6),V(-1.3,4.3,6),6,{sag:.6,r:.15,glow:5});P.G.add(g);}
  cam.aspect=ctx.W/ctx.H;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  const cp=(x,y,d)=>{const p=V(x,y,.5).unproject(cam).sub(cam.position).normalize();return p.multiplyScalar(d).add(cam.position);};const pxH=ctx.H*(+(q.pr||1)),RR=S.rng(77);
  // plum blossom branch framing the upper left, lit by the lamp
  {const a=cp(-1.12,.62,4.4),b=cp(-.52,.93,4.0);const br=S.branch(a,b.clone().sub(a),N('bl2',1.15),{r:.035,depth:3,seed:N('bs',4)});scene.add(br.G);const t=S.blossomCard();scene.add(S.cards(br.pts,t,{size:.17,seed:3,glow:.28}));const l=new THREE.PointLight(0xffc9a0,N('bl',3),6,1.6);l.position.copy(cp(-.75,.55,3.2));scene.add(l);}
  {const L=[];for(let i=0;i<N('pn',150);i++){const d=2.2+RR()*RR()*26;const sx=-1.05+2.1*RR(),sy=-.95+1.75*Math.pow(RR(),1.25);if((sx>-.32&&sx<.02&&sy<-.28)||(sx>-.75&&sx<-.6&&sy>-.7&&sy<-.1))continue;const p=cp(sx,sy,d);L.push([p.x,p.y,p.z,.034+.03*RR()]);}scene.add(S.petals(L,{px:pxH,colors:['#ffb3cc','#ffd9e6','#ff8fb4','#fff0f4'],I:.95}));}
  // lotus lights on the river, each with a soft glow and a broken streak on the water toward the viewer
  {const L=[],M=[],o=cam.position;for(let i=0;i<N('ln',95);i++){const y=-.26-.72*Math.pow(RR(),1.1),x=-.30+1.4*RR();const d=cp(x,y,1).sub(o).normalize();if(d.y>-.01)continue;const t=-o.y/d.y;const X=o.x+d.x*t,Z=o.z+d.z*t;if(X<PX+2.5||t>200)continue;const s=.42+.006*t;L.push([X,Z,s]);M.push([X,.3*s,Z,s*2.6,.28]);for(let k=1;k<6;k++){const f=1-k*.013*(1+t/60);M.push([o.x+(X-o.x)*f+(RR()-.5)*.35*s,.02,o.z+(Z-o.z)*f,s*(1.25-.13*k),.6-.10*k]);}}S.riverLotus(scene,L);scene.add(S.motes(M,{px:pxH,color:[2.4,.95,.30],near:.62}));}
  // dragon kite over the river, its string held on the promenade
  {const K=[[-.60,.10],[-.52,.27],[-.60,.40],[-.50,.52],[-.40,.40],[-.34,.50]].map((p,i)=>cp(p[0],p[1],72-i*3));scene.add(S.dragonKite(K,cam.position,{r:N('kr',1.05),head:N('kh',5),n:26}));const a=L2W(-.4,1.9,-24),b=K[0],m=a.clone().lerp(b,.5);m.y-=3;scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,m,b),40,.018,4),new THREE.MeshBasicMaterial({color:0xffd9a0})));}
  // evening birds
  {const L=[];for(let i=0;i<17;i++){const a=(-9.5+i*.42+RR()*.8)*Math.PI/180,e=(14.2+(i%2?1:-1)*i*.13+RR()*.5)*Math.PI/180,d=330+RR()*40;L.push([cam.position.x+Math.cos(a)*Math.cos(e)*d,cam.position.y+Math.sin(e)*d,cam.position.z+Math.sin(a)*Math.cos(e)*d,4.4,1.9+RR()*.3,RR()*6]);}scene.add(S.birds(L,{color:0x3a2a4a}));}
  if(C){const {CAST,pose,lookAtPoint,randomPerson,makePerson}=C,reach=IK;const at=(p,x,z,ry,y=0)=>{p.position.set(x,y,z);p.rotation.y=ry;P.G.add(p);p.updateMatrixWorld(true);return p;};const LEAN={rail:1.17};
    // hand targets given in world space, for people libraries without a rail pose
    const reachW=(p,side,w,o={})=>{p.updateMatrixWorld(true);const c=p.userData.joints.chest,v=c.worldToLocal(w.clone()),T=p.userData.T?.chest;if(T){v.y+=T[1]-1.12;v.z+=T[2]+.005;}const inv=c.matrixWorld.clone().invert().multiply(P.G.matrixWorld);const D=a=>V(...a).transformDirection(inv).toArray();reach(p,side,v.toArray(),{...o,pole:o.pole&&D(o.pole),fingers:o.fingers&&D(o.fingers),palm:o.palm&&D(o.palm)});};
    // both forearms folded on the rail; directions are in promenade space (rail runs along z at x=0)
    const railLean=(p,z,d=.40,yaw=1.5)=>{if(C.WHO==='cast'){pose(p,'lean',LEAN);p.position.x=-(p.userData.railZ??d);return;}pose(p,'stand');const J=p.userData.joints;J.spine.rotation.x=.16;J.chest.rotation.x=.12;J.neck.rotation.x=-.08;p.position.x=-d;p.rotation.y=yaw;for(const[a,k]of[['L',-1],['R',1]])reachW(p,a,L2W(.0,1.225+(k>0?.03:0),z+k*.03),{pole:[.1,.1,k],fingers:[.1,-.05,-k],palm:[0,-1,0],hand:'relaxed'});};
    const pl=CAST.player();at(pl,N('px',-.40),N('pz',.15),N('pry',1.57));if(C.WHO==='cast'||q.back)railLean(pl,.15);else{ // half turned to us, one arm on the rail, thumb in the backpack strap
      pl.position.x=N('px',-.36);pl.rotation.y=N('pry',.72);pose(pl,'stand');const J=pl.userData.joints;J.spine.rotation.z=-.07;J.chest.rotation.z=-.03;
      reachW(pl,'L',L2W(.02,1.225,N('hz',.32)),{pole:[.6,-.5,-.8],fingers:[.25,-.12,1],palm:[0,-1,0],hand:'relaxed'});reach(pl,'R',[-.085,.02,.155],{pole:[-1,-.7,-.2],fingers:[.5,.75,-.1],palm:[.1,-.1,-1],hand:'grip'});}
    lookAtPoint(pl,L2W(N('lx',2.2),N('ly',1.62),N('lz',C.WHO==='cast'?4.2:6.5)),N('ls',.85));
    {const k=new THREE.SpotLight(0xffc08a,N('key',C.WHO==='cast'?9:19),7,.5,.7,1.6);k.position.set(-1.2,2.7,2.6);k.target.position.set(-.35,1.25,.15);P.G.add(k,k.target);const r=new THREE.PointLight(0x8a7cff,N('rim',1.2),4,1.8);r.position.set(1.2,1.9,-.9);P.G.add(r);}
    // travellers and locals along the rail
    const el=randomPerson(41,{age:.9});at(el,-.45,-9.3,1.7);railLean(el,-9.3,.42,1.6);
    const c1=makePerson({lod:1,height:1.72,build:.4,skin:0xf0c6a0,seed:31,hair:{style:'short',color:0x17120f},top:{type:'sweater',color:0xe58f7a},bottom:{color:0x3d5470}}),c2=makePerson({lod:1,height:1.62,build:.25,fem:1,skin:0xf0c6a0,seed:32,hair:{style:'long',color:0x1d1614},top:{type:'dress',color:0xf2efe6},face:{mouth:'grin'}});at(c1,-1.42,-5.9,3.0);pose(c1,'phone');at(c2,-.98,-8.4,.05);pose(c2,'wave');
    const dad=makePerson({lod:1,height:1.76,build:.5,skin:0xe9b88e,seed:33,hair:{style:'short',color:0x17120f},top:{type:'jacket',color:0x2f6f8c},bottom:{color:0x4a4a50}});at(dad,-.55,-3.2,1.35);pose(dad,'stand');for(const k of[['L',1],['R',-1]])reach(dad,k[0],[k[1]*.12,.12,.16],{pole:[k[1],-1,0],hand:'grip'});
    const kid=makePerson({lod:1,height:1.02,build:.25,skin:0xf0c6a0,seed:34,headScale:1.12,hair:{style:'bob',color:0x17120f},top:{type:'hoodie',color:0xf0c35a},bottom:{color:0xc8553d},face:{mouth:'open',brow:'up',eye:1.15}});at(kid,-.66,-3.22,1.35,1.2);pose(kid,'sit',{seat:.5});{const J=kid.userData.joints;if(J?.hipL&&J.kneeL){for(const[a,k]of[['L',1],['R',-1]]){J['hip'+a].rotation.set(-1.25,k*.1,k*.42);J['knee'+a].rotation.x=1.35;}kid.position.y=1.47-J.hips.position.y*1.02/1.7;}}reach(kid,'R',[-.25,.5,.2],{hand:'point',fingers:[-.1,1,.6],palm:[0,0,1]});
    const ky=makePerson({lod:1,height:1.68,build:.55,skin:0xdca078,seed:35,age:.95,hair:{style:'short',color:0xd9d6cf},top:{type:'jacket',color:0x5e7f5a},bottom:{color:0x39465c}});at(ky,-2.1,-10.2,2.3);pose(ky,'lookUp');for(const k of[['L',1],['R',-1]])reach(ky,k[0],[k[1]*.10,.05,.3],{hand:'fist',fingers:[-k[1]*.3,.3,1],palm:[-k[1],0,0]});
    [[51,-2.6,-14,.2],[52,-1.9,-15,.3],[53,-3.0,-19,3.0],[55,-2.2,-24,.1],[56,-.6,-13,1.6],[57,-.55,-18,1.4],[58,-.6,-22.5,1.7],[59,-3.1,-28,3.1]].forEach(([sd,x,z,ry],i)=>{const p=randomPerson(sd,{lod:2});at(p,x,z,ry);if(i>3&&i<7)railLean(p,z,.42,ry);else pose(p,'walk',{phase:(i*.37)%1});});
  }
  Object.assign(ctx.look,{exposure:+(q.exp||1.0),ao:.8,aoRadius:.5,bloom:N('bloom',.42),bloomThreshold:1,bloomRadius:.65});
  Object.assign(ctx.look.fog,{density:N('fd',.00013),heightFall:.0026,color:0x7a55b4,sun:0xff8f7a,sky:.08,max:.8,sunPow:6});ctx.look.rays={amt:N('rays',.3),color:0xff8a70};
  ctx.look.grade={sat:N('sat',1.2),con:1.05,vig:.2,tint:[1.01,1,1.02],sh:[.95,.93,1.12],hi:[1.05,1,.96],grain:.006};
  return {camera:cam,update:t=>{const g=mat.userData.glow,g0=g.value,b0=scene.backgroundIntensity;g.value=g0*N('rg',2.5);scene.backgroundIntensity=b0*N('rb',.85);riv.render(cam,t+3,[P.G]);g.value=g0;scene.backgroundIntensity=b0;}};
}
