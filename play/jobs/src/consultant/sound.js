// All sound is made here. Spoken lines: voice/<id>.mp3 files are packed in by build.js when they exist;
// until then each person hums along in their own voice.
const LINES={
 n_guess:['guide','What makes this line so slow?'],n_ask:['guide','Ask the people in line.'],n_time:['guide','Now time each step.'],n_slowest:['guide','Which step took the longest?'],
 n_pick:['guide','Pick your slides.'],n_check:['guide','Check the numbers first. Apps make mistakes.'],n_fix:['guide','Good catch!'],n_week:['guide','One week later.'],n_retry:['guide','Try a different idea.'],n_pay:['guide','Eight hours of work. Here is your pay.'],
 bo_hi:['bo','Help! My line goes around the block!'],bo_blame:['bo',"It's my slow old freezer. I just know it."],bo_not:['bo',"It's not the freezer? Sorry, freezer."],bo_spoons:['bo','The tiny spoons? No way!'],
 suit:['suit','When I got in this line, I had no beard.'],kid:['kid',"I was six when we got here. Now I'm seven."],gran:['gran','She is on her fourth flavor, dear.'],
 vanilla:['madame',"I'll have... vanilla."],
 vera_hello:['vera','Good morning, team. Show me slides.'],lou_on:['lou','And that was my whole speech. Oh no.'],dev_kevin:['dev','Sorry! Kevin has opinions.'],
 vera_navy:['vera','Finally. A grown-up deck.'],bo_navy:['bo','Huh? What? Is it Monday?'],
 vera_arcade:['vera','Why is it beeping?'],bo_arcade:['bo','High score! High score!'],
 vera_crayon:['vera','Did you use a crayon at work?'],bo_crayon:['bo','This is going on my fridge!'],
 vera_trailer:['vera','I laughed. I cried. Bravo.'],bo_trailer:['bo',"I'm scared of my own shop!"],
 vera_news:['vera',"I'll take two copies."],bo_news:['bo',"I'm in the news! Hi, Mom!"],
 vera_comic:['vera','Why does my chart say pow?'],bo_comic:['bo',"I'm a superhero!"],
 vera_nature:['vera','So peaceful. Approved.'],bo_nature:['bo','Look at them wait. So brave.'],
 vera_karaoke:['vera',"I'm still waiting! For my cone!"],bo_karaoke:['bo','Please stop. The ice cream is melting.'],
 bo_60:['bo','Sixty minutes? My ice cream would be soup!'],vera_60:['vera','Oops. Everybody makes typos. Fix it.'],bo_6:['bo','Six minutes, just for tasting? Wow.'],
 vera_how:['vera','How do you know?'],vera_watch:['vera','You timed it. I love that.'],vera_dice:['vera','A guess? Guess again.'],vera_cat:['vera','Kevin is not a source.'],
 bo_what:['bo','So what should I do?'],bo_tray:['bo','Taste while they wait? So smart!'],bo_giant:['bo',"A giant freezer? I've always wanted one!"],bo_nospoon:['bo','No tasting? In my shop?'],
 vera_tray:['vera','Great. Send the bill.'],vera_giant:['vera',"That's not what the numbers say. But okay."],vera_nospoon:['vera','Hmm. Bold.'],
 bo_good:['bo',"Look at that! Everybody's eating!"],bo_longer:['bo','Brrr! And now the line is longer!'],bo_gone:['bo','The line is gone. So is everybody else.']};
const PITCH={guide:0,bo:150,vera:255,dev:190,lou:285,suit:120,kid:420,gran:235,madame:330};
let ac=null,master=null;
function wake(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.5;const k=ac.createDynamicsCompressor();master.connect(k);k.connect(ac.destination);}catch(e){return;}}if(ac.state==='suspended')ac.resume();unpack();}
addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
function tone(f,dur=.15,type='triangle',vol=.2,at=0,f2){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.03);}
let nb=null;function hiss(dur=.2,vol=.15,fr=1800,at=0,q=.8,type='bandpass'){if(!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=type;f.frequency.value=fr;f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.02);}
const S={tap(){tone(520,.08,'triangle',.18);tone(780,.09,'triangle',.12,.04);},good(){[523,659,784,1047].forEach((f,i)=>tone(f,.22,'triangle',.18,i*.075));},no(){tone(300,.16,'triangle',.2,0,220);tone(230,.22,'triangle',.18,.13,170);},pop(){tone(340,.1,'sine',.3,0,820);},
 tick(){tone(1500,.03,'square',.045);},click(){hiss(.05,.3,2600);tone(1100,.05,'square',.07);},till(){tone(1568,.5,'sine',.2);tone(2093,.6,'sine',.18,.09);hiss(.08,.2,3200);},door(){hiss(.5,.12,700);tone(95,.35,'sawtooth',.06);},coin(){tone(988,.09,'square',.07);tone(1319,.4,'square',.07,.08);},
 honk(){for(const a of[0,.19]){tone(330,.15,'sawtooth',.13,a,265);tone(495,.15,'square',.05,a,400);}},whoosh(){hiss(.4,.16,900);},ring(){for(const a of[0,.16,.32])tone(a===.16?880:660,.2,'sine',.18,a);},purr(){for(let i=0;i<14;i++)hiss(.05,.22,150,i*.06,1.2,'lowpass');},meow(){tone(620,.42,'sawtooth',.07,0,900);tone(900,.35,'triangle',.1,.16,520);},keys(){hiss(.03,.22,3400);},snore(){hiss(.7,.1,260,0,2);hiss(.6,.06,900,.8,2);},yum(){tone(420,.16,'sine',.2,0,560);},bad(){tone(260,.28,'sawtooth',.06,0,130);}};
const JINGLE={navy(){[392,494,587].forEach((f,i)=>tone(f,.8,'sine',.12,i*.16));},arcade(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.1,'square',.06,i*.085));},crayon(){[784,659,784,1047,880].forEach((f,i)=>tone(f,.28,'triangle',.18,i*.14));},trailer(){tone(58,1.7,'sawtooth',.2,0,44);tone(87,1.5,'sawtooth',.12,0,66);hiss(1.1,.3,140,0,.6,'lowpass');},news(){for(let i=0;i<9;i++)hiss(.03,.25,3000+i%3*500,i*.075);tone(2093,.7,'sine',.14,.75);},comic(){hiss(.22,.4,900);[392,523,659].forEach(f=>tone(f,.4,'sawtooth',.06,.05,f*1.01));},nature(){[220,330,415,494].forEach((f,i)=>tone(f,2.2,'sine',.09,i*.3));},karaoke(){[0,.24,.48,.72].forEach(a=>{tone(110,.14,'sine',.34,a,50);hiss(.05,.12,7000,a+.12);});[659,659,784,880].forEach((f,i)=>tone(f,.2,'square',.05,i*.24));}};
const said=[];let playing=null;const BUF={};
// recorded voices are unpacked once, at the first tap
function unpack(){if(unpack.done||!ac)return;unpack.done=1;for(const k in VOICE){const b=atob(VOICE[k].split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);ac.decodeAudioData(u.buffer,q=>{BUF[k]=q;},()=>{});}}
// Says a line. Resolves when it is over. onTalk(seconds) moves the right mouth.
function say(id,onTalk){const L=LINES[id];said.push(id);const est=L[0]==='guide'?.35:.7+L[1].length*.043,v=BUF[id];
 if(v&&ac.state==='running'){if(playing)try{playing.stop();}catch(e){}const n=playing=ac.createBufferSource(),g=ac.createGain();g.gain.value=2;n.buffer=v;n.connect(g);g.connect(master);n.start();onTalk&&onTalk(v.duration);return wait(L[0]==='guide'?.35:v.duration+.2);}
 onTalk&&onTalk(est);const p=PITCH[L[0]];if(p&&ac){const syl=L[1].split(/[aeiouy]+/i).length-1;for(let i=0;i<syl;i++){const at=(i+.2)*est/syl/SPEED,f=p*(1+.16*Math.sin(i*1.9+id.length))*(i===syl-1&&/\?$/.test(L[1])?1.3:1);tone(f,.12,'sawtooth',.045,at,f*(.88+seedR(i+id.length)*.26));tone(f*2.02,.1,'triangle',.05,at);}}
 return wait(est);}
