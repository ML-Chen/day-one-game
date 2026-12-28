// Passers-by: where they walk, wait, sit and chat. Drawing comes from crowd.js if it is there, otherwise from people.js.
import {P} from './player.js';import * as nav from './nav.js';import * as People from './people.js';import {json,rng,clamp,angDiff,lerp} from './assets.js';import {blobAt} from './shadow.js';
const CAST=['p12','p14','p22','p25','p31','p33','p36','p47','p57','p63','p77','p81','p90','p104','p118','p125','p131'];
export async function createLife({scene,cam,traffic}){const N=await json('data/paths.json'),n=N.n,adj=n.map(()=>[]);for(const[a,b,c]of N.e){let x=null;if(c&&traffic){const mx=(n[a][0]+n[b][0])/2,mz=(n[a][1]+n[b][1])/2;let bd=4;for(const t of traffic.crossings){const ux=t.bx-t.ax,uz=t.bz-t.az,q=clamp(((mx-t.ax)*ux+(mz-t.az)*uz)/(ux*ux+uz*uz||1),0,1),d=Math.hypot(t.ax+ux*q-mx,t.az+uz*q-mz);if(d<bd){bd=d;x=t;}}}adj[a].push([b,x]);adj[b].push([a,x]);}
  const R=rng(77),all=[],api={people:all,max:26,ready:false};let next=0,wT=0;const pool=[];
  const loadSome=async()=>{for(const c of CAST){try{await People.loadPerson(c);pool.push(c);}catch{}await new Promise(r=>setTimeout(r,30));}api.ready=true;};loadSome();
  const cell=new Map();n.forEach((p,i)=>{const k=(p[0]>>4)+','+(p[1]>>4);(cell.get(k)||cell.set(k,[]).get(k)).push(i);});
  const nodesNear=(x,z,r0,r1)=>{const o=[],c=Math.ceil(r1/16);for(let i=-c;i<=c;i++)for(let j=-c;j<=c;j++)for(const k of cell.get(((x>>4)+i)+','+((z>>4)+j))||[]){const d=Math.hypot(n[k][0]-x,n[k][1]-z);if(d>r0&&d<r1&&adj[k].length)o.push(k);}return o;};
  const seen=(x,z)=>{const dx=x-P.x,dz=z-P.z;return dx*-Math.sin(cam.yaw)+dz*-Math.cos(cam.yaw)>Math.hypot(dx,dz)*.35;};
  function pick(w){const o=adj[w.to].filter(e=>e[0]!==w.from);const l=o.length?o:adj[w.to];if(w.inRoad&&l.length>1){const a=n[w.from],b=n[w.to],ax=b[0]-a[0],az=b[1]-a[1],al=Math.hypot(ax,az)||1;let best=l[0],bs=-9;for(const e of l){const c=n[e[0]],cx=c[0]-b[0],cz=c[1]-b[1],s=(ax*cx+az*cz)/al/(Math.hypot(cx,cz)||1)+(nav.isRoad(c[0],c[1])?0:.6);if(s>bs){bs=s;best=e;}}return best;}return l[R()*l.length|0];}
  function spawn(first){if(!pool.length)return;const L=nodesNear(P.x,P.z,first?5:26,62).filter(k=>first||!seen(...n[k])||Math.hypot(n[k][0]-P.x,n[k][1]-P.z)>44);if(!L.length)return;const k=L[R()*L.length|0],[x,z]=n[k];if(all.some(o=>Math.hypot(o.x-x,o.z-z)<2.2))return;
    const who=pool[next++%pool.length],m=People.person(who,{lod:1});if(!m)return;const jog=R()<.10;const w={who,m,x,z,y:.15,ry:R()*6.28,from:-1,to:k,cr:null,sp:0,v:jog?3.1:.95+R()*.6,side:(R()-.5)*1.1,wait:0,stuck:0,act:null,actT:0,wave:0,car:false};const e=pick(w);w.from=k;w.to=e[0];w.cr=e[1];scene.add(m.root);all.push(w);}
  api.remove=w=>{w.m.root.removeFromParent();w.m.mesh.skeleton.dispose?.();all.splice(all.indexOf(w),1);};
  api.setQuality=d=>{api.max=[8,12,18,24,28,34][d]??26;};
  api.waveBack=()=>{for(const w of all){const d=Math.hypot(w.x-P.x,w.z-P.z);if(d<11&&R()<.8)w.wave=1.4+R();}};
  api.update=(dt,camera)=>{if(all.length<api.max&&pool.length>4)for(let i=0;i<(wT<2?3:1);i++)spawn(wT<2);wT+=dt;
    for(const w of all.slice()){const pd=Math.hypot(w.x-P.x,w.z-P.z);if(pd>78||(pd>52&&!seen(w.x,w.z))||all.length>api.max+3&&!seen(w.x,w.z)){api.remove(w);continue;}
      const[a,b]=[n[w.from],n[w.to]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ox=-(b[1]-a[1])/l*w.side,oz=(b[0]-a[0])/l*w.side,narrow=nav.walkDist(b[0]+ox,b[1]+oz)<.5?0:1,tx=b[0]+ox*narrow,tz=b[1]+oz*narrow,dx=tx-w.x,dz=tz-w.z,d=Math.hypot(dx,dz);let want=w.v,h=Math.atan2(dx,dz);
      // Wait for the signal on the sidewalk only. Whoever is already in the street finishes crossing, and hurries when the hand shows.
      w.inRoad=nav.isRoad(w.x,w.z);if(w.inRoad&&w.cr)w.on=true;const go=!w.cr||!traffic||traffic.canWalk(w.cr);if(w.cr&&!w.on){if(!go)want=0;else w.on=true;}else if(w.inRoad&&w.on&&!go)want=Math.max(want,w.hurry||(w.hurry=2.5+R()*.8));
      if(w.wave>0||w.actT>0){if(!w.inRoad)want=0;w.actT-=dt;}
      // step around the player and each other
      for(const o of all)if(o!==w){const ex=o.x-w.x,ez=o.z-w.z,e=Math.hypot(ex,ez);if(e<1.1&&e>.01){const f=(ex*Math.sin(w.ry)+ez*Math.cos(w.ry))/e;if(f>.3)h+=.7*(ex*Math.cos(w.ry)-ez*Math.sin(w.ry)>0?-1:1);w.x-=ex/e*(1.1-e)*dt*.9;w.z-=ez/e*(1.1-e)*dt*.9;}}
      if(pd<1.5){const ex=P.x-w.x,ez=P.z-w.z,f=(ex*Math.sin(w.ry)+ez*Math.cos(w.ry))/(pd||1);if(f>.2)h+=.9*(ex*Math.cos(w.ry)-ez*Math.sin(w.ry)>0?-1:1);}
      if(d<.7||w.stuck>2.5){const p=w.to;let e=pick(w);if(w.stuck>2.5&&adj[w.from].length){e=[w.from,w.cr];w.stuck=0;}w.from=p;w.to=e[0];w.cr=e[1];w.on=w.inRoad;if(!w.cr&&!w.inRoad&&R()<.05)w.actT=2+R()*5;}
      w.sp=lerp(w.sp,want,1-Math.exp(-dt*5));if(w.wave>0){w.wave-=dt;if(!w.inRoad)h=Math.atan2(P.x-w.x,P.z-w.z);}if(want>0||w.wave>0)w.ry+=angDiff(w.ry,h)*Math.min(1,dt*6);
      const q={x:w.x+Math.sin(w.ry)*w.sp*dt,z:w.z+Math.cos(w.ry)*w.sp*dt},bx=q.x,bz=q.z;nav.push(q,.24,.1);if(want>0&&Math.hypot(q.x-w.x,q.z-w.z)<want*dt*.35)w.stuck+=dt;else w.stuck=Math.max(0,w.stuck-dt);w.x=q.x;w.z=q.z;w.y=lerp(w.y,nav.groundY(w.x,w.z),1-Math.exp(-dt*14));
      const m=w.m,cd=Math.hypot(w.x-camera.position.x,w.z-camera.position.z);m.root.position.set(w.x,w.y,w.z);m.root.rotation.y=w.ry;m.minLod=1;m.lod(cd);let look=0;if(pd<7){look=clamp(angDiff(w.ry,Math.atan2(P.x-w.x,P.z-w.z)),-1.1,1.1);if(Math.abs(angDiff(w.ry,Math.atan2(P.x-w.x,P.z-w.z)))>1.7)look=0;}m.look=lerp(m.look,look,1-Math.exp(-dt*5));
      w.ft=(w.ft||0)+dt;if(cd<30||w.ft>.09){m.update(w.ft,{anim:w.wave>0?'wave':w.actT>0?'phone':'idle',speed:w.sp});w.ft=0;}if(cd<34)blobAt(w.x,w.y,w.z,.75);}};
  return api;}
