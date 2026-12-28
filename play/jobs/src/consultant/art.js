// Drawn people. One head for everyone, used in the shop and on the video call. Units: head radius = 1.
const TAU=Math.PI*2,K='#33214f',clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-(2-2*t)**2/2,back=t=>1+2.7*(t-1)**3+1.7*(t-1)**2;
let LW=.085;
const ink=(c,f,lw=LW)=>{if(f){c.fillStyle=f;c.fill();}if(lw){c.lineWidth=lw;c.strokeStyle=K;c.stroke();}};
const el=(c,x,y,rx,ry,f,rot=0,lw=LW)=>{c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU);ink(c,f,lw);};
const rr=(c,x,y,w,h,r,f,lw=LW)=>{c.beginPath();c.roundRect(x,y,w,h,r);ink(c,f,lw);};
const poly=(c,pts,f,lw=LW,close=true)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(close)c.closePath();ink(c,f,lw);};
const line=(c,pts,lw=LW,col=K)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineWidth=lw;c.strokeStyle=col;c.stroke();};
const curve=(c,a,lw=LW,col=K)=>{c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=4)c.quadraticCurveTo(a[i],a[i+1],a[i+2],a[i+3]);c.lineWidth=lw;c.strokeStyle=col;c.stroke();};
const mixc=(a,b,t)=>{const f=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=f(a),y=f(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};

const MOODS={
 ok:{e:'open',b:[0,0],m:'smile'},happy:{e:'happy',b:[.08,0],m:'grin'},love:{e:'star',b:[.14,0],m:'grin',blush:1},laugh:{e:'happy',b:[.12,0],m:'laugh',tear:1},
 horror:{e:'wide',b:[.2,-.25],m:'wavy',pale:.35,sweat:1},shock:{e:'wide',b:[.22,0],m:'o'},sleepy:{e:'half',b:[-.04,0],m:'small'},asleep:{e:'closed',b:[-.02,0],m:'small',zz:1},
 hmm:{e:'open',b:[.02,.12],one:1,m:'flat'},mad:{e:'open',b:[-.1,.3],m:'sad'},sad:{e:'open',b:[.08,-.3],m:'sad'},yuck:{e:'closed',b:[-.06,.25],m:'tongue'},sour:{e:'x',b:[-.08,.2],m:'zig'},cry:{e:'closed',b:[.1,-.3],m:'wail',tear:1},
 bored:{e:'half',b:[0,0],m:'flat'},sing:{e:'closed',b:[.14,-.15],m:'o',blush:1},calm:{e:'closed',b:[.05,-.05],m:'smile'},cool:{e:'open',b:[.05,0],m:'grin'}};

function hairBack(c,p){const h=p.hc;switch(p.hair){
 case'bob':c.beginPath();c.moveTo(-1.12,.62);c.bezierCurveTo(-1.32,-.5,-1.05,-1.24,0,-1.26);c.bezierCurveTo(1.05,-1.24,1.32,-.5,1.12,.62);c.quadraticCurveTo(.9,.8,.62,.66);c.lineTo(-.62,.66);c.quadraticCurveTo(-.9,.8,-1.12,.62);ink(c,h);break;
 case'afro':for(let i=0;i<11;i++){const a=Math.PI*(.86+i*.128);el(c,Math.cos(a)*1.12,-.34+Math.sin(a)*1.02,.5,.48,h);}el(c,0,-.45,1.16,1.02,h,0,0);break;
 case'long':c.beginPath();c.moveTo(-1.15,1.3);c.bezierCurveTo(-1.4,-.4,-1.05,-1.24,0,-1.26);c.bezierCurveTo(1.05,-1.24,1.4,-.4,1.15,1.3);c.quadraticCurveTo(0,1.7,-1.15,1.3);ink(c,h);break;
 case'pony':el(c,-1.15,-.2,.36,.7,h,.5);break;
 case'puffs':for(const s of[-1,1]){el(c,s*1.0,-.86,.52,.5,h);el(c,s*.72,-.72,.2,.2,p.band||'#ffd34d');}break;
 case'bun':el(c,0,-1.32,.42,.36,h);break;}}
function hairFront(c,p){const h=p.hc;const cap=(y=-.3)=>{c.beginPath();c.moveTo(-1.0,y+.18);c.bezierCurveTo(-1.12,-.95,-.55,-1.2,0,-1.18);c.bezierCurveTo(.55,-1.2,1.12,-.95,1.0,y+.18);};switch(p.hair){
 case'bob':cap();c.bezierCurveTo(.8,-.5,.3,-.62,-.35,-.72);c.bezierCurveTo(-.6,-.55,-.85,-.4,-1.0,-.12);ink(c,h);break;
 case'curly':for(const[x,y,r]of[[-.86,-.42,.32],[-.72,-.82,.36],[-.32,-1.06,.38],[.14,-1.1,.38],[.58,-.92,.36],[.86,-.5,.32],[.0,-.78,.32],[-.4,-.7,.28],[.4,-.7,.28]])el(c,x,y,r,r,h);for(const[x,y,r]of[[-.3,-.92,.33],[.2,-.95,.34],[.5,-.8,.3],[-.55,-.72,.28]])el(c,x,y,r,r,h,0,0);break;
 case'afro':for(const x of[-.62,-.22,.2,.6])el(c,x,-.76-Math.abs(x)*-.12,.3,.26,h);for(const x of[-.4,0,.4])el(c,x,-.84,.34,.26,h,0,0);break;
 case'long':cap();c.bezierCurveTo(.7,-.75,.2,-.9,0,-.92);c.bezierCurveTo(-.3,-.85,-.8,-.6,-1.0,-.12);ink(c,h);break;
 case'puffs':cap(-.44);c.bezierCurveTo(.6,-.8,.2,-.82,0,-.95);c.bezierCurveTo(-.2,-.82,-.6,-.8,-1.0,-.26);ink(c,h);break;
 case'bun':case'pony':cap(-.42);c.bezierCurveTo(.6,-.85,-.6,-.85,-1.0,-.24);ink(c,h);break;
 case'short':cap(-.4);c.bezierCurveTo(.75,-.62,.5,-.78,.2,-.7);c.bezierCurveTo(-.2,-.62,-.7,-.7,-1.0,-.22);ink(c,h);break;
 case'spiky':c.beginPath();c.moveTo(-1,-.25);[[-1.15,-.8],[-.78,-.78],[-.72,-1.32],[-.32,-1.02],[-.05,-1.45],[.22,-1.02],[.66,-1.32],[.7,-.82],[1.12,-.78],[1,-.25],[.6,-.62],[.2,-.5],[-.2,-.66],[-.6,-.5]].forEach(q=>c.lineTo(...q));c.closePath();ink(c,h);break;
 case'side':for(const s of[-1,1])el(c,s*.95,-.12,.2,.34,h);break;}}
function hat(c,p,t){const a=p.hatc||'#ff6b57';switch(p.hat){
 case'paper':poly(c,[[-.92,-.72],[-.78,-1.42],[.78,-1.42],[.92,-.72]],'#fff');poly(c,[[-.96,-.62],[-.94,-.94],[.94,-.94],[.96,-.62]],a);el(c,.3,-1.2,.13,.13,'#1fa79a');break;
 case'feather':el(c,0,-.72,1.62,.3,a);c.beginPath();c.moveTo(-.85,-.76);c.bezierCurveTo(-.9,-1.6,.9,-1.6,.85,-.76);c.quadraticCurveTo(0,-.6,-.85,-.76);ink(c,a);curve(c,[-.86,-.84,0,-.66,.86,-.84],.16,'#ffd34d');c.save();c.translate(.7,-.95);c.rotate(.35+Math.sin(t*3)*.12);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.1,-.7,.6,-1.2,1.0,-1.1);c.bezierCurveTo(1.05,-.6,.6,-.1,0,0);ink(c,'#3fc1b0');line(c,[[.05,-.05],[.8,-.95]],.05);c.restore();break;
 case'prop':c.beginPath();c.arc(0,-.52,.98,Math.PI,TAU);c.closePath();ink(c,a);c.beginPath();c.moveTo(-.34,-.52);c.bezierCurveTo(-.4,-1.2,-.1,-1.5,0,-1.5);c.bezierCurveTo(.1,-1.5,.4,-1.2,.34,-.52);c.closePath();ink(c,'#ffd34d');line(c,[[0,-1.5],[0,-1.72]]);el(c,Math.cos(t*14)*.3,-1.74,Math.abs(Math.cos(t*14))*.36+.06,.09,'#1fa79a');el(c,-Math.cos(t*14)*.3,-1.74,Math.abs(Math.cos(t*14))*.36+.06,.09,'#1fa79a');break;
 case'veil':c.globalAlpha=.75;c.beginPath();c.moveTo(-.7,-1.05);c.bezierCurveTo(-1.9,0,-1.7,1.6,-1.9,2.6);c.lineTo(-.6,2.4);c.bezierCurveTo(-1.1,1,-1,0,-.3,-1.1);ink(c,'#fff');c.globalAlpha=1;for(const x of[-.5,-.2,.12,.42])el(c,x,-1.1+Math.abs(x)*.2,.17,.17,x===-.2?'#ff9bb0':'#fff');break;
 case'fire':el(c,0,-.66,1.25,.24,a);c.beginPath();c.moveTo(-.9,-.68);c.bezierCurveTo(-.9,-1.6,.9,-1.6,.9,-.68);c.closePath();ink(c,a);poly(c,[[-.26,-.78],[-.3,-1.16],[0,-1.34],[.3,-1.16],[.26,-.78]],'#ffd34d');break;
 case'swim':c.beginPath();c.moveTo(-1.03,-.2);c.bezierCurveTo(-1.16,-1.0,-.6,-1.26,0,-1.26);c.bezierCurveTo(.6,-1.26,1.16,-1.0,1.03,-.2);c.quadraticCurveTo(0,-.86,-1.03,-.2);ink(c,a);if(p.pat==='stripe')curve(c,[-.02,-1.24,.12,-.9,.02,-.56],.2,p.patc);if(p.pat==='dots')for(const[x,y]of[[-.55,-.82],[0,-1],[.55,-.82],[-.85,-.5],[.85,-.5],[.02,-.7]])el(c,x,y,.09,.09,p.patc,0,0);if(p.pat==='star'){c.beginPath();for(let i=0;i<10;i++){const q=-Math.PI/2+i*Math.PI/5,r=i%2?.12:.28;c.lineTo(.32+Math.cos(q)*r,-.88+Math.sin(q)*r);}c.closePath();ink(c,p.patc,.05);}if(p.pat==='fin')poly(c,[[-.2,-1.22],[.02,-1.72],[.34,-1.2]],a);if(p.pat==='wave')curve(c,[-.78,-.7,-.58,-1.0,-.36,-.8,-.14,-.6,.04,-.84,.22,-1.06,.42,-.82,.6,-.62,.78,-.74],.11,p.patc);break;
 case'band':c.beginPath();c.moveTo(-1.0,-.42);c.quadraticCurveTo(0,-.72,1.0,-.42);c.lineTo(1.0,-.64);c.quadraticCurveTo(0,-.94,-1.0,-.64);c.closePath();ink(c,a);break;
 case'cap':c.beginPath();c.arc(0,-.5,1,Math.PI,TAU);c.closePath();ink(c,a);c.beginPath();c.moveTo(.2,-.5);c.quadraticCurveTo(1.2,-.75,1.6,-.42);c.quadraticCurveTo(1,-.35,.2,-.5);ink(c,a);break;}}
// face directions: 3/4 view is faked by sliding features with p.turn (-1..1)
function head(c,p,m,t,o={}){const M=typeof m==='string'?MOODS[m]:m,tx=(o.turn||0)*.2,sk=M.pale?mixc(p.skin,'#e8f0ff',M.pale):p.skin,rx=p.rx||1,ry=p.ry||1;c.save();c.lineJoin=c.lineCap='round';LW=.085;
 if(p.hat==='veil')hat(c,p,t);
 hairBack(c,p);if(p.hair!=='bob'&&p.hair!=='long'&&p.hair!=='afro')for(const s of[-1,1])el(c,s*rx*.98,.06,.17,.22,sk);
 c.beginPath();c.moveTo(-rx,-.1);c.bezierCurveTo(-rx*1.02,-1.05,rx*1.02,-1.05,rx,-.1);c.bezierCurveTo(rx*1.02,.62*ry,rx*.5,1.02*ry,0,1.02*ry);c.bezierCurveTo(-rx*.5,1.02*ry,-rx*1.02,.62*ry,-rx,-.1);ink(c,sk);
 if(p.beard||o.beard){const b=(p.beard||0)+(o.beard||0),L=.35+b*2.6,bc=p.bc||p.hc;c.beginPath();c.moveTo(-rx*.98,.02);c.bezierCurveTo(-rx*1.05,.6,-rx*(.7+b*.25),1.0+L*.7,tx*.5+Math.sin(t*2)*.05*b,.9+L);c.bezierCurveTo(rx*(.7+b*.25),1.0+L*.7,rx*1.05,.6,rx*.98,.02);c.bezierCurveTo(rx*.7,.3,rx*.4,.2,0,.2);c.bezierCurveTo(-rx*.4,.2,-rx*.7,.3,-rx*.98,.02);ink(c,bc);if(b>.3)for(const x of[-.3,0,.3])curve(c,[x,.9,x*1.2,.8+L*.4,x*.8,.75+L*.72],.05,mixc(bc,'#33214f',.35));}
 if(M.blush||p.blush!==0)for(const s of[-1,1])el(c,s*.6+tx,.3,.17,.11,M.blush?'#ff7f86':mixc(sk,'#ff6b57',.35),0,0);
 hairFront(c,p);
 // eyes
 const lx=o.lx||0,ly=o.ly||0,blink=(M.e==='open'||M.e==='wide')&&((t+(p.seed||0)*1.7)%3.7<.13),E=blink?'closed':M.e,ex=.36,ey=-.04;
 for(const s of[-1,1]){const x=s*ex+tx,y=ey;
  if(E==='open'||E==='wide'){const r=E==='wide'?.27:.2;el(c,x,y,r*.92,r*1.12,'#fff',0,.06);const q=E==='wide'?.075:.115;el(c,x+lx*.08,y+ly*.08,q,q*1.12,K,0,0);el(c,x+lx*.08+.035,y+ly*.08-.045,.034,.034,'#fff',0,0);if(p.lash)curve(c,[x+s*.12,y-.2,x+s*.24,y-.24,x+s*.27,y-.34],.055);}
  else if(E==='half'){el(c,x,y,.19,.21,'#fff',0,.06);el(c,x+lx*.06,y+.07,.1,.1,K,0,0);c.beginPath();c.ellipse(x,y,.21,.23,0,Math.PI,TAU);c.closePath();ink(c,mixc(sk,'#33214f',.16),.06);}
  else if(E==='happy'){c.beginPath();c.arc(x,y+.08,.18,Math.PI*1.08,Math.PI*1.92);c.lineWidth=.1;c.strokeStyle=K;c.stroke();}
  else if(E==='closed'){c.beginPath();c.arc(x,y-.04,.17,.18*Math.PI,.82*Math.PI);c.lineWidth=.085;c.strokeStyle=K;c.stroke();}
  else if(E==='x'){line(c,[[x-s*.15,y-.12],[x+s*.1,y+.01],[x-s*.15,y+.13]],.085);}
  else if(E==='star'){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=(i%2?.13:.29)*(1+Math.sin(t*9)*.08);c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}c.closePath();ink(c,'#ffc62e',.06);}
  // brows
  if(p.brow!==0){const b=M.b,ty=-.37-b[0]-(M.one&&s>0?.16:0),tl=b[1]*s*-1;curve(c,[x-.17,ty-tl*.4*-s*s+(-.17)*tl*-1,x,ty-.07,x+.17,ty+.17*tl*-1],p.bw||.1,p.brc||mixc(p.hc||K,K,.45));}}
 // nose
 if(p.nose==='big')el(c,tx*1.3,.24,.2,.17,mixc(sk,'#ff6b57',.22));else curve(c,[tx*1.4-.05,.14,tx*1.4+.1,.24,tx*1.4-.04,.28],.065);
 // mouth
 const mx=tx*1.1,my=.52,op=o.talk?Math.abs(Math.sin(t*13+(p.seed||0)))*.6+Math.abs(Math.sin(t*7.3))*.4:0,red='#7c2338',tong='#ff7f86';
 const mo=(w,h)=>{c.save();c.beginPath();c.ellipse(mx,my,w,h,0,0,TAU);c.fillStyle=red;c.fill();c.clip();el(c,mx,my+h*.75,w*.8,h*.6,tong,0,0);c.restore();c.beginPath();c.ellipse(mx,my,w,h,0,0,TAU);c.lineWidth=.07;c.strokeStyle=K;c.stroke();};
 if(!o.nomouth){if(o.talk)mo(.2+op*.05,.06+op*.2);
 else switch(M.m){case'smile':curve(c,[mx-.24,my-.04,mx,my+.2,mx+.24,my-.04],.08);break;case'small':curve(c,[mx-.1,my,mx,my+.06,mx+.1,my],.08);break;case'flat':line(c,[[mx-.2,my+.02],[mx+.2,my-.02]],.08);break;case'sad':curve(c,[mx-.22,my+.12,mx,my-.12,mx+.22,my+.12],.08);break;
  case'grin':case'laugh':{const h=M.m==='laugh'?.38+Math.sin(t*16)*.05:.27,w=M.m==='laugh'?.42:.36;c.save();c.beginPath();c.moveTo(mx-w,my-.1);c.quadraticCurveTo(mx,my-.02,mx+w,my-.1);c.bezierCurveTo(mx+w*.9,my+h*1.1,mx-w*.9,my+h*1.1,mx-w,my-.1);c.fillStyle=red;c.fill();c.clip();el(c,mx,my+h*.75,w*.6,h*.4,tong,0,0);c.fillStyle='#fff';c.fillRect(mx-w,my-.14,w*2,.13);c.restore();c.beginPath();c.moveTo(mx-w,my-.1);c.quadraticCurveTo(mx,my-.02,mx+w,my-.1);c.bezierCurveTo(mx+w*.9,my+h*1.1,mx-w*.9,my+h*1.1,mx-w,my-.1);c.lineWidth=.07;c.strokeStyle=K;c.stroke();break;}
  case'o':mo(.15,.2+Math.sin(t*5)*.02);break;case'wail':mo(.3,.24+Math.sin(t*18)*.04);break;case'wavy':curve(c,[mx-.32,my+.05,mx-.24,my-.1,mx-.16,my+.04,mx-.08,my+.16,mx,my+.04,mx+.08,my-.1,mx+.16,my+.04,mx+.24,my+.16,mx+.32,my+.03],.08);break;case'zig':line(c,[[mx-.26,my],[mx-.13,my-.08],[mx,my+.05],[mx+.13,my-.08],[mx+.26,my+.02]],.08);break;
  case'tongue':line(c,[[mx-.24,my],[mx+.24,my]],.08);c.beginPath();c.moveTo(mx-.12,my);c.lineTo(mx-.12,my+.2);c.quadraticCurveTo(mx,my+.38,mx+.12,my+.2);c.lineTo(mx+.12,my);ink(c,tong,.065);break;}}
 if(p.mo){c.beginPath();c.moveTo(mx,.33);c.bezierCurveTo(mx+.2,.24,mx+.55,.3,mx+.66,.52);c.bezierCurveTo(mx+.45,.56,mx+.2,.56,mx,.44);c.bezierCurveTo(mx-.2,.56,mx-.45,.56,mx-.66,.52);c.bezierCurveTo(mx-.55,.3,mx-.2,.24,mx,.33);ink(c,p.hc);}
 if(p.glass){for(const s of[-1,1]){c.beginPath();if(p.glass==='round')c.arc(s*ex+tx,ey,.31,0,TAU);else{c.moveTo(s*.1+tx,ey-.2);c.lineTo(s*.74+tx,ey-.32);c.quadraticCurveTo(s*.76+tx,ey+.26,s*.4+tx,ey+.26);c.quadraticCurveTo(s*.1+tx,ey+.26,s*.1+tx,ey-.2);}c.lineWidth=.1;c.strokeStyle=p.gc||'#d8364f';c.stroke();}line(c,[[tx-.1,ey-.06],[tx+.1,ey-.06]],.09,p.gc||'#d8364f');}
 const goggles=ey=>{for(const s of[-1,1]){const R=p.gogr||.32,X=s*(p.gogr?.4:.37)+tx;c.globalAlpha=.28;el(c,X,ey,R,R*.86,p.gog,0,0);c.globalAlpha=1;c.beginPath();c.ellipse(X,ey,R,R*.86,0,0,TAU);c.lineWidth=.16;c.strokeStyle=K;c.stroke();c.lineWidth=.075;c.strokeStyle=p.gog;c.stroke();line(c,[[X+s*R,ey],[s*rx*1.0,ey-.06]],.12,K);}line(c,[[tx-.07,ey],[tx+.07,ey]],.1,K);};if(p.gog&&!p.gogUp)goggles(ey);
 if(p.freck)for(const[x,y]of[[-.66,.2],[-.5,.3],[-.72,.36],[.66,.2],[.5,.3],[.72,.36]])el(c,x+tx,y,.045,.04,'#a5583a',0,0);
 if(p.ring)for(const s of[-1,1])el(c,s*rx*.98,.52,.17,.2,p.ring);
 if(p.hat&&p.hat!=='veil')hat(c,p,t);
 if(p.gog&&p.gogUp)goggles(-.74);
 if(p.phones){c.beginPath();c.arc(0,-.12,1.2,Math.PI*1.04,Math.PI*1.96);c.lineWidth=.3;c.strokeStyle=K;c.stroke();c.lineWidth=.15;c.strokeStyle=p.phones;c.stroke();for(const s of[-1,1])rr(c,s*1.13-.2,-.32,.4,.66,.17,p.phones);}
 if(M.sweat){const y=(t*1.3)%1;c.globalAlpha=1-y;for(const s of[-1,1]){c.beginPath();const X=s*1.05,Y=-.6+y*.8;c.moveTo(X,Y-.22);c.quadraticCurveTo(X+.2,Y+.12,X,Y+.12);c.quadraticCurveTo(X-.2,Y+.12,X,Y-.22);ink(c,'#8fdcf2',.05);}c.globalAlpha=1;}
 if(M.tear)for(const s of[-1,1]){const y=(t*1.6+(s>0?.4:0))%1;c.globalAlpha=1-y*y;el(c,s*(.72+y*.5)+tx,.05+y*(M.m==='wail'?.9:.3)-(M.m==='wail'?0:Math.sin(y*3)*.4),.09,.12,'#8fdcf2',0,.045);c.globalAlpha=1;}
 if(M.zz)for(let i=0;i<3;i++){const q=(t*.5+i/3)%1;c.globalAlpha=Math.sin(q*Math.PI);c.save();c.translate(.9+q*.9,-.8-q*1.1);const s=.18+q*.22;line(c,[[-s,-s],[s,-s],[-s,s],[s,s]],.1,'#fff');c.restore();c.globalAlpha=1;}
 c.restore();}

// Everyone in the story
const WHO={
 bo:{skin:'#d9a173',hc:'#3a2530',hair:'side',mo:1,hat:'paper',hatc:'#ff8fa3',nose:'big',rx:1.08,ry:.98,seed:1,top:'#fff6e4',ap:'#ff8fa3'},
 vera:{skin:'#f3cba6',hc:'#dfe3ea',hair:'bob',glass:'cat',gc:'#d8364f',rx:.9,ry:1.06,seed:2,top:'#2b3f73',lash:1,brc:'#8a8fa3'},
 dev:{skin:'#a86f49',hc:'#2a1f2e',hair:'curly',phones:'#ffb52e',rx:.95,seed:3,top:'#1fa79a'},
 lou:{skin:'#855339',hc:'#f0b429',hair:'afro',ring:'#ff6b57',rx:.94,seed:4,top:'#ff8a3c',lash:1}};
const CROWD=[
 {id:'madame',skin:'#f3cba6',hc:'#8c3b2e',hair:'bun',hat:'feather',hatc:'#e4476f',lash:1,ring:'#ffd34d',top:'#e4476f',leg:'#7c2338',h:1.06,seed:5},
 {id:'kid',skin:'#c98a62',hc:'#2a1f2e',hair:'short',hat:'prop',hatc:'#4fa8e0',top:'#ffd34d',leg:'#4fa8e0',h:.7,seed:6},
 {id:'suit',skin:'#f0c39a',hc:'#7a4a2c',hair:'short',top:'#5b6b8c',leg:'#46536f',tie:'#ff6b57',h:1.1,rx:.92,seed:7},
 {id:'gran',skin:'#e8b48c',hc:'#eceaf2',hair:'bun',glass:'round',gc:'#1fa79a',top:'#b7d96b',leg:'#7a9a3c',h:.84,rx:1.04,seed:8,cane:1},
 {id:'jog',skin:'#6f4431',hc:'#2a1f2e',hair:'spiky',hat:'band',hatc:'#ff6b57',top:'#7fe0d2',leg:'#33214f',h:1.02,seed:9,jog:1},
 {id:'bride',skin:'#dba37a',hc:'#3a2530',hair:'long',hat:'veil',lash:1,top:'#ffffff',leg:'#ffffff',dress:1,h:1.02,seed:10},
 {id:'cap',skin:'#a86f49',hc:'#2a1f2e',hair:'side',hat:'cap',hatc:'#2f9e62',top:'#f28f3b',leg:'#4b5d7a',h:1.16,rx:.88,seed:11},
 {id:'nurse',skin:'#f3cba6',hc:'#e0823d',hair:'pony',top:'#7cc7e8',leg:'#7cc7e8',h:.98,seed:12},
 {id:'fire',skin:'#855339',hc:'#2a1f2e',hair:'side',hat:'fire',hatc:'#e4473a',top:'#f0b429',leg:'#c98a1e',h:1.12,seed:13,mo:1},
 {id:'red',skin:'#f6d3b4',hc:'#c4452f',hair:'curly',top:'#46a36b',leg:'#6b4c3a',h:.96,seed:14,glass:'round',gc:'#33214f'},
 {id:'tall',skin:'#c98a62',hc:'#3a2530',hair:'long',top:'#ff9bb0',leg:'#33507a',h:1.12,rx:.88,seed:15,lash:1},
 {id:'pop',skin:'#e8b48c',hc:'#cfd2dc',hair:'side',mo:1,top:'#c9a27a',leg:'#7a5b46',h:.92,rx:1.05,seed:16},
 {id:'kid2',skin:'#f3cba6',hc:'#e0a93d',hair:'pony',top:'#ff6b57',leg:'#fff6e4',h:.66,seed:17},
 {id:'cool',skin:'#6f4431',hc:'#2a1f2e',hair:'afro',top:'#fff6e4',leg:'#e4476f',h:1.0,seed:18,ring:'#ffd34d'}];

// Whole person, origin at the feet, about 150 units tall. o: {dir,walk,mood,armL,armR,prop,turn,beard,talk}
function limb(c,pts,col,w=11){c.lineCap=c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=K;c.lineWidth=w+5;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function person(c,p,x,y,t,o={}){const s=(p.h||1)*(o.s||1),w=o.walk?Math.sin(o.walk):0,bob=o.walk?Math.abs(Math.cos(o.walk))*4:Math.sin(t*2.2+(p.seed||0))*1.2,lift=o.lift||0;
 c.save();c.translate(x,y);c.globalAlpha*=.18;c.beginPath();c.ellipse(0,2,30*s,7*s,0,0,TAU);c.fillStyle=K;c.fill();c.globalAlpha/=.18;c.translate(0,-lift);c.scale(s*(o.dir||1)*(p.w||1),s);
 if(p.dress){c.beginPath();c.moveTo(-15,-78);c.bezierCurveTo(-22,-40,-50,-14,-54,0);c.quadraticCurveTo(0,8,54,0);c.bezierCurveTo(50,-14,22,-40,15,-78);c.closePath();ink(c,p.leg,2.6);for(let i=-1;i<2;i++)curve(c,[i*9,-60,i*16,-30,i*27,-4],1.6,'#d8d3e6');}
 else for(const q of[-1,1]){const fx=q*10+w*q*17,fy=o.walk?-Math.max(0,Math.cos(o.walk)*q)*9:0;limb(c,[[q*8,-42],[(q*8+fx)/2+(o.walk?4:0),-22],[fx,-6+fy]],p.leg,12);if(p.jam)limb(c,[[q*8,-42],[(q*8+fx)/2+(o.walk?4:0),-20]],p.jam,13);c.beginPath();c.ellipse(fx+5,-4+fy,11,6,0,0,TAU);ink(c,p.shoe||'#fff6e4',2.6);}
 c.translate(0,-bob);
 const sw=w*20,arm=(q,tgt,behind)=>{const sx=q*18,sy=-84;const h=tgt||[q*27-sw*q,-50+(o.walk?-Math.abs(w)*5:0)];const mx=(sx+h[0])/2+q*7,my=(sy+h[1])/2+5;limb(c,[[sx,sy],[mx,my],h],p.sl||p.top,10);c.beginPath();c.arc(h[0],h[1],6.5,0,TAU);ink(c,p.skin,2.6);return h;};
 const L=arm(-1,o.armL);
 c.beginPath();c.moveTo(-19,-90);c.quadraticCurveTo(0,-99,19,-90);c.bezierCurveTo(27,-70,27,-52,24,-38);c.quadraticCurveTo(0,-31,-24,-38);c.bezierCurveTo(-27,-52,-27,-70,-19,-90);ink(c,p.top,2.8);
 if(p.ap){c.beginPath();c.moveTo(-14,-86);c.lineTo(14,-86);c.lineTo(20,-38);c.quadraticCurveTo(0,-33,-20,-38);c.closePath();ink(c,p.ap,2.2);}
 if(p.tpat==='side')for(const q of[-1,1])curve(c,[q*15,-88,q*22,-70,q*19,-40],4,p.patc);
 if(p.tpat==='dots')for(const[x,y]of[[-10,-82],[9,-76],[-14,-62],[3,-60],[15,-52],[-6,-45]])el(c,x,y,3.2,3.2,p.patc,0,0);
 if(p.medal){line(c,[[-9,-93],[0,-70],[9,-93]],3,'#e4476f');el(c,0,-64,8,8,'#ffc62e',0,2.4);}
 if(p.shorts&&p.baggy){c.beginPath();c.moveTo(-26,-56);c.quadraticCurveTo(0,-49,26,-56);c.lineTo(31,-17);c.lineTo(4,-15);c.lineTo(0,-34);c.lineTo(-4,-15);c.lineTo(-31,-17);c.closePath();ink(c,p.shorts,2.6);if(p.patc)for(const q of[-1,1])line(c,[[q*21,-52],[q*25,-19]],4,p.patc);}
 else if(p.shorts){c.beginPath();c.moveTo(-25,-52);c.quadraticCurveTo(0,-46,25,-52);c.lineTo(23,-30);c.lineTo(3,-28);c.lineTo(0,-36);c.lineTo(-3,-28);c.lineTo(-23,-30);c.closePath();ink(c,p.shorts,2.6);}
 if(p.tie)poly(c,[[-3,-92],[3,-92],[5,-62],[0,-55],[-5,-62]],p.tie,2);
 c.save();c.translate(0,-117);c.rotate((o.tilt||0)*(o.dir||1));c.scale(27*(p.hs||1)/(p.w||1),27*(p.hs||1));head(c,p,o.mood||'ok',t,{turn:o.turn??.7,lx:o.lx??.5,ly:o.ly,beard:o.beard,talk:o.talk});c.restore();
 const Rr=arm(1,o.armR);if(o.prop){c.save();c.translate(...Rr);o.prop(c);c.restore();}if(o.propL){c.save();c.translate(...L);o.propL(c);c.restore();}
 if(p.cane){limb(c,[[Rr[0],Rr[1]-4],[Rr[0]+2,bob-2]],'#9a6a3c',4);}
 c.restore();}
// Shoulders and head for the video call. Origin at the chin line centre, head radius 1.
function bust(c,p,m,t,o={}){c.save();c.lineJoin=c.lineCap='round';LW=.085;c.beginPath();c.moveTo(-2.05,6);c.lineTo(-2.05,2.6);c.bezierCurveTo(-2.0,1.45,-1.2,1.12,-.42,1.02);c.lineTo(.42,1.02);c.bezierCurveTo(1.2,1.12,2.0,1.45,2.05,2.6);c.lineTo(2.05,6);c.closePath();ink(c,p.top);
 if(p===WHO.vera){poly(c,[[-.42,1.02],[0,1.9],[.42,1.02]],'#fff');poly(c,[[-.42,1.0],[-.92,1.12],[-.6,1.9],[-.12,2.7],[0,6],[.02,2]],'#22335f');poly(c,[[.42,1.0],[.92,1.12],[.6,1.9],[.12,2.6],[0,1.95]],'#22335f');for(let i=-3;i<4;i++)el(c,i*.13,1.2+(.4-Math.abs(i)*.1)*.45,.075,.075,'#fff',0,.045);}
 if(p===WHO.dev){curve(c,[-.6,1.1,0,1.75,.6,1.1],.22,'#168579');line(c,[[-.22,1.55],[-.26,2.1]],.06,'#fff');line(c,[[.22,1.55],[.26,2.1]],.06,'#fff');}
 if(p===WHO.lou){rr(c,-.5,.84,1,.42,.16,'#ff8a3c');}
 if(p===WHO.bo){c.beginPath();c.moveTo(-.85,1.22);c.lineTo(-.7,6);c.lineTo(.7,6);c.lineTo(.85,1.22);c.quadraticCurveTo(0,1.75,-.85,1.22);ink(c,p.ap);}
 c.save();c.translate(0,(o.nod||0)*.12);c.rotate(o.tilt||0);head(c,p,m,t,o);c.restore();
 c.restore();}
// Kevin the cat
function cat(c,t,o={}){c.save();c.lineJoin=c.lineCap='round';LW=.09;const B='#2f2938',W='#fff',step=o.walk?Math.sin(t*9)*.14:0;
 c.beginPath();c.moveTo(-1.5,-.1);c.bezierCurveTo(-2.3,-.3,-2.1,-1.6+Math.sin(t*2.4)*.3,-2.7,-1.7+Math.sin(t*2.4)*.4);c.lineWidth=.44;c.strokeStyle=K;c.stroke();c.lineWidth=.3;c.strokeStyle=B;c.stroke();
 for(const[x,q]of[[-1.15,1],[-.75,-1],[.55,1],[.95,-1]])limb2(c,[[x,.3],[x+step*q,1.02]],W);
 c.beginPath();c.ellipse(-.1,0,1.6,.78,0,0,TAU);ink(c,B);el(c,.1,.42,1.05,.3,W,0,0);
 c.save();c.translate(1.55,-.62+(o.walk?Math.abs(step)*.3:0));for(const s of[-1,1]){poly(c,[[s*.72,-.3],[s*.66,-1.12],[s*.12,-.66]],B);poly(c,[[s*.58,-.45],[s*.57,-.85],[s*.3,-.62]],'#ff9bb0',0);}
 el(c,0,0,.86,.76,B);c.beginPath();c.moveTo(0,-.5);c.bezierCurveTo(.2,0,.55,.2,.42,.5);c.quadraticCurveTo(0,.86,-.42,.5);c.bezierCurveTo(-.55,.2,-.2,0,0,-.5);c.fillStyle=W;c.fill();
 const sh=o.e==='shut';for(const s of[-1,1]){if(sh)curve(c,[s*.36-.16,-.04,s*.36,.12,s*.36+.16,-.04],.08,'#ffe08a');else{el(c,s*.36,-.04,.2,.22,'#ffe08a',0,.05);el(c,s*.36+(o.lx||0)*.06,-.04,o.e==='wide'?.15:.055,.17,K,0,0);}}
 poly(c,[[-.09,.2],[.09,.2],[0,.31]],'#ff7f86',.045);curve(c,[-.18,.42,-.05,.5,0,.32,.05,.5,.18,.42],.06);for(const s of[-1,1])for(const q of[0,.14])line(c,[[s*.45,.28+q],[s*1.05,.2+q*1.8]],.035,'#fff');c.restore();c.restore();}
function limb2(c,p,col){c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[1]);c.lineWidth=.44;c.strokeStyle=K;c.stroke();c.lineWidth=.28;c.strokeStyle=col;c.stroke();}
function goose(c,t,o={}){c.save();c.lineJoin=c.lineCap='round';LW=.07;const hk=o.honk||0;for(const s of[-.22,.2]){line(c,[[s,.62],[s+(o.walk?Math.sin(t*10+(s>0?3:0))*.14:0),1.08]],.13,'#ff9a2e');poly(c,[[s-.05,1.02],[s+.28,1.12],[s-.16,1.14]],'#ff9a2e',.05);}
 c.beginPath();c.moveTo(-1.15,-.25);c.bezierCurveTo(-.9,.95,.75,.95,.85,.05);c.bezierCurveTo(.9,-.35,.5,-.4,.1,-.3);c.bezierCurveTo(-.4,-.2,-.9,-.1,-1.15,-.25);ink(c,'#fff');curve(c,[-.6,.12,-.1,.5,.45,.12],.06);
 c.save();c.translate(.55,-.1);c.rotate(hk*.25);c.beginPath();c.moveTo(-.2,.1);c.bezierCurveTo(-.05,-.5,-.15,-.9,0,-1.25);c.bezierCurveTo(.12,-1.6,.62,-1.6,.66,-1.2);c.bezierCurveTo(.66,-.85,.3,-.9,.28,-.5);c.bezierCurveTo(.27,-.2,.4,0,.25,.25);ink(c,'#fff');c.fillStyle='#fff';c.fillRect(-.18,.05,.4,.25);
 c.save();c.translate(.62,-1.2);poly(c,[[0,-.12],[.62,-.04-hk*.24],[.02,.06]],'#ff9a2e',.055);poly(c,[[0,.02],[.52,.08+hk*.3],[-.02,.17]],'#f07f12',.055);c.restore();
 el(c,.4,-1.28,.065,.08,K,0,0);if(o.blush)el(c,.32,-1.06,.1,.06,'#ff9bb0',0,0);c.restore();c.restore();}
