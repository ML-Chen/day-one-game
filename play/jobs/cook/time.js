// Game time for little scripts: await wait(1), await until(()=>ready), await tween(.5,u=>...)
const L=[];export const clock={t:0};
export function tick(dt){clock.t+=dt;for(let i=0;i<L.length;i++){let d;try{d=L[i](dt);}catch(e){console.error(e);d=true;}if(d){L.splice(i,1);i--;}}}
export const tween=(d,f)=>new Promise(r=>{let t=0;L.push(dt=>{t+=dt;const u=d>0?Math.min(1,t/d):1;f?.(u);if(u>=1){r();return true;}});});
export const wait=d=>tween(d);export const until=c=>new Promise(r=>L.push(dt=>{const v=c(dt);if(v){r(v);return true;}}));export const cancel=()=>{L.length=0;};
export const ease=u=>u*u*(3-2*u),out=u=>1-(1-u)**3,back=u=>1+2.7*(u-1)**3+1.7*(u-1)**2;
