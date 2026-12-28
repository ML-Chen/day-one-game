// All sound is made here. Spoken lines: voice/<id>.mp3 files are packed in by build.js when they exist;
// until then each person hums along in their own voice.
const LINES={
 c_ask:['guide','Ask each swimmer what they want.'],c_time:['guide','Tap each swimmer at the wall.'],c_practice:['guide',"Pick today's practice."],c_four:['guide','Only four can swim. Who?'],c_fifth:['guide','The fifth swimmer helps too. How?'],c_cheer:['guide','Cheer on the beat!'],c_sprint:['guide','Past the flags? Sprint!'],c_pay:['guide','Eight hours of coaching. Here is your pay.'],
 rosa_want:['rosa','I want to win. I always want to win.'],kai_want:['kai',"I want to beat twenty seconds. I'm so close!"],ines_want:['ines','I want to be brave. That horn is so loud.'],theo_want:['theo',"I want to swim with Gus. He's my best friend."],gus_want:['gus',"I know I'm slow, Coach. I want to race anyway."],
 gus_done:['gus','Did I win?'],theo_done:['theo','You did great, Gus!'],
 p_bubbles:['gus','I can breathe! I can breathe!'],p_kick:['gus','My legs are working!'],p_pace:['kai','Slow at first? That feels weird.'],p_horn:['ines',"I didn't hide! Did you see?"],p_tag:['theo',"Got you! You're it!"],p_laps:['rosa',"Coach? I can't feel my arms."],
 b_rosa:['rosa',"But I'm the fastest!"],b_kai:['kai','Oh. I was so close.'],b_ines:['ines','Phew. I mean, aw.'],b_theo:['theo','But who will swim with Gus?'],b_gus:['gus','Oh. Okay, Coach.'],
 marks:['ref','Take your marks!'],gusgus:['theo','Gus! Gus! Gus!'],
 a_rosa_yes:['rosa','We won! We won!'],a_rosa_no:['rosa',"We didn't win. But what a race!"],a_rosa_out:['rosa','I could have helped, Coach.'],
 a_kai_yes:['kai','Under twenty! My best ever!'],a_kai_no:['kai',"Not today. I'll get it next time."],a_kai_out:['kai','I still want to try, Coach.'],
 a_ines_yes:['ines','I was scared, and I jumped anyway!'],a_ines_out:['ines','Maybe next time. I think I could do it.'],
 a_theo_yes:['theo','Gus and me, same team!'],a_theo_no:['theo','It was fun. I missed Gus, though.'],a_theo_out:['theo','I yelled so loud for Gus!'],
 a_gus_yes:['gus','I raced! I really raced!'],a_gus_out:['gus','Next time, Coach? Please?']};
const PITCH={guide:0,rosa:310,kai:260,ines:350,theo:240,gus:390,ref:130};
let ac=null,master=null;
function wake(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.5;const k=ac.createDynamicsCompressor();master.connect(k);k.connect(ac.destination);}catch(e){return;}}if(ac.state==='suspended')ac.resume();unpack();}
addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
function tone(f,dur=.15,type='triangle',vol=.2,at=0,f2){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.03);}
let nb=null;function hiss(dur=.2,vol=.15,fr=1800,at=0,q=.8,type='bandpass'){if(!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=type;f.frequency.value=fr;f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.02);}
const S={tap(){tone(520,.08,'triangle',.18);tone(780,.09,'triangle',.12,.04);},good(){[523,659,784,1047].forEach((f,i)=>tone(f,.22,'triangle',.18,i*.075));},no(){tone(300,.16,'triangle',.2,0,220);tone(230,.22,'triangle',.18,.13,170);},pop(){tone(340,.1,'sine',.3,0,820);},click(){hiss(.05,.3,2600);tone(1100,.05,'square',.07);},coin(){tone(988,.09,'square',.07);tone(1319,.4,'square',.07,.08);},
 whistle(){for(let i=0;i<9;i++)tone(2350+(i%2)*170,.05,'square',.05,i*.032);},horn(){tone(233,.75,'sawtooth',.17);tone(294,.75,'sawtooth',.12);tone(349,.75,'square',.05);},splash(v=1){hiss(.45,.3*v,900,0,.5);hiss(.3,.18*v,2600,.05,.5);},stroke(){hiss(.16,.1,1300,0,.7);},drum(){tone(150,.18,'sine',.5,0,70);hiss(.05,.12,500);},clap(){hiss(.07,.26,1500,0,1.1);hiss(.06,.2,2100,.02,1.1);},
 crowd(d=1.6,v=.16){hiss(d,v,1100,0,.4);for(let i=0;i<7;i++)tone(420+seed(i)*420,d*.5,'triangle',.03,seed(i+9)*d*.4,520+seed(i+3)*500);},whoosh(){hiss(.5,.22,700,0,.7);},duck(){tone(880,.09,'square',.07,0,1250);tone(1150,.13,'square',.07,.1,760);},snore(){hiss(.7,.1,260,0,2);},fan(){[392,392,392,523,659,784].forEach((f,i)=>tone(f,i===5?.7:.16,'square',.07,[0,.12,.24,.36,.5,.64][i]));}};
const said=[];let playing=null;const BUF={};
function unpack(){if(unpack.done||!ac)return;unpack.done=1;for(const k in VOICE){const b=atob(VOICE[k].split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ac.decodeAudioData(u.buffer,q=>{BUF[k]=q;},()=>{});}}
// Says a line. Resolves when it is over. onTalk(seconds) moves the right mouth.
function say(id,onTalk){const L=LINES[id];said.push(id);const est=L[0]==='guide'?.35:.6+L[1].length*.043,v=BUF[id];
 if(v&&ac.state==='running'){if(playing)try{playing.stop();}catch(e){}const n=playing=ac.createBufferSource(),g=ac.createGain();g.gain.value=2;n.buffer=v;n.connect(g);g.connect(master);n.start();onTalk&&onTalk(v.duration);return wait(L[0]==='guide'?.35:v.duration+.2);}
 onTalk&&onTalk(est);const p=PITCH[L[0]];if(p&&ac){const syl=L[1].split(/[aeiouy]+/i).length-1;for(let i=0;i<syl;i++){const at=(i+.2)*est/syl/SPEED,f=p*(1+.16*Math.sin(i*1.9+id.length))*(i===syl-1&&/\?$/.test(L[1])?1.3:1);tone(f,.12,'sawtooth',.045,at,f*(.88+seed(i+id.length)*.26));tone(f*2.02,.1,'triangle',.05,at);}}
 return wait(est);}
