// Where you can stand. Two half-metre distance maps: distance to the edge of walkable ground, and distance to the nearest building.
import {gz} from './assets.js';
let W,H,Q,X0,Z0,X1,Z1,walk,bld,road;const obst=[],cells=new Map(),CS=4;
export async function loadNav(meta){[W,H,Q]=meta.mask;[X0,Z0,X1,Z1]=meta.rect;const b=new Uint8Array(await gz('data/masks.bin')),n=W*H;
  walk=b.subarray(0,n);bld=b.subarray(n,2*n);road=b.subarray(2*n);for(const a of[walk,bld])for(let y=0;y<H;y++){let v=0,o=y*W;for(let x=0;x<W;x++,o++)a[o]=v=(v+a[o])&255;}}
function samp(a,x,z){const u=(x-X0)*Q-.5,v=(z-Z0)*Q-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=W-1||j>=H-1)return -1;const f=u-i,g=v-j,o=j*W+i;return((a[o]*(1-f)+a[o+1]*f)*(1-g)+(a[o+W]*(1-f)+a[o+W+1]*f)*g)/28-1;}
export const walkDist=(x,z)=>samp(walk,x,z),bldDist=(x,z)=>{const d=samp(bld,x,z);return (x<X0+1||z<Z0+1||x>X1-1||z>Z1-1)?8:d;};
export const isRoad=(x,z)=>{const i=Math.floor((x-X0)*Q),j=Math.floor((z-Z0)*Q);if(i<0||j<0||i>=W||j>=H)return false;const k=(j*W+i);return (road[k>>3]>>(7-(k&7)))&1;};
export const groundY=(x,z)=>{let s=0;for(const[a,b]of[[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]])s+=isRoad(x+a,z+b)?0:.15;return s/5;};
// round obstacles (tables, trees, lamps): {x,z,r,h}
export function addObst(x,z,r,h=9){const o={x,z,r,h};obst.push(o);for(let i=Math.floor((x-r-1)/CS);i<=Math.floor((x+r+1)/CS);i++)for(let j=Math.floor((z-r-1)/CS);j<=Math.floor((z+r+1)/CS);j++){const k=i*4096+j;let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(o);}return o;}
export function removeObst(o){for(const c of cells.values()){const i=c.indexOf(o);if(i>=0)c.splice(i,1);}}
// Places the trail must not lead through, such as the gap between a table and a window: {x,z,r}
export const gaps=[];
export const near=(x,z)=>cells.get(Math.floor(x/CS)*4096+Math.floor(z/CS))||[];
// Push a circle out of walls, water and obstacles. Changes p{x,z} in place; y = feet height above the street.
export function push(p,r,y=0,ghost=false){/* ghost: chairs and tables let the child through for a moment, walls, trees and counters never do */for(let k=0;k<4;k++){let moved=false;const d=walkDist(p.x,p.z);if(d<r){const e=.3;let gx=walkDist(p.x+e,p.z)-walkDist(p.x-e,p.z),gz=walkDist(p.x,p.z+e)-walkDist(p.x,p.z-e);const l=Math.hypot(gx,gz);if(l>1e-4){const m=Math.min(r-d,.5);p.x+=gx/l*m;p.z+=gz/l*m;moved=true;}}
    for(const o of near(p.x,p.z)){if(y>o.h||ghost&&o.h<=2.05&&!o.hard)continue;const dx=p.x-o.x,dz=p.z-o.z,l=Math.hypot(dx,dz),q=o.r+r;if(l<q){if(l<1e-4)p.x+=q;else{p.x+=dx/l*(q-l);p.z+=dz/l*(q-l);}moved=true;}}
    if(!moved)break;}return p;}
export const ok=(x,z,r=.25)=>walkDist(x,z)>r*.8;
// nearest good standing point, spiral search
export function safe(x,z,r=.45){for(let k=0;k<4000;k++){const a=k*2.4,R=.35*Math.sqrt(k),px=x+Math.cos(a)*R,pz=z+Math.sin(a)*R;if(walkDist(px,pz)>r&&!near(px,pz).some(o=>Math.hypot(px-o.x,pz-o.z)<o.r+r))return{x:px,z:pz};}return null;}
