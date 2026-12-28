// The player: movement, jump, follow camera that stays out of walls, and a way out of every bad spot.
import * as THREE from 'three';import {I} from './input.js';import {push,groundY,walkDist,bldDist,safe,ok} from './nav.js';import {clamp,lerp,angDiff} from './assets.js';
export const P={x:705,y:.15,z:505,ry:0,vy:0,air:false,sp:0,vx:0,vz:0,anim:'idle',place:'city',carry:'none',lock:false,emote:null,emoteT:0,sit:null};
export const cam={yaw:-.6,pitch:.12,dist:4.2,cur:4.2,ty:1.35};const good=[];let goodT=0,badT=0;const zone={floor:null};export const setZone=z=>{zone.floor=z;if(!z)P.swim=false;}; // z: {x0,z0,x1,z1,y} for rooms and roofs; or {y,push(q),at(x,z),camOk(x,z)} for other shapes
export function spawn(x,z,ry,yaw){const s=zone.floor?{x,z}:safe(x,z)||{x,z};P.x=s.x;P.z=s.z;P.y=zone.floor?zone.floor.at?zone.floor.at(s.x,s.z):zone.floor.y:groundY(s.x,s.z);P.vy=0;P.vx=P.vz=0;P.ry=ry??P.ry;if(yaw!==undefined)cam.yaw=yaw;good.length=0;}
export function movePlayer(dt,blockers){const i=I;cam.yaw-=i.lx;cam.pitch=clamp(cam.pitch+i.ly*.8,-.45,1.15);
  let mx=i.mx,my=i.my;if(P.lock){mx=my=0;}const m=Math.hypot(mx,my);let want=m>.05?(i.run?10*Math.min(1.25,P.wind||1):3.4)*(i.run?1:Math.max(.35,m)):0;
  if(P.swim)want=Math.min(want,i.run?3.2:2.1);
  if(m>.05){const a=Math.atan2(mx,my),dir=cam.yaw-a; /* camera looks along (-sin yaw,-cos yaw) */const h=dir+Math.PI;const d=angDiff(P.ry,h);P.ry+=d*Math.min(1,dt*11);P.emote=null;P.sit=null;
    // the camera swings behind the player by itself when nobody is dragging it, so one hand is enough
    if(performance.now()-I.look>700&&!P.noFollow)cam.yaw+=Math.sin(angDiff(cam.yaw,P.ry+Math.PI))*dt*(.5+Math.min(P.sp,10)*.14);}
  P.sp=lerp(P.sp,want,1-Math.exp(-dt*(want>P.sp?7:11)));const sn=Math.sin(P.ry),cs=Math.cos(P.ry);let nx=P.x+sn*P.sp*dt,nz=P.z+cs*P.sp*dt;const q={x:nx,z:nz};
  if(zone.floor?.push)zone.floor.push(q);else if(zone.floor){const f=zone.floor;q.x=clamp(q.x,f.x0+.3,f.x1-.3);q.z=clamp(q.z,f.z0+.3,f.z1-.3);for(const o of f.obst||[]){const dx=q.x-o.x,dz=q.z-o.z,l=Math.hypot(dx,dz)||1e-3,r=o.r+.28;if(l<r){q.x=o.x+dx/l*r;q.z=o.z+dz/l*r;}}}
  else{const n=Math.max(1,Math.ceil(P.sp*dt/.2));q.x=P.x;q.z=P.z;for(let k=0;k<n;k++){q.x+=(nx-P.x)/n;q.z+=(nz-P.z)/n;push(q,.3,P.y);}}
  for(const b of blockers||[]){const dx=q.x-b.x,dz=q.z-b.z,l=Math.hypot(dx,dz);if(l<b.r+.25&&l>1e-3){const k=(b.r+.25-l)*.5;q.x+=dx/l*k;q.z+=dz/l*k;}}
  P.vx=(q.x-P.x)/Math.max(dt,1e-3);P.vz=(q.z-P.z)/Math.max(dt,1e-3);P.x=q.x;P.z=q.z;
  const zf=zone.floor,g=zf?zf.at?zf.at(P.x,P.z):zf.y:groundY(P.x,P.z);if(i.jump&&!P.air&&!P.lock&&!P.swim){P.vy=4.7;P.air=true;P.sit=null;}if(P.air){P.vy-=(P.vy>0?14:19)*dt;P.y+=P.vy*dt;if(P.y<=g){P.y=g;P.air=false;if(P.swim)zf?.splash?.(P.vy);else P.land=.18;P.vy=0;}}else P.y=lerp(P.y,g,1-Math.exp(-dt*(P.swim?5:16)));if(P.land>0)P.land-=dt;
  // Never stuck: remember good spots, and go back to the last one if the player is inside something for a moment.
  if(!zone.floor){const fine=ok(P.x,P.z)&&Number.isFinite(P.x+P.z+P.y)&&P.y>-1;goodT+=dt;if(fine){badT=0;if(goodT>.6&&walkDist(P.x,P.z)>.45){goodT=0;good.push([P.x,P.z]);if(good.length>12)good.shift();}}else{badT+=dt;if(badT>.7){const b=good.pop()||[P.x||0,P.z||0],s=safe(b[0],b[1])||{x:-60,z:646};P.x=s.x;P.z=s.z;P.y=groundY(s.x,s.z);P.vy=0;P.air=false;badT=0;}}}
  P.anim=P.emote||(P.air?'jump':P.sit?'sit':P.swim?(P.sp>.4?'swim':'idle'):P.sp>4.6?'run':P.sp>.25?'walk':P.carry!=='none'?'carry':'idle');if(P.emote&&(P.emoteT-=dt)<=0)P.emote=null;}
// Things the camera must not enter: {x,z,ux,uz,ha,hb,y0,y1} turned boxes, or {x,z,r,y0,y1} round ones.
export const camWalls=[];const camHit=(x,y,z)=>{for(const w of camWalls){if(y<w.y0-.12||y>w.y1+.12)continue;const dx=x-w.x,dz=z-w.z;if(w.r?dx*dx+dz*dz<w.r*w.r:Math.abs(dx*w.ux+dz*w.uz)<w.ha&&Math.abs(-dx*w.uz+dz*w.ux)<w.hb)return true;}return false;};
export function moveCamera(c,dt,extra=0){const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),dx=Math.sin(cam.yaw)*cp,dz=Math.cos(cam.yaw)*cp,tx=P.x,ty=P.y+cam.ty,tz=P.z,D=cam.dist*(1+I.zoom)+extra+Math.min(P.sp,10)*.14;
  // walk outward from the head; stop before the first wall
  let d=D;if(zone.floor){const f=zone.floor;if(f.wall){for(let t=.4;t<=D;t+=.1){const x=tx+dx*t,z=tz+dz*t;if(x<f.x0+.15||x>f.x1-.15||z<f.z0+.15||z>f.z1-.15||ty+sp*t>f.y+(f.h||3)-.15){d=Math.max(.7,t-.15);break;}}}else if(f.camOk)for(let t=.8;t<=D;t+=.2)if(!f.camOk(tx+dx*t,tz+dz*t)){d=Math.max(.8,t-.2);break;}}
  else{const cw=camWalls.length&&!camHit(tx,ty,tz);let t=.35;while(t<D){const y=ty+sp*t,b=bldDist(tx+dx*t,tz+dz*t);if(b<.32||cw&&camHit(tx+dx*t,y,tz+dz*t)){d=Math.max(.6,t-.1);break;}t+=Math.max(.08,Math.min(cw?.22:.5,(b-.3)*.8));}}
  cam.cur=d<cam.cur?lerp(cam.cur,d,1-Math.exp(-dt*22)):lerp(cam.cur,d,1-Math.exp(-dt*3.5));const r=Math.min(cam.cur,d+.05);
  let cy=ty+sp*r;const gy=(zone.floor?zone.floor.y:-1.9)+.25;let look=0;if(!zone.floor&&walkDist(tx+dx*r,tz+dz*r)>0?cy<.45:cy<gy){const lim=!zone.floor&&walkDist(tx+dx*r,tz+dz*r)>0?.45:gy;look=lim-cy;cy=lim;}
  let side=(P.place==='city'?.62:.28)*clamp((r-1)/2);if(!zone.floor)while(side>.05&&bldDist(tx+dx*r+Math.cos(cam.yaw)*side,tz+dz*r-Math.sin(cam.yaw)*side)<.3||side>.05&&camWalls.length&&camHit(tx+dx*r+Math.cos(cam.yaw)*side,cy,tz+dz*r-Math.sin(cam.yaw)*side))side-=.08;c.position.set(tx+dx*r+Math.cos(cam.yaw)*side,cy,tz+dz*r-Math.sin(cam.yaw)*side);c.rotation.set(-cam.pitch+(look?look/Math.max(r,1)*.9:0),cam.yaw,0,'YXZ');}
