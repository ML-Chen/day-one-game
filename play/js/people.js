// People behind one small interface, so the models can be swapped later.
//   await loadPerson('kid0') ; const p = person('kid0',{tint,hat}) ; p.root (THREE.Group) ; p.update(dt,{anim,speed,carry}) ; p.lod(distance)
import * as THREE from 'three';import {gz,json,image,clamp,lerp,ss} from './assets.js';import {mat,U} from './shade.js';import {tex} from './world.js';import {hatMesh} from './hats.js';import * as Gait from './gait.js';
let IDX=null;const LIB=new Map();
export const HATS=['none','beanie','cap','bucket','headphones','beret','helmet','crown'],COLORS=['#f2843a','#e0483e','#f3c23c','#4fa36b','#2f8f9d','#3f6fd1','#8a5cc2','#e583a8'];
export async function index(){return IDX??=await json('people/people.json');}
export const SKINS=['#f7dcc4','#f0c6a0','#dfa878','#c98d62','#a86f47','#8a5638','#66402b','#472c1f'],HAIRS=['tousled','curly','bob','fade','hijab','ponytail','crop','fluffy'],HAIR_COLORS=['#1f1a1c','#3d2a20','#6b4226','#a8552c','#c99a56','#e8cf9a','#8f8a92','#d8557f','#3f9fb0','#6f58b8'];
const SK0=new THREE.Color(0xf0c6a0),HC0=new THREE.Color(0xc4c4c4),ratio=(c,b)=>{const k=new THREE.Color(c);return new THREE.Vector3(k.r/b.r,k.g/b.g,k.b/b.b);};
const material=(map,tint,hatY=9,skin=null,hair=null)=>{const m=mat({map,cut:.65,toon:true,double:true,uniforms:{uTint:{value:new THREE.Color(tint??0xffffff)},uHatY:{value:hatY},uSkinK:{value:skin?ratio(skin,SK0):new THREE.Vector3(1,1,1)},uHairK:{value:hair?ratio(hair,HC0):new THREE.Vector3(1,1,1)}},pars:'varying float vK,vBY;uniform vec3 uTint;uniform float uHatY;uniform vec3 uSkinK,uHairK;',
  frag:`{t.a=1.;al=1.;float k=floor(vK+.5);if(k==3.&&vBY>uHatY)discard;if(k>4.5)a*=uTint;if(k==1.||k==2.)a*=mix(vec3(1.),uSkinK,k==1.?1.:smoothstep(.10,.30,dot(a,vec3(.34))));if(k==3.)a*=uHairK;
   if(k==1.||k==2.)a=mix(a,a*vec3(1.10,1.0,.96),.6);
   if(k==3.){float hb=dot(N,normalize(V+vec3(0.,1.25,0.)));float hs=smoothstep(.80,.90,hb)*(1.-smoothstep(.95,.985,hb))*(1.-smoothstep(.80,.97,N.y));a=mix(a,a*1.5+vec3(.05,.045,.04),hs*.7);}
   if(k==4.)em+=a*.10*(uAmbS+.2);sp=0.;}`});
  m.vertexShader=m.vertexShader.replace('varying vec2 vU;','varying vec2 vU;attribute float aK;varying float vK,vBY;').replace('vU=uv;','vU=uv;vK=aK;vBY=position.y;');return m;};
export async function loadPerson(name){if(LIB.has(name))return LIB.get(name);const P=(async()=>{const h=(await index())[name];if(!h)throw Error('no person '+name);const[b,im]=await Promise.all([gz(`people/${name}.bin`),image(`people/${name}.webp`)]);const n=h.v,o=h.off;
  const ps=new Int16Array(b,o[0],n*3),us=new Uint16Array(b,o[1],n*2),fr=new Int16Array(b,o[2],h.nf*((h.bones.length-1)*4+4)),ns=new Int8Array(b,o[3],n*4),si=new Uint8Array(b,o[4],n*4),sw=new Uint8Array(b,o[5],n*4);
  const pos=new Float32Array(n*3),uv=new Uint16Array(n*2),nor=new Int8Array(n*4),k=new Uint8Array(n*4),I=new Uint8Array(n*4),W=new Uint8Array(n*4);for(let q=0;q<3;q++){let v=0;for(let i=0;i<n;i++){v=(v+ps[q*n+i])<<16>>16;pos[i*3+q]=v/12000;}}for(let q=0;q<2;q++){let v=0;for(let i=0;i<n;i++){v=(v+us[q*n+i])&65535;uv[i*2+q]=v;}}
  for(let i=0;i<n;i++){for(let q=0;q<3;q++)nor[i*4+q]=ns[q*n+i];k[i*4]=ns[3*n+i];for(let q=0;q<4;q++){I[i*4+q]=si[q*n+i];W[i*4+q]=sw[q*n+i];}}
  const at={position:new THREE.BufferAttribute(pos,3),normal:new THREE.BufferAttribute(nor,4,true),uv:new THREE.BufferAttribute(uv,2,true),aK:new THREE.BufferAttribute(k,4),skinIndex:new THREE.BufferAttribute(I,4),skinWeight:new THREE.BufferAttribute(W,4,true)};
  const geos=h.lod.map((l,j)=>{const d=new Int32Array(b,o[6+j],l[1]),x=new Uint16Array(l[1]);let v=0;for(let i=0;i<l[1];i++)x[i]=v+=d[i];const g=new THREE.BufferGeometry();for(const a in at)g.setAttribute(a,at[a]);g.setIndex(new THREE.BufferAttribute(x,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.85,0),1.25);return g;});
  const map=tex(im,{rep:false});map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping;const mats=new Map();return{h,geos,fr,map,mat:(t,hy=9,sk=null,hc=null)=>{const id=[t??'-',hy,sk,hc].join('|');if(!mats.has(id))mats.set(id,material(map,t,hy,sk,hc));return mats.get(id);}};})();LIB.set(name,P);const L=await P;LIB.set(name,L);return L;}
export const loaded=n=>{const l=LIB.get(n);return l&&!l.then?l:null;};
const mixN=(a,b,k)=>a+(b-a)*k,Qa=new THREE.Quaternion(),Qb=new THREE.Quaternion(),Qc=new THREE.Quaternion(),Qd=new THREE.Quaternion(),EU=new THREE.Euler(),AX=new THREE.Vector3(1,0,0);
const ARMS=new Set(['clavL','shoulderL','elbowL','wristL','clavR','shoulderR','elbowR','wristR']);
export function person(name,{tint=null,hat='none',lod=0,skin=null,hair=null}={}){const L=loaded(name);if(!L)return null;const h=L.h,root=new THREE.Group(),body=new THREE.Group();body.scale.setScalar(h.scale);root.add(body);
  const bones=h.bones.map(b=>{const q=new THREE.Bone();q.name=b.n;q.position.fromArray(b.r);return q;}),inv=h.bones.map(b=>b.inv?new THREE.Matrix4().fromArray(b.inv):new THREE.Matrix4());h.bones.forEach((b,i)=>{if(b.p>=0)bones[b.p].add(bones[i]);});body.add(bones[0]);
  const mesh=new THREE.SkinnedMesh(L.geos[lod],L.mat(tint,9,skin,hair));mesh.bind(new THREE.Skeleton(bones,inv),new THREE.Matrix4());mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.85,0),1.4);mesh.layers.enable(3);body.add(mesh);
  const nb=bones.length-1,FS=nb*4+4,B=Object.fromEntries(bones.map(b=>[b.name,b]));const self={root,body,mesh,bones:B,name,h,phase:Math.random(),cur:bones.slice(1).map(()=>new THREE.Quaternion()),hip:new THREE.Vector3().fromArray(h.bones[1].r),t:Math.random()*9,first:true,level:lod,wheel:h.wheel,hatM:null,anim:'idle',look:0,gait:Gait.newPose(),was:'',rt:9,landT:0,lead:'R',steps:0};
  const read=(f,i,q)=>{const o=f*FS+i*4;return q.set(L.fr[o]/32767,L.fr[o+1]/32767,L.fr[o+2]/32767,L.fr[o+3]/32767).normalize();},hipAt=(f,v)=>{const o=f*FS+nb*4;v.set(L.fr[o]/1e4,L.fr[o+1]/1e4,L.fr[o+2]/1e4);return v;};
  const clip=(n,ph)=>{const c=h.clips[n]||h.clips.stand||h.clips.sit;if(c[1]<2)return[c[0],c[0],0];const x=((ph%1)+1)%1*c[1],i=Math.floor(x);return[c[0]+i%c[1],c[0]+(i+1)%c[1],x-i];};const Ha=new THREE.Vector3(),Hb=new THREE.Vector3(),Ht=new THREE.Vector3();
  self.lod=d=>{const l=d<9?0:d<26?1:2;const q=Math.max(l,self.minLod||0);if(q!==self.level){self.level=q;mesh.geometry=L.geos[q];}};
  const reskin=()=>{mesh.material=L.mat(tint,{beanie:1.605,cap:1.605,bucket:1.60,helmet:1.60,beret:1.63}[self.hat]??9,skin,hair);};self.setTint=t=>{tint=t;reskin();};self.setLook=l=>{skin=l.skin??skin;hair=l.hair??hair;if(l.tint!==undefined)tint=l.tint;reskin();};
  self.setHat=n=>{if(self.hatM){self.hatM.removeFromParent();self.hatM=null;}const m=hatMesh(n);if(m){B.head.add(m);self.hatM=m;m.layers.enable(3);}self.hat=n;reskin();};if(hat!=='none')self.setHat(hat);
  // anim: idle walk run jump sit wave cheer shrug point carry work hold phone crossed hipHands think ; speed in m/s sets the step rate
  self.update=(dt,{anim='idle',speed=0,carry=false,vy=0}={})=>{self.t+=dt;self.anim=anim;let base='stand',top=null;const moving=speed>.25;
    if(self.wheel)base='sit';else if(anim==='sit')base='sit';else if(anim==='swim')base=h.clips.swim?'swim':'sit';else if(anim==='jump')base='stand';else if(anim==='walk'||anim==='run'||moving)base='walk';
    const st=h.h/1.7;const air=anim==='jump'&&!self.wheel;
    // from a fast walk upward people run; both start with the right foot touching the ground. Slow walks take smaller steps, so feet never slide.
    const wa=h.stride?Math.min(1,.34+.66*speed/1.05):1,step=h.stride?h.stride*wa:.95+.31*speed;
    let rw=base==='walk'?ss(1.9,2.7,speed):0;if(base==='walk'){const p0=self.phase;self.phase+=dt*mixN(speed/(step*st),Gait.rate(speed,st),rw);if(Math.floor(self.phase*2)!==Math.floor(p0*2))self.steps++;}
    const mode=air?'air':rw>.5?'run':base;if(mode!==self.was){if(air){const p=((self.phase%1)+1)%1;self.lead=p<.5?'L':'R';}else if(self.was==='air'){if(speed>2.6)self.phase=self.lead==='R'?.02:.52;else self.landT=.34;}self.was=mode;self.rt=0;}self.rt+=Math.abs(dt);if(self.landT>0)self.landT-=Math.abs(dt);
    const lk=!air&&self.landT>0&&speed<1.5?self.landT/.34:0,pose=air?Gait.jump(self.gait,vy/4.4,speed,self.lead):rw>0?Gait.run(self.gait,self.phase,speed):lk>0?Gait.land(self.gait,lk>.72?1-(lk-.72)/.28*.45:Math.sin(lk/.72*Math.PI/2)**2):null,pw=air?1:rw>0?rw:lk>0?1:0;
    const map={wave:'wave',cheer:'cheer',shrug:'shrug',point:'point',carry:'hold',work:'hold',hold:'hold',phone:'phone',crossed:'crossed',hipHands:'hipHands',think:'think',photo:'photo',tray:'carryTray'};top=map[anim]||(carry==='tray'&&h.clips.carryTray?'carryTray':carry?'hold':null);if(top&&!h.clips[top])top='hold';if(self.wheel)top=null;
    if(base==='swim')self.phase+=dt*(.5+speed*.35);const ph=self.phase,[f0,f1,k]=clip(base,ph),ft=top?h.clips[top]?.[0]:null,s=self.first?1:1-Math.exp(-Math.abs(dt)*(pw>.5?20+55*Math.min(1,self.rt/.16):base==='stand'?11:20));self.first=false;const breathe=Math.sin(self.t*1.7)*.018,full=top&&!moving&&base==='stand'&&!pw;
    for(let i=0;i<nb;i++){const n=h.bones[i+1].n;if(ft!=null&&(full||ARMS.has(n)))read(ft,i,Qa);else{read(f0,i,Qa);if(k>0)Qa.slerp(read(f1,i,Qb),k);if(wa<1&&base==='walk')Qa.slerp(read(h.clips.stand[0],i,Qb),1-wa);if(pw>0&&pose.q[n])Qa.slerp(pose.q[n],pw);}
      if(!moving&&!pw){if(n==='chest')Qa.multiply(Qc.setFromAxisAngle(AX,breathe));else if(n==='head')Qa.multiply(Qc.setFromEuler(EU.set(breathe*.5,Math.sin(self.t*.43)*.10+self.look,0)));}
      if(anim==='wave'&&n==='elbowR')Qa.multiply(Qc.setFromEuler(EU.set(0,0,Math.sin(self.t*9)*.28)));if(anim==='cheer'&&n==='chest')Qa.multiply(Qc.setFromAxisAngle(AX,Math.sin(self.t*10)*.08));
      const c=self.cur[i];s>=1?c.copy(Qa):c.slerp(Qa,s);bones[i+1].quaternion.copy(c);}
    hipAt(full?ft:f0,Ha);if(k>0&&!full)Ha.lerp(hipAt(f1,Hb),k);if(wa<1&&base==='walk'&&!full)Ha.lerp(hipAt(h.clips.stand[0],Hb),1-wa).y+=wa*(1-wa)*.075;if(pw>0)Ha.lerp(Ht.set(pose.x,pose.y,pose.z),pw);if(anim==='cheer')Ha.y+=Math.abs(Math.sin(self.t*8))*.07;s>=1?self.hip.copy(Ha):self.hip.lerp(Ha,s);B.hips.position.copy(self.hip);};
  self.update(.01);return self;}

// One person from the five look numbers used by the game and by friends in the same city.
export async function fromLook(l){const k=n=>Math.max(0,n|0),i=k(l.hair)%HAIRS.length,name='kid'+i;await loadPerson(name);return person(name,{tint:COLORS[k(l.color)]||COLORS[0],hat:HATS[k(l.hat)]||'none',skin:SKINS[k(l.skin)]||SKINS[1],hair:HAIR_COLORS[k(l.hairColor)]||HAIR_COLORS[1]});}
