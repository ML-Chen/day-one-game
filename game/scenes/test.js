export async function build(ctx){const {THREE,scene}=ctx;await ctx.setSky('qwantani_sunrise_puresky',{shadowSize:10});
const g=new THREE.Mesh(new THREE.PlaneGeometry(60,60),await ctx.pbr('asphalt_02',14));g.rotation.x=-Math.PI/2;g.receiveShadow=true;scene.add(g);
const m=new THREE.Mesh(new THREE.SphereGeometry(1,64,32),new THREE.MeshStandardMaterial({color:0xffcc33,roughness:.35}));m.position.y=1;m.castShadow=true;scene.add(m);
const camera=new THREE.PerspectiveCamera(40,1,.1,3000);camera.position.set(4,2,6);camera.lookAt(0,1,0);return {camera};}
