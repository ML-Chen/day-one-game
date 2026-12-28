import * as G from '/lib/green.js';import {romance} from '/lib/romance.js';
// park corner. q: look=gold|day|dawn|dusk|night, az, season, cam, at, fov, many=N, meadow=0
export async function build(ctx){const {THREE,scene,q}=ctx,n=(s,d)=>(s||d).split(',').map(Number);await romance(ctx,q.look||'gold',{sunAz:+(q.az||320),size:+(q.ss||32)});
  const H=(x,z)=>.35*Math.sin(x*.12+1)*Math.cos(z*.1)+.12*Math.sin(x*.31+z*.2),path=(x,z)=>Math.abs(x-3.2-2.2*Math.sin(z*.16))<1.25;
  const g=new THREE.PlaneGeometry(400,400,260,260).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i)));g.computeVertexNormals();
  const ground=new THREE.Mesh(g,G.lawnMat?G.lawnMat():new THREE.MeshStandardMaterial({color:0x5d8434,roughness:.95}));ground.receiveShadow=true;scene.add(ground);
  {const s=[],L=60;for(let i=0;i<=L*2;i++){const z=-L+i;s.push([3.2+2.2*Math.sin(z*.16),z]);}const P=[],I=[];s.forEach(([x,z],i)=>{for(const d of[-1.2,1.2])P.push(x+d,H(x+d,z)+.05,z);if(i){const a=i*2-2;I.push(a,a+2,a+1,a+1,a+2,a+3);}});const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setIndex(I);b.computeVertexNormals();const m=new THREE.Mesh(b,new THREE.MeshStandardMaterial({color:0xc9b48f,roughness:.95,side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m);}
  let t0=performance.now();const T=[[-5.5,-7,1.1],[8.5,-10,1.25],[-1.5,-19,1.15],[-13,-14,1.3],[14,-20,1.2]].map(([x,z,s],i)=>[x,H(x,z)-.12,z,i*1.7,s]);
  if(q.many){let s=5;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<+q.many;i++){const a=R()*6.28,d=26+R()*(+(q.spread||160));T.push([Math.cos(a)*d,H(Math.cos(a)*d,Math.sin(a)*d)-.12,Math.sin(a)*d,R()*6,.8+R()*.6]);}}
  const tr=G.streetTrees(ctx,T,{season:q.season||'summer'});scene.add(tr);console.log('trees ms',Math.round(performance.now()-t0),JSON.stringify(G.treeCost()));
  if(G.meadow&&q.meadow!=='0'){t0=performance.now();const m=G.meadow(ctx,{heightAt:H,inside:(x,z)=>!path(x,z),center:[0,4],radius:+(q.mr||45),density:+(q.dens||1),flowers:q.fl!=='0'});scene.add(m);console.log('meadow ms',Math.round(performance.now()-t0),'tris',m.userData.tris);}
  const cam=new THREE.PerspectiveCamera(+(q.fov||42),1,.05,1500);cam.position.set(...n(q.cam,'0,1.5,9'));cam.lookAt(...n(q.at,'0,2.6,-8'));return{camera:cam};}
