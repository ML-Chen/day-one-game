// A person placed by a story (customer, neighbour, friend). Uses the crowd module when it is there, else the baked single people.
import * as People from './people.js';import {blobAt} from './shadow.js';import {groundY} from './nav.js';import {angDiff,clamp,lerp} from './assets.js';import {P} from './player.js';
const live=new Set();let crowd=null;export const useCrowd=c=>{crowd=c;};
const MAPSIT={sitTalk:'sit',sitEat:'sit',sitRead:'sit',sitPhone:'sit'};
export async function actor(who,o={}){const has=crowd?.list?.some(q=>q.who===who);let h=null,p=null;if(has)h=crowd.add({who,x:o.x||0,y:o.y||0,z:o.z||0,yaw:o.ry||0,anim:o.anim||'idle',speed:0});else if(o.look){p=await People.fromLook(o.look);actor.scene.add(p.root);}else{await People.loadPerson(who);p=People.person(who,{lod:0});actor.scene.add(p.root);}
  const a={who,x:0,y:null,z:0,ry:0,anim:'idle',sp:0,path:null,h,p,height:h?(crowd.list.find(q=>q.who===who)?.height||1.7):p.h.h,look:true,vis:true,shadow:true,...o};
  a.walk=(pts,sp=1.4)=>{a.sp0=sp;a.path=pts.slice();return new Promise(r=>{a.done?.();a.done=r;});};a.remove=()=>{if(!live.delete(a))return;a.done?.();h?.remove();p?.root.removeFromParent();};a.sitting=()=>/^sit/.test(a.anim)&&!a.path;a.top=()=>(a.y||0)+(a.sitting()?a.height*.76:a.height)+.12;live.add(a);return a;}
export function tickActors(dt,cam){for(const a of live){let sp=0;if(a.path?.length){const[tx,tz]=a.path[0],dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);if(d<.12+a.sp0*dt){a.path.shift();if(!a.path.length){a.path=null;const f=a.done;a.done=null;f?.();}}else{sp=a.sp0;const h=Math.atan2(dx,dz);a.ry+=angDiff(a.ry,h)*Math.min(1,dt*9);const m=Math.min(d,sp*dt);a.x+=dx/d*m;a.z+=dz/d*m;}}
    if(!a.path&&a.sp1)sp=a.sp1;a.sp=sp;const cd0=Math.hypot(cam.position.x-a.x,cam.position.z-a.z),seen=a.vis&&cd0>.95;const y=a.fy??groundY(a.x,a.z);a.y=a.y==null?y:lerp(a.y,y,1-Math.exp(-dt*12));let lk=0;const pd=Math.hypot(P.x-a.x,P.z-a.z);if(a.look&&pd<9){lk=angDiff(a.ry,Math.atan2(P.x-a.x,P.z-a.z));lk=Math.abs(lk)>1.8?0:clamp(lk,-1.1,1.1);}
    if(a.h){a.h.set({x:a.x,y:a.y,z:a.z,yaw:a.ry,anim:sp>0?(sp>3?'run':'walk'):a.anim,speed:sp,prop:a.prop,visible:seen});a.h.look?.(lk?a.ry+lk:null);}
    else{const p=a.p,cd=Math.hypot(cam.position.x-a.x,cam.position.z-a.z);p.root.visible=seen&&cd<110;if(p.root.visible){p.root.position.set(a.x,a.y,a.z);p.root.rotation.y=a.ry;p.lod(cd*.8);p.look=lerp(p.look,lk,1-Math.exp(-dt*6));p.update(dt,{anim:MAPSIT[a.anim]||a.anim,speed:sp});}}
    if(a.shadow&&a.vis)blobAt(a.x,a.y,a.z,.75);}}
export const actors=live;
