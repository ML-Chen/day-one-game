import * as P from '/lib/props.js';import * as C from '/lib/cast.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await ctx.setSky('qwantani_sunrise_puresky',{shadowSize:+(q.ss||8),sunDir:[-.5,.75,.8],background:false,sunIntensity:2.6,envIntensity:.8});
scene.background=new THREE.Color(0xb9c4cc);const g=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x9ea4a6,roughness:.95}));g.rotation.x=-Math.PI/2;g.receiveShadow=true;scene.add(g);
ctx.look.fog.density=0;ctx.look.aoRadius=+(q.ao||.15);ctx.look.exposure=.85;
const t0=performance.now();const L=eval('['+(q.what||'P.deliveryBot()')+']');let x=0;const gap=+(q.gap||.3);const items=[];for(const o of L){if(q.ry)o.rotation.y=+q.ry;const b=new THREE.Box3().setFromObject(o),w=b.max.x-b.min.x;o.position.x=x-b.min.x;x+=w+gap;items.push(o)}for(const o of items){o.position.x-=(x-gap)/2;scene.add(o)}
console.log('BUILD ms',Math.round(performance.now()-t0),'width',x.toFixed(2));
const cam=new THREE.PerspectiveCamera(+(q.fov||28),1,.02,900);const cp=(q.cam||'0,1.2,5').split(',').map(Number),ct=(q.at||'0,.4,0').split(',').map(Number);cam.position.set(...cp);cam.lookAt(...ct);return {camera:cam};}
