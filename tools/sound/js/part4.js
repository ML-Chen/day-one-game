
/* ------------------------------------------------------------------ the mixer ------------------------------------------------------------------ */
let C=null,out,duckG,quietG;const bus={};let vol={music:.8,effects:.8,voices:.9};try{const v=JSON.parse(localStorage.getItem('dayone_vol')||'null');if(v)for(const k in vol)if(Number.isFinite(v[k]))vol[k]=clamp(v[k]);}catch{}
const MIX={music:1.1,effects:.5,voices:1,amb:.8},on=()=>!!C&&C.state==='running'&&!S.mute;
const setG=(p,v,s=.05)=>{if(C)p.setTargetAtTime(v,C.currentTime,s);};
function levels(s=.05){if(!C)return;setG(out.gain,S.mute?0:1,.03);setG(bus.music.gain,S.music===false?0:vol.music/.8*MIX.music,s);setG(bus.fx.gain,vol.effects/.8*MIX.effects,s);setG(bus.amb.gain,vol.effects/.8*MIX.amb,s);setG(bus.voice.gain,vol.voices/.9*MIX.voices,s);}
function make(){if(C||!AC)return;try{C=new AC({latencyHint:'interactive'});}catch{try{C=new AC();}catch{return;}}const g=v=>{const n=C.createGain();n.gain.value=v;return n;};out=g(S.mute?0:1);const lim=C.createDynamicsCompressor();lim.threshold.value=-4.5;lim.knee.value=3;lim.ratio.value=16;lim.attack.value=.003;lim.release.value=.18;const trim=g(.794);/* the browser's compressor adds 2 dB by itself; take it back */out.connect(lim).connect(trim).connect(C.destination);
  for(const k of['music','fx','amb','voice'])bus[k]=g(0);duckG=g(1);quietG=g(1);bus.music.connect(quietG).connect(duckG).connect(out);bus.amb.connect(out);bus.fx.connect(out);bus.voice.connect(out);levels(.01);
  loadBank(C,'fx').catch(()=>{});setTimeout(()=>loadBank(C,'amb').catch(()=>{}),400);}
// iPhone and Chrome only allow sound after a tap or key. Every tap also wakes the sound up again after a phone call or a locked screen.
export function unlock(){make();if(C&&C.state!=='running'&&!document.hidden)C.resume().catch(()=>{});}
for(const e of['pointerdown','pointerup','touchend','keydown','click'])addEventListener(e,unlock,{capture:true,passive:true});
const sleep=()=>{if(C){C.suspend().catch(()=>{});stopVoice();}};document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep();else C?.resume().catch(()=>{});});addEventListener('pagehide',sleep);addEventListener('pageshow',()=>{if(C&&!document.hidden)C.resume().catch(()=>{});});
export const audio=()=>C?{ctx:C,fx:bus.fx}:null;
export function setMuted(b){S.mute=!!b;save();if(b)stopVoice();levels();}export const setMute=setMuted;
export function setMusic(b){S.music=!!b;save();levels(.12);}
export function setVolume(music=vol.music,effects=vol.effects,voices=vol.voices){vol={music:clamp(music),effects:clamp(effects),voices:clamp(voices)};try{localStorage.setItem('dayone_vol',JSON.stringify(vol));}catch{}levels();}
export const getVolume=()=>({...vol,muted:!!S.mute,musicOn:S.music!==false});

// Every playing sound is on this list. When it is full, the least important one makes room.
const live=new Set();
function start({B,o=0,dur,rate=1,v=1,pan=0,lp=0,to,pri=3,loop=null,when=0,fade=0}){if(!C||!B)return null;if(live.size>=MAXV-2){let w=null;for(const h of live)if(h.pri<pri&&(!w||h.pri<w.pri||h.pri===w.pri&&h.t<w.t))w=h;if(!w)return null;w.stop(.02);}
  const s=C.createBufferSource(),g=C.createGain(),t=Math.max(C.currentTime,when);s.buffer=B;s.playbackRate.value=rate;let n=s;let f=null,p=null;if(lp){f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.Q.value=.3;n.connect(f);n=f;}n.connect(g);n=g;if((pan||loop)&&C.createStereoPanner){p=C.createStereoPanner();p.pan.value=pan;n.connect(p);n=p;}n.connect(to||bus.fx);
  if(fade){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+fade);}else g.gain.value=v;
  const h={pri,t,g,p,f,s,stop(q=.05){if(h.dead)return;h.dead=true;live.delete(h);const c=C.currentTime;try{g.gain.cancelScheduledValues(c);g.gain.setTargetAtTime(0,c,q/3);s.stop(c+q*1.6);}catch{try{s.stop();}catch{}}}};
  s.onended=()=>{live.delete(h);h.dead=true;n.disconnect();h.done?.();};if(loop){s.loop=true;s.loopStart=loop[0];s.loopEnd=loop[1];s.start(t,o);}else s.start(t,o,dur);live.add(h);return h;}
export const playing=()=>live.size;
const later=[];const after=(sec,name,o)=>{later.push({t:C.currentTime+sec,name,o});};
function due(){const now=C.currentTime;for(let i=0;i<later.length;i++){const l=later[i];if(l.t<now+.09){later.splice(i--,1);if(l.t>now-.4)play(l.name,{...l.o,when:Math.max(.001,l.t-now)});}}}

/* ------------------------------------------------------------------ music that follows the day ------------------------------------------------------------------ */
// One band plays one piece, a few bars at a time. It always has the next bars mixed before the current ones end.
const LEVEL={race:.8,cafe:.93,cafe2:.9};// busy pieces a little lower
class Band{constructor(to){this.to=to;this.cur=null;this.wait=0;this.n=(R()*50)|0;}
  begin(name){const c=this.cur={name,g:C.createGain(),lay:null,bi:0,jobs:null,t0:0,ready:false,dead:false};c.g.gain.value=LEVEL[name]||1;c.g.connect(this.to());c.lay=[C.createGain(),C.createGain()];c.lay[1].gain.value=this.energy||0;for(const l of c.lay)l.connect(c.g);const seed=++this.n;c.write=pieceWriter(name,seed,(seed*7)%11);}
  fade(sec=1.6){const c=this.cur;if(!c)return;this.cur=null;c.dead=true;const t=C.currentTime;c.g.gain.setTargetAtTime(0,t,sec/4);setTimeout(()=>{for(const h of c.srcs||[])h.stop(.05);try{c.g.disconnect();}catch{}},sec*1000+150);}
  setEnergy(e){this.energy=e;const c=this.cur;if(c&&Math.abs((c.e??0)-e)>.02){c.e=e;c.lay[1].gain.setTargetAtTime(e,C.currentTime,e>.5?.5:1.3);}}
  tick(){const c=this.cur;if(!c)return;const now=C.currentTime;
    if(c.write){if(c.write.step()){c.p=c.write.piece;c.write=null;c.load=Promise.all(c.p.inst.map(i=>loadBank(C,i))).then(()=>{c.ready=true;c.t0=C.currentTime+.4;}).catch(()=>{c.fail=true;});}return;}
    if(c.fail){this.cur=null;this.wait=20;return;}if(!c.ready)return;c.srcs=(c.srcs||[]).filter(h=>!h.dead);
    if(!c.jobs&&c.bi<c.p.blocks.length&&(c.t0-now<14)){const b=c.p.blocks[c.bi];c.jobs=[0,1].map(l=>mixJob(b,l,C.sampleRate,c.p.T.dry));c.got=0;c.buf=[];c.need=c.jobs.filter(Boolean).length;c.jobs.forEach((j,l)=>j?.out.then(B=>{if(B)c.buf[l]=B;c.got++;}));}
    if(c.jobs){let left=5;for(const j of c.jobs)if(j&&!j.done&&left>0){j.step(left);left=0;}
      if(c.got>=c.need){const b=c.p.blocks[c.bi];if(c.t0<now+.03)c.t0=now+.06;c.buf.forEach((B,l)=>{if(B){const h=start({B,when:c.t0,to:c.lay[l],pri:9});if(h)c.srcs.push(h);}});c.t0+=b.len;c.bi++;c.jobs=null;c.buf=null;}}
    if(c.bi>=c.p.blocks.length&&now>c.t0+2){this.cur=null;this.wait=null;setTimeout(()=>{try{c.g.disconnect();}catch{}},4000);}}
}
let band=null,busk=null,mood='',forced=null,restT=2.5;
const SHORT={cafe:[5,9],race:[1,2]};
// Two tunes for each mood take turns.
const turn={},tune=m=>{const two=SCORE[m+'2'];if(!two)return m;turn[m]=turn[m]===undefined?R()<.5:!turn[m];return turn[m]?m+'2':m;},moodOf=n=>n.replace(/2$/,'');
function wantMusic(st){if(forced)return forced;const pl=String(st.place||'');if(/race/.test(pl)||st.activity==='race')return'race';if(/caf|sal|kitchen|shift/i.test(pl)||st.activity==='shift')return'cafe';if(/pier|ferry|boat/i.test(pl)||(!pl||pl==='city')&&ear.set&&onPier(ear.x,ear.z))return'pier';const h=st.hour??15;return h<5||h>=20.5?'night':h<11?'morning':h<16.5?'afternoon':'golden';}
const strong=k=>k==='cafe'||k==='race'||k==='pier';
function music(dt,st){if(!band){band=new Band(()=>bus.music);busk=new Band(()=>buskG);}
  const w=wantMusic(st);if(w!==mood){const jump=strong(w)&&w!=='pier'||strong(mood)&&mood!=='pier';if(band.cur&&moodOf(band.cur.name)!==w&&jump){band.fade(1.8);restT=w==='race'?.2:1.6;}else if(!band.cur&&strong(w))restT=Math.min(restT,2.5);mood=w;}
  if(S.music===false||S.mute){if(band.cur)band.fade(.5);restT=Math.max(restT,1.5);}
  else if(band.cur)band.tick();
  else{if(band.wait===null){const[a,b]=SHORT[mood]||[38,80];restT=a+R()*(b-a);band.wait=0;}else if(band.wait>0){restT=band.wait;band.wait=0;}if((restT-=dt)<=0){band.begin(forced||tune(mood));restT=30;}}
  const fast=clamp(((st.speed||0)-4.4)/3.5),act=st.activity?.9:0;eTarget=Math.max(fast,act);energy+=(eTarget-energy)*(1-Math.exp(-dt/(eTarget>energy?.7:2.6)));band.setEnergy(energy);}
let energy=0,eTarget=0,buskG=null,buskP=null,buskT=0;
// For the test page and for scenes that want one piece: playTheme('golden'), playTheme(null) gives it back to the clock.
export function playTheme(n){forced=n&&SCORE[n]?n:null;if(!C)return;if(band?.cur&&band.cur.name!==forced)band.fade(.8);restT=.3;}
export const nowPlaying=()=>band?.cur?{name:band.cur.name,title:SCORE[band.cur.name].title,energy:+energy.toFixed(2)}:null;

/* ------------------------------------------------------------------ where a sound comes from ------------------------------------------------------------------ */
const ear={x:0,z:0,yaw:0,set:false};const spat=(x,z,near=3,far=40)=>{const dx=x-ear.x,dz=z-ear.z,d=Math.hypot(dx,dz),c=Math.cos(ear.yaw),s=Math.sin(ear.yaw),side=dx*c-dz*s,front=-dx*s-dz*c,g=d>=far?0:near/(near+Math.max(0,d-near))*Math.min(1,(far-d)/(far*.3));return{d,g,pan:clamp(side/Math.max(d,2.5),-1,1)*.85,lp:d>far*.35||front<-1?Math.max(1400,9000-d/far*6500-(front<-1?2200:0)):0};};

/* ------------------------------------------------------------------ effects ------------------------------------------------------------------ */
// name in the game -> recording in audio/fx/fx.mp3, loudness, how much the pitch may wander, importance, shortest gap in seconds
const E=(s,v=1,w=.03,pri=4,gap=.03)=>({s,v,w,pri,gap});
export const EFFECTS={
 step:E('stStone',.38,.06,2,.1),stepStone:E('stStone',.38,.06,2,.1),stepWood:E('stWood',.44,.06,2,.1),stepAsphalt:E('stAsph',.38,.06,2,.1),stepGrass:E('stGrass',.4,.07,2,.1),stepWater:E('stWater',.44,.08,2,.1),stepIndoors:E('stIn',.38,.06,2,.1),wood:E('stWood',.44,.06,2,.1),
 jump:E('jump',.5),land:E('land',.6,.05,4,.15),splash:E('splash',.8,.05),waterPour:E('pour',.6,.04),
 door:E('door',.6,.01),pick:E('pick',.55,.01),good:E('good',.7,0,6),wrong:E('wrong',.7,.01,6),boing:E('boing',.6,.06),
 register:E('register',.7,.01,6),coin:E('coin',.45,.02,5,.02),coins:E('coin',.45,.02,5,.02),tick:E('tick',.35,.01),shutter:E('shutter',.7,.02,6),pigeonPhoto:E('photoWin',.7,0,7),
 pop:E('pop',.45,.05),back:E('back',.4,.03),bubble:E('bubble',.6,.16,3,.02),key:E('key',.55,0,6),stamp:E('stamp',.7,.03),
 countdown:E('count',.65,0,7),go:E('go',.7,0,7),fanfare1:E('fan1',.7,0,7),fanfare2:E('fan2',.75,0,7),fanfare3:E('fan3',.8,0,8),fanfare:E('fan2',.75,0,7),
 coo:E('coo',.5,.05,3,.25),flap:E('flap',.62,.06,5,.35),flutter:E('flutter',.45,.08,3,.2),purr:E('purr',.5,.04,3,2.5),squeak:E('squeak',.4,.08,3,.3),gull:E('gull',.35,.06,3,.4),chirp:E('bird',.3,.1,2,.2),woof:E('woof',.5,.08,3,.3),meow:E('meow',.45,.05,3,.4),
 robot:E('robot',.4,.06,3,.1),robotSad:E('robotSad',.4,.02),roll:E('roll',.4,.06),truck:E('truck',.35,0,3),whoosh:E('whoosh',.45,.06),cheer:E('cheer',.5,.02,5),crowdLaugh:E('laugh',.5,.03,5),bagelBounce:E('bounce',.6,.05),bikeBell:E('bike',.4,.02),
 rewind:E('rewind',.6,0,6),horn:E('ferry',.6,.01,3,5),bell:E('church',.5,0,4,.5),crosswalk:E('xwalk',.35,0,2,.3),subway:E('subway',.6,.05,3,3),cup:E('cup',.35,.12,2,.05),whistle:E('whistle',.45,.03,5,.3),shake:E('shake',.55,.06,4,.5),fwUp:E('fwUp',.4,.08,4,.1),fwBang:E('fwBang',.75,.09,5,.06),wow:E('wow',.65,0,6),siren:E('honk',.2,.08,2,1)};
export const eventNames=()=>Object.keys(EFFECTS).concat('pianoKey');
const lastAt={},lastPick={};let surface='';
const SURF={stone:'stStone',cobble:'stStone',walk:'stStone',pavement:'stStone',wood:'stWood',pier:'stWood',asphalt:'stAsph',road:'stAsph',grass:'stGrass',green:'stGrass',water:'stWater','water edge':'stWater',puddle:'stWater',indoors:'stIn',indoor:'stIn',floor:'stIn'};
function variant(name){const bk=ready('fx'),L=bk&&bk.by[name];if(!L)return null;let i=R()*L.length|0;if(L.length>1&&i===lastPick[name])i=(i+1)%L.length;lastPick[name]=i;return{B:bk.B,s:L[i]};}
export function play(name,{x,z,volume=1,pitch=1,pan=0,when=0}={}){if(!on())return null;if(name==='pianoKey')return pianoKey(pitch|0,{x,z,volume});const e=EFFECTS[name];if(!e)return null;const t=C.currentTime;if(t-(lastAt[name]??-9)<e.gap&&!when)return null;lastAt[name]=t;
  const id=(name==='step'||name==='wood')&&SURF[surface]?SURF[surface]:e.s,k=variant(id);if(!k)return null;let v=e.v*volume,p=pan,lp=0;if(x!==undefined&&z!==undefined&&ear.set){const q=spat(x,z);v*=q.g;p=q.pan;lp=q.lp;}if(v<.004)return null;const rate=pitch*(1+(R()*2-1)*e.w);
  return start({B:k.B,o:k.s.o,dur:k.s.dur,rate,v,pan:p,lp,pri:e.pri,when:when?t+when:0});}
// Older short form used all over the game: sfx(name, loudness, left/right)
export function sfx(name,v=1,pan=0){try{return play(name,{volume:Number.isFinite(v)?v:1,pan:clamp(+pan||0,-1,1)});}catch{return null;}}
// Street piano: 12 keys from middle C (0) to B (11); more keys work too.
export function pianoKey(i,{x,z,volume=1}={}){if(!on())return null;const bk=ready('piano');if(!bk){const t0=performance.now();loadBank(C,'piano').then(()=>{if(performance.now()-t0<1500&&ready('piano'))pianoKey(i,{x,z,volume});}).catch(()=>{});return null;}const n=60+i,s=pick(bk.L,n);let v=.85*volume,pan=clamp((i-6)/14,-.5,.5),lp=0;if(x!==undefined&&ear.set){const q=spat(x,z,4,45);v*=q.g;pan=q.pan;lp=q.lp;}return start({B:bk.B,o:s.o,dur:Math.min(s.dur,2.6),rate:2**((n-s.tag)/12),v,pan,lp,pri:6});}
// Counts money up one dollar at a time, a little higher and faster each time, then rings the register. Returns the seconds it takes.
export function countMoney(dollars,onEach){const n=Math.max(1,Math.min(40,Math.round(dollars)));let t=.02;for(let i=0;i<n;i++){const k=i;if(on())after(t,'coins',{pitch:2**(Math.min(k,14)*.5/12),volume:.8+.2*(k%5===0)});if(onEach)setTimeout(()=>onEach(k+1),t*1000);t+=Math.max(.055,.15-.006*i);}if(on())after(t+.05,'register');return t+.05;}

/* ------------------------------------------------------------------ the living city ------------------------------------------------------------------ */
// Real places, in the game's metres (east = +x, south = +z)
const CHURCH=[[-236,266,1],[0,-89,1.122]],SUBWAY=[[152,33],[17,410],[-152,455],[-228,333],[-330,560],[196,120]],HORN=[[900,760],[1000,300],[-700,500]];
const beds={};function bed(name,v,pan=0){let b=beds[name];if(v<.004){if(b&&b.h&&!b.off){b.off=C.currentTime+3;setG(b.h.g.gain,0,.7);}else if(b&&b.h&&C.currentTime>b.off){b.h.stop(.1);b.h=null;b.v=0;}return;}if(!b)b=beds[name]={v:0};b.off=0;if(!b.h||b.h.dead){const bk=ready('amb'),s=bk&&bk.by[name]?.[0];if(!s)return;b.h=start({B:bk.B,o:s.o+.1+R()*(s.dur-.4),loop:[s.o+.1,s.o+s.dur-.1],v:.0001,to:bus.amb,pri:7});b.v=0;if(!b.h)return;}if(Math.abs(b.v-v)>.006){b.v=v;setG(b.h.g.gain,v,.45);}if(b.h.p&&Math.abs((b.pan||0)-pan)>.03){b.pan=pan;setG(b.h.p.pan,pan,.15);}}
const T={pk:0,gull:5,horn:14,bird:4,honk:9,cup:2,sub:8,walk:0,slow:0,k:0};let hourWas=-1,near=[],buskAt=null;
const onPier=(x,z)=>(x-497)*.603+(z-492)*.798>9&&x>430&&x<760;
function ambience(dt,st){const h=st.hour??15,night=clamp(h>=19.5?(h-19.5)/1.5:h<6.5?(6.5-h)/1.5:0),inn=st.indoors?1:0,out1=1-inn*.82,water=st.water??0;T.slow-=dt;for(const k of['gull','horn','bird','honk','cup','sub','walk'])T[k]-=dt;
  if(T.slow<=0){T.slow=.12;const kinds={};const see=(L,kind)=>{if(L)for(const n of L){const dx=n.x-ear.x,dz=n.z-ear.z;if(dx>70||dx<-70||dz>70||dz<-70)continue;const d=Math.hypot(dx,dz),k=kind||n.kind;if(!kinds[k]||d<kinds[k].d)kinds[k]={d,x:n.x,z:n.z};}};see(near);const w=st.street;if(w){see(w.trees,'tree');see(w.tables,'table');see(w.spots);}T.kinds=kinds;if((kinds.piano||kinds.chimes)&&!ready('piano')&&C.currentTime>T.pk){T.pk=C.currentTime+10;loadBank(C,'piano').catch(()=>{});}if(kinds.spray&&!(kinds.hydrant?.d<kinds.spray.d))kinds.hydrant=kinds.spray;const K=(k,near=3,far=40)=>kinds[k]?spat(kinds[k].x,kinds[k].z,near,far):{g:0,pan:0};
    bed('city',(.30-.12*night)*out1*(1-.45*water));bed('water',water*.5*out1);const tr=K('tree',4,28);bed('leaves',Math.max(tr.g*.4,.05)*out1,tr.pan*.6);bed('crickets',night*(.05+.3*Math.max(tr.g,st.surface==='grass'?.7:0))*out1,tr.pan*.4);
    const cf=K('cafe',4,30),tb=K('table',4,24),cc=cf.g>tb.g?cf:tb;bed('murmur',Math.max(cc.g*.45*(1-.4*night),/caf|sal/i.test(st.place||'')?.4:0),cc.pan*.7);const fo=K('fountain',3,30),hy=K('hydrant',3,26),ff=fo.g>hy.g?fo:hy;bed('fountain',ff.g*.5,ff.pan);
    // street musician
    let mu=K('musician',4,55),ck=K('carousel',5,60);const which=ck.g>mu.g?'carousel':'busker';if(ck.g>mu.g)mu=ck;buskAt=mu.g>0?mu:null;if(busk?.cur&&buskAt&&busk.cur.name!==which)busk.fade(1.2);if(!buskG&&buskAt){buskG=C.createGain();buskG.gain.value=0;const o=buskG;if(C.createStereoPanner){buskP=C.createStereoPanner();o.connect(buskP).connect(bus.amb);}else o.connect(bus.amb);}
    if(buskG){const want=buskAt?mu.g*1.5:0;setG(buskG.gain,want,.25);if(buskP)setG(buskP.pan,mu.pan,.2);buskT=buskAt?6:buskT-.12;const close=buskAt?clamp((mu.g-.12)/.22):0;setG(quietG.gain,1-close,.8);
      if(buskAt&&!busk?.cur&&busk){if(busk.wait===null){buskRest=5+R()*7;busk.wait=0;}if((buskRest-=.12)<=0)busk.begin(which);}else if(busk?.cur&&buskT<0)busk.fade(1);}
    // The hour from two real churches: they count the hour at 9, 12, 3, 6 and 9 and give one stroke at the other hours, because a game hour is short.
    const hr=Math.floor(h);if(hourWas<0)hourWas=hr;else if(hr!==hourWas){const jump=(hr-hourWas+24)%24>1;hourWas=hr;if(!jump&&!inn){let b=CHURCH[0],bd=1e9;for(const c of CHURCH){const d=Math.hypot(c[0]-ear.x,c[1]-ear.z);if(d<bd){bd=d;b=c;}}const q=spat(b[0],b[1],60,900),n=hr%3===0&&hr>=9&&hr<=21?(hr+11)%12+1:1,soft=hr<8||hr>21?.5:1;for(let i=0;i<n;i++)after(.05+i*1.7,'bell',{volume:(.25+.75*q.g)*soft,pan:q.pan*.8,pitch:b[2]});}}}
  if(inn)return;const K=T.kinds||{},day=1-night;
  if(T.gull<0){T.gull=5+R()*13;if(water>.12&&day>.3)play('gull',{volume:(.35+.65*water)*(.5+R()*.5),pan:R()*1.6-.8});}
  if(T.horn<0){T.horn=75+R()*95;const p=HORN[water>.1?0:R()*3|0],q=spat(p[0],p[1],160,2200);play('horn',{volume:.35+.6*Math.max(q.g,water*.8),pan:q.pan*.7});}
  if(T.bird<0){T.bird=2.5+R()*7;const p=K.tree;if(day>.4&&(p&&p.d<30||R()<.3))play('chirp',p&&p.d<30?{x:p.x+R()*6-3,z:p.z+R()*6-3,volume:1.2}:{volume:.35,pan:R()*1.6-.8});}
  if(T.honk<0){T.honk=11+R()*26;play('siren',{volume:(.4+R()*.5)*(1-.5*night),pan:R()*1.8-.9});}
  if(T.cup<0){T.cup=.7+R()*2.6;const p=K.table&&(!K.cafe||K.table.d<K.cafe.d)?K.table:K.cafe;if(p&&p.d<14)play('cup',{x:p.x+R()*2-1,z:p.z+R()*2-1});}
  if(T.walk<0){T.walk=1.05;const p=K.crosswalk;if(p&&p.d<16)play('crosswalk',{x:p.x,z:p.z,volume:.8});}
  if(T.sub<0){T.sub=3;let b=null,bd=34;for(const s of SUBWAY){const d=Math.hypot(s[0]-ear.x,s[1]-ear.z);if(d<bd){bd=d;b=s;}}const p=K.subway&&K.subway.d<34?[K.subway.x,K.subway.z]:b;if(p){T.sub=28+R()*45;const q=spat(p[0],p[1],8,42);play('subway',{volume:q.g,pan:q.pan*.5});}}}
let buskRest=1;
// Call once per frame. street: the object from street.js (its trees, tables and spots make sound). st: {street,x,z,speed,surface,hour,place,camYaw,near:[{kind,x,z}],water:0..1,indoors,activity}. Everything is optional.
export function update(dt,st={}){if(!C||C.state!=='running')return;if(st.x!==undefined){ear.x=st.x;ear.z=st.z;ear.set=true;}if(st.camYaw!==undefined)ear.yaw=st.camYaw;near=st.near||[];surface=st.surface||(ear.set&&onPier(ear.x,ear.z)?'wood':'stone');
  due();music(dt,st);if(busk?.cur)busk.tick();if(!S.mute)ambience(dt,st);tickVoice();}
// Older form, still fine: tickSound(dt,{water,night,out})
export function tickSound(dt,o={}){update(dt,{hour:o.hour??((o.night||0)>.5?22:15),...o,indoors:o.indoors??o.out===false});}

// The street tells what happens there: window event 'street' {kind,x,z,note}. A known name plays; note chooses the key on the street piano.
addEventListener('street',e=>{const d=e.detail||{};if(d.kind==='piano'||d.kind==='key'&&Number.isFinite(d.note))pianoKey((d.note|0)>=36?(d.note|0)-60:d.note|0,{x:d.x,z:d.z});else play({spray:'splash',hydrant:'splash',bubbles:'bubble',ring:'bikeBell',steam:'whoosh',horn:'horn'}[d.kind]||d.kind,{x:d.x,z:d.z});});

/* ------------------------------------------------------------------ spoken lines ------------------------------------------------------------------ */
// One line at a time. The music steps back while somebody speaks. Missing files are silently skipped.
const vb=new Map();let cur=null,line=0,ducked=false;const queue=[];
const loadV=u=>{const k=String(u);if(!vb.has(k)){if(vb.size>24)vb.delete(vb.keys().next().value);vb.set(k,fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>decode(C,b)).catch(()=>{vb.delete(k);return null;}));}return vb.get(k);};
function duck(b){if(ducked===b||!C)return;ducked=b;setG(duckG.gain,b?.42:1,b?.12:.5);setG(bus.amb.gain,vol.effects/.8*MIX.amb*(b?.6:1),b?.12:.5);}
function speak(B){stopVoice(true);duck(true);const h=start({B,to:bus.voice,pri:20});cur=h;if(h)h.done=()=>{if(cur===h){cur=null;quietAt=C.currentTime+.35;}};return h?B.duration:0;}
let quietAt=0,coming=false;function tickVoice(){if(!cur&&!coming&&queue.length){const q=queue.shift(),id=line;coming=true;loadV(q.u).then(B=>{coming=false;q.r(B&&on()&&!cur&&id===line?speak(B):0);});}if(ducked&&!cur&&C.currentTime>quietAt)duck(false);}
let known=null;export async function initVoices(){try{const r=await fetch(new URL('audio/index.json',ROOT));known=r.ok?new Set(Object.keys(await r.json())):null;}catch{known=null;}}
// say(name): plays audio/<name>.mp3 now (a line still playing stops). Resolves to its length in seconds, or 0.
export async function say(n){if(!n||!C||S.mute||known&&!known.has(n))return 0;const id=++line,B=await loadV(new URL(`audio/${n}.mp3`,ROOT));if(!B||!on()||id!==line)return 0;return speak(B);}
// voice(url): same, but waits politely until the line before it has ended.
export function voice(url){if(!C||S.mute)return Promise.resolve(0);const u=new URL(url,ROOT);loadV(u);return new Promise(r=>{if(queue.length>2)queue.shift().r(0);queue.push({u,r});});}
export function stopVoice(soft){if(!soft){line++;while(queue.length)queue.shift().r(0);}const h=cur;cur=null;h?.stop(.06);if(C)quietAt=C.currentTime+.3;}

// Everything in one object, for anyone who prefers that.
export function createSound(){return{unlock,setMuted,setMusic,setVolume,getVolume,update,play,sfx,voice,say,stopVoice,initVoices,playTheme,nowPlaying,pianoKey,countMoney,playing,eventNames,audio};}
