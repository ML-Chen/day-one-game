// Loads packed files. Everything is relative to play/, so the game works from any folder.
export const ROOT=new URL('../',import.meta.url);
let done=0,total=0,cb=()=>{};export const onProgress=f=>cb=f;
export const progress=()=>total?done/total:0;
// A phone on the move loses its connection for a moment: ask up to four times before giving up. A file that does not exist is not asked for again.
const pause=ms=>new Promise(r=>setTimeout(r,ms));async function get(path,read){for(let k=0;;k++){try{const r=await fetch(new URL(path,ROOT));if(!r.ok){const e=Error(path+' '+r.status);e.gone=r.status<500&&r.status!==408&&r.status!==429;throw e;}return await read(r);}catch(e){if(e.gone||k>2)throw e;await pause(500*2.4**k);}}}
// Some servers unpack .gz files by themselves, so look at the first two bytes instead of trusting the name.
const kept=new Map();export function gz(path){let p=kept.get(path);if(!p){p=gz1(path);if(/masks|ground|height/.test(path)){kept.set(path,p);setTimeout(()=>kept.delete(path),90000);p.catch(()=>kept.delete(path));}}return p;} // two parts of the game read the same map: load it once
async function gz1(path){total++;let b=await get(path,r=>r.arrayBuffer());const h=new Uint8Array(b,0,2);
  if(h[0]===0x1f&&h[1]===0x8b)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();done++;cb(done/total);return b;}
export async function json(path){total++;const j=await get(path,r=>r.json());done++;cb(done/total);return j;}
export async function image(path){total++;const b=await createImageBitmap(await get(path,r=>r.blob()),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});done++;cb(done/total);return b;}
export const rng=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
