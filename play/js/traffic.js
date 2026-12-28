// Cars on the real one-way streets, traffic lights, walk signals, and the rewind when you step in front of a car.
// Nobody is ever hit: the picture freezes before the car arrives, time runs backward, and you stand on the curb again.
import * as THREE from 'three';
import {json,rng,clamp,lerp,angDiff} from './assets.js';
import {Mesher,box,cyl} from './build.js';

const LANE=3.1,CYCLE=26.5,R=rng(20320901);
const KINDS={
  cab:{hl:2.35,hw:.93,h:1.5,n:.42,colors:[0xf6b400]},
  car:{hl:2.35,hw:.93,h:1.5,n:.33,colors:[0xd8412f,0x2f6fb5,0xe9e6df,0x3c4048,0x2f9a86,0x8d98a6,0xe88b9c]},
  van:{hl:2.95,hw:1.02,h:2.45,n:.25,colors:[0xf1eee6,0x6f4a2d,0x3f8f5a,0xf1eee6,0x4a78c4]}};

export async function createTraffic({scene,P,cam,nav,mat,glowMat,count=16,people=()=>[],on=()=>{}}){
  const D=await json('data/traffic.json'),{isRoad,walkDist,groundY,addObst}=nav;
  // ---------- tracks: one per lane, plus curved connectors made when first needed ----------
  const tracks=[],out=D.nodes.map(()=>[]),deg=D.nodes.map(()=>0),joins=new Map();
  const mk=(pts,o)=>{const c=[0];for(let i=1;i<pts.length;i++)c.push(c[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const t={id:tracks.length,pts,cum:c,len:c[c.length-1],...o};tracks.push(t);return t;};
  const at=(t,s,o)=>{const c=t.cum,p=t.pts;let i=1;while(i<c.length-1&&c[i]<s)i++;const l=c[i]-c[i-1]||1e-6,f=(s-c[i-1])/l;o.x=lerp(p[i-1][0],p[i][0],f);o.z=lerp(p[i-1][1],p[i][1],f);return o;};
  const offs=(p,o)=>p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[q[0]-(b[1]-a[1])/l*o,q[1]+(b[0]-a[0])/l*o];});
  const trim=(p,a,b)=>{const t=mk(p,{});tracks.pop();const o=[],q={};at(t,a,q);o.push([q.x,q.z]);p.forEach((v,i)=>{if(t.cum[i]>a+.3&&t.cum[i]<t.len-b-.3)o.push(v);});at(t,t.len-b,q);o.push([q.x,q.z]);return o;};
  for(const e of D.edges){deg[e[0]]++;deg[e[1]]++;}
  const group=(k,a)=>Math.abs(angDiff(0,2*(a-D.lights[k][2])))<Math.PI/2?0:1; // 0: along the main street, 1: across it
  for(const[a,b,n,v,one,f]of D.edges){const p=[];for(let i=0;i<f.length;i+=2)p.push([f[i],f[i+1]]);
    for(const back of one?[0]:[0,1]){const q=back?p.slice().reverse():p,A=back?b:a,B=back?a:b;
      for(let i=0;i<n;i++){const w=offs(q,one?(i-(n-1)/2)*LANE:(i+.5)*LANE);let L=0;for(let j=1;j<w.length;j++)L+=Math.hypot(w[j][0]-w[j-1][0],w[j][1]-w[j-1][1]);
        const cut=k=>deg[k]>1?Math.min(8.5,L*.33):0,t=mk(trim(w,cut(A),cut(B)),{lane:i,lanes:n,v,from:A,to:B,cls:v});
        const m=t.pts.length,g=Math.atan2(t.pts[m-1][1]-t.pts[m-2][1],t.pts[m-1][0]-t.pts[m-2][0]);t.lk=D.nodes[B][2];if(t.lk>=0)t.grp=group(t.lk,g);t.stop=t.len-.8;out[A].push(t.id);}}}
  const nLane=tracks.length;
  // crosswalks on each lane, so cars stop before them
  const X=D.cross.map(([ax,az,bx,bz,k])=>({ax,az,bx,bz,k,grp:k>=0?group(k,Math.atan2(bz-az,bx-ax)):-1}));
  for(const t of tracks){t.cr=[];for(const c of X)for(let i=1;i<t.pts.length;i++){const[p,q]=[t.pts[i-1],t.pts[i]],rx=q[0]-p[0],rz=q[1]-p[1],sx=c.bx-c.ax,sz=c.bz-c.az,d=rx*sz-rz*sx;if(Math.abs(d)<1e-6)continue;const u=((c.ax-p[0])*sz-(c.az-p[1])*sx)/d,w=((c.ax-p[0])*rz-(c.az-p[1])*rx)/d;if(u<0||u>1||w<-.1||w>1.1)continue;const s=t.cum[i-1]+u*Math.hypot(rx,rz);t.cr.push({s,c});if(t.lk>=0&&c.k===t.lk&&t.len-s<26)t.stop=Math.min(t.stop,s-2.6);}}
  const tan=(t,end)=>{const p=t.pts,i=end?p.length-1:1;return[(p[i][0]-p[i-1][0]),(p[i][1]-p[i-1][1])];};
  const turn=(a,b)=>{const u=tan(tracks[a],1),w=tan(tracks[b],0);return angDiff(Math.atan2(u[1],u[0]),Math.atan2(w[1],w[0]));};
  function join(a,b){const k=a*4096+b;let j=joins.get(k);if(j!==undefined)return j;const A=tracks[a],B=tracks[b],p=A.pts[A.pts.length-1],q=B.pts[0],u=tan(A,1),w=tan(B,0),d=u[0]*w[1]-u[1]*w[0];let cx=(p[0]+q[0])/2,cz=(p[1]+q[1])/2;
    if(Math.abs(d)>.2*Math.hypot(...u)*Math.hypot(...w)){const s=((q[0]-p[0])*w[1]-(q[1]-p[1])*w[0])/d;if(s>0&&s*Math.hypot(...u)<30){cx=p[0]+u[0]*s;cz=p[1]+u[1]*s;}}
    const pts=[];for(let i=0;i<=10;i++){const f=i/10,g=1-f;pts.push([g*g*p[0]+2*g*f*cx+f*f*q[0],g*g*p[1]+2*g*f*cz+f*f*q[1]]);}
    const g=Math.abs(turn(a,b)),t=mk(pts,{next:b,node:A.to,v:g>.9?4.6:g>.4?6.5:Math.min(A.v,B.v),join:true,cr:[]});joins.set(k,t.id);return t.id;}
  function choose(a){const A=tracks[a],c=[];let sum=0;for(const b of out[A.to]){const g=Math.abs(turn(a,b));if(g>2.5)continue;const same=tracks[b].lanes===A.lanes&&tracks[b].lane===A.lane,w=(g<.5?4:1)*(same?2:1)*tracks[b].v;c.push([b,w]);sum+=w;}if(!c.length)return -1;let r=R()*sum;for(const[b,w]of c)if((r-=w)<=0)return join(a,b);return join(a,c[0][0]);}

  // ---------- lights ----------
  let T=R()*100;const phase=k=>(T+k*7.3)%CYCLE;
  const green=(k,g)=>{const p=phase(k);return g?p>=14&&p<23:p<10;},amber=(k,g)=>{const p=phase(k);return g?p>=23&&p<25:p>=10&&p<12.5;};
  const walkOn=c=>{const p=phase(c.k);return c.grp?(p>=14&&p<21.5?1:p>=21.5&&p<24?2:0):(p<8.5?1:p<11.5?2:0);}; // 1 walk, 2 blinking hand, 0 hand
  const signs=[];{const pole=new Mesher();pole.add(cyl(.05,.06,2.9,8),0x3b3f46,0,1.45,0);pole.add(box(.66,.66,.24),0x24262b,0,2.62,0);pole.add(box(.74,.05,.3),0x24262b,0,2.98,.05);
    const list=[];for(const c of X){if(c.k<0)continue;const l=Math.hypot(c.bx-c.ax,c.bz-c.az),ux=(c.bx-c.ax)/l,uz=(c.bz-c.az)/l;
      for(const[x,z,s]of[[c.ax,c.az,1],[c.bx,c.bz,-1]]){for(let k=0;k<9;k++){const d=.5+k*.35,px=x-ux*s*d-uz*1.35*s,pz=z-uz*s*d+ux*1.35*s;if(!isRoad(px,pz)&&walkDist(px,pz)>.35){if(list.some(q=>Math.hypot(q[0]-px,q[1]-pz)<1.1))break;const ry=Math.atan2(ux*s,uz*s);list.push([px,pz,ry]);signs.push({c,x:px,z:pz,ry,st:-1});addObst(px,pz,.1);break;}}}}
    const m=new THREE.InstancedMesh(pole.geo(),mat({vertexColors:true,spec:.2}),list.length),o=new THREE.Object3D();list.forEach((q,i)=>{o.position.set(q[0],.15,q[1]);o.rotation.y=q[2];o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.computeBoundingSphere();m.frustumCulled=false;scene.add(m);}
  const face=draw=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#0b0c10';g.fillRect(0,0,128,128);draw(g);const t=new THREE.CanvasTexture(c);t.flipY=true;const m=new THREE.MeshBasicMaterial({map:t,toneMapped:false}),q=new THREE.InstancedMesh(new THREE.PlaneGeometry(.58,.58).translate(0,2.62,.125),m,Math.max(1,signs.length));q.frustumCulled=false;scene.add(q);return q;};
  const man=face(g=>{g.fillStyle=g.strokeStyle='#f4fbff';g.lineCap=g.lineJoin='round';g.beginPath();g.arc(70,22,12,0,7);g.fill();g.lineWidth=17;g.beginPath();g.moveTo(66,46);g.lineTo(62,74);g.stroke();g.lineWidth=11;g.beginPath();g.moveTo(66,46);g.lineTo(88,62);g.lineTo(100,58);g.moveTo(64,44);g.lineTo(44,56);g.lineTo(40,72);g.moveTo(62,74);g.lineTo(80,92);g.lineTo(84,114);g.moveTo(62,74);g.lineTo(50,94);g.lineTo(32,112);g.stroke();});
  const hand=face(g=>{g.fillStyle=g.strokeStyle='#ff6a1f';g.lineCap='round';g.lineWidth=14;g.beginPath();for(const[x,y]of[[42,34],[58,22],[74,24],[90,38]]){g.moveTo(x+(66-x)*.12,76);g.lineTo(x,y);}g.moveTo(44,92);g.lineTo(22,68);g.stroke();g.beginPath();g.roundRect(36,62,60,52,20);g.fill();});
  const o3=new THREE.Object3D();function drawSigns(force){const blink=(T*2|0)&1;let ch=false;signs.forEach((s,i)=>{const w=walkOn(s.c),st=w===1?1:w===2&&blink?2:0;if(st===s.st&&!force)return;s.st=st;ch=true;o3.position.set(s.x,.15,s.z);o3.rotation.set(0,s.ry,0);o3.scale.setScalar(st===1?1:1e-4);o3.updateMatrix();man.setMatrixAt(i,o3.matrix);o3.scale.setScalar(st===0?1:1e-4);o3.updateMatrix();hand.setMatrixAt(i,o3.matrix);});if(ch)man.instanceMatrix.needsUpdate=hand.instanceMatrix.needsUpdate=true;}

  // ---------- car shapes ----------
  const paint=mat({vertexColors:true,spec:.55,shine:50}),MAX=40,mesh={};
  const side=(pts,w,b=.09)=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));return new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,steps:1}).translate(0,0,-(w-2*b)/2).rotateY(-Math.PI/2);}; // profile x = forward
  function shape(kind){const k=KINDS[kind],b=new Mesher(),G=0x14161b,W=k.hw*2;
    if(kind==='van'){b.add(side([[-2.85,.42],[2.8,.42],[2.86,1.0],[2.25,1.32],[1.6,2.32],[-2.82,2.36]],W,.1),0xffffff);b.add(side([[1.12,1.36],[2.13,1.36],[1.6,2.16],[1.12,2.16]],W+.03,.02),G);b.add(box(W-.3,.72,.05),G,0,1.76,1.98,-.57);b.add(box(W-.36,.55,.04),G,0,1.75,-2.95);}
    else{b.add(side([[-2.25,.36],[2.24,.36],[2.27,.72],[1.95,.9],[.95,.98],[-1.75,1.0],[-2.24,.92]],W,.1),0xffffff);b.add(side([[-1.86,.96],[.98,.96],[.3,1.42],[-1.3,1.42]],W-.24,.09),G);b.add(side([[-1.24,1.44],[.24,1.44],[.2,1.49],[-1.2,1.49]],W-.36,.03),0xffffff);
      for(const s of[-1,1]){b.add(box(.05,.5,.07),0xffffff,s*(k.hw-.13),1.2,-.42);b.add(box(.16,.12,.2),0xffffff,s*(k.hw+.07),1.03,.72);}
      if(kind==='cab'){b.add(box(.95,.2,.3),0xfff3c4,0,1.62,-.5);b.add(cyl(.13,.16,.16,12),0x2a2d33,0,1.6,.02);for(const s of[-1,1])for(let i=0;i<9;i++)b.add(box(.012,.1,.14),i&1?0x16181c:0xffffff,s*(k.hw+.006),.8,-1.1+i*.26);}}
    b.add(box(W-.1,.16,.08),0x2a2d33,0,.42,k.hl-.02);b.add(box(W-.1,.16,.08),0x2a2d33,0,.42,-k.hl+.02);
    const z=kind==='van'?1.8:1.42;for(const s of[-1,1])for(const q of[z,-z]){b.add(cyl(.34,.34,.24,14),0x101114,s*(k.hw-.1),.34,q,0,0,Math.PI/2);b.add(cyl(.19,.19,.26,10),0x8d9298,s*(k.hw-.1),.34,q,0,0,Math.PI/2);}
    const f=new Mesher(),r=new Mesher(),y=kind==='van'?.92:.68;for(const s of[-1,1]){f.add(box(.36,.13,.05),0xffffff,s*(k.hw-.27),y,kind==='van'?2.95:2.345);r.add(kind==='van'?box(.13,.42,.05):box(.4,.12,.05),0xffffff,s*(k.hw-(kind==='van'?.13:.27)),y+(kind==='van'?.2:.07),kind==='van'?-2.93:-2.32);}
    const I=(g,m)=>{const q=new THREE.InstancedMesh(g,m,MAX);q.frustumCulled=false;q.count=0;q.name='car';scene.add(q);return q;};
    return{body:I(b.geo(),paint),front:I(f.geo(),glowMat(0xfff1cf,1.5)),rear:I(r.geo(),glowMat(0xff2b1c,1))};}
  for(const k in KINDS)mesh[k]=shape(k);
  const sh=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.filter='blur(7px)';g.fillStyle='#000';g.fillRect(12,14,40,100);const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),MAX);m.frustumCulled=false;m.renderOrder=2;scene.add(m);return m;})();

  // ---------- cars ----------
  let cars=[],nid=1,held=0,grace=0,mercy=0,hits=[],rw=null,seen=0;const occ=new Map(),q1={},q2={},hist=[];let hT=0;
  const where=(c,s,o)=>{let t=tracks[c.t];if(s<0&&c.pv>=0){t=tracks[c.pv];return at(t,t.len+s,o);}let n=c.nx;while(s>t.len&&n>=0){s-=t.len;t=tracks[n];n=t.join?t.next:-1;}return at(t,s,o);};
  const place=c=>{const k=KINDS[c.k],w=k.hl*.6;where(c,c.s+w,q1);where(c,c.s-w,q2);c.x=(q1.x+q2.x)/2;c.z=(q1.z+q2.z)/2;c.a=Math.atan2(q1.x-q2.x,q1.z-q2.z);};
  const seenBy=(x,z)=>{const dx=x-P.x,dz=z-P.z;return dx*-Math.sin(cam.yaw)+dz*-Math.cos(cam.yaw)>-6;};
  const weight=[];let wSum=0;for(let i=0;i<nLane;i++){const t=tracks[i];wSum+=t.len>14?t.len*t.v:0;weight.push(wSum);}
  function spawn(first){for(let n=0;n<40;n++){const r=R()*wSum;let i=weight.findIndex(w=>w>=r);const t=tracks[i],s=t.len*(.1+.6*R());at(t,s,q1);const d=Math.hypot(q1.x-P.x,q1.z-P.z);if(d>175||d<(first?26:seenBy(q1.x,q1.z)?100:48)||cars.some(c=>Math.hypot(c.x-q1.x,c.z-q1.z)<13)||people().some(p=>Math.hypot(p.x-q1.x,p.z-q1.z)<26))continue;
      let u=R(),k='car';for(const n in KINDS)if((u-=KINDS[n].n)<0){k=n;break;}const col=KINDS[k].colors,c={id:nid++,k,col:col[R()*col.length|0],t:i,pv:-1,nx:-1,s,v:t.v*.7,f:.88+R()*.24,see:0,idle:0,ghost:0,brake:0};c.nx=choose(i);place(c);cars.push(c);return;}}
  const free=c=>{for(const[n,id]of occ)if(id===c.id)occ.delete(n);};
  const drop=c=>{free(c);cars.splice(cars.indexOf(c),1);};
  // distance along the car's way to the first point that comes close to a person, or 99
  function ahead(c,p,max,wide){const hl=KINDS[c.k].hl,r=KINDS[c.k].hw+wide;for(let d=0;d<max;d+=.8){where(c,c.s+hl+d,q1);if(Math.hypot(q1.x-p.x,q1.z-p.z)<r)return d;}return 99;}

  function drive(dt){const by=new Map();for(const c of cars){if(!by.has(c.t))by.set(c.t,[]);by.get(c.t).push(c);}
    const crowd=people();
    for(const c of cars.slice()){const t=tracks[c.t],k=KINDS[c.k],hl=k.hl;let lim=t.v*c.f,acc=3;const stopAt=(d,a=3.2)=>{lim=Math.min(lim,d<=.15?0:Math.sqrt(2*a*d));};
      const n=c.nx>=0?tracks[c.nx]:null,left=t.len-c.s;if(n)lim=Math.min(lim,Math.sqrt(n.v*n.v+2*2.4*Math.max(left,0)));
      // lights, and taking turns where there are none
      let busy=false;if(!t.join){const d=t.stop-hl-c.s;if(t.lk>=0){if(d>-1.2&&!green(t.lk,t.grp)&&(!amber(t.lk,t.grp)||c.v*c.v/(2*Math.max(d,.1))<4.5)){stopAt(Math.max(d,0));busy=true;}}
        else if(deg[t.to]>2&&left<14+c.v){const id=occ.get(t.to);if(id===undefined||id===c.id||c.ghost>0)occ.set(t.to,c.id);else{stopAt(Math.max(t.stop-hl-c.s,0));}}}
      else if(occ.get(t.node)===undefined&&D.nodes[t.node][2]<0)occ.set(t.node,c.id);
      if(!t.join&&c.pv>=0&&c.s>hl+1.5&&occ.get(tracks[c.pv].node)===c.id)occ.delete(tracks[c.pv].node);
      // the car in front, on this lane and the next two pieces
      let base=0,id=c.t,nx=c.nx;for(let j=0;j<3&&id>=0;j++){for(const o of by.get(id)||[])if(o!==c){const g=base+o.s-c.s;if(g>0&&g<40)stopAt(Math.max(g-hl-KINDS[o.k].hl-1.6,0),4);}base+=tracks[id].len;const w=tracks[id];id=j===0?nx:w.join?w.next:-1;}
      if(c.ghost<=0)for(const o of cars)if(o!==c&&o.t!==c.t){const dx=o.x-c.x,dz=o.z-c.z,s=Math.sin(c.a),e=Math.cos(c.a),f=dx*s+dz*e;if(f>0&&f<9&&Math.abs(dx*e-dz*s)<1.75&&(o.id<c.id||Math.abs(angDiff(o.a,c.a))<1))stopAt(Math.max(f-hl-2.6,0),5);}
      // friends and passers-by: brake in good time
      for(const p of crowd)if(Math.hypot(p.x-c.x,p.z-c.z)<26){const d=ahead(c,p,18,.5);if(d<99)stopAt(Math.max(d-1.4,0),6);}
      // you
      let hard=0;const pd=Math.hypot(P.x-c.x,P.z-c.z);if(pd<48&&P.place==='city'){
        for(const w of t.cr)if(w.c.k<0){const d=w.s-3-hl-c.s;if(d>0&&d<34){const x=w.c,l2=(x.bx-x.ax)**2+(x.bz-x.az)**2,u=clamp(((P.x-x.ax)*(x.bx-x.ax)+(P.z-x.az)*(x.bz-x.az))/l2),m=Math.hypot(P.x-x.ax-u*(x.bx-x.ax),P.z-x.az-u*(x.bz-x.az));if(m<2.2&&c.v*c.v/(2*d)<4){stopAt(d,3.6);c.see=1;}}}
        const inRoad=isRoad(P.x,P.z),d=ahead(c,P,30,inRoad?.62:.1);if(mercy>0){const m=ahead(c,P,30,3.2);if(m<99)stopAt(Math.max(m-1.5,0),5);}if(ahead(c,P,20,2.4)<99)lim=Math.min(lim,6); // drivers ease off when someone is close to the curb
        if(d<99){c.see+=dt;if(c.see>.05||c.v<3){const need=c.v*c.v/(2*Math.max(d-1.5,.05));if(need>2){hard=Math.min(13,need*1.25);lim=Math.min(lim,0);}else stopAt(Math.max(d-1.5,0),3);if((need>3.5||(c.v<.3&&d<4&&c.see>3))&&!(c.hk>T)){c.hk=T+4;on('honk',{x:c.x,z:c.z,kind:c.k});}}
          if(!rw&&grace<=0&&P.y<1.2&&inRoad&&d<1.3&&c.v>2.4&&c.v*c.v/26>d-.35){begin(c);return;}}
        else c.see=Math.max(0,c.see-dt*2);}
      c.brake=lim<c.v-.3?1:0;c.v=lim<c.v?Math.max(lim,c.v-(hard||7)*dt):Math.min(lim,c.v+acc*dt);if(c.v<.05&&lim<.2)c.v=0;
      c.s+=c.v*dt;c.ghost-=dt;if(c.v<.1&&!busy&&c.see<.1){c.idle+=dt;if(c.idle>7){c.ghost=4;c.idle=0;}}else if(c.v>1)c.idle=0;
      if(c.s>t.len){if(c.nx<0){if(!seenBy(c.x,c.z)||pd>70){drop(c);continue;}c.s=t.len;c.v=0;}else{c.s-=t.len;c.pv=c.t;c.t=c.nx;const w=tracks[c.t];c.nx=w.join?w.next:choose(c.t);}}
      place(c);if(pd>195||(pd>130&&!seenBy(c.x,c.z)))drop(c);}
    if(cars.length<api.count)spawn(false);else if(cars.length>api.count){const c=cars.find(c=>!seenBy(c.x,c.z)&&Math.hypot(c.x-P.x,c.z-P.z)>30);if(c)drop(c);}}

  // a car is solid: slide along it
  function bump(){if(P.place!=='city'||P.y>1.3)return;for(const c of cars){const dx=P.x-c.x,dz=P.z-c.z;if(dx*dx+dz*dz>16)continue;const s=Math.sin(c.a),e=Math.cos(c.a),k=KINDS[c.k];let f=dx*s+dz*e,w=dx*e-dz*s;const a=k.hl+.28-Math.abs(f),b=k.hw+.28-Math.abs(w);if(a>0&&b>0){if(a<b)f+=Math.sign(f||1)*a;else w+=Math.sign(w||1)*b;P.x=c.x+f*s+w*e;P.z=c.z+f*e-w*s;}}}

  // ---------- memory and rewind ----------
  const snap=()=>({t:T,x:P.x,y:P.y,z:P.z,ry:P.ry,sp:P.sp,yaw:cam.yaw,pitch:cam.pitch,road:isRoad(P.x,P.z),cars:cars.map(c=>({...c}))});
  const ui=document.createElement('div');ui.setAttribute('aria-hidden','true');ui.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .15s;display:grid;place-items:center;backdrop-filter:saturate(.35) sepia(.25) contrast(1.05);-webkit-backdrop-filter:saturate(.35) sepia(.25) contrast(1.05);background:repeating-linear-gradient(#fff1 0 2px,#0000 2px 5px);z-index:5';
  ui.innerHTML='<svg viewBox="0 0 120 64" width="min(38vw,240px)" fill="#fff" stroke="#241a3f" stroke-width="4" stroke-linejoin="round"><path d="M58 6v52L10 32z"/><path d="M110 6v52L62 32z"/></svg>';document.body.append(ui);
  function begin(c){free(c);const now=T;hits=hits.filter(h=>now-h<40);hits.push(now);
    // go back to the last moment on the sidewalk, and one second more
    let i=hist.length-1;while(i>0&&hist[i].road)i--;const ok=!hist[i]?.road;if(ok){const t0=hist[i].t;while(i>0&&!hist[i-1].road&&t0-hist[i-1].t<1)i--;}
    const list=[snap(),...hist.slice(Math.max(i,0)).reverse()],end=list[list.length-1];
    if(!ok){let best=null;for(let k=0;k<3000&&!best;k++){const a=k*2.4,r=.3*Math.sqrt(k),x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;if(!isRoad(x,z)&&walkDist(x,z)>.5)best={x,z};}if(best)list.push({...end,x:best.x,z:best.z,y:.15});}
    rw={list,u:0,wait:.38,dur:clamp((now-end.t)/3.2,.9,1.9),car:c.id};on('nearmiss',{x:c.x,z:c.z});P.sp=0;}
  function rewind(dt){if(rw.wait>0){rw.wait-=dt;if(rw.wait<=0){ui.style.opacity=1;on('rewind',{seconds:rw.dur});}return;}
    if(rw.look===undefined){rw.u=Math.min(1,rw.u+dt/rw.dur);const n=rw.list.length-1,e=rw.u*rw.u*(3-2*rw.u)*n,i=Math.min(n-1,e|0),f=e-i,a=rw.list[i],b=rw.list[i+1]||a;
      P.x=lerp(a.x,b.x,f);P.y=lerp(a.y,b.y,f);P.z=lerp(a.z,b.z,f);P.ry=a.ry+angDiff(a.ry,b.ry)*f;P.anim=Math.hypot(a.x-b.x,a.z-b.z)>.12?'run':'idle';P.back=true;cam.yaw=a.yaw+angDiff(a.yaw,b.yaw)*f;cam.pitch=lerp(a.pitch,b.pitch,f);T=lerp(a.t,b.t,f);
      cars=b.cars.map(c=>{const o=a.cars.find(q=>q.id===c.id);return o?{...c,x:lerp(o.x,c.x,f),z:lerp(o.z,c.z,f),a:o.a+angDiff(o.a,c.a)*f}:{...c};});
      if(rw.u>=1){cars=rw.list[n].cars.map(c=>({...c}));cars.forEach(place);occ.clear();P.vx=P.vz=P.vy=P.sp=0;P.air=false;P.back=false;P.anim='idle';ui.style.opacity=0;rw.look=.75;hist.length=0;if(hits.length>=3){mercy=9;hits=[];on('mercy',{});}}return;}
    // look at the car that is coming, then give control back
    rw.look-=dt;const c=cars.find(c=>c.id===rw.car);if(c){const y=Math.atan2(P.x-c.x,P.z-c.z);cam.yaw+=angDiff(cam.yaw,y)*Math.min(1,dt*6);}if(rw.look<=0){rw=null;grace=.5;on('ready',{});}}

  const col=new THREE.Color();function draw(){const n={cab:0,car:0,van:0};let s=0;const night=1;for(const c of cars){const m=mesh[c.k],i=n[c.k]++;if(i>=MAX)continue;o3.position.set(c.x,0,c.z);o3.rotation.set(c.brake&&c.v>2?.012:0,c.a,0,'YXZ');o3.scale.setScalar(1);o3.updateMatrix();m.body.setMatrixAt(i,o3.matrix);m.front.setMatrixAt(i,o3.matrix);m.rear.setMatrixAt(i,o3.matrix);m.body.setColorAt(i,col.set(c.col));const b=c.brake||c.v<.1?2.4:.55;m.rear.setColorAt(i,col.setRGB(b,b,b));
      if(s<MAX){const k=KINDS[c.k];o3.position.y=.035;o3.rotation.set(0,c.a,0);o3.scale.set(k.hw*2*1.55,1,k.hl*2*1.24);o3.updateMatrix();sh.setMatrixAt(s++,o3.matrix);}}
    for(const k in mesh)for(const q of Object.values(mesh[k])){q.count=Math.min(n[k],MAX);q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true;}sh.count=s;sh.instanceMatrix.needsUpdate=true;}

  const api={count,data:D,signs,
    get cars(){return cars;},get rewinding(){return !!rw;},get time(){return T;},
    // Call once per frame before movePlayer. While it returns true, skip movePlayer: time is running backward.
    update(dt){if(rw){rewind(dt);drawSigns();draw();return !!rw;}
      T+=dt;grace-=dt;mercy-=dt;if(!seen){seen=1;for(let i=0;i<api.count;i++)spawn(true);}
      drive(dt);if(!rw){bump();hT+=dt;if(hT>=.05&&P.place==='city'){hT=0;hist.push(snap());while(hist.length&&T-hist[0].t>7)hist.shift();}}
      drawSigns();draw();return !!rw;},
    // For passers-by and helpers: is it safe to step onto this crosswalk now?
    canWalk:c=>c.k<0||walkOn(c)===1,crossings:X,
    setQuality(d){api.count=[5,8,11,13,16,20][clamp(d|0,0,5)];}, // same 0 to 5 steps as every other module
    forget(){hist.length=0;}}; // call after moving the player by hand (doors, "I'm lost")
  return api;}

// Sounds made in code. ctx: AudioContext, out: node to play into.
export function carSounds(ctx,out){const tone=(f,t,d,g,type='sawtooth',f2=f)=>{const o=ctx.createOscillator(),v=ctx.createGain(),l=ctx.createBiquadFilter();l.type='lowpass';l.frequency.value=2200;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.015);v.gain.setValueAtTime(g,t+d-.04);v.gain.linearRampToValueAtTime(0,t+d);o.connect(l).connect(v).connect(out);o.start(t);o.stop(t+d+.02);};
  return{honk(vol=.12,kind='car'){const t=ctx.currentTime,b=kind==='van'?.72:1;for(const[a,d]of[[0,.12],[.17,.34]]){tone(415*b,t+a,d,vol);tone(523*b,t+a,d,vol*.8);}},
    freeze(){tone(880,ctx.currentTime,.12,.08,'triangle',220);},
    rewind(sec=1.3){const t=ctx.currentTime;for(let i=0;i<sec*14;i++)tone(300+i*38,t+i/14,.05,.05,'square',620+i*52);}};}
