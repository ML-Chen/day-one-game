// The shop: a cut-away ice cream shop with a real line outside. World units, ground at y=0, up is negative.
const cv=document.getElementById('scene'),cx=cv.getContext('2d');let W=0,H=0,D=1,T=0;
const GAP=80,shop={on:true,mode:'watch',cam:{x:300,y:-150,z:.6},to:null,camK:3,clock:0,min:0,beard:0,snail:-420,line:[],leaving:[],served:[],bo:{x:470,to:470,mood:'ok',dir:-1,talk:0},front:null,freezer:{shake:0,open:0},spoons:[],fix:null,bubble:null,helper:null,sun:0,bits:[],pan:0,groan:0};
const byId=id=>CROWD.find(p=>p.id===id);
const ST={taste:338,scoop:520,pay:676,out:1180};
const lineX=i=>ST.taste-118-i*GAP;
function resetLine(n,start=0){shop.line=[];for(let i=0;i<n;i++)shop.line.push({p:CROWD[(i+start)%CROWD.length],x:lineX(i),w:0,mood:i%3?'bored':'hmm'});}
function safe(){const r=document.getElementById('dock').getBoundingClientRect(),d=ui.side&&!ui.pill;if(ui.dockOn&&r.width>10){if(d)return{x:0,y:ui.top,w:r.left-8,h:H-ui.top};return{x:0,y:ui.top,w:W,h:r.top-ui.top-6};}return{x:0,y:ui.top,w:W,h:H-ui.top};}
// show world x0..x1 with floor in view; keeps the action clear of the controls
// p = a tighter window for tall phones
function look(x0,x1,top=-330,k=3.2,p){shop.to={x0,x1,top,p};shop.camK=k;}
function camTarget(){const s=safe(),q={...(shop.to||{x0:0,x1:900,top:-330})};if(q.p&&s.w/s.h<.95)[q.x0,q.x1]=q.p;const z=Math.min(s.w/(q.x1-q.x0),s.h/(52-q.top));return{z,x:(q.x0+q.x1)/2-(s.x+s.w/2-W/2)/z,y:52-(s.y+s.h-Math.max(0,s.h-z*(52-q.top))*.3-H/2)/z};}
function snapCam(){Object.assign(shop.cam,camTarget());}
const toScreen=(x,y)=>[(x-shop.cam.x)*shop.cam.z+W/2,(y-shop.cam.y)*shop.cam.z+H/2];
function puffs(x,y,cols,n=12){for(let i=0;i<n;i++)shop.bits.push({x,y,vx:(Math.random()-.5)*340,vy:-120-Math.random()*300,c:cols[i%cols.length],t:0,l:.7+Math.random()*.5,r:3+Math.random()*5});}
function updShop(dt){const s=shop;s.clock+=dt;const c=camTarget(),k=1-Math.exp(-dt*s.camK);s.cam.x=lerp(s.cam.x,c.x,k);s.cam.y=lerp(s.cam.y,c.y,k);s.cam.z=Math.exp(lerp(Math.log(s.cam.z),Math.log(c.z),k));
 s.snail+=dt*(s.fast?46:15);if(s.snail>ST.taste-40)s.snail=ST.taste-40;
 const walk=(q,tx,v)=>{const d=tx-q.x;if(Math.abs(d)>1.5){const m=Math.min(Math.abs(d),v*dt);q.x+=Math.sign(d)*m;q.w+=m*.085;q.dir=Math.sign(d);return false;}q.w=0;return true;};
 s.line.forEach((q,i)=>{const tx=lineX(i);if(q.hold)return;walk(q,q.tx??tx,q.v||170);if(!q.w)q.dir=1;});
 if(s.front&&s.front.tx!=null)walk(s.front,s.front.tx,190);
 for(const l of s.leaving){l.w+=dt*11;l.x+=l.dir*dt*(l.v||125);}s.leaving=s.leaving.filter(l=>l.x>-1700&&l.x<1500);
 const b=s.bo;walk(b,b.to,230);if(!b.w)b.dir=b.face||-1;
 s.freezer.shake=Math.max(0,s.freezer.shake-dt);if(s.helper){const h=s.helper;h.x+=h.v*dt;if(h.x<-250||h.x>210)h.v*=-1;h.w+=Math.abs(h.v)*dt*.085;}
 for(const q of s.bits){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=900*dt;}s.bits=s.bits.filter(q=>q.t<q.l);}
const brick=(c,x,y,w,h,col,win)=>{if(!vis(x,x+w))return;rr(c,x,y-h,w,h,0,col,3);c.fillStyle='rgba(51,33,79,.09)';for(let j=0;j<h/16;j++)for(let i=0;i<w/34;i++)if((i*7+j*13)%5<2)c.fillRect(x+4+i*34+(j%2)*14,y-h+5+j*16,20,6);
 for(let yy=y-h+34;yy<y-190;yy+=92)for(let xx=x+26;xx<x+w-50;xx+=78){rr(c,xx,yy,42,58,3,win,3);line(c,[[xx,yy+29],[xx+42,yy+29]],3);rr(c,xx-6,yy+58,54,8,2,'#fff6e4',2.6);}};
const wheel=(c,x,y,r,a)=>{el(c,x,y,r,r,'#33214f',0,3);el(c,x,y,r*.5,r*.5,'#e7dcc6',0,2.6);line(c,[[x-Math.cos(a)*r*.45,y-Math.sin(a)*r*.45],[x+Math.cos(a)*r*.45,y+Math.sin(a)*r*.45]],2.6);};
const CARS=[c=>{rr(c,-112,-52,224,44,16,'#ffc62e',3.6);poly(c,[[-62,-52],[-40,-88],[44,-88],[76,-52]],'#ffc62e',3.6);poly(c,[[-48,-54],[-32,-79],[0,-79],[0,-54]],'#bfe6f3',3);poly(c,[[9,-54],[9,-79],[38,-79],[60,-54]],'#bfe6f3',3);rr(c,-22,-101,40,13,4,'#fff6e4',3);for(let i=0;i<9;i++){c.fillStyle=i%2?K:'#fff';c.fillRect(-90+i*20,-36,20,8);}el(c,106,-36,6,8,'#fff',0,2.6);return[-66,66,20];},
 c=>{rr(c,-120,-118,166,110,10,'#fff6e4',3.6);poly(c,[[46,-96],[88,-96],[116,-54],[116,-8],[46,-8]],'#1fa79a',3.6);poly(c,[[58,-86],[83,-86],[104,-54],[58,-54]],'#bfe6f3',3);flatCone(c,-38,-60,.42,undefined,K,3);return[-74,74,21];},
 (c,t)=>{line(c,[[-34,-20],[-10,-52],[26,-52],[36,-20]],8,'#ff6b57');line(c,[[-10,-52],[6,-20],[26,-52]],6,'#ff6b57');limb(c,[[-6,-66],[8,-42],[4+Math.sin(t*9)*8,-20]],'#4b5d7a',10);limb(c,[[-4,-100],[14,-80],[30,-66]],'#1fa79a',9);rr(c,-24,-112,28,46,10,'#1fa79a',3);rr(c,-62,-122,42,40,6,'#ffb52e',3.4);el(c,2,-128,15,16,'#a86f49',0,3);c.beginPath();c.arc(2,-130,18,Math.PI,TAU);c.closePath();ink(c,'#ff6b57',3);return[-34,36,20];}];
function traffic(c,t){for(const[k,sp,off,y,d]of[[0,150,0,142,1],[2,105,1500,150,1],[1,125,700,236,-1],[0,165,2300,232,-1]]){const L=4600,x=((t*sp+off)%L)-2300,X=d>0?x+200:200-x;if(!vis(X-150,X+150))continue;c.save();c.translate(d>0?x+200:200-x,y+Math.sin(t*13+k)*.8);c.scale(d*1.06,1.06);c.fillStyle='rgba(51,33,79,.25)';c.beginPath();c.ellipse(0,2,112*(k===2?.45:1),9,0,0,TAU);c.fill();const[a,b,r]=CARS[k](c,t);wheel(c,a,-r+2,r,t*sp/r);wheel(c,b,-r+2,r,t*sp/r);c.restore();}}
function pigeon(c,x,y,t,s){const pk=Math.max(0,Math.sin(t*1.7+s*2))>.75?1:0;c.save();c.translate(x+Math.sin(t*.35+s*3)*34,y);c.scale(Math.cos(t*.35+s*3)>0?1:-1,1);line(c,[[-2,-8],[-3,0]],2.6,'#ff6b57');line(c,[[5,-8],[5,0]],2.6,'#ff6b57');c.beginPath();c.moveTo(-24,-14);c.quadraticCurveTo(-6,-26,10,-18);c.quadraticCurveTo(12,-6,0,-6);c.quadraticCurveTo(-12,-6,-24,-14);ink(c,'#a9b3c9',2.6);c.translate(10,-19+pk*9);el(c,3,-5+pk*3,7,7.5,'#7c88a6',0,2.6);poly(c,[[9,-6+pk*4],[17,-3+pk*5],[9,-2+pk*4]],'#ffb52e',2);el(c,5,-7+pk*3,1.5,1.5,K,0,0);c.restore();}
let vL=-9e9,vR=9e9;const vis=(a,b)=>b>vL&&a<vR;// skip whatever is off screen
function drawBG(c){ // painted once: skyline, neighbours, street
 c.fillStyle='#8fd6e8';c.fillRect(-1900,-1500,4300,1500);c.fillStyle='#b5e6ea';c.fillRect(-1900,-700,4300,700);c.fillStyle='#d9f2e6';c.fillRect(-1900,-420,4300,420);
 const sky=[[-1560,300],[-1440,420],[-1340,330],[-1180,520],[-1040,390],[-900,610],[-760,430],[-620,540],[-470,700],[-300,460],[-150,560],[40,640],[230,500],[420,760],[600,560],[790,640],[980,480],[1120,590],[1290,430],[1450,520]];
 sky.forEach(([x,h],i)=>{if(!vis(x,x+120))return;c.fillStyle=i%2?'#a5d8df':'#98cfda';c.fillRect(x,-h,120,h);c.fillStyle='rgba(255,255,255,.3)';for(let y=-h+16;y<-60;y+=26)for(let q=0;q<5;q++)if((q*3+i+y)%4)c.fillRect(x+12+q*21,y,10,13);});
 c.fillStyle='#8cc3d2';c.beginPath();c.moveTo(-500,-980);c.lineTo(-392,-980);c.lineTo(-360,0);c.lineTo(-532,0);c.fill();c.fillRect(-450,-1120,6,150);
 LW=3;brick(c,-1500,0,310,500,'#d98b6a','#6fb6c9');brick(c,-1190,0,280,420,'#f0cf9d','#7cc0c9');brick(c,-910,0,330,560,'#c9705a','#7cc0c9');brick(c,-580,0,300,440,'#f2b27a','#6fb6c9');brick(c,-280,0,300,520,'#e08a72','#7cc0c9');brick(c,1090,0,320,500,'#f0cf9d','#6fb6c9');brick(c,1410,0,300,420,'#d98b6a','#6fb6c9');
 const front=(x,w,col,a,b)=>{if(!vis(x-10,x+w+10))return;rr(c,x+16,-168,w-32,168,3,col,3.4);rr(c,x+34,-138,w-150,104,4,'#ffe9b4',3.4);rr(c,x+w-96,-146,58,146,4,'#fff6e4',3.4);rr(c,x+w-86,-134,38,62,3,'#ffe9b4',3);el(c,x+w-46,-62,3.5,3.5,'#ffb52e',0,2);const n=Math.round((w-12)/26);for(let i=0;i<n;i++){const X=x+6+i*(w-12)/n,q=(w-12)/n;c.beginPath();c.moveTo(X,-200);c.lineTo(X+q,-200);c.lineTo(X+q,-160);c.arc(X+q/2,-160,q/2,0,Math.PI);c.closePath();ink(c,i%2?a:b,3);}};
 front(-1500,310,'#4b8f8c','#1fa79a','#fff6e4');front(-1190,280,'#a85c4a','#ff6b57','#fff6e4');front(-910,330,'#3f6f9e','#4fa8e0','#fff6e4');front(-580,300,'#6a8f45','#b7d96b','#fff6e4');front(-280,300,'#8a4a5e','#ffb52e','#fff6e4');front(1090,320,'#4b8f8c','#ff6b57','#fff6e4');front(1410,300,'#6a8f45','#4fa8e0','#fff6e4');
 // pavement and road
 c.fillStyle='#e7dcc6';c.fillRect(-1900,-4,4300,52);c.strokeStyle='#cbbd9f';c.lineWidth=2.5;for(let x=-1900;x<2400;x+=92){c.beginPath();c.moveTo(x,-2);c.lineTo(x-24,46);c.stroke();}
 rr(c,-1900,46,4300,14,0,'#b9ab8f',3);c.fillStyle='#6d6a83';c.fillRect(-1900,60,4300,2600);c.fillStyle='#ffe08a';for(let x=-1900;x<2400;x+=190)c.fillRect(x,190,110,11);c.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<260;i++)c.fillRect(-1900+(i*733)%4300,70+(i*191)%900,16+(i*37)%30,5);
 // trees and lamp
 for(const x of[-1230,-700,-420]){if(!vis(x-80,x+80))continue;rr(c,x-7,-150,14,152,4,'#8a5b3c',3);for(const[a,b,r]of[[-34,-170,40],[32,-176,42],[0,-214,48],[-14,-160,36],[20,-150,32]])el(c,x+a,b,r,r*.92,'#6cbb6a',0,3);for(const[a,b,r]of[[-24,-178,34],[20,-182,38],[0,-212,40]])el(c,x+a,b,r,r*.9,'#7ccb74',0,0);for(const[a,b]of[[-30,-190],[6,-226],[28,-192]])el(c,x+a,b,12,9,'#9be08c',0,0);}
}
function shopFront(c,t){const s=shop;LW=3.4;const X0=176,X1=1040,Yt=-352;
 // room
 rr(c,X0,Yt,X1-X0,352,0,'#bfe6d3',4);c.fillStyle='#a9d9c3';for(let x=X0+20;x<X1;x+=48)c.fillRect(x,Yt+3,20,232);
 c.fillStyle='#fff6e4';c.fillRect(X0+2,-112,X1-X0-4,110);for(let i=0;i<(X1-X0)/26;i++)for(let j=0;j<4;j++)if((i+j)%2){c.fillStyle='#ff9bb0';c.fillRect(X0+2+i*26,-108+j*26,26,26);}line(c,[[X0,-112],[X1,-112]],3.4);
 // six flavours on the wall
 for(let i=0;i<6;i++){const x=300+i*62;el(c,x,-286,24,24,'#fff',0,3);c.save();c.translate(x,-287);c.scale(.56,.56);poly(c,[[-13,2],[0,32],[13,2]],'#eab066',4);el(c,0,-6,17,17,FLAV[i],0,4);c.restore();}
 // clock that spins while you measure
 el(c,236,-262,34,34,'#fff',0,4);for(let i=0;i<12;i++){const a=i*TAU/12;line(c,[[236+Math.cos(a)*26,-262+Math.sin(a)*26],[236+Math.cos(a)*29,-262+Math.sin(a)*29]],2.6);}const am=s.min/12*TAU-Math.PI/2;line(c,[[236,-262],[236+Math.cos(am)*24,-262+Math.sin(am)*24]],4.4,'#ff6b57');line(c,[[236,-262],[236+Math.cos(am/12)*14,-262+Math.sin(am/12)*14]],5);el(c,236,-262,3.4,3.4,K,0,0);
 // freezer
 const big=s.fix==='giant',fz=s.freezer,j=fz.shake>0?Math.sin(t*70)*5:0;if(!big){c.save();c.translate(880+j,0);rr(c,-52,-232,108,230,9,'#cfe9f5',4);line(c,[[-52,-160],[56,-160]],4);if(fz.open>0){c.fillStyle='#eafaff';c.fillRect(-46,-154,96,146);for(let i=0;i<6;i++)el(c,-26+(i%3)*28,-116+(i/3|0)*56,12,14,FLAV[i],0,3);c.save();c.scale(1-fz.open*1.5,1);rr(c,-52,-160,108,158,6,'#dff2fa',4);c.restore();}else{line(c,[[42,-142],[42,-88]],6);}line(c,[[42,-216],[42,-182]],6);c.strokeStyle='#3b9fd0';c.lineWidth=5;for(let i=0;i<3;i++){const a=i*Math.PI/3+.52;c.beginPath();c.moveTo(-4+Math.cos(a)*16,-196+Math.sin(a)*16);c.lineTo(-4-Math.cos(a)*16,-196-Math.sin(a)*16);c.stroke();}for(let i=0;i<4;i++)poly(c,[[-50+i*27,-232],[-38+i*27,-232],[-44+i*27,-214-(i%2)*8]],'#fff',2.6);c.restore();}
 else{c.save();c.translate(812,0);rr(c,-190,-336,400,334,14,'#bfe3f3',5);line(c,[[-190,-226],[210,-226]],5);line(c,[[176,-316],[176,-250]],9);line(c,[[176,-206],[176,-90]],9);c.strokeStyle='#3b9fd0';c.lineWidth=11;for(let i=0;i<3;i++){const a=i*Math.PI/3+.52;c.beginPath();c.moveTo(-2+Math.cos(a)*62,-116+Math.sin(a)*62);c.lineTo(-2-Math.cos(a)*62,-116-Math.sin(a)*62);c.stroke();}for(let i=0;i<13;i++)poly(c,[[-186+i*31,-336],[-166+i*31,-336],[-176+i*31,-306-(i%3)*12]],'#fff',2.6);for(let i=0;i<5;i++){const q=(t*.35+i/5)%1;c.globalAlpha=(1-q)*.7;el(c,-150+i*76,-q*70-6,28+q*26,14+q*8,'#fff',0,0);c.globalAlpha=1;}c.restore();}
 // Bo behind the counter
 const b=s.bo;const hug=big&&!b.w;person(c,{...WHO.bo,h:1.18,leg:'#4b5d7a'},b.x,-44*clamp((752-b.x)/30,0,1),t,{walk:b.w||0,dir:b.w?b.dir:(b.face||-1),mood:b.mood,talk:b.talk>t,lx:.4,armL:b.point?[-34,-118]:hug?[-42,-102]:null,armR:b.point===2?[44,-112]:hug?[42,-120]:b.pull?[36,-84]:b.cheer?[34,-138]:null,...(b.cheer?{armL:[-34,-138]}:{}),prop:b.prop});
 // counter
 LW=3.4;rr(c,292,-92,440,92,8,'#ff8fa3',4);for(let i=0;i<9;i++)rr(c,302+i*48,-72,36,62,6,i%2?'#ffb3c0':'#ffa3b4',0);rr(c,390,-132,226,44,7,'rgba(214,241,250,.9)',4);for(let i=0;i<6;i++){c.save();c.beginPath();c.rect(396,-126,214,36);c.clip();el(c,416+i*35,-92,16,17,FLAV[i],0,3);c.restore();}rr(c,280,-100,464,14,6,'#fff6e4',4);
 // spoons, till
 rr(c,312,-134,32,36,5,'#fff',3.4);for(let i=0;i<5;i++){line(c,[[318+i*5,-132],[310+i*9,-162-(i%2)*7]],7);line(c,[[318+i*5,-132],[310+i*9,-162-(i%2)*7]],3,'#4fc3b4');el(c,309+i*9.4,-166-(i%2)*7,5,7,'#4fc3b4',0,2.6);}if(s.fix==='nospoon'){c.save();c.translate(328,-150);el(c,0,0,42,42,null,0,14);line(c,[[-28,-28],[28,28]],14);c.strokeStyle='#ff4d4d';c.lineWidth=8;c.beginPath();c.arc(0,0,42,0,TAU);c.moveTo(-29,-29);c.lineTo(29,29);c.stroke();c.restore();}
 poly(c,[[652,-100],[658,-130],[716,-130],[726,-100]],'#ffc94d',3.6);rr(c,664,-156,44,22,4,'#e9f9ef',3.4);line(c,[[686,-134],[686,-130]],4);if(s.till>0){c.save();c.translate(686,-176-s.till*20);c.globalAlpha=s.till;el(c,0,0,13,13,'#ffc62e',0,3);c.globalAlpha=1;c.restore();}
 // edges, awning, big cone
 rr(c,X0-10,Yt,16,352,2,'#8a4a5e',4);rr(c,X1-6,Yt,16,352,2,'#8a4a5e',4);rr(c,X0-24,Yt-66,X1-X0+48,70,8,'#e4476f',4.4);
 c.font='700 50px UI';c.textAlign='center';c.textBaseline='middle';c.lineWidth=10;c.strokeStyle=K;c.lineJoin='round';c.letterSpacing='5px';c.strokeText('ICE CREAM',(X0+X1)/2,Yt-29);c.fillStyle='#fff6e4';c.fillText('ICE CREAM',(X0+X1)/2,Yt-29);c.letterSpacing='0px';
 const n=24,q=(X1-X0+48)/n;for(let i=0;i<n;i++){const x=X0-24+i*q;c.beginPath();c.moveTo(x,Yt+4);c.lineTo(x+q,Yt+4);c.lineTo(x+q,Yt+30);c.arc(x+q/2,Yt+30,q/2,0,Math.PI);c.closePath();ink(c,i%2?'#fff6e4':'#ff8fa3',3);}
 c.save();c.translate(608,Yt-66);c.rotate(Math.sin(t*1.1)*.025);LW=5;poly(c,[[-62,-120],[0,6],[62,-120]],'#eab066',5);for(let i=0;i<4;i++){line(c,[[-50+i*26,-116],[-12+i*16,-22-Math.abs(i-1.5)*8]],3);line(c,[[50-i*26,-116],[12-i*16,-22-Math.abs(i-1.5)*8]],3);}el(c,0,-150,76,66,'#ff9bb0',0,5);el(c,0,-216,60,54,'#fff3cf',0,5);el(c,0,-272,46,42,'#8a5638',0,5);el(c,4,-322,15,15,'#ff4d5e',0,5);for(const[x,y,a]of[[-30,-160,.4],[18,-140,-.5],[38,-172,.9],[-22,-224,1],[20,-232,.2],[-8,-262,-.4]]){c.save();c.translate(x,y);c.rotate(a);rr(c,-8,-3,16,6,3,'#fff6e4',0);c.restore();}c.restore();}
function spoonProp(col){return c=>{c.save();c.rotate(-.5);line(c,[[0,2],[0,-22]],7);line(c,[[0,2],[0,-22]],3,'#4fc3b4');if(col)el(c,0,-28,8,9,col,0,2.6);else el(c,0,-28,5.5,7.5,'#4fc3b4',0,2.6);c.restore();};}
function coneProp(col='#fff3cf'){return c=>{poly(c,[[-9,-6],[0,18],[9,-6]],'#eab066',2.6);el(c,0,-14,13,13,col,0,2.8);};}
function drawShop(){const c=cx,s=shop,t=T;c.setTransform(D,0,0,D,0,0);c.fillStyle='#8fd6e8';c.fillRect(0,0,W,H);vL=s.cam.x-W/2/s.cam.z;vR=s.cam.x+W/2/s.cam.z;c.translate(W/2,H/2);c.scale(s.cam.z,s.cam.z);c.translate(-s.cam.x,-s.cam.y);
 // sky is one flat wash, so only the visible part is painted
 drawBG(c);for(let i=0;i<4;i++){const x=((i*760+t*9)%3600)-1500,y=-620-(i%3)*110;c.globalAlpha=.9;for(const[a,b,r]of[[-46,6,30],[-8,-8,42],[38,4,34]])el(c,x+a,y+b,r*1.3,r*.72,'#fff',0,0);c.globalAlpha=1;}
 shopFront(c,t);
 // the line, back to front
 const L=s.line;for(let i=L.length-1;i>=0;i--){const q=L[i],suit=q.p.id==='suit';if(!vis(q.x-70,q.x+70))continue;person(c,q.p,q.x,8+(i%2)*7,t,{walk:q.w||(q.p.jog?t*9:0),dir:q.dir||1,mood:q.mood||'bored',beard:suit?s.beard:0,lift:q.jump?Math.abs(Math.sin(t*9+i))*16:0,prop:q.prop,armR:q.armR,talk:q.talk>t,tilt:q.mood==='asleep'?.28:0,lx:q.lx??.5});if(q.mark){const y=-205*(q.p.h||1)+Math.sin(t*5+i)*5;el(c,q.x,y,22,22,'#ffb52e',0,4);c.fillStyle=K;c.font='700 32px UI';c.textAlign='center';c.textBaseline='middle';c.fillText('?',q.x,y+2);}}
 for(const l of s.leaving){person(c,l.p,l.x,20,t,{walk:l.w,dir:l.dir,mood:l.mood||'mad',prop:l.prop,armR:l.prop?[30,-78]:null,beard:l.beard||0});if(!l.prop){const y=-198*(l.p.h||1);for(const[a,b,r]of[[-13,2,11],[2,-5,15],[16,3,11]])el(c,l.x+a,y+b,r,r*.8,'#6d6a83',0,0);line(c,[[l.x+2,y+10],[l.x-5,y+20],[l.x+3,y+20],[l.x-3,y+31]],3.4,'#ffc62e');}}
 if(s.helper){const h=s.helper;person(c,h.p,h.x,26,t,{walk:h.w,dir:Math.sign(h.v),mood:'happy',armR:[34,-92],armL:[-6,-60],prop:c=>{el(c,6,-6,30,7,'#eef3fa',0,3);for(let i=0;i<4;i++){line(c,[[-14+i*13,-8],[-14+i*13,-24]],3,K);el(c,-14+i*13,-28,6,7,FLAV[i],0,2.4);}}});}
 for(const[x,y,q]of[[-520,34,1],[-262,38,2],[770,30,3],[-905,36,4]])pigeon(c,x,y,t,q);
 // front customer in front of the counter
 const f=s.front;if(f)person(c,f.p,f.x,22,t,{walk:f.w,dir:f.dir??1,mood:f.mood||'hmm',prop:f.prop,armR:f.armR,talk:f.talk>t,tilt:f.tilt||0,lx:f.lx??.4,ly:f.ly});
 // snail overtakes the line
 c.save();c.translate(s.snail,40);const sq=Math.sin(t*5)*.06;c.scale(1+sq,1-sq);c.beginPath();c.moveTo(-26,0);c.quadraticCurveTo(-8,-14,12,-9);c.bezierCurveTo(16,-24,30,-22,28,-10);c.quadraticCurveTo(28,0,18,0);c.closePath();ink(c,'#f3cba6',2.8);el(c,-3,-17,15,14,'#ff8a3c',0,2.8);curve(c,[-3,-17,2,-24,6,-16,2,-8,-8,-11],2.6);line(c,[[22,-20],[20,-32]],2.6);line(c,[[27,-19],[31,-30]],2.6);el(c,20,-33,2.6,2.6,K,0,0);el(c,31,-31,2.6,2.6,K,0,0);c.restore();
 traffic(c,t);
 for(const q of s.bits){c.globalAlpha=clamp((q.l-q.t)*4,0,1);el(c,q.x,q.y,q.r,q.r,q.c,0,2);c.globalAlpha=1;}
 LW=.085;}
