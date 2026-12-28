// The bridge as real physics. Joints are small weights, beams are stiff springs that push or pull along their length,
// and every beam has a limit. Units: 1 = one square of the drawing (about 4 m), weight 1 = a full garbage truck.
// y points up. Nothing here is faked: a square without a cross beam folds, a triangle holds.
const MAT={wood:{cap:1.15,k:40,w:.0015,usd:1000},steel:{cap:2.6,k:100,w:.004,usd:3000},road:{cap:3,k:60,w:.012,usd:0}},KINK=.27;
const WARN=.42;// a beam that is over its limit groans this long (seconds) before it breaks
const GR=7,key=(a,b)=>{const p=a.join(),q=b.join();return p<q?p+'|'+q:q+'|'+p;},ends=k=>k.split('|').map(s=>s.split(',').map(Number));
// n squares wide; up/down: rows of free dots over and under the road; anchors: the dots on the two walls
function site(n,{up=1,down=1,wall=2,rock=-9}={}){const dots=[],fix=new Set();for(let x=0;x<=n;x++)for(let y=up;y>=-Math.max(down,wall);y--){const side=x===0||x===n;if(side?(y>0||y<-wall):(y<-down))continue;dots.push([x,y]);if(side||x===rock&&y===-1)fix.add(x+','+y);}return{n,dots,fix,has:new Set(dots.map(d=>d.join()))};}
const near1=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))===1;
function mayJoin(st,a,b){return near1(a,b)&&st.has.has(a.join())&&st.has.has(b.join())&&!(st.fix.has(a.join())&&st.fix.has(b.join()))&&!(a[1]===0&&b[1]===0);}
// beams: Map key -> 'wood'|'steel'
function world(st,beams){const N=[],id={},B=[];const node=q=>{const k=q.join();if(!(k in id)){id[k]=N.length;N.push({x:q[0],y:q[1],vx:0,vy:0,m:.0025,f:st.fix.has(k),k,fx:0,fy:0});}return id[k];};
 const add=(a,b,mat,key)=>{const M=MAT[mat],i=node(a),j=node(b),L=Math.hypot(a[0]-b[0],a[1]-b[1]);B.push({i,j,L,mat,key,k:M.k/L,cap:M.cap,F:0,s:0,hi:0,road:mat==='road'});for(const q of[i,j])N[q].m+=M.w*L/2/GR;};
 for(let x=0;x<st.n;x++)add([x,0],[x+1,0],'road','r'+x);for(const[k,m]of beams){const[a,b]=ends(k);add(a,b,m,k);}
 return{st,N,B,W:[],bits:[],t:0,broke:[],onBreak:null,strong:false};}
// wheels: little weights that roll on the road. A car is wheels held together by stiff links.
function car(w,x,axles,weight,v){const c={wheels:[],links:[],v,w:weight,on:true,wet:0,rest:axles};for(const a of axles)c.wheels.push({x:x+a,y:.0,vx:v,vy:0,m:weight/axles.length/GR,g:0,seg:-1});for(let i=1;i<axles.length;i++)c.links.push({i:i-1,j:i,L:axles[i]-axles[i-1]});w.W.push(c);return c;}
const WET=-2.62;
function floor(w,q){if(w.floor!=null&&q.y<w.floor){q.y=w.floor;if(q.vy<0){q.hit=q.hit||-q.vy;q.vy*=-.22;}q.vx*=.96;}}
function step(w,h){const{N,B}=w;w.t+=h;for(const n of N){n.fx=0;n.fy=-n.m*GR;}
 for(const b of B){if(b.dead)continue;const p=N[b.i],q=N[b.j],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1e-6,ux=dx/l,uy=dy/l,e=l-b.L,rv=(q.vx-p.vx)*ux+(q.vy-p.vy)*uy,mu=p.f?q.m:q.f?p.m:p.m*q.m/(p.m+q.m),c=.5*Math.sqrt(b.k*mu);b.F=b.k*e;const f=b.F+c*rv;p.fx+=f*ux;p.fy+=f*uy;q.fx-=f*ux;q.fy-=f*uy;}
 for(const c of w.W){for(const l of c.links){const p=c.wheels[l.i],q=c.wheels[l.j],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1e-6,e=(d-l.L),k=60*c.w+.5,rv=((q.vx-p.vx)*dx+(q.vy-p.vy)*dy)/d,f=k*e+.6*Math.sqrt(k*p.m)*rv;p.lx=(p.lx||0)+f*dx/d;p.ly=(p.ly||0)+f*dy/d;q.lx=(q.lx||0)-f*dx/d;q.ly=(q.ly||0)-f*dy/d;}
  for(const q of c.wheels){let fx=q.lx||0,fy=(q.ly||0)-q.m*GR;q.lx=q.ly=0;q.g=0;
   // the road under this wheel
   let gy=null,s=null;if(q.x<=0||q.x>=w.st.n)gy=0;else for(const b of B){if(!b.road||b.dead)continue;const p=N[b.i],r=N[b.j];if(q.x>=p.x&&q.x<=r.x){const u=(q.x-p.x)/(r.x-p.x||1e-6);gy=p.y+(r.y-p.y)*u;s=[b,p,r,u];break;}}
   if(gy!==null&&q.y<gy&&q.y>gy-.35){const k=90*c.w+1,vy=s?s[1].vy*(1-s[3])+s[2].vy*s[3]:0,f=Math.max(0,k*(gy-q.y)-1.1*Math.sqrt(k*Math.min(q.m,.05))*(q.vy-vy));fy+=f;q.g=1;if(s){s[1].fy-=f*(1-s[3]);s[2].fy-=f*s[3];}
    if(c.on){const sl=s?(s[2].y-s[1].y)/(s[2].x-s[1].x||1):0;fx+=q.m*10*(c.v-q.vx)-0*sl;}}
   if((q.x<=0||q.x>=w.st.n)&&q.y<-.36&&q.y>WET){const d=q.x<=0?-q.x:w.st.n-q.x;q.x+=d*.2;q.vx*=.5;}
   wetf(q,h,c);q.vx+=fx/q.m*h;q.vy+=fy/q.m*h;q.x+=q.vx*h;q.y+=q.vy*h;floor(w,q);}}
 for(const n of N){if(n.f){n.vx=n.vy=0;continue;}const dr=Math.exp(-h*(w.fall?.5:w.t<.8?30:2.2));n.vx=(n.vx+n.fx/n.m*h)*dr;n.vy=(n.vy+n.fy/n.m*h)*dr;wetf(n,h);n.x+=n.vx*h;n.y+=n.vy*h;floor(w,n);}
 const a=1-Math.exp(-h/.07);let over=null,pr=null,pa=0;for(const b of B){if(b.dead)continue;let r=Math.abs(b.F)/b.cap;if(b.road){const p=N[b.i],q=N[b.j],th=Math.atan2(q.y-p.y,q.x-p.x);b.kk=0;const kk=pr&&!pr.dead&&pr.j===b.i?Math.abs(th-pa)/KINK:Math.abs(th)/KINK*(p.f?.6:0);b.kk=kk;if(pr)pr.kk=Math.max(pr.kk,kk);pr=b;pa=th;if(q.f)b.kk=Math.max(b.kk,Math.abs(th)/KINK*.6);r=Math.max(r,b.kr||0);}b.s+=(r-b.s)*a;b.hi=Math.max(b.hi,b.s);b.ov=b.s>1?(b.ov||0)+h*(1+8*(b.s-1)):Math.max(0,(b.ov||0)-h);if(b.ov>WARN&&!w.strong&&w.t>.3&&(!over||b.s>over.s))over=b;}
 for(const b of B)if(b.road)b.kr=b.kk;
 if(over&&w.t>(w.next||0)){snap(w,over);w.next=w.t+.05;}}
// water slows everything down and lets it float
function wetf(q,h,c){if(q.y<WET){if(!q.wet){q.wet=1;q.hit=Math.hypot(q.vx,q.vy);}const d=Math.min(1,(WET-q.y)*2);q.vy+=(GR*(1+1.4*d))*h;const k=Math.exp(-h*5);q.vx*=k;q.vy*=k;}}
// a broken beam becomes two halves, each still hanging on its own joint
function snap(w,b){b.dead=true;w.fall=true;w.broke.push(b);const N=w.N,p=N[b.i],q=N[b.j],mx=(p.x+q.x)/2,my=(p.y+q.y)/2;for(const[n,sg]of[[b.i,-1],[b.j,1]]){const id=N.length,o=N[n];N.push({x:mx,y:my,vx:o.vx+sg*.6+Math.sin(w.t*90+id)*.5,vy:o.vy+1.2,m:.004,f:false,k:'',fx:0,fy:0});w.B.push({i:n,j:id,L:b.L/2,mat:b.mat,key:b.key,k:MAT[b.mat].k/b.L,cap:1e9,F:0,s:0,hi:b.hi,road:b.road,half:1});if(b.road)w.B[w.B.length-1].road=false,w.B[w.B.length-1].deck=1;}w.onBreak&&w.onBreak(b);}
const HS=1/960;function run(w,dt){w.acc=(w.acc||0)+Math.min(dt,.05);while(w.acc>=HS){step(w,HS);w.acc-=HS;}}
// The four test loads: weight, wheels, speed. Real weights: 24 t truck, 7 t van; the pigeon and the scooter weigh next to nothing.
const LOAD={pigeon:{w:.0004,ax:[0,.12],v:1.5},scooter:{w:.004,ax:[0,.3],v:2.1},van:{w:.3,ax:[0,.85],v:1.7},truck:{w:1,ax:[0,.95,1.25],v:1.35},cat:{w:.6,ax:[0,.62],v:.95},icecream:{w:1.12,ax:[0,.95],v:1.5},pool:{w:1.5,ax:[0,.4,1.2,1.6],v:1.2},subway:{w:2.1,ax:[0,.35,1.75,2.1],v:1.25},elephant:{w:3.4,ax:[0,.3,1.1,1.4],v:1},whale:{w:9,ax:[0,.4,.8,2.2,2.6,3],v:1}},MORE=['icecream','pool','subway','elephant','whale'],LOADS=['pigeon','scooter','van','truck'];
// runs one load over a bridge without drawing it: used by the tests and to check the hints
function trial(st,beams,load){const w=world(st,beams);for(let i=0;i<960;i++)step(w,HS);const L=LOAD[load],c=car(w,-.3-L.ax[L.ax.length-1],L.ax,L.w,L.v);let n=0;while(c.wheels[0].x<st.n+.2&&w.t<30&&!w.broke.length&&n++<30000)step(w,HS);return{ok:!w.broke.length&&c.wheels[0].x>=st.n,hi:Math.max(...w.B.map(b=>b.hi)),B:w.B,broke:w.broke.map(b=>b.key),t:w.t};}
