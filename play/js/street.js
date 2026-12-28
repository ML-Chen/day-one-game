// The living street: trees, shop fronts, stalls, tables, string lights, petals, steam, water, boats.
// data/street.json (made by tools/play_street.py) says where everything stands; street-kit.js builds the shapes; street-art.js draws the pictures.
// Nearly everything is drawn in two calls: one batch of solid things, one batch of leaves and flowers. Copies far away use simpler shapes and grow in softly.
import * as THREE from 'three';
import {HEAD} from './shade.js';
import {ROOT} from './assets.js';
import {artSheet,leafSheet,SHOPS,LEAF,rng} from './street-art.js';
import * as K from './street-kit.js';
import * as F from './street-fun.js';
import {createFinds} from './street-finds.js';
const TAU=Math.PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,wait=()=>new Promise(r=>setTimeout(r,0));
const UP=V(0,1,0),H=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);};

const VPARS=`attribute vec4 aX;varying float vG;uniform vec3 uEye,uSw;uniform vec4 uHit[3];
#include <batching_pars_vertex>
`;
const VERT=`
#ifdef USE_BATCHING
 {float bi=getIndirectIndex(gl_DrawID);mat4 bm=getBatchingMatrix(bi);vec3 bo=bm[3].xyz;int cw=textureSize(batchingColorTexture,0).x,ci=int(bi);vec4 bc=texelFetch(batchingColorTexture,ivec2(ci%cw,ci/cw),0);
 float cl=floor(aX.z*8.+.5),ph=bo.x*.7+bo.z*.9;vec3 q=transformed;
 if(cl==2.){float f=sin(uTime*2.6+ph+q.x*2.3)*.6+sin(uTime*4.3+q.x*4.1+q.y*3.)*.4;q.z+=f*aX.y*.45;q.y+=abs(f)*aX.y*.05;}
 else if(cl==3.)q.y+=sin(uTime*1.3+ph)*aX.y;
 else if(cl==4.||cl==5.){if(cl==5.)q.y+=sin(uTime*1.9+floor((atan(q.z,q.x)+3.14159)/.785398)*2.4)*.16;float a=uTime*aX.y*6.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));q.xz=r*q.xz;objectNormal.xz=r*objectNormal.xz;}
 else if(cl==6.){float top=aX.y*4.,A=sin(uTime*2.27+ph+(top>2.2?sign(q.x)*.8:q.x*5.))*(.05+uSw.z*step(distance(bo.xz,uSw.xy),1.));for(int i=0;i<3;i++){vec4 h=uHit[i];if(h.w>0.)A+=h.w*smoothstep(1.6,0.,distance((bm*vec4(q,1.)).xz,h.xy))*sin(h.z*9.)*exp(-h.z*1.6)*.55;}float l=max(top-q.y,0.);q.z+=sin(A)*l;q.y+=(1.-cos(A))*l;}
 q*=1.-smoothstep(bc.a*.84,bc.a,distance(bo.xz,uEye.xz));
 w=bm*vec4(q,1.);vN=mat3(bm)*objectNormal;vC=color*mix(vec3(1.),bc.rgb,aX.w);
 if(cl==1.){float g=sin(uTime*.9+w.x*.13+w.z*.09)+.6*sin(uTime*1.9+w.x*.31-w.z*.23),k=aX.y*(1.+max(w.y-1.5,0.)*.35);w.x+=g*.055*k;w.z+=g*.03*k;float f=sin(uTime*4.6+w.x*3.1+w.y*4.7);w.y+=f*.018*aX.y;w.x+=f*.012*aX.y;}
 for(int i=0;i<3;i++){vec4 h=uHit[i];if(h.w>0.){float d=distance(w.xz,h.xy),s=h.w*smoothstep(3.2,0.,d)*sin(h.z*13.-d*2.)*exp(-h.z*2.4)*min(1.,max(w.y-bo.y,0.)*.8)*(cl==6.||cl==4.||cl==5.?0.:max(aX.y,.12));w.x+=s*.22;w.y+=s*.10;}}
 }
#endif
 vG=aX.x;`;

export function createStreet({scene,nav,mat,glowMat,P,U,G=null,on=null}){
  const S={trees:[],tables:[],plants:[],posts:[],catSpots:[],seats:[],spots:[],lamps:[],setQuality(l){level=clamp(Math.round(l),0,5);},tap:(...a)=>go.tap?.(...a)||null,ride:(...a)=>go.ride?.(...a)||null,shake:(...a)=>go.shake?.(...a),update(dt,p){go.update?.(dt,p&&p.x!==undefined?p:P);}},go={};   // go: filled when everything is built; callers may keep these functions from the start
  let level=4;const emit=(kind,x,z,note)=>{const d={kind,x,z,note};on&&on(d);window.dispatchEvent(new CustomEvent('street',{detail:d}));};
  S.ready=(async()=>{
  const {addObst,bldDist,walkDist,isRoad}=nav;const D=await(await fetch(new URL('data/street.json',ROOT))).json();await wait();
  const art=artSheet();await wait();const leaves=leafSheet();await wait();
  const uEye={value:V()},uSw={value:V()},uHit={value:[new THREE.Vector4(),new THREE.Vector4(),new THREE.Vector4()]};
  const own=o=>{const m=mat({...o,vert:VERT,vpars:VPARS});if(!m.vertexShader.includes('batching_pars_vertex'))m.vertexShader=m.vertexShader.replace('void main(){',VPARS+'void main(){');m.extensions.multiDraw=true;m.uniforms.uEye=uEye;m.uniforms.uSw=uSw;m.uniforms.uHit=uHit;return m;};
  const CLEAR=`{vec3 c2=uEye+vec3(0.,1.05,0.)-cameraPosition,p2=vP-cameraPosition;float L2=length(c2);if(L2<9.){vec3 d2=c2/max(L2,.01);float t2=dot(p2,d2);if(t2<L2-.45){float r2=length(p2-d2*t2);if(ign(gl_FragCoord.xy)>smoothstep(.35,1.15,r2))discard;}}}`;
  S.fade={uniforms:{uEye},pars:'uniform vec3 uEye;',frag:CLEAR};   // for other modules: what stands between the camera and the player turns see-through
  const mSolid=own({vertexColors:true,map:art,double:true,spec:.05,shine:20,pars:'varying float vG;uniform vec3 uEye;',frag:`${CLEAR}em+=a*vG*(1.15+uNight*2.2);`});
  const mLeaf=own({vertexColors:true,map:leaves,double:true,leaf:true,cut:.42,spec:.02,pars:'varying float vG;uniform vec3 uEye;',frag:`${CLEAR}{float gr=smoothstep(.02,.14,t.g-max(t.r,t.b));a=mix(a,t.rgb*t.rgb*(dot(vC,vec3(.34))*.8+.25),gr);em+=a*vG*(1.-gr)*(1.-uNight*.4);}`});

  // ---------- kinds: shapes at two to four levels of detail ----------
  const kinds={},solids=[],leafs=[];
  const kind=(name,{R,at=[24,70],blob=0,make,n=3,cast=null})=>{const L=[];for(let l=0;l<n;l++){const g=make(l),o=g.o?.done()||null,f=g.l?.done()||null;L.push({o:o?solids.push(o)-1:-1,l:f?leafs.push(f)-1:-1});}kinds[name]={name,R,at,L,blob,cast};};
  for(let k=0;k<K.TREES;k++){kind('tree'+k,{R:240,at:[11,30,78],n:4,make:l=>K.tree(k,l),blob:1.1,cast:'tree'});await wait();}
  for(let v=0;v<3;v++){kind('pit'+v,{R:50,at:[15,30],n:2,make:l=>{const o=new K.PM(),q=new K.PM();K.pit(o,q,v*2,l);return{o,l:q};}});kind('fall'+v,{R:60,at:[99],n:1,make:()=>{const l=new K.PM();F.petals(l,v*7+3,LEAF.petals);return{l};}});}
  for(let i=0;i<SHOPS.length;i++){for(const v of[0,1])kind(`shop${i}_${v}`,{R:210,at:[7,15,58],n:4,make:l=>K.shop(i,v,l),cast:'awning'});await wait();}
  kind('shopT',{R:210,at:[9,24,70],n:4,make:l=>K.shop('T',0,l),cast:'awning'});
  for(let v=0;v<6;v++)kind('cafe'+v,{R:95,at:[10,25],make:l=>K.cafe(v,l),blob:1,cast:v===2||v>3?'table':'umbrella'});
  for(let v=0;v<5;v++)kind('pot'+v,{R:62,at:[12],n:2,make:l=>K.pot(v,l),blob:.42});
  for(let v=0;v<4;v++)kind('box'+v,{R:70,at:[14],n:2,make:l=>K.box(v,l),blob:.75});
  for(let v=0;v<6;v++)kind('bed'+v,{R:105,at:[18],n:2,make:l=>K.bed(v,l),blob:1.5});
  for(let v=0;v<5;v++)kind('stall'+v,{R:125,at:[6,13,36],n:4,make:l=>K.stall(v,l),blob:1.35,cast:'stall'});await wait();
  for(let v=0;v<6;v++)kind('cart'+v,{R:125,at:[14],n:2,make:l=>K.cart(v,l),blob:1.3,cast:'umbrella2'});
  kind('bench',{R:80,at:[15],n:2,make:l=>K.bench(l),blob:1});kind('news',{R:65,at:[15],n:2,make:l=>K.news(l),blob:.8});for(let v=0;v<3;v++){kind('rack'+v,{R:70,at:[14,34],n:3,make:l=>K.rack(v,l),blob:.9});kind('trash'+v,{R:55,at:[13],n:2,make:l=>K.trash(v,l),blob:.4});}
  kind('hydrant',{R:55,at:[12],n:2,make:l=>K.hydrant(0,l),blob:.3});kind('spray',{R:60,at:[14],n:2,make:l=>K.hydrant(1,l),blob:.3});kind('mail',{R:60,at:[20],n:1,make:l=>K.mail(l),blob:.5});
  for(let v=0;v<2;v++)for(let f=0;f<3;f++)kind(`lamp${v}_${f}`,{R:170,at:[12,40],n:3,make:l=>{const g=K.lamp(v,l);if(!v){g.l=new K.PM();for(const s of[-1,1])K.basket(g.l,g.o,s*.55,3.62,0,f*2+(s>0?1:0),l);}return g;},blob:.35});
  for(let v=0;v<8;v++)kind('aboard'+v,{R:60,at:[60],n:1,make:l=>K.aboard(v,l),blob:.5});
  kind('stage',{R:90,at:[90],n:1,make:l=>K.stage(l)});kind('piano',{R:100,at:[100],n:1,make:l=>K.piano(l),blob:1.1});kind('scope',{R:70,at:[70],n:1,make:l=>K.scope(l),blob:.3});kind('board',{R:80,at:[80],n:1,make:l=>K.board(l),blob:1});kind('fountain',{R:140,at:[30],n:2,make:l=>K.fountain(l),blob:2.8});kind('rail',{R:130,at:[20],n:2,make:l=>K.rail(l)});
  kind('carousel',{R:260,at:[24],n:2,make:l=>F.carousel(l),blob:5.2,cast:'roof'});kind('swings',{R:120,at:[25],n:2,make:l=>F.swings(l),blob:.34,blobs:[-.85,.85]});kind('chimes',{R:80,at:[14],n:2,make:l=>F.chimes(l),blob:1});kind('balloons',{R:140,at:[14,45],n:3,make:l=>F.balloons(l),blob:.7});kind('stack',{R:90,at:[14],n:2,make:l=>F.stack(l),blob:.6});await wait();
  for(let v=0;v<3;v++)kind('boat'+v,{R:280,at:[40],n:2,make:l=>F.sailboat(v,l,0)});kind('boat9',{R:280,at:[40],n:2,make:l=>F.tug(l)});
  for(let v=0;v<6;v++)kind('sill'+v,{R:90,at:[15],n:2,make:l=>K.sill(v,l)});kind('escape',{R:115,at:[24],n:2,make:l=>K.escape(l)});kind('ladder',{R:115,at:[20],n:2,make:l=>K.ladder(l)});for(let v=0;v<3;v++)kind('ivy'+v,{R:95,at:[26],n:2,make:l=>K.ivy(v,l)});
  for(let v=0;v<2;v++)kind('wash'+v,{R:110,at:[110],n:1,make:()=>K.laundry(v)});
  kind('bunt',{R:110,at:[110],n:1,make:()=>{const o=new K.PM(),c=[0xe2453a,0xf4c230,0x2f8fd0,0x4aa653,0xf08fb0,0xfff3d2];o.cls=K.CLOTH;for(let i=0;i<8;i++){const x=(i-3.5)*.3,k=c[i%6];o.sway=0;const a=V(x-.12,0,0),b=V(x+.12,0,0);const n=o.p.length/3;o.tri4(k,V(x-.02,-.32,0),V(x+.02,-.32,0),b,a);for(let j=n;j<n+2;j++)o.x[j*4+1]=.22;}return{o};}});
  kind('lantern',{R:110,at:[30],n:2,make:l=>{const o=new K.PM();o.cls=K.BOB;o.sway=.03;o.tint=1;o.glow=.34;o.sph(0xffffff,0,-.34,0,.24,.25,.24,l?8:14,l?5:9);o.glow=0;o.tint=0;o.cyl(0x7a5a30,0,-.12,0,.09,.05,8);o.cyl(0x7a5a30,0,-.62,0,.09,.05,8);o.box(0xe8b23a,0,-.84,0,.03,.22,.03);return{o};}});
  await wait();
  // ---------- the two batches ----------
  const batch=(gs,m,cap)=>{let v=0,i=0;for(const g of gs){v+=g.attributes.position.count;i+=g.index.count;}const b=new THREE.BatchedMesh(cap,v,i,m);b.frustumCulled=false;b.sortObjects=true;b.ids=gs.map(g=>b.addGeometry(g));b.free=[];b.name='street';scene.add(b);b.matrixAutoUpdate=false;return b;};
  const B=batch(solids,mSolid,2200),L=batch(leafs,mLeaf,1700);const triO=solids.map(g=>g.index.count/3),triL=leafs.map(g=>g.index.count/3);
  S.stats={solidShapes:solids.length,leafShapes:leafs.length,vertices:[...solids,...leafs].reduce((t,g)=>t+g.attributes.position.count,0)};
  const slot=(b,gid)=>{let id=b.free.pop();if(id===undefined){if(b.instanceCount>=b.maxInstanceCount)return -1;id=b.addInstance(b.ids[gid]);}else{b.setGeometryIdAt(id,b.ids[gid]);b.setVisibleAt(id,true);}return id;},drop=(b,id)=>{b.setVisibleAt(id,false);b.free.push(id);};
  {const c=new THREE.Color(1,1,1);const id=slot(B,0);B.setColorAt(id,c);drop(B,id);const j=slot(L,0);L.setColorAt(j,c);drop(L,j);}
  const paint=(b,id,c,R)=>{const a=b._colorsTexture.image.data,i=id*4;a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2];a[i+3]=R;b._colorsTexture.needsUpdate=true;};
  // ---------- everything that stands somewhere ----------
  const CS=32,cells=new Map(),items=[];const q=new THREE.Quaternion(),pos=V(),scl=V();
  const put=(k,x,y,z,ry=0,sx=1,sy=sx,sz=sx,tint=null,extra=null)=>{const kd=kinds[k];if(!kd)return null;const o={k:kd,x,y,z,ry,s:sx,m:new THREE.Matrix4().compose(pos.set(x,y,z),extra?.q||q.setFromAxisAngle(UP,ry),scl.set(sx,sy,sz)),c:tint||[1,1,1],lod:-1,o:-1,l:-1,seen:-9,h:H(x,z)};items.push(o);const key=Math.floor(x/CS)*4096+Math.floor(z/CS);let c=cells.get(key);if(!c)cells.set(key,c=[]);c.push(o);return o;};
  const vary=(r,k=.12)=>{const a=1+(r()-.5)*k*2;return[a*(1+(r()-.5)*k),a,a*(1+(r()-.5)*k)];},solid=(x,z,r,h)=>addObst(x,z,r,h);
  const loc=(o,x,z)=>[o[0]+Math.cos(o[3])*x+Math.sin(o[3])*z,o[2]-Math.sin(o[3])*x+Math.cos(o[3])*z];
  for(const t of D.tree||[]){const[x,y,z,ry,s,[k,sd]]=t,r=rng(sd+1),c=K.treeTint(k,r);put('tree'+k,x,y,z,ry,s*lerp(.94,1.06,r()),s*lerp(.94,1.08,r()),s,[c.r,c.g,c.b]);put('pit'+(sd%3),x,y,z,ry);if(k>2)put('fall'+(sd%3),x,y,z,ry);solid(x,z,.34);S.trees.push({x,z,h:1.9*s,r:.13*s,bloom:k>2});if(k>2)S.lamps.push([x,z,.8]);}
  for(const p of D.shop||[]){const[x,y,z,ry,s,[t,sd,sy]]=p,r=rng(sd+3);put(`shop${t}_${sd%2}`,x,y,z,ry,s,sy,1,vary(r,.14));for(let i=0;i<=s*6/.75;i++){const[a,b]=loc(p,-s*3+i*.75,.02);solid(a,b,.46);}const bl=loc(p,(t%2?1:-1)*2.12*s,.9);S.spots.push({kind:'shop',trade:SHOPS[t].id,x:bl[0],z:bl[1],ry:ry+Math.PI});}
  for(const p of D.thrift||[]){const[x,y,z,ry]=p;put('shopT',x,.15,z,ry,1.2,1.1,1,null);for(let i=0;i<10;i++){const u=-3.5+i*.78;if(Math.abs(u)<1)continue;const[a,b]=loc(p,u,.02);solid(a,b,.46);}const a=loc(p,0,1.1);S.spots.push({kind:'thrift',x:a[0],z:a[1],ry:ry+Math.PI});const c=loc(p,2.3,.3);S.catSpots.push({x:c[0],y:.9,z:c[1],ry});}
  for(const p of D.cafe||[]){const[x,y,z,ry,s,sd]=p,v=sd<6?sd:sd%4;const um=[[.95,.24,.2],[.13,.52,.36],[.98,.72,.16],[.16,.42,.72],[.93,.42,.6]][sd%5];put('cafe'+v,x,y,z,ry,1,1,1,um);solid(x,z,.42);S.tables.push({x,z});for(const[a,b,f]of K.CAFE_SEATS){const[u,w]=loc(p,a,b);S.seats.push({x:u,z:w,ry:ry+f,y:y+K.SEAT});solid(u,w,.2,.5);}}
  for(const p of D.pot||[]){const[x,y,z,ry,s,sd]=p,k=.9+.3*H(x,z);put('pot'+sd%5,x,y,z,ry,k,k,k,vary(rng(sd)));solid(x,z,.3,.5);S.plants.push({x,y:y+.7,z,r:.35});}
  for(const p of D.box||[]){const[x,y,z,ry,s,sd]=p;put('box'+sd%4,x,y,z,ry);for(const u of[-.4,.4]){const[a,b]=loc(p,u,0);solid(a,b,.27,.5);}S.plants.push({x,y:y+.7,z,r:.6});}
  for(const p of D.bed||[]){const[x,y,z,ry,s,sd]=p;put('bed'+sd%6,x,y,z,ry);solid(x,z,1.22,.5);S.plants.push({x,y:y+.9,z,r:1});}
  for(const p of D.stall||[]){const[x,y,z,ry,s,v]=p;put('stall'+v%5,x,y,z,ry,s||1);for(const u of[-.6,0,.6]){const[a,b]=loc(p,u*s,0);solid(a,b,.5*s);}const[a,b]=loc(p,0,1.3);S.spots.push({kind:'stall',trade:['fruit','flowers','books','toys','bakery'][v%5],x:a,z:b,ry:ry+Math.PI});}
  const steams=[];for(const p of D.cart||[]){const[x,y,z,ry,s,v]=p;put('cart'+v%6,x,y,z,ry,1,1,1,[[.95,.24,.2],[.16,.45,.72],[.98,.72,.16],[.93,.42,.6]][(v+Math.floor(x))&3]);for(const u of[-.6,0,.6]){const[a,b]=loc(p,u,0);solid(a,b,.5);}const[a,b]=loc(p,0,1.3);S.spots.push({kind:'cart',trade:K.CARTS[v%6][0],x:a,z:b,ry:ry+Math.PI});if(K.CARTS[v%6][0]!=='ices'){const[c,d]=loc(p,-.55,-.1);steams.push([c,y+1.5,d,.16,.7]);}}
  for(const p of D.bench||[]){const[x,y,z,ry]=p;put('bench',x,y,z,ry);for(const u of[-.55,0,.55]){const[a,b]=loc(p,u,-.04);solid(a,b,.3,.5);}for(const u of[-.45,.45]){const[a,b]=loc(p,u,.03);S.seats.push({x:a,z:b,ry,y:y+K.SEAT});}}
  for(const p of D.news||[]){const[x,y,z,ry]=p;put('news',x,y,z,ry);for(const u of[-.4,0,.4]){const[a,b]=loc(p,u,0);solid(a,b,.24,1);}}
  for(const p of D.rack||[]){const[x,y,z,ry,s,sd]=p;put('rack'+sd%3,x,y,z,ry);for(const u of[-.4,.6])for(const w of[-.4,.1,.5]){const[a,b]=loc(p,u,w);solid(a,b,.24,1);}}
  for(const p of D.trash||[]){put('trash'+p[5]%3,p[0],p[1],p[2],p[3]);solid(p[0],p[2],.3,.9);}
  for(const p of D.mail||[]){put('mail',p[0],p[1],p[2],p[3]);solid(p[0],p[2],.32);}
  for(const p of D.hydrant||[]){put('hydrant',p[0],p[1],p[2],p[3]+Math.PI);solid(p[0],p[2],.2,.7);}
  const sprays=[];for(const p of D.spray||[]){put('spray',p[0],p[1],p[2],p[3]);solid(p[0],p[2],.2,.7);sprays.push({x:p[0],y:p[1]+.36,z:p[2],ry:p[3]});S.spots.push({kind:'spray',x:p[0]+Math.sin(p[3])*2,z:p[2]+Math.cos(p[3])*2,ry:p[3]+Math.PI});}
  for(const p of D.lamp||[]){const[x,y,z,ry,s,v]=p;put(`lamp${v}_${Math.floor(H(x,z)*3)}`,x,y,z,ry,s);solid(x,z,.16);S.lamps.push([x,z,v?.7:1]);}
  for(const p of D.rail||[]){const[x,y,z,ry,s]=p;put('rail',x,y,z,ry,s,1,1);if(H(x,z)<.12)S.posts.push({x,y:1.28,z});}
  for(const p of D.aboard||[]){put('aboard'+p[5]%8,p[0],p[1],p[2],p[3]);solid(p[0],p[2],.3,1);}
  for(const n of['stage','piano','scope','board','fountain'])for(const p of D[n]||[]){const[x,y,z,ry]=p;put(n,x,y,z,ry);if(n==='fountain')solid(x,z,2.3,.6);else if(n==='piano'){for(const u of[-.5,0,.5]){const[a,b]=loc(p,u,0);solid(a,b,.36);}const[a,b]=loc(p,0,.95);S.seats.push({x:a,z:b,ry:ry+Math.PI,y:y+.5,k:'piano'});}else if(n==='board')for(const u of[-.6,-.2,.2,.6]){const[a,b]=loc(p,u,0);solid(a,b,.2);}else if(n==='scope')solid(x,z,.22);
    const d=n==='fountain'?3:n==='piano'?1.7:n==='stage'?2.6:n==='scope'?.7:1.2,[a,b]=loc(p,0,d);S.spots.push({kind:{scope:'view',stage:'musician',board:'notice'}[n]||n,x:a,z:b,ry:ry+Math.PI,at:{x,z,ry}});}
  for(const p of D.stack||[]){put('stack',p[0],p[1],p[2],p[3]);solid(p[0],p[2],.42);steams.push([p[0],p[1]+2.35,p[2],.3,1.5]);}
  for(const p of D.chimes||[]){put('chimes',p[0],p[1],p[2],p[3]);for(const u of[-1,-.4,.4,1]){const[a,b]=loc(p,u,0);solid(a,b,.12);}const[a,b]=loc(p,0,1);S.spots.push({kind:'chimes',x:a,z:b,ry:p[3]+Math.PI});}
  for(const p of D.balloons||[]){put('balloons',p[0],p[1],p[2],p[3]);solid(p[0],p[2],.55);const[a,b]=loc(p,0,1.2);S.spots.push({kind:'balloons',x:a,z:b,ry:p[3]+Math.PI});}
  for(const p of D.swings||[]){put('swings',p[0],p[1],p[2],p[3]);for(const u of[-1.9,1.9])for(const w of[-.7,.7]){const[a,b]=loc(p,u,w);solid(a,b,.12);}S.spots.push({kind:'swings',x:p[0],z:p[2],ry:p[3]});}
  for(const p of D.carousel||[]){put('carousel',p[0],p[1],p[2],p[3]);solid(p[0],p[2],4.5);S.spots.push({kind:'carousel',x:p[0],z:p[2],ry:0,r:5.6});}
  for(const p of D.boat||[]){put('boat'+(p[5]===9?9:p[5]%3),p[0],p[1],p[2],p[3]);}
  await wait();
  // window boxes, fire escapes, ivy
  for(const[ax,az,bx,bz,n,y,fh,fl,w,sd]of D.sill||[]){const r=rng(sd+11),l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l;let nx=dz,nz=-dx;if(bldDist((ax+bx)/2+nx,(az+bz)/2+nz)<.3){nx=-nx;nz=-nz;}const ry=Math.atan2(nx,nz),v=Math.floor(r()*6),p=Math.hypot(ax+83,az-672)<62?1:.45+r()*.5;for(let j=0;j<fl;j++)for(let i=0;i<n;i++){if(r()>p)continue;const t=(i+.5)/n*l;put('sill'+(r()<.7?v:(v+1)%6),ax+dx*t+nx*.02,y+j*fh+.04,az+dz*t+nz*.02,ry,Math.min(1.6,w/1.1),1,1,vary(r,.1));}}
  for(const[x,z,ry,y,fh,fl,w]of D.escape||[])for(let j=0;j<fl;j++){put('escape',x,y+j*fh-.12,z,ry,w/2.6,1,1);if(j<fl-1)put('ladder',x,y+j*fh-.1,z,ry,j%2?-1:1,fh,1);}
  for(const[x,z,ry,h,sd]of D.ivy||[]){const v=h<5.2?0:h<6.4?1:2,k=h/K.IVY[v];put('ivy'+v,x,.15,z,ry,k*(sd%2?1:-1),k,k);}
  // ---------- lines across the street ----------
  const spans=[],bulbs=[];const sagAt=(s,t)=>-s.sag*4*t*(1-t);
  // every blossom tree wears fairy lights
  for(const t of D.tree||[]){const[x,y,z,ry,s,[k]]=t;if(k<3)continue;const c=Math.cos(ry),n=Math.sin(ry);K.fairy(k).forEach(([a,b,e],i)=>bulbs.push([x+(a*c+e*n)*s,y+b*s,z+(e*c-a*n)*s,0,0,i,.034]));}
  for(const[k,ax,ay,az,bx,by,bz]of D.span||[]){const L_=Math.hypot(bx-ax,bz-az),s={k,a:V(ax,ay,az),b:V(bx,by,bz),L:L_,sag:Math.min(.95,.045*L_+.15),ph:H(ax,bz)*6.28,x:(ax+bx)/2,z:(az+bz)/2};spans.push(s);const p=t=>V(lerp(ax,bx,t),lerp(ay,by,t)+sagAt(s,t),lerp(az,bz,t)),ry=Math.atan2(-(bz-az),bx-ax);
    if(k===0){const n=Math.round(L_/.62);for(let i=1;i<n;i++){const t=i/n,v=p(t);bulbs.push([v.x,v.y-.07,v.z,t,s.ph,i]);}}
    else if(k===1){const n=Math.max(1,Math.floor((L_-1)/2.45));for(let i=0;i<n;i++){const t=.5+(i-(n-1)/2)*2.45/L_,e=1.2/L_,A=p(t-e),C=p(t+e),d=C.clone().sub(A).normalize(),v=p(t);const sd=V().crossVectors(d,UP).normalize();put('bunt',v.x,v.y,v.z,0,1,1,1,null,{q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d,V().crossVectors(sd,d).normalize(),sd))});}}
    else if(k===2){const n=Math.round(L_/1.7),c=[[1,.36,.22],[1,.72,.22],[1,.52,.6],[.55,.82,.62],[.5,.72,1]];for(let i=1;i<n;i++){const v=p(i/n),k2=.85+.3*H(v.x,v.z);put('lantern',v.x,v.y,v.z,0,k2,k2,k2,c[i%5]);}}
    else if(k===3){const v=p(.5),w=Math.min(1,(L_-1)/6);put('wash'+Math.floor(H(ax,az)*2),v.x,v.y,v.z,ry,w,1,1);}}
  const lineGeo=new THREE.InstancedBufferGeometry();{const n=14,p=[],ix=[];for(let i=0;i<=n;i++)p.push(i/n,-1,0,i/n,1,0);for(let i=0;i<n;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);lineGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));lineGeo.setIndex(ix);const A=[],Bb=[];for(const s of spans){A.push(s.a.x,s.a.y,s.a.z,s.sag);Bb.push(s.b.x,s.b.y,s.b.z,s.ph);}lineGeo.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(A),4));lineGeo.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(Bb),4));lineGeo.instanceCount=spans.length;}
  const SWING=`vec3 swing(vec3 p,float t,float ph){float k=sin(3.1416*t);p.xz+=vec2(.7,.5)*k*(.07*sin(uTime*.9+ph)+.03*sin(uTime*2.1+ph*3.));p.y+=k*.03*sin(uTime*1.3+ph);return p;}`;
  const lines=new THREE.Mesh(lineGeo,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,uEye},vertexShader:`attribute vec4 iA,iB;varying vec3 vP;uniform float uTime;${SWING}
vec3 at(float t){vec3 p=mix(iA.xyz,iB.xyz,t);p.y-=iA.w*4.*t*(1.-t);return swing(p,t,iB.w);}
void main(){float t=position.x;vec3 p=at(t),d=at(t+.02)-at(t-.02);float L=distance(p,cameraPosition);vec3 s=normalize(cross(d,cameraPosition-p));float k=distance((iA.xz+iB.xz)*.5,cameraPosition.xz);p+=s*position.y*max(.011,L*.00075)*step(k,170.);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`${HEAD}varying vec3 vP;void main(){gl_FragColor=outc(vec3(.035,.03,.04)+amb(vec3(0,1,0))*.03,vP,1.);}`}));lines.frustumCulled=false;lines.name='street lines';scene.add(lines);
  // ---------- one drawing call for all small moving things: bulbs, petals, steam, drops, bubbles, dust in the sun ----------
  const MAXP=2300,NBST=160,pg=new THREE.InstancedBufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));pg.setIndex([0,1,2,0,2,3]);const PA={};for(const[n,k]of[['pO',4],['pV',4],['pT',4],['pC',4]])pg.setAttribute(n,PA[n]=new THREE.InstancedBufferAttribute(new Float32Array(MAXP*k),k).setUsage(THREE.DynamicDrawUsage));pg.instanceCount=0;
  const fx=new THREE.Mesh(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{...U,uEye},vertexShader:`attribute vec4 pO,pV,pT,pC;varying vec3 vP,vN;varying vec2 vQ;varying vec4 vC;varying float vK,vA;uniform float uTime,uNight;uniform vec3 uEye;${SWING}
void main(){vQ=position.xy;vC=pC;vK=pO.w;vN=vec3(0,1,0);float age=fract(uTime/pT.x+pT.y),t=age*pT.x,seed=pT.y*6.283*7.;vec3 p=pO.xyz;float s=mix(pT.z,pT.w,age),a=1.;vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec2 c=position.xy;
 if(vK<.5){p+=pV.xyz*t+vec3(sin(t*1.7+seed),0.,cos(t*1.3+seed))*.12*age*pV.w;a=smoothstep(0.,.18,age)*pow(1.-age,1.4);float r=seed+t*.4;c=mat2(cos(r),sin(r),-sin(r),cos(r))*c;p+=(R*c.x+Y*c.y)*s;}
 else if(vK<1.5){p+=pV.xyz*t;p.y-=.5*pV.w*t*t;a=1.-smoothstep(.8,1.,age);vec3 ve=pV.xyz;ve.y-=pV.w*t;float vl=length(ve);ve/=max(vl,.01);vec3 sd=normalize(cross(ve,cameraPosition-p)+vec3(1e-4));p+=sd*c.x*s+ve*c.y*(s*1.2+min(vl*.030,.17));}
 else if(vK<2.5){p+=pV.xyz*t+vec3(sin(t*1.1+seed),sin(t*.7+seed)*.4,cos(t*.9+seed*2.))*.35*min(1.,t);a=smoothstep(0.,.05,age)*(1.-smoothstep(.94,.97,age));p+=(R*c.x+Y*c.y)*s;}
 else if(vK<3.5){float f=min(1.,age*1.18);p.y=mix(pO.y,.19,f);if(pV.y>0.){float y=pO.y+pV.y*t-.5*pV.w*t*t;f=y<.2?1.:min(.99,age);p.y=max(y,.2);}p.xz+=pV.xz*t*step(f,.999)+pV.xz*pT.x/1.18*step(.999,f)+vec2(sin(t*1.6+seed),cos(t*1.25+seed*1.7))*.45*(1.-step(.999,f));float r=t*2.4*step(f,.999)+seed;vec3 u=normalize(vec3(cos(r),sin(r*.7)*.9*(1.-step(.999,f)),sin(r))),v=normalize(cross(u,normalize(vec3(sin(r*1.3)*.8*(1.-step(.999,f)),1.,cos(r*1.1)*.8*(1.-step(.999,f))))));vN=cross(u,v);if(vN.y<0.)vN=-vN;a=smoothstep(0.,.06,age)*(1.-smoothstep(.93,1.,age));p+=(u*c.x+v*c.y*.62)*pT.z*step(.01,a);}
 else if(vK<4.5){p=swing(p,pV.x,pV.y);float L=distance(p,cameraPosition);a=1.-smoothstep(70.,95.,distance(p.xz,uEye.xz));s=pT.z*(2.6+1.6*uNight)+L*.0016;p+=(R*c.x+Y*c.y)*s;vA=pT.z/s;}
 else if(vK>5.5){a=.75+.25*sin(uTime*.8);p+=(R*c.x+vec3(0,1,0)*c.y)*pT.z;}
 else{p+=vec3(sin(uTime*.23+seed),sin(uTime*.31+seed*2.)*.5,cos(uTime*.19+seed*3.))*1.3;p.xz=uEye.xz+mod(p.xz-uEye.xz+9.,18.)-9.;a=.5+.5*sin(uTime*1.7+seed*5.);p+=(R*c.x+Y*c.y)*pT.z;}
 vP=p;if(vK<3.5||vK>4.5)vA=a;else vC.a*=a;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`${HEAD}varying vec3 vP,vN;varying vec2 vQ;varying vec4 vC;varying float vK,vA;
void main(){float d=length(vQ);vec3 c;float a;float sh=citySun(vP+vec3(0,.3,0)),o=skyOpen(vP);vec3 V=normalize(cameraPosition-vP);
 if(vK<.5){float n=sin(vQ.x*4.+vP.x*2.)*sin(vQ.y*5.+vP.y*3.);a=smoothstep(1.,.05,d+n*.13)*vA*vC.a;c=vC.rgb*(amb(vec3(0,.6,0))*o*1.25+uSunC*sh*(.22+.5*pow(max(dot(-V,uSun),0.),4.))+lampLight(vP));}
 else if(vK<1.5){a=smoothstep(1.,.35,abs(vQ.x))*smoothstep(1.,.25,abs(vQ.y))*vA*vC.a;c=vC.rgb*(amb(vec3(0,1,0))*1.6+uSunC*sh*.55+.12);}
 else if(vK<2.5){float r=smoothstep(.72,.97,d)*(1.-smoothstep(.97,1.,d));vec3 h=.5+.5*cos(6.283*(d*1.4+vQ.x*.35+vP.y*.5+vec3(0,.33,.67)));float g=smoothstep(.16,.0,length(vQ-vec2(-.42,.46)));a=(r*.75+.10*step(d,.97))*vA;c=h*(amb(vec3(0,1,0))*1.5+uSunC*sh*.3+.15)+g*(1.+uSunC*sh);a=max(a,g*vA);}
 else if(vK<3.5){float w=smoothstep(1.,.86,length(vQ*vec2(1.,1.+.35*vQ.x)));if(w<.2)discard;a=w*vA;float n=abs(dot(vN,uSun));c=vC.rgb*(amb(vN)*o+uSunC*sh*(n*.7+.3)+lampLight(vP));}
 else if(vK<4.5){float core=smoothstep(vA*1.15,vA*.75,d),halo=pow(max(1.-d,0.),2.6);c=vC.rgb*(core*(1.6+uNight*2.6)+halo*(.10+uNight*.55))*vC.a;gl_FragColor=vec4(film(haze(c,vP))*(core+(1.-core)*smoothstep(0.,.5,halo)),core*vC.a);return;}
 else if(vK>5.5){vec2 q=vQ+vec2(0.,.9);float e=length(q),t=(e-.70)/.26;a=smoothstep(0.,.22,t)*(1.-smoothstep(.78,1.,t))*smoothstep(.02,.55,q.y)*vA*vC.a*sh*clamp(max(uSunC.r,uSunC.g),0.,1.);if(a<.004)discard;c=vec3(smoothstep(.42,.72,t)+.45*(1.-smoothstep(.05,.30,t)),smoothstep(.22,.48,t)*(1.-smoothstep(.62,.95,t)*.85),1.-smoothstep(.30,.55,t))*1.25;gl_FragColor=vec4(film(c)*a,a*.45);return;}
 else{a=smoothstep(1.,.0,d);a*=a*vA;c=vC.rgb*uSunC*sh*.6;gl_FragColor=vec4(film(c)*a*.8,0.);return;}
 gl_FragColor=vec4(film(haze(c,vP))*a,a);}`}));fx.frustumCulled=false;fx.name='street fx';fx.renderOrder=8;scene.add(fx);
  let np=0;const pt=(k,x,y,z,vx,vy,vz,g,per,ph,s0,s1,r,gg,b,a)=>{if(np>=MAXP)return;const i=np++*4;PA.pO.array.set([x,y,z,k],i);PA.pV.array.set([vx,vy,vz,g],i);PA.pT.array.set([per,ph,s0,s1],i);PA.pC.array.set([r,gg,b,a],i);};
  const bubbleAt=[];for(const s of S.spots)if(s.trade==='toys'&&s.kind==='shop')bubbleAt.push(s);
  const fountains=(D.fountain||[]).map(p=>({x:p[0],y:p[1],z:p[2]}));
  function particles(px,pz,qf){np=NBST;const r=rng(7),near=(x,z,R)=>{const d=Math.hypot(x-px,z-pz);return d<R?d+.01:0;};
    // bulbs
    const bl=[];for(const b of bulbs){const d=Math.hypot(b[0]-px,b[2]-pz);if(d<95*Math.min(1,qf+.1)&&!(qf<.6&&b[5]%2))bl.push([d,b]);}if(bl.length>1000)bl.sort((a,b)=>a[0]-b[0]);const hues=[[1,.66,.30],[1,.72,.36],[1,.60,.26]];for(let i=0;i<Math.min(1000,bl.length);i++){const b=bl[i][1],h=hues[b[5]%3];pt(4,b[0],b[1],b[2],b[3],b[4],0,0,1,0,b[6]||.052,0,h[0]*1.5,h[1]*1.5,h[2]*1.5,1);}
    // petals fall from the nearest blossom trees
    const tr=[];for(const t of S.trees)if(t.bloom){const d=near(t.x,t.z,46);if(d)tr.push([d,t]);}tr.sort((a,b)=>a[0]-b[0]);const nt=Math.min(9,tr.length),each=Math.round(30*qf);for(let i=0;i<nt;i++){const t=tr[i][1];for(let j=0;j<each;j++){const a=r()*TAU,q=Math.sqrt(r())*2.6,c=r();pt(3,t.x+Math.cos(a)*q,3+r()*2.6,t.z+Math.sin(a)*q,.35+r()*.35,0,.2+r()*.2,0,7+r()*6,r(),.034+r()*.018,0,1,lerp(.62,.86,c),lerp(.74,.9,c),1);}}
    // steam from carts
    for(const s of steams){const d=near(s[0],s[2],48);if(!d)continue;const n=Math.round(9*qf);for(let i=0;i<n;i++)pt(0,s[0]+(r()-.5)*s[3],s[1],s[2]+(r()-.5)*s[3],.14,.42+s[3]*.8,.06,1+s[3],2.6+r()+s[4],i/n+r()*.05,s[3],s[4],1,.98,.95,.34);}
    for(const s of sprays){const d=near(s.x,s.z,60);if(!d)continue;const sx=Math.sin(s.ry),cz=Math.cos(s.ry),n=Math.round(130*qf);pt(6,s.x+sx*1.5,1.55,s.z+cz*1.5,0,0,0,0,1,0,1.55,0,1,1,1,.55);for(let i=0;i<n;i++){const fan=i%3===0,sp=fan?3.4+r()*1.4:4.5+r()*.35,w=(r()-.5)*(fan?.5:.10),u=fan?.9+r()*1.3:1.55+r()*.22;pt(1,s.x+sx*.24,s.y,s.z+cz*.24,(sx+cz*w)*sp,u,(cz-sx*w)*sp,6.4,.90+r()*.12,r(),.020+r()*.008,.045+r()*.02,.86,.95,1,.85);}for(let i=0;i<10*qf;i++)pt(0,s.x+sx*2.2,.25,s.z+cz*2.2,sx*.5+(r()-.5),.25,cz*.5+(r()-.5),1,1.6+r(),r(),.25,.8,.9,.97,1,.16);}
    for(const f of fountains){const d=near(f.x,f.z,70);if(!d)continue;const n=Math.round(230*qf);for(let i=0;i<n;i++){const a=i*2.39996,t=i%4;if(t===0){const sp=.30+r()*.35;pt(1,f.x,f.y+2.15,f.z,Math.cos(a)*sp,1.9+r()*.8,Math.sin(a)*sp,5.2,.95+r()*.15,r(),.030,.040,.92,.98,1,.85);}else if(t===1){const sp=.35+r()*.1;pt(1,f.x+Math.cos(a)*.5,f.y+1.86,f.z+Math.sin(a)*.5,Math.cos(a)*sp,.15,Math.sin(a)*sp,6.5,.44+r()*.05,r(),.026,.032,.9,.97,1,.75);}else{const sp=.42+r()*.12;pt(1,f.x+Math.cos(a)*1.0,f.y+1.34,f.z+Math.sin(a)*1.0,Math.cos(a)*sp,.12,Math.sin(a)*sp,6.5,.56+r()*.04,r(),.026,.036,.9,.97,1,.75);}}for(let i=0;i<8*qf;i++)pt(0,f.x+(r()-.5)*2.6,f.y+.55,f.z+(r()-.5)*2.6,.05,.12,.03,1,2.4+r(),r(),.3,.8,.92,.97,1,.14);}
    for(const b of bubbleAt){const d=near(b.x,b.z,45);if(!d)continue;for(let i=0;i<26*qf;i++)pt(2,b.x+(r()-.5)*.4,2.2,b.z+(r()-.5)*.4,.15+r()*.3,.22+r()*.35,.2*(r()-.3),0,7+r()*5,r(),.04+r()*.07,.05+r()*.09,1,1,1,1);}
    for(let i=0;i<70*qf;i++)pt(5,r()*18,.4+r()*3.4,r()*18,0,0,0,0,1,r(),.010+r()*.012,0,1,.86,.6,1);
    pg.instanceCount=np;for(const k in PA)PA[k].needsUpdate=true;S.stats.particles=np;}
  // ---------- soft dark patches where things touch the ground ----------
  const NB=360,blob=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,vertexShader:`varying vec2 v;varying float d;void main(){v=uv*2.-1.;vec4 w=instanceMatrix*vec4(position,1.);d=distance(w.xz,cameraPosition.xz);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec2 v;varying float d;void main(){float k=smoothstep(1.,.25,length(v))*(1.-smoothstep(38.,52.,d));gl_FragColor=vec4(mix(vec3(1.),vec3(.44,.38,.50),k),1.);}`}),NB);blob.frustumCulled=false;blob.renderOrder=2;blob.name='street blobs';scene.add(blob);
  // shapes only the moving-shadow camera sees
  const shMat=new THREE.MeshBasicMaterial(),mkS=(g,n)=>{const m=new THREE.InstancedMesh(g,shMat,n);m.frustumCulled=false;m.layers.set(3);m.count=0;scene.add(m);return m;};
  const shT=mkS(K.treeShade(0).done(),24),shB=mkS(new THREE.BoxGeometry(1,1,1),90),shU=mkS(new THREE.ConeGeometry(1,.34,10),40);
  // ---------- choose what to draw ----------
  const dist=[.42,.58,.74,.88,1,1.18],act=new Set();let FI=null,T=0,lx=1e9,lz=1e9,lt=-9,lq=-1;const M=new THREE.Matrix4(),M2=new THREE.Matrix4();
  function sees(ax,az,bx,bz,L){const dx=(bx-ax)/L,dz=(bz-az)/L;let t=1.5;const e=L-5;while(t<e){const b=bldDist(ax+dx*t,az+dz*t);if(b<-.55)return false;t+=Math.max(1.1,b*.95);}return true;}
  let tris=0;
  function refresh(px,pz){const f=dist[level]??1,maxR=250*f,ci=Math.floor((px-maxR)/CS),cj=Math.floor((px+maxR)/CS),di=Math.floor((pz-maxR)/CS),dj=Math.floor((pz+maxR)/CS);tris=0;let nb=0,ns=[0,0,0];const now=T,todo=[];
    for(let i=ci;i<=cj;i++)for(let j=di;j<=dj;j++){const c=cells.get(i*4096+j);if(!c)continue;const ccx=(i+.5)*CS-px,ccz=(j+.5)*CS-pz;if(Math.hypot(ccx,ccz)>maxR+23)continue;
      for(const o of c){const kd=o.k,R=kd.R*f,d=Math.hypot(o.x-px,o.z-pz);if(d>=R)continue;if(level<3&&d>30&&o.h>[.45,.6,.8][level]&&kd.name.startsWith('sill'))continue;
        if(d>34&&!sees(px,pz,o.x,o.z,d)){if(now-o.seen>1.6)continue;}else o.seen=now;
        let l=0;while(l<kd.at.length&&l<kd.L.length-1&&d>kd.at[l]*f)l++;o.stamp=now;
        if(o.lod!==l||o.q!==f){o.want=l;o.d=d;todo.push(o);}
        const g=kd.L[l];if(g.o>=0)tris+=triO[g.o];if(g.l>=0)tris+=triL[g.l];
        if(kd.blobs){if(d<52)for(const u of kd.blobs)if(nb<NB)blob.setMatrixAt(nb++,M.makeScale(kd.blob,1,kd.blob).setPosition(o.x+Math.cos(o.ry)*u,.175,o.z-Math.sin(o.ry)*u));}else if(kd.blob&&d<52&&nb<NB){blob.setMatrixAt(nb++,M.makeScale(kd.blob*o.s,1,kd.blob*o.s).setPosition(o.x,(isRoad(o.x,o.z)?.02:.175),o.z));}
        if(kd.cast&&d<30){if(kd.cast==='tree'){if(ns[0]<24)shT.setMatrixAt(ns[0]++,o.m);}else if(kd.cast==='umbrella'){if(ns[2]<40)shU.setMatrixAt(ns[2]++,M.makeScale(1.28,1,1.28).setPosition(o.x,o.y+2.38,o.z));if(ns[1]<90)shB.setMatrixAt(ns[1]++,M.makeScale(.7,.04,.7).setPosition(o.x,o.y+.74,o.z));}
          else if(kd.cast==='table'){if(ns[1]<90)shB.setMatrixAt(ns[1]++,M.makeScale(.7,.04,.7).setPosition(o.x,o.y+.74,o.z));}else if(kd.cast==='roof'){shU.setMatrixAt(ns[2]++,M.makeScale(4.35,5.2,4.35).setPosition(o.x,o.y+4.2,o.z));}
          else if(kd.cast==='umbrella2'){if(ns[2]<40)shU.setMatrixAt(ns[2]++,M.makeScale(1.25,1,1.25).setPosition(o.x,o.y+2.5,o.z));if(ns[1]<90)shB.setMatrixAt(ns[1]++,M2.multiplyMatrices(o.m,M.makeScale(1.9,.9,.86).setPosition(0,.7,0)));}
          else if(kd.cast==='stall'){for(const[a,b,e,y]of[[2.2,.5,1.2,2.55],[1.9,.8,.7,.45]])if(ns[1]<90)shB.setMatrixAt(ns[1]++,M2.multiplyMatrices(o.m,M.makeScale(a,b,e).setPosition(0,y,0)));}
          else if(ns[1]<90)shB.setMatrixAt(ns[1]++,M2.multiplyMatrices(o.m,M.makeScale(5.2,.1,1.05).setPosition(0,3,1)));}
      }}
    for(const o of act)if(o.stamp!==now){if(o.o>=0)drop(B,o.o);if(o.l>=0)drop(L,o.l);o.o=o.l=o.lod=-1;act.delete(o);}
    if(todo.length>200)todo.sort((a,b)=>a.d-b.d);
    for(const o of todo){const g=o.k.L[o.want],R=o.k.R*f;let ok=true;for(const[b,key,gid]of[[B,'o',g.o],[L,'l',g.l]]){if(gid<0){if(o[key]>=0){drop(b,o[key]);o[key]=-1;}continue;}if(o[key]<0){const id=slot(b,gid);if(id<0){ok=false;continue;}o[key]=id;b.setMatrixAt(id,o.m);}else b.setGeometryIdAt(o[key],b.ids[gid]);paint(b,o[key],o.c,R);}
      o.lod=ok?o.want:-1;o.q=f;act.add(o);}
    for(const f of FI?.list||[])if(Math.hypot(f.x-px,f.z-pz)<52){f.K.blob?.forEach(([a,b,r])=>{const[u,v]=f.q.w(a,b);if(nb<NB)blob.setMatrixAt(nb++,M.makeScale(r,1,r).setPosition(u,f.y+.025,v));});f.K.cast?.forEach(([w,h,e,a,b,c])=>{if(ns[1]<90)shB.setMatrixAt(ns[1]++,M2.multiplyMatrices(f.q.base,M.makeScale(w,h,e).setPosition(a,b,c)));});}
    blob.count=nb;blob.instanceMatrix.needsUpdate=true;[shT,shB,shU].forEach((m,i)=>{m.count=ns[i];m.instanceMatrix.needsUpdate=true;});S.stats.around=act.size;S.stats.trianglesAround=tris;}
  // ---------- boats, kites and the plane travel; one more drawing call ----------
  const ms=[],mg=[];const mover=(g,n,fn)=>{const i=mg.push(g.o.done())-1;for(let k=0;k<n;k++)ms.push({g:i,k,fn});};
  const along=(ax,az,bx,bz,T_,off=0,y=-2.4)=>(t,k)=>{const u=((t/T_+off+k*.37)%1+1)%1;return[lerp(ax,bx,u),y,lerp(az,bz,u),Math.atan2(bx-ax,bz-az),0];};
  mover(F.ferry(),1,along(330,1130,1290,330,190,.52));mover(F.tug(1),1,along(1240,240,300,1010,260,.30));mover(F.taxi(),1,along(1120,300,470,850,110,.35));
  for(let v=0;v<3;v++)mover(F.sailboat(v,1,1),v?1:2,(t,k)=>{const a=t*(.012+.004*v)+v*2.1+k*3.3,cx=850+v*60,cz=560-v*70;const x=cx+Math.cos(a)*(95+v*30),z=cz+Math.sin(a)*(70+v*25);return[x,-2.4,z,Math.atan2(-Math.sin(a)*(95+v*30),Math.cos(a)*(70+v*25)),.10*Math.sin(t*.5+v)+.12];});
  const KT=[[712,551,0],[704,561,1],[721,565,2],[676,446,3],[600,641,1],[588,646,2]];KT.forEach(([x,z,v])=>mover(F.kite(v),1,t=>[x,.15,z,-.6+v*.35+(x%7)*.05+.22*Math.sin(t*.31+v*2)+.05*Math.sin(t*1.3+v),0,.10*Math.sin(t*.43+v*1.7)]));
  mover(F.plane(0),1,t=>{const a=t*.075+.6,A=300,Bz=330;const x=880+Math.cos(a)*A,z=520+Math.sin(a)*Bz;return[x,78+6*Math.sin(t*.2),z,Math.atan2(-Math.sin(a)*A,Math.cos(a)*Bz),-.16];});
  const Mv=batch(mg,mSolid,ms.length);Mv.name='street movers';for(const m of ms){m.id=Mv.addInstance(Mv.ids[m.g]);Mv.setMatrixAt(m.id,M.identity());Mv.setColorAt(m.id,new THREE.Color(1,1,1));paint(Mv,m.id,[1,1,1],9000);}
  const E1=new THREE.Euler(0,0,0,'YXZ');let mvT=0;const shore=(D.rail||[]).filter((_,i)=>i%12===0);let nearWater=true,wT=0;const move=t=>{if(t-wT>1.5||t<wT){wT=t;nearWater=!shore.length||shore.some(r=>Math.abs(r[0]-P.x)<260&&Math.abs(r[2]-P.z)<260);}for(const m of ms){const[x,y,z,ry,roll,pit]=m.fn(t,m.k),off=y<0&&!nearWater;if(m.off!==off){m.off=off;Mv.setVisibleAt(m.id,!off);}if(off)continue;Mv.setMatrixAt(m.id,M.compose(pos.set(x,y,z),q.setFromEuler(E1.set(pit||0,ry,roll||0)),scl.set(1,1,1)));}};
  // ---------- touching things ----------
  const now=()=>U.uTime.value,ends=new Float64Array(NBST);let bi=0;
  // a one-time puff: k is the particle kind (0 steam, 1 drops, 2 bubbles, 3 petals)
  function puff(k,x,y,z,n,o={}){const t=now();for(let j=0;j<n;j++){const i=bi++%NBST,a=Math.random()*TAU,sp=(o.sp??1)*(.4+Math.random()*.8),per=(o.per??2)*(.8+Math.random()*.4),keep=np;np=i;const c=o.c?o.c[j%o.c.length]:[1,1,1];
      pt(k,x+Math.cos(a)*(o.r??.2)*Math.random(),y+Math.random()*(o.h??.1),z+Math.sin(a)*(o.r??.2)*Math.random(),Math.cos(a)*sp,(o.up??1)*(.6+Math.random()*.7),Math.sin(a)*sp,o.g??5,per,1-((t/per)%1),o.s0??.03,o.s1??.04,c[0],c[1],c[2],o.a??.9);np=Math.max(keep,NBST);ends[i]=t+per*.97;}for(const q in PA)PA[q].needsUpdate=true;}
  const PET=[[1,.72,.82],[1,.86,.9],[1,.95,.96]],LEAFC=[[.35,.6,.25],[.5,.72,.3],[.75,.8,.35]],FL=[[1,.5,.66],[1,.82,.3],[1,1,1],[.72,.5,.95]];
  const petals=(x,y,z,n=16,c=PET)=>puff(3,x,y,z,n,{sp:.9,up:1.5,g:1.5,per:3.2,r:.5,h:.6,s0:.036,c}),drops=(x,y,z,n=26,up=2.4)=>puff(1,x,y,z,n,{sp:1.0,up,g:7,per:.85,s0:.026,s1:.045,c:[[.86,.95,1]]});
  const TUNE=[0,0,7,7,9,9,7,5,5,4,4,2,2,0,7,7,5,5,4,4,2,7,7,5,5,4,4,2,0,0,7,7,9,9,7,5,5,4,4,2,2,0].map(n=>n+60);let tn=0;   // Twinkle, Twinkle, one note per press
  const SCALE=[72,74,76,79,81,84,86,88];
  const say=(k,o,n)=>emit(k,o.x,o.z,n);
  // what happens when a child touches something: by tapping it, or (walk: 1) by brushing past it
  const REACT={tree:{r:1.0,walk:1,f:o=>{go.shake(o.x,o.z,.8);const k=+o.k.name.slice(4);petals(o.x,2.4,o.z,18,k>2?PET:LEAFC);say('flap',o);}},pot:{r:.8,walk:1,f:o=>{go.shake(o.x,o.z,.7);petals(o.x,.7,o.z,8,o.k.name==='pot0'||o.k.name==='pot3'?FL:LEAFC);}},box:{r:.95,walk:1,f:o=>{go.shake(o.x,o.z,.7);petals(o.x,.7,o.z,10,FL);}},bed:{r:1.6,walk:1,f:o=>{go.shake(o.x,o.z,.7);petals(o.x,1,o.z,16,FL);}},
    lamp:{r:.5,f:o=>{go.shake(o.x,o.z,1);petals(o.x,3.5,o.z,12,FL);say('bell',o);}},rack:{r:1,walk:1,f:o=>{go.shake(o.x,o.z,.4);say('ring',o);}},news:{r:.9,f:o=>{go.shake(o.x,o.z,.6);say('flap',o);}},mail:{r:.6,f:o=>{go.shake(o.x,o.z,.6);say('flap',o);}},trash:{r:.6,f:o=>{go.shake(o.x,o.z,.8);say('pop',o);}},
    hydrant:{r:.7,f:o=>{drops(o.x,.55,o.z,26,2.2);say('splash',o);}},cart:{r:1.4,f:o=>{const[a,b]=loc([o.x,0,o.z,o.ry],-.55,-.1);puff(0,a,1.6,b,12,{sp:.25,up:.8,g:1,per:2.2,s0:.2,s1:.7,a:.5,r:.3});go.shake(o.x,o.z,.5);say('ring',o);}},stall:{r:1.3,f:o=>{go.shake(o.x,o.z,.9);say('pop',o);if(o.k.name==='stall1')petals(o.x,1.2,o.z,16,FL);}},cafe:{r:.8,f:o=>{go.shake(o.x,o.z,.35);say('cup',o);}},
    balloons:{r:1.1,walk:1,f:o=>{go.shake(o.x,o.z,1.1);say('boing',o);}},stack:{r:.7,f:o=>{puff(0,o.x,2.4,o.z,16,{sp:.4,up:1.6,g:1,per:2.6,s0:.3,s1:1.3,a:.5,r:.2});say('whoosh',o);}},fountain:{r:2.6,walk:1,f:o=>{const a=Math.atan2(P.x-o.x,P.z-o.z);drops(o.x+Math.sin(a)*1.7,.6,o.z+Math.cos(a)*1.7,40,3);say('splash',o);}},spray:{r:.8,f:o=>{drops(o.x,.6,o.z,40,3);say('splash',o);}},
    chimes:{r:1.2,f:o=>{go.shake(o.x,o.z,1);[0,2,4,7].forEach((k,i)=>setTimeout(()=>say('piano',o,SCALE[k]),i*110));}},piano:{r:1.2,f:o=>{go.shake(o.x,o.z,.3);say('piano',o,TUNE[tn++%TUNE.length]);puff(3,o.x,1.4,o.z,5,{sp:.4,up:1.2,g:.8,per:2,s0:.04,c:FL});}},shop:{r:2.6,f:o=>{go.shake(o.x,o.z,.5);say('door',o);}},carousel:{r:4.4,f:o=>say('cheer',o)},swings:{r:1.6,f:o=>{go.shake(o.x,o.z,.8);say('whoosh',o);}},stage:{r:1.5,f:o=>{say('coin',o);puff(3,o.x,.5,o.z,10,{sp:.5,up:1.8,g:2,per:1.8,s0:.04,c:FL});}},bench:null};
  for(const o of items){const m=/^[a-z]+/.exec(o.k.name)[0],r=REACT[m];if(r)o.t=r;}
  const aroundMe=(x,z,R_,f)=>{for(let i=Math.floor((x-R_)/CS);i<=Math.floor((x+R_)/CS);i++)for(let j=Math.floor((z-R_)/CS);j<=Math.floor((z+R_)/CS);j++)for(const o of cells.get(i*4096+j)||[])if(o.t)f(o,Math.hypot(o.x-x,o.z-z));};
  go.touch=o=>{const t=now();if(o.cool>t)return false;o.cool=t+.35;o.t.f(o);return true;};
  // tap: a ray from the finger; the nearest thing it passes closely answers
  go.tap=(ray,max=16)=>{let b=null,bd=1e9;const v=V();aroundMe(P.x,P.z,max,(o,d)=>{if(d>max)return;const top=/tree|lamp|shop|carousel/.test(o.k.name)?3.4:1.8;for(const y of[.4,1.1,1.8,2.6,3.4]){if(y>top)break;v.set(o.x,o.y+y,o.z);const t=v.clone().sub(ray.origin).dot(ray.direction);if(t<0)continue;const e=ray.distanceToPoint(v),r=o.t.r*(/shop|carousel/.test(o.k.name)?1:.8)+.1;if(e<r&&t+e*3<bd){bd=t+e*3;b=o;}}});let f=null;for(const q of FI?.list||[]){if(Math.hypot(q.x-P.x,q.z-P.z)>max)continue;for(const y of q.type==='mouse'?[.25]:/hop|puddles|puffs/.test(q.type)?[.05]:[.4,1.1,1.8]){v.set(q.x,q.y+y,q.z);const t=v.clone().sub(ray.origin).dot(ray.direction);if(t<0)continue;const e=ray.distanceToPoint(v);if(e<Math.min(1.1,q.r*.6)&&t+e*3-.6<bd){bd=t+e*3-.6;f=q;}}}if(f){FI.touch(f);return 'find '+f.type;}if(b)go.touch(b);return b&&b.k.name;};
  {let dn=null;const C=()=>G?.camera,rc=new THREE.Raycaster(),el=G?.renderer?.domElement;if(el){addEventListener('pointerdown',e=>{dn=e.target===el||el.contains(e.target)?[e.clientX,e.clientY,performance.now()]:null;},{passive:true});addEventListener('pointerup',e=>{if(!dn||performance.now()-dn[2]>320||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>12||P.place&&P.place!=='city')return;const r=el.getBoundingClientRect();rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),C());go.tap(rc.ray);},{passive:true});}}
  // rides: where the seat is at this moment
  let rideT=-9;go.ride=(kind,i=0)=>{rideT=T;if(kind==='carousel'){const c=(D.carousel||[])[0];if(!c)return null;const h=F.HORSES[(i|0)%F.HORSES.length],a0=h[1],a=a0+now()*F.TURNS*6,k=Math.floor((Math.atan2(Math.sin(a0),Math.cos(a0))+3.14159)/.785398),x=Math.cos(a)*h[0],z=Math.sin(a)*h[0],[X,Z]=loc(c,x,z);const[U_,W_]=loc(c,Math.cos(a+.30)*8.5,Math.sin(a+.30)*8.5);return{x:X,z:Z,y:c[1]+1.18+Math.sin(now()*1.9+k*2.4)*.16-K.SEAT,ry:c[3]-a,cam:[U_,c[1]+1.75,W_]};}
    const w=(D.swings||[])[(i>>1)%Math.max(1,(D.swings||[]).length)];if(!w)return null;const s=i%2?1:-1;uSw.value.set(w[0],w[2],Math.min(.62,(Math.hypot(uSw.value.x-w[0],uSw.value.y-w[2])<.1?uSw.value.z:0)+.0025));const ph=w[0]*.7+w[2]*.9,A=Math.sin(now()*2.27+ph+s*.8)*(.05+uSw.value.z),l=F.PIVOT-.5,[X,Z]=loc(w,s*.85,Math.sin(A)*l),[U_,W_]=loc(w,s*3.3,3.3);return{x:X,z:Z,y:w[1]+.5+(1-Math.cos(A))*l-K.SEAT,ry:w[3],tilt:A,cam:[U_,w[1]+1.45,W_]};};
  // the big button for the special things
  if(G?.act){const free=()=>!G.busy&&!P.sit&&!P.lock,act=(x,z,r,icon,label,fn)=>G.act({x,z,r,icon,label,fn,when:free,pri:-.5,place:'city'}),it=n=>items.filter(o=>o.k.name===n);
    for(const o of it('piano')){const[a,b]=loc([o.x,0,o.z,o.ry],0,1.5);act(a,b,1.6,'music','Play',()=>o.t.f(o));}
    for(const o of it('chimes'))act(o.x,o.z,1.5,'music','Ring',()=>o.t.f(o));
    for(const o of it('fountain'))act(o.x,o.z,3.5,'coin','Wish',()=>{const a=Math.atan2(P.x-o.x,P.z-o.z);say('coin',o);setTimeout(()=>{drops(o.x+Math.sin(a)*1.2,.6,o.z+Math.cos(a)*1.2,22,2.2);say('splash',o);},260);});
    for(const o of it('spray')){const[a,b]=loc([o.x,0,o.z,o.ry],0,1.2);act(a,b,1.6,'water','Splash',()=>{drops(P.x,.3,P.z,40,3);say('splash',o);});}
    for(const o of it('scope'))act(o.x,o.z,1.3,'camera','Look',()=>{const dx=-Math.sin(o.ry),dz=-Math.cos(o.ry);say('coin',o);G.shot?.(7,[o.x+dx*.6,2.2,o.z+dz*.6],[o.x+dx*70,16,o.z+dz*70],[o.x+dx*300,14,o.z+dz*300],[o.x+dx*400+dz*180,22,o.z+dz*400-dx*180]);});
    if(G.ride||true){for(const o of it('carousel'))act(o.x,o.z,5.9,'sun','Ride',()=>{let b=0,bd=1e9;for(let i=0;i<8;i++){const s=go.ride('carousel',i),d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;b=i;}}G.ride?.(()=>go.ride('carousel',b));say('cheer',o);});
      it('swings').forEach((o,i)=>{for(const s of[0,1]){const[a,b]=loc([o.x,0,o.z,o.ry],s?.85:-.85,0);act(a,b,1.2,'jump','Swing',()=>{G.ride?.(()=>go.ride('swings',i*2+s));say('whoosh',o);});}});}}
  // one Sit button that follows the nearest free seat (benches and cafe chairs)
  const sg=new Map();for(const q of S.seats)if(q.y-.15<.62&&q.k!=='piano'){const k=Math.floor(q.x/4)*4096+Math.floor(q.z/4);let c=sg.get(k);if(!c)sg.set(k,c=[]);c.push(q);}
  let sit=null,sitT=0;const findSeat=()=>{let b=null,bd=1.7;const i0=Math.floor(P.x/4),j0=Math.floor(P.z/4),who=G?.mods?.life?.people||[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of sg.get((i0+i)*4096+j0+j)||[]){const d=Math.hypot(q.x-P.x,q.z-P.z);if(d>=bd)continue;if(who.some(w=>Math.hypot((w.x??w.root?.position.x??1e9)-q.x,(w.z??w.root?.position.z??1e9)-q.z)<.5))continue;bd=d;b=q;}sit=b;};
  if(G?.act)G.act({get x(){return sit?sit.x:1e9;},get z(){return sit?sit.z:1e9;},r:1.7,icon:'sit',label:'Sit',pri:-.8,place:'city',when:()=>!!sit&&!G.busy&&!P.sit&&!P.lock,fn:()=>{const q=sit;if(q)G.ride?.(()=>({x:q.x,y:q.y-K.SEAT,z:q.z,ry:q.ry}));}});
  // surprises far from Stone Street (street-finds.js): one button that follows the nearest one
  FI=createFinds({D:D.find||[],G,P,batch,mat:mSolid,paint,solid,say,puff,now});S.finds=FI.list;S.touchFind=FI.touch;let fnd=null;
  if(G?.act)G.act({get x(){return fnd?fnd.x:1e9;},get z(){return fnd?fnd.z:1e9;},get r(){return fnd?fnd.r:0;},get icon(){return FI.icon(fnd);},get label(){return FI.label(fnd);},pri:-.4,place:'city',when:()=>!!fnd&&!G.busy&&!P.sit&&!P.lock&&!(fnd.q.t>=0),fn:()=>{fnd&&FI.touch(fnd);}});
  let lastX=P.x,lastZ=P.z,chi=-1,wet=0,brush=0;
  const feel=dt=>{const vx=(P.x-lastX)/Math.max(dt,.001),vz=(P.z-lastZ)/Math.max(dt,.001),sp=Math.hypot(vx,vz);lastX=P.x;lastZ=P.z;if(sp>25||P.place&&P.place!=='city')return;if((sitT-=dt)<0){sitT=.25;if(!G?.seat)findSeat();}const t=now();if((wet-=dt)<0)for(const s of sprays){const a=(P.x-s.x)*Math.sin(s.ry)+(P.z-s.z)*Math.cos(s.ry),b=Math.abs((P.x-s.x)*Math.cos(s.ry)-(P.z-s.z)*Math.sin(s.ry));if(a>.3&&a<3.9&&b<.5+a*.25){wet=.45;drops(P.x,.9,P.z,18,1.8);if(sp>.3)say('splash',s);}}
    brush-=dt;aroundMe(P.x,P.z,3,(o,d)=>{const n=o.k.name;if(n==='chimes'){const lx=(P.x-o.x)*Math.cos(o.ry)-(P.z-o.z)*Math.sin(o.ry),lz=(P.x-o.x)*Math.sin(o.ry)+(P.z-o.z)*Math.cos(o.ry);if(Math.abs(lz)<.95&&Math.abs(lx)<1){const k=clamp(Math.round((lx+.77)/.22),0,7);if(k!==chi&&sp>.3){chi=k;go.shake(o.x+Math.cos(o.ry)*lx,o.z-Math.sin(o.ry)*lx,.8);emit('piano',o.x,o.z,SCALE[k]);}}return;}
      if(brush<0&&sp>1.6&&+n.slice(4)>2&&n.startsWith('tree')&&d<2.7&&d>.7){brush=.3;puff(3,P.x-vx*.05,.22,P.z-vz*.05,5,{sp:.6,up:1.5,g:2,per:2.4,r:.35,s0:.036,c:PET});}
      if(o.t.walk&&sp>.8&&d<o.t.r+.12&&!(o.cool>t)){o.cool=t+3.5;o.t.f(o);}});};
  go.update=(dt,p)=>{T+=dt;uEye.value.set(p.x,p.y||0,p.z);const mv=Math.hypot(p.x-lx,p.z-lz);if(mv>2.5||T-lt>1.2||lq!==level){const far=mv>.4||lq!==level;lx=p.x;lz=p.z;lt=T;lq=level;refresh(p.x,p.z);if(far)particles(p.x,p.z,[.3,.45,.6,.8,1,1.15][level]??1);}
    for(const h of uHit.value)if(h.w>0){h.z+=dt;if(h.z>2.8)h.w=0;}if(T-rideT>.3)uSw.value.z=Math.max(0,uSw.value.z-dt*.12);
    {const t=now();let c=0;for(let i=0;i<NBST;i++)if(ends[i]&&ends[i]<t){ends[i]=0;PA.pT.array[i*4+2]=PA.pT.array[i*4+3]=0;PA.pC.array[i*4+3]=0;c=1;}if(c)PA.pT.needsUpdate=PA.pC.needsUpdate=true;}
    Mv.visible=p.x>330||p.z>880||p.x<-200;if(Mv.visible&&((mvT-=dt)<0||level>2)){mvT=.06;move(now());}
    if(p===P)feel(dt);if(FI){fnd=FI.nearest();FI.update(dt);}};
  go.shake=(x,z,k=1)=>{let b=uHit.value[0];for(const h of uHit.value)if(h.w<=0||h.z>b.z)b=h;b.set(x,z,0,k);};
  S.items=items;S.meshes={B,L,Mv,lines,fx,blob,finds:FI.mesh};S.touch=go.touch;S.react=REACT;S.update(0,P);return S;})().catch(e=>{console.error('street',e.stack||e);});
  return S;}
