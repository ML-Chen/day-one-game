// Day One: start here. Every part of the game is its own file; a part that is missing or fails is skipped, and the game still starts.
import * as THREE from 'three';import {onProgress,lerp,clamp,ss} from './assets.js';import {U,mat,glowMat} from './shade.js';import * as nav from './nav.js';import {initInput,readInput,endFrame,I} from './input.js';import {P,cam,spawn,movePlayer,moveCamera,setZone} from './player.js';
import * as World from './world.js';import * as People from './people.js';import * as Marks from './marks.js';import {Governor,LEVELS,START,pixelRatio} from './quality.js';import {S,save} from './save.js';import * as UI from './ui.js';import * as Snd from './snd.js';import * as Shadow from './shadow.js';import * as Actors from './actors.js';import {watch,cameBack} from './rescue.js';import {guardBack} from './back.js';
const $=s=>document.querySelector(s),q=new URLSearchParams(location.search),off=(q.get('off')||'').split(',');
const G=window.__g={P,cam,I,S,U,THREE,World,nav,People,Marks,UI,Snd,mods:{},log:[],updates:[]};
const note=(n,e)=>{console.warn('skipped '+n+': '+(e?.stack||e));G.log.push('skipped '+n);};
// plug('name', './file.js', m => object with update / setQuality) — never stops the game
export async function plug(name,file,make){if(off.includes(name))return null;try{const m=await import(file).catch(async e=>{/* one more try with a new address, because some browsers remember a failed download */await new Promise(r=>setTimeout(r,1500));return import(file+'?again');}),o=await make(m);if(o){o._n=name;o._bad=0;G.mods[name]=o;try{o.setQuality?.(DETAIL);}catch(e){note(name+'.setQuality',e);}}return o;}catch(e){note(name,e);return null;}}
// Things to do: {x,z,r,icon,label,fn,when?,pri?}. The nearest one in reach becomes the big button.
const acts=G.acts=new Set();G.act=o=>{acts.add(o);o.remove=()=>acts.delete(o);return o;};
function pickAct(){if(P.lock||UI.ui.panelOpen||G.photo){UI.act(null);return;}let b=null,bd=1e9;for(const a of acts){if((a.place||'city')!==P.place)continue;const d=Math.hypot(a.x-P.x,a.z-P.z);if(d>a.r)continue;if(a.when&&!a.when())continue;const f=d<.4?1:((a.x-P.x)*Math.sin(P.ry)+(a.z-P.z)*Math.cos(P.ry))/d,s=d-(typeof a.pri==='function'?a.pri():a.pri||0)-f*.5;if(s<bd){bd=s;b=a;}}UI.act(b?{icon:typeof b.icon==='function'?b.icon():b.icon,label:typeof b.label==='function'?b.label():b.label,fn:b.fn}:null);}
// Ride on something: getSeat returns {x,y,z,ry} each frame. Any button or the stick gets off.
G.ride=f=>{if(f){G.seat=f;P.vy=0;P.air=false;Snd.sfx('pop');return;}if(!G.seat)return;G.seat=null;P.sit=null;if(P.place!=='city')return;const s=nav.safe(P.x,P.z,.6);if(s){P.x=s.x;P.z=s.z;}P.y=nav.groundY(P.x,P.z);};
// A short film shot: the camera glides from a to b while looking from la to lb, then the player has it back.
G.shot=(secs,a,b,la,lb)=>new Promise(r=>{if(G.cine)G.cine.r();G.cine={t:0,secs,a,b,la,lb:lb||la,lock:false,r};P.lock=true;});
const run=(o,f,...a)=>{if(!o||o._bad>4)return undefined;try{return o[f]?.(...a);}catch(e){o._bad++;note(o._n+'.'+f,e);}};
let DETAIL=4;const detailOf=l=>l<=0?0:l===1?1:l===2?2:l===3?3:l<10?4:5;
const glowM=off.includes('glow')?null:await import('./glow.js').catch(()=>null);
const renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:!glowM,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.info.autoReset=false;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.15,6000);Object.assign(G,{renderer,scene,camera});
const gov=G.gov=new Governor({level:q.has('level')?+q.get('level'):S.level??START,taste:S.taste,onChange:l=>{S.level=l;save();apply();}});
const rideL=new THREE.Vector3();let glow=null,baseFov=62;function size(){const L=LEVELS[gov.level],r=Math.min(pixelRatio(L,innerWidth,innerHeight),devicePixelRatio||1);renderer.setPixelRatio(r);renderer.setSize(innerWidth,innerHeight,false);try{glow?.setSize?.(innerWidth,innerHeight,r);}catch(e){note('glow.setSize',e);}camera.aspect=innerWidth/Math.max(1,innerHeight);baseFov=camera.aspect<1?76:62;camera.fov=baseFov;camera.updateProjectionMatrix();}
function apply(){const L=LEVELS[gov.level],d=detailOf(gov.level);size();if(!World.setQuality)Shadow.setShadowSize(L.sh,L.shEvery);if(d!==DETAIL||!apply.done){DETAIL=d;apply.done=true;for(const o of[...Object.values(G.mods),{_n:'world',setQuality:World.setQuality},{_n:'glow',setQuality:glow&&(x=>glow.setQuality?.(x))}])if(o.setQuality)run(o,'setQuality',d);if(!World.setQuality){U.uRefl.value=L.refl;U.uRoom.value=L.room;}}}
G.apply=apply;addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));
UI.ui.onTaste=t=>{gov.taste=t;gov.good=0;gov.limit=0;gov.wait.fill(4000);gov.hold(800);};
document.addEventListener('visibilitychange',()=>gov.hold(2500));
onProgress(p=>{const b=$('#bar i');if(b)b.style.width=Math.max(3,p*100)+'%';});
// ---- the player's own model
let me=null;async function dress(){const m=await People.fromLook(S.look);if(me)me.root.removeFromParent();me=G.me=m;(G.room||scene).add(m.root);if(S.outfit&&Object.values(S.outfit).some(Boolean)){try{(await import('./wear.js')).dress(m,S.outfit);}catch(e){note('clothes',e);}}}
G.dress=dress;
async function boot(){await World.loadWorld(scene,renderer);await nav.loadNav(World.meta);UI.initUI();initInput($('#c'),{stick:$('#stick')});Shadow.initBlobs(scene);Marks.initMarks(scene);Actors.actor.scene=scene;
  if(q.has('hat'))S.look.hat=People.HATS.indexOf(q.get('hat'));await dress();
  if(glowM){try{glow=await(glowM.createGlow?glowM.createGlow({renderer,scene,camera,U,World}):glowM);G.glow=glow;}catch(e){note('glow',e);glow=null;}}
  const start=S.pos&&!q.has('x')?S.pos:[+(q.get('x')??-71.1),+(q.get('z')??660.4)];spawn(start[0],start[1],+(q.get('ry')??-.78),+(q.get('yaw')??2.36));cam.pitch=.17;let hour=+(q.get('h')??S.hour);if(!Number.isFinite(hour))hour=14.2;World.setTime(hour,true);G.setHour=h=>{hour=h;World.setTime(h,true);};
  const ctx={G,scene,camera,cam,THREE,nav,mat,glowMat,P,S,U,World,People,Marks,UI,Snd,I,Actors,plug};G.ctx=ctx;
  // cars
  const traffic=G.traffic=await plug('traffic','./traffic.js',async m=>{let snd=null;const S0=()=>{const a=Snd.audio();if(!snd&&a?.ctx)snd=m.carSounds(a.ctx,a.fx||a.ctx.destination);return snd;};let v=0;return m.createTraffic({scene,P,cam,nav,mat,glowMat,count:14,people:()=>G.mods.life?.people||[],on:(n,d)=>{const s=S.mute?null:S0();if(n==='honk')s?.honk(.14*Math.max(.12,1-Math.hypot(d.x-P.x,d.z-P.z)/40),d.kind);if(n==='nearmiss')s?.freeze();if(n==='rewind')s?.rewind(d.seconds);if(n==='ready')Snd.say('g_rewind'+(v++%3+1));}});});Marks.setGridTraffic(traffic);
  apply();$('#load').classList.add('out');setTimeout(()=>$('#load')?.remove(),600);
  // start screen: the live street behind the lobby, until a child picks how to play
  const wantStart=q.has('start')||!q.has('manual');G.intro=wantStart;$('#hud').hidden=wantStart;G.started=quick=>{if(!G.intro)return;G.intro=false;$('#hud').hidden=false;I.enabled=!UI.ui.panelOpen;save();if(!quick)run(G.mods.opening,'start');};
  const introCam=(c,t)=>{const k=.5-.5*Math.cos(t*.05),a=[-74.6,663.2],b=[-77.4,667.3];c.position.set(lerp(a[0],b[0],k),lerp(1.75,2.3,k),lerp(a[1],b[1],k));c.lookAt(lerp(-93,-95,k),1.75,lerp(683,686,k));c.updateMatrixWorld();};
  let last=performance.now(),T=0,stepT=0,hT=0,posT=0;const people=()=>G.mods.life?.people||[];
  const frame=dt=>{if(G.paused){G.mods.friends&&run(G.mods.friends,'update',dt);return;}T+=dt;G.T=T;U.uTime.value=T;readInput(dt);if(G.bot)G.bot(I,dt);if(G.seat){const s=(()=>{try{return G.seat();}catch{return null;}})();if(!s||!s.hold&&(I.mx||I.my||I.jump||I.act)){I.jump=I.act=false;G.ride(null);}else{P.sit=s;}}const back=run(traffic,'update',dt);if(traffic&&World.setCars)World.setCars(traffic.cars,P.x,P.z);if(P.sit&&P.sit.x!==undefined&&G.seat){P.x=P.sit.x;P.y=P.sit.y;P.z=P.sit.z;P.ry=P.sit.ry;P.sp=P.sit.sp||0;P.anim=P.sit.anim||'sit';cam.yaw-=I.lx;}else if(!back)movePlayer(dt,P.place==='city'?people().filter(w=>Math.abs(w.x-P.x)<2&&Math.abs(w.z-P.z)<2).map(w=>({x:w.x,z:w.z,r:.24})).concat(G.solid||[]):null);
    if(I.act&&UI.ui.actCb&&!UI.ui.panelOpen){const f=UI.ui.actCb;try{f();}catch(e){note('action',e);}}
    // slow day: golden hour lasts longest
    if(!G.freezeTime){hour=(hour+dt*(G.timeRate||1)/(hour>17.5&&hour<20.6?200:hour>21.5||hour<5.5?45:80))%24;if((hT-=dt)<0){hT=.25;S.hour=hour;World.setTime(hour);}}
    me.root.position.set(P.x,P.y-(P.sit?0:0),P.z);me.root.rotation.order='YXZ';me.root.rotation.set(P.sit?.rx||0,P.ry,0);me.update(P.back?-dt:dt,{anim:P.anim,speed:P.back?5:P.sp,vy:P.vy,carry:P.carry!=='none'});Shadow.blobAt(P.x,P.place==='city'?nav.groundY(P.x,P.z):P.floorY??P.y,P.z,.8);
    if(P.sp>.6&&!P.air&&!back){if(me.steps!==stepT){stepT=me.steps;Snd.sfx('step',Math.min(1,.5+P.sp*.06));}}if(I.jump&&!P.air&&!P.lock&&!P.swim)Snd.sfx('jump');if(P.land>.17)Snd.sfx('land');
    for(const k in G.mods){const o=G.mods[k];if(o!==traffic)run(o,'update',dt,camera,ctx);}for(const f of G.updates)try{f(dt);}catch(e){if((f.bad=(f.bad||0)+1)<4)note('update',e);}Actors.tickActors(dt,camera);pickAct();
    const run1=clamp((P.sp-4.6)/5);camera.fov=lerp(camera.fov,G.fov||baseFov+run1*9,1-Math.exp(-dt*4));camera.updateProjectionMatrix();moveCamera(camera,dt);me.root.visible=!G.photo&&(G.cine||G.intro||Math.hypot(camera.position.x-P.x,camera.position.y-P.y-1.3,camera.position.z-P.z)>.85);if(G.seat&&P.sit?.cam&&!G.photo){const[a,b,c]=P.sit.cam,k=G.rideK=Math.min(1,(G.rideK||0)+dt*1.1),e=ss(0,1,k),o=(G.rideO=clamp((G.rideO||0)*Math.exp(-dt*.5)-I.lx,-1.2,1.2)),dx=a-P.x,dz=c-P.z,cs=Math.cos(o),sn=Math.sin(o),q=camera.position;camera.position.set(lerp(q.x,P.x+dx*cs+dz*sn,e),lerp(q.y,b,e),lerp(q.z,P.z+dz*cs-dx*sn,e));rideL.set(P.x,P.y+(P.sit.look??.75),P.z);const f=camera.quaternion.clone();camera.lookAt(rideL);camera.quaternion.slerpQuaternions(f,camera.quaternion.clone(),e);camera.updateMatrixWorld();}else G.rideK=G.rideO=0;if(G.view)G.view(camera,dt);if(G.shake)camera.position.y+=(Math.random()-.5)*G.shake;if(G.cine){const q=G.cine;q.t+=dt;const k=ss(0,1,q.t/q.secs);camera.position.set(lerp(q.a[0],q.b[0],k),lerp(q.a[1],q.b[1],k),lerp(q.a[2],q.b[2],k));if(G.shake)camera.position.y+=(Math.random()-.5)*G.shake;camera.lookAt(lerp(q.la[0],q.lb[0],k),lerp(q.la[1],q.lb[1],k),lerp(q.la[2],q.lb[2],k));if(q.t>=q.secs){G.cine=null;P.lock=q.lock;q.r();}}
    if(G.intro){introCam(camera,T);}if(G.camera2)G.camera2(camera,dt);Marks.tickMarks(dt,camera,T);(Snd.mod()?.update?soundTick:oldTick)(dt);endFrame();
    if((posT-=dt)<0){posT=3;if(P.place==='city'&&!P.air&&nav.walkDist(P.x,P.z)>.5){S.pos=[+P.x.toFixed(1),+P.z.toFixed(1)];save();}}
    Shadow.flushBlobs();if(G.norender)return;renderer.info.reset();try{Shadow.renderShadow(renderer,G.room||scene);}catch(e){if(!G.shBad){G.shBad=1;note('shadow',e);}Shadow.setShadowSize(0);}const sc=G.room||scene;if(glow?.render)glow.render(sc,camera);else renderer.render(sc,camera);if(G.afterRender){const f=G.afterRender;G.afterRender=null;try{f(renderer.domElement);}catch(e){note('picture',e);}}if(Marks.over.children.length&&!G.photo){renderer.setRenderTarget(null);renderer.autoClear=false;renderer.render(Marks.over,camera);renderer.autoClear=true;}};G.frame=frame;
  const oldTick=dt=>Snd.tickSound(dt,{water:clamp((P.x-420)/200),night:World.world.night||0,out:P.place==='city'}),soundTick=dt=>{try{Snd.mod().update(dt,{x:P.x,z:P.z,speed:P.sp,hour,camYaw:cam.yaw,place:P.place,indoors:P.place!=='city'&&P.place!=='roof'&&P.place!=='pool',water:clamp((P.x-420)/200),surface:P.place==='roof'||P.place==='pool'?'wood':nav.isRoad(P.x,P.z)?'asphalt':undefined,street:G.mods.street,activity:G.activity||null,float:!!G.mods.pool?.floating});}catch(e){if(!G.sndBad){G.sndBad=1;note('sound',e);}}};
  const loop=t=>{const ms=t-last;last=t;if(!document.hidden)gov.feed(ms,t);try{frame(clamp(ms/1000,.001,.05));}catch(e){if((loop.bad=(loop.bad||0)+1)<4)note('frame',e);}if(!G.stop)requestAnimationFrame(loop);};
  watch(renderer,G);G.ready=true;if(!q.has('manual'))requestAnimationFrame(t=>{last=t;loop(t);});else frame(.016);
  // everything below may arrive a little later
  await plug('opening','./opening.js',m=>m.createOpening(ctx));await plug('friends','./friends.js',m=>m.createFriends(ctx));G.guard=guardBack(G,UI,Snd);if(G.intro){const f=G.mods.friends;if(!f)G.started();else if(cameBack()&&S.picked)f.resume();else f.open();}
  // nearest things first: a child can start the shift while the rest of the city is still on its way
  const crowdP=plug('crowd','./crowd.js',async m=>{const c=await m.loadCrowd({THREE,scene,base:'people/'});Actors.useCrowd(c);G.crowd=ctx.crowd=c;const u=c.update.bind(c);c.update=dt=>u(dt,camera);return c;});
  Actors.crowdComing(crowdP);await plug('cafe','./cafe.js',m=>m.createCafe(ctx));G.near=true;await crowdP;
  await plug('together','./together.js',m=>m.createTogether(ctx)).then(o=>{G.together=o||null;});
  G.core=true;run(G.mods.opening,'faces');Snd.ready.then(()=>Snd.initVoices());
  await plug('life','./life.js',m=>m.createLife(ctx));
  await plug('street','./street.js',m=>m.createStreet(ctx)).then(o=>{if(o){const u=o.update?.bind(o);o.update=dt=>u?.(dt,P);Promise.resolve(o.ready).then(()=>{World.setLamps?.(o.lamps||[]);Marks.setGridTraffic(traffic);}).catch(e=>note('street',e));}});
  await plug('animals','./animals.js',async m=>{const a=await m.createAnimals({renderer,scene,nav,mat,P,U,World,camera,spots:G.mods.street,on:(t,i)=>{if(i.d<30)Snd.sfx(t,Math.max(.1,1-i.d/30),clamp((i.x-P.x)/20,-1,1));}});const u=a.update.bind(a);a.update=dt=>u(dt,{P,people:people(),cars:traffic?.cars||[],pets:G.pets||[]});G.animals=a;G.PIGEONS=m.PIGEONS;if(G.intro)run(G.mods.opening,'gather');return a;});
  await plug('quests','./quests.js',m=>m.createQuests(ctx));
  await plug('mypet','./mypet.js',m=>m.createMyPet(ctx));
  await plug('pool','./pool.js',m=>m.createPool(ctx));
  World.loadFar().then(()=>{G.far=true;}).catch(e=>{G.far=true;note('far',e);});World.loadSkies().catch(e=>note('skies',e));
  G.all=true;}
boot().catch(e=>{console.error(e.stack||e);window.__fail=String(e.stack||e);window.__oops?.();});
