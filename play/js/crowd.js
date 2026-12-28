// The street crowd: every passer-by, stroller and hand prop on screen is drawn with one call (two with shadows).
//   const crowd = await loadCrowd({scene});  const h = crowd.add({who:'courier', x, y, z, yaw, anim:'idle', speed:0});
//   h.set({x, y, z, yaw, anim, speed, prop, seat, visible, leashTo});  h.look(worldYaw | null);  h.remove();  crowd.update(dt, camera);
//   anim: idle walk jog run (any anim with speed > 0 walks) chat chat2 listen laugh clap dance dance2 wave point cheer shrug crossed hipHands think lookUp
//         read eat guitar photo phone hold carryTray sweep swim jump fall leash sit sitTalk sitEat sitRead sitPhone
//   prop: cup bag phone book camera bagel icecream balloon umbrella guitar tray broom leash none (left out = what fits the anim)
import * as THREE from 'three';import {gz,json,image,clamp,ss,angDiff} from './assets.js';import {mat} from './shade.js';import {tex} from './world.js';import * as Gait from './gait.js';
const MAXP=76,MAXI=MAXP*2+8,TAU=Math.PI*2;
const DECL=`
#include <batching_pars_vertex>
uniform highp sampler2D uBones;attribute vec4 skinIndex,skinWeight;varying float vK,vHue,vHair;
void crowdPos(out vec4 w,out vec3 n){float id=getIndirectIndex(gl_DrawID);mat4 bm=getBatchingMatrix(id);vec3 cd=getBatchingColor(id);
 vK=floor(skinIndex.x/32.);vHue=cd.y;vHair=cd.z;vec3 p=position,m=normal;
 if(vK<6.5){vec4 a=vec4(0.),b=a,c=a;int row=int(cd.x+.5);vec4 si=skinIndex;si.x-=vK*32.;for(int i=0;i<4;i++){float g=skinWeight[i];if(g>0.){int x=int(si[i]+.5)*3;a+=g*texelFetch(uBones,ivec2(x,row),0);b+=g*texelFetch(uBones,ivec2(x+1,row),0);c+=g*texelFetch(uBones,ivec2(x+2,row),0);}}
  vec4 q=vec4(p,1.);p=vec3(dot(a,q),dot(b,q),dot(c,q));m=vec3(dot(a.xyz,m),dot(b.xyz,m),dot(c.xyz,m));}
 else vK=0.;
 w=bm*vec4(p,1.);n=normalize(mat3(bm)*m);}
`;
const PARENT={pelvis:'hips',spine:'pelvis',chest:'spine',neck:'chest',head:'neck'};for(const s of'LR')Object.assign(PARENT,{['clav'+s]:'chest',['shoulder'+s]:'chest',['elbow'+s]:'shoulder'+s,['wrist'+s]:'elbow'+s,['hip'+s]:'hips',['knee'+s]:'hip'+s,['ankle'+s]:'knee'+s,['toe'+s]:'ankle'+s});
// how each move plays: cycles per second (0 = a still pose that breathes), which arms it needs while walking, and what is in the hand
const MOVES={idle:{c:'stand',r:.09},stand:{c:'stand',r:.09},chat:{r:.30,arms:3},chat2:{r:.27,arms:3},listen:{r:.22},laugh:{r:.75},clap:{r:1.9,arms:3},dance:{r:.95},dance2:{r:.85},read:{r:.08,arms:3,prop:'book'},eat:{r:.13,arms:1,prop:'bagel'},guitar:{r:.8,arms:3,prop:'guitar'},sweep:{r:.55,prop:'broom'},swim:{r:.7},jog:{c:'stand',r:.09},run:{c:'stand',r:.09},walk:{c:'stand',r:.09},
 wave:{arms:1},point:{arms:1},cheer:{arms:3},shrug:{arms:3},hold:{arms:3},phone:{arms:1,prop:'phone'},crossed:{arms:3},hipHands:{arms:3},think:{arms:1},photo:{arms:3,prop:'camera'},carryTray:{arms:1,prop:'tray'},lookUp:{},leash:{arms:1,prop:'leash'},fall:{},jump:{},
 sit:{},sitTalk:{r:.28},sitEat:{r:.13,prop:'bagel'},sitRead:{r:.08,prop:'book'},sitPhone:{prop:'phone'},cup:{r:.10,arms:1,prop:'cup'}};
const ALIAS={carry:'hold',work:'hold',tray:'carryTray',think2:'think',selfie:'photo',talk:'chat',camera:'photo'};
const VOICE={child:'child',teen:'teen',old:'old'};
const Q=()=>new THREE.Quaternion(),Qa=Q(),Qb=Q(),Qc=Q(),E=new THREE.Euler(),M=new THREE.Matrix4(),M2=new THREE.Matrix4(),V=new THREE.Vector3(),V2=new THREE.Vector3(),V3=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),UP=new THREE.Vector3(0,1,0),FR=new THREE.Frustum(),SPH=new THREE.Sphere(),C4=new THREE.Vector4();

export async function loadCrowd({scene,base='people/'}={}){
 const [b,H,im]=await Promise.all([gz(base+'crowd.bin'),json(base+'crowd.json'),image(base+'crowd.webp')]),{nv,ni,nf,off}=H,BN=H.bones,NB=BN.length,FS=(NB-1)*4+4,bi=Object.fromEntries(BN.map((n,i)=>[n,i])),par=BN.map((n,i)=>i<2?0:bi[PARENT[n]]);
 const ps=new Int16Array(b,off[0],nv*3),us=new Uint16Array(b,off[1],nv*2),FRM=new Int16Array(b,off[2],nf*FS),ns=new Int8Array(b,off[3],nv*4),si=new Uint8Array(b,off[4],nv*4),sw=new Uint8Array(b,off[5],nv*4),di=new Int32Array(b,off[6],ni),np=Object.keys(H.who).length,REST=new Float32Array(b,off[7],np*NB*3),INV=new Float32Array(b,off[8],np*NB*16);
 const pos=new Float32Array(nv*3),uv=new Uint16Array(nv*2),IX=new Uint32Array(ni);for(let q=0;q<3;q++){let v=0;for(let i=0;i<nv;i++){v=(v+ps[q*nv+i])<<16>>16;pos[i*3+q]=v/12000;}}for(let q=0;q<2;q++){let v=0;for(let i=0;i<nv;i++){v=(v+us[q*nv+i])&65535;uv[i*2+q]=v;}}{let v=0;for(let i=0;i<ni;i++)IX[i]=v+=di[i];}
 // ---- one big batch; every detail level of every person is one entry
 const cut=[];for(const n in H.who)for(const l of H.who[n].lod)cut.push([H.who[n],l,n]);for(const n in H.props)cut.push([H.props[n],H.props[n].lod,n,1]);let tv=0;const map=new Int32Array(nv);
 const pieces=cut.map(([w,[st,ct],n,rigid])=>{const ix=new Uint32Array(ct),use=[];map.fill(-1,w.base,w.base+w.n);for(let i=0;i<ct;i++){const v=w.base+IX[st+i];if(map[v]<0){map[v]=use.length;use.push(v);}ix[i]=map[v];}const c=use.length,P=new Float32Array(c*3),T=new Uint16Array(c*2),N=new Int8Array(c*4),I=new Uint8Array(c*4),W=new Uint8Array(c*4);
  use.forEach((v,i)=>{for(let q=0;q<3;q++){P[i*3+q]=pos[v*3+q];N[i*4+q]=ns[q*nv+v];}T[i*2]=uv[v*2];T[i*2+1]=uv[v*2+1];for(let q=0;q<4;q++){I[i*4+q]=si[q*nv+v];W[i*4+q]=sw[q*nv+v];}I[i*4]+=rigid?224:ns[3*nv+v]*32;});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('uv',new THREE.BufferAttribute(T,2,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));if(rigid)g.computeBoundingSphere();else g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,.1),1.25);tv+=c;return g;});
 const boneTex=new THREE.DataTexture(new Float32Array(NB*3*MAXP*4),NB*3,MAXP,THREE.RGBAFormat,THREE.FloatType);boneTex.needsUpdate=true;const BD=boneTex.image.data;
 const pic=tex(im,{rep:false});pic.wrapS=pic.wrapT=THREE.ClampToEdgeWrapping;
 const m=mat({map:pic,cut:.65,toon:true,double:true,uniforms:{uBones:{value:boneTex}},vert:'crowdPos(w,vN);',pars:'varying float vK,vHue,vHair;',
  frag:`{t.a=1.;al=1.;float k=floor(vK+.5);
   if(k==5.&&vHue!=0.){float y=dot(a,vec3(.299,.587,.114)),i=dot(a,vec3(.596,-.274,-.322)),q=dot(a,vec3(.211,-.523,.312)),c=cos(vHue),s=sin(vHue),i2=i*c-q*s,q2=i*s+q*c;a=max(vec3(y+.956*i2+.621*q2,y-.272*i2-.647*q2,y-1.106*i2+1.703*q2),0.);}
   if(k==3.&&vHair>.5){int j=int(vHair+.5);vec3 t=j==1?vec3(.045,.03,.026):j==2?vec3(.13,.07,.04):j==3?vec3(.30,.16,.07):j==4?vec3(.42,.12,.045):j==5?vec3(.62,.42,.18):vec3(.36,.35,.36);a=t*(.55+.9*smoothstep(0.,.5,sqrt(dot(a,vec3(.34)))));}
   if(k==1.||k==2.)skn=1.;
   if(k==3.){float hb=dot(N,normalize(V+vec3(0.,1.25,0.)));float hs=smoothstep(.80,.90,hb)*(1.-smoothstep(.95,.985,hb))*(1.-smoothstep(.80,.97,N.y));a=mix(a,a*1.5+vec3(.05,.045,.04),hs*.7);}
   if(k==4.)em+=a*.10*(uAmbS+.2);sp=0.;}`});m.vertexShader=DECL+m.vertexShader;
 const depth=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uBones:{value:boneTex}},vertexShader:DECL+'void main(){vec4 w;vec3 n;crowdPos(w,n);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
 const batch=new THREE.BatchedMesh(MAXI,tv,ni,m);batch.name='crowd';batch.frustumCulled=false;batch.sortObjects=true;batch.userData.depth=depth;batch.layers.enable(3);const gid={};pieces.forEach((g,i)=>{const[w,l,n]=cut[i];(gid[n]??=[]).push(batch.addGeometry(g,g.attributes.position.count,g.index.count));g.dispose();});scene?.add(batch);
 // in the shadow picture (seen without perspective from the sun) everybody is drawn with the simplest body
 {const draw=batch.onBeforeRender;batch.onBeforeRender=function(r,s,c,...o){const sh=c.isOrthographicCamera;if(sh)for(const h of all){const g=gid[h.who];batch.setGeometryIdAt(h.id,g[3]??g[2]);}draw.call(this,r,s,c,...o);if(sh)for(const h of all)batch.setGeometryIdAt(h.id,gid[h.who][h.lod]);};}
 batch.setColorAt(batch.addInstance(0),C4.set(0,0,0,0));batch.setVisibleAt(0,false);
 // ---- everybody
 const all=[],rows=Array.from({length:MAXP},(_,i)=>MAXP-1-i),used={};let detail=4,budget=95e3,near=8,far=22,T=0,tick=0;
 const every1=Object.entries(H.who).map(([who,w])=>({who,tags:w.tags,height:w.h,voice:w.voice||VOICE[w.tags[0]]||'adult',wheel:!!w.wheel}));
 // list = people for the street. The swimmers and the lifeguard (tag 'pool') are only in 'everyone', so nobody walks to work in a swim cap.
 const crowd={ready:true,mesh:batch,people:all,everyone:every1,list:every1.filter(q=>!q.tags.includes('pool')),anims:Object.keys(MOVES),props:Object.keys(H.props),stats:{people:0,tris:0,ms:0}};
 crowd.setQuality=d=>{detail=clamp(d|0,0,5);budget=[34e3,48e3,64e3,82e3,105e3,170e3][detail];near=[3.5,4.5,5.5,7,9,13][detail];far=[12,14,17,20,24,34][detail];};crowd.setQuality(4);
 const rd=(f,i,q)=>{const o=f*FS+i*4;return q.set(FRM[o]/32767,FRM[o+1]/32767,FRM[o+2]/32767,FRM[o+3]/32767);};
 // clip c at phase ph into quaternion array out; arms: 0 whole body, 1 right arm, 2 left arm, 3 both
 const armBit=BN.map(n=>/^(clav|shoulder|elbow|wrist)/.test(n)?(n.endsWith('R')?1:2):0);
 function sample(c,ph,out,hip,arms=0){const n=c[1];let a=0,b2=0,k=0;if(n>1){const x=((ph%1)+1)%1*n;a=Math.floor(x)%n;b2=(a+1)%n;k=x-Math.floor(x);}const f0=c[0]+a,f1=c[0]+b2;for(let i=1;i<NB;i++){if(arms&&!(armBit[i]&arms))continue;rd(f0,i-1,out[i]);if(k>0)out[i].slerp(rd(f1,i-1,Qb),k);out[i].normalize();}
  if(!arms&&hip){const o=f0*FS+(NB-1)*4,p=f1*FS+(NB-1)*4;hip.set(FRM[o]+(FRM[p]-FRM[o])*k,FRM[o+1]+(FRM[p+1]-FRM[o+1])*k,FRM[o+2]+(FRM[p+2]-FRM[o+2])*k).multiplyScalar(1e-4);}}
 const rot=(q,x,y,z)=>q.multiply(Qc.setFromEuler(E.set(x,y,z)));
 crowd.add=(o={})=>{const who=H.who[o.who]?o.who:crowd.list[(Math.random()*crowd.list.length)|0].who,w=H.who[who];if(!rows.length){console.warn('crowd is full');}const row=rows.length?rows.pop():0,copies=used[who]=(used[who]||0)+1;
  const id=batch.addInstance(gid[who][2]),CL=H.sets[w.set],rest=[],inv=[];for(let i=0;i<NB;i++){const a=(w.i*NB+i)*3;rest.push(new THREE.Vector3(REST[a],REST[a+1],REST[a+2]));inv.push(new THREE.Matrix4().fromArray(INV,(w.i*NB+i)*16));}
  const h={who,w,id,row,sole:0,x:0,y:0,z:0,yaw:0,anim:'idle',speed:0,prop:undefined,seat:.46,visible:true,distance:99,height:w.h,phase:Math.random(),t:Math.random()*50,hue:o.hue??(copies>1?((copies*2.399)%TAU)-Math.PI:0),lod:2,leashTo:null,cur:BN.map(Q),tgt:BN.map(Q),from:BN.map(Q),hip:new THREE.Vector3(0,.88,0),hipT:new THREE.Vector3(0,.88,0),hipF:new THREE.Vector3(0,.88,0),W:BN.map(()=>new THREE.Matrix4()),blend:1,key:'',gait:Gait.newPose(),lookT:null,lk:0,world:new THREE.Matrix4(),pid:-1,pname:null,first:true,seed:Math.random()*99,gone:false};
  h.hair=o.hair??(copies>1&&!/hijab|turban|runner/.test(who)?1+(copies*2+who.length)%6:0);batch.setColorAt(id,C4.set(row,h.hue,h.hair,0));
  h.set=q=>{for(const k in q)if(k==='ry')h.yaw=q.ry;else if(k in h||k==='prop')h[k]=q[k];return h;};h.look=y=>{h.lookT=y??null;return h;};h.color=a=>{h.hue=a;batch.setColorAt(id,C4.set(row,a,h.hair,0));};
  // world matrix of a bone, for things worn or carried that this file does not know about
  h.bone=(n,out=new THREE.Matrix4())=>out.multiplyMatrices(h.world,h.W[bi[n]]);
  h.remove=()=>{if(h.gone)return;h.gone=true;used[who]--;batch.deleteInstance(id);if(h.pid>=0)batch.deleteInstance(h.pid);h.pid=-1;rows.push(row);all.splice(all.indexOf(h),1);};
  const S=w.scale,own=w.own||{},clips=CL.clips,stride=CL.stride,thigh=rest[bi.kneeL].length(),sole=h.sole=.88+rest[bi.hipL].y+rest[bi.kneeL].y+rest[bi.ankleL].y;
  h.pose=dt=>{h.t+=dt;let an=ALIAS[h.anim]||h.anim;const sp=Math.abs(h.speed),go=sp>.18&&!/^sit|swim|jump|fall/.test(an);let mv=MOVES[an],base,arms=null,ab=0,prop=h.prop,rw=0,amp=1,fly=0;
   if(w.wheel){if(sp>.1&&own.push){base=own.push;h.phase+=dt*h.speed/(1.05*S);}else base=own.sit;mv=mv||{};an=go?'push':'sit';prop=undefined;}
   else if(go||!mv){base=go?own.walk||clips.walk:clips.stand;if(go){rw=ss(1.9,2.7,sp);amp=Math.min(1,.34+.66*sp/1.05);h.phase+=Math.sign(h.speed||1)*dt*(sp/(stride.walk*S*amp)*(1-rw)+Gait.rate(sp,S)*rw);}else h.phase+=dt*.09;if(mv?.arms&&clips[an]){arms=clips[an];ab=mv.arms;h.ph2=(h.ph2||0)+dt*(mv.r||0);}an=go?'walk':'idle';}
   else if(an==='jump'){base=clips.stand;h.phase+=dt*1.25;const u=((h.phase%1)+1)%1;rw=1;fly=u<.5?1-Math.abs(u*4-1)**2:0;if(u<.5)Gait.jump(h.gait,1-u*4,0);else Gait.land(h.gait,Math.sin((u-.5)*TAU)**2*.55);}
   else{base=clips[mv.c||an]||clips.stand;h.phase+=dt*(mv.r||0);}
   if(prop===undefined)prop=mv?.prop||null;if(prop==='none'||!H.props[prop])prop=null;if(prop==='leash'&&!h.leashTo)prop=null;
   if(prop==='cup'&&!arms&&an!=='cup'&&!w.wheel){arms=clips.cup;ab=1;h.ph2=go?0:h.t*.09;}if(prop==='icecream'&&!arms){arms=clips.cup;ab=1;h.ph2=go?0:h.t*.12;}if((prop==='phone')&&!arms&&!/phone|sitPhone/i.test(an)){arms=clips.phone;ab=1;}if((prop==='balloon'||prop==='umbrella')&&!arms){arms=clips.up;ab=1;h.ph2=0;}if(prop==='leash'&&!arms){arms=clips.leash;ab=1;}if(prop==='tray'&&!arms&&an!=='carryTray'){arms=clips.carryTray;ab=1;}if(prop==='camera'&&!arms&&an!=='photo'){prop=null;}if(prop==='book'&&!/read/i.test(an)){arms=clips.hold;ab=3;}if(prop==='guitar'&&an!=='guitar')prop=null;
   const sit=/^sit/.test(an)&&!w.wheel,tg=h.tgt;sample(base,h.phase,tg,h.hipT);if(amp<1){const o=clips.stand[0]*FS;for(let i=1;i<NB;i++)tg[i].slerp(rd(clips.stand[0],i-1,Qb),1-amp);h.hipT.lerp(V.set(FRM[o+(NB-1)*4],FRM[o+(NB-1)*4+1],FRM[o+(NB-1)*4+2]).multiplyScalar(1e-4),1-amp);}
   if(rw>0){if(go)Gait.run(h.gait,h.phase,sp);const q=h.gait.q;for(let i=1;i<NB;i++){const k=q[BN[i]];if(k)tg[i].slerp(k,rw);}h.hipT.lerp(V.set(h.gait.x,h.gait.y+fly*.26,h.gait.z),rw);}
   if(own.arms&&go)for(const n of['pelvis','spine','chest'])tg[bi[n]].slerp(rd(clips.stand[0],bi[n]-1,Qb),.85);
   if(arms)sample(arms,h.ph2||0,tg,null,ab);if(own.arms&&!sit)sample(own.arms,0,tg,null,3);if(own.armR&&!sit&&!arms&&(an==='idle'||an==='stand'))sample(own.armR,0,tg,null,1);
   if(prop==='bag'&&!(ab&2)){tg[bi.shoulderL].slerp(rd(clips.stand[0],bi.shoulderL-1,Qa),.75);tg[bi.elbowL].slerp(rd(clips.stand[0],bi.elbowL-1,Qa),.8);tg[bi.wristL].copy(rd(clips.stand[0],bi.wristL-1,Qa));}
   // life on top: breathing, small glances, a waving hand, bounce
   const t=h.t+h.seed,still=!go;if(still){const br=Math.sin(t*1.75)*.02;rot(tg[bi.chest],br,0,0);rot(tg[bi.head],-br*.6,(Math.sin(t*.41)+Math.sin(t*.97+2))*.07,Math.sin(t*.53)*.02);}
   if((ALIAS[h.anim]||h.anim)==='wave'){rot(tg[bi.elbowR],0,0,Math.sin(t*9)*.30);}if(an==='cheer'){rot(tg[bi.chest],Math.sin(t*15)*.05,0,0);}
   if(sit){const dy=(h.seat+.075*S-h.hipT.y*S)/S,d=clamp(dy/thigh,-.3,.42),a=Math.asin(d);h.hipT.y+=dy;for(const s of['L','R']){tg[bi['hip'+s]].premultiply(Qc.setFromEuler(E.set(a,0,0)));tg[bi['knee'+s]].premultiply(Qc.setFromEuler(E.set(-a,0,0)));}if(dy>thigh*.42){const sw=Math.sin(t*2.2)*.16;rot(tg[bi.kneeL],sw,0,0);rot(tg[bi.kneeR],-sw,0,0);}}
   // head and neck turn toward a point of interest
   const want=h.lookT==null?0:clamp(angDiff(h.yaw,h.lookT),-1.22,1.22);h.lk+=(want-h.lk)*Math.min(1,dt*6);if(Math.abs(h.lk)>.004){tg[bi.neck].premultiply(Qc.setFromEuler(E.set(0,h.lk*.35,0)));tg[bi.head].premultiply(Qc.setFromEuler(E.set(0,h.lk*.55,0)));if(still)tg[bi.chest].premultiply(Qc.setFromEuler(E.set(0,h.lk*.10,0)));}
   // blend from the last pose whenever the move changes
   const key=an+(arms?ab+(ALIAS[h.anim]||h.anim):'')+(prop||'');if(h.first){h.first=false;h.key=key;h.blend=1;}else if(key!==h.key){h.key=key;h.blend=0;for(let i=1;i<NB;i++)h.from[i].copy(h.cur[i]);h.hipF.copy(h.hip);}
   if(h.blend<1){h.blend=Math.min(1,h.blend+dt/.22);const k=ss(0,1,h.blend);for(let i=1;i<NB;i++)h.cur[i].slerpQuaternions(h.from[i],tg[i],k);h.hip.lerpVectors(h.hipF,h.hipT,k);}else{for(let i=1;i<NB;i++)h.cur[i].copy(tg[i]);h.hip.copy(h.hipT);}
   // bones to world of the body, then one texture row
   const W=h.W;let o=h.row*NB*12;for(let i=1;i<NB;i++){const n=BN[i];let p=rest[i];if(i===1)p=h.hip;else if(n==='shoulderL'||n==='shoulderR'){const c=bi[n==='shoulderL'?'clavL':'clavR'];p=V.copy(rest[i]).sub(rest[c]).applyQuaternion(h.cur[c]).add(rest[c]);}M.compose(p,h.cur[i],ONE);if(i===1)W[1].copy(M);else W[i].multiplyMatrices(W[par[i]],M);}
   const plant=(1-rw)*(sit||w.wheel||an==='swim'||an==='fall'?0:1);if(plant>0){let low=9;for(const a of[W[bi.ankleL].elements,W[bi.ankleR].elements])for(const z of[-.055,.14])low=Math.min(low,a[13]-a[5]*sole+a[9]*z);low*=plant;if(an==='cheer')low-=Math.abs(Math.sin(t*7.5))*.06;for(let i=1;i<NB;i++)W[i].elements[13]-=low;}
   for(let i=0;i<NB;i++,o+=12){const e=(i?M.multiplyMatrices(W[i],inv[i]):M.identity()).elements;BD[o]=e[0];BD[o+1]=e[4];BD[o+2]=e[8];BD[o+3]=e[12];BD[o+4]=e[1];BD[o+5]=e[5];BD[o+6]=e[9];BD[o+7]=e[13];BD[o+8]=e[2];BD[o+9]=e[6];BD[o+10]=e[10];BD[o+11]=e[14];}
   h.propNow=prop;};
  h.place=()=>{h.world.compose(V.set(h.x,h.y,h.z),Qa.setFromAxisAngle(UP,h.yaw),V2.set(S,S,S));batch.setMatrixAt(id,h.world);
   const p=h.propNow;if(p!==h.pname){if(h.pid>=0&&!p){batch.deleteInstance(h.pid);h.pid=-1;}if(p){if(h.pid<0){h.pid=batch.addInstance(gid[p][0]);batch.setColorAt(h.pid,C4.set(0,0,0,0));}else batch.setGeometryIdAt(h.pid,gid[p][0]);}h.pname=p;}
   if(h.pid<0)return;const at=H.props[p].at,W=h.W;
   if(at==='R'||at==='L')M.multiplyMatrices(h.world,W[bi['wrist'+at]]);
   else if(at==='chest')M.multiplyMatrices(h.world,W[bi.chest]);
   else{const hand=(s,out)=>out.set(0,-.085,.0).applyMatrix4(W[bi['wrist'+s]]).applyMatrix4(h.world);hand('R',V);
    if(at==='2'){hand('L',V2);V.add(V2).multiplyScalar(.5);V3.set(0,.03,0).applyMatrix4(W[bi.head]).applyMatrix4(h.world).sub(V).normalize();const tilt=p==='book'?Math.atan2(V3.y,Math.hypot(V3.x,V3.z))*.75:0;M.compose(V,Qa.setFromEuler(E.set(tilt,h.yaw,0,'YXZ')),V2.set(1,1,1));}
    else if(at==='stick'){hand('L',V2);V2.sub(V).normalize();M.compose(V,Qa.setFromUnitVectors(UP,V2),V3.set(1,1,1));}
    else if(at==='line'){const L=h.leashTo;V2.set(L.x,L.y,L.z).sub(V);const len=V2.length()||.01;M.compose(V,Qa.setFromUnitVectors(UP,V2.divideScalar(len)),V3.set(1,len,1));}
    else M.compose(V,Qa.setFromEuler(E.set(Math.sin(h.t*1.3)*.05,h.yaw,Math.sin(h.t*1.1)*.05,'YXZ')),V2.set(1,1,1));}
   batch.setMatrixAt(h.pid,M);};
  all.push(h);h.set(o);h.pose(0);h.propNow&&0;h.place();return h;};
 crowd.update=(dt,camera)=>{const t0=performance.now();T+=dt;tick++;let left=budget,on=0,tri=0;FR.setFromProjectionMatrix(M2.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const cp=camera.position,zoom=clamp(62/(camera.fov||62),.5,3);
  for(const h of all){h.distance=Math.hypot(h.x-cp.x,h.y+1-cp.y,h.z-cp.z);SPH.center.set(h.x,h.y+.9,h.z);SPH.radius=1.4;h.seen=h.visible&&FR.intersectsSphere(SPH);}
  const line=all.filter(h=>h.seen).sort((a,b)=>a.distance-b.distance);let wait=0;for(const h of line)wait+=h.w.lod[2][1]/3;
  for(const h of line){const L=h.w.lod,d=h.distance/zoom,k=h.lod===0?1.12:1,k1=h.lod<=1?1.1:1;let l=d<near*k?0:d<far*k1?1:2;const low=L[2][1]/3;wait-=low;while(l<2&&L[l][1]/3+wait>left)l++;const n=L[l][1]/3;left-=n;tri+=n;on++;h.next=l;}
  for(const h of all){const l=h.seen?h.next:Math.max(1,h.lod);if(l!==h.lod){h.lod=l;batch.setGeometryIdAt(h.id,gid[h.who][l]);}if(h.vis!==h.visible){h.vis=h.visible;batch.setVisibleAt(h.id,!!h.visible);}
   // people far away or behind the camera move with fewer steps
   h.late=(h.late||0)+dt;const every=h.seen?(h.distance<26?1:h.distance<45?2:3):h.distance<16?2:6;if((tick+h.row)%every===0||h.first){h.pose(h.late);h.late=0;}h.place();if(h.pid>=0)batch.setVisibleAt(h.pid,!!h.visible&&h.distance<34);}
  boneTex.needsUpdate=true;crowd.stats.people=on;crowd.stats.tris=tri;crowd.stats.ms+=(performance.now()-t0-crowd.stats.ms)*.1;};
 return crowd;}
