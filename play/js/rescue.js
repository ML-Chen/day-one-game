// Phones may take the graphics memory away, for example after the screen was locked: the picture stays black and cannot come back by itself.
// This saves the game, loads the page again and puts the child back where they were, without the start screen.
import {S,save} from './save.js';
const KEY='dayone.back',store=globalThis.sessionStorage,read=()=>{try{return JSON.parse(store.getItem(KEY)||'null');}catch{return null;}},write=v=>{try{v?store.setItem(KEY,JSON.stringify(v)):store.removeItem(KEY);}catch{}};
// true once after such a reload: the game then starts right away
export function cameBack(){const b=read();if(!b||!b.go)return false;const ok=Date.now()-b.at<60000;write({...b,go:false});return ok;}
export function watch(renderer,G){const c=renderer.domElement;let lost=0;
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=performance.now();save(true);});
  const again=()=>{const now=Date.now(),b=read()||{},times=(b.times||[]).filter(t=>now-t<180000);times.push(now);
    if(times.length>3){clearInterval(timer);card();return;} // three times in three minutes: do not go round in circles
    S.level=Math.max(0,Math.min(S.level??7,G.gov?.level??7)-2);save(true);write({go:!G.intro,at:now,times});location.reload();};
  const card=()=>{if(document.querySelector('#again'))return;const d=document.createElement('div');d.id='again';d.innerHTML='<div class="card" style="text-align:center"><p style="font-size:26px;font-weight:900;margin:8px 0 16px">The picture is gone.</p><button class="btn">Again</button></div>';d.style.cssText='position:fixed;inset:0;display:grid;place-items:center;background:#2a1d4a;z-index:99';d.querySelector('button').addEventListener('click',()=>{write(null);location.reload();});document.body.append(d);};
  // a job page lies on top and still works: wait until the child comes back to the city
  const timer=setInterval(()=>{if(!lost||document.hidden||document.querySelector('#page'))return;if(performance.now()-lost>1200){lost=0;again();}},400);}
