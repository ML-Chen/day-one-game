import {loadCity,brooklynBridge} from '/lib/city.js';import {Water} from 'three/addons/objects/Water.js';
export async function build(ctx){const {THREE,scene,q}=ctx;
 const P={harbor:{p:[1420,14,820],l:[300,95,60],f:36,ss:1100},stone:{p:[-60,2,700],l:[-110,8,665],f:60,ss:90},roof:{p:[330,75,250],l:[-150,60,-100],f:55,ss:400},over:{p:[700,520,1100],l:[-50,60,100],f:40,ss:1000}}[q.v||'over'];
 const p=(q.p||P.p.join()).split(',').map(Number),l=(q.l||P.l.join()).split(',').map(Number);
 await ctx.setSky(q.sky||'kloofendal_48d_partly_cloudy_puresky',{shadowSize:+(q.ss||P.ss),shadowRes:8192,target:[l[0]*.5+p[0]*.5,0,l[2]*.5+p[2]*.5],rotate:+(q.rot||0),sunIntensity:+(q.sun||3.6),envIntensity:+(q.env||1),bgIntensity:+(q.bg||1)});
 await loadCity(ctx,{night:+(q.night||0)});scene.add(brooklynBridge());
 const N=await new THREE.TextureLoader().loadAsync('/tex/waternormals.jpg');N.wrapS=N.wrapT=THREE.RepeatWrapping;
 const w=new Water(new THREE.PlaneGeometry(14000,14000),{textureWidth:1024,textureHeight:1024,waterNormals:N,sunDirection:ctx.sunDir.clone(),sunColor:0xffe2b8,waterColor:0x0b2229,distortionScale:2.2,fog:false});w.rotation.x=-Math.PI/2;w.position.y=-2.4;w.material.uniforms.size.value=.6;scene.add(w);
 const camera=new THREE.PerspectiveCamera(+(q.f||P.f),1,.2,12000);camera.position.set(...p);camera.lookAt(...l);ctx.look.aoRadius=+(q.ao||3);ctx.look.exposure=+(q.ex||1);Object.assign(ctx.look.fog,{density:+(q.fd||.0003),heightFall:+(q.fh||.004),color:q.fc?+('0x'+q.fc):0xa9bdd4,sun:q.fs?+('0x'+q.fs):0xffd2a0,sky:+(q.fsk||0)});w.material.uniforms.size.value=+(q.ws||4);return {camera};}
