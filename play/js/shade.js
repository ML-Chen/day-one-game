// One lighting model for the whole game, cheap enough for phones: sun with city-wide shadows from a height map, sky light, lamp glow, haze, film look.
import * as THREE from 'three';
const v3=(...a)=>({value:new THREE.Vector3(...a)}),v4=(...a)=>({value:new THREE.Vector4(...a)}),f=x=>({value:x});
export const blank=(r=255,g=r,b=r)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t;};
export const U={uSun:v3(.6,.3,-.7),uSunC:v3(5,3,1.7),uAmbT:v3(.7,.6,1),uAmbS:v3(.9,.55,.6),uAmbB:v3(.35,.25,.25),uFogC:v3(.6,.45,.75),uFogS:v3(1.6,.8,.45),uFog:v4(.0007,.006,.8,6),
  uShH:f(blank(0)),uShR:v4(-850,-1050,1/2048,0),uAO:f(blank(200)),uGlow:f(blank(0)),uAoR:v4(-330,60,1/1160,1/840),uGlowC:v3(1.5,.75,.3),
  uDyn:f(blank(255)),uDynM:f(new THREE.Matrix4()),uDynOn:f(0),uNight:f(.2),uLit:f(.35),uExp:f(1),uSat:f(1.16),uShT:v3(.93,.94,1.1),uHiT:v3(1.05,1,.94),uTime:f(0),
  uSkyA:f(blank(120,90,140)),uSkyB:f(blank(120,90,140)),uSkyMix:f(0),uSkyRot:new THREE.Uniform(new THREE.Vector2(0,0)),uSkyK:f(1),uWarm:v3(1,.72,.42)};
export const HEAD=`
uniform vec3 uSun,uSunC,uAmbT,uAmbS,uAmbB,uFogC,uFogS,uGlowC,uShT,uHiT,uWarm;uniform vec4 uFog,uShR,uAoR;uniform sampler2D uShH,uAO,uGlow,uDyn,uSkyA,uSkyB;uniform mat4 uDynM;uniform float uDynOn,uNight,uLit,uExp,uSat,uTime,uSkyMix,uSkyK;uniform vec2 uSkyRot;
float citySun(vec3 p){float h=texture2D(uShH,(p.xz-uShR.xy)*uShR.z).r;return smoothstep(-.9,1.1,p.y-h);}
float dynSun(vec3 p){
#ifdef DYN
 if(uDynOn<.5)return 1.;vec4 q=uDynM*vec4(p,1.);vec3 c=q.xyz*.5+.5;vec2 e=min(c.xy,1.-c.xy);float k=smoothstep(0.,.08,min(e.x,e.y));if(k<=0.||c.z>1.)return 1.;vec2 px=vec2(1./DYN);float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))-.5;s+=step(c.z-.0016,texture2D(uDyn,c.xy+o*px*1.3).r);}return mix(1.,s*.25,k);
#else
 return 1.;
#endif
}
float skyOpen(vec3 p){vec2 u=(p.xz-uAoR.xy)*uAoR.zw;float a=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?.6:texture2D(uAO,u).r;return mix(.22+.78*a,1.,clamp(p.y*.016,0.,1.));}
vec3 lampLight(vec3 p){vec2 u=(p.xz-uAoR.xy)*uAoR.zw;return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec3(0.):uGlowC*texture2D(uGlow,u).r*max(0.,1.-p.y*.16);}
vec3 amb(vec3 n){return n.y>0.?mix(uAmbS,uAmbT,n.y):mix(uAmbS,uAmbB,-n.y);}
vec2 skyUV(vec3 d){float a=atan(d.z,d.x)+uSkyRot.x;return vec2(a*.15915494+.5,acos(clamp(d.y,0.,1.))*.63661977);}
vec3 skyT(vec3 d,float l){vec2 u=skyUV(d);u.y=min(u.y,.997);vec3 a=textureLod(uSkyA,u,l).rgb;a*=a;if(uSkyMix>0.){vec3 b=textureLod(uSkyB,u,l).rgb;a=mix(a,b*b,uSkyMix);}return a*6.*uSkyK;}
vec3 haze(vec3 c,vec3 p){vec3 r=p-cameraPosition;float L=length(r);vec3 v=r/max(L,.01);float k=uFog.y*v.y;float od=uFog.x*exp(-uFog.y*max(cameraPosition.y,0.))*(abs(k)<1e-5?L:(1.-exp(-k*L))/k);float f=min(1.-exp(-od),uFog.z);return mix(c,mix(uFogC,uFogS,pow(max(dot(v,uSun),0.),uFog.w)),f);}
vec3 film(vec3 x){x*=uExp;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);float l=dot(x,vec3(.2126,.7152,.0722));x*=mix(uShT,uHiT,smoothstep(.05,.6,l));x=max(mix(vec3(l),x,uSat),0.);return pow(x,vec3(1./2.2));}
vec4 outc(vec3 c,vec3 p,float a){return vec4(film(haze(c,p)),a);}
`;
const kit={};
// opts: color, map, vertexColors, emissive (colour), glow, spec, leaf, toon, cut, double, extra uniforms
export function mat(o={}){const m=new THREE.ShaderMaterial({uniforms:{...U,uCol:{value:new THREE.Color(o.color??0xffffff)},uEm:{value:new THREE.Color(o.emissive??0).multiplyScalar(o.glow??1)},uMap:{value:o.map||null},uSpec:{value:new THREE.Vector2(o.spec??.04,o.shine??24)},...(o.uniforms||{})},
  vertexColors:!!o.vertexColors,side:o.double?THREE.DoubleSide:THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??true,
  defines:{...(o.map?{MAP:1}:{}),...(o.leaf?{LEAF:1}:{}),...(o.toon?{TOON:1}:{}),...(o.cut?{CUT:o.cut.toFixed(2)}:{}),...(o.sway?{SWAY:1}:{}),...(o.dyn!==false&&QUAL.dyn?{DYN:QUAL.dyn.toFixed(1)}:{}),...(o.em2?{EM2:1}:{}),...(o.defines||{})},
  vertexShader:`varying vec3 vP,vN,vC;varying vec2 vU;uniform float uTime;
#include <skinning_pars_vertex>
void main(){vU=uv;vC=vec3(1.);
#ifdef USE_COLOR
 vC*=color;
#endif
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vec3 objectNormal=normal;vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
 vec4 w=vec4(transformed,1.);vec3 n=objectNormal;
#ifdef USE_INSTANCING
 w=instanceMatrix*w;n=mat3(instanceMatrix)*n;
#endif
 w=modelMatrix*w;vN=mat3(modelMatrix)*n;
#ifdef SWAY
 float k=max(w.y-1.,0.)*.012;w.x+=sin(uTime*1.3+w.x*.35+w.z*.2)*k;w.z+=cos(uTime*1.1+w.z*.4)*k*.7;
#endif
 ${o.vert||''}
 vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${HEAD}varying vec3 vP,vN,vC;varying vec2 vU;uniform vec3 uCol,uEm;uniform sampler2D uMap;uniform vec2 uSpec;${o.pars||''}
void main(){vec3 a=uCol*vC;float al=1.;
#ifdef MAP
 vec4 t=texture2D(uMap,vU);
#ifdef CUT
 if(t.a<CUT)discard;
#endif
 a*=t.rgb*t.rgb;al=t.a;
#endif
 vec3 N=normalize(vN);
#ifndef LEAF
 if(!gl_FrontFacing)N=-N;
#endif
 vec3 V=normalize(cameraPosition-vP);vec3 em=uEm;float sp=uSpec.x;${o.frag||''}
 float nl=dot(N,uSun),sh=1.;
#ifdef SHV
 sh=vSh;
#else
 sh=citySun(vP+N*.4+vec3(0,.3,0))*dynSun(vP+N*.03);
#endif
#ifdef TOON
 float d=smoothstep(-.05,.22,nl)*.86+smoothstep(.2,.9,nl)*.24;
#elif defined(LEAF)
 float d=max(nl,0.)*.55+.32+pow(max(dot(-V,uSun),0.),3.)*.9;
#else
 float d=max(nl,0.);
#endif
 float o=skyOpen(vP);vec3 c=a*(uSunC*d*sh+amb(N)*o+lampLight(vP)*(.55+.45*max(N.y,0.)+.3));
#ifdef TOON
 c+=a*uSunC*.35*pow(1.-max(dot(N,V),0.),3.)*(sh*.7+.1)*smoothstep(-.4,.5,dot(-V,uSun)+.4);
#endif
 vec3 h=normalize(V+uSun);c+=uSunC*sp*pow(max(dot(N,h),0.),uSpec.y)*(uSpec.y+2.)*.12*sh*step(0.,nl);
#ifdef EM2
 em+=uWarm*EM2AMT;
#endif
 c+=em;gl_FragColor=outc(c,vP,al);}`});m.userData.opts=o;return m;}
export const QUAL={dyn:1024,low:false}; // set by main.js before any material is made
export const glowMat=(color,k=1)=>new THREE.ShaderMaterial({uniforms:{...U,uCol:{value:new THREE.Color(color).multiplyScalar(k)}},vertexShader:`varying vec3 vP;varying vec3 vC;void main(){vC=vec3(1.);vec4 w=vec4(position,1.);
#ifdef USE_INSTANCING
 w=instanceMatrix*w;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=instanceColor;
#endif
 w=modelMatrix*w;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`${HEAD}varying vec3 vP,vC;uniform vec3 uCol;void main(){gl_FragColor=outc(uCol*vC,vP,1.);}`});
