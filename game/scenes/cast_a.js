import * as C from '/lib/cast.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await ctx.setSky('qwantani_sunrise_puresky',{shadowSize:8,sunDir:[-.5,.75,.8],background:false,sunIntensity:2.6,envIntensity:.9});
scene.background=new THREE.Color(0xb9c4cc);const g=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:0xa9aeb0,roughness:.95}));g.rotation.x=-Math.PI/2;g.receiveShadow=true;scene.add(g);
ctx.look.fog.density=0;ctx.look.aoRadius=.12;ctx.look.exposure=.95;
const t0=performance.now();const names=(q.who||'player').split(',');const poses=(q.pose||'stand').split(',');const n=names.length;
names.forEach((w,i)=>{const p=w[0]==='r'&&!isNaN(w.slice(1))?C.randomPerson(+w.slice(1),{lod:+(q.lod??1)}):C.CAST[w]({lod:+(q.lod??0)});const d=+(q.gap||.85);p.position.x=(i-(n-1)/2)*d;p.rotation.y=+(q.ry||0);if(q.pose)C.pose(p,poses[i%poses.length],{phase:+(q.phase||.12)});if(q.look)C.lookAtPoint(p,new THREE.Vector3(...q.look.split(',').map(Number)));scene.add(p)});
console.log('BUILD ms',Math.round(performance.now()-t0));
const cam=new THREE.PerspectiveCamera(+(q.fov||28),1,.05,500);const cp=(q.cam||'0,1.2,5').split(',').map(Number),ct=(q.at||'0,.9,0').split(',').map(Number);cam.position.set(...cp);cam.lookAt(...ct);return {camera:cam};}
