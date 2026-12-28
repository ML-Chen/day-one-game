// Builds the city: buildings, ground, water, sky, bridge, sun shadows and time of day.
import * as THREE from 'three';import {gz,json,image,clamp,lerp,ss} from './assets.js';import {U,HEAD,mat} from './shade.js';import {facadeMat,chunkMesh} from './facade.js';import {brooklynBridge,oneWTC} from './landmarks.js';import {setShadowSize} from './shadow.js';
export let meta,hmap;const W={};export const world=W;
const tex=(im,{srgb=false,rep=true,mip=true,flip=false,aniso=4}={})=>{const t=new THREE.Texture(im);t.flipY=flip;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.anisotropy=aniso;t.needsUpdate=true;return t;};export {tex};
const skyTex=async n=>{const t=tex(await image(`img/sky_${n}.webp`));t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;return t;};
export async function loadWorld(scene,renderer,tick){
  meta=await json('data/world.json');W.skies=await json('data/skies.json');const maxA=renderer.capabilities.getMaxAnisotropy();
  const [nb,gb,hb,brick,plaster,g0,g1,g2,g4,wn,ao,sky]=await Promise.all([gz('data/near.bin'),gz('data/ground.bin'),gz('data/height.bin'),image('img/brick.webp'),image('img/plaster.webp'),image('img/g0.webp'),image('img/g1.webp'),image('img/g2.webp'),image('img/g4.webp'),image('img/waternor.webp'),image('img/ao.png'),skyTex('gold')]);
  U.uSkyA.value=U.uSkyB.value=sky;W.sky={gold:sky};
  U.uAO.value=tex(ao,{rep:false,mip:false});
  // city height map: 16-bit numbers split into two byte planes, stored as differences
  {const[X0,Z0,S,C]=meta.height,b=new Uint8Array(hb),n=S*S;hmap=new Float32Array(n);for(let y=0;y<S;y++){let v=0;for(let x=0;x<S;x++){const o=y*S+x;v=(v+b[o]+(b[n+o]<<8))&65535;hmap[o]=v/8;}}U.uShR.value.set(X0,Z0,1/(S*C),0);
   const half=new Uint16Array(n*4);W.shTex=new THREE.DataTexture(half,S,S,THREE.RGBAFormat,THREE.HalfFloatType);W.shTex.minFilter=W.shTex.magFilter=THREE.LinearFilter;W.shHalf=half;for(let i=0;i<n;i++)half[i*4+1]=THREE.DataUtils.toHalfFloat(hmap[i]);U.uShH.value=W.shTex;}
  W.groundBuf=gb; // street.js reads the tree positions from here
  const fm=W.facade=facadeMat({brick:tex(brick),plaster:tex(plaster)});const city=W.city=new THREE.Group();scene.add(city);let o=0;for(const c of meta.near){const[m,e]=chunkMesh(nb,o,c,fm);o=e;m.name='near';city.add(m);}
  if(tick)await tick();
  scene.add(ground(gb,[g0,g1,g2,g4]));scene.add(W.water=water(tex(wn)));scene.add(W.dome=dome());
  scene.add(W.bridge=brooklynBridge(mat),W.wtc=oneWTC(fm));
  setTime(19.0);return W;
}
export async function loadFar(){const fb=await gz('data/far.bin');let o=0;for(const c of meta.far){const[m,e]=chunkMesh(fb,o,c,W.facade);o=e;m.name='far';W.city.add(m);await 0;}cullFar();}
export async function loadSkies(){for(const n of['dusk','night','day','dawn'])W.sky[n]=await skyTex(n);}
function ground(buf,ims){const L=(k,suf)=>{const[a,n]=meta.ground[k+suf];return a;};const pos=[],lay=[],idx=[];const add=(k,layer,y)=>{for(const f of['','f']){const[va,vn]=meta.ground[k+f+'_v'],[ia,In]=meta.ground[k+f+'_i'];if(!vn)continue;const v=new Int16Array(buf,va,vn),ix=new Uint32Array(buf,ia,In),b=pos.length/3;for(let i=0;i<vn;i+=2){pos.push(v[i]/16,y,v[i+1]/16);lay.push(0,layer);}for(let i=0;i<In;i++)idx.push(ix[i]+b);}};
  add('road',0,0);add('sett',1,.012);add('ped',2,.165);add('walk',3,.15);add('green',4,.17);
  const strip=(k,y0,y1,layer)=>{const[a,n]=meta.ground[k],e=new Int16Array(buf,a,n);for(let i=0;i<n;i+=4){const b=pos.length/3,x0=e[i]/16,z0=e[i+1]/16,x1=e[i+2]/16,z1=e[i+3]/16,g=Math.atan2(z1-z0,x1-x0);pos.push(x0,y0,z0,x1,y0,z1,x1,y1,z1,x0,y1,z0);for(let q=0;q<4;q++)lay.push(g,layer);idx.push(b,b+1,b+2,b,b+2,b+3);}};
  strip('curb',-.02,.15,5);strip('shore',-3.5,.15,6);
  {const[a,n]=meta.ground.marks,m=new Int16Array(buf,a,n);for(let i=0;i<n;i+=6){const b=pos.length/3,x=m[i]/16,z=m[i+1]/16,dx=m[i+2]/1000,dz=m[i+3]/1000,l=m[i+4]/200,w=m[i+5]/200;for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x+dx*l*p-dz*w*q,.02,z+dz*l*p+dx*w*q);lay.push(0,7);}idx.push(b,b+1,b+2,b,b+2,b+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(lay,2));g.setIndex(idx);
  const S=512,arr=new Uint8Array(S*S*4*4),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});ims.forEach((im,i)=>{x.drawImage(im,0,0,S,S);arr.set(x.getImageData(0,0,S,S).data,i*S*S*4);});const t=new THREE.DataArrayTexture(arr,S,S,4);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=6;t.needsUpdate=true;
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,uG:{value:t}},vertexShader:`attribute vec2 aL;varying vec3 vP;varying vec2 vL;void main(){vL=aL;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`precision highp sampler2DArray;${HEAD}varying vec3 vP;varying vec2 vL;uniform sampler2DArray uG;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
vec3 gh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec3 glint(vec2 p,float c,vec3 H,vec3 V){vec2 i=floor(p/c),f=fract(p/c);vec3 r=gh(i+c*917.),t=gh(i+31.7);vec3 n=normalize(vec3((r.x-.5)*1.9,1.,(r.y-.5)*1.9));float a=pow(max(dot(n,H),0.),260.),d=length(f-.5-(t.xy-.5)*.6);float tw=step(.965,fract(r.z*7.+dot(V,vec3(3.1,1.7,2.3))*2.));return mix(vec3(1.,.93,.8),mix(vec3(.8,.92,1.),vec3(1.,.82,.92),t.x),.55)*(a*3.+tw*.55)*smoothstep(.26,.04,d);}
void main(){vec3 T=cameraPosition-vP;float D=length(T);vec3 V=T/D,N=vec3(0,1,0),a;vec2 p=vP.xz;float gl=0.,wet=0.;int k=int(vL.y+.5);float mac=vn(p*.05)*.6+vn(p*.31)*.4;
 if(k==0){a=texture(uG,vec3(p/7.,0.)).rgb;a=a*a*vec3(.42,.43,.46);a*=.75+.5*mac;wet=.35;}
 else if(k==1||k==2){a=texture(uG,vec3(p/3.2,1.)).rgb;float h=dot(a,vec3(.4));a=a*a*(k==1?vec3(.62,.56,.52):vec3(.78,.68,.60));a*=.7+.5*mac;
  if(D<30.){vec2 e=vec2(dFdx(h),dFdy(h));vec3 px=dFdx(vP),py=dFdy(vP);vec3 r1=cross(py,N),r2=cross(N,px);float det=dot(px,r1);vec3 g=sign(det)*(e.x*r1+e.y*r2);N=normalize(abs(det)*N-g*.045*(1.-D/30.));}
  wet=.8*smoothstep(.25,.75,h);}
 else if(k==3){bool pier=dot(p-vec2(497.,492.),vec2(.603,.798))>9.&&p.x>430.&&p.x<760.;
  if(pier){a=texture(uG,vec3(p.x*.603+p.y*.798,p.y*.603-p.x*.798,0.)/vec3(3.,3.,1.)+vec3(0,0,3.)).rgb;a=a*a;a=mix(a,vec3(dot(a,vec3(.33))),.62)*vec3(1.75,1.55,1.35);a*=.8+.4*mac;wet=.3;}
  else{vec2 q=p/1.5,f=fract(q),id=floor(q);vec2 fw=fwidth(p)/1.5;float j=max(max(1.-smoothstep(0.,.012+fw.x,min(f.x,1.-f.x)),1.-smoothstep(0.,.012+fw.y,min(f.y,1.-f.y))),0.)*min(1.,.03/max(fw.x+fw.y,.03));a=vec3(.335,.33,.32)*(.86+.22*h1(id))*(.8+.4*mac)*(1.-.45*j);a*=.93+.14*vn(p*38.)*step(D,24.);gl=1.;}}
 else if(k==4){float b=vn(p*9.)*.5+vn(p*31.)*.5;a=mix(vec3(.07,.13,.035),vec3(.17,.25,.06),b*.7+mac*.4);}
 else if(k==5){a=vec3(.27,.26,.25)*(.8+.4*mac);N=normalize(vec3(-sin(vL.x),0.35,cos(vL.x)));if(dot(N,V)<0.)N.xz=-N.xz;}
 else if(k==6){a=vec3(.13,.11,.10)*(.6+.8*vn(vec2(p.x+p.y,vP.y*3.)*2.));N=normalize(vec3(-sin(vL.x),0.1,cos(vL.x)));if(dot(N,V)<0.)N.xz=-N.xz;}
 else a=vec3(.62,.61,.57)*(.7+.35*vn(p*6.));
 float s=citySun(vP+vec3(0,.3,0))*dynSun(vP),o=skyOpen(vP),nl=max(dot(N,uSun),0.);vec3 c=a*(uSunC*nl*s+amb(N)*o+lampLight(vP));
 // low sun and sky shine on worn stone and asphalt
 if(wet>0.){vec3 r=reflect(-V,N);float F=pow(1.-max(dot(N,V),0.),4.);c+=skyT(normalize(vec3(r.x,max(r.y,.05),r.z)),4.)*F*wet*.55*o;float h=max(dot(N,normalize(V+uSun)),0.);c+=uSunC*pow(h,48.)*wet*.5*s;}
 if(gl>0.&&D<60.){vec3 H=normalize(V+uSun);float px=max(D*.0016/max(V.y,.12),.007),l=log2(px/.007),kk=floor(l),w=l-kk,c0=.007*exp2(kk);vec3 g=glint(p,c0*2.,H,V)*(1.-w)+glint(p,c0*4.,H,V)*w;c+=g*(s*1.1*step(.01,uSun.y)*min(1.,uSunC.x*.4)+lampLight(vP).r*.7+.10)*2.6*smoothstep(60.,8.,D);}
 gl_FragColor=outc(c,vP,1.);}`});
  const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.name='ground';M.renderOrder=1;return M;}
function water(nm){nm.wrapS=nm.wrapT=THREE.RepeatWrapping;const g=new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2);const m=new THREE.ShaderMaterial({uniforms:{...U,uN:{value:nm}},vertexShader:`varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${HEAD}varying vec3 vP;uniform sampler2D uN;
void main(){vec3 T=cameraPosition-vP;float D=length(T);vec3 V=T/D;vec2 p=vP.xz;vec3 n=texture2D(uN,p/47.+uTime*vec2(.010,.006)).xyz+texture2D(uN,p.yx/19.-uTime*vec2(.013,-.009)).xyz+texture2D(uN,p/7.3+uTime*vec2(-.02,.017)).xyz*exp(-D*.012)*.9;n-=vec3(1.)+.45*exp(-D*.012);
 float k=mix(.34,.11,smoothstep(20.,700.,D));vec3 N=normalize(vec3(n.x*k,1.,n.y*k));vec3 r=reflect(-V,N);r.y=abs(r.y)+.012;r=normalize(r);vec3 sk=skyT(r,1.);
 // reflections of the skyline: walk along the mirrored ray through the city height map
 float t=9.;vec3 bc=mix(uFogC,amb(vec3(r.x,0.,r.z)),.5)*.42;float gs=pow(120.,1./max(uRefl,1.));for(int i=0;i<18;i++){if(float(i)>=uRefl)break;vec3 q=vP+r*t;float h=texture2D(uShH,(q.xz-uShR.xy)*uShR.z).g;if(h>q.y+2.4&&h>3.){vec2 id=floor(vec2(q.x+q.z,q.y)/vec2(4.,3.7));float w=step(1.-uLit,fract(sin(dot(id,vec2(12.98,78.2)))*43758.5));sk=mix(sk,bc+uWarm*w*(.25+uNight*1.3),.82);break;}t*=gs;}
 float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);float s=citySun(vP+vec3(0,3.,0));vec3 deep=vec3(.02,.07,.11)*(amb(vec3(0,1,0))*1.2+uSunC*.12);vec3 c=mix(deep,sk,clamp(F*1.15+.06,0.,1.));
 float g=pow(max(dot(r,uSun),0.),260.)*3.+pow(max(dot(r,uSun),0.),30.)*.12;c+=uSunC*g*(.35+.65*s);
 gl_FragColor=outc(c,vP,1.);}`});const M=new THREE.Mesh(g,m);M.position.set(500,-2.4,300);M.name='water';M.renderOrder=2;return M;}
function dome(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,1,3,-1,1,-1,3,1],3));const m=new THREE.ShaderMaterial({depthWrite:false,uniforms:{...U,uIP:{value:new THREE.Matrix4()}},vertexShader:`varying vec3 vD;uniform mat4 uIP;void main(){vec4 q=uIP*vec4(position.xy,1.,1.);vD=mat3(transpose(viewMatrix))*(q.xyz/q.w);gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`${HEAD}varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyT(d,0.);float hz=exp(-max(d.y,0.)*16.);c=mix(c,mix(uFogC,uFogS,pow(max(dot(d,uSun),0.),uFog.w)),hz*.35);gl_FragColor=vec4(film(c),1.);}`});
  const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=5;M.onBeforeRender=(r,s,cam)=>{m.uniforms.uIP.value.copy(cam.projectionMatrixInverse);};M.name='sky';return M;}
// Sun shadow height for every cell: anything lower than this is in shade. One sweep along the light, about 1 million steps.
export function sweepShadows(dir){const[,,S,C]=meta.height,out=W.shOut??=new Float32Array(S*S),H=hmap,h=W.shHalf;const l=Math.hypot(dir.x,dir.z)||1e-4,tx=dir.x/l,tz=dir.z/l,tan=Math.max(dir.y,.02)/l; // light comes from +dir
  const major=Math.abs(tx)>Math.abs(tz),step=1/Math.max(Math.abs(tx),Math.abs(tz)),drop=step*C*tan;const sx=major?Math.sign(tx):tx*step,sz=major?tz*step:Math.sign(tz);
  const s0=major?(tx>0?S-1:0):(tz>0?S-1:0),ds=(major?tx:tz)>0?-1:1;for(let a=0,i=s0;a<S;a++,i+=ds){for(let j=0;j<S;j++){const x=major?i:j,z=major?j:i,o=z*S+x;const px=x+sx,pz=z+sz;let v=0;
     if(px>=0&&pz>=0&&px<S-1&&pz<S-1){const ix=Math.floor(px),iz=Math.floor(pz),f=major?pz-iz:px-ix,q=iz*S+ix,r=major?q+S:q+1;v=Math.max(H[q]*(1-f)+H[r]*f,out[q]*(1-f)+out[r]*f)-drop;}out[o]=v>0?v:0;}}
  const F=THREE.DataUtils.toHalfFloat;for(let i=0,n=S*S;i<n;i++)h[i*4]=F(out[i]);W.shTex.needsUpdate=true;}
// Detail 0 (least) to 5 (everything); 4 is the normal full picture. Screen resolution is a separate step in main.js.
const DETAIL=[{refl:0,room:0,sh:0,every:3,far:1100},{refl:6,room:0,sh:512,every:2,far:1e9},{refl:8,room:0,sh:1024,every:2,far:1e9},{refl:11,room:1,sh:1024,every:1,far:1e9},{refl:15,room:1,sh:1024,every:1,far:1e9},{refl:18,room:1,sh:2048,every:1,far:1e9}];
export function setQuality(d){d=clamp(Math.round(d),0,5);const q=DETAIL[W.detail=d];U.uRefl.value=q.refl;U.uRoom.value=q.room;setShadowSize(q.sh,q.every);W.farMax=q.far;cullFar();return q;}
const cullFar=()=>{for(const m of W.city?.children||[])if(m.name==='far')m.visible=Math.hypot(m.position.x-250,m.position.z-480)<(W.farMax??1e9);};
// Time of day. Hours 0..24. Each key: sun elevation and azimuth (compass degrees), light colours, haze.
const KEYS=[
 {h:0,sky:'night',el:36,az:170,sun:[.42,.55,.95],I:.62,top:[.10,.15,.36],side:[.13,.19,.40],bot:[.06,.07,.12],fog:[.05,.10,.24],fs:[.12,.2,.4],fd:.0009,night:1,lit:.42,ex:1.25,k:1.2,sat:1.16},
 {h:5,sky:'night',el:30,az:215,sun:[.42,.55,.95],I:.55,top:[.10,.15,.36],side:[.13,.19,.40],bot:[.06,.07,.12],fog:[.05,.10,.24],fs:[.12,.2,.4],fd:.0009,night:1,lit:.25,ex:1.25,k:1.2,sat:1.16},
 {h:6.5,sky:'dawn',el:9,az:98,sun:[1,.66,.45],I:4.2,top:[.42,.46,.86],side:[.78,.62,.80],bot:[.36,.30,.34],fog:[.42,.42,.72],fs:[1.3,.72,.48],fd:.0008,night:.25,lit:.22,ex:1,k:1,sat:1.18},
 {h:10,sky:'day',el:38,az:128,sun:[1,.90,.74],I:4.2,top:[.42,.62,1.10],side:[.62,.78,1.05],bot:[.34,.33,.34],fog:[.36,.56,.84],fs:[.95,.82,.62],fd:.0005,night:.04,lit:.12,ex:.92,k:.95,sat:1.2},
 {h:15,sky:'day',el:42,az:225,sun:[1,.88,.70],I:4.3,top:[.42,.62,1.10],side:[.62,.78,1.05],bot:[.36,.34,.33],fog:[.36,.56,.84],fs:[.95,.82,.62],fd:.0005,night:.04,lit:.12,ex:.92,k:.95,sat:1.2},
 {h:18,sky:'gold',el:16,az:262,sun:[1,.62,.34],I:5.6,top:[.52,.42,.92],side:[.86,.52,.70],bot:[.44,.28,.28],fog:[.42,.30,.62],fs:[1.35,.62,.32],fd:.00075,night:.2,lit:.32,ex:1.0,k:1,sat:1.2},
 {h:20,sky:'gold',el:11,az:272,sun:[1,.56,.30],I:5.4,top:[.50,.38,.90],side:[.88,.48,.68],bot:[.44,.26,.28],fog:[.42,.27,.60],fs:[1.4,.58,.30],fd:.00085,night:.42,lit:.42,ex:1.0,k:1,sat:1.2},
 {h:21,sky:'dusk',el:4,az:280,sun:[1,.42,.32],I:2.4,top:[.32,.22,.62],side:[.62,.32,.56],bot:[.24,.16,.24],fog:[.26,.15,.42],fs:[1.1,.42,.32],fd:.0011,night:.8,lit:.52,ex:1.1,k:1,sat:1.18},
 {h:22.3,sky:'night',el:28,az:110,sun:[.42,.55,.95],I:.6,top:[.12,.16,.40],side:[.16,.20,.44],bot:[.07,.07,.13],fog:[.06,.10,.26],fs:[.12,.2,.4],fd:.0009,night:1,lit:.55,ex:1.25,k:1.2,sat:1.16}];
const dir=new THREE.Vector3();let lastSweep=null;
export function setTime(h,force){h=((h%24)+24)%24;let i=KEYS.length-1;while(i>0&&KEYS[i].h>h)i--;const a=KEYS[i],b=KEYS[(i+1)%KEYS.length],t=clamp((h-a.h)/(((b.h-a.h)+24)%24||1)),L=k=>Array.isArray(a[k])?a[k].map((v,j)=>lerp(v,b[k][j],t)):lerp(a[k],b[k],t);
  let el,az;if(a.sky===b.sky||(a.sky!=='night'&&b.sky!=='night')){el=lerp(a.el,b.el,t);az=lerp(a.az,b.az,t);}else{const q=t<.5?a:b;el=q.el;az=q.az;}
  const dip=(a.sky==='night')!==(b.sky==='night')?Math.abs(t*2-1):1; // sun and moon swap while both are faint
  const e=el*Math.PI/180,A=az*Math.PI/180;dir.set(Math.sin(A)*Math.cos(e),Math.sin(e),-Math.cos(A)*Math.cos(e));U.uSun.value.copy(dir);const s=L('sun'),I=(t<.5||dip===1?L('I'):L('I'))*dip;U.uSunC.value.set(s[0]*I,s[1]*I,s[2]*I);
  U.uAmbT.value.set(...L('top'));U.uAmbS.value.set(...L('side'));U.uAmbB.value.set(...L('bot'));U.uFogC.value.set(...L('fog'));U.uFogS.value.set(...L('fs'));U.uFog.value.set(L('fd'),.0045,.8,5);U.uNight.value=L('night');U.uLit.value=L('lit');U.uExp.value=L('ex');U.uSkyK.value=L('k');U.uSat.value=L('sat');U.uGlowC.value.set(1.5,.78,.32).multiplyScalar(.12+L('night')*.95);
  const S=W.sky,sa=S[a.sky]||S.gold,sb=S[b.sky]||S.gold;U.uSkyA.value=sa;U.uSkyB.value=sb;U.uSkyMix.value=sa===sb?0:ss(.25,.75,t);
  const sk=W.skies[(U.uSkyMix.value<.5?a:b).sky]||W.skies.gold,want=Math.atan2(dir.z,dir.x);U.uSkyRot.value.set(sk.az-want,0);
  W.hour=h;W.night=U.uNight.value;if(force||!lastSweep||lastSweep.angleTo(dir)>.02){lastSweep=dir.clone();sweepShadows(dir);}return dir;}
