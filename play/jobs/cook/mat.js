// Materials and light. One shared material for the room, one for people, both with the same warm film look.
import * as THREE from 'three';
export const G={uDay:{value:new THREE.Vector3(1,.8,.6)},uLampC:{value:new THREE.Vector3(1,.6,.3)},uL0:{value:new THREE.Vector4(0,1,-.6,1)},uL1:{value:new THREE.Vector4(0,1,-2,1)},uL2:{value:new THREE.Vector4(0,1,-2,1)},uGlowK:{value:1},uTime:{value:0},uWin:{value:new THREE.Vector3(1,1,1)},uSat:{value:1.14},uAmbK:{value:1}};
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
`vec3 CustomToneMapping(vec3 x){x*=toneMappingExposure;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);float l=dot(x,vec3(.2126,.7152,.0722));x*=mix(vec3(.93,.96,1.08),vec3(1.04,1.,.94),smoothstep(.05,.6,l));return clamp(mix(vec3(l),x,1.03),0.,1.);}`);
const LAMP=`uniform vec4 uL0,uL1,uL2;uniform vec3 uLampC,uDay;uniform float uGlowK,uAmbK;
vec3 lampAt(vec4 L,vec3 p,vec3 n){vec3 d=L.xyz-p;float r=dot(d,d);d*=inversesqrt(r);return uLampC*L.w*(max(dot(n,d),0.)*.8+.2)/(r*1.6+.35);}
vec3 lamps(vec3 p,vec3 n){return lampAt(uL0,p,n)+lampAt(uL1,p,n)+lampAt(uL2,p,n);}`;
export function uber(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,map:o.map||null,roughness:1,metalness:1,side:o.side??THREE.FrontSide,transparent:!!o.transparent,opacity:o.opacity??1,envMapIntensity:o.env??1});
  m.defines={...m.defines,...(o.baked?{BAKED:1}:{}),...(o.defines||{})};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,o.uniforms||{});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aM;varying vec4 vM;varying vec3 vWP,vWN;
#ifdef BAKED
attribute vec3 aB0,aB1;varying vec3 vB0,vB1;
#endif
${o.vpars||''}`).replace('#include <begin_vertex>',`#include <begin_vertex>
vM=aM;
#ifdef BAKED
vB0=aB0*aB0;vB1=aB1*aB1;
#endif
${o.vert||''}`).replace('#include <project_vertex>',`#include <project_vertex>
{vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
#ifdef USE_BATCHING
wq=batchingMatrix*wq;wn=mat3(batchingMatrix)*wn;
#endif
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
#endif
vWP=(modelMatrix*wq).xyz;vWN=mat3(modelMatrix)*wn;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vM;varying vec3 vWP,vWN;
#ifdef BAKED
varying vec3 vB0,vB1;
#endif
${LAMP}${o.fpars||''}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=vM.x;')
    .replace('#include <metalnessmap_fragment>',`float metalnessFactor=vM.y;${o.frag||''}`)
    .replace('#include <lights_fragment_maps>',`vec3 wN=normalize(vWN)*(gl_FrontFacing?1.:-1.);
#if defined(USE_ENVMAP)
#ifdef BAKED
 vec3 bk=vB0*uDay*3.2+vB1*uLampC*3.2;irradiance+=bk*PI;float occ=clamp(dot(vB0+vB1,vec3(.6))+.1,0.,1.);radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*occ*(.35+.65*occ);
#else
 iblIrradiance+=getIBLIrradiance(geometryNormal)*uAmbK;irradiance+=lamps(vWP,wN)*PI;
 radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
#endif
#endif
`).replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*vM.z*vM.z*8.*uGlowK;${o.frag2||''}`)
    .replace('#include <opaque_fragment>',`{float fr=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),2.5);outgoingLight+=diffuseColor.rgb*vM.w*(.10+fr*.55)*(uDay*.5+uLampC*.6);}
#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'uber'+JSON.stringify(m.defines)+(o.key||'');return m;}
// People: soft cartoon shading that still takes real shadows. k: 0 cloth 1 skin 2 face 3 hair 4 eyes 5 top
export function peopleMat(map){const m=new THREE.MeshToonMaterial({map});m.alphaToCoverage=true;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,{uFlush:{value:new THREE.Vector4(0,0,0,0)}});m.userData.u=s.uniforms;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute float aK;varying float vK;varying vec3 vWP,vWN,vHP;`).replace('#include <begin_vertex>','#include <begin_vertex>\nvK=aK;vHP=position;')
     .replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=mat3(modelMatrix)*objectNormal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vK;varying vec3 vWP,vWN,vHP;uniform vec4 uFlush;${LAMP}`)
     .replace('#include <map_fragment>',`float kk=floor(vK+.5);vec4 tx=texture2D(map,vMapUv,-.8);if(kk>7.5){kk-=8.;diffuseColor.a=clamp((tx.a-.5)*3.4,0.,1.);if(diffuseColor.a<.06)discard;}vec3 al=tx.rgb*tx.rgb;al=mix(vec3(dot(al,vec3(.3,.59,.11))),al,kk==1.||kk==2.?.84:.86);if(kk==1.||kk==2.)al=mix(al,al*vec3(1.10,1.,.96),.6);
if(kk==1.||kk==2.)al=mix(al,uFlush.rgb*dot(al,vec3(.4,.5,.1))*1.7,uFlush.a);diffuseColor.rgb*=al;`)
     .replace('#include <gradientmap_pars_fragment>',`vec3 getGradientIrradiance(vec3 n,vec3 l){float d=dot(n,l);return vec3(smoothstep(-.08,.20,d)*.80+smoothstep(.2,.9,d)*.26);}`)
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 wN=normalize(vWN),vV=normalize(cameraPosition-vWP);vec3 lp=mix(lamps(vWP,wN),lamps(vWP,normalize(wN+vV*1.2)),.6);vec3 am=mix(vec3(.30,.27,.30)*uDay,uDay*vec3(.42,.36,.33),wN.y*.5+.5)*uAmbK+lp*1.05;
 float rim=pow(1.-max(dot(wN,vV),0.),3.);am+=uDay*rim*.55*smoothstep(.2,-.8,wN.x);
 if(kk==3.){float hb=dot(wN,normalize(vV+vec3(0.,1.25,0.)));float hs=smoothstep(.80,.90,hb)*(1.-smoothstep(.95,.985,hb))*(1.-smoothstep(.80,.97,wN.y));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+vec3(.05,.045,.04),hs*.7);am*=1.+hs*.4;}
 if(kk==4.)am+=.16;reflectedLight.directDiffuse*=(kk==1.||kk==2.)?.72:.88;reflectedLight.indirectDiffuse+=am*diffuseColor.rgb;}`);};
  m.customProgramCacheKey=()=>'folk';return m;}
// Little picture of a warm room for reflections
export function makeEnv(renderer){const s=new THREE.Scene();const box=(x,y,z,w,h,d,c,k=1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m);};
  box(0,0,0,12,7,12,0x2c6a66,.42);box(0,-3.4,0,12,.1,12,0x8a4a24,.35);box(0,3.4,0,12,.1,12,0xe8c9a0,.55);
  for(const z of[-3.2,-.4,2.4])box(-5.9,.9,z,.1,3.2,2.0,0xffd9a0,9);box(5.9,0,0,.1,3,8,0x9a3040,.5);
  for(const[x,z]of[[-2,-2],[1,-3],[2.4,0],[-.8,1.6],[.6,-.4]])box(x,2.7,z,.5,.12,.5,0xffc27a,16);box(0,1.4,5.9,7,2.2,.1,0xffe6c4,1.3);box(3,-1.4,-5.9,5,1.6,.1,0xd06a3a,.8);
  const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.025).texture;p.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return t;}
