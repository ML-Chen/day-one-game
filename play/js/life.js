// The people in the street. Some walk (alone, with a friend, a child, a dog, a stroller, or jogging), others are busy where they are:
// shopping at stalls, sitting at cafe tables, talking, sweeping, taking photos, playing guitar, dancing. crowd.js draws them; this file decides who does what.
import {P} from './player.js';import * as nav from './nav.js';import {json,rng,clamp,angDiff,lerp} from './assets.js';import {blobAt} from './shadow.js';
const TAU=Math.PI*2,hyp=Math.hypot;
export async function createLife(o0){const {cam}=o0,ctx=o0.ctx||o0,traffic=o0.traffic||ctx.traffic||ctx.G?.traffic||null,N=await json('data/paths.json'),n=N.n,adj=n.map(()=>[]);
  const G=ctx?.G||{},R=rng(77),all=[],scenes=new Set(),api={people:all,max:40,ready:false,scenes,buskers:[]};let C=null,wT=0,sT=0,detail=4;
  const pickOf=l=>l[R()*l.length|0],chance=p=>R()<p;
  const cell=new Map();n.forEach((p,i)=>{const k=(p[0]>>4)+','+(p[1]>>4);(cell.get(k)||cell.set(k,[]).get(k)).push(i);});
  const nodesNear=(x,z,r0,r1)=>{const o=[],c=Math.ceil(r1/16);for(let i=-c;i<=c;i++)for(let j=-c;j<=c;j++)for(const k of cell.get(((x>>4)+i)+','+((z>>4)+j))||[]){const d=hyp(n[k][0]-x,n[k][1]-z);if(d>r0&&d<r1&&adj[k].length)o.push(k);}return o;};
  const seen=(x,z)=>{const dx=x-P.x,dz=z-P.z;return dx*-Math.sin(cam.yaw)+dz*-Math.cos(cam.yaw)>hyp(dx,dz)*.35;};
  // Only streets with cars count as road here; in the streets for walkers people stand, talk and play in the middle.
  const lanes=new Map();try{for(const e of(await json('data/traffic.json')).edges){const q=e[5];for(let i=0;i+3<q.length;i+=2){const[a,b,c,d]=q.slice(i,i+4),l=hyp(c-a,d-b),m=Math.max(1,Math.ceil(l/3));for(let k=0;k<=m;k++){const x=a+(c-a)*k/m,z=b+(d-b)*k/m,key=(x>>3)+','+(z>>3);(lanes.get(key)||lanes.set(key,[]).get(key)).push([x,z]);}}}}catch{}
  const isRoad=(x,z)=>{if(!nav.isRoad(x,z))return false;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of lanes.get(((x>>3)+i)+','+((z>>3)+j))||[])if(hyp(q[0]-x,q[1]-z)<6.5)return true;return false;};
  // Which crosswalk does a piece of the way belong to? Pieces that cut through a car lane away from every crosswalk are left out, so nobody walks there.
  const X=traffic?traffic.crossings:[],toX=(t,x,z)=>{const ux=t.bx-t.ax,uz=t.bz-t.az,q=clamp(((x-t.ax)*ux+(z-t.az)*uz)/(ux*ux+uz*uz||1),0,1);return hyp(t.ax+ux*q-x,t.az+uz*q-z);};
  const onCross=(x,z)=>X.some(t=>Math.abs(t.ax-x)<30&&Math.abs(t.az-z)<30&&toX(t,x,z)<2.4),busy=(x,z)=>isRoad(x,z)||onCross(x,z);api.cut=0;api.signals=X.length;
  for(const[a,b,c]of N.e){const A=n[a],B=n[b],l=hyp(B[0]-A[0],B[1]-A[1])||1,mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;let road=0,x=null,bd=c?4:6;const m=Math.max(2,Math.ceil(l/.5));for(let i=0;i<=m;i++)if(isRoad(A[0]+(B[0]-A[0])*i/m,A[1]+(B[1]-A[1])*i/m))road+=l/(m+1);
    if(c||road>.6)for(const t of X){const d=toX(t,mx,mz);if(d>=bd)continue;const al=Math.abs((t.bx-t.ax)*(B[0]-A[0])+(t.bz-t.az)*(B[1]-A[1]))/(hyp(t.bx-t.ax,t.bz-t.az)*l||1);if(!c&&al<.55)continue;bd=d;x=t;}
    if(!x&&!c&&road>2.2){api.cut++;continue;}adj[a].push([b,x]);adj[b].push([a,x]);}
  // Places where nobody may stand or sit: the street in front of Sal's (the story puts its own people there), the start point and the way from it to Sal's.
  const kept=(x,z)=>{const u=x+83,v=z-672.5,a=.702*u-.712*v,b=.712*u+.702*v;if(a>-14&&a<15&&Math.abs(b)<5.5)return true;const q=clamp(((x+71)*-11+(z-660)*14)/317,0,1);return hyp(x+71+11*q,z-660-14*q)<1.35;};
  const free=(x,z,r=.35)=>!kept(x,z)&&nav.walkDist(x,z)>r&&!nav.near(x,z).some(o=>hyp(x-o.x,z-o.z)<o.r+r);
  const clear=(x,z,r)=>!all.some(o=>hyp(o.x-x,o.z-z)<r);

  // ---- who: somebody with the right look who is not already standing nearby
  const used={};function cast(x,z,want,not=[]){const L=C.list.filter(p=>!not.includes(p.who)&&(typeof want==='function'?want(p):want.includes(p.who)));if(!L.length)return null;let b=null,bs=1e9;for(const p of L){let s=(used[p.who]||0)*3+R()*2.5;for(const o of C.people)if(o.who===p.who){const d=hyp(o.x-x,o.z-z);if(d<55)s+=(55-d)*.6;}if(s<bs){bs=s;b=p;}}used[b.who]=(used[b.who]||0)+1;return b.who;}
  const has=(...t)=>p=>t.some(q=>p.tags.includes(q)),plain=p=>!p.wheel&&!has('stroller','musician','toddler','cane')(p),grown=p=>plain(p)&&!has('child')(p),kid=p=>has('child')(p)&&!has('toddler')(p);
  function person(who,x,z,ry,o={}){if(!who||all.length>=api.max+4)return null;const w={who,x,z,y:nav.groundY(x,z),ry,sp:0,vs:0,lat:0,anim:'idle',prop:undefined,seat:undefined,wave:0,car:false,from:-1,to:-1,cr:null,side:0,stuck:0,actT:0,look:null,fix:true,...o};w.h=C.add({who,x,y:w.y,z,yaw:ry,anim:w.anim,prop:w.prop});all.push(w);return w;}
  api.remove=w=>{w.dog?.remove?.();w.h.remove();const i=all.indexOf(w);if(i>=0)all.splice(i,1);if(w.sc){w.sc.who=w.sc.who.filter(q=>q!==w);if(!w.sc.who.length)end(w.sc);}if(w.mate)w.mate.lead=null;};

  // ---- people busy where they are
  const anchors=[],aCell=new Map();let anchored=false;const addAnchor=(kind,x,z,ry,o={})=>{if(kept(x,z))return;const a={kind,x,z,ry,busy:false,rest:0,...o};anchors.push(a);const k=(x>>5)+','+(z>>5);(aCell.get(k)||aCell.set(k,[]).get(k)).push(a);};
  function findAnchors(){anchored=true;const S=G.mods?.street,L=rng(5);
    for(const s of S?.spots||[]){if(['stall','cart'].includes(s.kind))addAnchor('stall',s.x,s.z,s.ry,{trade:s.trade});else if(s.kind==='shop'||s.kind==='thrift'){if(L()<.5)addAnchor(L()<.3?'sweep':'window',s.x,s.z,s.ry,{trade:s.trade});}else if(s.kind==='musician')addAnchor('busker',s.at.x,s.at.z,s.at.ry);else if(s.kind==='fountain'||s.kind==='spray')addAnchor('splash',s.x,s.z,s.ry);}
    // seats: two that face each other or stand side by side make a pair
    const seats=(S?.seats||[]).map(s=>({...s})),left=new Set(seats),sc=new Map();for(const s of seats){const k=(s.x>>2)+','+(s.z>>2);(sc.get(k)||sc.set(k,[]).get(k)).push(s);}
    for(const s of seats){if(!left.has(s))continue;left.delete(s);let m=null,bd=1.7;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of sc.get(((s.x>>2)+i)+','+((s.z>>2)+j))||[])if(left.has(q)){const d=hyp(q.x-s.x,q.z-s.z);if(d<bd){bd=d;m=q;}}if(m)left.delete(m);if(L()<.62)addAnchor('seats',s.x,s.z,s.ry,{seats:m?[s,m]:[s]});}
    // open ground: wide places for music, dancing and photos, narrower ones for a chat
    const open=new Map(),taken=(x,z,r)=>{const i=x>>4,j=z>>4;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const o of open.get((i+a)+','+(j+b))||[])if(hyp(o[0]-x,o[1]-z)<r)return true;return false;};
    for(let i=0;i<n.length*3;i++){const nd=n[i%n.length],g=L()*TAU,f=i<n.length?0:1.8+L()*2.2,x=nd[0]+Math.sin(g)*f,z=nd[1]+Math.cos(g)*f,d=nav.walkDist(x,z);if(d<1.5||busy(x,z)||nav.near(x,z).some(o=>hyp(o.x-x,o.z-z)<o.r+.9))continue;const w=d>3.1?'wide':'side',r=w==='wide'?6.5:9;if(kept(x,z)||taken(x,z,r))continue;{const k=(x>>4)+','+(z>>4);(open.get(k)||open.set(k,[]).get(k)).push([x,z]);}const q=w==='side'?Math.max(0,d-1.0):0,gx=nav.walkDist(x+.4,z)-nav.walkDist(x-.4,z),gz=nav.walkDist(x,z+.4)-nav.walkDist(x,z-.4),l=hyp(gx,gz)||1;addAnchor(w,x-gx/l*q*.6,z-gz/l*q*.6,L()*TAU);}}
  const anchorsNear=(x,z,r)=>{const o=[],c=Math.ceil(r/32);for(let i=-c;i<=c;i++)for(let j=-c;j<=c;j++)for(const a of aCell.get(((x>>5)+i)+','+((z>>5)+j))||[])if(!a.busy&&a.rest<=wT&&hyp(a.x-x,a.z-z)<r)o.push(a);return o;};
  const undo=s=>{for(const w of s.who.slice()){w.sc=null;api.remove(w);}s.who=[];return null;};
  function end(s){if(!scenes.delete(s))return;undo(s);s.a.busy=false;s.a.rest=wT+20+R()*40;const i=api.buskers.indexOf(s.music);if(i>=0)api.buskers.splice(i,1);}
  const face=(w,x,z)=>Math.atan2(x-w.x,z-w.z),off=(x,z,ry,f,s)=>[x+Math.sin(ry)*f+Math.cos(ry)*s,z+Math.cos(ry)*f-Math.sin(ry)*s];
  // a talk between people: one speaks, the others listen, then somebody else
  const talk=(who,sit)=>{let t=0,sp=0;return dt=>{if((t-=dt)<0){t=2.2+R()*3.4;const joke=chance(.22);sp=(sp+1+(R()*Math.max(1,who.length-1)|0))%who.length;who.forEach((w,i)=>{w.anim=sit?(i===sp?'sitTalk':w.idle||'sit'):joke?'laugh':i===sp?pickOf(['chat','chat2','chat']):pickOf(['listen','listen','idle']);});}who.forEach((w,i)=>{const o=i===sp?who[(i+1)%who.length]:who[sp];if(o!==w)w.look=face(w,o.x,o.z);});};};
  const SCENE={
    // a stall or food cart: the seller behind it, one to three customers in front
    stall(a,s,put){const{x,z,ry}=a,[vx,vz]=off(x,z,ry,2.05,0),v=put(['barista','gardener','sariauntie','cust07','popo','officelady'],vx,vz,ry+Math.PI,{},.22),m=1+(R()*2.6|0),line=[];
      for(let i=0;i<m;i++){const[qx,qz]=i===1&&chance(.4)?off(x,z,ry,.05,.85):off(x,z,ry,-.95*i,(R()-.5)*.25);if(isRoad(qx,qz))break;const w=put(p=>plain(p)||has('stroller')(p),qx,qz,ry+(R()-.5)*.3,{prop:i&&chance(.4)?pickOf(['bag','phone']):undefined});if(!w)break;line.push(w);}
      if(!line.length)return null;let t=0;return dt=>{if((t-=dt)>0)return;t=2.5+R()*3;const c=line[0];c.anim=pickOf(['point','chat','think','idle','listen']);if(v){c.look=face(c,v.x,v.z);v.anim=pickOf(['chat','listen','hold','laugh','chat2']);v.look=face(v,c.x,c.z);}for(const w of line.slice(1))w.anim=w.prop==='phone'?'phone':pickOf(['idle','idle','crossed','hipHands','lookUp','listen']);};},
    window(a,s,put){const{x,z,ry}=a,w=put(p=>grown(p)||kid(p),x,z,ry);if(!w)return null;const[qx,qz]=off(x,z,ry,0,.85),q=chance(.55)?put(p=>grown(p)||kid(p),qx,qz,ry):null;let t=0;return dt=>{if((t-=dt)>0)return;t=3+R()*4;for(const e of[w,q])if(e){e.anim=pickOf(['point','think','hipHands','idle','photo','laugh']);e.look=null;}if(q&&chance(.6)){w.anim='chat';w.look=face(w,q.x,q.z);q.anim='listen';q.look=face(q,w.x,w.z);}};},
    sweep(a,s,put){const{x,z,ry}=a,w=put(['gardener','popo','barista','builder','cust07'],x,z,ry+Math.PI+(R()-.5),{anim:'sweep',prop:'broom'});if(!w)return null;let t=8;return dt=>{if((t-=dt)<0){t=w.anim==='sweep'?2.5:9+R()*6;w.anim=w.anim==='sweep'?pickOf(['wave','lookUp','idle']):'sweep';w.prop=w.anim==='sweep'?'broom':'none';}};},
    seats(a,s,put){const L=a.seats;for(const[i,e]of L.entries()){if(i&&chance(.25))break;const d=L.length>1?null:pickOf(['sitRead','sitPhone','sitEat','sit']);if(!put(p=>grown(p)||kid(p)||has('cane')(p),e.x,e.z,e.ry,{seat:Math.max(.3,e.y-nav.groundY(e.x,e.z)),anim:d||'sit',prop:d==='sit'||!d&&chance(.45)?'cup':undefined,idle:chance(.5)?'sit':'sitEat'},0))break;}
      if(!s.who.length)return null;if(s.who.length>1)return talk(s.who,true);const w=s.who[0];if(w.anim==='sit'&&w.prop!=='cup')w.anim=pickOf(['sitRead','sitPhone','sitEat']);return()=>{};},
    // a guitar player and a half circle of listeners
    busker(a,s,put){const{x,z,ry}=a,b=put(['busker'],x,z,ry,{anim:'guitar'});if(!b)return null;s.music={x,z,ry,who:b};const m=3+(R()*3|0),au=[];for(let i=0;i<m;i++){const g=(i-(m-1)/2)*.52+(R()-.5)*.12,r=2.5+R()*.8,w=put(p=>grown(p)||kid(p)||p.wheel,x+Math.sin(ry+g)*r,z+Math.cos(ry+g)*r,ry+g+Math.PI,{prop:chance(.18)?'cup':undefined});if(w){au.push(w);w.kid=C.list.find(q=>q.who===w.who).tags.includes('child');}}
      api.buskers.push(s.music);let t=0,clap=0;return dt=>{if((t-=dt)>0)return;clap=!clap&&chance(.45);t=clap?3.2:3.5+R()*4;for(const w of au)w.anim=clap?pickOf(['clap','clap','cheer','laugh']):w.kid?pickOf(['dance','dance2','jump']):pickOf(['listen','listen','dance2','photo','idle','dance']);};},
    // four people dancing together, the way neighbors do in the park
    dance(a,s,put){const{x,z,ry}=a,L=[],st=pickOf(['dance','dance2']);for(let i=0;i<4;i++){const[wx,wz]=off(x,z,ry,i>1?-1.25:0,(i%2?.7:-.7)+(i>1?.25:0)),w=put(p=>has('dancer','old')(p)&&!has('cane')(p)||grown(p),wx,wz,ry,{anim:st});if(w)L.push(w);}if(L.length<2)return null;let t=9;for(const w of L)w.h.phase=0;return dt=>{if((t-=dt)>0)return;const q=L[0].anim==='clap'?pickOf(['dance','dance2']):'clap';t=q==='clap'?2.2:8+R()*4;for(const w of L){w.anim=q;w.h.phase=0;}};},
    // kids jumping, a grown-up watching
    splash(a,s,put){const{x,z,ry}=a,m=2+(R()*2|0),L=[];for(let i=0;i<m;i++){const g=i/m*TAU+ry,w=put(p=>kid(p)||has('teen')(p),x+Math.sin(g),z+Math.cos(g),g+Math.PI);if(w)L.push(w);}if(!L.length)return null;const[gx,gz]=off(x,z,ry,-2.3,.4),pa=put(grown,gx,gz,ry,{prop:'cup'});let t=0;return dt=>{if((t-=dt)>0)return;t=2+R()*2.4;for(const w of L)w.anim=pickOf(['jump','jump','laugh','cheer','dance','clap']);if(pa){pa.anim=pickOf(['wave','idle','laugh','photo']);pa.look=face(pa,x,z);}};},
    // a photo: one takes it, the others pose
    photo(a,s,put){const{x,z,ry}=a,c=put(['tourist','cust04','cust05','pinkhair','officelady','hijabstudent'],...off(x,z,ry,1.25,0),ry+Math.PI,{anim:'photo'});if(!c)return null;const m=1+(R()*2|0),L=[];for(let i=0;i<m;i++){const[wx,wz]=off(x,z,ry,-.9,(i-(m-1)/2)*.75),w=put(p=>grown(p)||kid(p)||has('old')(p),wx,wz,ry);if(w)L.push(w);}if(!L.length)return null;let t=0;return dt=>{if((t-=dt)>0)return;t=3+R()*2.5;const sh=chance(.72);c.anim=sh?'photo':'laugh';for(const w of L)w.anim=sh?pickOf(['cheer','wave','hipHands','laugh','shrug']):pickOf(['laugh','clap']);};},
    chat(a,s,put){const{x,z,ry}=a,m=chance(.35)?3:2;for(let i=0;i<m;i++){const g=i/m*TAU+ry,r=m>2?.72:.55;put(p=>plain(p)||has('stroller','cane')(p)||p.wheel,x+Math.sin(g)*r,z+Math.cos(g)*r,g+Math.PI,{prop:chance(.45)?pickOf(['cup','cup','bag','icecream']):undefined});}return s.who.length>1?talk(s.who):null;}};
  function start(a){const s={a,who:[],tick:null},put=(want,x,z,ry,o={},r=.3)=>{if(o.seat?kept(x,z):!free(x,z,r)||busy(x,z))return null;if(!clear(x,z,.62)||hyp(x-P.x,z-P.z)<1.3)return null;const w=person(cast(x,z,want,s.who.map(q=>q.who)),x,z,ry,o);if(w){w.sc=s;s.who.push(w);}return w;};
    let k=a.kind;const near=(kind,r)=>[...scenes].some(q=>q.kind===kind&&hyp(q.a.x-a.x,q.a.z-a.z)<r);if(k==='wide')k=!near('busker',80)&&chance(.6)?'busker':!near('dance',60)&&chance(.4)?'dance':!near('splash',45)&&chance(.4)?'splash':chance(.45)?'photo':'chat';else if(k==='side')k=chance(.32)?'photo':'chat';
    s.kind=k;s.tick=SCENE[k](a,s,put);if(!s.tick)return undo(s);a.busy=true;s.life=70+R()*110;scenes.add(s);return s;}

  // ---- people on their way
  // Which sideways offsets of a piece of the way are free of tables, stalls, plants and walls? Found out once, when somebody first wants to go there.
  let ways=new Map();const LAT=[0,.35,-.35,.7,-.7,1.1,-1.1];
  function lanesOf(a,b){const k=a*8192+b;let o=ways.get(k);if(o)return o;o=[];const A=n[a],B=n[b],dx=B[0]-A[0],dz=B[1]-A[1],l=hyp(dx,dz)||1,m=Math.max(2,Math.ceil(l/.3));for(const s of LAT){const ox=-dz/l*s,oz=dx/l*s;let ok=true;for(let i=0;i<=m&&ok;i++){const x=A[0]+dx*i/m+ox,z=A[1]+dz*i/m+oz;ok=nav.walkDist(x,z)>.28&&!nav.near(x,z).some(q=>hyp(x-q.x,z-q.z)<q.r+.27);}if(ok)o.push(s);}ways.set(k,o);return o;}
  const fits=(w,e,from=w.to)=>e[1]||lanesOf(from,e[0]).length>0;
  // somebody who gets no further looks for a way around the tables and plants within a few steps (quarter-metre squares, shortest way)
  const GN=33,gm=new Int8Array(GN*GN),gf=new Int16Array(GN*GN),gq=new Int16Array(GN*GN);
  function detour(x,z,tx,tz){const d=hyp(tx-x,tz-z);if(d>3.2){tx=x+(tx-x)*3.2/d;tz=z+(tz-z)*3.2/d;}const c=.25,x0=(x+tx)/2-c*16,z0=(z+tz)/2-c*16,id=(a,b)=>clamp(Math.round((b-z0)/c),0,GN-1)*GN+clamp(Math.round((a-x0)/c),0,GN-1),s=id(x,z),t=id(tx,tz);gm.fill(-1);const ok=i=>{if(gm[i]<0){const a=x0+(i%GN)*c,b=z0+(i/GN|0)*c;gm[i]=nav.walkDist(a,b)>.26&&!isRoad(a,b)&&!nav.near(a,b).some(q=>hyp(a-q.x,b-q.z)<q.r+.25)?1:0;}return gm[i];};
    gf.fill(-1);gf[s]=s;let h=0,e=0,best=-1,bs=9e9;gq[e++]=s;const tc=t%GN,tr=t/GN|0;while(h<e){const i=gq[h++],cx=i%GN,cz=i/GN|0,q=hyp(cx-tc,cz-tr);if(q<bs){bs=q;best=i;if(i===t)break;}for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=cx+a,Z=cz+b,j=Z*GN+X;if(X<0||Z<0||X>=GN||Z>=GN||gf[j]>=0||!ok(j)||(a&&b&&(!ok(cz*GN+X)||!ok(Z*GN+cx))))continue;gf[j]=i;gq[e++]=j;}}
    if(best<0||bs>3||best===s)return null;const o=[];for(let i=best;i!==s;i=gf[i])o.push([x0+(i%GN)*c,z0+(i/GN|0)*c]);return o.reverse().filter((q,i,l)=>i%2||i===l.length-1);}
  // a place to begin: somewhere the ways lead on, not a corner behind a stall
  const opens=(k,m=3,seen=new Set([k]))=>{let c=0;for(const e of adj[k])if(!seen.has(e[0])&&(e[1]||lanesOf(k,e[0]).length)){seen.add(e[0]);c++;if(m>1)c+=opens(e[0],m-1,seen);}return c;};api.lanesOf=lanesOf;api.nodes=n;
  function lane(w){const o=lanesOf(w.from,w.to);w.lat=o.length?o.reduce((b,s)=>Math.abs(s-w.side)<Math.abs(b-w.side)?s:b):0;}
  function pick(w){const o=adj[w.to].filter(e=>e[0]!==w.from),f=o.filter(e=>fits(w,e)),l=f.length?f:adj[w.to].filter(e=>e[0]===w.from).concat(w.inRoad?o:[]);if(!l.length)return adj[w.to][0];if((w.inRoad||w.cr)&&l.length>1){const a=n[w.from],b=n[w.to],ax=b[0]-a[0],az=b[1]-a[1],al=hyp(ax,az)||1;let best=l[0],bs=-9;for(const e of l){const c=n[e[0]],cx=c[0]-b[0],cz=c[1]-b[1],s=(ax*cx+az*cz)/al/(hyp(cx,cz)||1)+(isRoad(c[0],c[1])?0:.6);if(s>bs){bs=s;best=e;}}return best;}return l[R()*l.length|0];}
  let dogs=0;
  function walker(first){const L=nodesNear(P.x,P.z,first?5:26,62).filter(k=>!isRoad(...n[k])&&(first||!seen(...n[k])||hyp(n[k][0]-P.x,n[k][1]-P.z)>44));if(!L.length)return;const V=first&&chance(.7)?L.filter(k=>seen(...n[k])&&hyp(n[k][0]-P.x,n[k][1]-P.z)<38):[],k=pickOf(V.length?V:L),[x,z]=n[k];if(!clear(x,z,2.2)||opens(k)<4)return;
    const t=R(),go={fix:false,side:(R()-.5)*1.1};let w=null,mate=null;const at=(want,v,o={})=>person(cast(x,z,want),x,z,0,{...go,v,...o}),with_=(want,o={})=>w&&person(cast(x,z,want,[w.who]),x+.6,z,0,{...go,...o});
    if(t<.09)w=at(['runner','cust08','skater'],2.9+R()*.6,{jog:true});
    else if(t<.17)w=at(['strollerdad'],1.15);
    else if(t<.22)w=at(p=>p.wheel,1.25);
    else if(t<.29)w=at(has('cane'),.72);
    else if(t<.40&&dogs<2&&detail>1&&G.animals?.walkDog){w=at(['bigpuffer','cust08','cust02','gardener','musicfan'],1.15,{anim:'leash',prop:'none'});if(w){dogs++;const q=w,d=G.animals.walkDog({get x(){return q.x;},get y(){return q.y;},get z(){return q.z;},get ry(){return q.ry;},get sp(){return q.vs;}},{breed:pickOf(['mutt','fluffy']),seed:R()*99|0,side:-1,hand:{getWorldPosition:v=>v.set(0,-.085,0).applyMatrix4(q.h.bone('wristR'))}});w.dog={remove(){dogs--;d.remove();}};}}
    else if(t<.52){w=at(['turbandad','cust09','pregnant','sariauntie','cust02'],.95);mate=with_(has('child'),{prop:chance(.5)?pickOf(['balloon','icecream']):undefined});}
    else if(t<.72){w=at(grown,1.1+R()*.2,{prop:chance(.3)?'cup':undefined});mate=with_(grown,{prop:chance(.3)?pickOf(['cup','bag','icecream']):undefined});}
    else w=at(plain,1.1+R()*.5,{prop:pickOf([undefined,undefined,'cup','cup','bag','bag','phone','icecream'])});
    if(!w)return;w.from=k;w.to=k;const e=pick(w);w.to=e[0];w.cr=e[1];lane(w);const b=n[w.to];w.ry=Math.atan2(b[0]-x,b[1]-z);if(mate){mate.lead=w;w.mate=mate;mate.ry=w.ry;mate.gap=mate.h.height<1.4?.55:.72;if(Math.abs(w.side)<.3)w.side=.3;mate.lr=w.side>0?-1:1;}}
  api.setQuality=d=>{detail=d;api.max=[12,18,26,36,46,54][d]??40;};api.setQuality(4);
  api.waveBack=()=>{for(const w of all){const d=hyp(w.x-P.x,w.z-P.z);if(d<11&&R()<.8)w.wave=1.4+R();}};
  const drop=w=>{const pd=hyp(w.x-P.x,w.z-P.z);return pd>82||(pd>56&&!seen(w.x,w.z));};

  function follow(w,dt){const l=w.lead,g=w.gap*w.lr,tx=l.x+Math.cos(l.ry)*g-Math.sin(l.ry)*.05,tz=l.z-Math.sin(l.ry)*g-Math.cos(l.ry)*.05,dx=tx-w.x,dz=tz-w.z,d=hyp(dx,dz);if(d>9){w.x=tx;w.z=tz;}const want=d<.12&&l.sp<.1?0:clamp(l.sp+(dx*Math.sin(l.ry)+dz*Math.cos(l.ry))*1.6,0,l.v*1.9);w.sp=lerp(w.sp,want,1-Math.exp(-dt*7));const h=d>.9?Math.atan2(dx,dz):l.ry+clamp((dx*Math.cos(l.ry)-dz*Math.sin(l.ry))*1.2,-.7,.7);if(w.sp>.1)w.ry+=angDiff(w.ry,h)*Math.min(1,dt*6);
    const q={x:w.x+Math.sin(w.ry)*w.sp*dt,z:w.z+Math.cos(w.ry)*w.sp*dt};if(d<1.2){const c=Math.min(1,.45*dt/(d||1));q.x+=dx*c;q.z+=dz*c;}for(const o of all){const ex=q.x-o.x,ez=q.z-o.z,r=o===l?.46:.5;if(o===w||Math.abs(ex)>r||Math.abs(ez)>r)continue;const e=hyp(ex,ez);if(e<r){const c=(r-e)/(e||1)*Math.min(1,dt*4);q.x+=(e?ex:.1)*c;q.z+=(e?ez:0)*c;}}nav.push(q,.22,.1);w.vs=lerp(w.vs,hyp(q.x-w.x,q.z-w.z)/Math.max(dt,.001),1-Math.exp(-dt*9));w.x=q.x;w.z=q.z;w.y=lerp(w.y,nav.groundY(w.x,w.z),1-Math.exp(-dt*14));if((w.tt=(w.tt||0)-dt)<0){w.tt=2.5+R()*4;w.say=R()*3|0;}l.lookAt=w.say===1?w:null;}
  function walk(w,dt,pd){const[a,b]=[n[w.from],n[w.to]],l=hyp(b[0]-a[0],b[1]-a[1])||1,ox=-(b[1]-a[1])/l*w.lat,oz=(b[0]-a[0])/l*w.lat,tx=b[0]+ox,tz=b[1]+oz,dx=tx-w.x,dz=tz-w.z,d=hyp(dx,dz);let want=w.v;const al=((w.x-a[0]-ox)*(b[0]-a[0])+(w.z-a[1]-oz)*(b[1]-a[1]))/l,q0=clamp((al+1.1)/l,0,1),hx=a[0]+ox+(b[0]-a[0])*q0-w.x,hz=a[1]+oz+(b[1]-a[1])*q0-w.z;let h=hyp(hx,hz)>.12?Math.atan2(hx,hz):Math.atan2(dx,dz);
    if(w.path){let q=w.path[0];while(q&&hyp(q[0]-w.x,q[1]-w.z)<.22){w.path.shift();q=w.path[0];w.bt=0;}if(!q){w.path=null;w.bd=9e9;}else{h=Math.atan2(q[0]-w.x,q[1]-w.z);want=Math.min(want,.95);}}
    // Wait for the signal on the sidewalk only. Whoever is already in the street finishes crossing, and hurries when the hand shows.
    // Most crosswalk paths begin a step past the curb, so look one step ahead and use the crossing of the next piece of the way too.
    if(!w.nx)w.nx=pick(w);const cr=w.cr||w.nx[1],go=!cr||!traffic||traffic.canWalk(cr);w.inRoad=isRoad(w.x,w.z);if(w.inRoad&&cr)w.on=true;w.waits=false;
    if(!w.inRoad&&!go){const a=d>.05?Math.atan2(dx,dz):w.ry;for(const q of[.5,1])if(isRoad(w.x+Math.sin(a)*q,w.z+Math.cos(a)*q)||isRoad(w.x+Math.sin(w.ry)*q,w.z+Math.cos(w.ry)*q)){want=0;w.waits=true;break;}}else if(w.inRoad&&w.on&&!go)want=Math.max(want,w.hurry||(w.hurry=2.5+R()*.8));
    if(w.wave>0||w.actT>0){if(!w.inRoad)want=0;w.actT-=dt;}if(w.mate&&!w.inRoad&&hyp(w.mate.x-w.x,w.mate.z-w.z)>2.6)want*=.35;
    // step around the player and each other
    for(const o of all)if(o!==w&&o!==w.mate){const ex=o.x-w.x,ez=o.z-w.z;if(Math.abs(ex)>1.4||Math.abs(ez)>1.4)continue;const e=hyp(ex,ez),r=o.fix?1.4:1.1;if(e<r&&e>.01){const f=(ex*Math.sin(w.ry)+ez*Math.cos(w.ry))/e;if(f>.3)h+=(o.fix?1:.7)*(1.4-e)*1.3*(ex*Math.cos(w.ry)-ez*Math.sin(w.ry)>0?-1:1);if(e<1){w.x-=ex/e*(1-e)*dt*1.2;w.z-=ez/e*(1-e)*dt*1.2;}}}
    if(pd<1.5){const ex=P.x-w.x,ez=P.z-w.z,f=(ex*Math.sin(w.ry)+ez*Math.cos(w.ry))/(pd||1);if(f>.2)h+=.9*(ex*Math.cos(w.ry)-ez*Math.sin(w.ry)>0?-1:1);}
    if(want<.3){w.bd=9e9;w.bt=0;}else if(d<(w.bd??9e9)-.12){w.bd=d;w.bt=0;}else if((w.bt=(w.bt||0)+dt)>.9&&!w.path&&!w.inRoad){w.path=detour(w.x,w.z,tx,tz);w.bt=0;if(!w.path)w.stuck=9;}else if(w.bt>2.4){w.path=null;w.stuck=9;}
    if((d<.6&&!w.waits)||w.stuck>2.5){const p=w.to;let e=w.nx||pick(w);if(w.stuck>2.5){w.trap=(w.trap||0)+1;w.path=null;if(w.trap>3&&!w.dog&&!w.jog){w.actT=9+R()*9;w.act=w.prop&&w.prop!=='phone'?'lookUp':'phone';}if(adj[w.from].length)e=[w.from,w.cr];w.stuck=0;}else w.trap=0;w.from=p;w.to=e[0];w.cr=e[1];w.on=w.inRoad;w.bd=9e9;w.bt=0;lane(w);w.nx=pick(w);if(!w.cr&&!w.inRoad&&!w.jog&&!w.dog&&R()<.05&&!kept(w.x,w.z)){w.actT=2+R()*4;w.act=w.mate?pickOf(['point','laugh','chat']):pickOf(w.prop==='cup'?['cup','cup','lookUp']:w.prop?['idle','lookUp']:['phone','photo','lookUp','think','point']);}}
    w.sp=lerp(w.sp,want,1-Math.exp(-dt*5));if(w.wave>0&&!w.inRoad)h=face(w,P.x,P.z);if(want>0||w.wave>0)w.ry+=angDiff(w.ry,h)*Math.min(1,dt*6);
    const q={x:w.x+Math.sin(w.ry)*w.sp*dt,z:w.z+Math.cos(w.ry)*w.sp*dt};nav.push(q,.24,.1);w.vs=lerp(w.vs??w.sp,hyp(q.x-w.x,q.z-w.z)/Math.max(dt,.001),1-Math.exp(-dt*9));if(want>0&&hyp(q.x-w.x,q.z-w.z)<want*dt*.35)w.stuck+=dt;else w.stuck=Math.max(0,w.stuck-dt);w.x=q.x;w.z=q.z;w.y=lerp(w.y,nav.groundY(w.x,w.z),1-Math.exp(-dt*14));}

  api.update=(dt,camera)=>{if(!C){C=ctx.crowd||G.crowd||null;if(!C)return;api.ready=true;}wT+=dt;if(!anchored&&(G.mods?.street?.seats?.length||wT>6)){findAnchors();ways=new Map();for(const w of all)if(!w.fix&&!w.lead)lane(w);api.fresh=2;}const first=wT<2||api.fresh>0;if(api.fresh>0)api.fresh-=dt;
    // keep the street full: about half the people walk
    if((sT-=dt)<0){sT=first?.04:.22;let busy=0;for(const w of all)if(w.fix)busy++;const room=api.max-all.length;if(room>0){if(anchored&&busy<api.max*(first?.7:.62)){const L=anchorsNear(P.x,P.z,first?34:58).filter(a=>{const d=hyp(a.x-P.x,a.z-P.z);return d>2.6&&(first||d>40||!seen(a.x,a.z)&&d>7);});if(L.length){let b=null,bs=1e9;for(const a of L){let s=hyp(a.x-P.x,a.z-P.z)*(first?1.5:.5)+R()*12-(first?(seen(a.x,a.z)?16:0)+(a.kind==='wide'?14:0):0);for(const q of scenes)if(q.a.kind===a.kind)s+=3+Math.max(0,20-hyp(q.a.x-a.x,q.a.z-a.z))*.6;if(s<bs){bs=s;b=a;}}if(!start(b))b.rest=wT+30;}}if(all.length-busy<api.max*.46)walker(first);}}
    for(const s of scenes){const{x,z}=s.a,d=hyp(x-P.x,z-P.z);if(d>70||(d>50&&!seen(x,z))||(all.length>api.max+3&&!seen(x,z))||((s.life-=dt)<0&&d>16&&!seen(x,z))){end(s);continue;}s.tick(dt);}
    for(const w of all.slice()){if(w.h.gone)continue;const pd=hyp(w.x-P.x,w.z-P.z);let look=w.look,anim=w.anim;
      if(w.fix);
      else if(w.lead){follow(w,dt);if(w.say===0){look=face(w,w.lead.x,w.lead.z);if(!w.prop)anim='chat';}}
      else{if(w.from<0||drop(w)||(w.trap>1&&!seen(w.x,w.z)&&pd>6)||all.length>api.max+3&&!seen(w.x,w.z)){const m=w.mate;w.mate=null;if(m)api.remove(m);api.remove(w);continue;}walk(w,dt,pd);if(w.actT>0&&w.sp<.3)anim=w.act;if(w.lookAt){look=face(w,w.lookAt.x,w.lookAt.z);if(!w.prop&&w.actT<=0)anim='chat';}}
      if(w.wave>0){w.wave-=dt;if(!/^sit|guitar|leash/.test(anim))anim='wave';look=face(w,P.x,P.z);}
      else if(pd<(w.fix?3.2:6)&&look==null){const f=face(w,P.x,P.z);if(Math.abs(angDiff(w.ry,f))<1.6)look=f;}
      const cd=hyp(w.x-camera.position.x,w.z-camera.position.z);w.h.set({x:w.x,y:w.y,z:w.z,yaw:w.ry,anim,speed:w.fix?0:w.vs,prop:w.prop,visible:cd>.75});if(w.seat)w.h.seat=w.seat;w.h.look(look);if(cd<34)blobAt(w.x,w.y,w.z,.75);}};
  // begin again around a new place (after a taxi ride or a loaded game)
  api.restart=()=>{for(const s of[...scenes])end(s);for(const w of all.slice())if(all.includes(w))api.remove(w);api.fresh=2;};
  return api;}
