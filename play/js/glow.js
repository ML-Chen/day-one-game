// Everything that happens to the picture after the scene is drawn: soft glow around bright things, sun beams between the buildings, film curve, vignette.
//   const glow=createGlow({renderer}); each frame glow.render(scene, camera) instead of renderer.render(scene, camera); glow.setQuality(0..5); glow.setSize() after a size change.
// Cost estimate (counted from the shaders, NOT measured on a real graphics chip), step 4, a scene of 1.05 million pixels:
//   texture reads per pixel: walls 10, road 17 (cobbles 19, right beside walls +4), water 21, people 8, sky 1 to 2. Average about 14, drawn about 1.3 times over = 19 million.
//   after the scene, in passes the size of the picture: resolve of the 4 samples 1, beams 1/16 (12 reads), blur 1/16 (5), glow chain 0.17 (4 to 8), last pass 1 at screen size (7) = 10 million reads.
//   calculation: roughly 900 steps per scene pixel, about 1.2 billion per picture; memory traffic about 70 MB.
//   That gives about 5 to 6 ms on built-in graphics from 2020 on (2 trillion steps/s at about 35 % use) and about 12 to 15 ms on small ones from 2017 (0.4 trillion). The slower ones go down to a smaller picture by themselves.
//   Each step down saves: 5 to 4 a quarter of the shadow map, fewer reflections; 4 to 3 shorter beams; 3 to 2 no beams, no rooms behind windows; 2 to 1 half shadow map; 1 to 0 no moving shadows, reflections, glints or far buildings.
import * as THREE from 'three';import {U,FILM,CODEC} from './shade.js';
const STEPS=[{aa:4,n:3,beam:0},{aa:4,n:4,beam:0},{aa:4,n:4,beam:0},{aa:4,n:5,beam:8},{aa:4,n:5,beam:12},{aa:4,n:5,beam:16}]; // edge samples on every step: the small steps draw few pixels, and phones do it almost for free
let R=null,Q=4,q=STEPS[4],main=null,down=[],up=[],beam=null,W=0,H=0,ok=false,T=THREE.HalfFloatType,M={},broken=false;
export const look={bloom:.05,beam:1,vig:.20,on:true};
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const tri=new THREE.Mesh(geo);tri.frustumCulled=false;const stage=new THREE.Scene();stage.add(tri);
const VS=`varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const pass=(frag,uniforms)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:VS,defines:T===THREE.HalfFloatType?{}:{BYTE:1},fragmentShader:`precision highp float;varying vec2 v;${CODEC}
#ifdef BYTE
#define PUT(x) enc(x)
#define GET(x) dec(x)
#else
#define PUT(x) (x)
#define GET(x) (x)
#endif
${frag}`});
export function initGlow(renderer){R=renderer;const e=R.extensions;T=e.has('EXT_color_buffer_float')||e.has('EXT_color_buffer_half_float')?THREE.HalfFloatType:THREE.UnsignedByteType;const px=()=>({value:new THREE.Vector2()}),t=()=>({value:null});
  // 1: quarter size picture of the bright parts only
  M.bright=pass(`uniform sampler2D t;uniform vec2 px;uniform float ex;void main(){vec3 s=vec3(0.);float w=0.,a=1.;for(int i=0;i<4;i++){vec4 c=texture2D(t,v+(vec2(float(i&1),float(i>>1))*2.-1.)*px);vec3 x=min(dec(c.rgb)*ex,vec3(9.));float l=max(max(x.r,x.g),x.b);x*=smoothstep(.95,2.1,l)*mix(.42,1.,step(.012,c.a));float k=1./(1.+l*.6);s+=x*k;w+=k;a=min(a,c.a);}gl_FragColor=vec4(PUT(s/w),a);}`,{t:t(),px:px(),ex:U.uExp});
  M.down=pass(`uniform sampler2D t;uniform vec2 px;void main(){vec3 s=GET(texture2D(t,v).rgb)*2.;for(int i=0;i<4;i++)s+=GET(texture2D(t,v+(vec2(float(i&1),float(i>>1))*2.-1.)*px).rgb);gl_FragColor=vec4(PUT(s/6.),1.);}`,{t:t(),px:px()});
  M.up=pass(`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(float(i&1),float(i>>1))*2.-1.;s+=GET(texture2D(t,v+d*px).rgb)*2.;s+=GET(texture2D(t,v+vec2(d.x+d.y,d.x-d.y)*px).rgb);}gl_FragColor=vec4(PUT(GET(texture2D(b,v).rgb)+s/12.*k),1.);}`,{t:t(),b:t(),px:px(),k:{value:1.15}});
  // 2: sun beams. Walk from the eye along every line of sight and ask the city shadow map how much of the air is in the sun.
  M.beam=pass(`uniform sampler2D t,uShH;uniform vec4 uShR;uniform float uShF,n;uniform vec3 uSun,uSunD,uSunC,eye;uniform mat4 inv;
void main(){float a=texture2D(t,v).a;float D=a<.012?420.:min(60./a-60.,420.);vec4 q=inv*vec4(v*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-eye);float j=ign(gl_FragCoord.xy),s=0.,w=0.;
 for(int i=0;i<16;i++){if(float(i)>=n)break;float x=(float(i)+j)/n;float r=D*x*x;vec3 p=eye+d*r;float dw=D*2.*x/n;vec2 g=(p.xz-uShR.xy)*uShR.zw;float y=0.;if(all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))){vec4 h=texture2D(uShH,g);y=mix(h.r,h.g,uShF);}s+=dw*exp(-max(p.y,0.)*.016-r*.0035)*smoothstep(-2.5,2.5,p.y-y);}
 float k=exp(-max(eye.y-3.,0.)*.022)*(1.-.8*smoothstep(.45,.85,uSun.y)),mu=dot(d,uSunD),ph=.05+.22*pow(max(mu*.5+.5,0.),4.)+1.0*pow(max(mu,0.),12.);gl_FragColor=vec4(PUT(uSunC*(s*.00055*ph*k)),1.);}`,{t:t(),uShH:U.uShH,uShR:U.uShR,uShF:U.uShF,uSun:U.uSun,uSunD:U.uSunD,uSunC:U.uSunC,eye:{value:new THREE.Vector3()},inv:{value:new THREE.Matrix4()},n:{value:12}});
  M.soft=pass(`uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++)for(int k=0;k<2;k++){vec2 d=(vec2(float(i&1),float(i>>1))*2.-1.)*(k==0?.75:2.2);s+=GET(texture2D(t,v+d*px).rgb);}gl_FragColor=vec4(PUT(s/8.),1.);}`,{t:t(),px:px()});
  // 3: put it together
  M.end=pass(`uniform sampler2D t,g,b;uniform vec2 px;uniform float uExp,uSat,uBloom,uBeam,uVig,uSharp,fx;uniform vec3 uShT,uHiT;${FILM}
vec3 src(vec2 p){return dec(texture2D(t,p).rgb);}
void main(){vec3 c;
 if(fx>.5){ // the scene is smaller than the screen: enlarge it with a curve through 16 points (5 reads), never beyond the colours around, so edges stay clean
  vec2 p=v/px,o=floor(p-.5)+.5,f=p-o,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wm=w1+w2,q0=(o-1.)*px,q3=(o+2.)*px,qm=(o+w2/wm)*px;
  vec3 A=texture2D(t,vec2(qm.x,q0.y)).rgb,B=texture2D(t,vec2(q0.x,qm.y)).rgb,C=texture2D(t,qm).rgb,D=texture2D(t,vec2(q3.x,qm.y)).rgb,E=texture2D(t,vec2(qm.x,q3.y)).rgb;
  float a=wm.x*w0.y,b1=w0.x*wm.y,c1=wm.x*wm.y,d=w3.x*wm.y,e=wm.x*w3.y;c=(A*a+B*b1+C*c1+D*d+E*e)/(a+b1+c1+d+e);vec3 av=(A+B+D+E)*.25;c+=(c-av)*uSharp*.45;c=clamp(c,min(C,min(min(A,B),min(D,E))),max(C,max(max(A,B),max(D,E))));c=clamp(c,0.,.995);}
 else{ // bring back the fine detail that smoothing takes away
  c=texture2D(t,v).rgb;vec3 a=texture2D(t,v+vec2(px.x,0.)).rgb,b1=texture2D(t,v-vec2(px.x,0.)).rgb,c1=texture2D(t,v+vec2(0.,px.y)).rgb,d1=texture2D(t,v-vec2(0.,px.y)).rgb;vec3 lo=min(c,min(min(a,b1),min(c1,d1))),hi=max(c,max(max(a,b1),max(c1,d1)));c=clamp(c+(c-(a+b1+c1+d1)*.25)*uSharp,lo-.012,hi+.012);c=clamp(c,0.,.995);}
 c=dec(c)+GET(texture2D(b,v).rgb)*uBeam;vec3 s=filmic(c+GET(texture2D(g,v).rgb)*uBloom/max(uExp,.1),uExp,uSat,uShT,uHiT);
 vec2 w=v-.5;s*=1.-uVig*smoothstep(.12,.62,dot(w,w)*1.5);gl_FragColor=vec4(s+(ign(gl_FragCoord.xy+7.)-.5)/255.,1.);}`,{t:t(),g:t(),b:t(),px:px(),uExp:U.uExp,uSat:U.uSat,uShT:U.uShT,uHiT:U.uHiT,uBloom:{value:.07},uBeam:{value:1},uVig:{value:.2},fx:{value:0},uSharp:{value:.5}});
  ok=true;}
export function createGlow({renderer}){initGlow(renderer);return{render,setSize,setQuality,look,off(){look.on=false;}};}
const tgt=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{type:T,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,...o});
function free(){for(const t of[main,beam,...down,...up])t?.dispose();main=beam=null;down=[];up=[];}
function make(w,h){free();W=w;H=h;main=tgt(w,h,{type:THREE.UnsignedByteType,depthBuffer:true,samples:q.aa,resolveDepthBuffer:false,resolveStencilBuffer:false});let a=w>>2,b=h>>2;for(let i=0;i<q.n;i++){down.push(tgt(a,b));if(i<q.n-1)up.push(tgt(a,b));a>>=1;b>>=1;}if(q.beam)beam=[0,1].map(()=>tgt(w>>2,h>>2)),beam.dispose=()=>beam.forEach(t=>t.dispose());}
export function setQuality(d){d=Math.max(0,Math.min(5,Math.round(d)));if(d===Q&&main)return;Q=d;q=STEPS[d];free();}
// The scene may be drawn smaller than the screen (r < 1) to save time. The last pass always runs at screen size, on small phone screens with up to 0.9 million pixels, and sharpens, so the picture stays crisp.
let scale=1;export function setSize(w,h,r=1){const d=globalThis.devicePixelRatio||1,out=Math.min(Math.max(d,r),Math.max(r,Math.min(d,1),w&&h?Math.sqrt(.9e6/(w*h)):0));scale=r/out;if(w&&h&&ok&&!broken&&look.on&&Math.abs(R.getPixelRatio()-out)>1e-3){R.setPixelRatio(out);R.setSize(w,h,false);}free();}
function run(m,to,from,extra){const u=m.uniforms;if(from){u.t.value=from.texture;u.px&&u.px.value.set(1/from.width,1/from.height);}if(extra)for(const k in extra)u[k].value=extra[k];tri.material=m;R.setRenderTarget(to);R.render(stage,cam);}
const S=new THREE.Vector2(),dark=()=>dark.t??=(()=>{const t=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;return t;})();
export function render(scene,camera){if(!ok||broken||!look.on){U.uPost.value=0;R.setRenderTarget(null);R.render(scene,camera);return;}
  R.getDrawingBufferSize(S);S.x=Math.round(S.x*scale);S.y=Math.round(S.y*scale);if(!main||S.x!==W||S.y!==H)make(S.x,S.y);const ac=R.autoClear;U.uPost.value=1;R.setRenderTarget(main);R.render(scene,camera);
  if(!make.checked){make.checked=true;const g=R.getContext();R.setRenderTarget(main);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){broken=true;return render(scene,camera);}}
  R.autoClear=false;run(M.bright,down[0],main);for(let i=1;i<down.length;i++)run(M.down,down[i],down[i-1]);let last=down[down.length-1];for(let i=down.length-2;i>=0;i--){run(M.up,up[i],last,{b:down[i].texture});last=up[i];}
  const beams=q.beam&&look.beam>0&&U.uFog.value.x>0&&U.uSunC.value.x>.02;
  if(beams){const u=M.beam.uniforms;u.eye.value.setFromMatrixPosition(camera.matrixWorld);u.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);u.n.value=q.beam;run(M.beam,beam[0],down[0]);run(M.soft,beam[1],beam[0]);}
  run(M.end,null,main,{g:last.texture,b:beams?beam[1].texture:dark(),uBloom:look.bloom,uBeam:look.beam,uVig:look.vig,fx:scale<.99?1:0,uSharp:scale<.99?.8:.55});R.autoClear=ac;}
