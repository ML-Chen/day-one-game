// The day itself, told from top to bottom in play().
const $=(q,r=document)=>r.querySelector(q),ui={side:false,top:0,dockOn:false},layer=$('#layer'),dockEl=$('#dock');
const Q=new URLSearchParams(location.search),SPEED=+Q.get('speed')||1;
const HOURS=8,RATE=49;// median pay for this job in the US: about $49 an hour
const data={v:[60,1,1],a:[60,1,1],max:66,hit:[],real:[6,1,1]};
const log={guess:null,deck:null,missed:false,fixes:[]};
let waits=[],hots=[],bubs=[],frames=[];
const wait=s=>new Promise(r=>waits.push({at:T+s,r}));
const until=f=>new Promise(r=>waits.push({f,r}));
const safeIn=()=>{const p=getComputedStyle(probe);return{l:parseFloat(p.paddingLeft)||0,r:parseFloat(p.paddingRight)||0,t:parseFloat(p.paddingTop)||0,b:parseFloat(p.paddingBottom)||0};};
const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.append(probe);
function el2(html,parent=layer){const t=document.createElement('template');t.innerHTML=html.trim();const e=t.content.firstChild;parent.append(e);return e;}
function size(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;ui.side=W>H&&H<540;document.body.classList.toggle('side',ui.side);for(const f of frames)f.lay&&f.lay();}
addEventListener('resize',size);
function dock(html,pill=false){dockEl.hidden=false;ui.dockOn=true;ui.pill=pill;dockEl.classList.toggle('pill',pill);dockEl.style.animation='none';void dockEl.offsetWidth;dockEl.style.animation='';dockEl.innerHTML=html;return dockEl;}
function noDock(){dockEl.hidden=true;ui.dockOn=false;dockEl.innerHTML='';}
const click=e=>new Promise(r=>e.addEventListener('click',()=>r(e),{once:true}));
const pics=(list,cls='')=>`<div class="pics">${list.map(([k,label,ic])=>`<button class="pic ${cls}" data-k="${k}" aria-label="${label}">${ic}</button>`).join('')}</div>`;
const pickOne=root=>new Promise(r=>root.querySelectorAll('[data-k]').forEach(b=>b.addEventListener('click',()=>{S.tap();r(b);})));
const flash=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c);};
// a see-through button that follows something drawn on the canvas
function hot(label,rect,fn){const e=el2(`<button class="hot" aria-label="${label}"></button>`);const h={e,rect};hots.push(h);e.onclick=()=>fn(h);h.off=()=>{e.remove();hots=hots.filter(q=>q!==h);};return h;}
function bubble(at,...ics){const e=el2(`<div class="bub">${ics.map(i=>`<div>${i}</div>`).join('')}</div>`);const b={e,at};bubs.push(b);S.pop();b.off=()=>{e.remove();bubs=bubs.filter(q=>q!==b);};place(b);return b;}
function place(b){const[x,y]=toScreen(...b.at()),w=b.e.offsetWidth,h=b.e.offsetHeight,s=safe();b.e.style.transform=`translate(${clamp(x-w/2,s.x+6,s.x+s.w-w-6)}px,${clamp(y-h-18,6,H-h-20)}px)`;}
// ---------- loop
let last=0,stage='shop';
function frame(ms){requestAnimationFrame(frame);const raw=Math.min(.05,(ms-last)/1000||0);last=ms;tickAll(paused?0:raw*SPEED);}
function tickAll(dt){T+=dt;for(const w of waits.slice())if(w.f?w.f():T>=w.at){waits.splice(waits.indexOf(w),1);w.r();}
 data.a=data.a.map((v,i)=>lerp(v,data.v[i],1-Math.exp(-dt*5)));data.max=lerp(data.max,Math.max(...data.v)*1.1,1-Math.exp(-dt*5));
 if(stage==='shop'){updShop(dt);if(!$('#app'))drawShop();}else if(stage==='meet'){meet.at+=dt;if(meet.wob>0)meet.wob=Math.max(0,meet.wob-dt);if(!$('#call'))drawMeet(T);}
 for(const f of frames)f(dt);
 for(const h of hots){const[x,y,w,ht]=h.rect();h.e.style.width=w+'px';h.e.style.height=ht+'px';h.e.style.transform=`translate(${x}px,${y}px)`;}for(const b of bubs)place(b);}
const sayBo=id=>say(id,d=>{shop.bo.talk=T+d;});
const boHead=()=>[shop.bo.x,-205];
// ---------- 1. the shop
const people=id=>shop.line.find(q=>q.p.id===id);
async function arrive(){resetLine(14,1);shop.front={p:byId('madame'),x:ST.taste,w:0,mood:'hmm',dir:1};shop.bo.x=shop.bo.to=ST.taste+132;shop.bo.face=-1;look(-760,1090,-620,3,[-60,1010]);snapCam();
 const s=el2(`<div id="start"><h1>Consultant</h1><button class="big pulse" aria-label="Start">${I.play}</button></div>`);const b=$('button',s);await click(b);S.good();s.remove();
 look(-760,420,-460,1.4,[-620,60]);await wait(1.7);look(ST.taste-170,980,-350,1.8,[400,960]);await wait(1.5);
 shop.bo.face=-1;shop.bo.cheer=1;shop.bo.mood='shock';let u=bubble(boHead,I.cone,LINEPIC);await sayBo('bo_hi');u.off();shop.bo.cheer=0;shop.bo.mood='mad';shop.bo.face=1;shop.bo.point=2;shop.freezer.shake=1.6;S.door();u=bubble(boHead,I.freezer);await sayBo('bo_blame');u.off();shop.bo.point=0;shop.bo.face=-1;shop.bo.mood='ok';}
async function guess(){look(ST.taste-60,960,-370,3.2,[285,960]);const d=dock(`<h2>What makes the line slow?</h2>${pics([['spoon','Tasting spoons',I.spoon],['freezer','Freezer',I.freezer],['till','Paying',I.till]])}`);say('n_guess');const b=await pickOne(d);log.guess=b.dataset.k;b.classList.add('on');shop.bo.mood=log.guess==='freezer'?'happy':'hmm';if(log.guess==='freezer')shop.bo.cheer=1;await wait(.9);shop.bo.cheer=0;shop.bo.mood='ok';noDock();}
async function ask(){look(-150,ST.taste+90,-300,3.2,[-10,400]);dock('<h2>Ask the line</h2>',true);say('n_ask');shop.fast=true;
 const who=[['kid',[PARTY]],['suit',[BEARD]],['gran',[I.spoon,FOUR]]];const mood={kid:'happy',suit:'sad',gran:'bored'};let left=who.length,busy=false;
 for(const[id,ics]of who){const q=people(id);q.mark=1;q.hot=hot('Ask',()=>{const[x,y]=toScreen(q.x,-215*(q.p.h||1)),z=shop.cam.z;return[x-37*z,y,74*z,225*z*(q.p.h||1)];},async h=>{if(busy)return;busy=true;S.tap();h.off();q.mark=0;const old=q.mood;q.mood=mood[id];if(id==='suit')shop.beard=.22;const u=bubble(()=>[q.x,-190*(q.p.h||1)],...ics);await say(id,d=>q.talk=T+d);await wait(.35);u.off();q.mood=old;left--;busy=false;});}
 await until(()=>!left);await wait(.2);noDock();}
const blocks=(col,n=0)=>`<span class="blk">${Array.from({length:6},(_,i)=>`<b style="--c:${col};--f:${clamp(n-i,0,1)}"></b>`).join('')}</span>`;
const PCOL={spoon:'#ff6b57',freezer:'#4fa8e0',till:'#ffb52e'};
const padRow=(k,n,tag='div')=>`<${tag} class="row" ${tag==='button'?`data-k="${k}" aria-label="${{spoon:'Tasting',freezer:'Freezer',till:'Paying'}[k]} ${n} minutes"`:`data-r="${k}"`}><i>${I[k]}</i>${blocks(PCOL[k],n)}<s>${n||''}</s></${tag}>`;
async function measure(){look(ST.taste-190,ST.taste+215,-300,3.2,[180,540]);
 const d=dock(`<h2>Time each step</h2><div class="timer"><button class="sw" aria-label="Stopwatch"><div class="face">${WATCH}</div><div class="hand"></div><div class="btn pulse">${I.play}</div></button><div class="pad">${STEP.map(k=>padRow(k,0)).join('')}</div></div>`);say('n_time');
 const sw=$('.sw',d),btn=$('.btn',d),hand=$('.hand',d);let from=0;
 const upd=(k,n)=>{const r=$(`[data-r=${k}]`,d);r.querySelectorAll('.blk b').forEach((b,i)=>b.style.setProperty('--f',clamp(n-i,0,1)));$('s',r).textContent=Math.floor(n+.01)||'';hand.style.transform=`rotate(${n*360}deg)`;shop.min=from+n;};
 for(const k of STEP){d.querySelectorAll('.row').forEach(r=>r.classList.toggle('hi',r.dataset.r===k));if(k==='freezer')look(ST.scoop-90,985,-345,3.2,[455,965]);if(k==='till')look(ST.scoop-60,ST.pay+190,-300,3.2,[520,850]);
  btn.innerHTML=I.play;btn.classList.add('pulse');await click(sw);S.click();btn.innerHTML=I.stop;btn.classList.remove('pulse');let done=false;const early=()=>{if(!done){S.no();flash(sw,'no');}};sw.addEventListener('click',early);
  await STEPS[k](n=>{const o=Math.floor(shop.min);upd(k,n);if(Math.floor(shop.min)!==o)S.tick();});done=true;sw.removeEventListener('click',early);btn.classList.add('pulse');S.pop();await click(sw);S.click();from=shop.min;await wait(.25);}
 btn.classList.remove('pulse');d.querySelectorAll('.row').forEach(r=>r.classList.remove('hi'));}
async function clock(up,a,b,dur,f){const t0=T;while(T-t0<dur){up(lerp(a,b,(T-t0)/dur));f&&f((T-t0)/dur);await wait(0);}up(b);}
const TASTES=['love','sour','happy','yuck','shock','cry'];
const STEPS={
 async spoon(up){const f=shop.front,b=shop.bo;for(let i=0;i<6;i++){b.prop=spoonProp(FLAV[i]);b.face=-1;b.pull=1;f.mood='hmm';f.prop=null;f.armR=null;await clock(up,i,i+.4,.42);b.prop=null;b.pull=0;f.prop=spoonProp(FLAV[i]);f.armR=[17,-104];S.yum();f.mood=TASTES[i];await clock(up,i+.4,i+1,.78,()=>{shop.beard=lerp(shop.beard,(i+1)/6,.06);});if(i===2)people('kid').mood='asleep';if(i===3)people('gran').mood='asleep';}
  f.prop=null;f.armR=null;f.mood='cool';const u=bubble(()=>[f.x,-215],I.coneVan);await say('vanilla',d=>f.talk=T+d);u.off();},
 async freezer(up){const f=shop.front,b=shop.bo;f.tx=ST.scoop;b.to=806;b.face=1;await clock(up,0,.35,.95);shop.freezer.open=.62;S.door();b.pull=1;await clock(up,.35,.7,.9);b.pull=0;b.prop=coneProp();b.to=ST.scoop+110;shop.freezer.open=0;await clock(up,.7,1,.9);b.face=-1;b.prop=null;f.prop=coneProp();f.armR=[30,-88];f.mood='love';S.good();},
 async till(up){const f=shop.front,b=shop.bo;f.tx=ST.pay-24;b.to=ST.pay+72;await clock(up,0,.5,.9);b.face=-1;shop.till=1;S.till();await clock(up,.5,1,.9,q=>shop.till=1-q);shop.till=0;f.mood='happy';}};
async function slowest(){const d=dock(`<h2>Which took longest?</h2><div class="pad">${STEP.map((k,i)=>padRow(k,data.real[i],'button')).join('')}</div>`);say('n_slowest');look(ST.taste-40,970,-340,3.2,[330,860]);
 const f=shop.front;shop.leaving.push({p:f.p,x:f.x,w:0,dir:1,mood:'love',prop:f.prop});shop.front=null;shop.bo.to=ST.taste+190;
 await new Promise(r=>d.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.k==='spoon'){b.classList.add('hi');S.good();r();}else{S.no();flash(b,'no');}}));
 shop.bo.face=-1;shop.bo.mood='shock';shop.bo.cheer=1;if(log.guess==='spoon'){const u=bubble(boHead,I.spoon);await sayBo('bo_spoons');u.off();}else{const u=bubble(boHead,I.freezer,HEART);await sayBo('bo_not');u.off();}shop.bo.cheer=0;shop.bo.mood='ok';noDock();}
// ---------- 2. the slide app
const slideCanvas=(box,get)=>{const c=document.createElement('canvas');box.append(c);const g=c.getContext('2d');const f=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w)return;const q=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(w*q)){c.width=Math.round(w*q);c.height=Math.round(h*q);}g.setTransform(c.width/SW,0,0,c.height/SH,0,0);get(g);};frames.push(f);f.off=()=>{frames=frames.filter(x=>x!==f);};return f;};
const SETS=[['navy','arcade','crayon','trailer'],['comic','news','karaoke','nature']];
const deckName={navy:'Serious blue',arcade:'Arcade',crayon:'Crayon',trailer:'Movie trailer',comic:'Comic book',news:'Newspaper',karaoke:'Karaoke',nature:'Nature film'};
async function slides(){noDock();data.v=[60,1,1];data.a=[60,1,1];data.max=66;
 const app=el2(`<div id="app"><header><canvas width="112" height="112"></canvas><b>HonkDeck</b></header><div class="body"></div><footer></footer></div>`),body=$('.body',app),foot=$('footer',app),hg=$('header canvas',app).getContext('2d');const G={honk:0,walk:0,blush:0};
 const logo=dt=>{G.honk=Math.max(0,G.honk-dt*3);hg.setTransform(1,0,0,1,0,0);hg.clearRect(0,0,112,112);hg.translate(50,66);hg.scale(34,34);goose(hg,T,G);};frames.push(logo);const honk=()=>{G.honk=1;S.honk();};
 // it thinks for a moment
 const l=el2(`<div class="load"><canvas width="660" height="380"></canvas><div class="bar"><i></i></div></div>`,body),lc=$('canvas',l).getContext('2d'),bar=$('.bar i',l);honk();let p=0;const lf=dt=>{p=Math.min(1,p+dt/2.3);bar.style.width=p*100+'%';lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,660,380);lc.save();lc.translate(330,215);lc.scale(78,78);goose(lc,T,{walk:1,honk:Math.abs(Math.sin(T*6))>.8?1:0});lc.restore();for(let i=0;i<3;i++){const u=(T*.7+i/3)%1;lc.globalAlpha=Math.sin(u*Math.PI);lc.save();lc.translate(500+u*120,130-i*34-u*20);lc.rotate(u*2);lc.fillStyle=DECKS[SETS[0][i]].swatch;lc.strokeStyle=K;lc.lineWidth=6;lc.beginPath();lc.roundRect(-32,-19,64,38,6);lc.fill();lc.stroke();lc.restore();lc.globalAlpha=1;}};frames.push(lf);await until(()=>p>=1);frames=frames.filter(x=>x!==lf);l.remove();honk();
 say('n_pick');let set=0,pick=null;
 while(!pick){// grid
  foot.innerHTML=`<button class="big white" data-a="mix" aria-label="More styles">${I.dice}</button>`;const cells=[];
  const fill=()=>{cells.forEach(c=>{c.f.off();c.e.remove();});cells.length=0;SETS[set].forEach((id,i)=>{const e=el2(`<button class="thumb in" data-deck="${id}" aria-label="${deckName[id]}" style="animation-delay:${i*.07}s"></button>`,body);const t0=T+i*.45;let n=0;const f=slideCanvas(e,g=>{const u=T-t0+1.2;const s=Math.floor(u/3.6)%2;drawDeck(g,id,u<3.6?null:1-s,s,u%3.6,{...data,hit:[]});});cells.push({e,f});});lay();};
  const lay=()=>{const w=body.clientWidth,h=body.clientHeight,g=12;let best=null;for(const c of[1,2,4]){const r=4/c,tw=Math.min((w-g*(c-1))/c,((h-6-g*(r-1))/r)*16/9);if(!best||tw>best.tw)best={c,r,tw};}const th=best.tw*9/16,ox=(w-best.c*best.tw-(best.c-1)*g)/2,oy=Math.max(0,(h-best.r*th-(best.r-1)*g)/2);cells.forEach((q,i)=>{Object.assign(q.e.style,{left:ox+(i%best.c)*(best.tw+g)+'px',top:oy+Math.floor(i/best.c)*(th+g)+'px',width:best.tw+'px',height:th+'px'});});};
  const lf2=()=>{};lf2.lay=lay;frames.push(lf2);fill();
  const got=await new Promise(r=>{app.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='mix'){honk();set=1-set;fill();}else if(b.dataset.deck)r(b.dataset.deck);};});
  app.onclick=null;cells.forEach(c=>{c.f.off();c.e.remove();});frames=frames.filter(x=>x!==lf2);JINGLE[got]();
  // big look, slides turning by themselves
  const v=viewer(body,got,{auto:true});foot.innerHTML=`<button class="big white" data-a="back" aria-label="Back">${I.grid}</button><button class="big pulse" data-a="ok" aria-label="Use this one">${TICK}</button>`;
  const a=await new Promise(r=>{foot.onclick=e=>{const b=e.target.closest('button');if(b)r(b.dataset.a);};});foot.onclick=null;S.tap();
  if(a==='ok'){pick=got;v.off();}else v.off();}
 log.deck=meet.deck=pick;
 await check(app,body,foot,pick,G,honk);
 frames=frames.filter(x=>x!==logo);app.remove();}
function viewer(body,id,o={}){const box=el2('<div class="bigs"></div>',body),v={i:0,fr:null,at:0,hit:null,seen:new Set([0])};const d=o.data||data;const f=slideCanvas(box,g=>drawDeck(g,id,v.fr,v.i,v.at,d));const step=dt=>{v.at+=dt;if(o.auto&&v.at>3.3)v.go((v.i+1)%3);};frames.push(step);
 v.go=i=>{if(i===v.i)return;v.fr=v.i;v.i=i;v.at=0;v.seen.add(i);o.onGo&&o.onGo();};v.box=box;
 const lay=()=>{const w=body.clientWidth,h=body.clientHeight,r=o.room||{w:0,h:0},side=ui.side||w>h*1.75;const aw=w-(side?r.w:0),ah=h-8-(side?0:r.h);const bw=Math.min(aw,ah*16/9),bh=bw*9/16;Object.assign(box.style,{width:bw+'px',height:bh+'px',left:(aw-bw)/2+'px',top:(ah-bh)/2+'px'});v.r=[(aw-bw)/2,(ah-bh)/2,bw,bh];v.side=side;o.onLay&&o.onLay(v);};step.lay=lay;lay();v.lay=lay;v.off=()=>{f.off();frames=frames.filter(x=>x!==step);box.remove();};return v;}
const TICK=I.check;
// ---------- 3. check before you send
async function check(app,body,foot,id,G,honk){foot.innerHTML='';say('n_check');
 const title=$('header b',app);title.textContent='Check it first';
 const pad=el2(`<div class="padbox"><div class="pad">${STEP.map((k,i)=>padRow(k,data.real[i])).join('')}</div></div>`,body);
 const prev=el2(`<button class="nav" aria-label="Previous slide" style="transform:scaleX(-1)">${ARROW}</button>`,body),next=el2(`<button class="nav" aria-label="Next slide">${ARROW}</button>`,body);
 const v=viewer(body,id,{room:{w:300,h:250},onLay(v){const[x,y,w,h]=v.r;if(v.side){Object.assign(pad.style,{left:body.clientWidth-288+'px',width:'288px',top:Math.max(0,(body.clientHeight-pad.offsetHeight)/2)+'px'});prev.style.left=x+8+'px';next.style.left=x+w-62+'px';prev.style.top=next.style.top=Math.min(body.clientHeight-62,y+h-62)+'px';}else{const pw=Math.min(w,460);Object.assign(pad.style,{width:pw+'px',left:(body.clientWidth-pw)/2+'px',top:y+h+(v.r[2]>500?18:76)+'px'});const big=w>500;prev.style.left=(big?x+10:x+w/2-74)+'px';next.style.left=(big?x+w-64:x+w/2+20)+'px';prev.style.top=next.style.top=(big?y+h/2-27:y+h+12)+'px';}},onGo(){prev.hidden=v.i===0;next.hidden=v.i===2;if(v.seen.size===3&&!foot.children.length)send();}});
 prev.hidden=true;next.classList.add('pulse');prev.onclick=()=>{S.tap();v.go(v.i-1);};next.onclick=()=>{S.tap();next.classList.remove('pulse');v.go(v.i+1);};v.lay();
 let out;const sent=new Promise(r=>out=r);function send(){const b=el2(`<button class="big" aria-label="Send">Send ${ARROW}</button>`,foot);b.onclick=()=>{S.whoosh();out();};}
 const hs=[0,1,2].map(i=>hot(`Number ${i+1}`,()=>{const q=data.hit[i],r=v.box.getBoundingClientRect(),z=r.width/SW;return v.i===1&&v.at>.9&&q?[r.left+q.x*z,r.top+q.y*z,q.w*z,q.h*z]:[-999,0,10,10];},async()=>{if(data.v[i]!==data.real[i]){data.v[i]=data.real[i];honk();G.blush=1;log.caught=true;S.good();say('n_fix');mark(i);title.textContent='Good catch!';if(!foot.children.length){v.seen.add(2);send();}foot.firstChild.classList.add('pulse');}else{S.pop();mark(i);}}));
 const mark=i=>{const q=data.hit[i],z=v.r[2]/SW;const e=el2(`<div class="tick">${I.check}</div>`,body);Object.assign(e.style,{left:v.r[0]+(q.x+q.w)*z-20+'px',top:v.r[1]+(data.v[i]===6?.42*SH:q.y+q.h*.2)*z+'px'});setTimeout(()=>e.remove(),900/SPEED);};
 await sent;log.missed=data.v[0]!==6;hs.forEach(h=>h.off());v.off();}
// ---------- 4. the meeting
const RX={// boss, coworker, coworker, client
 navy:[['love','asleep','bored','asleep'],'vera','bo'],arcade:[['horror','love','laugh','love'],'vera','bo'],crayon:[['horror','happy','happy','love'],'vera','bo'],trailer:[['cry','shock','love','horror'],'bo','vera'],
 comic:[['mad','laugh','love','cool'],'vera','bo'],news:[['happy','hmm','bored','shock'],'bo','vera'],nature:[['calm','asleep','cry','cry'],'vera','bo'],karaoke:[['sing','laugh','sing','horror'],'vera','bo']};
const mp=meet.p,sayM=(k,id)=>say(id,d=>{mp[k].talk=T+d;});
const mood=(k,m,hop)=>{mp[k].mood=m;mp[k].hop=hop?1:0;};
const bubM=(k,b)=>{mp[k].bub=b;mp[k].bubAt=T;if(b)S.pop();};
async function cards(title,list){const L=()=>{const[x,y,w,h]=meetLay().slide;const e=$('#cards');if(e)Object.assign(e.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});};const e=el2(`<div id="cards"><h2>${title}</h2>${pics(list,'wide')}</div>`);const f=()=>{};f.lay=L;frames.push(f);L();const done=()=>{e.remove();frames=frames.filter(x=>x!==f);};return{e,done};}
async function fixNumber(){// the client spotted it
 mood('bo','shock');bubM('bo','soup');await sayM('bo','bo_60');mood('dev','laugh');mood('lou','laugh');mood('bo','laugh');mood('vera','ok');bubM('vera','pen');await sayM('vera','vera_60');
 await new Promise(r=>{const h=hot('Fix the number',()=>{const[x,y,w]=meetLay().slide,z=w/SW,q=data.hit[0]||{x:60,y:60,w:200,h:120};return[x+q.x*z,y+q.y*z,q.w*z,q.h*z];},()=>{h.off();r();});h.e.classList.add('pulse');h.e.style.boxShadow='0 0 0 6px #ffb52e';h.e.style.animation='none';});
 data.v[0]=6;S.good();bubM('vera',null);bubM('bo',null);await wait(.8);}
async function meeting(){stage='none';cx.setTransform(D,0,0,D,0,0);cx.fillStyle='#2a1d4a';cx.fillRect(0,0,W,H);
 const c=el2(`<div id="call"><div class="who">${['vera','dev','bo'].map(k=>`<canvas data-w="${k}" width="240" height="240"></canvas>`).join('')}</div><button class="big pulse" aria-label="Join the call">${I.cam}</button></div>`);const cf=()=>c.querySelectorAll('canvas').forEach(q=>{const g=q.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff6e4';g.fillRect(0,0,240,240);g.translate(120,122);g.scale(62,62);bust(g,WHO[q.dataset.w],'ok',T,{});});frames.push(cf);S.ring();const rg=setInterval(()=>S.ring(),2100);await click($('button',c));clearInterval(rg);S.good();frames=frames.filter(x=>x!==cf);c.remove();
 stage='meet';Object.assign(meet,{share:false,to:0,fr:null,at:0,muted:true,chat:false,cat:null,junk:'',hands:0});for(const k in mp)Object.assign(mp[k],{mood:'ok',hop:0,bub:null,talk:0,ly:W/H<1.02?-.8:0});
 let i=0;for(const k of['vera','bo','dev','lou']){meet.in[k]=T+i*.28;i++;}for(let j=0;j<4;j++){S.pop();await wait(.28);}
 mood('vera','happy');await sayM('vera','vera_hello');mood('vera','ok');
 // somebody is on mute
 meet.chat=true;for(const k of['vera','dev','bo'])mood(k,'hmm');await new Promise(r=>{const h=hot('Tell Lou: you are muted',()=>meetLay().lou,()=>{h.off();r();});});
 S.click();meet.muted=false;meet.chat=false;mood('lou','shock');await sayM('lou','lou_on');for(const k in mp)mood(k,'laugh');await wait(.9);for(const k in mp)mood(k,'ok');
 // slide one: what do they make of the style?
 meet.share=true;meet.at=0;JINGLE[meet.deck]();await wait(1.3);const[m,a,b]=RX[meet.deck];['vera','dev','lou','bo'].forEach((k,j)=>mood(k,m[j],m[j]==='love'));if(m[3]==='asleep')S.snore();
 await sayM(a,`${a}_${meet.deck}`);await wait(.25);if(b==='bo'&&m[3]==='asleep')mood('bo','shock');await sayM(b,`${b}_${meet.deck}`);await wait(.5);
 for(const k in mp)mood(k,'ok');
 // slide two: the numbers
 show(1);await wait(TR[DECKS[meet.deck].trans]+.9);
 if(log.missed)await fixNumber();mood('bo','shock');mood('vera','happy');bubM('bo','spoon');await sayM('bo','bo_6');bubM('bo',null);mood('bo','ok');mood('vera','ok');
 // Kevin
 meet.cat={x:-1.5,walk:1,e:'open',dir:1};S.meow();mood('dev','horror');let shoo=false;const keys='jjjjkkkk;;;;hhhhgggg',h=hot('Kevin the cat',()=>meetLay().dev,()=>{shoo=true;h.off();});let kt=0,n=0;
 const kf=dt=>{const q=meet.cat;if(!q)return;if(!shoo){q.x+=dt*.55*q.dir;if(q.x>.55)q.dir=-1;if(q.x<-.55&&q.dir<0)q.dir=1;kt-=dt;if(kt<0&&q.x>-1){kt=.11;meet.junk+=keys[n++%20];S.keys();if(n%14===0){show((meet.to+1)%3);meet.wob=.6;}}}else if(q.leave){q.x+=dt*1.5*q.dir;}};frames.push(kf);
 for(const k of['vera','bo'])mood(k,'shock');mood('lou','laugh');await until(()=>shoo);
 const q=meet.cat;q.walk=0;q.e='shut';q.love=1;S.purr();for(const k of['vera','lou','bo'])mood(k,'love');await wait(1.2);q.love=0;q.e='open';q.walk=1;q.leave=1;q.dir=1;mood('dev','laugh');await sayM('dev','dev_kevin');frames=frames.filter(x=>x!==kf);meet.cat=null;while(meet.junk){meet.junk=meet.junk.slice(0,-3);await wait(.03);}for(const k in mp)mood(k,'ok');if(meet.to!==1)show(1);
 // question one
 mood('vera','hmm');await sayM('vera','vera_how');const c1=await cards('How do you know?',[['dice','I guessed',I.dice],['watch','I timed it',I.watch],['cat','The cat told me',KEVIN]]);
 for(;;){const b1=await pickOne(c1.e);const k=b1.dataset.k;if(k==='watch'){b1.classList.add('on');S.good();mood('vera','love');mood('bo','happy');await sayM('vera','vera_watch');break;}S.no();flash(b1,'no');b1.classList.add('off');mood('vera','mad');mood('lou','laugh');if(k==='cat')mood('dev','shock');await sayM('vera',`vera_${k}`);mood('vera','hmm');mood('dev','ok');mood('lou','ok');}
 c1.done();for(const k in mp)mood(k,'ok');show(2);await wait(1.9);await advice();}
const FIX=[['giant','Buy a giant freezer',I.giant],['tray','Bring tastes to the line',I.tray],['nospoon','No more tasting',I.nospoon]];
async function advice(){mood('bo','hmm');await sayM('bo','bo_what');const left=FIX.filter(f=>!log.fixes.includes(f[0]));const c2=await cards('What should Bo do?',left);const b=await pickOne(c2.e),k=b.dataset.k;b.classList.add('on');log.fixes.push(k);
 const R={tray:['love','love',1],giant:['love','hmm',1],nospoon:['sad','hmm',0]}[k];mood('bo',R[0],R[2]);await sayM('bo','bo_'+k);mood('vera',R[1]);await sayM('vera','vera_'+k);c2.done();
 // everybody agrees
 if(k!=='nospoon'){meet.hands=1;for(const q in mp)mood(q,'happy',1);S.good();await wait(1.3);meet.hands=0;}else await wait(.5);for(const q in mp)mood(q,'ok');}
// ---------- 5. a week later
async function later(){const k=log.fixes[log.fixes.length-1];const w=el2('<div id="week">One week later</div>');say('n_week');await wait(.5);stage='shop';shop.beard=0;shop.fix=k;shop.leaving=[];shop.min=0;shop.helper=null;shop.front=null;shop.fast=false;const b=shop.bo;b.prop=null;b.cheer=0;b.point=0;b.face=-1;
 if(k==='tray'){resetLine(3,1);shop.line.forEach(q=>q.mood='love');shop.helper={p:byId('cool'),x:-40,v:70,w:0};shop.front={p:byId('madame'),x:ST.taste,w:0,mood:'love',dir:1,prop:coneProp(),armR:[30,-88]};b.x=b.to=ST.taste+132;b.mood='love';b.cheer=1;look(-140,1010,-400,3.2,[0,640]);}
 else if(k==='giant'){resetLine(20,1);shop.line.forEach((q,i)=>q.mood=i%3?'mad':'asleep');shop.front={p:byId('madame'),x:ST.taste,w:0,mood:'hmm',dir:1,prop:spoonProp(FLAV[1]),armR:[17,-104]};b.x=b.to=560;b.mood='sour';look(-330,1060,-420,3.2,[190,1040]);shop.beard=1;}
 else{resetLine(0);b.x=b.to=ST.taste+132;b.mood='sad';look(-240,1010,-400,3.2,[-170,600]);let n=0;shop.leaving=[1,3,6,9,2,11].map((i,j)=>({p:CROWD[i],x:470-j*112,w:j,dir:-1,v:62,mood:j%2?'mad':'yuck'}));}
 snapCam();await wait(1.1);w.remove();let run=true;
 if(k==='tray')(async()=>{let i=5;while(run){await wait(1.3);if(!run)break;const f=shop.front;if(f){shop.leaving.push({p:f.p,x:f.x,w:0,dir:1,mood:'love',prop:f.prop});S.till();}const q=shop.line.shift();shop.front={p:q.p,x:q.x,tx:ST.taste,w:0,mood:'love',dir:1,prop:coneProp(FLAV[i%6]),armR:[30,-88]};const p=CROWD[i++%CROWD.length];if(p.id!=='cool')shop.line.push({p,x:-420,w:0,mood:'happy'});else shop.line.push({p:CROWD[i++%CROWD.length],x:-420,w:0,mood:'happy'});}})();
 const end={tray:['bo_good',[I.cone,HEART]],giant:['bo_longer',[I.sadfreezer]],nospoon:['bo_gone',[I.spoon,HEARTB]]}[k];const u=bubble(boHead,...end[1]);await sayBo(end[0]);await wait(k==='tray'?1:.6);u.off();
 if(k!=='tray'){const now=k==='giant'?8:2;const d=dock(`<h2>${k==='giant'?'Still slow':'Fast, but sad'}</h2><div class="mins" style="margin-bottom:14px"><i>${I.watch}</i>${now}<small>min</small></div><button class="big pulse" aria-label="Try another idea">${I.again}</button>`);S.bad();say('n_retry');await click($('button',d));S.tap();run=false;noDock();
  stage='meet';meet.share=true;meet.fr=null;meet.to=2;meet.at=0;data.hit=[];await wait(.4);await advice();return later();}
 S.good();const d=dock(`<h2>Every cone</h2><div class="mins" style="margin-bottom:14px"><i>${I.watch}</i><span class="was">8</span><i style="width:44px">${ARROW}</i><span>2</span><small>min</small></div><button class="big pulse" aria-label="Get paid">${I.check}</button>`);await click($('button',d));await pay();run=false;}
async function pay(){hour(HOURS);const usd=HOURS*RATE;S.coin();const d=dock(`<h2>A good day</h2><div class="pay"><div class="did">${['eye','ask','watch','slides','hands'].map(k=>`<i>${I[k]}</i>`).join('')}</div><p><i>${I.watch}</i><span>${HOURS} hours</span></p><p><i>${I.coin}</i><span>$${RATE} an hour</span></p><hr><p class="tot"><span></span><span>$0</span></p><button class="big" aria-label="Done">${I.check}</button></div>`);say('n_pay');const t=$('.tot span:last-child',d);for(let i=1;i<=HOURS;i++){await wait(.2);S.coin();t.textContent='$'+i*RATE;const q=d.querySelectorAll('.did i')[i-1];if(q)q.classList.add('on');}puffs(shop.bo.x,-220,FLAV,26);shop.bo.cheer=1;shop.bo.mood='love';
 const b=$('button',d);b.classList.add('pulse');await click(b);S.good();leave(usd);
 if(parent===window){b.innerHTML=I.again;b.setAttribute('aria-label','Play again');await click(b);location.reload();}else{b.classList.remove('pulse');b.disabled=true;}}
// ---------- little pictures used once
const LINEPIC=svg('<circle cx="11" cy="24" r="6" fill="#ffb52e"/><path d="M3 50c0-22 16-22 16 0Z" fill="#ffb52e"/><circle cx="31" cy="24" r="6" fill="#4fa8e0"/><path d="M23 50c0-22 16-22 16 0Z" fill="#4fa8e0"/><circle cx="52" cy="24" r="6" fill="#ff6b57"/><path d="M44 50c0-22 16-22 16 0Z" fill="#ff6b57"/>');
const PARTY=svg('<path d="M10 36h44v20H10Z" fill="#ff9bb0"/><path d="M10 40c5 8 9 8 14 0 5 8 11 8 16 0 5 8 9 8 14 0" fill="#fff"/><path d="M5 56h54"/><path d="M28 14h11l-6 8c8-1 9 11 0 11-4 0-6-2-6-4" stroke="#33214f" stroke-width="4.500"/>');
const BEARD=svg('<path d="M12 22c0 50 40 50 40 0-6 6-9 6-13 5-4 5-10 5-14 0-4 1-7 1-13-5Z" fill="#7a4a2c"/><path d="M26 34c4 4 8 4 12 0" stroke="#fff6e4"/><path d="M22 44l2 8M32 47v10M42 44l-2 8" stroke-width="2.600"/>');
const FOUR=svg('<circle cx="19" cy="20" r="9" fill="#ff9bb0"/><circle cx="45" cy="20" r="9" fill="#b7e08a"/><circle cx="19" cy="45" r="9" fill="#7cc7e8"/><circle cx="45" cy="45" r="9" fill="#ffd34d"/>');
const HEART=svg('<path d="M32 55C2 35 9 12 23 12c6 0 9 5 9 9 0-4 3-9 9-9 14 0 21 23-9 43Z" fill="#ff5f7a"/>');
const HEARTB=svg('<path d="M32 55C2 35 9 12 23 12c6 0 9 5 9 9 0-4 3-9 9-9 14 0 21 23-9 43Z" fill="#c9c2d6"/><path d="M33 20l-7 11 11 5-7 12"/>');
I.soup=svg('<path d="M8 32h48c0 30-48 30-48 0Z" fill="#fff"/><ellipse cx="32" cy="32" rx="24" ry="7" fill="#ff9bb0"/><path d="M40 30 50 7l7 4-9 20" fill="#eab066"/><path d="M20 20c-4-5 3-7 0-12M30 19c-4-5 3-7 0-12"/>');
const ARROW=svg('<path d="M10 32h40M34 14l18 18-18 18" stroke-width="8"/>');
const KEVIN=svg('<path d="M10 8l12 10h20L54 8v28c0 28-44 28-44 0Z" fill="#2f2938"/><path d="M32 20c4 14 16 12 12 24-6 12-18 12-24 0-4-12 8-10 12-24Z" fill="#fff" stroke="none"/><circle cx="21" cy="32" r="5" fill="#ffe08a"/><circle cx="43" cy="32" r="5" fill="#ffe08a"/><path d="M21 30v4M43 30v4" stroke-width="3"/><path d="M29 41h6l-3 3Z" fill="#ff7f86" stroke-width="2"/><path d="M27 48c3 3 5 1 5-2 0 3 2 5 5 2" stroke-width="2.600"/>');
const WATCH='<svg viewBox="0 0 118 132" fill="none" stroke="#33214f" stroke-width="5" stroke-linecap="round" aria-hidden="true"><path d="M49 6h20M59 6v16M97 32l8-8" stroke-width="8"/><circle cx="59" cy="75" r="52" fill="#fff"/><path d="M59 29v7M59 114v7M13 75h7M98 75h7M27 43l4 4M87 103l4 4M27 107l4-4M87 47l4-4" stroke-width="4"/></svg>';
// eight paid hours: each finished part of the day adds to them
async function play(){await arrive();await guess();hour(1);await ask();hour(2);await measure();hour(3);await slowest();hour(4);await slides();hour(5);await meeting();hour(7);await later();}
size();requestAnimationFrame(frame);
document.fonts.ready.then(()=>{});Promise.all(Object.values(F).map(f=>document.fonts.load(`40px ${f}`,'A1')));
for(const k of Object.keys(I))if(I[k])pic(k);
play();
