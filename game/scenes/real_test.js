// People-only test. ?who list, ?pose, ?close, ?turn
import * as C from '/lib/real.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await C.ready(ctx);await ctx.setSky('kloofendal_48d_partly_cloudy_puresky',{sunAz:+(q.az||215),shadowSize:3.5,shadowRes:2048,sunIntensity:+(q.sun||3.6),envIntensity:.9,background:false});scene.background=new THREE.Color(0x9fb0c0);
 const g=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:0x9aa7b5,roughness:.95}));g.rotation.x=-Math.PI/2;g.receiveShadow=true;scene.add(g);
 const L=(q.l||'player,friend,sal').split(','),po=(q.pose||'stand').split(','),n=Math.max(L.length,po.length),sp=+(q.sp||.8),cols=+(q.cols||n),P=[];
 for(let i=0;i<n;i++){const k=L[i%L.length],p=/^\d+$/.test(k)?C.randomPerson(+k):C.CAST[k]();const [pn,ph]=po[i%po.length].split(':');C.pose(p,pn,1,ph===undefined?undefined:+ph);p.position.set((i%cols-(cols-1)/2)*sp,0,-Math.floor(i/cols)*(+(q.row||1.6)));p.rotation.y=+(q.turn||0);scene.add(p);P.push(p)}
 const camera=new THREE.PerspectiveCamera(+(q.f||24),1,.05,200);const c=(q.c||'0,1.15,6').split(',').map(Number),t=(q.t2||'0,.92,0').split(',').map(Number);camera.position.set(...c);camera.lookAt(...t);if(q.look)for(const p of P)C.lookAtPoint(p,camera.position.clone());
 ctx.look.aoRadius=.12;ctx.look.exposure=+(q.ex||.9);ctx.look.fog.density=0;ctx.look.bloom=.05;return{camera}}
