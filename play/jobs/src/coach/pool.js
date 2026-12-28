// The pool, seen from the side. x runs along the lanes (0 = left wall, PL = right wall). Lane i lies at laneY(i); up is negative.
const cv=document.getElementById('scene'),cx=cv.getContext('2d');let W=0,H=0,D=1,T=0,vL=-9e9,vR=9e9;const vis=(a,b)=>b>vL&&a<vR;
const PL=1000,LH=88,WATER='#58c6e2',laneY=i=>46+i*LH,SK=-.3,lx=i=>i<0?0:laneY(i)*SK;// each lane sits a little further left than the one behind it
const pool={n:5,cam:{x:500,y:0,z:.5},to:{x0:0,x1:1000,y0:-260,y1:460},k:3,race:false,clock:0,bits:[],duck:{x:300,lane:4,v:14,on:true},cheer:0,night:0,ripple:0};
// ---------- the team
const suit=(o,sh)=>({...o,sl:o.sl||o.skin,leg:o.skin,shoe:o.skin,hair:'none',hat:'swim',top:sh?o.skin:o.col||'#1fa79a',shorts:sh?o.col||'#1fa79a':null,brow:1});
// Each kid has one colour (cap and suit), one size, one way of standing and one way of swimming. L is how they look on land.
const land=(o,l)=>({...o,L:{...o,...l}});
const KIDS={
 rosa:land(suit({id:'rosa',skin:'#c98a62',hc:'#3a2530',col:'#e4473a',hatc:'#e4473a',pat:'stripe',patc:'#fff6e4',tpat:'side',gog:'#fff6e4',h:.94,w:.96,rx:.94,seed:1,lash:1,medal:1}),{hair:'pony',gogUp:1}),
 kai:land(suit({id:'kai',skin:'#f0c39a',hc:'#33262f',col:'#2f7fd1',jam:'#2f7fd1',hatc:'#2f7fd1',pat:'fin',gog:'#ffd34d',h:.86,w:1.12,hs:1.02,rx:1.02,seed:2},1),{hair:'spiky',hat:null,gogUp:1}),
 ines:land(suit({id:'ines',skin:'#855339',hc:'#2a1f2e',col:'#ffd34d',sl:'#ffd34d',tpat:'dots',hatc:'#ffd34d',pat:'dots',patc:'#ff6b57',gog:'#ff9bb0',h:.76,hs:1.06,seed:3,lash:1}),{hair:'puffs',hat:null,gog:null}),
 theo:land(suit({id:'theo',skin:'#f6d3b4',hc:'#e0662f',col:'#46a36b',hatc:'#46a36b',pat:'wave',patc:'#fff6e4',gog:'#ff8a3c',h:1.16,w:.86,hs:.88,rx:.88,ry:1.12,seed:4,freck:1},1),{hair:'curly',hat:null,gog:null}),
 gus:land(suit({id:'gus',skin:'#d9a173',hc:'#3a2530',col:'#ff8a3c',baggy:1,hatc:'#ff8a3c',pat:'star',patc:'#ffe9b0',gog:'#4fa8e0',gogr:.43,h:.62,w:1.04,hs:1.2,rx:1.12,ry:.94,seed:5},1),{})};
// what each kid does while standing around
function idle(k,t){switch(k.p.id){
 case'rosa':return{armL:[-28,-57],armR:[28,-57],tilt:Math.sin(t*1.2)*.05};
 case'kai':{const a=Math.sin(t*24)*4;return{armL:[-33+a,-54],armR:[33+a,-54],lift:Math.abs(Math.sin(t*6.5))*6};}
 case'ines':return{armL:[-5,-57],armR:[7,-57],tilt:Math.sin(t*1.1)*.07,lx:Math.sin(t*.9),ly:.5};
 case'theo':return{tilt:Math.sin(t*1.7)*.12,armR:t%5<1.6?[36+Math.sin(t*10)*8,-128]:null};
 case'gus':{const u=t*1.1%2.6;return{lift:u<1?Math.abs(Math.sin(u*TAU))*13:0,tilt:Math.sin(t*2.6)*.06};}}return{};}
const ORDER=['rosa','kai','ines','theo','gus'];
const rival=(cap,s,i)=>suit({id:'r'+i,col:cap,skin:['#f0c39a','#6f4431','#c98a62','#f3cba6'][i%4],hc:'#3a2530',hatc:cap,gog:'#fff6e4',h:.86+(i%3)*.04,seed:20+i+s,pat:s?'stripe':'dots',patc:'#fff6e4'},i%2);
const RIV=[0,1].map(s=>[0,1,2,3].map(i=>{const r=rival(s?'#b8405e':'#33427a',s,i);if(r.shorts)r.shorts=s?'#b8405e':'#33427a';else r.top=s?'#b8405e':'#33427a';return r;}));
// ---------- camera
function safe(){const r=dockEl.getBoundingClientRect();if(ui.dockOn&&r.width>10&&!dockEl.classList.contains('hi')){if(ui.side&&!ui.pill)return{x:0,y:ui.top,w:r.left-8,h:H-ui.top};return{x:0,y:ui.top,w:W,h:r.top-ui.top-6};}return{x:0,y:ui.top,w:W,h:H-ui.top-ui.bot};}
// a wide window, and for a phone held upright its own window: p = left and right, py = top and bottom
function look(x0,x1,y0,y1,k=3.2,p,py,pl){pool.to={x0,x1,y0,y1,p,py,pl};pool.k=k;}
// on a phone held upright the deck is deeper and the kids stand in two rows, so they can be big
const SPOT={rosa:[394,-132],theo:[500,-132],kai:[606,-132],ines:[444,-14],gus:[558,-14]};
const deep=()=>pool.huddle&&ui.tall;
function stand(){for(const id of ORDER){const k=K5[id];if(k.lane>=0||!pool.huddle)continue;const i=ORDER.indexOf(id);[k.x,k.sy]=deep()?SPOT[id]:[500+(i-2)*90,-14];}}
function camT(){const s=safe(),q={...pool.to};if(q.p&&ui.tall){[q.x0,q.x1]=q.p;if(q.py)[q.y0,q.y1]=q.py;if(q.pl!=null)q.lift=q.pl;}const z=Math.min(s.w/(q.x1-q.x0),s.h/(q.y1-q.y0)),ex=s.h-z*(q.y1-q.y0);return{z,x:(q.x0+q.x1)/2-(s.x+s.w/2-W/2)/z,y:q.y1-(s.y+s.h-ex*(q.lift??.42)-H/2)/z};}
const snapCam=()=>Object.assign(pool.cam,camT());
const toScreen=(x,y)=>[(x-pool.cam.x)*pool.cam.z+W/2,(y-pool.cam.y)*pool.cam.z+H/2];
function splash(x,y,n=10,s=1){for(let i=0;i<n;i++)pool.bits.push({x,y,vx:(Math.random()-.5)*260*s,vy:-(90+Math.random()*230)*s,c:i%3?'#ffffff':'#bdeefa',t:0,l:.45+Math.random()*.4,r:(3+Math.random()*6)*Math.sqrt(s),g:900});}
function confetti(x,y,n=40){const C=['#ff6b57','#ffd34d','#1fa79a','#ff9bb0','#4fa8e0'];for(let i=0;i<n;i++)pool.bits.push({x:x+(Math.random()-.5)*300,y,vx:(Math.random()-.5)*300,vy:-200-Math.random()*380,c:C[i%5],t:0,l:1.4+Math.random(),r:4+Math.random()*5,g:520,sq:1});}
function updPool(dt){const c=camT(),k=1-Math.exp(-dt*pool.k),m=pool.cam;m.x=lerp(m.x,c.x,k);m.y=lerp(m.y,c.y,k);m.z=Math.exp(lerp(Math.log(m.z),Math.log(c.z),k));for(const q of pool.bits){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=q.g*dt;}pool.bits=pool.bits.filter(q=>q.t<q.l);pool.cheer=Math.max(0,pool.cheer-dt*.8);const d=pool.duck;d.x+=d.v*dt;if(d.x>PL-60){d.x=PL-60;d.v=-14;}if(d.x<50){d.x=50;d.v=14;}}
// ---------- the room
function room(c,t){const n=pool.n,B=n*LH+4;LW=3.4;
 const dk=deep()?196:66;c.save();c.translate(0,66-dk);
 // wall, windows, roof
 c.fillStyle='#d8efe9';c.fillRect(-900,-1500,2800,1440);c.strokeStyle='#c3e2da';c.lineWidth=2;for(let y=-380;y<-70;y+=31){c.beginPath();c.moveTo(-900,y);c.lineTo(1900,y);c.stroke();}
 c.fillStyle='#b9d9e4';c.fillRect(-900,-1500,2800,1020);for(let x=-880;x<1900;x+=250){if(!vis(x-20,x+270))continue;poly(c,[[x,-480],[x+125,-600],[x+250,-480]],'#cfe6ea',5);line(c,[[x+125,-600],[x+125,-480]],5,'#8fb6c6');el(c,x+125,-640,34,14,'#fff6e4',0,4);line(c,[[x+125,-1500],[x+125,-654]],4,'#8fb6c6');c.globalAlpha=.16;c.fillStyle='#fff6d0';c.beginPath();c.moveTo(x+95,-630);c.lineTo(x+155,-630);c.lineTo(x+260,-90);c.lineTo(x-10,-90);c.fill();c.globalAlpha=1;}
 rr(c,-900,-486,2800,14,0,'#33507a',3);
 for(let i=0,x=-790;x<1800;i++,x+=270){if(!vis(x-10,x+230))continue;rr(c,x,-486+14,210,142,8,pool.night?'#33427a':'#8fd6e8',5);c.save();c.beginPath();c.rect(x+3,-469,204,136);c.clip();for(let q=0;q<6;q++){const h=40+seed(i*7+q)*95;c.fillStyle=pool.night?'#26305e':q%2?'#a5d8df':'#7fc0d2';c.fillRect(x+q*36,-330-h*.9,38,h*.9);c.fillStyle=pool.night?'#ffd98a':'rgba(255,255,255,.4)';for(let w=0;w<6;w++)c.fillRect(x+q*36+6+(w%2)*14,-322-h*.9+(w>>1)*18,7,9);}if(pool.night&&i%3===1)el(c,x+150,-440,14,14,'#fff3c4',0,0);c.restore();line(c,[[x+105,-472],[x+105,-330]],4);}
 if(pool.sign&&vis(300,700)){rr(c,372,-312,256,64,10,'#1fa79a',4.4);c.font='700 42px UI';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff6e4';c.letterSpacing='4px';c.fillText('OTTERS',502,-278);c.letterSpacing='0px';}
 // the pace clock on the wall
 for(const X of[120,880])if(vis(X-60,X+60)){el(c,X,-262,42,42,'#fff',0,5);for(let i=0;i<12;i++){const a=i*TAU/12;line(c,[[X+Math.cos(a)*33,-262+Math.sin(a)*33],[X+Math.cos(a)*(i%3?36:29),-262+Math.sin(a)*(i%3?36:29)]],3);}const a=pool.clock/60*TAU-Math.PI/2;line(c,[[X-Math.cos(a)*10,-262-Math.sin(a)*10],[X+Math.cos(a)*31,-262+Math.sin(a)*31]],5,'#ff6b57');el(c,X,-262,5,5,K,0,0);}
 // seats and families on race day
 if(pool.race){for(let r=1;r>=0;r--){rr(c,-600,-112-r*50,2200,60,0,r?'#e9a25c':'#f2b872',4);for(let i=0;i<20;i++){const x=-260+i*80+r*38;if(!vis(x-50,x+50)||pool.huddle&&ORDER.some(id=>K5[id].lane<0&&Math.abs(K5[id].x-x)<46))continue;const p=CROWD[(i*5+r*3)%CROWD.length],hop=pool.cheer>0?Math.abs(Math.sin(t*8+i*1.7))*22*Math.min(1,pool.cheer):0;const up=pool.cheer>.3&&i%2;fan(c,p,x,-64-r*50+34-hop*.62,pool.cheer>.05?(i%3?'happy':'laugh'):i%4?'ok':'cool',up,i*7%5<2?-1:1);}rr(c,-600,-92-r*50+26,2200,16,0,r?'#c98241':'#d69350',3.4);}}
 c.restore();
 // decks
 c.fillStyle='#f3e4c6';c.fillRect(-1300,-dk,3600,B+1600);line(c,[[-1300,-dk],[2300,-dk]],4);if(dk>66)line(c,[[-1300,-100],[2300,-100]],2.5,'#e0cda6');c.strokeStyle='#e0cda6';c.lineWidth=2.5;for(let x=-880;x<1900;x+=70){if(!vis(x-60,x+60))continue;c.beginPath();c.moveTo(x+(dk-66)*.3,2-dk);c.lineTo(x-19,0);c.moveTo(x+B*SK,B);c.lineTo(x+(B+700)*SK,B+700);c.stroke();}for(let y=B+46,k=46;y<B+900;k*=1.25,y+=k){c.beginPath();c.moveTo(-1300,y);c.lineTo(2300,y);c.stroke();}
 props(c,B);c.save();c.transform(1,0,SK,1,0,0);
 for(let i=0;i<=n;i++)for(const s of[-900,PL])line(c,[[s,i*LH],[s+900,i*LH]],2.5,'#e0cda6');
 // water
 c.fillStyle=WATER;c.fillRect(0,0,PL,B);c.strokeStyle='#8fe0f0';c.lineWidth=4;c.lineCap='round';for(let i=0;i<n;i++)for(let j=0;j<18;j++){const x=(j*61+i*37+Math.sin(t*.6+j)*16)%PL,y=i*LH+14+((j*29+i*13)%(LH-26));if(!vis(x-30,x+30))continue;c.beginPath();c.moveTo(x-17,y);c.quadraticCurveTo(x-8,y-5-Math.sin(t*2+j)*2,x,y);c.quadraticCurveTo(x+8,y+5,x+17,y);c.stroke();}
 c.strokeStyle='#2f86b0';c.globalAlpha=.32;c.lineWidth=9;for(let i=0;i<n;i++){c.beginPath();c.moveTo(60,laneY(i)+18);for(let x=60;x<=PL-60;x+=40)c.lineTo(x,laneY(i)+18+Math.sin(x*.05+t*2)*2.5);c.stroke();}c.globalAlpha=1;
 rr(c,-14,-10,PL+28,12,4,'#fff',3.6);rr(c,-14,0,14,B,0,'#fff',3.6);rr(c,PL,0,14,B,0,'#fff',3.6);c.restore();}
function props(c,B){for(const[x,k]of[[60,0],[330,1],[560,2],[800,0],[1010,1]]){const X=x+(B+90)*SK,Y=B+84;if(!vis(X-90,X+90))continue;if(k===0)for(let i=0;i<4;i++){c.save();c.translate(X+i*3,Y-i*13);rr(c,-44,-9,88,17,8,['#ffd34d','#ff6b57','#7cc7e8','#5cc54a'][i],3.4);c.restore();}if(k===1){poly(c,[[X-52,Y+10],[X-34,Y-14],[X+58,Y-14],[X+42,Y+10]],'#ff9bb0',3.4);line(c,[[X-22,Y+9],[X-5,Y-13]],5,'#fff6e4');line(c,[[X+20,Y+9],[X+36,Y-13]],5,'#fff6e4');el(c,X+78,Y+4,13,6,'#1fa79a',-.3,3);el(c,X+104,Y+8,13,6,'#1fa79a',-.1,3);}if(k===2){rr(c,X-60,Y-26,96,40,10,'#4fa8e0',3.6);rr(c,X-42,Y-38,60,16,7,'#33507a',3.2);rr(c,X+52,Y-22,18,36,6,'#ff8a3c',3.2);rr(c,X+56,Y-31,10,9,3,'#fff6e4',2.8);}}}
const seed=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const seedR=seed;
// people in the seats are drawn once and then reused, so a full crowd costs almost nothing
const FANS={};function fan(c,p,x,y,mood,up,dir){const R=D*1.15,k=[p.id||p.name||CROWD.indexOf(p),mood,up?1:0,dir].join();let q=FANS[k];if(!q||q.R!==R){q=FANS[k]=document.createElement('canvas');q.R=R;q.width=Math.ceil(130*R);q.height=Math.ceil(170*R);const g=q.getContext('2d');g.scale(R,R);g.translate(65,150);person(g,{...p,cane:0,jog:0},0,0,0,{s:.62,mood,dir,...(up?{armL:[-34,-136],armR:[34,-136]}:{})});}c.drawImage(q,x-65,y-150,130,170);}
function rope(c,y,t){c.lineWidth=2.2;c.strokeStyle=K;for(const w of[0,1]){c.beginPath();for(let x=10,i=0;x<PL;x+=21,i++){if((i>>1)%2!==w||!vis(x-12+y*SK,x+12+y*SK))continue;const Y=y+Math.sin(t*2.4+x*.03)*2;c.moveTo(x+9.5,Y);c.ellipse(x,Y,9.5,6.5,0,0,TAU);}c.fillStyle=w?'#fff6e4':'#ff6b57';c.fill();c.stroke();}}
function block(c,s,i){const x=(s?PL+40:-40)+lx(i),y=laneY(i)-6;c.save();c.translate(x,y);c.scale(s?-1:1,1);poly(c,[[-24,30],[-20,-14],[20,-14],[24,30]],'#fff',3.6);poly(c,[[-28,-12],[-20,-26],[30,-18],[28,-8]],'#1fa79a',3.6);c.restore();c.fillStyle=K;c.font='700 26px UI';c.textAlign='center';c.textBaseline='middle';c.fillText(i+1,x,y+10);}
function pennants(c,x,t){const B=pool.n*LH;for(const s of[0,1]){}line(c,[[x,-170],[x,-30]],7,'#8fb6c6');line(c,[[x+B*SK,B+16],[x+B*SK,B-150]],7,'#8fb6c6');const n=13;for(let i=0;i<n;i++){const u=i/n,X=x+B*SK*u,Y=lerp(-166,B-146,u)+Math.sin(u*Math.PI)*22,w=Math.sin(t*3+i)*4;poly(c,[[X+1,Y],[X+1+B*SK/n*.8,Y+(B/n)*.8],[X+24+w,Y+(B/n)*.4+4]],['#ff6b57','#ffd34d','#1fa79a'][i%3],2.6);}curve(c,[x,-166,x+B*SK/2,B/2-112,x+B*SK,B-146],3);}
function duck(c,x,y,t,s=1){c.save();c.translate(x,y+Math.sin(t*2.2)*2);c.rotate(Math.sin(t*1.7)*.07);c.scale((pool.duck.v<0?-1:1)*s,s);c.beginPath();c.moveTo(-24,-4);c.bezierCurveTo(-30,-18,-14,-12,-4,-12);c.bezierCurveTo(10,-12,22,-10,20,2);c.bezierCurveTo(18,12,-20,12,-24,-4);ink(c,'#ffd34d',3);el(c,12,-20,11.5,11,'#ffd34d',0,3);poly(c,[[21,-22],[33,-19],[21,-15]],'#ff8a3c',2.6);el(c,14,-23,2,2.4,K,0,0);curve(c,[-12,-4,-2,2,6,-4],2.6);c.restore();c.fillStyle=WATER;c.globalAlpha=.6;c.fillRect(x-30*s,y+5,60*s,9);c.globalAlpha=1;}
// ---------- swimmers
// k: {p,x,lane,dir,ph,sink,up,spl,mood,mode,board,red,q}
const newSwim=(p,lane,x=0,dir=1)=>({p,lane,x,dir,ph:p.seed,sink:0,up:0,spl:1,mood:'ok',mode:'swim',oy:0,q:0,talk:0});
function swimBody(c,k,t,dry){const p=k.p,sk=p.skin,sink=dry?0:k.sink,up=dry?0:k.up,a=k.ph,hy=6+sink*15;
 const arm=(A,front)=>{const x0=-14,y0=2,r=47,hx=x0+Math.cos(A)*r,hyy=y0+Math.sin(A)*r*(Math.sin(A)<0?1:.62),ab=Math.sin(A)<0;limb(c,[[x0,y0],[(x0+hx)/2+(ab?-6:0),(y0+hyy)/2-(ab?11:-4)],[hx,hyy]],sk,9);c.beginPath();c.arc(hx,hyy,6,0,TAU);ink(c,sk,2.4);};
 for(const q of[-1,1]){const f=Math.sin(t*(k.board?22:15)*(k.kf||1)+q*1.57)*(dry?3:6+sink*9);limb(c,[[-56,hy],[-82,hy+3+sink*12+f*.45],[-108,hy+2+sink*24+f]],sk,9.5);}
 if(!k.board)arm(k.dive?.05:a+Math.PI);
 c.save();c.translate(-37,4+sink*7);c.rotate(-sink*.3);c.beginPath();c.ellipse(0,0,31,13.5,0,0,TAU);ink(c,p.top,2.8);if(p.tpat==='side')curve(c,[-62+37,4,-4,10,20,3],3,p.patc);if(p.tpat==='dots')for(const[x,y]of[[-18,-4],[-6,3],[6,-5],[17,2]])el(c,x,y,3,3,p.patc,0,0);if(p.shorts){c.save();c.beginPath();c.rect(-34,-20,p.jam?25:p.baggy?23:19,40);c.clip();c.beginPath();c.ellipse(0,0,31,13.5,0,0,TAU);ink(c,p.shorts,2.8);c.restore();}c.restore();
 if(k.board){limb(c,[[-14,2],[14,8],[40,2]],sk,9);c.save();c.translate(52,0);c.rotate(-.12);rr(c,-24,-8,54,15,7,'#ffd34d',3);c.restore();}
 const br=!k.board&&!k.dive?Math.max(0,Math.sin(a*1+.6)):0;c.save();c.translate(10+(k.board?-6:0),-7-up*15-(k.board?12:br*4));c.rotate(k.dive?.35:-.12*up+(1-up)*(.28-br*.3)*(k.board?0:1));c.scale(18.5*(p.hs||1),18.5*(p.hs||1));head(c,p,k.mood||'ok',t,{turn:.8,lx:.6,ly:-.1,talk:k.talk>T});c.restore();
 if(!k.board)arm(k.dive?-.08:a);}
function swimmer(c,k,t){const y=laneY(k.lane)+(k.oy||0),s=.5+k.p.h*.6;if(k.lane>=0&&k.lane<pool.n&&!k._s){c.save();c.translate(lx(k.lane),0);k._s=1;swimmer(c,k,t);k._s=0;c.restore();return;}
 if(k.mode==='dive'){const q=k.q,h=Math.sin(Math.min(1,q)*Math.PI*.92)*46+(1-q)*34;c.save();c.translate(k.x,y-h);c.scale(k.dir*s,s);c.rotate(k.flop?lerp(-.3,.1,q):lerp(-.45,.75,q));k.dive=1;swimBody(c,k,t,1);k.dive=0;c.restore();return;}
 if(k.mode==='rest'){const S=27*(.5+.5*k.p.h)*(k.p.hs||1);c.save();c.translate(k.x,y+Math.sin(t*2.4+k.p.seed)*2.5);c.scale(k.dir,1);limb(c,[[6,16],[20,0],[k.wall??32,-5]],k.p.skin,9);c.beginPath();c.ellipse(0,26,21,18,0,0,TAU);ink(c,k.p.top,2.8);if(k.wave)limb(c,[[-14,16],[-28,-6],[-26+Math.sin(t*9)*8,-32]],k.p.skin,9);c.save();c.translate(0,-10);c.scale(S,S);head(c,k.p,k.mood,t,{turn:k.turn??0,talk:k.talk>T});c.restore();c.restore();waterOver(c,k.x-44,k.x+44,y+15,y+44,t);foam(c,k.x,y+15,30,t);return;}
 if(k.mode==='stand'){const o=k.lane<0&&!k.walk&&!k.prop&&!k.hop?idle(k,t):{};person(c,k.lane<0&&k.p.L||k.p,k.x,k.sy??y-26,t,{dir:k.dir,mood:k.mood,talk:k.talk>T,lift:k.hop?Math.abs(Math.sin(t*8+k.p.seed))*k.hop:o.lift||0,armL:k.armL||o.armL,armR:k.armR||o.armR,prop:k.prop,propL:k.propL,walk:k.walk,turn:k.turn,lx:k.lx||o.lx,ly:k.ly||o.ly,tilt:k.tilt||o.tilt});if(k.towel){const q=k.p.h;c.save();c.translate(k.x,(k.sy??y-26)-(k.hop?Math.abs(Math.sin(t*8+k.p.seed))*k.hop:0));c.scale(q*(k.p.w||1),q);poly(c,[[-25,-93],[25,-93],[30,-46],[9,-50],[7,-82],[-7,-82],[-9,-50],[-30,-46]],k.towel,3);c.restore();}return;}
 if(k.mode==='sleep'){c.save();c.translate(k.x,k.sy??y);c.rotate(-Math.PI/2*k.dir);person(c,k.p,0,0,t,{dir:k.dir,mood:'asleep'});c.restore();return;}
 c.save();c.translate(k.x,y+Math.sin(t*5+k.p.seed)*1.6+(k.wob?Math.sin(k.ph*.5)*k.wob:0));c.beginPath();c.rect(-300,-200,600,k.lane===pool.n-1?241:400);c.clip();c.scale(k.dir*s,s);swimBody(c,k,t);c.restore();
 waterOver(c,k.x-116*s,k.x+116*s,y+6,y+44,t);
 // kick and hand splashes
 const z=k.spl,fx=k.x-k.dir*106*s;c.fillStyle='#fff';for(let i=0;i<5;i++){const u=(t*3.1+i*.21+k.p.seed)%1;c.globalAlpha=(1-u)*.95;c.beginPath();c.ellipse(fx-k.dir*u*24*z+Math.sin(i*9)*7,y+4-Math.sin(u*Math.PI)*(9+13*z)*(.5+seed(i+k.p.seed)*.9),(3.5+5*u)*(.6+z*.45),(3+4*u)*(.6+z*.45),0,0,TAU);c.fill();}c.globalAlpha=1;foam(c,k.x+k.dir*18*s,y+7,26*s,t);
 if(k.red>0){for(let i=0;i<2;i++){const u=(t*1.5+i*.5)%1;c.globalAlpha=1-u;el(c,k.x+k.dir*(26+u*26),y-26-u*14,5+u*5,4+u*4,'#fff',0,2);c.globalAlpha=1;}}}
function waterOver(c,x0,x1,y0,y1,t){x0=Math.max(0,x0);x1=Math.min(PL,x1);if(x1<=x0)return;c.beginPath();c.moveTo(x0,y0+3);for(let x=x0;x<=x1;x+=9)c.lineTo(x,y0+Math.sin(x*.09+t*4)*2);c.lineTo(x1,y1);c.lineTo(x0,y1);c.closePath();c.globalAlpha=.66;c.fillStyle=WATER;c.fill();c.globalAlpha=1;}
function foam(c,x,y,w,t){c.strokeStyle='#fff';c.lineWidth=3.6;c.lineCap='round';c.beginPath();for(let i=0;i<=8;i++){const X=x-w+i*w/4,Y=y+Math.sin(i*1.6+t*7)*2.2;i?c.lineTo(X,Y):c.moveTo(X,Y);}c.stroke();}
// a number that floats over somebody
function pill(c,x,y,txt,col='#fff',z=1){c.save();c.translate(x,y);const q=pool.cam.z,k=z*Math.max(1,.62/q);c.scale(k,k);c.font='700 30px UI';const w=c.measureText(txt).width+26;c.beginPath();c.roundRect(-w/2,-21,w,42,21);c.fillStyle=col;c.fill();c.lineWidth=3.4;c.strokeStyle=K;c.stroke();c.fillStyle=K;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,0,2);c.restore();}
// the helper's towel, thrown to the last swimmer: it lands on their head
function towelFly(c,t){const f=pool.fly,u=clamp((t-f.t0)/.7,0,1),x=lerp(f.x0,f.x1,u),y=lerp(f.y0,f.y1,u)-Math.sin(u*Math.PI)*90;c.save();c.translate(x,y);if(u<1){c.rotate(u*7);rr(c,-34,-18,68,36,8,'#7cc7e8',3.2);line(c,[[-20,-17],[-20,17]],5,'#fff6e4');line(c,[[20,-17],[20,17]],5,'#fff6e4');}else{const w=Math.sin(t*9)*2*Math.max(0,1-(t-f.t0-.7));c.beginPath();c.moveTo(-31,34+w);c.bezierCurveTo(-38,-12,-28,-37,0,-37);c.bezierCurveTo(28,-37,38,-12,31,34-w);c.quadraticCurveTo(21,26,15,34);c.quadraticCurveTo(0,25,-15,34);c.quadraticCurveTo(-23,26,-31,34+w);ink(c,'#7cc7e8',3.2);curve(c,[-33,14,0,4,33,14],5,'#fff6e4');}c.restore();}
const cast=[];// everybody on stage, drawn lane by lane
const pills=[];
let drawPool=function(){const c=cx,t=T,m=pool.cam;c.setTransform(D,0,0,D,0,0);c.fillStyle='#f3e4c6';c.fillRect(0,0,W,H);vL=m.x-W/2/m.z;vR=m.x+W/2/m.z;c.translate(W/2,H/2);c.scale(m.z,m.z);c.translate(-m.x,-m.y);
 room(c,t);const near=cast.filter(k=>k.lane>=pool.n||k.front),far=cast.filter(k=>k.lane<0).sort((a,b)=>(a.sy||0)-(b.sy||0));for(const k of far)swimmer(c,k,t);
 for(const x of[280,PL-306])if(vis(x-20,x+60)&&pool.flags)pennants(c,x,t);
 for(let i=0;i<pool.n;i++){for(const s of[0,1])if(vis(s?PL:-90,s?PL+90:0))block(c,s,i);if(pool.duck.on&&pool.duck.lane===i)duck(c,pool.duck.x+lx(i),laneY(i)-24,t);if(pool.ball&&pool.ball.lane===i){const b=pool.ball;c.save();c.translate(b.x+lx(i),laneY(i)-b.h);c.rotate(t*3);el(c,0,0,17,17,'#fff',0,3);c.beginPath();c.moveTo(0,0);c.arc(0,0,17,0,TAU/3);ink(c,'#ff6b57',2.6);c.beginPath();c.moveTo(0,0);c.arc(0,0,17,TAU/3*1.5,TAU/3*2.5);ink(c,'#ffd34d',2.6);c.restore();}
  for(const k of cast)if(k.lane===i&&!k.front)if(vis(k.x+lx(i)-160,k.x+lx(i)+160))swimmer(c,k,t);if(i<pool.n-1){c.save();c.translate(((i+1)*LH+2)*SK,0);rope(c,(i+1)*LH+2,t);c.restore();}}
 rr(c,-14+pool.n*LH*SK,pool.n*LH+2,PL+28,12,4,'#fff',3.6);
 for(const k of near)swimmer(c,k,t);
 for(const q of pool.bits){c.globalAlpha=clamp((q.l-q.t)*4,0,1);if(q.sq){c.save();c.translate(q.x,q.y);c.rotate(q.t*7+q.r);c.fillStyle=q.c;c.fillRect(-q.r,-q.r*.6,q.r*2,q.r*1.2);c.restore();}else el(c,q.x,q.y,q.r,q.r,q.c,0,0);c.globalAlpha=1;}
 if(pool.fly)towelFly(c,t);
 for(const p of pills){const a=p.at();pill(c,a[0],a[1],p.txt(),p.col,(p.z?p.z():1)*back(clamp((t-p.t0)/.3,0,1)));}
 if(pool.dark>0){c.setTransform(D,0,0,D,0,0);c.globalAlpha=pool.dark;c.fillStyle='#1b1a4a';c.fillRect(0,0,W,H);c.globalAlpha=1;}LW=.085;};
