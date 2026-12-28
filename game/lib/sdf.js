// Smooth organic shapes: signed distance function -> mesh (naive surface nets).
import * as THREE from 'three';
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
export const smax=(a,b,k)=>-smin(-a,-b,k);
export const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k0=Math.hypot(a,b,c),k1=Math.hypot(a/rx,b/ry,c/rz);return k1<1e-9?-Math.min(rx,ry,rz):k0*(k0-1)/k1;};
export const cone=(x,y,z,a,b,ra,rb)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const t=Math.min(1,Math.max(0,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));return Math.hypot(px-bx*t,py-by*t,pz-bz*t)-(ra+(rb-ra)*t);};
export function mesh(f,min,max,n,color){const d=[0,1,2].map(i=>max[i]-min[i]),h=Math.max(...d)/n,N=d.map(v=>Math.ceil(v/h)+1),[X,Y,Z]=N;const V=new Float32Array(X*Y*Z);let i=0;
  for(let z=0;z<Z;z++)for(let y=0;y<Y;y++)for(let x=0;x<X;x++)V[i++]=f(min[0]+x*h,min[1]+y*h,min[2]+z*h);
  const I=(x,y,z)=>x+X*(y+Y*z),id=new Int32Array(X*Y*Z).fill(-1),P=[],idx=[];const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let z=0;z<Z-1;z++)for(let y=0;y<Y-1;y++)for(let x=0;x<X-1;x++){const c=[];let m=0;for(let k=0;k<8;k++){const v=V[I(x+(k&1),y+(k>>1&1),z+(k>>2))];c.push(v);if(v<0)m|=1<<k;}if(m===0||m===255)continue;let a=0,b=0,e=0,q=0;
    for(const[u,v]of E){if((c[u]<0)===(c[v]<0))continue;const t=c[u]/(c[u]-c[v]);a+=(u&1)+((v&1)-(u&1))*t;b+=(u>>1&1)+((v>>1&1)-(u>>1&1))*t;e+=(u>>2)+((v>>2)-(u>>2))*t;q++;}
    id[I(x,y,z)]=P.length/3;P.push(min[0]+(x+a/q)*h,min[1]+(y+b/q)*h,min[2]+(z+e/q)*h);}
  const Q=(a,b,c,d,s)=>{if(a<0||b<0||c<0||d<0)return;s?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c);};
  for(let z=1;z<Z-1;z++)for(let y=1;y<Y-1;y++)for(let x=1;x<X-1;x++){const s=V[I(x,y,z)]<0;
    if(s!==(V[I(x+1,y,z)]<0))Q(id[I(x,y-1,z-1)],id[I(x,y,z-1)],id[I(x,y,z)],id[I(x,y-1,z)],s);
    if(s!==(V[I(x,y+1,z)]<0))Q(id[I(x-1,y,z-1)],id[I(x-1,y,z)],id[I(x,y,z)],id[I(x,y,z-1)],s);
    if(s!==(V[I(x,y,z+1)]<0))Q(id[I(x-1,y-1,z)],id[I(x,y-1,z)],id[I(x,y,z)],id[I(x-1,y,z)],s);}
  const g=new THREE.BufferGeometry(),nn=[],cc=[],e=h*.4;for(let k=0;k<P.length;k+=3){const [x,y,z]=[P[k],P[k+1],P[k+2]];const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,c)||1;nn.push(a/l,b/l,c/l);if(color)cc.push(...color(x,y,z,a/l,b/l,c/l));}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));if(color)g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));g.setIndex(idx);return g;}
