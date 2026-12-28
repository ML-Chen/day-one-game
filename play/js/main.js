// Day One: start here. Every part of the game is its own file; a part that is missing or fails is skipped, and the game still starts.
import * as THREE from 'three';import {onProgress,lerp,clamp} from './assets.js';import {U,mat,glowMat} from './shade.js';import * as nav from './nav.js';import {initInput,readInput,endFrame,I} from './input.js';import {P,cam,spawn,movePlayer,moveCamera,setZone} from './player.js';
import * as World from './world.js';import * as People from './people.js';import * as Marks from './marks.js';import {Governor,LEVELS,START,pixelRatio} from './quality.js';import {S,save} from './save.js';import * as UI from './ui.js';import * as Snd from './snd.js';import * as Shadow from './shadow.js';
const $=s=>document.querySelector(s),q=new URLSearchParams(location.search),off=(q.get('off')||'').split(',');
const G=window.__g={P,cam,I,S,U,THREE,World,nav,People,Marks,UI,Snd,mods:{},log:[],updates:[]};
const note=(n,e)=>{console.warn('skipped '+n+': '+(e?.stack||e));G.log.push('skipped '+n);};
// plug('name', './file.js', m => object with update / setQuality) — never stops the game
export async function plug(name,file,make){if(off.includes(name))return null;try{const m=await import(file),o=await make(m);if(o){o._n=name;o._bad=0;G.mods[name]=o;try{o.setQuality?.(DETAIL);}catch(e){note(name+'.setQuality',e);}}return o;}catch(e){note(name,e);return null;}}
const run=(o,f,...a)=>{if(!o||o._bad>4)return undefined;try{return o[f]?.(...a);}catch(e){o._bad++;note(o._n+'.'+f,e);}};
let DETAIL=4;const detailOf=l=>l<=0?0:l===1?1:l===2?2:l===3?3:l<10?4:5;
const glowM=off.includes('glow')?null:await import('./glow.js').catch(()=>null);
const renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:!glowM,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.info.autoReset=false;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.15,6000);Object.assign(G,{renderer,scene,camera});
const gov=G.gov=new Governor({level:q.has('level')?+q.get('level'):S.level??START,taste:S.taste,onChange:l=>{S.level=l;save();apply();}});
let glow=null,baseFov=62;function size(){const L=LEVELS[gov.level],r=Math.min(pixelRatio(L,innerWidth,innerHeight),devicePixelRatio||1);renderer.setPixelRatio(r);renderer.setSize(innerWidth,innerHeight,false);try{glow?.setSize?.(innerWidth,innerHeight,r);}catch(e){note('glow.setSize',e);}camera.aspect=innerWidth/Math.max(1,innerHeight);baseFov=camera.aspect<1?76:62;camera.fov=baseFov;camera.updateProjectionMatrix();}
function apply(){const L=LEVELS[gov.level],d=detailOf(gov.level);size();if(!World.setQuality)Shadow.setShadowSize(L.sh,L.shEvery);if(d!==DETAIL||!apply.done){DETAIL=d;apply.done=true;for(const o of[...Object.values(G.mods),{_n:'world',setQuality:World.setQuality},{_n:'glow',setQuality:glow&&(x=>glow.setQuality?.(x))}])if(o.setQuality)run(o,'setQuality',d);if(!World.setQuality){U.uRefl.value=L.refl;U.uRoom.value=L.room;}}}
G.apply=apply;addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));
UI.ui.onTaste=t=>{gov.taste=t;gov.good=0;gov.limit=0;gov.wait.fill(4000);gov.hold(800);};
document.addEventListener('visibilitychange',()=>gov.hold(2500));
onProgress(p=>{const b=$('#bar i');if(b)b.style.width=Math.max(3,p*100)+'%';});
// ---- the player's own model
let me=null;async function dress(){const m=await People.fromLook(S.look);if(me)me.root.removeFromParent();me=G.me=m;scene.add(m.root);}
G.dress=dress;
async function boot(){await World.loadWorld(scene,renderer);await nav.loadNav(World.meta);UI.initUI();initInput($('#c'),{stick:$('#stick')});Shadow.initBlobs(scene);Marks.initMarks(scene);
  if(q.has('hat'))S.look.hat=People.HATS.indexOf(q.get('hat'));await dress();
  if(glowM){try{glow=await(glowM.createGlow?glowM.createGlow({renderer,scene,camera,U,World}):glowM);G.glow=glow;}catch(e){note('glow',e);glow=null;}}
  const start=S.pos&&!q.has('x')?S.pos:[+(q.get('x')??-71.1),+(q.get('z')??660.4)];spawn(start[0],start[1],+(q.get('ry')??-.78),+(q.get('yaw')??2.36));cam.pitch=.10;let hour=+(q.get('h')??S.hour);if(!Number.isFinite(hour))hour=19;World.setTime(hour,true);G.setHour=h=>{hour=h;World.setTime(h,true);};
  const ctx={G,scene,camera,cam,THREE,nav,mat,glowMat,P,S,U,World,People,Marks,UI,Snd,I};G.ctx=ctx;
  // cars
  const traffic=G.traffic=await plug('traffic','./traffic.js',async m=>{let snd=null;const S0=()=>{const a=Snd.audio();if(!snd&&a?.ctx)snd=m.carSounds(a.ctx,a.fx||a.ctx.destination);return snd;};let v=0;return m.createTraffic({scene,P,cam,nav,mat,glowMat,count:14,people:()=>G.mods.life?.people||[],on:(n,d)=>{const s=S.mute?null:S0();if(n==='honk')s?.honk(.14*Math.max(.12,1-Math.hypot(d.x-P.x,d.z-P.z)/40),d.kind);if(n==='nearmiss')s?.freeze();if(n==='rewind')s?.rewind(d.seconds);if(n==='ready')Snd.say('g_rewind'+(v++%3+1));}});});Marks.setGridTraffic(traffic);
  apply();$('#load').classList.add('out');setTimeout(()=>$('#load')?.remove(),600);$('#hud').hidden=false;
  let last=performance.now(),T=0,stepT=0,hT=0,posT=0;const people=()=>G.mods.life?.people||[];
  const frame=dt=>{T+=dt;G.T=T;U.uTime.value=T;readInput(dt);const back=run(traffic,'update',dt);if(!back)movePlayer(dt,P.place==='city'?people().filter(w=>Math.abs(w.x-P.x)<2&&Math.abs(w.z-P.z)<2).map(w=>({x:w.x,z:w.z,r:.24})):null);
    if(I.act&&UI.ui.actCb&&!UI.ui.panelOpen){const f=UI.ui.actCb;try{f();}catch(e){note('action',e);}}
    // slow day: golden hour lasts longest
    if(!G.freezeTime){hour=(hour+dt/(hour>17.5&&hour<20.6?200:hour>21.5||hour<5.5?45:80))%24;if((hT-=dt)<0){hT=.25;S.hour=hour;World.setTime(hour);}}
    me.root.position.set(P.x,P.y-(P.sit?0:0),P.z);me.root.rotation.y=P.ry;me.update(P.back?-dt:dt,{anim:P.anim,speed:P.back?5:P.sp,vy:P.vy,carry:P.carry!=='none'});Shadow.blobAt(P.x,nav.groundY(P.x,P.z),P.z,.8);
    if(P.sp>.6&&!P.air&&!back){stepT+=dt*(1.9+P.sp*.42);if(stepT>1){stepT-=1;Snd.sfx('step',Math.min(1,.5+P.sp*.06));}}if(I.jump&&!P.air)Snd.sfx('jump');if(P.land>.17)Snd.sfx('land');
    for(const k in G.mods){const o=G.mods[k];if(o!==traffic)run(o,'update',dt,camera,ctx);}for(const f of G.updates)f(dt);
    const run1=clamp((P.sp-4.6)/5);camera.fov=lerp(camera.fov,baseFov+run1*9,1-Math.exp(-dt*4));camera.updateProjectionMatrix();moveCamera(camera,dt);if(G.camera2)G.camera2(camera,dt);Marks.tickMarks(dt,camera,T);Snd.tickSound(dt,{water:clamp((P.x-420)/200),night:World.world.night||0,out:P.place==='city'});endFrame();
    if((posT-=dt)<0){posT=3;if(P.place==='city'&&!P.air&&nav.walkDist(P.x,P.z)>.5){S.pos=[+P.x.toFixed(1),+P.z.toFixed(1)];save();}}
    Shadow.flushBlobs();renderer.info.reset();try{Shadow.renderShadow(renderer,scene);}catch(e){if(!G.shBad){G.shBad=1;note('shadow',e);}Shadow.setShadowSize(0);}if(glow?.render)glow.render(scene,camera);else renderer.render(scene,camera);};G.frame=frame;
  const loop=t=>{const ms=t-last;last=t;if(!document.hidden)gov.feed(ms,t);try{frame(clamp(ms/1000,.001,.05));}catch(e){if((loop.bad=(loop.bad||0)+1)<4)note('frame',e);}if(!G.stop)requestAnimationFrame(loop);};
  G.ready=true;if(!q.has('manual'))requestAnimationFrame(t=>{last=t;loop(t);});else frame(.016);
  // everything below may arrive a little later
  World.loadFar().then(()=>{G.far=true;}).catch(e=>{G.far=true;note('far',e);});World.loadSkies().catch(e=>note('skies',e));Snd.ready.then(()=>Snd.initVoices());
  await plug('street','./street.js',m=>m.createStreet(ctx)).then(o=>{if(o){const u=o.update?.bind(o);o.update=dt=>u?.(dt,P);Marks.setGridTraffic(traffic);}});
  await plug('life','./life.js',m=>m.createLife({scene,cam,traffic,ctx}));
  await plug('animals','./animals.js',async m=>{const a=await m.createAnimals({scene,nav,mat,P,U,World,camera,on:(t,i)=>{if(i.d<30)Snd.sfx(t,Math.max(.1,1-i.d/30),clamp((i.x-P.x)/20,-1,1));}});const u=a.update.bind(a);a.update=dt=>u(dt,{P,people:people(),cars:traffic?.cars||[]});G.animals=a;G.PIGEONS=m.PIGEONS;return a;});
  G.all=true;}
boot().catch(e=>{console.error(e.stack||e);window.__fail=String(e.stack||e);const l=$('#load');if(l)l.innerHTML='<div class="card" style="text-align:center"><p>Oops. Let\'s try again.</p><button class="btn" onclick="location.reload()">Again</button></div>';});
