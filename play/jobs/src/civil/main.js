// A civil engineer's bridge, told from top to bottom in play().
const $=(q,r=document)=>r.querySelector(q),ui={side:false,top:0,bot:0,dockOn:false,pill:false},layer=$('#layer'),dockEl=$('#dock');
const Q=new URLSearchParams(location.search),SPEED=+Q.get('speed')||1,CALM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOURS=8,RATE=48;// the middle (median) pay for civil engineers in the US is $48.48 an hour (May 2025)
const BUDGET=30000,BUDGET2=15000;
const log={tests:0,crashes:[],hints:0,cut:0,extras:[],paint:null,spent:0};
let waits=[],hots=[],bubs=[],frames=[],slow=1;
const wait=s=>new Promise(r=>waits.push({at:T+s,r})),until=f=>new Promise(r=>waits.push({f,r})),later=(s,f)=>waits.push({at:T+s,r:f});
const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.append(probe);
function el2(html,parent=layer){const t=document.createElement('template');t.innerHTML=html.trim();const e=t.content.firstChild;parent.append(e);return e;}
function size(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;ui.side=W>H&&H<540;document.body.classList.toggle('side',ui.side);ui.tall=W/H<.95;}
addEventListener('resize',size);
function dock(html,pill=false){dockEl.hidden=false;ui.dockOn=true;ui.pill=pill;dockEl.classList.toggle('pill',pill);dockEl.style.animation='none';void dockEl.offsetWidth;dockEl.style.animation='';dockEl.innerHTML=html;return dockEl;}
function noDock(){dockEl.hidden=true;ui.dockOn=false;dockEl.innerHTML='';dockEl.classList.remove('hi','low');}
const click=e=>new Promise(r=>e.addEventListener('click',()=>r(e),{once:true}));
const flash=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c);};
function hot(label,rect,fn){const e=el2(`<button class="hot" aria-label="${label}"></button>`);const h={e,rect};hots.push(h);e.onclick=ev=>fn(h,ev);h.off=()=>{e.remove();hots=hots.filter(q=>q!==h);};return h;}
function bubble(at,...ics){const e=el2(`<div class="bub">${ics.map(i=>`<div>${i}</div>`).join('')}</div>`);const b={e,at};bubs.push(b);S.pop();b.off=()=>{e.remove();bubs=bubs.filter(q=>q!==b);};setB(b);return b;}
function setB(b){const[x,y]=toScreen(...b.at()),w=b.e.offsetWidth,h=b.e.offsetHeight,s=safe();b.e.style.transform=`translate(${clamp(x-w/2,s.x+6,s.x+s.w-w-6)}px,${clamp(y-h-18,(ui.hb||0)+6,H-h-20)}px)`;}
let last=0;function frame(ms){requestAnimationFrame(frame);const raw=Math.min(.05,(ms-last)/1000||0);last=ms;tick(paused?0:raw*SPEED);}
function tick(dt){T+=dt;for(const w of waits.slice())if(w.f?w.f():T>=w.at){waits.splice(waits.indexOf(w),1);w.r();}
 if(place.w&&!place.frozen){for(let d=dt*slow;d>0;d-=.05)run(place.w,Math.min(.05,d));if(tape)tape.push(shotOf(place.w));}updPlace(dt);for(const f of frames.slice())f(dt);drawPlace();
 for(const h of hots){const[x,y,w,ht]=h.rect();h.e.style.width=w+'px';h.e.style.height=ht+'px';h.e.style.transform=`translate(${x}px,${y}px)`;}for(const b of bubs)setB(b);}
// the last seconds of a test are remembered, so a broken bridge can be put back by running time backwards
let tape=null;const shotOf=w=>({n:w.N.map(q=>[q.x,q.y]),b:w.B.map(b=>b.dead),c:w.W.map(c=>c.wheels.map(q=>[q.x,q.y]))});
async function rewind(sec=1.3){const w=place.w,R=tape;tape=null;if(!R||!R.length)return;place.frozen=true;place.heat=false;place.bits=[];S.back(sec);const t0=T;await new Promise(done=>{const off=every(()=>{const u=clamp((T-t0)/sec,0,1),q=R[Math.round((R.length-1)*(1-ease(u)))];w.N.length=q.n.length;q.n.forEach(([x,y],i)=>{w.N[i].x=x;w.N[i].y=y;});w.B.length=q.b.length;q.b.forEach((d,i)=>w.B[i].dead=d);q.c.forEach((l,i)=>l.forEach(([x,y],j)=>{const z=w.W[i]?.wheels[j];if(z){z.x=x;z.y=y;}}));if(u>=1){off();done();}});});place.frozen=false;place.cars=[];place.w=world(place.st,plan.beams);}
const every=f=>{frames.push(f);return()=>{frames=frames.filter(x=>x!==f);};};
const glide=(o,k,to,s,e=ease)=>{const a=o[k]??0,t0=T;return new Promise(r=>{const off=every(()=>{const u=clamp((T-t0)/s,0,1);o[k]=lerp(a,to,e(u));if(u>=1){off();r();}});});};
const usd=n=>'$'+n.toLocaleString('en-US');
const deckY=x=>{const w=place.w;if(!w||x<=0||x>=S6.n*U)return-9;for(const b of w.B)if(b.road&&!b.dead){const p=w.N[b.i],q=w.N[b.j];if(x/U>=p.x&&x/U<=q.x)return-(p.y+(q.y-p.y)*(x/U-p.x)/(q.x-p.x||1))*U-9;}return-9;};
// ---------- the two neighbors
const sol={p:WHO2.sol,x:668,dir:-1,mood:'happy',draw(c,t){easel(c,740,-9,this.done);person(c,this.p,this.x,-9,t,{dir:this.dir,mood:this.mood,talk:T<this.talk,armR:this.paint?[36+Math.sin(t*7)*7,-92+Math.cos(t*5)*8]:null,turn:.6,tilt:this.tilt||0});}},cap={s:.1,x:300,mood:'happy',up:0};
const sayS=id=>say(id,d=>{sol.talk=T+d;}),sayC=id=>say(id,d=>{cap.talk=T+d;});
const WIDE=()=>look(-60,770,-200,330,3,[-45,745],[-250,330],.5);
// ---------- 1. the old bridge
const bird={x:900,y:-520,fly:1,draw(c,t){c.save();c.translate(this.x,this.y);c.scale(this.dir||1,1);pigeon(c,t,{fly:this.fly,walk:this.walk,wide:this.wide,s:1.5});c.restore();}};
async function arrive(){place.old=1;place.w=world(S6,new Map());place.w.strong=true;place.folk=[bird];look(-90,690,-330,330,3,[-30,630],[-300,330],.5);snapCam();
 const s=el2(`<div id="start"><h1>Civil<br>Engineer</h1><button class="big pulse" aria-label="Start">${I.play}</button></div>`);await click($('button',s));S.tap();s.remove();S.flap();
 bird.dir=-1;glide(bird,'x',330,1.3);await glide(bird,'y',-20,1.3,t=>1-(1-t)**2);const deck=every(()=>{bird.y=deckY(bird.x);});bird.fly=0;S.coo();await wait(.35);S.creak(.4);await wait(.3);S.creak(.9);await wait(.35);
 deck();bird.wide=1;place.w.strong=false;place.w.onBreak=b=>{S.snap('wood');const p=place.w.N[b.i];chips(p.x*U+50,-p.y*U,'#9a7a52');};for(const i of[2,3,0,5])snapRoad(i);wetSounds();bird.fly=1;S.flap();glide(bird,'y',-150,.5);await wait(1.5);S.coo();await wait(.7);
 glide(bird,'x',-300,1.6);await glide(bird,'y',-420,1.2);place.folk=[];}
function snapRoad(i){const b=place.w.B.find(b=>b.key==='r'+i&&!b.dead);if(b){snap(place.w,b);place.w.onBreak?.(b);}}
// splashes for whatever falls into the water
function wetSounds(){const w=place.w,off=every(()=>{if(place.w!==w){off();return;}for(const n of[...w.N,...w.W.flatMap(c=>c.wheels)])if(n.wet&&!n.spl){n.spl=1;const big=n.m>.02;if(n.hit>1){splash(n.x*U,WL,big?26:7,big?1.7:.8);S.splash(big?1.3:.4);}}});}
// ---------- 2. what do the neighbors want?
async function wishes(){WIDE();place.folk=[sol];place.boat=cap;S.toot();await glide(cap,'s',1,2.4);place.zone={cap:0,sol:0};
 dock('<h2>Ask the neighbors</h2>',true);say('g_ask');let left=2,busy=false;const go=async(h,who)=>{if(busy)return;busy=true;S.tap();const first=!h.asked;h.asked=1;h.e.dataset.done=1;if(who==='cap'){cap.wave=1;glide(place.zone,'cap',1,.5);const u=bubble(()=>[cap.x-30,WL-110],I.boat);await sayC('cap_want');await wait(.3);u.off();cap.wave=0;}else{sol.paint=1;glide(place.zone,'sol',1,.5);const u=bubble(()=>[sol.x,-160],I.lady);await sayS('sol_want');await wait(.3);u.off();sol.paint=0;}if(first)left--;busy=false;};
 const box=(x,y,w,h)=>()=>{const[a,b]=toScreen(x,y),z=place.cam.z;return[a,b,w*z,h*z];};const A=hot('Ask the captain',box(210,130,180,180),h=>go(h,'cap')),B=hot('Ask the painter',box(612,-172,160,172),h=>go(h,'sol'));
 const q=c=>{for(const[h,x,y]of[[A,272,WL-118],[B,668,-172]])if(!h.asked){const Y=y+Math.sin(T*5+x)*5;el(c,x,Y,21,21,'#ffb52e',0,4);c.fillStyle=K;c.font='700 30px UI';c.textAlign='center';c.textBaseline='middle';c.fillText('?',x,Y+2);}};HOOK.front.push(q);
 await until(()=>!left);A.off();B.off();HOOK.front.length=0;noDock();await wait(.2);}
// ---------- 3. the drawing board
const P=s=>{const m=new Map();for(const q of s.trim().split(/\s+/)){const[a,b]=q.split('-'),f=c=>[+c[0],{u:1,o:0,d:-1,b:-2}[c[1]]];m.set(key(f(a),f(b)),'wood');}return m;};
// Good bridges, in the order a hint suggests the beams. The first one leaves room for the boat and for the statue.
const GOOD=['0o-1u 1u-1o 1u-2o 1u-2u 2u-2o 2u-3u 2o-3u 3u-3o 3u-4o 6b-5d 5d-4o 5d-5o 6d-5d','0b-1d 1d-1o 0d-1d 1d-2o 2o-3u 3u-3o 3u-4o 6b-5d 5d-4o 5d-5o 6d-5d','0o-1u 1u-1o 1u-2o 1u-2u 2u-2o 2u-3u 2o-3u 3u-3o 3u-4o 3u-4u 4u-4o 4u-5u 4o-5u 5u-5o 5u-6o','0b-1d 1d-1o 1d-2o 0d-1d 1d-2d 2d-2o 2d-3d 2o-3d 3d-3o 3d-4o 3d-4d 4d-4o 4d-5d 6b-5d 5d-4o 5d-5o 6d-5d'].map(P);
// the second bridge: half the money, but there is a rock in the middle of the water. A post on the rock makes a cheap bridge.
const SB=site(6,{rock:3}),GB=['3d-3o 3d-2o 3d-4o 0b-1d 1d-1o 0d-1d 1d-2o 6b-5d 5d-5o 6d-5d 5d-4o','3d-3o 3d-2o 3d-4o 0d-1o 6d-5o'].map(P);
const S2=site(2,{up:1,down:1,wall:1}),G2=['0o-1u 1u-2o 1o-1u','0d-1o 1o-2d'].map(P);
const plan={beams:new Map(),heat:null,road:null,from:null,tip:null,tool:'wood',ghost:null,pop:null,sticky:false};
const costOf=m=>{let c=0;for(const v of m.values())c+=MAT[v].usd;return c;},money=()=>(place.two?BUDGET2:BUDGET)-costOf(plan.beams)-log.spent;
function hint(){const b=plan.beams,left=money();let best=null,bs=-1e9;(place.desk?G2:place.two?GB:GOOD).forEach((g,i)=>{let s=i?0:3;for(const k of b.keys())s+=g.has(k)?1:-.2;for(const k of g.keys())if(!b.has(k))s-=.35;if(s>bs){bs=s;best=g;}});
 if(plan.heat)for(const[k,m]of b)if(m==='wood'&&plan.heat.get(k)>.97)return left>=2000?{k,m:'steel'}:spare();
 for(const k of best.keys())if(!b.has(k))return left>=1000?{k,m:'wood'}:spare();return{test:1};
 function spare(){for(const m of['steel','wood'])for(const[k,v]of b)if(v===m&&!best?.has(k)&&!(plan.heat?.get(k)>.7))return{k,cut:1};for(const[k,v]of b)if(v==='steel'&&!(plan.heat?.get(k)>.4))return{k,cut:1};return{test:1};}}
const cashHtml=()=>`<div id="cash"><i>${I.coin}</i><b></b><u><em></em></u></div>`;
function showCash(){const m=money(),c=$('#cash');if(!c)return;$('b',c).textContent=usd(m);$('em',c).style.width=m/BUDGET*100+'%';}
function react(){if(place.desk||place.two)return;const was=place.bad||{},now={cap:blocks(plan.beams,'cap'),sol:blocks(plan.beams,'sol')};place.bad=now;cap.mood=now.cap?'mad':'happy';cap.up=now.cap?1:0;sol.mood=now.sol?'sad':'happy';
 if(now.cap&&!was.cap){S.honk();if(T>(react.c||0)){react.c=T+14;sayC('cap_no');}cap.hop=12;later(.8,()=>cap.hop=0);}else if(was.cap&&!now.cap){S.pop();cap.wave=1;later(1,()=>cap.wave=0);}
 if(now.sol&&!was.sol){if(T>(react.s||0)){react.s=T+14;sayS('sol_no');}}else if(was.sol&&!now.sol)S.pop();}
let streak=0;
function setBeam(k,m){const b=plan.beams,old=b.get(k);if(old===m)return false;const need=MAT[m].usd-(old?MAT[old].usd:0);if(need>money()){S.no();flash($('#cash'),'no');if(T>(setBeam.t||0)){setBeam.t=T+9;say('g_money');}return false;}
 b.set(k,m);plan.heat?.delete(k);plan.road=null;S[m](streak++);const[p,q]=ends(k);chips((p[0]+q[0])*50,-(p[1]+q[1])*50,MCOL[m],4);touched(k);return true;}
function cutBeam(k){if(!plan.beams.has(k))return;const m=plan.beams.get(k),[p,q]=ends(k);plan.beams.delete(k);plan.heat?.delete(k);log.cut++;S.saw();chips((p[0]+q[0])*50,-(p[1]+q[1])*50,MCOL[m],10);touched(k);}
// a hint comes after 20 quiet seconds; a child who follows one gets the next one sooner
let hintAt=0;function touched(k){const f=plan.ghost&&plan.ghost.k===k;plan.ghost=null;hintAt=T+(f?1.1:20);$('.test')?.classList.remove('pulse');react();showCash();}
const segD=(x,y,a,b)=>{const ax=a[0]*U,ay=-a[1]*U,dx=b[0]*U-ax,dy=-b[1]*U-ay,u=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),.08,.92);return Math.hypot(x-ax-dx*u,y-ay-dy*u);};
const beamAt=(x,y,r)=>{let k0=null,d0=r;for(const k of plan.beams.keys()){const d=segD(x,y,...ends(k));if(d<d0){d0=d;k0=k;}}return k0;};
const dotAt=(x,y,r)=>{let d0=r,q=null;for(const d of place.st.dots){const l=Math.hypot(x-d[0]*U,y+d[1]*U);if(l<d0){d0=l;q=d;}}return q;};
function joinTo(d){const p=plan;let made=0;for(let i=0;i<8&&(p.from[0]!==d[0]||p.from[1]!==d[1]);i++){const n=[p.from[0]+Math.sign(d[0]-p.from[0]),p.from[1]+Math.sign(d[1]-p.from[1])];if(!place.st.has.has(n.join())){p.from=d;break;}if(mayJoin(place.st,p.from,n)&&setBeam(key(p.from,n),p.tool))made++;p.from=n;p.pop={k:n.join(),t:T};}return made;}
let pen=null;
function penDown(e){if(!plan.on||paused||pen)return;const[x,y]=toWorld(e.clientX,e.clientY),z=place.cam.z,p=plan;pen={id:e.pointerId,x0:e.clientX,y0:e.clientY,x,y,far:0,made:0};streak=0;if(plan.ghost)hintAt=Math.max(hintAt,T+4);
 if(p.tool==='saw'){const k=beamAt(x,y,Math.max(20,20/z));if(k){cutBeam(k);pen.made++;}return;}
 const d=dotAt(x,y,Math.max(56,28/z)),k=beamAt(x,y,Math.max(16,15/z)),near=d&&Math.hypot(x-d[0]*U,y+d[1]*U)<32;pen.d=d;if(d&&(near||!k)){if(p.sticky&&p.from&&(p.from[0]!==d[0]||p.from[1]!==d[1])&&near1(p.from,d)){pen.made+=joinTo(d);}p.from=d;p.sticky=false;p.tip=[d[0]*U,-d[1]*U];S.pop();}else{pen.beam=k;p.from=null;p.sticky=false;}}
function penMove(e){if(!pen||pen.id!==e.pointerId)return;const p=plan,[x,y]=toWorld(e.clientX,e.clientY);pen.far=Math.max(pen.far,Math.hypot(e.clientX-pen.x0,e.clientY-pen.y0));if(pen.beam&&!p.from&&pen.far>12&&pen.d&&p.tool!=='saw'){p.from=pen.d;pen.beam=null;}const n=Math.max(1,Math.ceil(Math.hypot(x-pen.x,y-pen.y)/9));for(let i=1;i<=n;i++){const X=lerp(pen.x,x,i/n),Y=lerp(pen.y,y,i/n);if(p.tool==='saw'){const k=beamAt(X,Y,13);if(k){cutBeam(k);pen.made++;}}else if(p.from){const d=dotAt(X,Y,43);if(d&&(d[0]!==p.from[0]||d[1]!==p.from[1]))pen.made+=joinTo(d);}}pen.x=x;pen.y=y;p.tip=[x,y];}
function penUp(e){if(!pen||pen.id!==e.pointerId)return;const p=plan;if(pen.beam&&pen.far<14&&p.tool!=='saw')setBeam(pen.beam,p.tool);p.tip=null;if(p.from&&!pen.made&&pen.far<14)p.sticky=true;else{p.from=null;p.sticky=false;}pen=null;}
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId);}catch(q){}penDown(e);});cv.addEventListener('pointermove',penMove);for(const k of['pointerup','pointercancel'])cv.addEventListener(k,penUp);cv.style.touchAction='none';
cv.addEventListener('pointerdown',e=>{if(paused||plan.on||place.desk)return;const[x,y]=toWorld(e.clientX,e.clientY);if(y<WL-4||x<0||x>600)return;if(!scare(x,y)&&y<WL+70)splash(x,WL,8,.7);S.splash(.25);});
async function board(first){place.plan=plan;if(!place.desk){place.w=null;place.cars=[];look(-55,655,-190,318,3,[-36,636],[-205,300],.62);}place.heat=false;plan.on=true;plan.from=plan.tip=plan.ghost=null;
 const d=dock(place.desk?`<button class="big go test" data-done="1" aria-label="Test the bridge"><i>${I.play}</i>Test</button>`:cashHtml()+`<div class="tools">${[['wood',usd(1000),'Wood'],['steel',usd(3000),'Steel'],['saw','Cut','Cut a beam away']].map(([k,t,a])=>`<button class="tool" data-done="1" data-t="${k}" aria-label="${a}"><i>${I[k]}</i>${t}</button>`).join('')}<button class="tool test" data-done="1" aria-label="Test the bridge"><i>${I.play}</i>Test</button></div>`);d.classList.add('low');
 const pick=t=>{plan.tool=t;plan.from=null;plan.sticky=false;d.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));};d.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.tap();pick(b.dataset.t);});pick(first?'wood':plan.heat&&[...plan.heat.values()].some(v=>v>.97)?'steel':'wood');showCash();react();
 hintAt=T+(first?place.desk?1.2:3:5);const off=every(()=>{if(T<hintAt||pen||plan.ghost)return;const h=hint();if(h.test){$('.test').classList.add('pulse');hintAt=T+1e9;return;}plan.ghost=h;log.hints++;pick(h.cut?'saw':h.m);});
 await click($('.test',d));S.tap();off();plan.on=false;pen=null;plan.from=plan.tip=plan.ghost=null;noDock();}
// ---------- 3a. first a small model on the desk. The load is Kevin the cat
const kev=()=>place.cars[0];
async function catWalk(){place.plan=null;place.heat=true;slow=1;const w=place.w=world(S2,plan.beams),L=LOAD.cat;w.floor=-1.42;let broke=null;w.onBreak=b=>{const p=w.N[b.i],q=w.N[b.j];S.snap('wood');chips((p.x+q.x)*50,-(p.y+q.y)*50,'#e2b071',9);if(!broke){broke=b;slow=.35;later(.6,()=>slow=1);}};
 const c=car(w,-1.35,L.ax,L.w,L.v),q=place.cars[0]={k:'cat',c,step:1};let cr=0;const off=every(()=>{const m=Math.max(...w.B.map(b=>b.dead?0:b.s));if(m>.5&&T>cr&&!broke){S.creak(m);cr=T+.5;}if(broke&&c.wheels.some(z=>z.hit)&&!q.down){q.down=1;S.bonk();}});
 await until(()=>broke||c.wheels[0].x>2.35);if(broke){q.fall=1;await wait(1.7);off();heatMap();return false;}q.step=0;c.v=0;off();await wait(.2);return true;}
async function deskModel(){noDock();place.desk=1;place.st=S2;place.folk=[];look(-150,350,-235,190,9,[-112,312],[-250,200],.5);snapCam();plan.beams=new Map();plan.tool='wood';place.cars=[];
 place.w=world(S2,plan.beams);await wait(.9);await catWalk();let first=true;for(;;){const q=kev();S.whoosh();const x0=q.c.wheels[0].x,y0=q.c.wheels[0].y;q.jump={x:x0*U,y:-y0*U,t:T};await wait(.6);q.home=1;q.jump=null;
  if(first)say('g_draw');else say(plan.red?'g_test':'g_tri');await board(first);first=false;if(await catWalk())break;}
 S.good();S.fan();const q=kev();q.proud=1;confetti(100,-150,40);say('g_tri');await wait(2.1);place.desk=0;place.st=S6;place.cars=[];plan.beams=new Map();plan.heat=plan.road=null;plan.wob=0;}
// ---------- 4. the test. Only dummies and sandbags go on the bridge until it has held
let hud=null,at=0;
function loadsHud(){if(!hud)hud=el2(`<div id="loads">${LOADS.map(k=>`<i>${I[k]}</i>`).join('')}</div>`);hud.querySelectorAll('i').forEach((e,i)=>{e.classList.toggle('ok',i<at);e.classList.toggle('now',i===at);});}
const HUM={van:62,truck:44,icecream:58,pool:46,subway:40,elephant:36,whale:30};
// starts one load and waits until it is over the bridge or the bridge is broken
function watch(w,o={}){const q={broke:null};w.onBreak=b=>{const p=w.N[b.i],z=w.N[b.j];S.snap(b.mat);chips((p.x+z.x)*50,-(p.y+z.y)*50,b.road?'#5d6172':MCOL[b.mat],14);place.shake=1;if(!q.broke){q.broke=b;slow=o.slow||.28;later(o.long||.75,()=>slow=1);}};
 let cr=0;q.off=every(()=>{let m=0;for(const b of w.B){if(b.dead)continue;m=Math.max(m,b.s);if(b.s>.93&&!b.red&&!q.broke){b.red=1;S.groan();place.shake=.55;}else if(b.s<.8)b.red=0;}if(m>.55&&T>cr&&!q.broke){S.creak(m);cr=T+.62-Math.min(1,m)*.36;}if(q.done)return;sol.mood=q.broke?'shock':m>.7?'horror':'ok';cap.mood=q.broke?'shock':m>.7?'horror':'happy';});return q;}
async function cross(w,q,k){const L=LOAD[k],c=car(w,-1.4-L.ax[L.ax.length-1],L.ax,L.w,L.v),z={k,c,sand:1};place.cars.push(z);tape=[];if(HUM[k])engine(HUM[k]);else k==='pigeon'?S.coo():S.bell();if(k==='subway')S.band();
 await until(()=>q.broke||c.wheels[0].x>S6.n+.35);tape=q.broke?tape:null;engine(0);if(q.broke){if(k==='pigeon'){z.fly=1;S.flap();c.wheels.forEach(e=>{e.vy=7;e.m=1e-6;});}return false;}if(HUM[k])S.honk();S.good();later(1.2,()=>{place.cars=place.cars.filter(e=>e!==z);w.W=w.W.filter(e=>e!==c);});return true;}
const TESTCAM=()=>look(-150,750,-250,330,3,[-62,662],[-215,330],.6);
async function test(){log.tests++;place.plan=null;place.heat=true;place.cars=[];slow=1;TESTCAM();glide(cap,'s',.42,1.2);loadsHud();
 // the beams are put in one after another
 place.w=world(place.st,plan.beams);place.frozen=true;const d=Math.min(.35,3/Math.max(1,plan.beams.size));place.build={t:T,d};await wait(.35+plan.beams.size*d*.3);place.build=null;place.frozen=false;
 const w=place.w=world(place.st,plan.beams);wetSounds();const q=watch(w);await wait(.55);
 for(;at<LOADS.length;at++){loadsHud();if(!await cross(w,q,LOADS[at]))break;}
 loadsHud();if(q.broke){log.crashes.push([LOADS[at],q.broke.key]);await wait(2.3);q.off();heatMap();await rewind();sol.mood=cap.mood='happy';await glide(cap,'s',1,.8);return false;}
 q.off();sol.mood=cap.mood='love';if(place.two)for(const f of place.folk)f.mood='happy';S.fan();S.crowd(1.6,.14);confetti(300,-120,60);say('g_pass');await wait(1.9);return true;}
// ---------- 4b. and how much does it really hold? Breaking it on purpose is part of the fun
async function more(){let i=0;hud.innerHTML=MORE.map(k=>`<i>${I[k]}</i>`).join('');const show=()=>hud.querySelectorAll('i').forEach((e,n)=>{e.classList.toggle('ok',n<i);e.classList.toggle('now',n===i);});show();let fell=false;
 for(;;){TESTCAM();const d=dock(`<div class="two"><button class="big more${fell?'':' pulse'}" data-more aria-label="Something heavier">More!<i>${I[MORE[Math.min(i,MORE.length-1)]]}</i></button><button class="big ok2" aria-label="Go on">${I.check}</button></div>`);if(!i&&!fell)say('g_more');const b=await new Promise(z=>d.querySelectorAll('button').forEach(e=>e.onclick=()=>z(e)));S.tap();noDock();if(!('more'in b.dataset))break;
  place.heat=true;const w=place.w=world(place.st,plan.beams);wetSounds();const q=watch(w,{slow:.2,long:1.7});await wait(.4);show();const k=MORE[i];if(await cross(w,q,k)){q.off();sol.mood=cap.mood='love';S.crowd(1.2,.14);i=Math.min(i+1,MORE.length-1);show();await wait(.9);}
  else{fell=true;log.held=i;S.crowd(1.4,.12);await wait(2.9);sol.mood=cap.mood='laugh';q.done=1;await wait(.9);q.off();await rewind(1.8);S.good();sol.mood=cap.mood='happy';}}
 hud.remove();hud=null;}
// the engineer's look back: how hard did every beam work under the load that broke the bridge?
function heatMap(){const w=world(place.st,plan.beams);w.strong=true;for(let i=0;i<960;i++)step(w,HS);const L=LOAD[place.desk?'cat':LOADS[at]],c=car(w,-.3-L.ax[L.ax.length-1],L.ax,L.w,L.v);let n=0;while(c.wheels[0].x<place.st.n+.2&&n++<11000)step(w,HS);plan.heat=new Map();plan.road=[];let red=0;for(const b of w.B){if(b.road)plan.road[+b.key[1]]=b.hi;else{plan.heat.set(b.key,b.hi);if(b.hi>.97)red++;}}plan.red=red;if(!red&&plan.road.some(v=>v>.97))plan.wob=1;else plan.wob=0;}
// ---------- 5. the last touches
const PAINT=['#e4473a','#ffc62e','#46a36b','#2f7fd1','#a05fc4','#ff9bb0'];
const EXTRA={lamp:[2000,'Lamps'],flower:[1000,'Flowers'],flag:[1000,'Flags'],bench:[2000,'Bench'],scope:[1000,'Telescope'],slide:[4000,'Slide']};
function extras(c,t){const E=place.extras,n=place.dusk;const on=(x,f)=>{c.save();c.translate(x,deckY(x));f();c.restore();};
 if(E.has('lamp'))for(const x of[34,200,400,566])on(x,()=>{line(c,[[0,0],[0,-108]],9);line(c,[[0,0],[0,-108]],4,'#46536f');if(n>.3){c.globalAlpha=(n-.3)*.5;el(c,0,-118,52,52,'#ffe9a8',0,0);c.globalAlpha=1;}poly(c,[[-12,-106],[12,-106],[8,-130],[-8,-130]],n>.3?'#fff3c4':'#ffe08a',3.6);});
 if(E.has('flag')){const y=-150;for(const x of[8,592])on(x,()=>{line(c,[[0,0],[0,y]],7);line(c,[[0,0],[0,y]],3,'#c98a4b');});const C=['#ff6b57','#ffd34d','#1fa79a','#ff9bb0','#4fa8e0'];const Y=u=>y-9+Math.sin(u*Math.PI)*46;curve(c,[8,Y(0),300,y+82,592,Y(1)],3);for(let i=1;i<12;i++){const u=i/12,x=8+u*584,yy=Y(u);poly(c,[[x-13,yy],[x+13,yy],[x+Math.sin(t*4+i)*4,yy+27]],C[i%5],2.8);}}
 if(E.has('bench'))on(110,()=>{for(const q of[-26,26])line(c,[[q,0],[q,-22]],6);rr(c,-36,-28,72,9,3,'#c98a4b',3);rr(c,-36,-50,72,14,3,'#c98a4b',3);});
 if(E.has('scope'))on(292,()=>{for(const q of[-14,14])line(c,[[0,-40],[q,0]],5);c.save();c.translate(0,-46);c.rotate(-.18);rr(c,-24,-9,44,18,4,'#ffc62e',3.4);rr(c,18,-12,13,24,3,'#ff6b57',3.4);c.restore();});
 if(E.has('flower'))for(const x of[60,160,260,350,440,540])on(x,()=>{rr(c,-22,-5,44,18,4,'#c98a4b',3.2);for(let i=-1;i<2;i++){const a=Math.sin(t*2+x+i)*2;line(c,[[i*13,-5],[i*13+a,-20]],3,'#3f8f4f');el(c,i*13+a,-23,7,7,['#ff6b57','#ffd34d','#ff9bb0'][i+1],0,2.6);el(c,i*13+a,-23,2.2,2.2,'#fff6e4',0,0);}});
 if(E.has('slide')){const y=deckY(12);for(const[w,col]of[[25,K],[17,'#ff6b57']])curve(c,[10,y-12,70,y+30,84,130,98,226,176,240],w,col);line(c,[[4,y],[4,y-46]],6);line(c,[[28,y],[28,y-40]],6);line(c,[[4,y-46],[28,y-40]],6);}}
HOOK.mid=extras;
async function pretty(){place.zone=null;place.heat=false;WIDE();look(-70,680,-220,318,3,[-48,650],[-225,318],.45);const st=log.spent;const E=place.extras;
 const d=dock(`<h2>Make it pretty</h2>${cashHtml()}<div class="paints">${PAINT.map((p,i)=>`<button data-p="${p}" style="background:${p}" aria-label="Paint ${['red','yellow','green','blue','purple','pink'][i]}"></button>`).join('')}</div><div class="shop">${Object.entries(EXTRA).map(([k,[c,n]])=>`<button class="pic" data-x="${k}" aria-label="${n}"><i>${I[k]}</i>${usd(c)}</button>`).join('')}</div><button class="big go" aria-label="Done">${I.check}</button>`);if(money()>=1000)say('g_extra');
 const upd=()=>{showCash();d.querySelectorAll('[data-x]').forEach(b=>{const k=b.dataset.x;b.classList.toggle('on',E.has(k));b.classList.toggle('poor',!E.has(k)&&EXTRA[k][0]>money());});};upd();
 d.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{place.paint=log.paint=b.dataset.p;S.splash(.3);chips(300,-40,b.dataset.p,26);d.querySelectorAll('[data-p]').forEach(q=>q.classList.toggle('on',q===b));});
 d.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const k=b.dataset.x,c=EXTRA[k][0];if(E.has(k)){E.delete(k);log.spent-=c;S.pop();}else if(c>money()){S.no();flash($('#cash'),'no');flash(b,'no');return;}else{E.add(k);log.spent+=c;S.good();}upd();});
 await click($('.go',d));S.tap();log.extras=[...E];noDock();}
// ---------- 6. the opening
async function opening(){if(place.two)return opening2();const w=place.w=world(place.st,plan.beams);w.strong=true;place.cars=[];look(-160,760,-260,330,3,[-150,330],[-250,210],.5);
 const kid=CROWD[1],kid2=CROWD[12],gran=CROWD[3];sol.dir=-1;const folk=[{p:kid2,x:-62,mood:'happy',dir:1},{p:gran,x:-122,mood:'happy',dir:1}];place.folk=[sol,...folk];cap.s=.42;
 let rib=1;const ribbon=c=>{if(!rib)return;const y=deckY(30);line(c,[[30,y],[30,y-70]],7);line(c,[[30,y],[30,y-70]],3.4,'#ffc62e');curve(c,[-34,-70,0,-48,30,y-62],13);curve(c,[-34,-70,0,-48,30,y-62],8,'#e4473a');line(c,[[-34,-9],[-34,-76]],7);line(c,[[-34,-9],[-34,-76]],3.4,'#ffc62e');for(const s of[-1,1])el(c,-2+s*13,-58,13,8,'#e4473a',s*.5,3);};HOOK.front.push(ribbon);
 dock('<h2>Cut the ribbon!</h2>',true);say('g_cut');const b=el2(`<button class="big pulse" style="position:fixed;left:0;top:0;width:92px;height:92px;border-radius:50%;padding:18px" aria-label="Cut the ribbon">${I.scissors}</button>`);const off=every(()=>{const[x,y]=toScreen(-2,-150);b.style.left=x-46+'px';b.style.top=clamp(y-46,70,H-200)+'px';});await click(b);off();b.remove();noDock();S.snip();rib=0;HOOK.front.length=0;chips(0,-55,'#e4473a',18);confetti(20,-140,60);S.fan();S.crowd(1.6,.18);for(const f of folk){f.lift=0;}await say('kid_yay');
 WIDE();const go=(k,o={},v)=>{const L=LOAD[k],c=car(w,-1.7-L.ax[L.ax.length-1],L.ax,L.w,v||L.v),q={k,c,...o};place.cars.push(q);if(HUM[k])engine(HUM[k]);until(()=>c.wheels[0].x>9.2).then(()=>{place.cars=place.cars.filter(z=>z!==q);w.W=w.W.filter(z=>z!==c);});return c;};
 const walk=(f,x,v)=>{f.walk=.01;return new Promise(r=>{const o=every(dt=>{f.x+=v*dt;f.walk+=dt*v*.075;f.y=deckY(f.x);if(f.x>=x){f.walk=0;o();r();}});});};
 S.bell();go('scooter',{real:kid,mood:'laugh'},2.3);if(place.extras.has('slide'))slideRide(folk[0]);else walk(folk[0],860,170);await wait(1.2);walk(folk[1],900,105);go('pigeon',{},1.4);await wait(1.5);go('van',{},1.9);await wait(2.2);const tr=go('truck',{real:CROWD[8]},1.75);await until(()=>tr.wheels[0].x>2.2);S.honk();await until(()=>tr.wheels[0].x>7);engine(0);
 // evening: the boat comes home under the bridge
 look(-60,770,-220,330,2,[0,680],[-250,330],.5);glide(place,'dusk',1,2.5);S.toot();cap.mood='happy';place.bad={cap:blocks(plan.beams,'cap'),sol:blocks(plan.beams,'sol')};await glide(cap,'s',.97,2.6,t=>t);
 if(place.bad.cap){S.bonk();cap.mood='shock';cap.rock=.16;glide(cap,'rock',0,1.2);glide(cap,'fold',1.32,.5);chips(300,40,'#e2b071',12);await sayC('cap_bonk');cap.mood='sad';}else{cap.wave=1;S.toot();cap.mood='love';sayC('cap_yes');}
 await glide(cap,'s',1.75,2.6,t=>t*t);cap.wave=0;place.boat=null;await showPainting();}
// the winter bridge opens without a speech: people have been waiting in the snow
async function opening2(){const w=place.w=world(place.st,plan.beams);w.strong=true;place.cars=[];place.heat=false;TESTCAM();S.fan();S.crowd(1.6,.16);confetti(300,-140,50);const go=(k,o,v)=>{const L=LOAD[k],c=car(w,-1.7-L.ax[L.ax.length-1],L.ax,L.w,v),q={k,c,...o};place.cars.push(q);if(HUM[k])engine(HUM[k]);until(()=>c.wheels[0].x>8.4).then(()=>{place.cars=place.cars.filter(z=>z!==q);w.W=w.W.filter(z=>z!==c);});return c;};
 for(const[i,f]of place.folk.entries()){f.walk=.01;f.mood='happy';const v=120+i*22,o=every(dt=>{f.x+=v*dt;f.walk+=dt*v*.075;f.y=deckY(f.x);if(f.x>900)o();});}
 await wait(1);S.bell();go('scooter',{real:CROWD[1],mood:'laugh'},2.2);await wait(1.2);go('pigeon',{},1.5);await wait(1);const t=go('truck',{real:CROWD[8]},1.8);await until(()=>t.wheels[0].x>3);S.honk();seal.clap=1;await until(()=>t.wheels[0].x>7.4);engine(0);await wait(.5);}
async function second(){noDock();const f=el2('<div id="fade"></div>');await wait(.6);Object.assign(place,{two:1,snow:1,dusk:0,st:SB,boat:null,zone:null,bad:null,paint:null,w:null,extras:new Set(),cars:[],bits:[],folk:[{p:CROWD[3],x:-52,mood:'sad',dir:1},{p:CROWD[4],x:-112,mood:'sad',dir:1},{p:CROWD[7],x:668,mood:'sad',dir:-1}]});log.spent=0;log.tests=0;at=0;Object.assign(plan,{beams:new Map(),heat:null,road:null,ghost:null,wob:0,red:0});place.w=null;TESTCAM();snapCam();f.classList.add('off');later(.6,()=>f.remove());say('g_next');await wait(1.5);S.seal();seal.clap=1;await wait(1.6);seal.clap=0;
 await job();hour(9);await pretty();hour(10);await opening();await pay();}
async function slideRide(f){const o=every(dt=>{f.x+=170*dt;f.walk=(f.walk||0)+dt*12;f.y=deckY(f.x);if(f.x>=10){o();f.walk=0;S.whoosh();const t0=T,o2=every(()=>{const u=(T-t0)/1.1;if(u<1){const a=[10,-20],b=[70,30],c=[84,130],d=[176,236];const q=u<.5?[a,b,c,u*2]:[c,[98,226],d,u*2-1],s=q[3];f.x=(1-s)**2*q[0][0]+2*s*(1-s)*q[1][0]+s*s*q[2][0];f.y=(1-s)**2*q[0][1]+2*s*(1-s)*q[1][1]+s*s*q[2][1];f.armL=[-30,-130];f.armR=[30,-130];f.mood='laugh';}else{o2();splash(200,WL,30,1.4);S.splash(1.1);f.x=215;f.y=WL+58;f.swim=1;const o3=every(d2=>{f.x+=60*d2;f.y=WL+56+Math.sin(T*3)*5;f.armR=[30,-130+Math.sin(T*8)*10];if(f.x>700)o3();});}});}});}
async function showPainting(){place.folk=[sol];sol.done=0;sol.paint=1;look(520,860,-230,40,3,[575,800],[-240,30],.5);await wait(1.2);sol.paint=0;sol.done=1;S.pop();const bad=place.bad.sol;sol.mood=bad?'hmm':'love';const e=el2(`<div id="art"><canvas width="640" height="470"></canvas></div>`),c=$('canvas',e).getContext('2d');LW=3.4;c.lineJoin=c.lineCap='round';painting(c,0,0,640,490);LW=.085;if(!bad)S.good();else S.no();await sayS(bad?'sol_beams':'sol_yes');await wait(1.3);e.remove();}
function hearts(){return{cap:!place.bad.cap,sol:!place.bad.sol};}
async function pay(){look(-60,770,-220,330,3,[20,660],[-250,330],.5);const n=hours,h=place.two?null:hearts(),usdT=n*RATE;const d=dock(`<h2>${place.two?'Two bridges!':'Your day'}</h2><div class="pay">${h?`<div class="did">${['cap','sol'].map(id=>`<span><canvas data-f="${id}" width="124" height="124"></canvas><i>${h[id]?I.heart:I.grey}</i></span>`).join('')}</div>`:''}<p><i>${I.watch}</i><span>${n} hours</span></p><p><i>${I.coin}</i><span>$${RATE} an hour</span></p><hr><p class="tot"><span></span><span>$0</span></p><div class="two"><button class="big" data-ok aria-label="Done">${I.check}</button>${place.two?'':`<button class="big next" data-next aria-label="One more bridge"><i>${I.bridge}</i>+$${2*RATE}</button>`}</div></div>`);
 d.querySelectorAll('[data-f]').forEach(c=>{const x=c.getContext('2d');x.translate(62,72);x.scale(40,40);head(x,WHO2[c.dataset.f],h[c.dataset.f]?'happy':'ok',1,{turn:.1});});say(place.two?'g_pay2':'g_pay');const t=$('.tot span:last-child',d);for(let i=1;i<=n;i++){await wait(.18);S.coin();t.textContent='$'+i*RATE;}
 const b=$('[data-ok]',d),nx=$('[data-next]',d);b.classList.add('pulse');const got=await new Promise(z=>{b.onclick=()=>z(b);if(nx)nx.onclick=()=>z(nx);});if(got===nx){S.good();return second();}if(nx)nx.disabled=true;S.good();leave(usdT);if(parent===window){b.innerHTML=I.again;b.setAttribute('aria-label','Play again');await click(b);location.reload();}else{b.classList.remove('pulse');b.disabled=true;}}
// eight paid hours: each finished part of the work adds to them
async function job(){let first=true;for(;;){if(!first)say(plan.wob?'g_tri':plan.red?'g_steel':'g_crash');else if(!place.two)say('g_draw');await board(first);first=false;const ok=await test();hour(Math.min(5,2+log.tests));if(ok)break;}hour(6);await more();}
async function play(){await arrive();place.old=0;await wishes();hour(1);await deskModel();hour(2);await job();await pretty();hour(7);await opening();hour(HOURS);await pay();}
size();requestAnimationFrame(frame);play();
