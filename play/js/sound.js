// Every sound is made here with WebAudio, except the short spoken lines in audio/. Every note has an end, and everything stops when the tab is hidden.
import {ROOT,rng} from './assets.js';import {S,save} from './save.js';
let C=null,out,fx,mus,amb,voice,noiseB;const R=Math.random;const AC=window.AudioContext||window.webkitAudioContext;
function make(){if(C||!AC)return;try{C=new AC({latencyHint:'interactive'});}catch{return;}const g=v=>{const n=C.createGain();n.gain.value=v;return n;};out=g(S.mute?0:.9);const lim=C.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=8;out.connect(lim).connect(C.destination);
  fx=g(.55);mus=g(S.music===false?0:.20);amb=g(.5);voice=g(1.15);for(const n of[fx,mus,amb,voice])n.connect(out);
  noiseB=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;ambience();}
export function unlock(){make();if(C&&C.state!=='running'&&!document.hidden)C.resume().catch(()=>{});}
for(const e of['pointerdown','pointerup','touchend','keydown','click'])addEventListener(e,unlock,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!C)return;if(document.hidden){C.suspend().catch(()=>{});stopVoice();}else C.resume().catch(()=>{});});
export function setMute(m){S.mute=m;save();if(out)out.gain.setTargetAtTime(m?0:.9,C.currentTime,.03);}
export function setMusic(m){S.music=m;save();if(mus)mus.gain.setTargetAtTime(m?.20:0,C.currentTime,.1);}
const on=()=>C&&C.state==='running'&&!S.mute;
function tone(f,t,d,{type='sine',v=.3,to=null,bus=fx,a=.005,pan=0,lp=0}={}){const o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+d);let n=g;if(lp){const l=C.createBiquadFilter();l.type='lowpass';l.frequency.value=lp;g.connect(l);n=l;}if(pan&&C.createStereoPanner){const p=C.createStereoPanner();p.pan.value=pan;n.connect(p).connect(bus);}else n.connect(bus);o.connect(g);o.start(t);o.stop(t+d+.05);}
function hiss(t,d,{f=1200,q=1,v=.2,type='bandpass',to=null,bus=fx,a=.004}={}){const s=C.createBufferSource(),l=C.createBiquadFilter(),g=C.createGain();s.buffer=noiseB;l.type=type;l.frequency.setValueAtTime(f,t);if(to)l.frequency.exponentialRampToValueAtTime(to,t+d);l.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(l).connect(g).connect(bus);s.start(t,R()*1.5,d+.05);}
const FX={
 step(t,v=1){hiss(t,.07,{f:260+R()*140,q:.8,v:.16*v,type:'lowpass'});hiss(t,.03,{f:2200+R()*900,q:.7,v:.03*v});},
 wood(t,v=1){tone(150+R()*40,t,.07,{v:.16*v,type:'triangle',to:90});hiss(t,.04,{f:900,v:.05*v});},
 jump(t){tone(260,t,.16,{to:520,v:.12,type:'triangle'});},land(t){hiss(t,.12,{f:220,type:'lowpass',v:.3});},
 pop(t){tone(420,t,.09,{to:760,v:.2,type:'triangle'});},back(t){tone(560,t,.09,{to:330,v:.16,type:'triangle'});},
 pick(t){tone(523,t,.1,{v:.18,type:'triangle'});tone(784,t+.06,.14,{v:.16,type:'triangle'});},
 good(t){[659,784,1047,1319].forEach((f,i)=>tone(f,t+i*.075,.32,{v:.20,type:'triangle'}));},
 coin(t){tone(988,t,.08,{v:.14,type:'square',lp:3000});tone(1319,t+.07,.35,{v:.14,type:'square',lp:3200});},
 tick(t){tone(1500,t,.04,{v:.09,type:'square',lp:4000});},
 register(t){hiss(t,.06,{f:3000,v:.2});tone(180,t+.05,.12,{v:.2,type:'triangle'});hiss(t+.16,.16,{f:700,v:.18});[2093,2637,3136].forEach((f,i)=>tone(f,t+.26+i*.02,1.0,{v:.10}));},
 wrong(t){[311,294,277].forEach((f,i)=>tone(f,t+i*.17,.17,{v:.17,type:'sawtooth',lp:900}));tone(262,t+.51,.55,{v:.19,type:'sawtooth',lp:800,to:215});},
 boing(t){const o=C.createOscillator(),l=C.createOscillator(),lg=C.createGain(),g=C.createGain();o.type='triangle';o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(320,t+.5);l.frequency.value=17;lg.gain.setValueAtTime(90,t);lg.gain.exponentialRampToValueAtTime(3,t+.5);l.connect(lg).connect(o.frequency);g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.55);o.connect(g).connect(fx);o.start(t);l.start(t);o.stop(t+.6);l.stop(t+.6);},
 shutter(t){hiss(t,.03,{f:4200,v:.3});hiss(t+.07,.04,{f:2600,v:.24});tone(1760,t+.12,.12,{v:.07});},
 fanfare(t){[[523,0],[523,.13],[523,.26],[698,.39],[880,.62],[784,.8],[1047,.98]].forEach(([f,d])=>{tone(f,t+d,.34,{v:.17,type:'square',lp:2600});tone(f/2,t+d,.3,{v:.12,type:'triangle'});});},
 key(t){[1319,1568,2093,2637].forEach((f,i)=>tone(f,t+i*.09,.7,{v:.12}));},
 coo(t,v=1,pan=0){for(let k=0;k<2;k++){const b=t+k*.42;tone(330,b,.16,{to:390,v:.09*v,pan,lp:900,a:.03});tone(400,b+.16,.24,{to:300,v:.10*v,pan,lp:900,a:.03});}},
 flap(t,v=1){for(let k=0;k<9;k++)hiss(t+k*.055,.05,{f:900+R()*700,q:.7,v:.13*v*(1-k/11)});},
 gull(t,v=1,pan=0){for(let k=0;k<3;k++)tone(1250+R()*150,t+k*.32,.26,{to:820,v:.05*v,type:'sawtooth',lp:2400,pan,a:.03});},
 robot(t,v=1){[880,1175,988].forEach((f,i)=>tone(f*(1+R()*.06),t+i*.09,.09,{v:.09*v,type:'square',lp:2400}));},
 robotSad(t){[784,659,523].forEach((f,i)=>tone(f,t+i*.12,.14,{v:.09,type:'square',lp:1800}));},
 splash(t){hiss(t,.55,{f:1500,to:300,q:.5,v:.4});[500,740,620].forEach((f,i)=>tone(f,t+.18+i*.09,.12,{to:f*1.6,v:.07}));},
 roll(t){hiss(t,.4,{f:180,type:'lowpass',v:.35});},whoosh(t){hiss(t,.35,{f:500,to:1900,q:.8,v:.16,a:.12});},
 truck(t){tone(980,t,.22,{v:.08,type:'square',lp:2000});tone(980,t+.4,.22,{v:.08,type:'square',lp:2000});},
 door(t){tone(2093,t,.6,{v:.09});tone(1661,t+.18,.8,{v:.09});},cheer(t){for(let k=0;k<7;k++)tone(400+R()*300,t+R()*.12,.5,{to:700+R()*300,v:.035,type:'sawtooth',lp:1500,a:.08});hiss(t,.7,{f:1600,v:.07,a:.1});},
 rewind(t){for(let k=0;k<12;k++)tone(900-k*45,t+k*.045,.05,{v:.08,type:'sawtooth',lp:2200});hiss(t,.6,{f:2600,to:500,v:.08});}};
export function sfx(n,...a){if(on()&&FX[n])try{FX[n](C.currentTime+.005,...a);}catch{}}
// Spoken lines. A missing file is silently skipped.
const vb=new Map();let cur=null;const load=n=>{if(!vb.has(n))vb.set(n,fetch(new URL(`audio/${n}.mp3`,ROOT)).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>C.decodeAudioData(b)).catch(()=>null));return vb.get(n);};
let known=null;export async function initVoices(){try{const r=await fetch(new URL('audio/index.json',ROOT));known=r.ok?new Set(Object.keys(await r.json())):null;}catch{known=null;}}
export async function say(n){if(!n||!C||S.mute||!known?.has(n))return 0;const b=await load(n);if(!b||!on())return 0;stopVoice();const s=C.createBufferSource();s.buffer=b;s.connect(voice);cur=s;s.onended=()=>{if(cur===s){cur=null;duck(false);}};s.start();duck(true);return b.duration;}
export function stopVoice(){try{cur?.stop();}catch{}cur=null;}
function duck(d){mus?.gain.setTargetAtTime((S.music===false?0:.20)*(d?.4:1),C.currentTime,.15);}
// Quiet city air and water. `near` 0..1 = how close the river is.
let seaG,airG;function ambience(){const mk=(f,q,v,type)=>{const s=C.createBufferSource(),l=C.createBiquadFilter(),g=C.createGain();s.buffer=noiseB;s.loop=true;l.type=type;l.frequency.value=f;l.Q.value=q;g.gain.value=v;s.connect(l).connect(g).connect(amb);s.start();return g;};airG=mk(240,.4,.05,'lowpass');seaG=mk(520,.5,0,'bandpass');}
let nextN=0,bar=0,rnd=rng(5),gullT=6;const CH=[[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,17],[4,7,11,14],[9,12,16,19],[2,5,9,12],[7,11,14,17]],BASE=196,hz=n=>BASE*2**(n/12);
// Soft made-up tune: slow chords with a plucked line that often rests. Scheduled a little ahead, from the game loop only.
export function tickSound(dt,{water=0,night=0,out:od=true}={}){if(!C)return;const t=C.currentTime;if(C.state!=='running')return;seaG.gain.setTargetAtTime(water*.10*(1+.5*Math.sin(t*.7)),t,.4);airG.gain.setTargetAtTime(od?.05:.012,t,.4);
  if(od&&water>.15&&(gullT-=dt)<0){gullT=7+R()*14;sfx('gull',.5+water*.6,R()*1.6-.8);}
  if(S.music===false||S.mute)return;if(nextN<t)nextN=t+.1;if(nextN<t+.6){const B=60/76,c=CH[bar%CH.length];for(const n of c)tone(hz(n-12),nextN,B*4.2,{v:.085,type:'triangle',bus:mus,a:.6,lp:900});tone(hz(c[0]-24),nextN,B*3.4,{v:.16,bus:mus,a:.03});
    if(bar%8<6)for(let i=0;i<8;i++){if(rnd()<(i%2?.34:.62)){const n=c[Math.floor(rnd()*4)]+12*(rnd()<.35?1:0);const at=nextN+i*B/2+(i%2?.03:0);tone(hz(n),at,.9,{v:.16*(night>.6?.7:1),bus:mus,type:'sine'});tone(hz(n)*2.01,at,.25,{v:.035,bus:mus});}}
    nextN+=B*4;bar++;}}
