// Running, jumping and landing, worked out from joint angles instead of stored frames, so they stay sharp at every speed.
// Angles are degrees. Leg phase 0 = that foot touches the ground. Forward is +z, the person's left is +x, and an arm or leg at zero hangs straight down.
import * as THREE from 'three';
const D=Math.PI/180,TAU=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// key times, thigh (forward +), knee bend, tilt of the sole (toes down +): jog and sprint
const JOG={t:[0,.13,.30,.42,.54,.66,.78,.90],hip:[24,7,-18,-14,2,25,36,33],knee:[14,37,17,58,92,88,58,22],sole:[-6,0,48,82,88,52,14,-6]};
const DASH={t:[0,.09,.21,.33,.46,.60,.73,.88],hip:[34,8,-31,-27,10,55,76,56],knee:[17,34,14,70,122,124,84,32],sole:[2,2,58,100,112,62,12,0]};
const KEYS=['hip','knee','sole'];
let amp=1; // below a proper jog the steps get smaller
function curve(ph,r,out){ph-=Math.floor(ph);const n=8,T=i=>mix(JOG.t[(i+n)%n],DASH.t[(i+n)%n],r)+Math.floor(i/n);let i=0;while(i<n-1&&T(i+1)<=ph)i++;const t0=T(i-1),t1=T(i),t2=T(i+1),t3=T(i+2),h=t2-t1,u=(ph-t1)/h,u2=u*u,u3=u2*u;
  for(const k of KEYS){const V=j=>mix(JOG[k][(j+n)%n],DASH[k][(j+n)%n],r),a=V(i-1),b=V(i),c=V(i+1),d=V(i+2),m1=(c-a)/(t2-t0)*h,m2=(d-b)/(t3-t1)*h;out[k]=(2*u3-3*u2+1)*b+(u3-2*u2+u)*m1+(-2*u3+3*u2)*c+(u3-u2)*m2;}if(amp<1){out.hip=5+(out.hip-5)*amp;out.knee=15+(out.knee-15)*(.3+.7*amp);out.sole*=.4+.6*amp;}return out;}
// how high the hips must be for this leg to stand on the ground
const TH=.3707,SH=.4345,SO=.118;
function reach(l){const a=l.hip*D,b=(l.hip-l.knee)*D,s=l.sole*D,c=Math.cos(s),q=Math.sin(s);return TH*Math.cos(a)+SH*Math.cos(b)+Math.max(SO*c+.17*q,SO*c-.06*q)-.0424;}
const E=new THREE.Euler(),L={},R={},T1={},T2={};
const set=(o,n,x,y=0,z=0,ord='XYZ')=>{(o.q[n]||(o.q[n]=new THREE.Quaternion())).setFromEuler(E.set(x*D,y*D,z*D,ord));};
export const newPose=()=>({q:{},y:.88,x:0,z:0});
// legs, trunk and arms from plain angles; the trunk leans without tipping the legs
function body(o,l,r,{lean=0,yaw=0,twist=0,roll=0,head=.75,aL,aR}){
  set(o,'hips',lean*.3,yaw,roll);set(o,'pelvis',0,0,-roll*.6);set(o,'spine',lean*.35,twist*.5,-roll*.4);set(o,'chest',lean*.35,twist*.5,0);set(o,'neck',-lean*head*.4,-(yaw+twist)*.5,0);set(o,'head',-lean*head*.6,-(yaw+twist)*.45,0);
  for(const[s,g]of[['L',l],['R',r]]){const a=g.sole-(g.knee-g.hip);set(o,'hip'+s,-g.hip-lean*.3,-yaw*.8,(s==='L'?1:-1)*(g.out||1.5)-roll);set(o,'knee'+s,g.knee);set(o,'ankle'+s,cl(a,-32,58));set(o,'toe'+s,cl(-(g.sole-22)*.8*(g.toe||0),-38,0));}
  for(const[s,a]of[['L',aL],['R',aR]]){const k=s==='L'?1:-1;set(o,'clav'+s,0,-k*a.fwd*.08,0);set(o,'shoulder'+s,-a.fwd-lean*.55,-k*(a.turn??14),k*a.out,'XZY');set(o,'elbow'+s,-a.bend,0,0);set(o,'wrist'+s,-(a.wrist??6),0,-k*6);}}
// Steps: about 3.2 a second when jogging and 4.8 a second at full speed.
export const effort=v=>cl((v-3.2)/6.3),cadence=v=>v<3.2?mix(1.15,1.6,cl((v-1.6)/1.6)):mix(1.6,2.4,effort(v));
const small=v=>mix(.66,1,cl((v-1.7)/1.5)),stand=r=>mix(.32,.21,r);
// Cycles per second at which the standing foot moves back exactly as fast as the body moves forward, so feet do not slide. size = body height / 1.7.
export function rate(v,size=1){v=Math.max(v,1.2);amp=small(v);const r=effort(v),a=.03,b=stand(r)*.78,x=p=>{const l=curve(p,r,T2),h=l.hip*D,k=(l.hip-l.knee)*D,s=l.sole*D;return TH*Math.sin(h)+SH*Math.sin(k)+.14*Math.cos(s)-SO*Math.sin(s);},c=(x(a)-x(b))/(b-a);return v/(c*size);}
export function run(o,ph,v){amp=small(v);const r=effort(v),st=stand(r);curve(ph,r,R);curve(ph+.5,r,L);
  const flight=mix(.045,.075,r),ground=p=>Math.max(reach(curve(p,r,T1)),0),p=((ph%.5)+.5)%.5,lead=ph-Math.floor(ph)<.5?R:L;
  if(p<st)o.y=reach(lead);else{const u=(p-st)/(.5-st);o.y=mix(ground(st),ground(0),u)+flight*4*u*(1-u);}
  R.toe=(ph-Math.floor(ph))<st?1:0;L.toe=((ph+.5)%1+1)%1<st?1:0;
  const c=Math.cos(TAU*(ph-mix(.80,.74,r))),A=mix(30,53,r),mid=mix(-12,-9,r),bend=mix(84,92,r);const arm=k=>({fwd:mid+A*k,bend:bend+mix(8,20,r)*k,out:mix(11,9,r),turn:mix(20,12,r)+8*Math.max(0,k)});
  body(o,L,R,{lean:mix(7,15,r),yaw:mix(6,9,r)*c,twist:-mix(15,24,r)*c,roll:mix(2.5,3.5,r)*Math.sin(TAU*(ph-.02)),aL:arm(c),aR:arm(-c)});o.x=0;o.z=0;return o;}
// Jump. v goes from 1 (leaving the ground) through 0 (top) to -1 (coming down). lead is the leg in front.
const leg=(hip,knee,sole,out)=>({hip,knee,sole,out}),arm=(fwd,bend,out,turn)=>({fwd,bend,out,turn});
const HOP=[{v:1,F:leg(-4,8,62),B:leg(-9,10,64),lean:-3,f:arm(104,62,20),b:arm(92,68,22)},{v:.35,F:leg(46,74,48,5),B:leg(24,62,60,5),lean:7,f:arm(74,64,40),b:arm(58,66,44)},{v:-.2,F:leg(64,92,34,7),B:leg(40,80,48,7),lean:13,f:arm(38,58,52),b:arm(24,58,56)},{v:-1,F:leg(24,28,12,5),B:leg(12,26,18,5),lean:9,f:arm(14,42,40),b:arm(4,42,44)}];
const LEAP=[{v:1,F:leg(66,86,22),B:leg(-30,8,66),lean:9,f:arm(-48,74,14),b:arm(58,92,12)},{v:.35,F:leg(80,66,14),B:leg(-38,34,86),lean:8,f:arm(-54,60,24),b:arm(66,72,18)},{v:-.2,F:leg(70,34,2),B:leg(-34,62,98),lean:11,f:arm(-40,56,34),b:arm(50,60,26)},{v:-1,F:leg(34,15,-4),B:leg(0,84,84),lean:11,f:arm(-26,76,18),b:arm(32,84,14)}];
const sm=u=>u*u*(3-2*u),M={F:{},B:{},f:{},b:{}};
function key(K,v){v=cl(v,-1,1);let i=0;while(i<K.length-2&&v<K[i+1].v)i++;const a=K[i],b=K[i+1],u=sm(cl((a.v-v)/(a.v-b.v)));for(const p of['F','B','f','b'])for(const k in a[p])if(a[p][k]!==undefined||b[p][k]!==undefined)M[p][k]=mix(a[p][k]??1.5,b[p][k]??1.5,u);M.lean=mix(a.lean,b.lean,u);return M;}
export function jump(o,v,speed,lead='R'){amp=1;const k=cl((speed-2.6)/1.2),one=q=>JSON.parse(JSON.stringify(q)),h=one(key(HOP,v));let m=h;if(k>0){const l=one(key(LEAP,v));m={F:{},B:{},f:{},b:{},lean:mix(h.lean,l.lean,k)};for(const p of['F','B','f','b'])for(const q in l[p])m[p][q]=mix(h[p][q]??l[p][q],l[p][q],k);}
  const r=lead==='R';for(const a of[m.f,m.b])a.turn=mix(4,14,k);body(o,r?m.B:m.F,r?m.F:m.B,{lean:m.lean,yaw:(r?6:-6)*k,twist:(r?-18:18)*k,aL:r?m.b:m.f,aR:r?m.f:m.b});o.y=.885;o.x=0;o.z=0;return o;}
// Landing on the spot: k goes 1 (deepest) to 0 (standing).
export function land(o,k){const g=()=>({hip:mix(2,62,k),knee:mix(4,96,k),sole:0,out:mix(2,7,k)}),l=g(),r=g(),a=()=>arm(mix(0,-34,k),mix(14,34,k),mix(7,24,k),6);body(o,l,r,{lean:mix(0,34,k),aL:a(),aR:a()});o.y=reach(l);o.x=0;o.z=-.07*k;return o;}
