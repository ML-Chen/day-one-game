/* The rules. No drawing and no page access in this file, so the same code runs in the game, in the
   friends' test plays and in the automatic check (tools: test-maker.mjs).
   Units: 1 = as tall as an ordinary hero. x to the right, y up, the floor is y = 0. Time in seconds. */
'use strict';
const THINGS=['none','mine','box','pizza','pigeon','grandma','shark','rex','toilet','duck','cat','taxi','bagel','sock','cow','homework','broccoli','cactus','brother','ghost','rocket','snowman','banana','clock','cheese','octopus','vacuum','flag','star','tub','door','bed'];
const VERBS=['sit','jump','dodge','catch','fly','push','race'];
const PLACES=['none','street','roofs','moon','sea','kitchen','ice','jungle','volcano','clouds','school','carpet'];
const STYLES=['paper','clay','neon','pixel','chalk'];
const SKIES=['sun','rain','snow','wind','night','stuff'];
const TWISTS=['flip','bounce','grow','dance','chase','trail'];
const NAMES={none:'nothing',mine:'my drawing',box:'thing',pizza:'pizza',pigeon:'pigeon',grandma:'grandma',shark:'shark',rex:'dinosaur',toilet:'toilet',duck:'duck',cat:'cat',taxi:'taxi',bagel:'bagel',sock:'sock',cow:'cow',homework:'homework',broccoli:'broccoli',cactus:'cactus',brother:'little brother',ghost:'ghost',rocket:'rocket',snowman:'snowman',banana:'banana',clock:'alarm clock',cheese:'cheese',octopus:'octopus',vacuum:'robot vacuum',flag:'flag',star:'star',tub:'bathtub',door:'door',bed:'bed'};
const PLURAL={cactus:'cacti',homework:'homework',broccoli:'broccoli',cheese:'cheese',octopus:'octopuses',mine:'my drawings',none:'nothing'};
const many=t=>PLURAL[t]||NAMES[t]+'s';
const PLACE_SAY={none:'nowhere',street:'on my street',roofs:'on the roofs',moon:'on the moon',sea:'under the sea',kitchen:'in the kitchen',ice:'on the ice',jungle:'in the jungle',volcano:'on a volcano',clouds:'in the clouds',school:'at school',carpet:'on the carpet'};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
function rng(seed){let s=(seed*2654435761>>>0)||1;const f=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296};for(let i=0;i<8;i++)f();f.i=n=>f()*n|0;f.of=a=>a[f()*a.length|0];return f}

/* ---------- settings of one game ---------- */
const G0=30,JSTD=2.6;
const FAIR={sit:9,jump:14,dodge:40,catch:400,fly:14,push:8,race:14},NSTD={sit:0,jump:6,dodge:18,catch:14,fly:8,push:4,race:6};
const SIZES=[1,.15,.5,1.6,2.5,6],SPEEDS=[1,.12,.5,1.7,7],JUMPS=['std','over',.3,90,1,1.5,2,2.5,3,3.5,4,5,6,8,10,12];
// every setting that can differ from the plain game: name, list of values (first = plain)
const FIELDS=[['n','num'],['os',SIZES],['hs',SIZES],['ov',SPEEDS],['hv',SPEEDS],['jump',JUMPS],['touch',['ouch','point','grump','bounce','join','push','vanish','near']],['floor',['ok','none','glue','all']],['goalAt',['ok','sky','under','nose']],['cam',['follow','stuck','eye','far']],['need',[0,-1,3,5,10,20]],['who',['one','all']],['start',['ok','on']],['walls',[1,0]],['tw','bits'],['gh',[0,1]],['snd',[0,1,2,3,4,5,6,7]],['gs',SIZES],['far',[1,0,12]]];
const touch0=v=>v==='catch'?'point':v==='push'?'push':'ouch';
function plain(b={}){const v=b.verb||'sit';const s={hero:'pizza',verb:v,obj:'none',goal:'none',place:'none',style:'paper',sky:'sun',seed:1};Object.assign(s,b);for(const[k,l]of FIELDS)if(s[k]===undefined)s[k]=k==='n'?(s.obj==='none'?0:NSTD[s.verb]):k==='touch'?touch0(s.verb):k==='tw'?0:l[0];return s}
const tw=(s,k)=>!!(s.tw>>TWISTS.indexOf(k)&1);
const setTw=(s,k,on=1)=>{const b=1<<TWISTS.indexOf(k);s.tw=on?s.tw|b:s.tw&~b};
const gravOf=s=>s.place==='moon'?.3:s.place==='sea'?.42:1;
const jumpNeed=s=>(s.obj==='none'?0:s.os*.86)+Math.max(.9,s.hs*.55)+.75;
const jumpSpeed=s=>{const g=G0*gravOf(s);return s.jump==='std'?Math.sqrt(2*G0*JSTD):s.jump==='over'?Math.sqrt(2*g*Math.max(1.7,jumpNeed(s)+(tw(s,'grow')?.8:0))):Math.sqrt(2*(s.jump>40?G0:g)*s.jump)};
const jumpHigh=s=>jumpSpeed(s)**2/(2*G0*gravOf(s));

/* ---------- from a request to a game: it does what was said, not what was meant ---------- */
// req: hero, verb, obj, goal, place, style, st:{hero:[],obj:[],goal:[],place:[]}, seed.   Missing words are guessed badly, on purpose.
const STICK={big:['size',6],tiny:['size',.15],fast:['speed',7],slow:['speed',.12],many:['n',400],s2:['size',.5],s3:['size',1.6],s4:['size',2.5],v1:['speed',.5],v2:['speed',1],v3:['speed',1.7],n1:['n',1],n3:['n',3],n7:['n',7],n12:['n',12],high:['jump',90],over:['jump','over'],ouch:['touch','ouch'],point:['touch','point'],join:['touch','join'],bounce:['touch','bounce'],reach:['at','ok'],up:['at','sky'],far:['far',12],near:['far',0]};
function makeSpec(q){
  const r=rng((q.seed||1)*7+3),b={hero:q.hero&&q.hero!=='none'?q.hero:r.of(['sock','cheese','box','broccoli']),verb:q.verb||'sit',obj:q.obj||'none',goal:q.goal||'none',place:q.place||'none',style:q.style||'paper',sky:q.sky||'sun',seed:q.seed||1},s=plain(b),st=q.st||{},said={};
  const put=(slot,k)=>{const a=STICK[k];if(!a){if(TWISTS.includes(k))setTw(s,k);else if(SKIES.includes(k))s.sky=k;return}said[slot+a[0]]=1;
    if(slot==='hero'){if(a[0]==='size')s.hs=a[1];if(a[0]==='speed')s.hv=a[1];if(a[0]==='jump')s.jump=a[1];if(a[0]==='n'){s.who='all';s.obj=s.obj==='none'?s.hero:s.obj}}
    if(slot==='obj'){if(a[0]==='size')s.os=a[1];if(a[0]==='speed')s.ov=a[1];if(a[0]==='n')s.n=a[1];if(a[0]==='touch')s.touch=a[1]}
    if(slot==='goal'){if(a[0]==='size')s.gs=a[1];if(a[0]==='at')s.goalAt=a[1];if(a[0]==='far')s.far=a[1]}};
  for(const slot of['hero','obj','goal','place'])for(const k of st[slot]||[])put(slot,k);
  if(s.obj==='none'){s.n=0}
  if(s.verb==='sit')return s;
  let k=0;const V=s.verb,side=V==='jump'||V==='dodge'||V==='catch'||V==='fly';
  // follows directly from the words
  if(s.obj!=='none'&&s.obj===s.hero&&V!=='push'&&V!=='catch'){s.who='all';k++}
  if(s.goal!=='none'&&s.goal===s.obj&&s.touch==='ouch'&&(V==='jump'||V==='fly'||V==='race')){s.gh=1;k++}
  if(s.goal==='none'&&V!=='push'&&V!=='catch'){s.need=-1;k++}
  if(s.place==='clouds'&&(V==='jump'||V==='dodge'||V==='catch')){s.floor='none';k++}
  if(s.place==='moon'&&V==='jump'&&!saidJ())k++;
  if(problems(s).some(p=>p.hard))k++;
  function saidJ(){return said.herojump}
  // things nobody said, so the assistant guessed
  const c=[];
  if(s.obj!=='none'&&s.touch==='ouch'&&!said.objtouch)c.push(()=>{s.touch='point'},()=>{s.touch='point'});
  if(V==='jump'&&!said.herojump&&s.obj!=='none'&&s.place!=='moon')c.push(()=>{s.jump=.3});
  if(s.goal!=='none'&&!said.goalat&&(V==='jump'||V==='fly'||V==='race'))c.push(()=>{s.goalAt='sky'});
  if(V==='jump'||V==='fly'||V==='race')c.push(()=>{s.cam='stuck'});
  if(s.obj!=='none'&&(V==='jump'||V==='fly'))c.push(()=>{s.start='on'});
  if(V==='push')c.push(()=>{s.walls=0},()=>{s.touch='ouch'});
  if(V==='catch')c.push(()=>{s.need=-1},()=>{s.touch='ouch'});
  if(V==='dodge')c.push(()=>{s.ov=7});
  const cl=Object.keys(said).length,u=r(),want=k>=2?0:k===1?(u<.3-cl*.12?1:0):(u<.2+cl*.25?0:u<.85+cl*.1?1:2);// the more was said, the less has to be guessed
  for(let i=0;i<want&&c.length;i++){const j=r.i(c.length);c.splice(j,1)[0]()}
  return s}

/* ---------- what is wrong with a game (the page never tells the child; it only orders the choices) ---------- */
// can one well timed jump carry the hero over one thing? (with a little room for small mistakes)
function clears(s,h){const v=5*clamp(s.hv,.12,7),g=G0*gravOf(s),R=.38*s.os+.36*s.hs;for(let i=0;i<=10;i++){const dx=R*i/10,y=h-.5*g*(dx/v+.05)**2+.46*s.hs-.42*s.os;if(y*y+dx*dx<R*R||y<0)return false}return true}
function problems(s){const o=[],V=s.verb,add=(at,a,hard=1)=>o.push({at,a,hard});
  if(V==='sit'){add('hero','verb');return o}
  const run=V==='jump'||V==='fly'||V==='race',side=V==='jump'||V==='dodge'||V==='catch';
  if(side&&s.floor!=='ok')add('floor','floor',s.floor!=='all');
  if(s.start==='on'&&s.n>0&&(V==='jump'||V==='fly')&&s.touch!=='point'&&s.touch!=='join'&&s.touch!=='near')add('obj','start');
  if(V==='jump'){const h=jumpHigh(s);if(s.floor==='ok'&&(h>7.5&&s.jump!=='over'||(s.obj!=='none'&&s.n>0&&h<jumpNeed(s)-.25)||h<1.2))add('hero','jump');else if(s.floor==='ok'&&s.obj!=='none'&&s.n>0&&s.touch==='ouch'&&s.os<=2.5&&s.hs<=2&&s.hv>=.3&&!clears(s,h)){if(s.hv<1)add('hero','speed');else if(s.os>1)add('obj','size');else if(s.hs>1)add('hero','size');else add('hero','jump')}}
  if(V==='fly'&&s.jump===90)add('hero','jump');
  if(s.obj!=='none'&&s.n>FAIR[V])add('obj','n');
  if(s.obj==='none'&&V==='push')add('hero','obj');if(s.obj==='none'&&V==='catch')add('hero','obj');
  if(s.n===0&&s.obj!=='none'&&(V==='push'||V==='catch'))add('obj','n');
  if(s.hs>2)add('hero','size');if(s.hs<.3&&(V==='push'||V==='catch'))add('hero','size');
  if(s.obj!=='none'){if(s.os>({jump:2.5,dodge:1.7,catch:2.6,fly:1.6,push:1.7,race:1.6}[V]))add('obj','size');if(s.os<.3&&V==='push')add('obj','size')}
  if(s.hv>2||s.hv<.3)add('hero','speed');if(s.ov>2&&s.n&&s.obj!=='none')add('obj','speed');if(s.ov<.3&&(V==='catch'))add('obj','speed');
  if(run&&s.goal!=='none'&&s.need!==-1){if(s.goalAt==='sky'||s.goalAt==='under')add('goal','at');if(s.gh)add('goal','gh');if(s.far===12)add('goal','far')}
  if(run&&s.goalAt==='nose')add('goal','at',0);
  if(s.need===-1)add(s.goal==='none'||V==='catch'?'score':'score','need');
  if(V==='push'&&!s.walls)add('edge','walls');
  if((V==='push'||V==='catch')&&(s.touch==='ouch'||s.touch==='bounce'||s.touch==='vanish'||s.touch==='near'||s.touch==='join'&&V==='push')&&s.obj!=='none')add('obj','touch');
  if(run&&(s.cam==='stuck'||s.cam==='eye'))add('cam','cam');
  if(s.cam==='far')add('cam','cam',0);
  if(s.who==='all'&&s.obj!=='none'&&V!=='push')add('obj','who',V==='jump'?0:1);
  if(V==='push'&&s.goal!=='none'&&s.obj!=='none'&&s.gs<.5*s.os)add('goal','size');
  if(V==='race'&&s.obj!=='none'&&s.n>0&&s.touch==='ouch'&&s.ov<=2&&s.hv>=.3&&s.ov*.73>s.hv*.9)add(s.ov>1?'obj':'hero','speed');
  if((V==='jump'||V==='dodge'||V==='fly'||V==='race')&&s.obj!=='none'&&(s.touch==='point'||s.touch==='grump'))add('obj','touch',0);
  return o}

/* ---------- ways to say what should happen. v = a vague word: it is done to the letter ---------- */
const nextN=s=>Math.max(0,s.n-1);
function ways(s,at){const V=s.verb,o=s.obj,O=NAMES[o]||o,Os=many(o),H=NAMES[s.hero],g=NAMES[s.goal],A=[];
  const grp=(a,...l)=>A.push({a,l:l.filter(Boolean)}),w=(id,say,set,vague=0)=>({id,say,set,v:vague});
  const size=(k,who,ref)=>[w('big','Bigger!',s=>{s[k]=6},1),w('tiny','Smaller!',s=>{s[k]=.15},1),w('s2','As small as a mouse',s=>{s[k]=.5}),w('s1','As big as '+ref,s=>{s[k]=1}),w('s3','As big as a door',s=>{s[k]=1.6})];
  const speed=k=>[w('fast','Faster!',s=>{s[k]=7},1),w('slow','Slower!',s=>{s[k]=.12},1),w('v1','Walking speed',s=>{s[k]=.5}),w('v2','Bicycle speed',s=>{s[k]=1}),w('v3','Subway speed',s=>{s[k]=1.7})];
  if(at==='hero'){
    if(V==='sit')grp('verb',...['jump','dodge','catch','fly','push','race'].map(v=>w('verb_'+v,{jump:'Make it jump',dodge:'Make it dodge',catch:'Make it catch',fly:'Make it fly',push:'Make it push',race:'Make it race'}[v],s=>{s.verb=v;s.touch=touch0(v);if(s.obj==='none')s.obj=s.hero==='shark'?'duck':'shark';s.n=NSTD[v];if(s.goal==='none')s.goal=v==='push'?'tub':'flag';if(s.place==='none')s.place='street'})));
    if((V==='push'||V==='catch')&&o==='none')grp('obj',...['shark','duck','sock','cheese'].map(t=>w('obj_'+t,NAMES[t]+'!',s=>{s.obj=t;s.n=NSTD[V]})));
    if(V==='jump'||V==='fly')grp('jump',w('high',V==='fly'?'Fly higher!':'Jump higher!',s=>{s.jump=90},1),V==='jump'&&w('low','Not so high!',s=>{s.jump=.3},1),V==='jump'&&w('show','This high',s=>{s.jump='over'}),w('over',V==='fly'?'Fly where I touch':o==='none'?'Jump as high as a door':'Jump over the '+O,s=>{s.jump=V==='fly'?'std':'over'}));
    grp('size',...size('hs',H,'a cat'));grp('speed',...speed('hv'));
    grp('extra',w('grow','Grow when you score',s=>setTw(s,'grow',!tw(s,'grow'))),w('trail','Leave a rainbow',s=>setTw(s,'trail',!tw(s,'trail'))),w('snd','Another sound',s=>{s.snd=(s.snd+1)%8}))}
  if(at==='obj'&&o!=='none'){
    if(s.start==='on')grp('start',w('away','Go away!',s=>{s.n=0;s.start='ok'},1),w('later','Start later!',s=>{s.start='on';s.seed=(s.seed+1)%8},1),w('there','Start over there',s=>{s.start='ok'}));
    grp('n',w('more',o==='none'?'More!':'More '+Os+'!',s=>{s.n=400},1),s.n>1&&w('fewer','Fewer '+Os+'!',s=>{s.n=nextN(s)},1),w('n1','One '+O,s=>{s.n=1}),w('n3','Three '+Os,s=>{s.n=3}),w('n7','Seven '+Os,s=>{s.n=7}),w('n12','Twelve '+Os,s=>{s.n=12}));
    if(V==='catch'||V==='push')grp('touch',w('bad','Be careful!',s=>{s.touch='grump'},1),V==='catch'?w('point','Catch it for a point',s=>{s.touch='point'}):w('push','It rolls when I push',s=>{s.touch='push'}),w('ouch','Touching it hurts',s=>{s.touch='ouch'}),w('bounce','Bounce off it',s=>{s.touch='bounce'}));
    else grp('touch',w('bad','That one is bad!',s=>{s.touch='grump'},1),w('ouch','Touching it hurts',s=>{s.touch='ouch'}),w('point','Touching it is a point',s=>{s.touch='point'}),w('bounce','Bounce off it',s=>{s.touch='bounce'}),w('join','It follows me',s=>{s.touch='join'}));
    if(s.who==='all')grp('who',w('stopit','Stop that!',s=>{s.ov=.12;},1),w('one','Only my '+H+' listens to me',s=>{s.who='one'}));
    grp('size',...size('os',O,'my '+H));grp('speed',...speed('ov'));
    grp('extra',w('chase','Chase me',s=>setTw(s,'chase',!tw(s,'chase'))),w('dance','Dance!',s=>setTw(s,'dance',!tw(s,'dance'))))}
  if(at==='goal'){
    grp('at',w('lower','Lower!',s=>{s.goalAt=s.goalAt==='under'?'under':'under'},1),w('closer','Closer!',s=>{s.goalAt='nose'},1),w('ok','Where my '+H+' can reach it',s=>{s.goalAt='ok'}));
    if(s.gh)grp('gh',w('nice','Be nice!',s=>{s.gh=1;s.touch='point'},1),w('win','Touch this one to win',s=>{s.gh=0}));
    grp('far',w('further','Farther away!',s=>{s.far=12},1),w('mid','One minute away',s=>{s.far=1}),w('short','Half as far',s=>{s.far=0}));
    grp('size',...size('gs',g,'my '+H))}
  if(at==='floor'){grp('floor',w('hold','Hold on to it!',s=>{s.floor='glue'},1),s.obj!=='none'&&w('all','Hold up the '+Os,s=>{s.floor=s.floor},1),w('solid','Hold up my '+H,s=>{s.floor='ok'}));grp('extra',w('bouncy','Bouncy floor',s=>setTw(s,'bounce',!tw(s,'bounce'))),w('flip','Upside down',s=>setTw(s,'flip',!tw(s,'flip'))))}
  if(at==='edge')grp('walls',w('stay','Stay!',s=>{s.touch='bounce'},1),w('wall','Put a fence here',s=>{s.walls=1}));
  if(at==='cam')grp('cam',w('look','Look at my '+H+'!',s=>{s.cam='eye'},1),w('zoom','Show more!',s=>{s.cam='far'},1),w('follow','Follow my '+H,s=>{s.cam='follow'}));
  if(at==='score')grp('need',w('end','End it!',s=>{s.n=0;s.need=-1},1),...(V==='catch'?[w('need5','Catch five to win',s=>{s.need=5}),w('need10','Catch ten to win',s=>{s.need=10})]:[w('goalwin',(s.goal==='none'?'Put a flag at the end':'Touch the '+g+' to win'),s=>{s.need=0;if(s.goal==='none')s.goal='flag'})]));
  if(at==='sky'){grp('sky',...SKIES.filter(k=>k!=='stuff'||o!=='none').map(k=>w('sky_'+k,{sun:'Sunshine',rain:'Rain',snow:'Snow',wind:'Wind',night:'Night',stuff:'Raining '+Os}[k],s=>{s.sky=k})));grp('place',...PLACES.slice(1).map(p=>w('place_'+p,PLACE_SAY[p],s=>{s.place=p;if(s.floor==='none'&&p!=='clouds')s.floor='ok'})));grp('style',...STYLES.map(p=>w('style_'+p,{paper:'Cut paper',clay:'Clay',neon:'Neon light',pixel:'Pixels',chalk:'Chalk'}[p],s=>{s.style=p})))}
  // most likely trouble first
  const P=problems(s).filter(p=>p.at===at).map(p=>p.a);A.sort((a,b)=>(P.includes(b.a)?1:0)-(P.includes(a.a)?1:0));
  return A}
const CLEAR={verb:'verb_jump',obj:'obj_shark',jump:'over',size:'s1',speed:'v2',n:'n3',touch:null,start:'there',who:'one',at:'ok',gh:'win',far:'mid',floor:'solid',walls:'wall',cam:'follow',need:null};
function clearFix(s,p){const g=ways(s,p.at).find(g=>g.a===p.a);if(!g)return null;let id=CLEAR[p.a];if(p.a==='touch')id=s.verb==='catch'?'point':s.verb==='push'?'push':'ouch';if(p.a==='need')id=s.verb==='catch'?'need5':'goalwin';return g.l.find(o=>o.id===id)||g.l.find(o=>!o.v)}
function applyWay(s,w){const t={...s};w.set(t);if(t.verb==='catch'&&t.obj==='none')t.n=0;return t}
const sameSpec=(a,b)=>Object.keys(a).every(k=>a[k]===b[k]);

/* ---------- share code: settings to a row of pictures (each picture = 5 bits) and back ---------- */
const BASE=[['hero',THINGS],['verb',VERBS],['obj',THINGS],['goal',THINGS],['place',PLACES],['style',STYLES],['sky',SKIES]];
function encode(s0){const s={...s0},p=plain({hero:s.hero,verb:s.verb,obj:s.obj,goal:s.goal,place:s.place,style:s.style,sky:s.sky,seed:s.seed});let v=2n;const push=(x,m)=>{v=v*BigInt(m)+BigInt(x)};
  FIELDS.forEach(([k,l],i)=>{if(s[k]===p[k])return;if(l==='num')push(clamp(s[k],0,511),512);else if(l==='bits')push(s[k]&63,64);else push(Math.max(0,l.indexOf(s[k])),l.length);push(i,FIELDS.length);v=v*2n+1n});
  push((s.seed||0)%8,8);for(const[k,l]of BASE)push(Math.max(0,l.indexOf(s[k])),l.length);
  const out=[];let x=v,c=7;while(x>0n){const d=Number(x%31n);out.push(d+1);c=(c*5+d+1)%961;x/=31n}out.push(c%31+1,(c/31|0)+1);return out}
function decode(a){try{if(!Array.isArray(a)||a.length<5||a.length>40)return null;let c=7,v=0n;const n=a.length-2;for(let i=0;i<a.length;i++)if(!(a[i]>=1&&a[i]<=31))return null;for(let i=0;i<n;i++)c=(c*5+a[i])%961;if(c%31+1!==a[n]||(c/31|0)+1!==a[n+1])return null;for(let i=n-1;i>=0;i--)v=v*31n+BigInt(a[i]-1);
  const pop=m=>{const r=Number(v%BigInt(m));v/=BigInt(m);return r},b={};for(const[k,l]of BASE.slice().reverse())b[k]=l[pop(l.length)];b.seed=pop(8);const s=plain(b);let guard=0;while(v>1n&&pop(2)===1){if(guard++>30)return null;const f=FIELDS[pop(FIELDS.length)];s[f[0]]=f[1]==='num'?Math.min(400,pop(512)):f[1]==='bits'?pop(64):f[1][pop(f[1].length)]}
  if(v!==1n)return null;return sane(s)}catch(e){return null}}
// anything read from a saved game or a code is checked before use
function sane(o){if(!o||typeof o!=='object')return null;const s={};for(const[k,l]of BASE)s[k]=l.includes(o[k])?o[k]:l[0];if(s.hero==='none')s.hero='pizza';s.seed=(o.seed|0)&7;const p=plain(s);for(const[k,l]of FIELDS)if(o[k]!==undefined){if(l==='num')p[k]=clamp(o[k]|0,0,400);else if(l==='bits')p[k]=o[k]&63;else if(l.includes(o[k]))p[k]=o[k]}if(p.obj==='none')p.n=0;return p}
const codeText=a=>a.map(d=>'0ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[d]).join(''),textCode=t=>[...String(t).toUpperCase()].map(c=>'0ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.indexOf(c));

/* ---------- the running game ---------- */
class Sim{
  constructor(s,vw=12,vh=8,skipLayout){this.s=s;this.V=s.verb;this.vw=vw;this.vh=vh;this.t=0;this.r=rng(s.seed*31+7+VERBS.indexOf(s.verb));this.ev=[];this.won=0;this.wonT=0;this.pts=0;this.prog=0;this.st={bonks:0,at:[],taps:0,top:0,joined:0,big:0,falls:0,near:0,lost:0,laps:0,laugh:0,moves:0,bounces:0,pop:0};
    this.h={x:0,y:0,vx:0,vy:0,gr:1,b:0,inv:0,s:s.hs,a:0,cx:0,cy:0,hold:0,buf:0,coy:0};this.e=[];this.stars=[];this.tail=[];this.g=null;this.seg=null;this.L=1;this.grav=G0*gravOf(s);this.in={d:0,tap:0,x:null,y:null,ax:0,ay:0};this.idle=0;this.wind=s.sky==='wind'?1:0;
    if(!skipLayout)this.layout();this.h.px=this.h.x;this.h.py=this.h.y;for(const e of this.e){e.px=e.x;e.py=e.y}}
  get heroR(){return .36*this.h.s}
  say(k,x,y,v){if(this.ev&&this.ev.length<200)this.ev.push({k,x,y,v})}
  layout(){const s=this.s,r=this.r,h=this.h,R=.38*s.os,n=s.n,V=this.V;
    const E=(x,y,o={})=>{const e={x,y,vx:0,vy:0,r:R,s:s.os,x0:x,y0:y,ph:r()*TAU,k:s.obj,on:1,a:0,m:0,hit:0,...o};this.e.push(e);return e};
    if(V==='sit'){this.L=1;return}
    if(V==='jump'){const v=this.v0=5*clamp(s.hv,.12,7),J=clamp(jumpHigh(s),1.7,7.5),air=2*Math.sqrt(2*J/this.grav),vs=5*clamp(s.hv,.5,1.7);const sp=this.sp=Math.max(6.4,vs*(air+.72)+(s.os-1)*1.6+(tw(s,'chase')?1.2:0));
      const m=Math.min(n,FAIR.jump),k=s.far===0?.5:1;this.L=10+Math.max(4,m||4)*sp*(s.far===12?12:1)+4;if(s.far===0)this.L=Math.max(24,this.L*.6);
      this.seg=[];// floor pieces: x0,x1,height ; a missing piece is a hole
      let x=-30;const step=r.i(3),g0=(this.L-14)/Math.max(1,m);let cx=12+.5*g0;for(let i=0;i<m;i++){
        const mode=r.i(3);const amp=Math.min(.45,.18*sp-.8);E(cx,0,{m:mode,amp:mode===2?Math.max(0,Math.min(.9,sp*.09)):mode===1?.45:0});
        let g1=g0;if(n<=FAIR.jump&&i<m-1&&s.floor==='ok'&&J>=1.7&&J<8&&s.hs<2&&i%2===step%2&&g0>6&&s.far!==12){const w=Math.min(1.7,vs*air*.32);g1=Math.max(g0*1.3,vs*(air*2+1.25)+w*.5);const mid=cx+g1*.5;this.seg.push([x,mid-w/2,0]);x=mid+w/2;this.L+=g1-g0}cx+=g1}
      this.seg.push([x,this.L+400,0]);
      for(let i=m;i<n;i++){E(10+r()*(this.L-8),0,{m:r.i(3),amp:.3})}
      if(s.start==='on'&&this.e[0]){this.e[0].x=this.e[0].x0=.1;this.e[0].m=0}
      if(n<=FAIR.jump)for(const e of this.e){const jh=Math.min(J,5);for(let i=-2;i<=2;i++)this.stars.push({x:e.x0+i*air*vs*.17,y:.5+jh*(1-(i/2.4)**2)*.95,on:1})}
      this.goal(this.L,0)}
    if(V==='fly'){this.v0=4.4*clamp(s.hv,.12,7);const m=Math.min(n,FAIR.fly),sp=this.sp=4.6+(s.os-1)*1.5;this.L=10+Math.max(5,m||5)*sp*(s.far===12?12:1)+3;if(s.far===0)this.L=Math.max(22,this.L*.6);h.y=this.vh*.5;let ly=.5;
      for(let i=0;i<m;i++){let y=r();if(Math.abs(y-ly)<.2)y=(y+.4)%1;if(i%3===(m>2?1:0))y=-.62/(this.vh-2);else if(i%6===3)y=1;ly=y;const x=10+(i+.5)*(this.L-12)/m;E(x,.9+y*(this.vh-2),{m:y<0||y===1?0:r.i(3),amp:.9});const gy=y>.5?.25+r()*.15:.65+r()*.15;for(let j=-1;j<=1;j++)this.stars.push({x:x+j*.8,y:this.vh*gy+(1-Math.abs(j))*.2,on:1})}
      this.hoops=[];if(m>1&&n<=FAIR.fly)for(let i=0;i<m-1;i+=2){const x=10+(i+1)*(this.L-12)/m;this.hoops.push({x,y:this.vh*(.3+.42*r()),on:1})}
      for(let i=m;i<n;i++)E(8+r()*(this.L-6),r()*this.vh,{m:r.i(3),amp:.4});
      if(s.start==='on'&&this.e[0]){this.e[0].x=this.e[0].x0=.1;this.e[0].y0=h.y;this.e[0].m=0}
      this.goal(this.L,this.vh*.4)}
    if(V==='dodge'){this.T=s.far===0?10:s.far===12?40:16;this.L=this.T;this.q=[];const f=this.fw=Math.min(this.vw/2-.6,6);for(let i=0;i<n;i++)this.q.push({t:.8+(i+r()*.6)*(this.T-2.2)/Math.max(1,n),x:(r()*2-1)*f,aim:r()<.45,v:.85+r()*.4,side:r()<.18});this.qi=0;this.pt=0}
    if(V==='catch'){this.fw=Math.min(this.vw/2-.6,6);this.need=s.need>0?s.need:s.need<0?1e9:s.far===0?6:12;this.next=.5;this.gap=clamp(13/Math.max(1,n),.03,2.2);this.L=this.need;this.k=0;this.bad=s.obj==='cactus'?'clock':'cactus'}
    if(V==='push'){const land=this.vw>this.vh;this.aw=land?Math.min(12,this.vw-1.6):Math.min(8.2,this.vw-1);this.ah=land?Math.min(6.4,this.vh-1.5):Math.min(10,this.vh-3);h.x=0;h.y=-this.ah*.32;h.gr=1;this.need=n;this.L=Math.max(1,n);this.G={x:land?this.aw*.33:0,y:land?this.ah*.1:this.ah*.3,r:1.25*Math.min(2,Math.max(.6,s.gs))};
      for(let i=0;i<n;i++){let x,y,c=0;do{x=(r()-.5)*(this.aw-2.4);y=(r()-.5)*(this.ah-2.4)}while(c++<60&&(Math.hypot(x-h.x,y-h.y)<1.7||Math.hypot(x-this.G.x,y-this.G.y)<this.G.r+1||n<40&&this.e.some(e=>Math.hypot(e.x-x,e.y-y)<R*2.2)));E(x,y)}
      if(s.goal!=='none')this.g={x:this.G.x,y:this.G.y,k:s.goal}}
    if(V==='race'){this.v0=21*clamp(s.hv,.12,7);this.L=s.far===12?4200:s.far===0?190:360;h.y=0;h.vx=0;h.x=0;h.z=0;this.road=2.1;this.pads=[];const base=21*clamp(s.ov,.12,7);
      for(let i=0;i<n;i++){const e=E(((i*2+1)%5-2)*.72,0);e.z=this.gridZ(i)+r()*4;e.v=base*(.56+.17*r());e.lane=e.x;e.next=1+r()*2}
      for(let i=0;i<5;i++)this.pads.push({z:this.L*(.12+i*.17)+r()*12,x:(r.i(3)-1)*1.25,on:1});this.curve=[r()*2-1,r()*2-1,r()*2-1,r()*TAU];this.ramps=[.2,.46,.72].map((k,i)=>({z:this.L*k+r()*10,x:(r.i(3)-1)*1.15}));this.goal(this.L,0)}
    if(this.stars.length>60)this.stars.length=60}
  goal(x,y){const s=this.s;if(s.goal==='none'){this.g=null;return}this.g={x,y,k:s.goal,s:s.gs};if(s.goalAt==='sky')this.g.y=this.V==='fly'?this.vh+7:9.5;if(s.goalAt==='under')this.g.y=-2.6;if(s.goalAt==='nose')this.g.x=this.V==='race'?14:1.7}
  floorAt(x){if(!this.seg)return 0;for(const g of this.seg)if(x>=g[0]&&x<=g[1])return g[2];return null}
  curveAt(z){const c=this.curve;return Math.sin(z*.021+c[3])*(.6+.4*c[0])+Math.sin(z*.047+c[1]*3)*.5}
  hit(e){const s=this.s,h=this.h;if(e.hit>0)return;const T=s.touch;
    if(T==='ouch'){if(h.inv<=0){this.bonk(e);return}}
    else if(T==='point'||T==='grump'){e.on=0;this.pts++;this.st.pop++;this.say(T==='grump'?'grump':'point',e.x,e.y+.5,this.pts);if(tw(s,'grow')){h.s=Math.min(h.s*1.12,2.6*s.hs);this.st.big++}}
    else if(T==='join'){e.on=0;this.tail.push({k:e.k,s:e.s});this.st.joined++;this.st.laugh++;this.say('join',e.x,e.y+.5,this.tail.length)}
    else if(T==='bounce'){e.hit=.5;this.st.bounces++;this.st.laugh+=.4;if(this.V==='jump'){h.vy=Math.max(9,Math.abs(h.vy)*.9);h.gr=0}else{h.vy=5;const dx=Math.sign(h.x-e.x)||1;h.vx=dx*7}this.say('boing',e.x,e.y+.5)}
    else if(T==='vanish'){e.on=0;this.say('pop',e.x,e.y+.5)}}
  bonk(e){const h=this.h;h.b=.75;h.inv=1.5;this.st.bonks++;this.st.at.push(+(this.prog).toFixed(3));this.st.laugh+=.15;h.vy=7;h.vx=-3;h.a=0;this.tail.length=0;this.say('bonk',h.x,h.y+.5,e?e.s:1);
    if(this.V==='dodge')this.pt=Math.max(0,this.pt-1.6);
    if(this.V==='catch'){const l=Math.min(this.pts,2);this.pts-=l;this.k-=l;if(l)this.say('drop',h.x,h.y+1,l)}
    if(tw(this.s,'grow'))h.s=Math.max(this.s.hs,h.s*.8)}
  win(){if(this.won)return;this.won=1;this.wonT=0;this.say('win',this.h.x,this.h.y)}
  step(dt=1/60){const s=this.s,h=this.h,I=this.in,V=this.V;this.t+=dt;h.px=h.x;h.py=h.y;h.pz=h.z;for(const e of this.e){e.px=e.x;e.py=e.y;e.pz=e.z}
    if(I.tap){this.st.taps++;this.idle=0}else if(!I.d&&!I.ax&&!I.ay)this.idle+=dt;else this.idle=0;
    if(this.won){this.wonT+=dt;h.vy-=this.grav*dt;if(V!=='push'&&V!=='race'&&V!=='fly'){h.y+=h.vy*dt;const f=0;if(h.y<=f&&s.floor!=='none'){h.y=f;h.vy=6.2;this.say('hop',h.x,h.y)}}I.tap=0;return}
    if(h.inv>0&&h.b<=0)h.inv-=dt;if(h.b>0){h.b-=dt;h.be=h.b<=0?1:0}else h.be=0;
    this['go_'+V](dt);I.tap=0;
    if(h.y>this.st.top){this.st.top=h.y}
  }
  go_sit(dt){const h=this.h;if(this.in.tap)this.say('blink',h.x,h.y)}
  goalTouch(d){const s=this.s,h=this.h,g=this.g;if(!g)return;const R=.62*Math.max(.5,Math.min(3,g.s||1));
    const near=Math.abs(h.x-g.x)<R+this.heroR&&Math.abs((h.y+.4*h.s)-(g.y+.5))<R+.35+this.heroR;if(!near&&!(this.V==='jump'&&s.goalAt==='ok'&&!s.gh&&s.need!==-1&&h.x>=g.x&&h.x<g.x+2&&h.y<Math.min(this.vh-1,6.5))){g.in=0;return}
    if(s.gh){if(h.inv<=0){this.bonk({s:1});h.back=5}return}
    if(s.need===-1){if(!g.in){this.say('nothing',g.x,g.y+1)}g.in=1;return}
    this.win()}
  go_jump(dt){const s=this.s,h=this.h,I=this.in,g=this.grav;
    if(I.tap)h.buf=.13;else h.buf-=dt;
    if(h.b>0||h.be){h.vy-=g*dt;h.y+=h.vy*dt;const f=this.floorAt(h.x);if(h.y<0&&s.floor!=='none'){h.y=Math.max(h.y,f===null?-3:0);if(f!==null)h.vy=0}h.a-=dt*10;
      if(h.b<=0){// back up to a safe spot before what hit it
        const sx=h.hx!==undefined?h.hx:h.x;let nx=Math.max(0,sx-(h.back||3.6));h.back=0;if(s.start==='on')nx=0;let c=0;while(c++<40&&(this.floorAt(nx)===null||this.e.some(e=>e.on&&Math.abs(e.x-nx)<e.r+1.1&&s.start!=='on'&&s.n<=FAIR.jump)))nx=Math.max(-2,nx-.4);h.x=nx;h.y=Math.max(0,this.floorAt(nx)||0);h.vy=0;h.a=0;h.gr=1;h.inv=s.start==='on'?.12:.55;h.hx=undefined;this.say('back',h.x,h.y)}
      this.movers(dt);return}
    // wind pushes back and forth a little; the bouncy floor hops by itself
    let v=this.v0*(this.wind?1+.22*Math.sin(this.t*.9):1);if(s.goalAt!=='ok'&&this.g&&h.x>this.L+3&&s.goalAt!=='nose')v=0;if(s.sky==='snow'&&h.gr)v*=1.12;
    h.vx=v;h.x+=v*dt;
    const was=h.y,f=this.floorAt(h.x);
    if(h.gr){h.coy=.09;h.vy=0;h.lx=h.x}else h.coy-=dt;
    if(h.buf>0&&(h.gr||h.coy>0)&&s.floor!=='glue'){h.vy=jumpSpeed(s);h.gr=0;h.coy=0;h.buf=0;h.hold=1;this.say(s.jump===90?'launch':'jump',h.x,h.y,jumpHigh(s));this.st.moves++;if(s.who==='all')for(const e of this.e)if(e.on&&Math.abs(e.x-h.x)<14){e.vy=Math.sqrt(2*g*Math.min(jumpHigh(s),40));e.cp=1}}
    else if(h.buf>0&&s.floor==='glue'){h.buf=0;this.say('stuck',h.x,h.y);this.st.moves++}
    if(!I.d&&h.hold&&h.vy>0&&jumpHigh(s)<9){h.vy*=Math.pow(.02,dt*2.6);if(h.vy<3)h.hold=0}
    if(!h.gr||f===null||s.floor==='none'){h.vy-=g*dt;h.y+=h.vy*dt;h.gr=0}
    if(s.floor==='none'){if(h.y<-7){h.y=this.vh+3;h.vy=Math.max(h.vy,-13);this.st.falls++;this.st.laugh+=.25;this.say('loop',h.x,h.y,this.st.falls)}}
    else if(f!==null&&h.y<=f&&was>=f-.45){if(!h.gr){const hard=-h.vy;h.gr=1;h.y=f;this.say('land',h.x,h.y,hard);if(hard>40)this.st.laugh++;if(tw(s,'bounce')&&hard>3){h.vy=Math.min(5.2,hard*.42)*Math.sqrt(gravOf(s));h.gr=0;h.coy=.12}}h.y=h.gr?f:Math.max(h.y,f)}
    else if(h.y<-4.5&&s.floor!=='none'){h.hx=h.lx===undefined?h.x:h.lx;h.inv=0;this.st.falls++;this.bonk(null);h.y=-1;h.vy=11;h.back=3.2}
    this.movers(dt);
    if(h.inv<=0||s.touch!=='ouch')for(const e of this.e){if(!e.on)continue;const dx=e.x-h.x;if(dx>6||dx<-3)continue;const dy=(e.y+.42*e.s)-(h.y+.46*h.s),R=e.r+this.heroR,d=dx*dx+dy*dy;if(d<R*R){h.hx=e.x0<h.x-1?h.x:Math.min(h.x,e.x);this.hit(e);if(h.b>0||h.be)break}else if(!e.nr&&dx<0&&d<(R+.35)**2){e.nr=1;this.st.near++;this.say('near',h.x,h.y)}}
    this.pick();this.goalTouch();
    this.prog=clamp(h.x/this.L,0,1);if(s.goal==='none'||s.need===-1){if(h.x>this.L+6){this.st.laps++;const k=this.L+6;h.x-=k;h.px-=k;for(const e of this.e)e.on=1,e.nr=0;for(const q of this.stars)q.on=1;this.say('lap',h.x,h.y,this.st.laps)}}}
  pick(){const h=this.h;for(const q of this.stars)if(q.on&&Math.abs(q.x-h.x)<.62&&Math.abs(q.y-(h.y+.5))<.72){q.on=0;this.say('star',q.x,q.y,this.sk=(this.t-(this.sl||0)<1?(this.sk||0)+1:0));this.sl=this.t;if(tw(this.s,'grow')&&this.h.s<this.s.hs*1.7)this.h.s*=1.03}}
  movers(dt){const s=this.s,h=this.h,far=this.vw*1.5+4,b=1+Math.max(0,s.ov-1)*.8,sl=Math.min(1,s.ov),g=this.grav;for(const e of this.e){if(e.hit>0)e.hit-=dt;if(!e.on||Math.abs(e.x-h.x)>far+8)continue;const p=this.t*2.6*s.ov+e.ph;
      if(this.V==='jump'){if(s.who==='all'){if(e.cp){e.vy-=g*dt;e.y+=e.vy*dt;if(e.y<=0){e.y=0;e.cp=0;e.vy=0}}}
        else if(e.m===1)e.y=Math.max(0,Math.sin(p))*e.amp*sl*b;else if(e.m===2)e.x=e.x0+Math.sin(p*.6)*e.amp*sl*b;
        if(tw(s,'chase')&&s.start!=='on'&&s.ov>.2&&h.x<e.x&&e.x-h.x<11)e.x0-=Math.min(1.1*s.ov,3)*dt,e.x=e.x0+(e.m===2?Math.sin(p*.6)*e.amp:0)}
      else if(this.V==='fly'){if(s.who==='all'){e.y=clamp(e.y0+(h.y-this.vh*.5),0,this.vh)}else if(e.m===1)e.y=e.y0+Math.sin(p)*e.amp*sl*b;else e.y=e.y0+Math.sin(p*.7)*.14;if(e.kx){e.kx+=dt;e.x+=9*dt;e.y=e.y0+9*(e.kx-1)-14*(e.kx-1)**2;e.a=(e.kx-1)*9;if(e.kx>2.2)e.on=0;continue}if(tw(s,'chase')&&s.start!=='on'&&e.x-h.x<8&&e.x>h.x)e.y0+=clamp(h.y-e.y0,-1,1)*.5*Math.min(2,s.ov)*dt}}}
  go_fly(dt){const s=this.s,h=this.h,I=this.in;if(h.b>0||h.be){h.a-=dt*9;h.x-=5.2*dt;if(this.idle<1.5)h.y+=(this.vh*.5-h.y)*dt;if(h.b<=0){h.a=0;h.inv=.3;if(s.start==='on'){h.x=0;h.y=this.vh*.5;h.inv=.12}h.x=Math.max(0,h.x);h.vy=0;this.say('back',h.x,h.y)}this.movers(dt);return}
    let v=this.v0*(this.wind?1+.25*Math.sin(this.t*.9):1);if(this.g&&s.goalAt!=='ok'&&s.goalAt!=='nose'&&h.x>this.L+3)v=0;if(h.sh>0){h.sh-=dt;v*=1.4;if(h.sh>0)h.inv=Math.max(h.inv,.05)}h.x+=v*dt;
    for(const q of this.hoops)if(q.on&&Math.abs(q.x-h.x)<.35&&Math.abs(q.y-h.y)<1.05){q.on=0;h.sh=1.15;this.hc=(this.hc||0)+1;this.st.pop++;this.st.laugh+=.1;this.say('hoop',q.x,q.y,this.hc)}
    let ty=null;if(I.y!==null&&I.d)ty=I.y;if(I.ay)ty=h.y+I.ay*3;else if(I.d&&I.y===null)ty=h.y+3;
    if(I.tap)this.st.moves++;
    if(s.jump===90){h.vy+=(ty!==null?16:-3)*dt;if(h.y>70&&h.vy>0)h.vy-=30*dt}
    else if(ty!==null){h.vy+=clamp((ty-h.y)*34-h.vy*9.5,-60,60)*dt}else h.vy+=(-1.5-h.vy)*2*dt;
    h.y+=h.vy*dt;const top=s.jump===90?1e9:this.vh-.6;if(h.y>top){h.y=top;h.vy=0}
    if(s.floor==='none'){if(h.y<-2){h.y=this.vh+1;this.st.falls++;this.say('loop',h.x,h.y,this.st.falls)}}else if(h.y<.1){h.y=.1;if(h.vy<-4)this.say('land',h.x,h.y,4);h.vy=tw(s,'bounce')?Math.abs(h.vy)*.8:0}
    this.movers(dt);
    if(h.inv<=0||h.sh>0||s.touch!=='ouch')for(const e of this.e){if(!e.on)continue;const dx=e.x-h.x;if(dx>4||dx<-3)continue;const dy=e.y-h.y,R=(e.r+this.heroR)*.94,d=dx*dx+dy*dy;if(d<R*R*(h.sh>0?1.5:1)){if(h.sh>0&&s.touch==='ouch'){if(!(e.hit>0)){e.hit=9;e.kx=1;this.st.pop++;this.st.laugh+=.25;this.say('zap',e.x,e.y)}continue}this.hit(e);if(h.b>0||h.be)break}else if(!e.nr&&dx<0&&d<(R+.35)**2){e.nr=1;this.st.near++;this.say('near',h.x,h.y)}}
    for(const q of this.stars)if(q.on&&Math.abs(q.x-h.x)<.6&&Math.abs(q.y-h.y)<.65){q.on=0;this.say('star',q.x,q.y,this.sk=(this.t-(this.sl||0)<1.6?(this.sk||0)+1:0));this.sl=this.t}
    {const g=this.g;if(g){const R=.8*Math.max(.6,Math.min(3,g.s));if(Math.abs(h.x-g.x)<R&&Math.abs(h.y-g.y)<(s.goalAt==='ok'||s.goalAt==='nose'?99:1.3)){if(s.gh){if(h.inv<=0)this.bonk({s:1})}else if(s.need===-1){if(!g.in)this.say('nothing',g.x,g.y+1);g.in=1}else this.win()}else g.in=0}}
    this.prog=clamp(h.x/this.L,0,1);if((s.goal==='none'||s.need===-1)&&h.x>this.L+6){this.st.laps++;const k=this.L+6;h.x-=k;h.px-=k;for(const e of this.e)e.on=1,e.nr=0;for(const q of this.stars)q.on=1;for(const q of this.hoops)q.on=1;this.say('lap',h.x,h.y,this.st.laps)}}
  walk(dt,sp){const s=this.s,h=this.h,I=this.in,slip=s.sky==='snow'||s.place==='ice'?.35:1;let ax=I.ax;if(I.d&&I.x!==null)ax=clamp((I.x-h.x)*2.2,-1,1);if(s.floor==='glue'){if(ax&&this.t-(this.gl||0)>.5){this.gl=this.t;this.say('stuck',h.x,h.y)}ax=0}
    const vt=ax*sp*s.hv+(this.wind?Math.sin(this.t*.8)*1.6:0);h.vx+=(vt-h.vx)*Math.min(1,dt*14*slip);if(I.d&&I.x!==null&&Math.abs(I.x-h.x)<Math.abs(h.vx*dt)&&slip===1){h.x=I.x}else h.x+=h.vx*dt;const f=this.fw;if(h.x<-f){h.x=-f;h.vx=0}if(h.x>f){h.x=f;h.vx=0}if(Math.abs(ax)>.2)this.st.moves+=dt;
    if(s.floor==='none'){h.vy-=this.grav*dt;h.y+=h.vy*dt;if(h.y<-6){h.y=this.vh+3;h.vy=Math.max(h.vy,-12);this.st.falls++;this.st.laugh+=.25;this.say('loop',h.x,h.y,this.st.falls)}}
    else{if(I.tap&&h.gr&&s.floor!=='glue'&&I.x===null&&!I.ax){h.vy=8*Math.sqrt(gravOf(s));h.gr=0;this.say('jump',h.x,h.y,1)}if(!h.gr||tw(s,'bounce')){if(h.gr){h.vy=5*Math.sqrt(gravOf(s));h.gr=0;this.say('hop',h.x,h.y)}h.vy-=this.grav*dt;h.y+=h.vy*dt;if(h.y<=0){h.y=0;h.vy=0;h.gr=1}}}}
  drop(o){const s=this.s,r=.38*s.os;const e={x:o.x,y:this.vh+1.5+s.os,vx:0,vy:0,r,s:s.os,x0:o.x,ph:this.r()*TAU,k:o.k||s.obj,on:1,a:0,v:o.v||1,hit:0,land:0,bad:o.bad||0,gold:o.gold?1:0};if(o.bad){e.r=.36;e.s=.9}e.px=e.x;e.py=e.y;this.e.push(e);return e}
  fall(dt){const s=this.s,h=this.h,sv=s.ov;for(const e of this.e){if(e.hit>0)e.hit-=dt;if(!e.on)continue;
      if(e.land){e.land+=dt;e.x+=e.vx*dt;e.vy-=this.grav*dt;e.y+=e.vy*dt;if(e.y<0&&e.land<.9){e.y=0;e.vy=Math.abs(e.vy)*.45}if(e.land>1.6||e.y<-4)e.on=0;continue}
      const v=(this.V==='catch'?3.6:4.4)*e.v*(e.bad?1:sv)*(s.sky==='snow'?.9:1);e.y-=v*dt*(e.y>this.vh?1.3:1);e.a+=dt*(e.ph-3)*.5;if(this.wind)e.x+=Math.sin(this.t*.8)*.7*dt;
      if(tw(s,'chase')&&!e.bad)e.x+=clamp(h.x-e.x,-1,1)*(this.V==='catch'?-.7:.8)*dt*Math.min(2,sv);
      if(s.who==='all')e.x=clamp(e.x+(h.x-h.px),-this.fw-1,this.fw+1);
      if(e.y<=0){e.y=0;e.land=.01;e.vy=5.5;e.vx=(this.r()-.5)*5;this.say('thud',e.x,0,e.s)}}
    if(this.e.length>60||this.e.length&&!this.e[0].on)this.e=this.e.filter(e=>e.on)}
  go_dodge(dt){const s=this.s,h=this.h;if(h.b>0||h.be){h.a-=dt*9;h.vy-=G0*dt;h.y=Math.max(0,h.y+h.vy*dt);if(h.b<=0){h.a=0;h.y=0;h.vy=0;h.vx=0;h.gr=1;this.say('back',h.x,h.y)}}else this.walk(dt,8.5);
    this.pt+=dt;while(this.qi<this.q.length&&this.q[this.qi].t<=this.t){const o=this.q[this.qi++];const x=o.aim?clamp(h.x+(this.r()-.5)*1.6,-this.fw,this.fw):o.x;this.drop({x,v:o.v})}
    this.fall(dt);if(this.qi>=this.q.length&&(this.pt<this.T-1||s.need===-1||s.goal==='none')&&this.q.length&&this.t>this.q[this.q.length-1].t+.6){// bonked: the shower goes on until the time is up
      const t0=this.t;this.q=this.q.map((o,i)=>({...o,t:t0+.4+i*(this.T-2)/this.q.length,x:(this.r()*2-1)*this.fw,aim:this.r()<.45}));this.qi=0}
    // stars come down between the dangers: worth a risk, because each one brings the goal closer
    if(!this.g&&s.touch==='ouch'&&s.floor!=='none'){this.ns=(this.ns??1.5)-dt;if(this.ns<=0){this.ns=1.5+this.r()*.9;const d=1.3+this.r()*2.2,x=h.x+(h.x+d>this.fw||h.x-d>-this.fw&&this.r()<.5?-d:d);this.stars.push({x:clamp(x,-this.fw,this.fw),y:this.vh+.6,on:1})}}
    for(const q of this.stars)if(q.on){q.y-=2.9*dt;if(q.y<-.4)q.on=0;else if(h.b<=0&&Math.abs(q.x-h.x)<.45+this.heroR&&Math.abs(q.y-h.y-.5)<.55+this.heroR){q.on=0;this.pt=Math.min(this.T,this.pt+.55);this.st.pop++;this.say('star',q.x,q.y,this.sk=(this.t-(this.sl||0)<4?(this.sk||0)+1:0));this.sl=this.t}}if(this.stars.length>12)this.stars=this.stars.filter(q=>q.on);
    this.touchFall();this.prog=clamp(this.pt/this.T,0,1);
    if(this.pt>=this.T){if(s.need===-1||s.goal==='none'){this.pt=0;this.st.laps++;this.say('lap',h.x,h.y,this.st.laps)}else if(!this.g){const gx=clamp(h.x>0?h.x-3:h.x+3,-this.fw+.4,this.fw-.4);this.g={x:gx,y:this.vh,k:s.goal,s:Math.min(2,s.gs),fall:1};this.qi=this.q.length+1;this.q=[];this.say('goal',gx,this.vh)}}
    if(this.g){this.g.y=Math.max(0,this.g.y-5*dt);for(const e of this.e)if(!e.land&&Math.abs(e.x-this.g.x)<1.4){e.land=.01;e.vy=4;e.vx=e.x>this.g.x?3:-3}if(this.g.y<=1.2&&Math.abs(h.x-this.g.x)<.95&&s.floor!=='none'){this.win()}}}
  touchFall(){const s=this.s,h=this.h;for(const e of this.e){if(!e.on||e.land||h.b>0)continue;const dx=e.x-h.x,dy=(e.y+.42*e.s)-(h.y+.5*h.s),R=e.r+this.heroR,d=dx*dx+dy*dy;
      if(this.V==='catch'){const top=h.y+.9*h.s+Math.min(this.tail.length,30)*.42*Math.min(1,s.os);if(d<(R+.12)**2||(Math.abs(dx)<R+.12&&e.y<top&&e.y>top-.8&&!e.bad)){if(e.bad){if(h.inv<=0)this.bonk(e),this.tail.splice(-2)}
          else if(s.touch==='point'||s.touch==='grump'||s.touch==='push'||s.touch==='join'){e.on=0;this.pts+=e.gold?3:1;this.k++;if(e.gold){this.st.pop+=3;this.say('gold',h.x,top+.6)}this.tail.push({k:e.k,s:e.s});this.say(s.touch==='grump'?'grump':'point',h.x,top,this.pts);if(tw(s,'grow'))h.s=Math.min(h.s*1.05,2*s.hs);if(this.tail.length>14)this.st.laugh+=.1}
          else if(s.touch==='bounce'){e.land=.01;e.vy=9;e.vx=(this.r()-.5)*8;this.say('boing',e.x,e.y)}else if(s.touch==='ouch'){if(h.inv<=0){e.on=0;this.bonk(e);this.tail.length=0;this.pts=0}}else{e.on=0;this.say('pop',e.x,e.y)}}}
      else if(d<R*R){if(s.touch==='ouch'){if(h.inv<=0){e.land=.01;e.vy=6;e.vx=(e.x>=h.x?1:-1)*4;this.bonk(e)}}else if(s.touch==='bounce'){e.land=.01;e.vy=9;e.vx=(e.x>=h.x?1:-1)*5;this.st.bounces++;this.st.laugh+=.2;this.say('boing',e.x,e.y)}else this.hit(e)}
      else if(!e.nr&&e.y<h.y+.3&&d<(R+.4)**2){e.nr=1;this.st.near++;this.say('near',h.x,h.y)}}}
  go_catch(dt){const s=this.s,h=this.h;if(h.b>0||h.be){h.a-=dt*9;h.vy-=G0*dt;h.y=Math.max(0,h.y+h.vy*dt);if(h.b<=0){h.a=0;h.y=0;h.vy=0;h.vx=0;h.gr=1;this.say('back',h.x,h.y)}}else this.walk(dt,8.5);
    this.next-=dt;let c=0;while(this.next<=0&&c++<12&&s.obj!=='none'&&s.n>0){this.next+=this.gap;this.cn=(this.cn||0)+1;const bad=s.n<60&&this.cn%4===0;const px=this.lx||0;let x=clamp(px+(this.r()*2-1)*this.fw*1.1,-this.fw,this.fw);if(s.n>60)x=(this.r()*2-1)*this.fw;const gold=!bad&&s.n<60&&this.cn%6===5&&s.touch!=='ouch';if(gold)x=clamp(-Math.sign(this.h.x||1)*this.fw*(.45+this.r()*.5),-this.fw,this.fw);if(!bad&&!gold)this.lx=x;this.drop({x,v:gold?1.15:.85+this.r()*.3,bad,k:bad?this.bad:0,gold})}if(c>=12)this.next=0;
    this.fall(dt);this.touchFall();this.prog=clamp(this.pts/Math.min(this.need,s.need<0?20:this.need),0,1);if(this.pts>=this.need)this.win()}
  go_push(dt){const s=this.s,h=this.h,I=this.in,aw=this.aw/2,ah=this.ah/2;let ax=I.ax,ay=I.ay;if(I.d&&I.x!==null){const dx=I.x-h.x,dy=I.y-h.y,l=Math.hypot(dx,dy);if(l>.08){const k=Math.min(1,l*2);ax=dx/l*k;ay=dy/l*k}}const l=Math.hypot(ax,ay);if(l>1){ax/=l;ay/=l}
    const sp=5.4*s.hv,slip=s.place==='ice'||s.sky==='snow'?3.2:11;if(I.tap&&h.b<=0&&!(h.ln>0)&&this.t-(this.lt??-9)>.3){let dx=ax,dy=ay;if(I.x!==null&&I.d){dx=I.x-h.x;dy=I.y-h.y}const q=Math.hypot(dx,dy);if(q>.35){h.ln=Math.min(.17,q/(sp*2.2));this.lt=this.t;h.dx=dx/q;h.dy=dy/q;this.say('dash',h.x,h.y)}}
    if(h.b>0||h.be){h.a-=dt*9;h.x-=(h.bx||0)*4*dt;h.y-=(h.by||0)*4*dt;if(h.b<=0){h.a=0;this.say('back',h.x,h.y)}}else{const wx=this.wind?Math.sin(this.t*.8)*1.2:0;h.vx+=(ax*sp+wx-h.vx)*Math.min(1,dt*slip);h.vy+=(ay*sp-h.vy)*Math.min(1,dt*slip);if(h.ln>0){h.ln-=dt;h.vx=h.dx*sp*2.2;h.vy=h.dy*sp*2.2}h.x+=h.vx*dt;h.y+=h.vy*dt;if(l>.2)this.st.moves+=dt}
    const hr=this.heroR+.06;if(s.walls||1){h.x=clamp(h.x,-aw+Math.min(hr,aw-.2),aw-Math.min(hr,aw-.2));h.y=clamp(h.y,-ah+Math.min(hr,ah-.2),ah-Math.min(hr,ah-.2))}
    const E=this.e,N=E.length,G=this.G;let left=0;
    for(let i=0;i<N;i++){const e=E[i];if(e.hit>0)e.hit-=dt;if(!e.on)continue;if(e.in){e.in+=dt;e.x+=(G.x-e.x)*dt*6;e.y+=(G.y-e.y)*dt*6;if(e.in>.5)e.on=0;continue}if(e.fall){e.fall+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.fall>.8){e.on=0;this.st.lost++;this.say('gone',e.x,e.y)}continue}left++;
      const damp=Math.pow(s.place==='ice'||s.sky==='snow'?.45:.12,dt);e.vx*=damp;e.vy*=damp;const w=.5*Math.min(6,s.ov*(s.ov>2?3:1));e.vx+=Math.cos(this.t*.9*Math.min(3,s.ov)+e.ph)*w*dt*2;e.vy+=Math.sin(this.t*1.1*Math.min(3,s.ov)+e.ph*2)*w*dt*2;if(this.wind)e.vx+=Math.sin(this.t*.8)*1.2*dt;
      if(this.ras===e){this.rt-=dt;if(this.rt>0){const qx=e.x-h.x,qy=e.y-h.y,q=Math.hypot(qx,qy)||1,k=clamp(3.2-q,0,1.4)*16;e.vx+=(qx/q*k-e.x*1.5)*dt;e.vy+=(qy/q*k-e.y*1.5)*dt;const v=Math.hypot(e.vx,e.vy),mx=3.9;if(v>mx){e.vx*=mx/v;e.vy*=mx/v}}else if(!e.tired){e.tired=1;this.say('tired',e.x,e.y)}}
      const dx=e.x-h.x,dy=e.y-h.y,d=Math.hypot(dx,dy)||.01,R=e.r+hr;
      if(tw(s,'chase')&&d>R+.05&&d<4){e.vx-=dx/d*1.1*dt;e.vy-=dy/d*1.1*dt}
      if(d<R&&h.b<=0){const nx=dx/d,ny=dy/d;if(s.touch==='ouch'){if(h.inv<=0){h.bx=nx;h.by=ny;this.bonk(e)}}else if(s.touch==='join'){e.on=0;this.tail.push({k:e.k,s:e.s});this.st.joined++;this.say('join',e.x,e.y,1)}else{const vn=(h.vx-e.vx)*nx+(h.vy-e.vy)*ny,big=clamp(1.5-e.r*.45,.25,1.2);const p=R-d;e.x+=nx*p*.9;e.y+=ny*p*.9;h.x-=nx*p*.1;h.y-=ny*p*.1;if(vn>0){const k=s.touch==='bounce'?4:1.12*big+.1;e.vx+=nx*vn*k;e.vy+=ny*vn*k;if(s.touch==='bounce'){h.vx-=nx*9;h.vy-=ny*9;this.st.bounces++}if(vn>1.6&&this.t-(e.pt||0)>.25){e.pt=this.t;this.say(s.touch==='bounce'?'boing':'push',e.x,e.y,vn)}}}}
      if(N<=120||(i+Math.round(this.t*60))%3===0)for(let j=i+1;j<N;j++){const f=E[j];if(!f.on||f.in||f.fall)continue;const ax=f.x-e.x;if(ax>.38*7||ax<-.38*7)continue;const ay=f.y-e.y,q=ax*ax+ay*ay,S=e.r+f.r;if(q<S*S&&q>1e-6){const m=Math.sqrt(q),p=(S-m)*.5,ux=ax/m,uy=ay/m;e.x-=ux*p;e.y-=uy*p;f.x+=ux*p;f.y+=uy*p;const vn=(e.vx-f.vx)*ux+(e.vy-f.vy)*uy;if(vn>0){e.vx-=ux*vn*.9;e.vy-=uy*vn*.9;f.vx+=ux*vn*.9;f.vy+=uy*vn*.9}}}
      e.x+=e.vx*dt;e.y+=e.vy*dt;e.a+=e.vx*dt*.8;
      const r=Math.min(e.r,aw*.8);if(s.walls){for(const[k,vk,m]of[['x','vx',aw],['y','vy',ah]]){const lim=m-r;if(e[k]>lim){e[k]=lim;e[vk]=-Math.abs(e[vk])*.7}else if(e[k]<-lim){e[k]=-lim;e[vk]=Math.abs(e[vk])*.7}const soft=.75;if(e[k]>lim-soft)e[vk]-=(e[k]-lim+soft)*7*dt;if(e[k]<-lim+soft)e[vk]+=(-lim+soft-e[k])*7*dt}}
      else if(Math.abs(e.x)>aw||Math.abs(e.y)>ah){e.fall=.01;this.say('slip',e.x,e.y)}
      const gd=Math.hypot(e.x-G.x,e.y-G.y);if(!this.st.moves&&gd<G.r+.7){const q=gd||1;e.vx+=(e.x-G.x)/q*9*dt;e.vy+=(e.y-G.y)/q*9*dt}if(e.r<=G.r*.8&&gd<G.r-.25){e.in=.01;this.pts++;this.say('point',G.x,G.y,this.pts);if(this.t-(this.lp??-9)<1.5){this.st.combo=(this.st.combo||0)+1;this.st.laugh+=.2;this.say('combo',G.x,G.y+1,this.st.combo)}this.lp=this.t;if(tw(s,'grow'))h.s=Math.min(h.s*1.08,1.9*s.hs)}}
    if(left===1&&!this.ras&&this.need>1&&s.touch==='push'&&s.walls&&s.ov>.2){const e=E.find(e=>e.on&&!e.in&&!e.fall);if(e&&Math.hypot(e.x-G.x,e.y-G.y)>G.r+.6){this.ras=e;this.rt=6;e.ras=1;this.say('rascal',e.x,e.y)}}
    this.prog=clamp(this.pts/Math.max(1,this.need),0,1);if(this.need>0&&this.pts>=this.need&&s.need!==-1)this.win()}
  go_race(dt){const s=this.s,h=this.h,I=this.in,rd=this.road;let ax=I.ax;if(I.d&&I.x!==null)ax=clamp((I.x-h.x)*3,-1,1);
    if(h.b>0||h.be){h.a-=dt*12;if(h.b<=0){h.a=0;this.say('back',h.x,0)}}
    const boost=h.boost>0?1.55:1;if(h.boost>0)h.boost-=dt;const vm=this.v0*boost*(h.b>0?.25:1)*(Math.abs(h.x)>rd?.45:1)*(this.idle>3?.5:1)*(this.wind?1+.12*Math.sin(this.t):1);h.vx+=(vm-h.vx)*Math.min(1,dt*(h.b>0?8:1.9));const slip=s.place==='ice'||s.sky==='snow'?4:10;
    h.lv=(h.lv||0)+(ax*5.2*Math.min(1.6,Math.max(.6,s.hv))-(h.lv||0))*Math.min(1,dt*slip);const cu=this.curveAt(h.z);h.x=clamp(h.x+h.lv*dt-cu*1.7*Math.min(1,h.vx/21)*dt,-rd-.7,rd+.7);if(Math.abs(ax)>.2)this.st.moves+=dt;h.z+=h.vx*dt;
    if(h.y>0||h.vy>0){h.ft=(h.ft||0)+dt;h.vy-=G0*dt;h.y+=h.vy*dt;if(h.y<=0){h.y=0;h.vy=0;h.ft=0;h.boost=Math.max(h.boost||0,.45);this.say('land',h.x,0,9)}}else if(h.b<=0)for(const q of this.ramps)if(h.z>=q.z&&h.z-h.vx*dt<q.z+1&&Math.abs(q.x-h.x)<.72){h.vy=8.2;h.y=.01;h.ft=0;this.st.air=(this.st.air||0)+1;this.st.laugh+=.12;this.say('ramp',h.x,0);break}
    let ahead=0;for(const e of this.e){if(e.hit>0)e.hit-=dt;if(!e.on)continue;const acc=Math.min(1,this.t/1.2);let wt=1;if(e.z>h.z&&s.ov<=1&&s.touch==='ouch'&&this.st.bonks>0&&this.idle<=3&&e.z<this.L)wt=clamp((this.L-e.z)/e.v/(Math.max(0,this.L-h.z)/this.v0*1.25+.5),.35,1);e.wt=wt;e.z+=e.v*wt*acc*dt*(e.hit>0?.6:1);e.next-=dt;if(e.next<0){e.next=1.2+this.r()*2.4;e.lane=(this.r.i(5)-2)*.72}if(wt<.92&&e.z-h.z<12){e.lane=e.x>=h.x?1.44:-1.44;e.next=1}if(tw(s,'chase')&&e.z>h.z+11&&e.z-h.z<26)e.lane=clamp(h.x,-1.6,1.6);if(s.who==='all')e.x=clamp(e.x+(h.x-h.px),-rd,rd);else e.x+=(e.lane-e.x)*Math.min(1,dt*1.2*Math.min(3,s.ov));e.y=Math.abs(Math.sin(this.t*7*Math.min(2,s.ov)+e.ph))*.12;
      if(e.z>h.z)ahead++;const dz=e.z-h.z;if(Math.abs(dz)<.9+e.r&&Math.abs(e.x-h.x)<(e.r+this.heroR)*.95&&e.hit<=0&&h.y<.6*(1+e.s)){if(s.touch==='ouch'){if(h.inv<=0){this.bonk(e);h.vy=0;h.vx*=.25;h.inv=1.4;e.hit=1;e.lane=h.x>e.x?-1.44:1.44}}else if(s.touch==='bounce'){e.hit=.8;e.z+=5;h.boost=.5;this.st.bounces++;this.st.laugh+=.4;this.say('boing',e.x,0)}else this.hit(e)}
      else if(!e.nr&&dz<0&&dz>-1.5&&Math.abs(e.x-h.x)<(e.r+this.heroR)*1.5){e.nr=1;this.st.near++;this.say('near',h.x,0)}}
    this.ahead=ahead;for(const q of this.pads)if(q.on&&Math.abs(q.z-h.z)<1.4&&Math.abs(q.x-h.x)<.62){q.on=0;h.boost=1.3;this.say('boost',h.x,0)}
    this.prog=clamp(h.z/this.L,0,1);const g=this.g;if(g&&h.z>=(s.goalAt==='nose'?14:this.L)&&!g.in){g.in=1;if(s.gh){h.inv=0;this.bonk({s:1});h.vy=0;h.z-=30;g.in=0}else if(s.goalAt==='sky'||s.goalAt==='under'||s.need===-1){this.say('nothing',h.x,2);}else if(ahead===0||s.touch!=='ouch'||s.goalAt==='nose'){this.win();return}else{this.lose=1;this.st.bonks++;this.st.at.push(1);this.say('second',h.x,1,ahead);this.again()}}
    if(h.z>this.L+45){this.st.laps++;h.z=0;h.pz=0;if(g)g.in=0;for(const q of this.pads)q.on=1;this.say('lap',h.x,0,this.st.laps)}}
  // the others are spread out so that there is somebody to overtake all the way to the end
  gridZ(i){const n=Math.min(this.s.n,14),k=clamp(this.L*.27/Math.max(1,n-1),9,30);return i<14?9+i*k:5+(i*.6180339%1)*this.L*.9}
  again(){const h=this.h;h.y=0;h.vy=0;h.ft=0;h.z=0;h.pz=0;h.vx=0;h.x=0;h.inv=1;h.boost=0;if(this.g)this.g.in=0;this.e.forEach((e,i)=>{e.z=this.gridZ(i)+3;e.on=1;e.nr=0;e.v*=.93});for(const q of this.pads)q.on=1;this.t0=this.t}
  // the window changed shape while playing: keep going in the new shape
  refit(vw,vh){const V=this.V,h=this.h;if(V==='fly'){const k=vh/this.vh;h.y*=k;for(const e of this.e){e.y*=k;e.y0*=k}for(const q of this.stars)q.y*=k;for(const q of this.hoops)q.y*=k;if(this.g&&this.g.y<this.vh)this.g.y*=k}
    this.vw=vw;this.vh=vh;if(V==='dodge'||V==='catch'){this.fw=Math.min(vw/2-.6,6);h.x=clamp(h.x,-this.fw,this.fw);for(const e of this.e)e.y=Math.min(e.y,vh+2)}
    if(V==='push'){const a=this.aw,b=this.ah,land=vw>vh;this.aw=land?Math.min(12,vw-1.6):Math.min(8.2,vw-1);this.ah=land?Math.min(6.4,vh-1.5):Math.min(10,vh-3);this.G.x=land?this.aw*.33:0;this.G.y=land?this.ah*.1:this.ah*.3;if(this.g){this.g.x=this.G.x;this.g.y=this.G.y}for(const e of[h,...this.e]){e.x*=this.aw/a;e.y*=this.ah/b}const G=this.G;for(const e of this.e){if(!e.on||e.in||e.fall)continue;const dx=e.x-G.x,dy=e.y-G.y,q=Math.hypot(dx,dy),R=G.r+.35;if(q>=R)continue;const a0=q>.01?Math.atan2(dy,dx):Math.PI,lx=this.aw/2-e.r,ly=this.ah/2-e.r;for(let i=0;i<16;i++){const w=a0+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/8,x=G.x+Math.cos(w)*R,y=G.y+Math.sin(w)*R;if(Math.abs(x)<=lx&&Math.abs(y)<=ly||i===15){e.x=x;e.y=y;e.vx=0;e.vy=0;break}}}}}
  // light copy for looking ahead (used by the players that are not human)
  fork(near=16){const c=Object.create(Sim.prototype);Object.assign(c,this);c.h={...this.h};c.ev=null;c.in={d:0,tap:0,x:null,y:null,ax:0,ay:0};c.st={...this.st,at:[]};c.tail=[];c.stars=[];c.e=[];if(this.hoops)c.hoops=this.hoops.map(q=>({...q}));if(this.ramps)c.ramps=this.ramps.map(q=>({...q}));const h=this.h;for(const e of this.e)if(e.on&&Math.abs(e.x-h.x)<near)c.e.push({...e});c.g=this.g?{...this.g}:null;return c}}

/* ---------- players that are not human ---------- */
// slow = reaction time, slip = chance of a mistimed move, wob = aim error
const PLAYERS={best:{slow:0,slip:0,wob:0},friend:{slow:.06,slip:.12,wob:.2},brother:{slow:.22,slip:.34,wob:.55}};
class Bot{
  constructor(sim,p){this.m=sim;this.p=p;this.r=rng(sim.s.seed*97+5+p.slip*1000|0);this.w=0;this.hold=0;this.tx=0;this.ty=sim.vh*.5;this.wait=0;this.pl=null}
  drive(dt){const m=this.m,I=m.in,h=m.h,s=m.s;I.tap=0;if(m.won){I.d=0;return}this['b_'+m.V](dt,m,I,h,s)}
  b_sit(){}
  b_jump(dt,m,I,h,s){if(this.wait>0){this.wait-=dt;if(this.wait<=0){I.tap=1;I.d=1;this.hold=this.nh}return}
    if(this.hold>0){this.hold-=dt;I.d=1;if(this.hold<=0)I.d=0;return}I.d=0;this.w-=dt;if(this.w>0||!(h.gr||h.coy>0||tw(s,'bounce'))||h.b>0)return;this.w=.05;
    const no=c=>c.h.b>0||(c.h.y<-.3&&s.floor!=='none'),go=(m0,hold,T)=>{const c=m0.fork(20);let i=0;c.in.tap=hold>0?1:0;const n=T*60;while(i<n){c.in.d=i<hold*60?1:0;c.step(1/60);i++;if(c.won)return 9;if(no(c))return i/60;
      if(hold>0&&i>4&&c.h.gr){if(m0!==m)return 9;const f=go(c,0,.35);if(f>=.35)return 9;for(const q of[.3,.08])if(go(c,q,T)>=9)return 8;return i/60+f}}return 9};
    const a=go(m,0,.6);if(a>=.6)return;const tries=jumpHigh(s)<9?[.5,.16,.3,.04]:[.1];let best=-1,bh=.5;const air=Math.min(2.4,2*Math.sqrt(2*Math.min(9,jumpHigh(s))/m.grav));for(const q of tries){const v=go(m,q,air+.35);if(v>best){best=v;bh=q}if(v>=9)break}
    if(best>=9||best>=8&&a<.3||a<.12){this.nh=Math.max(.05,bh);let d=this.p.slow*this.r();if(this.r()<this.p.slip)d+=.12+this.r()*.5;if(d<=.016){I.tap=1;I.d=1;this.hold=this.nh}else this.wait=d}}
  b_walk(tx,I,h){const d=tx-h.x;I.d=0;I.x=null;I.ax=Math.abs(d)<.12?0:clamp(d*2.4,-1,1)}
  b_dodge(dt,m,I,h,s){this.w-=dt;if(this.w<=0){this.w=.1+this.p.slow*1.6*this.r();const f=m.fw;let best=1e9,bx=h.x;for(let i=0;i<=16;i++){const x=-f+2*f*i/16;let c=Math.abs(x-h.x)*.22+Math.abs(x)*.05;for(const q of m.stars)if(q.on&&q.y<4.5)c+=Math.min(3,Math.abs(q.x-x))*.35;if(m.g)c=Math.abs(x-m.g.x)*3;for(const e of m.e){if(!e.on||e.land)continue;const v=4.4*e.v*s.ov,t0=(e.y-1.1*h.s)/v,t1=(e.y+.8*e.s)/v;if(t1<0||t0>1.6)continue;const R=e.r+m.heroR+.22;const reach=Math.sign(x-h.x)*Math.min(Math.abs(x-h.x),7.6*s.hv*Math.max(0,t0));const at=h.x+reach;if(Math.abs(at-e.x)<R)c+=30/(1+Math.max(0,t0));if(Math.abs(x-e.x)<R)c+=8;const lo=Math.min(h.x,x),hi=Math.max(h.x,x);if(e.x>lo-R&&e.x<hi+R&&t0<Math.abs(e.x-h.x)/(7.6*s.hv)+.12&&t1>Math.abs(e.x-h.x)/(7.6*s.hv)-.12)c+=12}
      if(c<best){best=c;bx=x}}this.tx=bx+(this.r()-.5)*2*this.p.wob+(this.r()<this.p.slip*.5?(this.r()-.5)*3:0)}this.b_walk(this.tx,I,h)}
  b_catch(dt,m,I,h,s){this.w-=dt;if(this.w<=0){this.w=.1+this.p.slow*1.5*this.r();let bt=1e9,b=null;for(const e of m.e){if(!e.on||e.land||e.bad)continue;const t=(e.y-.8)/(3.6*e.v*s.ov);if(t<-.1||Math.abs(e.x-h.x)>8.2*s.hv*Math.max(.05,t)+.7)continue;if(t<bt){bt=t;b=e}}let x=b?b.x:0;for(const e of m.e)if(e.bad&&e.on&&!e.land){const t=(e.y-1.2)/(3.6*e.v);if(t<.55&&t>-.35&&Math.abs(e.x-x)<.95)x=e.x+(x>=e.x?1:-1)*1.05}this.tx=clamp(x+(this.r()-.5)*this.p.wob*1.4,-m.fw,m.fw)}this.b_walk(this.tx,I,h)}
  b_fly(dt,m,I,h,s){this.w-=dt;if(this.w<=0){this.w=.12+this.p.slow*1.8*this.r();let best=1e9,by=h.y;for(let i=0;i<=14;i++){const y=.5+(m.vh-1.2)*i/14;let c=Math.abs(y-h.y)*.3+Math.abs(y-m.vh*.45)*.1;for(const e of m.e){const dx=e.x-h.x;if(!e.on||dx<-.9||dx>7.5)continue;const R=e.r+m.heroR+.32+(e.m===1?.45:.1),near=clamp(1-dx/8,0,1);const d=Math.abs(e.y-y);if(d<R)c+=22*near*(1.2-d/R);const lo=Math.min(y,h.y),hi=Math.max(y,h.y);if(dx<1.6&&e.y>lo-R&&e.y<hi+R&&d>0)c+=6*(Math.sign(e.y-h.y)===Math.sign(y-h.y)?1:0)}for(const q of m.stars)if(q.on&&q.x>h.x&&q.x-h.x<3)c+=Math.abs(q.y-y)*.12;for(const q of m.hoops)if(q.on&&q.x>h.x&&q.x-h.x<4)c+=Math.abs(q.y-y)*.5;if(c<best){best=c;by=y}}this.ty=clamp(by+(this.r()-.5)*2*this.p.wob+(this.r()<this.p.slip*.35?(this.r()-.5)*3:0),.3,m.vh-.6)}I.d=1;I.x=h.x;I.y=this.ty}
  b_push(dt,m,I,h,s){const G=m.G,hr=m.heroR+.06;let b=this.pl;if(!b||!b.on||b.in||b.fall||(this.w-=dt)<0){this.w=2.5;let bd=1e9;for(const e of m.e){if(!e.on||e.in||e.fall)continue;const d=Math.hypot(e.x-G.x,e.y-G.y)+.6*Math.hypot(e.x-h.x,e.y-h.y);if(d<bd){bd=d;b=e}}this.pl=b;this.jx=(this.r()-.5)*this.p.wob;this.jy=(this.r()-.5)*this.p.wob}if(!b||!b.on){I.d=0;I.ax=I.ay=0;return}
    const gx=G.x-b.x,gy=G.y-b.y,gl=Math.hypot(gx,gy)||1,ux=gx/gl,uy=gy/gl,R=b.r+hr,bx=b.x-ux*(R+.12)+this.jx,by=b.y-uy*(R+.12)+this.jy,dx=b.x-h.x,dy=b.y-h.y,dl=Math.hypot(dx,dy)||1,al=(dx*ux+dy*uy)/dl;let tx,ty;
    if(al>.93&&dl<R+.5){tx=h.x+ux*2+(b.x-h.x-ux*dl*al)*3;ty=h.y+uy*2+(b.y-h.y-uy*dl*al)*3}
    else{tx=bx;ty=by;const lx=bx-h.x,ly=by-h.y,ll=Math.hypot(lx,ly)||1,pr=clamp(((b.x-h.x)*lx+(b.y-h.y)*ly)/ll,0,ll),cx=h.x+lx/ll*pr-b.x,cy=h.y+ly/ll*pr-b.y,cd=Math.hypot(cx,cy);if(cd<R+.08&&dl<R+1.4&&ll>.2){const side=(dx*uy-dy*ux)>0?1:-1;const nx=-dx/dl,ny=-dy/dl;tx=h.x+(-ny*side)*1.6+nx*(R+.35-dl)*3;ty=h.y+(nx*side)*1.6+ny*(R+.35-dl)*3}}
    I.d=0;I.x=null;let ax=tx-h.x,ay=ty-h.y;const l=Math.hypot(ax,ay);const k=Math.min(1,l*2.2)/(l||1);I.ax=ax*k;I.ay=ay*k}
  b_race(dt,m,I,h,s){this.w-=dt;if(this.w<=0){this.w=.09+this.p.slow*1.5*this.r();let best=1e9,bx=0;for(let i=0;i<=12;i++){const x=-1.75+3.5*i/12;let c=Math.abs(x-h.x)*.5+Math.abs(x)*.08;for(const e of m.e){if(!e.on)continue;const dz=e.z-h.z;if(dz<-1.4||dz>34)continue;const dv=Math.max(2,h.vx-e.v),t=dz/dv;if(t>2.2)continue;const R=(e.r+m.heroR)*.95+.24;const ex=e.x+(e.lane-e.x)*clamp(t*1.1,0,.8);if(Math.abs(ex-x)<R)c+=14/(.4+Math.max(0,t));if(dz<4&&Math.abs(e.x-x)<R)c+=16}for(const q of m.pads)if(q.on&&q.z>h.z&&q.z-h.z<22)c+=Math.min(1,Math.abs(q.x-x))*.9;for(const q of m.ramps)if(q.z>h.z&&q.z-h.z<24)c+=Math.min(1,Math.abs(q.x-x))*.8;if(c<best){best=c;bx=x}}this.tx=bx+(this.r()-.5)*2*this.p.wob+(this.r()<this.p.slip*.4?(this.r()-.5)*2.4:0)}I.x=null;I.d=0;const d=this.tx-h.x,cu=m.curveAt(h.z)*1.7/5.2;I.ax=clamp(d*3+cu,-1,1)}}

// play a whole game with one of them; tape = what it pressed, so the page can show the same play again
function playthrough(spec,who='best',o={}){const m=new Sim(spec,o.vw||12,o.vh||8),b=new Bot(m,PLAYERS[who]||PLAYERS.best),tape=[],T=o.T||60,give=o.give||1e9;m.ev=[];let n=0,stuckT=0,lp=0,quit=0;while(n<T*60){b.drive(1/60);const I=m.in;tape.push([I.tap,I.d,I.x,I.y,I.ax,I.ay]);m.step(1/60);if(m.ev.length)m.ev.length=0;n++;if(m.won&&m.wonT>.05)break;if(m.prog>lp+.01){lp=m.prog;stuckT=0}else stuckT+=1/60;if(m.st.bonks>=give||stuckT>(o.bore||1e9)){quit=1;break}}
  return{won:!!m.won,t:n/60,quit,tape,st:m.st,prog:lp,pts:m.pts}}

// what somebody honestly feels after a play, from what really happened in it
function judge(who,r,s){const st=r.st,V=s.verb,laugh=st.laugh+(s.n>=100?2:0)+(s.jump===90&&st.top>12?3:0)+(s.os>3||s.hs>3?1.5:0)+(V==='catch'&&r.pts>15?1:0),busy=(s.tw?[0,1,2,3,4,5].filter(i=>s.tw>>i&1).length:0)+(s.sky!=='sun'?1:0)+(s.n>FAIR[V]&&s.n<100?1:0);
  let worst=null;if(st.at.length){const c={};for(const a of st.at){const k=Math.round(a*12);c[k]=(c[k]||0)+1;if(!worst||c[k]>worst.n)worst={at:a,n:c[k]}}}
  const o={bonks:st.bonks,t:r.t,worst,won:r.won};
  if(!r.won){o.m=st.bonks>=3?'hard':'stuck';if(laugh>=3)o.m=who==='brother'?'laugh':o.m;o.again=o.m==='laugh'?2:0}
  else if(r.t<3.5){o.m='short';o.again=0}
  else if(laugh>=2.6){o.m='laugh';o.again=3}
  else if(busy>=4&&who==='friend'){o.m='busy';o.again=0}
  else if(st.bonks>=1&&st.bonks<=4){o.m='again';o.again=st.bonks>2?2:3}
  else if(st.bonks>4){o.m='hard';o.again=0}
  else{o.m=who==='brother'?'good':st.near>=4||st.moves>9||(st.pop||0)+(st.combo||0)+(st.air||0)>=3?'good':'easy';o.again=o.m==='good'?1:0}
  return o}

/* ---------- a name for a finished game: always the same few for the same game ---------- */
const TITLES={jump:['H Over O','Hop, H, Hop!','The Great X Jump','H Jumps Again','Mind the O'],dodge:['Look Out, H!','It\u2019s Raining O','Not the O!','H Says No Thanks'],catch:['Catch That X!','H Loves O','Hungry H','All the O'],fly:['H Can Fly','Up Goes H','A Sky Full of O','Fly, H, Fly!'],push:['Push the O','H Tidies Up','In You Go, O','H and the O'],race:['H Is Late','Beat the O','Go, H, Go!','The Big X Race'],sit:['H Sits']};
function titles(s,w=[]){const cap=t=>String(t||'').replace(/(^|[\s-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()),nm=(id,i)=>id==='box'&&w[i]&&w[i]!=='?'?w[i]:id==='mine'?'hero':id==='brother'?'brother':id==='vacuum'?'vacuum':id==='clock'?'clock':NAMES[id],H=cap(nm(s.hero,0)),none=s.obj==='none',X=cap(none?'nothing':nm(s.obj,1)),O=none?'Nothing':s.obj==='box'?X:s.n===1?X:cap(PLURAL[s.obj]||nm(s.obj,1)+'s'),fill=t=>t.replace(/\b[HOX]\b/g,k=>k==='H'?H:k==='O'?O:X);
  const l=[];if(s.n>=100&&!none)l.push(s.n+' '+O);if(s.jump===90)l.push(H+' in Orbit');if(s.hs>3)l.push('Giant '+H);if(s.hs<.3)l.push('Tiny '+H);if(s.place!=='none')l.push(H+' '+cap(PLACE_SAY[s.place]).replace(/\b(On|In|At|The|A)\b/g,m=>m.toLowerCase()));
  return[...new Set([...l,...TITLES[s.verb].map(fill)])]}

if(typeof module!=='undefined')module.exports={titles,judge,THINGS,VERBS,PLACES,STYLES,SKIES,TWISTS,NAMES,FIELDS,STICK,FAIR,NSTD,makeSpec,plain,problems,ways,clearFix,applyWay,encode,decode,codeText,textCode,sane,Sim,Bot,PLAYERS,playthrough,rng,tw,setTw,jumpHigh};
