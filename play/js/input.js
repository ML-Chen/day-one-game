// Keyboard + mouse, or touch: stick on the left, drag to look on the right, big round buttons.
import {clamp} from './assets.js';
export const I={mx:0,my:0,lx:0,ly:0,run:false,runLock:false,jump:false,act:false,touch:false,zoom:0,enabled:true,look:0,any:false};const keys=new Set();let el,stickId=null,sx=0,sy=0,lookId=null,px=0,py=0,ui={},shiftT=0,down=false,moved=0;const subs=[];export const onRun=f=>subs.push(f);
export function toggleRun(v=!I.runLock){I.runLock=v;subs.forEach(f=>f(v));}
export function releaseAll(){keys.clear();stickId=lookId=null;I.mx=I.my=0;down=false;stick(0,0,false);}
const typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'');
export function initInput(canvas,dom){el=canvas;ui=dom;
  // a device whose main pointer is a finger shows the stick and buttons at once
  if(matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(any-pointer:fine)').matches))setTouch(true);
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||typing(e))return;if(!I.enabled)return;const c=e.code;if(c==='Space'||c.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;I.any=true;setTouch(false);keys.add(c);if(c==='Space')I.jump=true;if(c==='Enter'||c==='KeyE'||c==='KeyF')I.act=true;if(c.startsWith('Shift'))shiftT=performance.now();ui.key?.(c);});
  addEventListener('keyup',e=>{keys.delete(e.code);if(e.code.startsWith('Shift')&&shiftT&&performance.now()-shiftT<260)toggleRun();if(e.code.startsWith('Shift'))shiftT=0;});addEventListener('blur',releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll();});addEventListener('orientationchange',releaseAll);
  canvas.addEventListener('pointerdown',e=>{I.any=true;if(!I.enabled)return;if(e.pointerType==='touch'){setTouch(true);if(e.clientX<innerWidth*.42&&stickId===null){stickId=e.pointerId;sx=clamp(e.clientX,70,innerWidth);sy=clamp(e.clientY,70,innerHeight-70);stick(0,0,true);}else if(lookId===null){lookId=e.pointerId;px=e.clientX;py=e.clientY;}try{canvas.setPointerCapture(e.pointerId);}catch{}}else{down=true;moved=0;px=e.clientX;py=e.clientY;try{canvas.setPointerCapture(e.pointerId);}catch{}}});
  addEventListener('pointermove',e=>{if(e.pointerId===stickId&&e.pointerType==='touch'){const R=54;let dx=(e.clientX-sx)/R,dy=(e.clientY-sy)/R;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}I.mx=dx;I.my=-dy;stick(dx*R,dy*R,true);}
    else if(e.pointerType==='touch'?e.pointerId===lookId:down){const t=e.pointerType==='touch',k=t?.0065:.0048,dx=e.clientX-px,dy=e.clientY-py;I.lx+=dx*k;I.ly+=dy*k;moved+=Math.abs(dx)+Math.abs(dy);px=e.clientX;py=e.clientY;I.look=performance.now();}});
  const up=e=>{if(e.pointerId===stickId){stickId=null;I.mx=I.my=0;stick(0,0,false);}if(e.pointerId===lookId)lookId=null;if(e.pointerType!=='touch')down=false;};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{if(I.enabled){I.zoom=clamp(I.zoom+Math.sign(e.deltaY)*.12,-.55,.8);e.preventDefault();}},{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
  for(const t of['gesturestart','dblclick'])document.addEventListener(t,e=>e.preventDefault());}
function setTouch(v){if(I.touch!==v){I.touch=v;document.body.classList.toggle('touch',v);}}
export const touchMode=setTouch;
function stick(x,y,on){const s=ui.stick;if(!s)return;s.style.opacity=on?1:.5;if(on){s.style.left=sx-60+'px';s.style.top=sy-60+'px';s.style.bottom='auto';}else{s.style.left='';s.style.top='';s.style.bottom='';}s.firstElementChild.style.transform=`translate(${x}px,${y}px)`;}
export function readInput(dt=.016){if(stickId===null){const k=(a,b)=>(keys.has(a)||keys.has(b))?1:0;let x=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),y=k('KeyW','ArrowUp')-k('KeyS','ArrowDown');const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}I.mx=x;I.my=y;if(keys.has('KeyQ')){I.lx-=2*dt;I.look=performance.now();}if(keys.has('KeyR')){I.lx+=2*dt;I.look=performance.now();}}
  I.run=I.runLock||(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&performance.now()-shiftT>120;
  if(!I.enabled){I.mx=I.my=0;I.act=I.jump=false;I.lx=I.ly=0;}return I;}
export const endFrame=()=>{I.lx=I.ly=0;I.jump=I.act=false;};
