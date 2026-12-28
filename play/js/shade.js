// One lighting model for the whole game: a warm key light with city-wide soft shadows, cool sky light, light bounced off sunny walls,
// lamp and shop light, haze only in the distance, and one film curve. js/glow.js adds bloom, sun beams and the final grade.
import * as THREE from 'three';
const v3=(...a)=>({value:new THREE.Vector3(...a)}),v4=(...a)=>({value:new THREE.Vector4(...a)}),v2=(...a)=>new THREE.Uniform(new THREE.Vector2(...a)),f=x=>({value:x});
export const blank=(r=255,g=r,b=r,a=255)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,a]),1,1);t.needsUpdate=true;return t;};
// uSun: direction the light comes from (kept steep enough to reach the street). uSunD: where the sun or moon stands in the sky.
// stands in for the shadow picture while moving shadows are off: the shader needs a depth texture that compares, even when it is not read
export const noShadow=new THREE.DepthTexture(1,1);noShadow.compareFunction=THREE.LessEqualCompare;noShadow.minFilter=noShadow.magFilter=THREE.LinearFilter;noShadow.needsUpdate=true;
export const U={uSun:v3(.6,.4,-.7),uSunD:v3(.6,.2,-.7),uSunC:v3(5,3,1.7),uAmbT:v3(.7,.6,1),uAmbS:v3(.9,.55,.6),uAmbB:v3(.35,.25,.25),uFogC:v3(.6,.45,.75),uFogS:v3(1.6,.8,.45),uFog:v4(.0004,.004,.8,6),
  uShH:f(blank(0)),uShF:f(0),uShR:v4(-850,-1050,1/2048,1/2048),uBldR:v3(-850,-1050,1/2048),uBldH:f(blank(0)),uAO:f(blank(200)),uGlow:f(blank(0)),uWall:f(blank(255)),uAoR:v4(-330,60,1/1160,1/840),uGlowC:v3(1.5,.75,.3),uShop:v3(.5,.3,.12),
  uDyn:f(noShadow),uDynM:f(new THREE.Matrix4()),uDynOn:f(0),uDynPx:f(1/1024),uRefl:f(10),uRoom:f(1),uNight:f(.2),uLit:f(.35),uExp:f(1),uSat:f(1.1),uShT:v3(1,1,1),uHiT:v3(1,1,1),uTime:f(0),uPost:f(0),
  uSkyA:f(blank(0,0,0,255)),uSkyB:f(blank(0,0,0,255)),uSkyMix:f(0),uSkyRot:v2(0,0),uSkyZ:v3(.05,.16,.5),uSkyM:v3(.25,.3,.6),uSkyH:v3(.7,.4,.4),uSkyW:v3(1.4,.6,.2),uSkyG:v3(1,.5,.2),uSkyK:f(1),uWarm:v3(1,.70,.38)};
// The film curve. glow.js uses the same text, so the picture is the same with and without post-processing.
export const FILM=`
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 filmic(vec3 x,float ex,float sat,vec3 shT,vec3 hiT){x=max(x*ex,0.);float m=max(max(x.r,x.g),max(x.b,1e-4));vec3 h=x/m*aces(vec3(m));x=mix(aces(x),h,.55);
 float l=dot(x,vec3(.2126,.7152,.0722));x*=mix(shT,hiT,smoothstep(.04,.6,l));x=max(mix(vec3(l),x,sat),0.);return pow(min(x,1.),vec3(1./2.2));}
#define SKIN_G .75
#define SKIN_P .25
// The way back: the scene light that the film curve turns into the colour y on the screen. Used for skin, which has to look like the colour the child chose.
// The brightest channel is solved exactly, the other two with two Newton steps; stable for light skin in full sun too.
vec3 unfilm(vec3 y,float sat){float l=dot(y,vec3(.2126,.7152,.0722));y=max(l+(y-l)/sat,0.);float Y=clamp(max(y.r,max(y.g,y.b)),1e-4,.965),A=2.43*Y-2.51,B=.59*Y-.03,m=(-B-sqrt(max(B*B-.56*A*Y,0.)))/(2.*A);y=min(y,Y);vec3 r=y/Y;
 for(int i=0;i<2;i++){vec3 x=r*m,D=x*(2.43*x+.59)+.14,N=x*(2.51*x+.03),d=((5.02*x+.03)*D-N*(4.86*x+.59))/(D*D);r=clamp(r-(.45*N/D+.55*r*Y-y)/(.45*m*d+.55*Y),0.,1.);}return r*m;}
`;
// Colours travel from the scene to glow.js in 8 bits: y = sqrt(x/(1+x)). Works on every device, keeps bright lights bright, and edges stay smooth.
export const CODEC=`
vec3 enc(vec3 x){x=max(x,0.);return sqrt(x/(1.+x));}
vec3 dec(vec3 y){y*=y;return y/max(1.-y,.012);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
export const HEAD=`
uniform vec3 uSun,uSunD,uSunC,uAmbT,uAmbS,uAmbB,uFogC,uFogS,uGlowC,uShop,uShT,uHiT,uWarm,uSkyZ,uSkyM,uSkyH,uSkyW,uSkyG,uBldR;uniform vec4 uFog,uShR,uAoR;uniform sampler2D uShH,uBldH,uAO,uGlow,uWall,uSkyA,uSkyB;uniform highp sampler2DShadow uDyn;uniform mat4 uDynM;uniform float uShF,uDynOn,uDynPx,uRefl,uRoom,uNight,uLit,uExp,uSat,uTime,uSkyMix,uSkyK,uPost;uniform vec2 uSkyRot;
${FILM}${CODEC}
// x: is this point in the sun (0..1); y: how much sunny wall and pavement is around it (0..1)
vec2 cityLit(vec3 p){vec2 u=(p.xz-uShR.xy)*uShR.zw,e=min(u,1.-u);float k=min(e.x,e.y);if(k<=0.)return vec2(1.,.4);vec4 t=texture2D(uShH,u);vec2 h=mix(t.rb,t.ga,uShF);return mix(vec2(1.,.4),vec2(smoothstep(-.45,.55,p.y-h.x),h.y),min(k*30.,1.));}
float bldTop(vec2 p){return texture2D(uBldH,(p-uBldR.xy)*uBldR.z).r;}
float citySun(vec3 p){return cityLit(p).x;}
float dynSun(vec3 p){if(uDynOn<.5)return 1.;vec4 q=uDynM*vec4(p,1.);vec3 c=q.xyz*.5+.5;vec2 e=min(c.xy,1.-c.xy);float k=smoothstep(0.,.08,min(e.x,e.y));if(k<=0.||c.z>1.||c.z<0.)return 1.;float z=c.z-.00022-uDynPx*.42,s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))-.5;s+=texture(uDyn,vec3(c.xy+o*uDynPx*1.3,z));}return mix(1.,s*.25,k);}
vec2 mapUV(vec3 p){return (p.xz-uAoR.xy)*uAoR.zw;}
bool offMap(vec2 u){return u.x<0.||u.y<0.||u.x>1.||u.y>1.;}
float skyOpen(vec3 p){vec2 u=mapUV(p);float a=offMap(u)?.6:texture2D(uAO,u).r;return mix(.30+.70*a,1.,clamp(p.y*.016,0.,1.));}
vec3 lampLight(vec3 p){vec2 u=mapUV(p);return offMap(u)?vec3(0.):uGlowC*texture2D(uGlow,u).r*max(0.,1.-p.y*.16);}
float hz1(vec2 n){vec2 s=uSun.xz/max(length(uSun.xz),.01);return dot(n,s);}
vec3 amb(vec3 n){return n.y>0.?mix(uAmbS,uAmbT,n.y):mix(uAmbS,uAmbB,-n.y);}
// warm light thrown back by sunny walls and pavement; strongest on faces that look away from the sun
vec3 bounce(vec3 n,float b){return uSunC*vec3(.165,.118,.085)*b*(.62-.38*hz1(n.xz))*(1.-.45*max(n.y,0.));}
// clear sky: deep at the top, glowing toward the sun; clouds are pictures laid over it (rgb = light, a = how much sky shows through)
vec3 skyClear(vec3 d){float mu=dot(d,uSunD),t=max(d.y,0.);vec3 h=mix(uSkyH,uSkyW,smoothstep(-.55,1.,mu));vec3 c=mix(mix(h,uSkyM,smoothstep(0.,.27,t)),uSkyZ,smoothstep(.14,.92,t));float g=max(1.-mu,0.);return c+uSkyG*(exp(-g*36.)*.55+exp(-g*7.)*.38);}
vec4 clouds(vec3 d,float l){float a=atan(d.z,d.x)*.15915494+.5,v=min(acos(clamp(d.y,0.,1.))*.63661977,.998);vec4 c=textureLod(uSkyA,vec2(a+uSkyRot.x,v),l);c.rgb*=c.rgb;if(uSkyMix>0.){vec4 b=textureLod(uSkyB,vec2(a+uSkyRot.y,v),l);c=mix(c,vec4(b.rgb*b.rgb,b.a),uSkyMix);}c.rgb*=3.;return c;}
vec3 skyT(vec3 d,float l){vec4 c=clouds(d,l+1.);return (skyClear(d)*c.a+c.rgb)*uSkyK;}
vec3 haze(vec3 c,vec3 p){vec3 r=p-cameraPosition;float L=length(r);vec3 v=r/max(L,.01);L=max(L-25.,0.);float k=uFog.y*v.y;float od=uFog.x*exp(-uFog.y*max(cameraPosition.y,0.))*(abs(k*L)<1e-3?L:(1.-exp(-k*L))/k);float f=min(1.-exp(-od),uFog.z);return mix(c,mix(uFogC,uFogS,pow(max(dot(v,uSunD),0.),uFog.w)),f);}
vec3 film(vec3 x){if(uPost>.5)return enc(x)+(ign(gl_FragCoord.xy)-.5)/255.;return filmic(x,uExp,uSat,uShT,uHiT);}
float distCode(vec3 p){return uPost>.5?clamp(60./(60.+length(p-cameraPosition)),.02,.98):1.;}
vec4 outc(vec3 c,vec3 p,float a){return vec4(film(haze(c,p)),a);} // see-through surfaces
vec4 outo(vec3 c,vec3 p){return vec4(film(haze(c,p)),distCode(p));} // solid surfaces: alpha carries the distance for glow.js
`;
// opts: color, map, vertexColors, emissive (colour), glow, spec, shine, gloss (0..1 mirror of the sky), leaf, toon, cut, double, extra uniforms; vert, frag, pars, vpars: extra shader text
export function mat(o={}){const m=new THREE.ShaderMaterial({uniforms:{...U,uCol:{value:new THREE.Color(o.color??0xffffff)},uEm:{value:new THREE.Color(o.emissive??0).multiplyScalar(o.glow??1)},uMap:{value:o.map||null},uSpec:{value:new THREE.Vector3(o.spec??.04,o.shine??24,o.gloss??((o.spec??0)>=.4?.8:0))},...(o.uniforms||{})},
  vertexColors:!!o.vertexColors,side:o.double?THREE.DoubleSide:THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??true,
  defines:{...(o.map?{MAP:1}:{}),...(o.leaf?{LEAF:1}:{}),...(o.toon?{TOON:1}:{}),...(o.gloss||(o.spec??0)>=.4?{GLOSS:1}:{}),...(o.transparent?{CLEAR:1}:{}),...(o.cut?{CUT:o.cut.toFixed(2)}:{}),...(o.sway?{SWAY:1}:{}),...(o.em2?{EM2:1}:{}),...(o.defines||{})},
  vertexShader:`varying vec3 vP,vN,vC;varying vec2 vU;uniform float uTime;
#include <skinning_pars_vertex>
${o.vpars||''}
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
  fragmentShader:`${HEAD}varying vec3 vP,vN,vC;varying vec2 vU;uniform vec3 uCol,uEm,uSpec;uniform sampler2D uMap;${o.pars||''}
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
 vec3 V=normalize(cameraPosition-vP);vec3 em=uEm;float sp=uSpec.x,skn=0.;${o.frag||''}
 float nl=dot(N,uSun);vec2 lt=cityLit(vP+N*.4+vec3(0,.3,0));
#ifdef SHV
 float sh=vSh;
#else
 float sh=lt.x*dynSun(vP+N*.05+uSun*.03);
#endif
#ifdef TOON
 float d=smoothstep(-.05,.22,nl)*.80+smoothstep(.2,.9,nl)*.22;
#elif defined(LEAF)
 // leaves: calm, natural greens; a warm sun must not turn them neon yellow
 a=mix(a,vec3(dot(a,vec3(.3,.5,.2))),.14)*vec3(.80,.86,.95);a/=1.+1.3*a.g;
 float d=max(nl,0.)*.55+.20+pow(max(dot(-V,uSun),0.),3.)*.55;
#else
 float d=max(nl,0.);
#endif
 float o=skyOpen(vP);vec3 lamp=lampLight(vP);
#ifdef TOON
 vec3 am=mix(amb(N),uAmbS,.45);am=mix(am,vec3(dot(am,vec3(.34))),.35)*(1.45+uNight*.5)*max(o,.62)+bounce(N,lt.y)*1.3+uAmbB*.35+vec3(.15,.118,.095)*uNight;
#else
 vec3 am=amb(N)*o+bounce(N,lt.y);
 // things standing on the street are darker toward their foot
 am*=1.-.35*exp(-max(vP.y-.12,0.)*3.5)*step(vP.y,3.)*(1.-.6*max(N.y,0.));
#endif
 vec3 li=uSunC*d*sh+am+lamp*(.85+.45*max(N.y,0.));
#ifdef TOON
 // People and animals keep their own colours: the light on them is limited, so that clothes and fur do not turn pale in the sun.
 float lm=dot(li,vec3(.3,.5,.2)),ev=max(lm*uExp,1e-3);vec3 ls=mix(li,vec3(lm),.30)*(1.08*(1.-exp(-ev/.70))/ev);if(skn<.5)a=mix(vec3(dot(a,vec3(.2126,.7152,.0722))),a,.93);
#else
 vec3 ls=li;
#endif
 vec3 c=a*ls;
#ifdef TOON
 // Skin shows the colour the child chose, in sun and in shade: the light only makes it a little brighter, darker or warmer.
 if(skn>.5){float E=max(dot(li,vec3(.3,.55,.15)),1e-4);vec3 y=a*clamp(SKIN_G*pow(E*uExp,SKIN_P),.10,1.08)*mix(vec3(1.),li/E,.20);c=unfilm(y,uSat)/max(uExp,.05);}
 // dark skin is never made lighter; a soft shine shows the shape of the face
 {float dk=exp(-dot(a,vec3(.33))*9.)*smoothstep(.012,.04,a.r-a.b);c+=ls*vec3(1.,.86,.74)*dk*.030*pow(max(dot(N,normalize(V+vec3(0.,.55,0.)+uSun*.35)),0.),9.);}
 {float rim=pow(1.-max(dot(N,V),0.),2.6);c+=(a*.9+.018)*(uSunC*(.26+.40*smoothstep(.62,.34,uSun.y)*(1.-uNight))*(sh*.75+.12)*smoothstep(-.5,.45,dot(-V,uSun)+.45)+uAmbT*.35+lamp*.5)*rim;}
#endif
 vec3 h=normalize(V+uSun);c+=uSunC*sp*pow(max(dot(N,h),0.),uSpec.y)*(uSpec.y+2.)*.12*sh*step(0.,nl);
#ifdef GLOSS
 {vec3 r=reflect(-V,N);float F=.05+.95*pow(1.-max(dot(N,V),0.),5.);vec3 q=mix(amb(vec3(r.x,0.,r.z))*.5,skyT(vec3(r.x,abs(r.y),r.z),3.),smoothstep(-.05,.45,r.y)*o);c+=q*F*uSpec.z+uSunC*pow(max(dot(r,uSun),0.),220.)*uSpec.z*2.*sh;}
#endif
#ifdef EM2
 em+=uWarm*EM2AMT;
#endif
 c+=em;
#ifdef CLEAR
 gl_FragColor=outc(c,vP,al);
#else
 gl_FragColor=outo(c,vP);
#endif
}`});m.userData.opts=o;return m;}
// Things that shine by themselves. k: 1 = lit paper, 3 to 5 = a bulb with a soft halo.
export const glowMat=(color,k=1)=>new THREE.ShaderMaterial({uniforms:{...U,uCol:{value:new THREE.Color(color).multiplyScalar(k)}},vertexShader:`varying vec3 vP;varying vec3 vC;void main(){vC=vec3(1.);vec4 w=vec4(position,1.);
#ifdef USE_INSTANCING
 w=instanceMatrix*w;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=instanceColor;
#endif
 w=modelMatrix*w;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`${HEAD}varying vec3 vP,vC;uniform vec3 uCol;void main(){gl_FragColor=outo(uCol*vC,vP);}`});
