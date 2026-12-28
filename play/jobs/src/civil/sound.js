// All sound is made here. Spoken lines: voice/<id>.mp3 files are packed in by build.js when they exist;
// until then each person hums along in their own voice.
// most important first
const LINES={
 g_ask:["guide", "Ask the neighbors what they want."],
 cap_want:["cap", "My boat has a tall mast. Leave room in the middle!"],
 sol_want:["sol", "I paint the statue every day. Please keep her in view."],
 g_draw:["guide", "Draw beams from dot to dot."],
 g_test:["guide", "Now test it!"],
 g_crash:["guide", "Good thing we tested! Fix it."],
 g_tri:["guide", "Triangles are strong."],
 g_steel:["guide", "Red beams need steel."],
 g_pass:["guide", "It holds! It really holds!"],
 g_more:["guide", "How much can it hold? Tap More!"],
 cap_no:["cap", "Hey! That's where my boat goes!"],
 sol_no:["sol", "Oh dear. Now I can't see her."],
 g_money:["guide", "Not enough money. Cut a beam away."],
 cap_yes:["cap", "So much room! Toot toot!"],
 sol_yes:["sol", "Look! I painted her, and your bridge too."],
 kid_yay:["kid", "A new bridge! Me first!"],
 g_cut:["guide", "Cut the ribbon!"],
 g_pay:["guide", "Eight hours of engineering. Here is your pay."],
 g_extra:["guide", "Money left! Make it pretty."],
 sol_beams:["sol", "Today I painted beams. Lots of beams."],
 cap_bonk:["cap", "My mast! My poor mast!"],
 g_next:["guide", "One more bridge! But only half the money."],
 g_pay2:["guide", "Two more hours, two bridges. Here is your pay."]};
const PITCH={guide:0,cap:270,sol:170,kid:390};
let ac=null,master=null;
function wake(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.5;const k=ac.createDynamicsCompressor();master.connect(k);k.connect(ac.destination);}catch(e){return;}}if(ac.state==='suspended')ac.resume();unpack();}
addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
function tone(f,dur=.15,type='triangle',vol=.2,at=0,f2){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.03);}
let nb=null;function hiss(dur=.2,vol=.15,fr=1800,at=0,q=.8,type='bandpass'){if(!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=type;f.frequency.value=fr;f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.02);}
const SCALE=[262,294,330,392,440,523,587,659,784,880];
const S={tap(){tone(520,.08,'triangle',.18);tone(780,.09,'triangle',.12,.04);},good(){[523,659,784,1047].forEach((f,i)=>tone(f,.22,'triangle',.18,i*.075));},no(){tone(300,.16,'triangle',.2,0,220);tone(230,.22,'triangle',.18,.13,170);},pop(){tone(340,.1,'sine',.3,0,820);},coin(){tone(988,.09,'square',.07);tone(1319,.4,'square',.07,.08);},
 wood(n=0){hiss(.06,.35,700,0,1.4);tone(SCALE[n%10]/2,.13,'triangle',.28);},steel(n=0){hiss(.03,.2,3600);tone(SCALE[n%10],.5,'triangle',.13);tone(SCALE[n%10]*2.76,.28,'sine',.05);},saw(){for(let i=0;i<4;i++)hiss(.07,.22,2300+i%2*900,i*.075,1.6);},
 creak(v){const f=90+v*150;tone(f,.16,'sawtooth',.035+v*.05,0,f*1.5);tone(f*1.52,.12,'sawtooth',.02+v*.03,.03,f*1.2);},groan(){tone(74,.75,'sawtooth',.16,0,128);tone(112,.6,'sawtooth',.09,.06,171);hiss(.5,.16,420,0,3);},back(d){for(let i=0;i<14;i++)tone(900-i*46,.07,'triangle',.08,d*(i/14)**.8);hiss(d,.12,1500,0,.6);},band(){const n=[262,262,330,392,392,330,294,262];for(let i=0;i<16;i++){tone(n[i%8],.2,'square',.05,i*.26);tone(i%2?131:98,.2,'sawtooth',.09,i*.26);if(i%2)hiss(.05,.2,3000,i*.26);}},seal(){for(const a of[0,.28,.56]){tone(250,.2,'sawtooth',.13,a,170);hiss(.14,.12,600,a,1.4);}},snap(m){hiss(.12,.6,900,0,.6);hiss(.3,.25,2600,.02,.5);tone(m==='steel'?620:190,.35,m==='steel'?'square':'triangle',.16,0,60);},
 splash(v=1){hiss(.5,.34*v,900,0,.5);hiss(.34,.2*v,2600,.05,.5);},honk(){tone(311,.32,'square',.08);tone(392,.32,'square',.07);},toot(){for(const a of[0,.3]){tone(185,.24,'sawtooth',.14,a);tone(233,.24,'sawtooth',.1,a);}},coo(){tone(380,.13,'sine',.2,0,520);tone(470,.2,'sine',.2,.13,360);},flap(){for(let i=0;i<5;i++)hiss(.06,.2,1000,i*.08);},bell(){tone(1568,.4,'sine',.14);tone(1568,.4,'sine',.14,.16);},
 bonk(){tone(170,.3,'triangle',.5,0,90);tone(640,.12,'square',.07);for(let i=0;i<8;i++)tone(150+i%2*22,.07,'triangle',.18*(1-i/8),.1+i*.07);},clap(){hiss(.07,.26,1500,0,1.1);hiss(.06,.2,2100,.02,1.1);},snip(){hiss(.05,.4,4200);hiss(.05,.4,5200,.09);},
 crowd(d=1.6,v=.16){hiss(d,v,1100,0,.4);for(let i=0;i<7;i++)tone(420+seed(i)*420,d*.5,'triangle',.03,seed(i+9)*d*.4,520+seed(i+3)*500);},whoosh(){hiss(.5,.22,700,0,.7);},fan(){[392,392,392,523,659,784].forEach((f,i)=>tone(f,i===5?.7:.16,'square',.07,[0,.12,.24,.36,.5,.64][i]));}};
// a motor that runs while something heavy crosses
let motor=null;function engine(v){if(!ac)return;if(!v){if(motor){const m=motor;motor=null;m.g.gain.setTargetAtTime(0,ac.currentTime,.12);setTimeout(()=>{try{m.o.stop();m.o2.stop();}catch(e){}},700);}return;}if(!motor){const o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type=o2.type='sawtooth';f.type='lowpass';f.frequency.value=260;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(master);o.start();o2.start();motor={o,o2,g};}motor.o.frequency.value=v;motor.o2.frequency.value=v*1.51;motor.g.gain.setTargetAtTime(.16,ac.currentTime,.1);}
const said=[];let playing=null;const BUF={};
function unpack(){if(unpack.done||!ac)return;unpack.done=1;for(const k in VOICE){const b=atob(VOICE[k].split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ac.decodeAudioData(u.buffer,q=>{BUF[k]=q;},()=>{});}}
// Says a line. Resolves when it is over. onTalk(seconds) moves the right mouth.
function say(id,onTalk){const L=LINES[id];said.push(id);const est=L[0]==='guide'?.35:.6+L[1].length*.043,v=BUF[id];
 if(v&&ac.state==='running'){if(playing)try{playing.stop();}catch(e){}const n=playing=ac.createBufferSource(),g=ac.createGain();g.gain.value=2;n.buffer=v;n.connect(g);g.connect(master);n.start();onTalk&&onTalk(v.duration);return wait(L[0]==='guide'?.35:v.duration+.2);}
 onTalk&&onTalk(est);const p=PITCH[L[0]];if(p&&ac){const syl=L[1].split(/[aeiouy]+/i).length-1;for(let i=0;i<syl;i++){const at=(i+.2)*est/syl/SPEED,f=p*(1+.16*Math.sin(i*1.9+id.length))*(i===syl-1&&/\?$/.test(L[1])?1.3:1);tone(f,.12,'sawtooth',.045,at,f*(.88+seed(i+id.length)*.26));tone(f*2.02,.1,'triangle',.05,at);}}
 return wait(est);}
