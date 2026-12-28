// Game time for little scripts: await wait(1), await until(()=>ready), await tween(.5,u=>...)
const L=[];export const clock={t:0};
// a step that throws is tried again; after half a second of errors the script goes on without it
export function tick(dt){clock.t+=dt;for(let i=0;i<L.length;i++){const e=L[i];let v;try{v=e.f(dt);e.n=0;}catch(x){if(!e.n)console.error(x);v=++e.n>30;}if(v){const k=L.indexOf(e);if(k<0)return;L.splice(k,1);i=k-1;e.r(v);}}}
const add=f=>new Promise(r=>L.push({f,r,n:0}));
export const tween=(d,f)=>{let t=0;return add(dt=>{t+=dt;const u=d>0?Math.min(1,t/d):1;f?.(u);return u>=1;});};
export const wait=d=>tween(d);export const until=c=>add(c);export const cancel=()=>{L.length=0;};
export const ease=u=>u*u*(3-2*u),out=u=>1-(1-u)**3,back=u=>1+2.7*(u-1)**3+1.7*(u-1)**2;
