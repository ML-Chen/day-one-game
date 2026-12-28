import * as G from '/lib/green.js';import {romance} from '/lib/romance.js';
// wall with window boxes, a hanging basket and ivy
export async function build(ctx){const {THREE,scene,q}=ctx;await romance(ctx,q.look||'day',{sunAz:+(q.az||150),size:7});const W=await ctx.pbr('red_brick_03',1);for(const k of['map','normalMap','roughnessMap'])W[k].repeat.set(4,2);
 const w=new THREE.Mesh(new THREE.PlaneGeometry(9,4.5),W);w.position.y=2.25;w.receiveShadow=true;scene.add(w);const f=new THREE.Mesh(new THREE.PlaneGeometry(30,30).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xb3aca2,roughness:.9}));f.receiveShadow=true;scene.add(f);
 [[-.9,1],[.75,2]].forEach(([x,s])=>{const g=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.4),new THREE.MeshStandardMaterial({color:0x34444c,roughness:.08,metalness:.3}));g.position.set(x,2.0,.01);scene.add(g);const b=G.windowBox(1.2,{seed:s});b.position.set(x,1.08,0);scene.add(b);});
 const h=G.hangingBasket({seed:3});h.position.set(1.95,2.7,.45);scene.add(h);const i=G.ivy(1.9,3.4,{seed:2,autumn:q.season==='autumn'});i.position.set(-2.7,0,0);scene.add(i);
 const cam=new THREE.PerspectiveCamera(+(q.fov||38),1,.05,200);cam.position.set(...(q.cam||'.3,1.6,4.8').split(',').map(Number));cam.lookAt(...(q.at||'-.35,1.55,0').split(',').map(Number));ctx.look.aoRadius=.25;return{camera:cam};}
