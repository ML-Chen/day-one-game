// Small hats that sit on the head bone. Head joint is at the base of the skull; the crown is about 0.20 above it.
import * as THREE from 'three';import {Mesher,sph,cyl,torus,box} from './build.js';import {mat} from './shade.js';
const G=new Map();let M=null;const dome=(rx,ry,rz,a=16,b=8)=>new THREE.SphereGeometry(1,a,b,0,Math.PI*2,0,Math.PI/2).scale(rx,ry,rz);
const MAKE={
 beanie(m){m.add(dome(.118,.125,.13),0xd8483e,0,.115,-.012);m.add(torus(.112,.017,8,24),0xf4efe4,0,.122,-.012,Math.PI/2,0,0,1,1.1,1);m.add(sph(.034,10,8),0xf4efe4,0,.245,-.012);},
 cap(m){m.add(dome(.116,.115,.128),0x2f6fb0,0,.115,-.012);m.add(cyl(.085,.092,.012,20),0x25588c,0,.125,.115,.18,0,0,1,1,.95);m.add(sph(.012,8,6),0xf4efe4,0,.231,-.012);},
 bucket(m){m.add(cyl(.098,.118,.10,22),0xf0c050,0,.185,-.012);m.add(cyl(.118,.178,.055,22,true),0xf0c050,0,.115,-.012);m.add(cyl(.118,.176,.052,22,true),0xc99a34,0,.113,-.012);},
 headphones(m){m.add(torus(.122,.012,8,24,Math.PI),0x2b2f3a,0,.10,-.012);for(const s of[-1,1]){m.add(cyl(.042,.042,.034,16),0xe8543e,s*.122,.085,-.008,0,0,Math.PI/2);m.add(cyl(.034,.034,.02,16),0x2b2f3a,s*.103,.085,-.008,0,0,Math.PI/2);}},
 beret(m){m.add(sph(.142,18,10),0x8f2f45,.018,.182,-.02,.12,0,-.16,1,.34,1);m.add(cyl(.105,.112,.03,20),0x6d2234,0,.145,-.012);m.add(cyl(.006,.006,.03,6),0x6d2234,.03,.24,-.02);},
 helmet(m){m.add(dome(.130,.130,.150),0x3fa58f,0,.112,-.012);for(const x of[-.05,0,.05])m.add(box(.016,.02,.20),0xf4efe4,x,.232-Math.abs(x)*.32,-.012);m.add(torus(.128,.010,6,24),0x2b2f3a,0,.112,-.012,Math.PI/2,0,0,1,1.15,1);},
 crown(m){m.add(cyl(.098,.092,.06,20,true),0xf2bf3a,0,.205,-.012);for(let i=0;i<6;i++){const a=i/6*6.283;m.add(new THREE.ConeGeometry(.026,.055,4),0xf2bf3a,Math.sin(a)*.097,.258,-.012+Math.cos(a)*.097);m.add(sph(.011,8,6),i%2?0xe0483e:0x3f8fd1,Math.sin(a)*.098,.29,-.012+Math.cos(a)*.098);}}};
export function hatMesh(n){if(!MAKE[n])return null;if(!G.has(n)){const m=new Mesher();MAKE[n](m);G.set(n,m.geo());}M??=mat({vertexColors:true,toon:true,double:true});const o=new THREE.Mesh(G.get(n),M);o.userData.cast=true;return o;}
