// Renderer, camera shots, light through the evening, picture quality by measured speed.
import * as THREE from 'three';import {V,clamp,lerp,ss} from './geo.js';import {G,makeEnv} from './mat.js';
export const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.05,30);export let ren,key,hemi;
export const Q={pr:1.5,min:.6,max:2,ms:16,shadow:1024};let W=1,H=1,buf=[],good=0,calm=1.5;
export function initView(canvas){ren=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});ren.toneMapping=THREE.CustomToneMapping;ren.toneMappingExposure=1.0;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;scene.background=new THREE.Color(0x1c0f16);scene.environment=makeEnv(ren);scene.environmentIntensity=.75;
  key=new THREE.DirectionalLight(0xffd2a0,3);key.position.set(-2.6,2.35,1.55);key.target.position.set(.2,-.1,-1.35);key.castShadow=true;key.shadow.mapSize.set(2048,2048);const c=key.shadow.camera;c.left=-3.2;c.right=3.2;c.top=2.3;c.bottom=-2.4;c.near=.1;c.far=9;key.shadow.bias=-.0006;key.shadow.normalBias=.012;key.shadow.radius=3;scene.add(key,key.target);Q.pr=Math.min(1.5,devicePixelRatio||1);resize();}
export function resize(){W=innerWidth;H=innerHeight;ren.setPixelRatio(Math.min(Q.pr,Q.max));ren.setSize(W,H,false);cam.aspect=W/H;}
export const size=()=>[W,H];
// measured frame times decide the resolution
export function govern(ms){if(ms>250||ms<=0)return;if(calm>0){calm-=ms/1000;return;}buf.push(ms);if(buf.length<40)return;const m=buf.sort((a,b)=>a-b)[20];buf=[];Q.ms=m;const top=Math.min(Q.max,(devicePixelRatio||1));if(m>21&&Q.pr>Q.min){Q.pr=Math.max(Q.min,Q.pr*(m>32?.72:.85));calm=.8;good=0;resize();}else if(m<17.8&&Q.pr<top){if(++good>(Q.failed?30:6)){good=0;Q.pr=Math.min(top,Q.pr*1.15);calm=.8;Q.failed=true;resize();}}else good=0;}
// evening: 0 golden sun, 1 blue dusk with lamps
const A={k:[1.0,.70,.40],ki:4.6,day:[1.02,.80,.66],lamp:[.75,.44,.20],env:.80,win:1.15,gl:.75,ex:.98},Z={k:[.62,.42,.80],ki:1.15,day:[.34,.30,.52],lamp:[1.95,1.08,.48],env:.62,win:.42,gl:1.25,ex:1.0};export const E={t:0,to:0};
export function evening(dt=0){E.t+=(E.to-E.t)*(1-Math.exp(-dt*.5));const t=E.t,m=(a,b)=>lerp(a,b,t),v=(o,n)=>o.set(m(A[n][0],Z[n][0]),m(A[n][1],Z[n][1]),m(A[n][2],Z[n][2]));key.color.setRGB(m(A.k[0],Z.k[0]),m(A.k[1],Z.k[1]),m(A.k[2],Z.k[2]));key.intensity=m(A.ki,Z.ki);v(G.uDay.value,'day');v(G.uLampC.value,'lamp');scene.environmentIntensity=m(A.env,Z.env);G.uWin.value.setScalar(m(A.win,Z.win));G.uGlowK.value=m(A.gl,Z.gl);ren.toneMappingExposure=m(A.ex,Z.ex);}
// camera: named shots with one version for tall and one for wide screens; blends by shape of the screen
const S={};export const shot=(n,tall,wide)=>S[n]={tall,wide};const cur={e:V(0,.9,.9),l:V(0,0,-.3),f:60},tgt={e:V(),l:V(),f:60};let speed=3.2,now='work',ox=0,oy=0;export const sway={x:0,y:0,shake:0,k:1};
export const shotName=()=>now;
const solve=(n,o)=>{const s=S[n],a=W/H,t=ss(.5,1.75,a);for(const[k,i]of[['e',0],['l',1]])o[k].set(lerp(s.tall[i][0],s.wide[i][0],t),lerp(s.tall[i][1],s.wide[i][1],t),lerp(s.tall[i][2],s.wide[i][2],t));o.f=lerp(s.tall[2],s.wide[2],t);};
export function go(n,sp=3.2,snap=false){now=n;speed=sp;if(snap){solve(n,tgt);cur.e.copy(tgt.e);cur.l.copy(tgt.l);cur.f=tgt.f;}}
export function aim(dt,time){solve(now,tgt);const k=1-Math.exp(-dt*speed);cur.e.lerp(tgt.e,k);cur.l.lerp(tgt.l,k);cur.f+=(tgt.f-cur.f)*k;ox+=(sway.x-ox)*(1-Math.exp(-dt*4));oy+=(sway.y-oy)*(1-Math.exp(-dt*4));sway.shake*=Math.exp(-dt*7);const q=sway.shake;
  cam.position.copy(cur.e);cam.position.x+=(ox*.035+Math.sin(time*.31)*.006)*sway.k+Math.sin(time*61)*q*.02;cam.position.y+=(oy*.02+Math.sin(time*.47)*.004)*sway.k+Math.cos(time*53)*q*.02;cam.fov=cur.f;cam.updateProjectionMatrix();cam.lookAt(cur.l);cam.updateMatrixWorld();}
export const wide=()=>ss(.5,1.75,W/H);
const _v=V();export const toScreen=p=>{_v.copy(p).project(cam);return[(_v.x*.5+.5)*W,(-_v.y*.5+.5)*H,_v.z];};
const RC=new THREE.Raycaster(),_n=new THREE.Vector2();export function ray(x,y){_n.set(x/W*2-1,-(y/H)*2+1);RC.setFromCamera(_n,cam);return RC.ray;}
export function onPlane(x,y,h=0,out=V()){const r=ray(x,y);const t=(h-r.origin.y)/r.direction.y;if(t<=0||!isFinite(t))return null;return out.copy(r.origin).addScaledVector(r.direction,Math.min(t,6));}
