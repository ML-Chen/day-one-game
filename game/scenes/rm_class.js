// Classroom at Hudson Science (invented), a tall public school by the Hudson River, built in the early 1990s. September 2032.
// Old board on wall x=-4.1, a rolling board behind the demo table, windows z=-4 facing south to One World Trade and the river, x right, z toward camera.
import * as K from '/lib/rooms.js';import {pigeon} from '/lib/pigeon.js';
export async function build(ctx){const {THREE,scene,q}=ctx;const V=K.V,R=K.rng(11);
  const H=3.12,X0=-4.1,X1=4.4,Z0=-4,Z1=5.4;
  K.patchShaders({min:[X0,0,Z0],max:[X1,H,Z1],probe:[-.6,1.6,.4],diff:+(q.diff||.5)});
  const C=await K.people(ctx),{reach,rot}=C;
  // ---- materials: painted block walls, vinyl tile floor, drop ceiling, bronze aluminium windows
  const [oak,stucco]=await Promise.all([K.tex('oak_veneer_01',1.1,{color:0xf0e2c8,rough:.55}),K.tex('white_stucco',.6,{gray:true,color:0xfaf5ea,nor:.3})]);
  const cmu=K.canvas(512,512,(g,w,h)=>{g.fillStyle='#8080ff';g.fillRect(0,0,w,h);for(let y=0;y<4;y++){for(const [dy,c]of[[0,'#80b8ec'],[3,'#8080ff'],[5,'#8048ec']]){g.fillStyle=c;g.fillRect(0,y*128+dy,w,2);}for(let x=0;x<2;x++){const X=(x*256+(y%2)*128)%w;for(const [dx,c]of[[0,'#48 80ec'.replace(' ','')],[3,'#8080ff'],[5,'#b880ec']]){g.fillStyle=c;g.fillRect(X+dx,y*128,2,128);}}}},false);cmu.wrapS=cmu.wrapT=THREE.RepeatWrapping;cmu.repeat.set(1.25,1.25);
  const block=new THREE.MeshStandardMaterial({color:0xf4ecda,roughness:.5,normalMap:cmu,normalScale:new THREE.Vector2(.55,.55)}),teal=new THREE.MeshStandardMaterial({color:0x2f7d80,roughness:.42,normalMap:cmu,normalScale:new THREE.Vector2(.5,.5)});
  const vct=K.canvas(2048,2048,(g,w,h)=>{const r=K.rng(21),n=8,s=w/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const acc=(x%4===1&&y%4===2)?'#5f9a98':(x%4===3&&y%4===0)?'#d9b27a':null;const l=226+r()*9;g.fillStyle=acc||`rgb(${l},${l-7},${l-22})`;g.fillRect(x*s,y*s,s,s);for(let i=0;i<150;i++){g.fillStyle=r()<.5?'rgba(120,105,85,.16)':'rgba(255,255,255,.22)';g.save();g.translate(x*s+r()*s,y*s+r()*s);g.rotate(r()*3);g.fillRect(0,0,6+r()*20,2+r()*4);g.restore();}}g.strokeStyle='rgba(90,80,65,.38)';g.lineWidth=2.4;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*s,0);g.lineTo(i*s,h);g.moveTo(0,i*s);g.lineTo(w,i*s);g.stroke();}});vct.wrapS=vct.wrapT=THREE.RepeatWrapping;vct.repeat.setScalar(1/2.44);
  const vr=K.canvas(1024,1024,(g,w,h)=>{const r=K.rng(5);g.fillStyle='rgb(0,96,0)';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.strokeStyle=`rgba(0,${r()<.5?150:60},0,.10)`;g.lineWidth=2+r()*10;g.beginPath();const x=r()*w,y=r()*h;g.arc(x,y,20+r()*160,r()*6,r()*6);g.stroke();}},false);vr.wrapS=vr.wrapT=THREE.RepeatWrapping;vr.repeat.setScalar(.3);
  const floorM=new THREE.MeshStandardMaterial({map:vct,color:0xdcd6ca,roughnessMap:vr,roughness:.85});
  const ct=K.canvas(512,512,(g,w,h)=>{const r=K.rng(8);g.fillStyle='#f3efe4';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=`rgba(90,80,65,${.10+r()*.22})`;g.fillRect(r()*w,r()*h,1.5+r()*2.5,1.5+r()*2);}g.fillStyle='#fffdf6';g.fillRect(0,0,w,9);g.fillRect(0,0,9,h);g.fillRect(0,h/2,w,9);g.fillRect(w/2,0,9,h);g.fillStyle='rgba(70,60,50,.28)';for(const k of[9,h/2+9])g.fillRect(0,k,w,3);for(const k of[9,w/2+9])g.fillRect(k,0,3,h);});ct.wrapS=ct.wrapT=THREE.RepeatWrapping;ct.repeat.setScalar(1/1.22);
  const ceilM=new THREE.MeshStandardMaterial({map:ct,roughness:.95});
  const trim=K.mat(0xe9e2cf,.42),bronze=K.mat(0x4a4038,.38,{metalness:.55}),alu=K.mat(0xc9ccca,.35,{metalness:.8}),beige=K.mat(0xe2d9c3,.45),dkg=K.mat(0x4d4a44,.7);
  // ---- shell
  const WY=1.92,WH=1.86,WIN=[[-2.42,2.36],[.06,2.30],[3.5,1.5]];
  scene.add(K.wall([X0,Z0],[X1,Z0],H,[0,-1],WIN.map(([x,w])=>({s:x-X0,y:WY,w,h:WH})),block),K.wall([X0,Z0],[X0,Z1],H,[-1,0],[],block),K.wall([X1,Z0],[X1,Z1],H,[1,0],[],block),K.wall([X0,Z1],[X1,Z1],H,[0,1],[],block));
  scene.add(K.slab(X0,X1,Z0,Z1,0,floorM,{uv:1}),K.slab(X0,X1,Z0,Z1,H,ceilM,{up:false,uv:1}));
  const LX=X1-X0,LZ=Z1-Z0,CX=(X0+X1)/2,CZ=(Z0+Z1)/2;
  {const a=K.mesh(K.worldUV(new THREE.BoxGeometry(.012,.30,LZ).translate(X0+.006,1.02,CZ),.5),teal);scene.add(a,K.box(LX,.10,.02,dkg,CX,.05,Z0+.01),K.box(.02,.10,LZ,dkg,X0+.01,.05,CZ));}
  const tube=new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff3dc).multiplyScalar(1.7)});for(const [x,z]of[[-2.75,-2.75],[-.31,-2.75],[2.13,-2.75],[-2.75,-.31],[-.31,-.31],[2.13,-.31]]){const d=K.box(1.16,.012,.56,tube,x,H-.012,z);d.castShadow=false;scene.add(d,K.box(1.2,.02,.03,trim,x,H-.012,z-.295),K.box(1.2,.02,.03,trim,x,H-.012,z+.295));}
  // windows, roller shades (one always crooked)
  const shade=K.mat(0xe9e3d2,.85,{side:2,emissive:0xe5d6b4,emissiveIntensity:.35});
  WIN.forEach(([x,w],i)=>{const o=K.alumWindow(w,WH,bronze);o.position.set(x,WY,Z0);o.rotation.y=Math.PI;scene.add(o);[-1,1].forEach((k,j)=>{const L=[[.20,.34],[.46,.16],[.3,.3]][i][j],top=WY+WH/2-.05,sx=x+k*w/4;const s=K.mesh(new THREE.PlaneGeometry(w/2-.07,L),shade,sx,top-L/2,Z0+.02);if(i===1&&j===0)s.rotation.z=.045;const b=K.cyl(.012,.012,w/2-.07,alu,sx,top-L,Z0+.02);b.rotation.z=Math.PI/2+(i===1&&j===0?.045:0);const r=K.cyl(.03,.03,w/2-.04,alu,sx,top+.01,Z0+.03);r.rotation.z=Math.PI/2;scene.add(s,b,r);});scene.add(K.rbox(w+.06,.03,.12,.008,trim,x,WY-WH/2-.012,Z0+.02));});
  await K.backdrop(ctx,'/models/rm/plate_hudson.jpg',{dir:+(q.bd||.066),R:70,arc:+(q.ba||.76),y:+(q.by||3.9),gain:+(q.bg||1.25),sky:0x9fc4ea});
  // outside ledge and the pigeon that has opinions about legs
  scene.add(K.box(LX,.08,.5,K.mat(0xb9ada0,.9),CX,WY-WH/2-.06,Z0-.55));
  {const p=pigeon();p.position.set(.02,WY-WH/2-.02,Z0-.42);p.rotation.y=.25;p.scale.setScalar(1.3);K.sh(p);scene.add(p);}
  // heater cabinet under the windows: the class museum
  const CT=.86;scene.add(K.rbox(LX-.02,CT-.1,.34,.01,beige,CX,(CT-.1)/2+.06,Z0+.18),K.rbox(LX,.035,.38,.008,K.mat(0xb9c4bd,.4),CX,CT-.01,Z0+.19));for(let i=0;i<24;i++)scene.add(K.box(.26,.10,.006,dkg,X0+.25+i*.355,.17,Z0+.353));for(let i=0;i<7;i++)scene.add(K.box(.008,CT-.16,.004,dkg,X0+.6+i*1.22,CT/2,Z0+.352));
  {const r=K.rover();r.position.set(-.98,CT,Z0+.2);r.rotation.y=.35;r.scale.setScalar(1.15);const t=[K.trophy(.34),K.trophy(.26,0xc9ccd0),K.trophy(.42),K.trophy(.22,0xc48a55)];[-1.62,-1.42,1.42,1.22].forEach((x,i)=>{t[i].position.set(x,CT,Z0+.17);t[i].rotation.y=i;});scene.add(r,...t);
    // robot arm from the kit, politely holding a banana-yellow pencil
    const a=K.grp(K.cyl(.07,.08,.05,dkg,0,.025,0),K.sph(.035,K.mat(0xe07a35,.4),0,.07,0),K.between([0,.07,0],[.05,.27,0],.018,alu),K.sph(.028,K.mat(0xe07a35,.4),.05,.27,0),K.between([.05,.27,0],[.21,.33,.04],.015,alu),K.sph(.02,K.mat(0xe07a35,.4),.21,.33,.04),K.between([.21,.33,.04],[.25,.27,.05],.006,dkg),K.between([.235,.40,.045],[.245,.21,.05],.006,K.mat(0xf2c14a,.5)));a.position.set(.80,CT,Z0+.2);scene.add(a);}
  // periodic table, drawn from the real layout (colours only, no letters)
  const PT=['h................H','ab..........mmnnxg'.replace('H','g'),'ab..........mmnnxg','abttttttttttmmnnxg','abttttttttttmmnnxg','abLttttttttttmmnxg'.slice(0,18),'abAttttttttttmmnxg'.slice(0,18)];
  {const t=K.canvas(1520,960,(g,w,h)=>{g.fillStyle='#fbf6e9';g.fillRect(0,0,w,h);const col={h:'#f3cf5b',a:'#e2735c',b:'#f0a35a',t:'#9bb7d9',m:'#7fb8a4',n:'#a9cf7a',x:'#e9a7bd',g:'#b59ad6',H:'#b59ad6',L:'#d9b27a',A:'#c98d62'},s=76,x0=76,y0=70;const cell=(x,y,c)=>{g.fillStyle=col[c];g.fillRect(x+2,y+2,s-4,s-4);g.fillStyle='rgba(30,35,45,.55)';g.fillRect(x+12,y+30,26,20);g.fillStyle='rgba(30,35,45,.28)';g.fillRect(x+10,y+12,14,6);g.fillRect(x+12,y+58,44,5);};PT.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.')cell(x0+i*s,y0+j*s,c);}));for(let j=0;j<2;j++)for(let i=0;i<14;i++)cell(x0+(i+3)*s,y0+(7.5+j)*s,j?'A':'L');});
   const w=1.26,h=.80,x=1.94,y=1.90;scene.add(K.mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.6}),x,y,Z0+.02),K.cyl(.014,.014,w+.05,dkg,x,y+h/2,Z0+.03));for(const k of[-1,1]){const r=K.cyl(.014,.014,w+.05,dkg,x,y+k*h/2,Z0+.025);r.rotation.z=Math.PI/2;scene.add(r);}scene.remove(scene.children.at(-3));}
  // ---- chalkboard
  const BW=3.0,BH=1.22,BZ=-1.5,BY=1.62;
  const slate=(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#2f4a40');gr.addColorStop(1,'#29443a');g.fillStyle=gr;g.fillRect(0,0,w,h);
    const r=K.rng(4);for(let i=0;i<46;i++){g.save();g.translate(r()*w,r()*h);g.rotate(r()*3);g.globalAlpha=.018+r()*.02;g.fillStyle='#fff';for(let k=0;k<14;k++)g.fillRect(-190-r()*60,-34+k*5,380+r()*120,3+r()*2);g.restore();}g.globalAlpha=1;return K.chalker(g,8);};
  const bt2=K.canvas(1520,960,(g,w,h)=>{const c=slate(g,w,h),W='#f6f2e4',Y='#ffd76a',P='#ff9f8c',B='#9fd8ff';
    const cube=(x,y,s,d,div,col)=>{const A=[x,y],B1=[x+s,y],C1=[x+s,y+s],D=[x,y+s],E=[x+d,y-d*.62],F=[x+s+d,y-d*.62],G=[x+s+d,y+s-d*.62];c.fill([A,B1,C1,D],col,.20);c.fill([A,E,F,B1],col,.10);c.line([A,B1,C1,D,A],col,8);c.line([A,E,F,B1],col,8);c.line([F,G,C1],col,8);
      if(div)for(let i=1;i<div;i++){const t=i/div,k=5;c.line([[x+s*t,y],[x+s*t,y+s]],col,k);c.line([[x,y+s*t],[x+s,y+s*t]],col,k);c.line([[x+s*t,y],[x+s*t+d,y-d*.62]],col,k);c.line([[x+d*t,y-d*.62*t],[x+s+d*t,y-d*.62*t]],col,k);c.line([[x+s+d*t,y-d*.62*t],[x+s+d*t,y+s-d*.62*t]],col,k);c.line([[x+s,y+s*t],[x+s+d,y+s*t-d*.62]],col,k);}};
    cube(50,560,150,86,0,W);cube(345,385,300,168,2,Y);
    c.line([[246,640],[318,640]],W,10);c.line([[288,615],[321,640],[288,665]],W,10);
    for(const [a,b,y]of[[50,200,762],[345,645,738]]){c.line([[a,y],[b,y]],B,9);c.line([[a,y-18],[a,y+18]],B,9);c.line([[b,y-18],[b,y+18]],B,9);}
    // ruler x2, square x4, weight x8
    g.save();g.translate(0,20);g.scale(1.06,1.06);const X=815;c.line([[X,130],[X+190,130],[X+190,175],[X,175],[X,130]],B,7);for(let i=1;i<6;i++)c.line([[X+i*32,175],[X+i*32,i%2?158:148]],B,5);c.num('x2',X+290,95,110,B,13);
    c.line([[X+30,300],[X+165,300],[X+165,435],[X+30,435],[X+30,300]],P,8);c.line([[X+97,300],[X+97,435]],P,6);c.line([[X+30,367],[X+165,367]],P,6);c.fill([[X+30,300],[X+97,300],[X+97,367],[X+30,367]],P,.25);c.num('x4',X+290,305,125,P,14);
    c.line([[X+60,580],[X+140,580],[X+185,710],[X+15,710],[X+60,580]],Y,9);c.arc(X+100,556,30,28,0,6.3,Y,8);c.fill([[X+60,580],[X+140,580],[X+185,710],[X+15,710]],Y,.24);c.num('x8',X+290,560,165,Y,18);g.restore();});
  const bt=K.canvas(1800,792,(g,w,h)=>{const c=slate(g,w,h),W='#f6f2e4',Y='#ffd76a',P='#ff9f8c',B='#9fd8ff';c.arc(300,180,60,60,0,6.3,Y,8);for(let i=0;i<9;i++){const a=i*.7;c.line([[300+Math.cos(a)*80,180+Math.sin(a)*80],[300+Math.cos(a)*120,180+Math.sin(a)*120]],Y,7);}c.line([[160,640],[420,420],[680,640]],B,8);c.line([[560,540],[760,370],[1000,640]],B,8);
    // doodle: an elephant in big sneakers
    const ex=1360,ey=330;c.arc(ex,ey,165,120,0,6.3,W,8);c.arc(ex-200,ey-40,80,76,0,6.3,W,8);c.arc(ex-165,ey-46,44,62,-1.2,2.4,W,7);c.line([[ex-262,ey-10],[ex-300,ey+60],[ex-292,ey+130],[ex-330,ey+150]],W,9);c.arc(ex-222,ey-58,7,8,0,6.3,W,8);c.arc(ex-240,ey-4,26,16,.2,2.4,W,6);
    for(const dx of[-110,-34,56,120]){c.line([[ex+dx-28,ey+96],[ex+dx-28,ey+250]],W,8);c.line([[ex+dx+28,ey+96],[ex+dx+28,ey+250]],W,8);c.line([[ex+dx+30,ey+250],[ex+dx+34,ey+296],[ex+dx-64,ey+296],[ex+dx-58,ey+268],[ex+dx-28,ey+250],[ex+dx+30,ey+250]],P,7);c.line([[ex+dx-20,ey+262],[ex+dx-6,ey+276]],W,4);}
    c.line([[ex+164,ey-20],[ex+214,ey+30],[ex+206,ey+66]],W,7);});
  scene.add(K.mesh(new THREE.PlaneGeometry(BW,BH),new THREE.MeshStandardMaterial({map:bt,roughness:.82}),X0+.055,BY,BZ,Math.PI/2));
  const fr=.075;for(const s of[-1,1])scene.add(K.box(.06,BH+fr*2,fr,oak,X0+.04,BY,BZ+s*(BW/2+fr/2)),K.box(.06,fr,BW,oak,X0+.04,BY+s*(BH/2+fr/2),BZ));scene.add(K.rbox(.13,.03,BW+.1,.01,oak,X0+.1,BY-BH/2-.09,BZ));
  for(const [z,c]of[[-2.6,0xf6f2e4],[-2.48,0xffd76a],[-.6,0xff9f8c],[-.42,0xf6f2e4],[-.3,0x9fd8ff]])scene.add(K.between([X0+.1,BY-BH/2-.066,z],[X0+.12,BY-BH/2-.066,z+.07],.006,K.mat(c,.95)));scene.add(K.rbox(.055,.035,.13,.006,K.mat(0x4a4a50,.95),X0+.11,BY-BH/2-.058,-1.6));
  // rolling board on an oak stand
  {const g=new THREE.Group(),w=1.9,h=1.2,y=1.53;const b=K.mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:bt2,roughness:.82}),0,y,.022);g.add(b,K.box(w,h,.036,K.mat(0x3c4a42,.8),0,y,0));for(const k of[-1,1])g.add(K.box(.06,h+.12,.06,oak,k*(w/2+.03),y,0),K.box(w+.12,.06,.06,oak,0,y+k*(h/2+.03),0),K.box(.055,1.0,.055,oak,k*(w/2+.03),.55,0),K.rbox(.06,.06,.62,.01,oak,k*(w/2+.03),.11,0),K.sph(.04,K.mat(0x2a2a2c,.5),k*(w/2+.03),.04,.27),K.sph(.04,K.mat(0x2a2a2c,.5),k*(w/2+.03),.04,-.27));g.add(K.rbox(w,.02,.10,.006,oak,0,y-h/2-.06,.06),K.box(w,.05,.04,oak,0,.32,0),K.rbox(.13,.035,.055,.006,K.mat(0x4a4a50,.95),.3,y-h/2-.03,.07));for(const [x,c]of[[-.5,0xf6f2e4],[-.4,0xffd76a],[.62,0xff9f8c]])g.add(K.between([x,y-h/2-.043,.06],[x+.07,y-h/2-.043,.08],.006,K.mat(c,.95)));g.position.set(-2.72,0,.05);g.rotation.y=.50;scene.add(g);}
  scene.add(await K.model('wall_clock',{x:1.94,y:2.68,z:Z0+.01,s:1.1}));
  // math-team banner (invented school) and the hallway sign everyone laughs at: escalators, out of order again
  {const t=K.canvas(1400,420,(g,w,h)=>{g.fillStyle='#1f5f68';g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,h);g.lineTo(0,h);g.fill();g.fillStyle='#f3cf5b';g.fillRect(0,18,w,10);g.fillRect(0,h-28,w,10);g.textAlign='center';g.textBaseline='middle';g.font='900 128px Georgia,serif';g.fillText('HUDSON SCIENCE',w/2,h*.40,w-110);const y=h*.74;g.strokeStyle='#fbf3dc';g.fillStyle='#fbf3dc';g.lineWidth=8;g.beginPath();g.moveTo(330,y+34);g.lineTo(400,y-34);g.lineTo(470,y+34);g.closePath();g.stroke();g.font='700 92px Georgia,serif';g.fillText('\u03c0',600,y);g.fillText('\u221e',800,y);g.beginPath();g.arc(1000,y,34,0,7);g.stroke();g.beginPath();g.moveTo(966,y);g.lineTo(1034,y);g.stroke();});
   const w=1.62,h=.486;scene.add(K.mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.95,side:2}),X0+.03,2.80,-1.75,Math.PI/2));
   const e=K.canvas(520,300,(g,w,h)=>{g.fillStyle='#22405c';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=14;g.beginPath();g.moveTo(60,230);g.lineTo(110,230);for(let i=0;i<5;i++){g.lineTo(110+i*28,230-i*30);g.lineTo(138+i*28,230-i*30);}g.lineTo(300,80);g.stroke();g.beginPath();g.moveTo(80,170);g.lineTo(225,30);g.stroke();g.beginPath();g.arc(165,60,20,0,7);g.fill();g.fillRect(152,84,26,56);g.beginPath();g.moveTo(350,150);g.lineTo(460,150);g.moveTo(418,108);g.lineTo(462,150);g.lineTo(418,192);g.stroke();g.strokeStyle='#e2574a';g.lineWidth=16;g.beginPath();g.moveTo(52,40);g.lineTo(300,250);g.stroke();});scene.add(K.mesh(new THREE.PlaneGeometry(.52,.30),new THREE.MeshStandardMaterial({map:e,roughness:.5}),X0+.03,2.80,-.25,Math.PI/2));}
  const plane=(x,y,z,ry,rx,rz,s=1,c=0xfaf6ea)=>{const g=new THREE.BufferGeometry();const P=[[0,0,.16],[0,0,-.12],[.09,.012,-.12],[0,0,.16],[-.09,.012,-.12],[0,0,-.12],[0,0,.16],[0,-.04,-.12],[0,0,-.12]];g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));g.computeVertexNormals();const o=K.mesh(g,K.mat(c,.9,{side:2}),x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.setScalar(s);scene.add(o);};
  {const p=[-1.55,H-.10,-1.7];plane(...p,.7,-1.05,.2,1.1);}// stuck nose-first in a ceiling tile
  // ---- demo table
  const D=[-1.62,1.72];{const TB=K.grp(K.rbox(1.0,.045,1.75,.012,oak,0,.80,0),K.box(.86,.09,1.6,oak,0,.735,0),K.box(.76,.03,1.5,oak,0,.18,0));for(const sx of[-1,1])for(const sz of[-1,1])TB.add(K.rbox(.07,.7,.07,.008,oak,sx*.40,.35,sz*.78));TB.position.set(D[0],0,D[1]);TB.rotation.y=Math.PI/2-.1;scene.add(TB);}
  const TY=.8225;scene.add(K.rbox(.72,.006,1.35,.003,K.mat(0x2f7f78,.7),D[0]+.05,TY+.004,D[1]+.02,Math.PI/2-.1));
  const {clay,wood}=K.clayKit(stucco.normalMap),Ele=K.elephantMaker(clay,wood);
  const small=Ele(1.32,0xe58a5b);small.position.set(D[0]-.52,TY+.007,D[1]+.10);small.rotation.y=.35;scene.add(small);
  const big=Ele(2.64,0x6d93b8,{fallen:true});big.position.set(D[0]+.20,TY+.007,D[1]+.0);big.rotation.y=.42;scene.add(big);
  // crumbs, stray sticks, spare clay, and four clay legs as thick as sausages waiting for round two
  for(let i=0;i<26;i++){const a=R()*6.28,d=.26+R()*.2;scene.add(K.sph(.003+R()*.004,i%3?wood:K.mat(0x6d93b8,.7),D[0]+.2+Math.cos(a)*d,TY+.01,D[1]+Math.sin(a)*d*.8,[1,1,1],8));}
  for(let i=0;i<7;i++)scene.add(K.between([D[0]-.26+R()*.06,TY+.012+i*.003,D[1]+.22+R()*.08],[D[0]-.10+R()*.08,TY+.012+i*.003,D[1]+.24+R()*.1],.0075,wood));
  scene.add(K.rbox(.12,.075,.12,.02,clay(0x6d93b8),D[0]-.70,TY+.04,D[1]-.22,.3),K.rbox(.09,.05,.09,.015,clay(0xe58a5b),D[0]-.52,TY+.03,D[1]-.24,.7));
  for(let i=0;i<4;i++)scene.add(K.cyl(.027,.03,.13,clay(0x6d93b8),D[0]+.66+(i%2)*.075,TY+.07,D[1]-.05+(i>>1)*.075));
  scene.add(await K.model('food_apple_01',{x:D[0]-.76,y:TY,z:D[1]+.2,s:1}));
  // ---- desks and people
  const bits=await Promise.all(['SchoolDesk_01','SchoolChair_01'].map(n=>K.model(n)));
  const paper=K.mat(0xf8f4e8,.9),ball=K.mat(0xc9d94a,.9),pens=[0xe2574a,0x2f6f8c,0xf3b23c,0x3f8f77],DY=.88*.86;
  const station=(x,z,f,p,o={})=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=f;scene.add(g);
    const d=bits[0].clone();d.scale.setScalar(.86);d.rotation.y=Math.PI;d.position.z=.50;g.add(d);
    const c=bits[1].clone();c.scale.setScalar(.9);c.position.z=-.06;g.add(c);for(const sx of[-1,1])for(const sz of[-1,1])g.add(K.sph(.034,ball,sx*.225,.03,-.06+sz*.265,[1,1,1],14));
    if(p){g.add(p);p.position.z=o.pz??-.02;}
    const r=K.rng(Math.round(Math.abs(x*77+z*130))+3);if(!o.clear){const s=K.paperStack(2,paper,.2,.27,Math.floor(r()*99));s.position.set((r()-.5)*.1,DY+.003,.52);s.rotation.y=(r()-.5)*.4;g.add(s,K.between([.14,DY+.008,.42],[.17,DY+.008,.58],.0045,K.mat(pens[Math.floor(r()*4)],.4)));if(r()<.6)g.add(K.rbox(.17,.02,.24,.004,K.mat(pens[Math.floor(r()*4)],.6),-.2,DY+.012,.56,.2));}
    return g;};
  const L=V(D[0]+.15,.98,D[1]);
  const seat=p=>{C.pose(p,'sit');C.hips(p,.455);return p;};
  const teen=(seed,over)=>C.randomPerson(seed,{lod:1,height:1.55+((seed*37)%20)/100,build:.25,age:0,accessories:[],...over});
  const faceTo=(x,z)=>Math.atan2(L.x-x,L.z-z);
  const P0=[.42,1.02],hero=C.CAST.player({face:{jaw:.88,chin:.92,eye:1.12,nose:.86,cheek:1.06,mouth:'grin',brow:'up'},accessories:['earbud']});seat(hero);
  const hg=station(P0[0],P0[1],faceTo(...P0)+.42,hero,{clear:true});
  rot(hero,'spine',.16);rot(hero,'chest',.10);
  reach(hero,'L',[.045,.075,.23],{pole:[.9,-.9,-.1],fingers:[-.35,.75,.35],palm:[-.8,-.1,-.2],hand:'relaxed'});reach(hero,'R',[-.045,.075,.23],{pole:[-.9,-.9,-.1],fingers:[.35,.75,.35],palm:[.8,-.1,-.2],hand:'relaxed'});
  hg.updateMatrixWorld(true);C.lookAtPoint(hero,L.clone().add(V(.30,.05,.30)),1);
  {const s=K.paperStack(3,paper,.21,.28,5);s.position.set(.02,DY+.003,.55);s.rotation.y=.12;hg.add(s);}
  const add=(x,z,p,o={})=>{seat(p);const g=station(x,z,faceTo(x,z)+(o.turn||0),p,o);g.updateMatrixWorld(true);if(o.look!==false)C.lookAtPoint(p,L.clone(),.9);return g;};
  add(1.28,-.62,C.CAST.friend({face:{jaw:.86,chin:.9,eye:1.12,nose:.88,noseW:1.12,mouth:'open',brow:'up',tilt:.5}}));
  add(.25,-1.55,teen(4,{fem:0,skin:0xf0c6a0,hair:{style:'short',color:0xb0622c},top:{type:'sweater',color:0x3f8f86},face:{mouth:'open',eyes:'wide',brow:'up'}}));
  add(-1.45,-1.9,teen(9,{fem:1,skin:0xc98d62,hair:{style:'hijab',color:0xe9c46a,brow:0x2a1a14},top:{type:'sweater',color:0x7a5a86},face:{mouth:'grin',brow:'up'}}));
  add(-2.75,-2.1,teen(12,{fem:0,skin:0x6f4530,hair:{style:'afro',color:0x1d1614},top:{type:'tee',color:0xc8553d,color2:0xf4f0e6,stripe:1},accessories:['glasses'],face:{mouth:'smile',brow:'up',noseW:1.2}}));
  add(2.55,-1.9,teen(20,{fem:1,skin:0xf5d3b8,hair:{style:'long',color:0xb98a4c},top:{type:'hoodie',color:0x5a7fae},face:{mouth:'smile',brow:'soft'}}));
  add(2.75,-.2,teen(23,{fem:0,skin:0xe9b88e,hair:{style:'tousled',color:0x17120f},top:{type:'jacket',color:0x8c2f39,color2:0xf4f0e6},face:{mouth:'smirk',brow:'neutral'}}));
  add(-1.95,-3.0,teen(31,{fem:1,skin:0xe9b88e,hair:{style:'bun',color:0x17120f},top:{type:'cardigan',color:0xe58f7a,color2:0xf4f0e6},face:{mouth:'smile',brow:'up'}}));
  // the doodler
  {const p=teen(27,{fem:1,skin:0x8d5a3b,hair:{style:'ponytail',color:0x1d1614},top:{type:'tee',color:0xe0a326,color2:0xf4f0e6},face:{mouth:'smirk',brow:'soft'}});const g=add(1.15,-2.55,p,{look:false,clear:true});rot(p,'spine',.2);rot(p,'chest',.16);reach(p,'R',[-.06,-.17,.33],{pole:[-.8,-1,-.2],fingers:[.3,-.5,1],palm:[.6,-.6,0],hand:'grip'});rot(p,'neck',.12);rot(p,'head',.3,0,.1);
    const t=K.canvas(256,340,(c,w,h)=>{c.fillStyle='#fbf7ea';c.fillRect(0,0,w,h);c.strokeStyle='#3a5fa8';c.lineWidth=5;c.beginPath();c.ellipse(w*.55,h*.4,70,48,0,0,7);c.stroke();for(let i=0;i<4;i++)c.strokeRect(w*.36+i*32,h*.5,16,50);c.fillStyle='#e2735c';for(let i=0;i<4;i++)c.fillRect(w*.33+i*32,h*.64,30,14);});const pp=K.mesh(new THREE.PlaneGeometry(.21,.28),new THREE.MeshStandardMaterial({map:t,roughness:.9}),0,DY+.006,.5);pp.rotation.x=-Math.PI/2;pp.rotation.z=Math.PI;g.add(pp);}
  // the sleeper, in the warmest sunbeam
  {const p=teen(35,{fem:0,skin:0xdca078,hair:{style:'tousled',color:0x3a2317},top:{type:'hoodie',color:0x8a96a8,color2:0xe9e4d8},face:{eyes:'happy',mouth:'smile',brow:'soft'}});add(-.55,-2.85,p,{look:false,clear:true,pz:-.06,turn:.15});rot(p,'spine',.55);rot(p,'chest',.42);reach(p,'L',[-.05,.10,.30],{pole:[1,-.2,.2],fingers:[-1,.1,.1],palm:[0,-1,.2],hand:'flat'});reach(p,'R',[.05,.08,.34],{pole:[-1,-.2,.2],fingers:[1,.1,.1],palm:[0,-1,.2],hand:'flat'});rot(p,'neck',.25,.2,.25);rot(p,'head',.12,.35,.75);}
  // ---- teacher behind the table
  const te=C.CAST.teacher({face:{jaw:1.1,noseW:1.25,nose:1.02,mouth:'grin',brow:'up',browT:1.2}});te.position.set(D[0]+.45,0,D[1]-.78);te.rotation.y=.22;C.pose(te,'stand');reach(te,'R',[-.20,-.10,.36],{pole:[-.8,-1,-.3],fingers:[.25,-.1,1],palm:[.2,.95,0],hand:'open'});reach(te,'L',[.34,.05,.22],{pole:[.4,-1,-.3],fingers:[.7,.5,.5],palm:[-.2,.7,.7],hand:'open'});scene.add(te);te.updateMatrixWorld(true);C.lookAtPoint(te,V(P0[0]+.1,1.25,P0[1]+.9),.95);
  // ---- lived-in things
  const m=async(n,o)=>{try{scene.add(await K.model(n,o));}catch(e){console.log('model',n,e.message);}};
  await Promise.all([m('metal_trash_can',{x:X0+.45,z:2.95,h:.42}),m('potted_plant_04',{x:-2.0,y:CT,z:Z0+.18,s:1.15}),m('rubber_duck_toy',{x:-.62,y:CT,z:Z0+.2,ry:.5,s:.75}),m('potted_plant_04',{x:1.02,y:CT,z:Z0+.18,ry:2}),m('vintage_microscope',{x:-2.35,y:CT,z:Z0+.2,ry:.6,s:.9}),m('book_encyclopedia_set_01',{x:-2.9,y:CT,z:Z0+.28,ry:Math.PI})]);
  // hero's backpack and some crumpled first drafts
  {const g=K.grp(K.rbox(.30,.40,.17,.07,K.mat(0x1f8f8c,.8),0,.21,0),K.rbox(.23,.19,.07,.03,K.mat(0x1a7c79,.8),0,.15,.10),K.tube([[-.07,.40,0],[-.05,.46,0],[.05,.46,0],[.07,.40,0]],.011,K.mat(0x16605e,.8)),K.sph(.02,K.mat(0xf3cf5b,.4),.09,.2,.145));g.position.set(P0[0]+.18,0,P0[1]+.62);g.rotation.set(-.12,-.5,.05);scene.add(K.sh(g));}
  for(const [x,z]of[[X0+.8,2.5],[X0+.95,2.85],[-.55,.35]]){const g=new THREE.IcosahedronGeometry(.045,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=.72+R()*.4;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k);}g.computeVertexNormals();scene.add(K.mesh(g,K.mat(0xf6f1e3,.9,{flatShading:true}),x,.035,z));}
  // ---- camera and light
  const cam=new THREE.PerspectiveCamera(+(q.fov||38),1,.08,300);const cp=(q.cp||'-.15,1.50,4.35').split(',').map(Number),cl=(q.cl||'-1.08,1.17,.0').split(',').map(Number);cam.position.set(...cp);cam.lookAt(...cl);
  const rig=new K.Rig(ctx,{center:V(-.2,1.5,.6),radius:6.6,vpl:2,vplGain:+(q.vg||1.6),windows:WIN.map(([x,w])=>({c:[x,WY,Z0-.4],n:[0,0,-1],w:w-.1,h:WH-.1})),sun:{dir:[-.50,.44,-.86],e:+(q.sun||17),color:0xffdcae,size:.010},sky:{color:0xcfe2ff,low:0xf2e6d6,e:+(q.sky||2.0),k:2},amb:{up:0xfff8ee,side:0xf6eee0,down:0xd9ccb4,e:+(q.amb||.21),k:2},lamps:[{p:[0,H-.05,-.8],dir:[0,-1,0],angle:1.4,i:+(q.ceil||4.5),color:0xfff0d8,box:[5,.01,3.2],res:1024},{p:[.9,2.6,5.0],dir:[-.35,-.32,-1],angle:1.1,i:+(q.fill||7),color:0xffe9d2,box:[2.6,1.2,.1],nobounce:true,res:1024}]});
  Object.assign(ctx.look,{exposure:+(q.ex||1.08),ao:+(q.ao||.75),aoRadius:.45,bloom:.16,bloomThreshold:1.6,bloomRadius:.7});ctx.look.fog.density=0;Object.assign(ctx.look.grade,{sat:1.06,con:1.05,vig:.16,tint:[1.02,1,.975]});
  rig.prepare();rig.probe([-.6,1.6,.4],{n:+(q.pn||5),bounces:+(q.pb||2),res:128});rig.install(cam,+(q.n||12),{aperture:+(q.ap||.012),focus:+(q.focus||2.9)});
  return {camera:cam};}
