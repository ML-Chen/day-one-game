// Builds the city: buildings, ground, water, sky, bridge, sun shadows and time of day.
import * as THREE from 'three';import {gz,json,image,clamp,lerp,ss} from './assets.js';import {U,HEAD,mat,blank,noShadow} from './shade.js';import * as Sweep from './sweep.js';import * as Hide from './hide.js';import {facadeMat,chunkMesh} from './facade.js';import {brooklynBridge,oneWTC} from './landmarks.js';import {setShadowSize} from './shadow.js';
export let meta,hmap;const W={};export const world=W;
const tex=(im,{srgb=false,rep=true,mip=true,flip=false,aniso=4}={})=>{const t=new THREE.Texture(im);t.flipY=flip;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.anisotropy=aniso;t.needsUpdate=true;return t;};export {tex};
const skyTex=async n=>{const t=tex(await image(`img/cloud_${n}.webp`));t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;return t;};
const skyAt=h=>{h=(h%24+24)%24;let i=KEYS.length-1;while(i>0&&KEYS[i].h>h)i--;return[KEYS[i].sky,KEYS[(i+1)%KEYS.length].sky];};
export async function loadWorld(scene,renderer,tick){const first=skyAt(+(new URLSearchParams(globalThis.location?.search||'').get('h')??14.2))[0];
  meta=await json('data/world.json');const maxA=renderer.capabilities.getMaxAnisotropy();
  const [nb,gb,hb,brick,plaster,g0,g1,g2,g4,wn,ao,mb,sky]=await Promise.all([gz('data/near.bin'),gz('data/ground.bin'),gz('data/height.bin'),image('img/brick.webp'),image('img/plaster.webp'),image('img/g0.webp'),image('img/g1.webp'),image('img/g2.webp'),image('img/g4.webp'),image('img/waternor.webp'),image('img/ao.png'),gz('data/masks.bin'),skyTex(first)]);
  U.uSkyA.value=U.uSkyB.value=sky;W.sky={[first]:sky};
  U.uAO.value=tex(ao,{rep:false,mip:false});
  // city height map: 16-bit numbers split into two byte planes, stored as differences
  {const[X0,Z0,S,C]=meta.height,b=new Uint8Array(hb),n=S*S;hmap=new Float32Array(n);const hh=new Uint16Array(n),F=THREE.DataUtils.toHalfFloat;for(let y=0;y<S;y++){let v=0;for(let x=0;x<S;x++){const o=y*S+x;v=(v+b[o]+(b[n+o]<<8))&65535;hh[o]=F(hmap[o]=v/8);}}U.uBldR.value.set(X0,Z0,1/(S*C));
   const T=(a,f)=>{const t=new THREE.DataTexture(a,S,S,f,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};U.uBldH.value=T(hh,THREE.RedFormat);}
  // distance to the nearest wall, 1 m grid: soft dark corners and shop light on the sidewalk
  {const[MW,MH]=meta.mask,m=new Uint8Array(mb),n=MW*MH,w=MW>>1,h=MH>>1,a=new Uint8Array(w*h);for(let y=0;y<MH;y++){let v=0;for(let x=0;x<MW;x++){v=(v+m[n+y*MW+x])&255;const d=Math.max(0,v/28-1);if((y>>1)<h&&(x>>1)<w)a[(y>>1)*w+(x>>1)]+=Math.min(7.9,d)*8;}}
   const t=new THREE.DataTexture(a,w,h,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;U.uWall.value=t;W.glowBuf=new Uint8Array(w*h);const g=new THREE.DataTexture(W.glowBuf,w,h,THREE.RedFormat,THREE.UnsignedByteType);g.minFilter=g.magFilter=THREE.LinearFilter;g.unpackAlignment=1;g.needsUpdate=true;U.uGlow.value=g;}
  const fm=W.facade=facadeMat({brick:tex(brick),plaster:tex(plaster)});const city=W.city=new THREE.Group();scene.add(city);let o=0;for(const c of meta.near){const[m,e]=chunkMesh(nb,o,c,fm);o=e;m.name='near';city.add(m);}
  startSun(renderer,scene);
  if(tick)await tick();
  scene.add(ground(gb,[g0,g1,g2,g4]));scene.add(W.water=water(tex(wn)));scene.add(W.dome=dome());
  scene.add(W.bridge=brooklynBridge(mat),W.wtc=oneWTC(fm));
  setTime(19.0);return W;
}
export async function loadFar(){const fb=await gz('data/far.bin');let o=0;for(const c of meta.far){const[m,e]=chunkMesh(fb,o,c,W.facade);o=e;m.name='far';W.city.add(m);await 0;}cullFar();}
// The clouds that are needed next are fetched first. Until a picture is there, that sky is simply clear.
export async function loadSkies(){for(let k=0;k<10;k++){const n=[...skyAt(W.hour??14.2),'gold','dusk','night','dawn','day'].find(n=>!W.sky[n]);if(!n)return;W.sky[n]=await skyTex(n);}}
function ground(buf,ims){const L=(k,suf)=>{const[a,n]=meta.ground[k+suf];return a;};const pos=[],lay=[],idx=[];const add=(k,layer,y)=>{for(const f of['','f']){const[va,vn]=meta.ground[k+f+'_v'],[ia,In]=meta.ground[k+f+'_i'];if(!vn)continue;const v=new Int16Array(buf,va,vn),ix=new Uint32Array(buf,ia,In),b=pos.length/3;for(let i=0;i<vn;i+=2){pos.push(v[i]/16,y,v[i+1]/16);lay.push(0,layer);}for(let i=0;i<In;i++)idx.push(ix[i]+b);}};
  add('road',0,0);add('sett',1,.012);add('ped',2,.165);add('walk',3,.15);add('green',4,.17);
  const strip=(k,y0,y1,layer)=>{const[a,n]=meta.ground[k],e=new Int16Array(buf,a,n);for(let i=0;i<n;i+=4){const b=pos.length/3,x0=e[i]/16,z0=e[i+1]/16,x1=e[i+2]/16,z1=e[i+3]/16,g=Math.atan2(z1-z0,x1-x0);pos.push(x0,y0,z0,x1,y0,z1,x1,y1,z1,x0,y1,z0);for(let q=0;q<4;q++)lay.push(g,layer);idx.push(b,b+1,b+2,b,b+2,b+3);}};
  strip('shore',-3.5,.15,6);const fine=idx.length;strip('curb',-.02,.15,5);
  {const[a,n]=meta.ground.marks,m=new Int16Array(buf,a,n);for(let i=0;i<n;i+=6){const b=pos.length/3,x=m[i]/16,z=m[i+1]/16,dx=m[i+2]/1000,dz=m[i+3]/1000,l=m[i+4]/200,w=m[i+5]/200;for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x+dx*l*p-dz*w*q,.02,z+dz*l*p+dx*w*q);lay.push(0,7);}idx.push(b,b+1,b+2,b,b+2,b+3);}}
  const S=512,arr=new Uint8Array(S*S*4*4),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});ims.forEach((im,i)=>{x.drawImage(im,0,0,S,S);arr.set(x.getImageData(0,0,S,S).data,i*S*S*4);});const t=new THREE.DataArrayTexture(arr,S,S,4);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=6;t.needsUpdate=true;
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,uG:{value:t},uCar:W.cars={value:Array.from({length:6},()=>new THREE.Vector4(0,0,0,0))},uCarN:W.carN={value:0}},vertexShader:`attribute vec2 aL;varying vec3 vP;varying vec2 vL;void main(){vL=aL;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`precision highp sampler2DArray;${HEAD}varying vec3 vP;varying vec2 vL;uniform sampler2DArray uG;uniform vec4 uCar[6];uniform int uCarN;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
vec3 gh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec3 glint(vec2 p,float c,vec3 H,vec3 V){vec2 i=floor(p/c),f=fract(p/c);vec3 r=gh(i+c*917.),t=gh(i+31.7);vec3 n=normalize(vec3((r.x-.5)*1.9,1.,(r.y-.5)*1.9));float a=pow(max(dot(n,H),0.),260.),d=length(f-.5-(t.xy-.5)*.6);float tw=step(.965,fract(r.z*7.+dot(V,vec3(3.1,1.7,2.3))*2.));return mix(vec3(1.,.93,.8),mix(vec3(.8,.92,1.),vec3(1.,.82,.92),t.x),.55)*(a*3.+tw*.55)*smoothstep(.26,.04,d);}
void main(){vec3 T=cameraPosition-vP;float D=length(T);vec3 V=T/D,N=vec3(0,1,0),a;vec2 p=vP.xz;float gl=0.,wet=0.,pol=24.;int k=int(vL.y+.5);float mac=vn(p*.05)*.6+vn(p*.31)*.4;vec2 mu=mapUV(vP);float wd=offMap(mu)?8.:texture2D(uWall,mu).r*8.;
 if(k==0){a=texture(uG,vec3(p/7.,0.)).rgb;a=a*a;float pt=vn(p*.11+7.);a*=mix(vec3(.66,.66,.70),vec3(.96,.92,.88),smoothstep(.25,.75,mac))*mix(.86,1.08,smoothstep(.36,.54,pt));
  // tar lines and round iron covers
  if(D<45.){float q=abs(vn(p*.23+31.)-.5);a*=1.-.5*smoothstep(.0045,.0015,q)*smoothstep(45.,20.,D);vec2 ci=floor(p/17.),cf=(fract(p/17.)-.5)*17.-(gh(ci).xy-.5)*9.;if(gh(ci+3.).z>.55){float r=length(cf);float pat=step(.5,fract(cf.x*7.))*step(.5,fract(cf.y*7.));a=mix(a,vec3(.10,.095,.09)*(.7+.9*pat*smoothstep(25.,8.,D)),smoothstep(.36,.34,r));a*=1.-.5*smoothstep(.05,.0,abs(r-.38));}}
  wet=.55+.45*smoothstep(.45,.7,vn(p*.17+3.));pol=60.;}
 else if(k==1||k==2){a=texture(uG,vec3(p/3.2,1.)).rgb;float h=dot(a,vec3(.4));a=a*a*(k==1?vec3(.80,.72,.64):vec3(.84,.73,.62));a*=mix(vec3(.72,.76,.84),vec3(1.12,1.0,.88),mac)*(.85+.45*vn(p*2.1));
  if(D<34.&&uRefl>5.){float e=max(.009,D*.0022);vec2 g=vec2(dot(texture(uG,vec3((p+vec2(e,0.))/3.2,1.)).rgb,vec3(.4)),dot(texture(uG,vec3((p+vec2(0.,e))/3.2,1.)).rgb,vec3(.4)))-h;g=clamp(g/e*.034,-.75,.75)*(1.-D/34.);N=normalize(vec3(-g.x,1.,-g.y));}
  wet=.9*smoothstep(.25,.75,h);pol=36.;gl=.35;}
 else if(k==3){bool pier=dot(p-vec2(497.,492.),vec2(.603,.798))>9.&&p.x>430.&&p.x<760.;
  if(pier){vec2 q=vec2(p.x*.603+p.y*.798,p.y*.603-p.x*.798);a=texture(uG,vec3(q/3.,3.)).rgb;a=a*a;float bd=floor(q.x/.145);a=mix(a,vec3(dot(a,vec3(.33))),.85)*mix(vec3(1.22,1.12,1.0),vec3(1.56,1.50,1.32),h1(vec2(bd,floor(q.y/3.+h1(vec2(bd,3.))))));a*=.8+.4*mac;wet=.35;}
  else{bool blue=p.x>430.||(p.y>560.&&p.x>-170.&&p.x<60.);vec2 q=p/1.5,f=fract(q),id=floor(q);vec2 fw=fwidth(p)/1.5;float j=max(max(1.-smoothstep(0.,.010+fw.x,min(f.x,1.-f.x)),1.-smoothstep(0.,.010+fw.y,min(f.y,1.-f.y))),0.)*min(1.,.03/max(fw.x+fw.y,.03));float r=h1(id),r2=h1(id+9.);
   vec3 A=blue?mix(vec3(.24,.27,.31),vec3(.37,.38,.38),r2):mix(vec3(.295,.28,.255),vec3(.375,.352,.315),r2);if(r>.86)A*=1.22;else if(r<.12)A*=.74;a=A*(.80+.36*mac)*(1.-.5*j);
   if(D<26.){a*=.95+.1*vn(p*38.)*smoothstep(26.,14.,D);vec2 gi=floor(p/.46);vec3 gm=gh(gi);float gd=length(fract(p/.46)-.3-.4*gm.xy);if(gm.z>.86)a*=1.-.42*smoothstep(.075,.05,gd)*smoothstep(22.,9.,D);}
   gl=1.;wet=blue?.45:.22;}}
 else if(k==4){float b=vn(p*9.)*.5+vn(p*31.)*.5;a=mix(vec3(.034,.075,.022),vec3(.080,.140,.036),b*.7+mac*.4);}
 else if(k==5){a=vec3(.31,.295,.275)*(.8+.4*mac);N=normalize(vec3(-sin(vL.x),0.35,cos(vL.x)));if(dot(N,V)<0.)N.xz=-N.xz;}
 else if(k==6){N=normalize(vec3(-sin(vL.x),0.1,cos(vL.x)));if(dot(N,V)<0.)N.xz=-N.xz;float al=dot(p,vec2(cos(vL.x),sin(vL.x)));bool pier=p.x>430.&&p.x<760.&&dot(p-vec2(497.,492.),vec2(.603,.798))>8.;
  if(pier){float i=floor(al/.34),x=fract(al/.34);a=mix(vec3(.15,.105,.075),vec3(.27,.20,.145),h1(vec2(i,3.)))*(.75+.4*vn(vec2(al*16.,vP.y*1.6)))*(1.-.65*smoothstep(.07,.02,min(x,1.-x)));if(vP.y>-.22)a=vec3(.33,.25,.18)*(.8+.3*vn(vec2(al*1.5,vP.y*20.)));a*=1.-.5*smoothstep(-.20,-.30,vP.y)*smoothstep(-.55,-.30,vP.y);}
  else{vec2 q=vec2(al/1.6,vP.y/.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float j=smoothstep(.04,.015,min(min(f.x,1.-f.x)*2.6,min(f.y,1.-f.y)));a=mix(vec3(.27,.25,.23),vec3(.40,.37,.33),h1(floor(q)))*(.75+.4*vn(vec2(al,vP.y)*5.))*(1.-.6*j);}
  a=mix(a,a*vec3(.42,.60,.42),smoothstep(-1.3,-2.3,vP.y+.35*vn(vec2(al*1.3,2.))));}
 else a=vec3(.62,.59,.52)*(.92+.10*smoothstep(.15,.5,vn(p*13.)))*(.9+.2*mac);
 // right beside a wall the coarse shadow map also holds the wall itself: read it a step away from the wall
 vec3 ls=vP+vec3(0,.3,0);if(wd<1.7){float m1=mapUV(vP+vec3(1.,0.,0.)).x-mu.x;vec2 wg=vec2(texture2D(uWall,mu+vec2(m1,0.)).r-texture2D(uWall,mu-vec2(m1,0.)).r,texture2D(uWall,mu+vec2(0.,m1)).r-texture2D(uWall,mu-vec2(0.,m1)).r);ls.xz+=wg/max(length(wg),.02)*(1.8-wd);}
 vec2 lt=cityLit(ls);float s=lt.x*dynSun(vP),o=skyOpen(vP),nl=max(dot(N,uSun),0.);
 // walls meet the ground in a soft dark corner; shop windows spill warm light in front of them
 float ao=1.-.52*exp(-wd*1.5)-.16*exp(-wd*.45);vec3 lamp=lampLight(vP);float sp=k!=6?exp(-wd*.36)*(.35+.75*smoothstep(.2,.65,vn(p*.19+vec2(5.,11.)))):0.;vec3 shop=uShop*sp;
 vec3 c=a*(uSunC*nl*s*(1.-.35*exp(-wd*2.))+(amb(N)*o+bounce(N,lt.y))*ao+lamp+shop);
 if(uCarN>0&&D<90.){vec3 cl=vec3(0);for(int i=0;i<6;i++){if(i>=uCarN)break;vec2 q=p-uCar[i].xy,dr=uCar[i].zw;float z=dot(q,dr),x=dot(q,vec2(dr.y,-dr.x));float f=z-2.1;if(f>0.&&f<20.){float w=.75+f*.24,e=exp(-pow(abs(abs(x)-.55)/w,2.)*1.6);cl+=vec3(1.,.84,.58)*e*smoothstep(0.,1.4,f)*exp(-f*.16)*1.5;}float b=-z-2.1;if(b>-.3&&b<7.)cl+=vec3(1.,.07,.03)*exp(-b*.55-x*x*.7)*.8*smoothstep(-.3,.5,b);}c+=cl*(a+.05*wet)*(.12+uNight*1.6);}
 // low sun, sky and lit windows shine on worn stone and asphalt
 if(wet>0.){vec3 r=reflect(-V,N);r.y=max(r.y,.03);r=normalize(r);float F=pow(1.-max(dot(N,V),0.),4.)*smoothstep(.45,.97,N.y);vec3 q=skyT(r,4.);q=mix(q,vec3(dot(q,vec3(.33))),.25);float vis=1.;
  if(uRefl>7.&&D<80.&&k<3){float t=3.,rem=1.;vec3 sum=vec3(0.),base=amb(vec3(-r.x,0.,-r.z))*.30+bounce(vec3(-r.x,0.,-r.z),.6)*.5;for(int i=0;i<7;i++){vec2 mq=mu+r.xz*t*(mapUV(vP+vec3(1.,0.,0.)).x-mu.x);float wq=offMap(mq)?8.:texture2D(uWall,mq).r*8.,a1=rem*smoothstep(.8+t*.22,0.,wq)*smoothstep(-.05,.25,15./t-r.y);sum+=a1*(base+uWarm*mix(uLit*uNight*.30,.05+uNight*.42,smoothstep(8.,2.5,r.y*t)));rem-=a1;t*=1.6;}q=q*rem+sum;vis=rem;}
  else if(k<3){float cl=1.-o;q=q*o+(amb(vec3(-r.x,0.,-r.z))*.30+bounce(vec3(-r.x,0.,-r.z),.6)*.5+uWarm*(.05+uNight*.42)*.6)*cl;vis=0.;} // low steps: an estimate from how closed the street is
  c+=q*F*wet*mix(1.,.72+.5*vn(p*3.),.6)*mix(1.,o,vis)*(.75-.42*smoothstep(.45,.75,uSun.y));float h=max(dot(N,normalize(V+uSun)),0.);c+=uSunC*pow(h,pol)*wet*.30*s;}
 if(gl>0.&&D<60.&&uRefl>5.){vec3 H=normalize(V+uSun);float px=max(D*.0016/max(V.y,.12),.007),l=log2(px/.007),kk=floor(l),w=l-kk,c0=.007*exp2(kk);vec3 g=glint(p,c0*2.,H,V)*(1.-w)+glint(p,c0*4.,H,V)*w;c+=g*gl*(s*1.1*min(1.,uSunC.x*.4)+lamp.r*.7+shop.r*.5+.06)*2.4*smoothstep(60.,8.,D);}
 gl_FragColor=outo(c,vP);}`});
  const M=W.ground=tiles(pos,lay,idx,fine,m);M.name='ground';M.renderOrder=1;return M;}
// The ground in tiles: 96 m in the city, 380 m far outside. One batched draw call; tiles out of view are left out by the library, curbs and paint also when they are too far away to see.
function tiles(pos,lay,idx,fine,m){const T=new Map(),[X0,Z0,X1,Z1]=meta.rect;for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,x=(pos[a]+pos[b]+pos[c])/3,z=(pos[a+2]+pos[b+2]+pos[c+2])/3,s=x>X0-60&&x<X1+60&&z>Z0-60&&z<Z1+60?96:380,k=s+'_'+Math.floor(x/s)+'_'+Math.floor(z/s)+(i>=fine?'f':'');let t=T.get(k);if(!t)T.set(k,t=[]);t.push(idx[i],idx[i+1],idx[i+2]);}
  let nv=0;const G=[];for(const[k,t]of T){const map=new Map(),p=[],l=[],q=[];for(const v of t){let n=map.get(v);if(n===undefined){map.set(v,n=p.length/3);p.push(pos[v*3],pos[v*3+1],pos[v*3+2]);l.push(lay[v*2],lay[v*2+1]);}q.push(n);}nv+=p.length/3;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(l,2));g.setIndex(q);g.computeBoundingSphere();G.push([g,k.endsWith('f')]);}
  const M=new THREE.BatchedMesh(G.length,nv,idx.length,m);M.sortObjects=false;M.frustumCulled=false;W.tiles=[];for(const[g,f]of G){const i=M.addInstance(M.addGeometry(g)),s=g.boundingSphere;g.computeBoundingBox();const e=g.boundingBox;W.tiles.push({i,f,x:s.center.x,z:s.center.z,r:s.radius,on:true,q:[e.min.x,e.min.z,e.max.x,e.max.z,.25,-3],h:false});g.dispose();}
  M.onBeforeRender=function(r,s,c,...o){cullGround(c);THREE.BatchedMesh.prototype.onBeforeRender.call(this,r,s,c,...o);};return M;}
const cullGround=c=>{if(!W.tiles)return;const p=c.position,low=(W.detail??4)<2,eye=Hide.isEye(c),fresh=eye&&W.tileVer!==Hide.stats.version;if(fresh)W.tileVer=Hide.stats.version;const near=(low?75:120)+Math.max(0,p.y-6)*3;for(const t of W.tiles){const d=Math.hypot(t.x-p.x,t.z-p.z)-t.r,v=fresh?t.h=Hide.hides(t.q):t.h,on=(t.f?d<near:!low||d<1100)&&!(eye&&v);if(on!==t.on)W.ground.setVisibleAt(t.i,t.on=on);}};
function water(nm){nm.wrapS=nm.wrapT=THREE.RepeatWrapping;const g=new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2);const m=new THREE.ShaderMaterial({uniforms:{...U,uN:{value:nm}},vertexShader:`varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${HEAD}varying vec3 vP;uniform sampler2D uN;
void main(){vec3 T=cameraPosition-vP;float D=length(T);vec3 V=T/D;vec2 p=vP.xz;float nr=exp(-D*.010);
 vec2 n1=texture2D(uN,p/61.+uTime*vec2(.009,.005)).xy-.5,n2=texture2D(uN,p.yx/23.-uTime*vec2(.011,-.008)).xy-.5,n3=texture2D(uN,p/6.1+uTime*vec2(-.021,.018)).xy-.5,n4=texture2D(uN,p.yx/2.3+uTime*vec2(.04,.03)).xy-.5;
 vec2 n=n1*.55+n2*.8+n3*.75*nr+n4*.45*exp(-D*.05);float k=mix(.30,.11,smoothstep(15.,500.,D));vec3 N=normalize(vec3(n.x*k,1.,n.y*k));vec3 r=reflect(-V,N);r.y=.5*(r.y+sqrt(r.y*r.y+.006));r=normalize(r);float nd=dot(N,V),nv=.5*(nd+sqrt(nd*nd+.012));vec3 sk=skyT(r,mix(3.6,2.,smoothstep(20.,260.,D)))*mix(vec3(.80,.93,1.),vec3(1.),smoothstep(60.,700.,D));
 // reflections of the skyline: walk along the mirrored ray through the city height map
 float t=9.,m=-1.;vec3 at=vP;float gs=pow(120.,1./max(uRefl,1.));for(int i=0;i<18;i++){if(float(i)>=uRefl)break;vec3 q=vP+r*t;float e=(bldTop(q.xz)-vP.y-2.)/t;if(e>m){m=e;at=q;}t*=gs;}
 float hit=smoothstep(-.05,.13,m-r.y);if(hit>0.){vec3 bc=mix(uFogC,amb(vec3(-r.x,0.,-r.z)),.6)*.40+uSunC*.05*max(hz1(r.xz),0.);vec2 id=floor(vec2(at.x+at.z,at.y)/vec2(4.,3.7));bc+=uWarm*mix(step(1.-uLit,fract(sin(dot(id,vec2(12.98,78.2)))*43758.5)),uLit,smoothstep(30.,220.,D))*(.04+uNight*.95);sk=mix(sk,bc,hit*.9);}
 float F=.025+.975*pow(1.-nv,5.);vec3 sky=amb(vec3(0.,1.,0.));
 // green-blue river, lighter where a wave is thin
 float crest=smoothstep(.02,.34,n.x*.6+n.y*.5);vec3 deep=mix(vec3(.012,.075,.095),vec3(.03,.19,.19),crest)*(sky*1.25+uSunC*.16);vec3 c=mix(deep,sk,clamp(F*1.05+.05,0.,1.));
 // sun road and dancing sparks
 float sd=max(dot(r,uSunD),0.);c+=uSunC*(pow(sd,600.)*3.+pow(sd,90.)*.14);vec3 rs=normalize(vec3(r.x,r.y*.5,r.z)),ss=normalize(vec3(uSunD.x,uSunD.y*.5,uSunD.z));float road=pow(max(dot(rs,ss),0.),22.);
 vec2 gp=p*1.1+n*6.;vec2 gi=floor(gp),gf=fract(gp)-.5;float gh=fract(sin(dot(gi,vec2(41.3,289.1)))*43758.5);float sparkle=step(.72,gh)*smoothstep(.34,.0,length(gf))*pow(max(sin(uTime*(1.5+gh*3.)+gh*90.),0.),5.);c+=(uSunC*road*2.2+(uSunC*.05+uAmbT*.10))*sparkle*exp(-D*.007);
 gl_FragColor=outo(c,vP);}`});const M=new THREE.Mesh(g,m);M.position.set(500,-2.4,300);M.name='water';M.renderOrder=2;return M;}
function dome(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,1,3,-1,1,-1,3,1],3));const m=new THREE.ShaderMaterial({depthWrite:false,uniforms:{...U,uIP:{value:new THREE.Matrix4()},uDisc:W.disc={value:new THREE.Vector4(1,.8,.5,10)}},vertexShader:`varying vec3 vD;uniform mat4 uIP;void main(){vec4 q=uIP*vec4(position.xy,1.,1.);vD=mat3(transpose(viewMatrix))*(q.xyz/q.w);gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`${HEAD}varying vec3 vD;uniform vec4 uDisc;
float sh(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
void main(){vec3 d=normalize(vD);vec4 cl=clouds(d,0.);float mu=max(dot(d,uSunD),0.),an=acos(min(mu,1.));vec3 c=skyClear(d);
 // the sun or moon stands behind the clouds, never in front of them
 float disc=smoothstep(.0265,.0215,an);c+=uDisc.rgb*uDisc.w*(disc+exp(-an*14.)*.09)*(uDisc.w<4.?.72+.28*smoothstep(.3,.7,sin(d.x*190.)*sin(d.y*230.+1.)*.5+.5):1.);c=(c*cl.a+cl.rgb)*uSkyK;
 float hz=exp(-max(d.y,0.)*22.);c=mix(c,mix(uFogC,uFogS,pow(mu,uFog.w)),hz*.5);
 // stars that twinkle in the dark parts of the sky
 if(uNight>.6&&d.y>.04){vec3 q=d*170.,i=floor(q),f=fract(q)-.5;float h=sh(i);if(h>.988){float r=length(f-(vec3(sh(i+7.),sh(i+13.),sh(i+19.))-.5)*.5);c+=vec3(.9,.95,1.1)*smoothstep(.16,.0,r)*(.5+.5*sin(uTime*(1.+h*77.-76.)*2.+h*900.))*2.2*smoothstep(.6,1.,uNight)*smoothstep(.75,1.,cl.a)*smoothstep(.04,.2,d.y);}}
 gl_FragColor=vec4(film(c),uPost>.5?0.:1.);}`});
  const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=5;M.onBeforeRender=(r,s,cam)=>{m.uniforms.uIP.value.copy(cam.projectionMatrixInverse);};M.name='sky';return M;}
// City-wide sun shadows. Two results live side by side in one texture and the shaders fade from one to the next, so shadows glide while the day passes.
// The slow part runs in a worker, and the result goes to the graphics card in ten small pieces, so no frame is ever late.
const SUN={gl:null,r:null,wk:null,ch:0,h:[0,0],busy:false,next:null,rows:0,id:0,ready:false};
// Heights of all roofs nearby on a 1 m grid, drawn once from above by the graphics card.
function roofs(renderer,scene){const[x0,z0,x1,z1]=meta.rect,M=80,X=x1-x0+2*M,Z=z1-z0+2*M,H=new Float32Array(X*Z);U.uShR.value.set(x0-M,z0-M,1/X,1/Z);
  const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{r:{value:U.uShR.value}},vertexShader:`precision highp float;in vec4 position;uniform mat4 modelMatrix;uniform vec4 r;out float h;void main(){vec4 w=modelMatrix*vec4(position.xyz,1.);h=w.y;gl_Position=vec4((w.xz-r.xy)*r.zw*2.-1.,1.-w.y/320.,1.);}`,fragmentShader:`precision highp float;in float h;out vec4 c;void main(){float v=clamp(h,0.,600.)*64.;c=vec4(floor(v/256.)/255.,mod(floor(v),256.)/255.,0.,1.);}`});
  const rt=new THREE.WebGLRenderTarget(X,Z,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),b=new Uint8Array(X*Z*4),s=new THREE.Scene(),cam=new THREE.OrthographicCamera(),old=renderer.getRenderTarget();s.overrideMaterial=m;const kids=[...W.city.children],cull=kids.map(k=>k.frustumCulled);kids.forEach(k=>{k.frustumCulled=false;k.perObjectFrustumCulled=false;});s.add(W.city);const cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();renderer.setClearColor(0,1);renderer.setRenderTarget(rt);renderer.clear();renderer.render(s,cam);renderer.readRenderTargetPixels(rt,0,0,X,Z,b);renderer.setRenderTarget(old);renderer.setClearColor(cc,ca);kids.forEach((k,i)=>{k.frustumCulled=cull[i];k.perObjectFrustumCulled=true;});scene.add(W.city);rt.dispose();m.dispose();
  let any=0;for(let i=0;i<X*Z;i++){H[i]=(b[i*4]*256+b[i*4+1])/64;any+=H[i]>3;}if(any<1000){const[A,B,S,C]=meta.height;for(let z=0;z<Z;z++)for(let x=0;x<X;x++)H[z*X+x]=hmap[Math.floor((z+z0-M-B)/C)*S+Math.floor((x+x0-M-A)/C)];}
  return{w:X,h:Z,c:1,H};}
function startSun(renderer,scene){SUN.r=renderer;const g=roofs(renderer,scene);SUN.w=g.w;SUN.n=g.h;W.shBuf=new Uint16Array(g.w*g.h*4);const t=W.shTex=new THREE.DataTexture(W.shBuf,g.w,g.h,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uShH.value=t;W.roofs=g;W.hide=Hide;Hide.init(g,U.uShR.value.x,U.uShR.value.y);
  Sweep.init(g);try{SUN.wk=new Worker(new URL('./sweep.js',import.meta.url),{type:'module'});SUN.wk.onmessage=e=>{if(e.data.id===SUN.id)SUN.next=e.data.r;};SUN.wk.onerror=()=>{SUN.wk=null;SUN.busy=false;};SUN.wk.postMessage(g);}catch{SUN.wk=null;}}
function put(r,ch,y0,y1){const S=SUN.w,b=W.shBuf;for(let i=y0*S,e=y1*S;i<e;i++){b[i*4+ch]=r[i*2];b[i*4+2+ch]=r[i*2+1];}}
function sendRows(y0,y1){const t=SUN.r.properties.get(W.shTex).__webglTexture;if(!t){W.shTex.needsUpdate=true;return;}const g=SUN.r.getContext(),S=SUN.w;SUN.r.state.activeTexture(g.TEXTURE0);SUN.r.state.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_ROW_LENGTH,0);g.texSubImage2D(g.TEXTURE_2D,0,0,y0,S,y1-y0,g.RGBA,g.HALF_FLOAT,W.shBuf,y0*S*4);}
const STEP=.09; // hours between two shadow pictures, about 4 to 6 seconds of play
function sunShadows(h,force){const S=SUN.n;if(!force&&SUN.ready)while(h+12<SUN.h[SUN.ch])h+=24; // past midnight
  if(force||!SUN.ready||h<SUN.h[SUN.ch]-.001||h>SUN.h[SUN.ch]+STEP*4){SUN.id++;SUN.busy=false;SUN.next=null;SUN.rows=0;const r=Sweep.sweep(lightDir(h).toArray());put(r,0,0,S);put(r,1,0,S);W.shTex.needsUpdate=true;SUN.ch=0;SUN.h=[h,h];SUN.ready=true;U.uShF.value=0;W.sweeps=(W.sweeps||0)+1;return;}
  const a=SUN.ch,b=1-a;
  if(!SUN.busy){if(SUN.h[b]>SUN.h[a]){ // a finished pair: fade along it
      const k=clamp((h-SUN.h[a])/(SUN.h[b]-SUN.h[a]));U.uShF.value=a?1-k:k;if(k>=1){SUN.ch=b;SUN.h[a]=-1;}}
    if(!(SUN.h[1-SUN.ch]>SUN.h[SUN.ch])){SUN.busy=true;SUN.want=Math.max(h,SUN.h[SUN.ch])+STEP;SUN.id++;SUN.next=null;SUN.rows=0;const d=lightDir(SUN.want).toArray();if(SUN.wk)SUN.wk.postMessage({dir:d,id:SUN.id});else SUN.next=Sweep.sweep(d);}
    return;}
  if(SUN.next){const n=Math.min(S-SUN.rows,Math.ceil(S/10)),y=SUN.rows;put(SUN.next,1-SUN.ch,y,y+n);sendRows(y,y+n);SUN.rows+=n;if(SUN.rows>=S){SUN.h[SUN.ch]=h;SUN.h[1-SUN.ch]=Math.max(SUN.want,h+.01);SUN.busy=false;SUN.next=null;}}}
// Detail 0 (least) to 5 (everything); 4 is the normal full picture. Screen resolution is a separate step in main.js.
const DETAIL=[{refl:0,room:0,sh:0,every:3,far:1100},{refl:6,room:0,sh:512,every:2,far:1e9},{refl:8,room:0,sh:1024,every:2,far:1e9},{refl:11,room:1,sh:1024,every:1,far:1e9},{refl:15,room:1,sh:1024,every:1,far:1e9},{refl:18,room:1,sh:2048,every:1,far:1e9}];
export function setQuality(d){d=clamp(Math.round(d),0,5);const q=DETAIL[W.detail=d];U.uRefl.value=q.refl;U.uRoom.value=q.room;setShadowSize(q.sh,q.every);if(!q.sh)U.uDyn.value=noShadow;{const t=U.uDyn.value;if(!t.compareFunction){t.compareFunction=THREE.LessEqualCompare;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;}}W.farMax=q.far;cullFar();return q;}
const cullFar=()=>{for(const m of W.city?.children||[])if(m.name==='far')m.visible=Math.hypot(m.position.x-250,m.position.z-480)<(W.farMax??1e9);};
// Time of day. Hours 0..24. Where the sun and the moon stand: hour, compass direction, height above the horizon in degrees.
const SUNPATH=[[4,80,-14],[5.6,92,-1],[6.5,100,6],[8,110,18],[10,128,38],[12.5,176,58],[15,222,46],[16.5,240,32],[18,254,20],[19,266,11],[19.8,280,8.5],[20.5,300,4],[21,306,0],[22,315,-12]],MOONPATH=[[20,118,22],[22,138,32],[25,180,42],[28,224,34],[30.5,250,22]];
const along=(T,h)=>{let i=0;while(i<T.length-2&&T[i+1][0]<h)i++;const a=T[i],b=T[i+1],t=clamp((h-a[0])/(b[0]-a[0]));return[lerp(a[1],b[1],t),lerp(a[2],b[2],t)];};
const isMoon=h=>h<5.35||h>=20.95,toDir=(az,el,o)=>{const e=el*Math.PI/180,A=az*Math.PI/180;return o.set(Math.sin(A)*Math.cos(e),Math.sin(e),-Math.cos(A)*Math.cos(e));};
const _d=new THREE.Vector3();
// The light that casts shadows never comes in flatter than 27 degrees; otherwise the streets would never see the sun.
export const lightDir=(h,o=_d)=>{h=((h%24)+24)%24;const[az,el]=isMoon(h)?along(MOONPATH,h<12?h+24:h):along(SUNPATH,h);return toDir(az,Math.max(el,isMoon(h)?38:27+Math.max(0,el-14)*.45),o);};
// Light by the hour. sun: colour, I: strength; top, side, bot: light from the sky, the horizon and the ground; fog and fs: far haze away from and toward the sun;
// night: how strongly windows and lamps shine; lit: share of lit windows; ex: exposure; sh, hi: tint of dark and bright parts.
const hex=(c,k=1)=>[0,2,4].map(i=>{const v=parseInt(c.slice(i,i+2),16)/255;return(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)*k;});
// zen, mid, hor, hot: colours of the clear sky overhead, halfway, at the horizon, and at the horizon under the sun.
const KEYS=[
 {h:0,sky:'night',zen:hex('0a1a50',.42),mid:hex('163a80',.46),hor:hex('2f629f',.50),hot:hex('6f9fd0',.55),sun:[.50,.66,1],I:.62,top:[.085,.145,.36],side:[.085,.135,.30],bot:[.06,.06,.10],fog:[.035,.080,.19],fs:[.08,.15,.30],fd:.0006,night:1,lit:.40,ex:1.12,k:1,sat:1.14,sh:[.94,.98,1.08],hi:[1.04,1,.94]},
 {h:4.7,sky:'night',zen:hex('0c1c54',.44),mid:hex('1c3f86',.50),hor:hex('4a6fae',.55),hot:hex('7f9fd0',.60),sun:[.50,.66,1],I:.55,top:[.095,.145,.36],side:[.10,.135,.30],bot:[.06,.06,.10],fog:[.05,.085,.20],fs:[.10,.16,.32],fd:.0007,night:1,lit:.22,ex:1.12,k:1,sat:1.14,sh:[.94,.98,1.08],hi:[1.04,1,.94]},
 {h:5.9,sky:'dawn',zen:hex('3a5fb8',.62),mid:hex('8f9fdc',.72),hor:hex('eeb4c4',.85),hot:hex('ff9d74',1.25),sun:[1,.52,.42],I:1.7,top:[.30,.36,.62],side:[.44,.37,.48],bot:[.22,.18,.21],fog:[.42,.38,.56],fs:[1.1,.60,.46],fd:.0006,night:.45,lit:.26,ex:1.05,k:1,sat:1.14,sh:[.98,.98,1.04],hi:[1.03,1,.97]},
 {h:7.2,sky:'dawn',zen:hex('4078d0',.82),mid:hex('97b6ec',.92),hor:hex('f4ccd0',1.0),hot:hex('ffbd8c',1.35),sun:[1,.70,.50],I:3.4,top:[.38,.46,.70],side:[.50,.46,.54],bot:[.30,.26,.25],fog:[.46,.47,.66],fs:[1.05,.74,.56],fd:.0005,night:.14,lit:.16,ex:.98,k:1,sat:1.15,sh:[.99,.99,1.03],hi:[1.02,1,.97]},
 {h:9,sky:'day',zen:hex('1b62d0',.86),mid:hex('57a4ee',.98),hor:hex('bfe2f8',1.05),hot:hex('ffe9cc',1.15),sun:[1,.86,.66],I:3.7,top:[.40,.56,.86],side:[.47,.55,.70],bot:[.33,.30,.27],fog:[.42,.58,.82],fs:[.90,.80,.64],fd:.00042,night:.03,lit:.10,ex:.90,k:1,sat:1.18,sh:[.98,1,1.03],hi:[1.02,1,.97]},
 {h:12.5,sky:'day',zen:hex('1558cc',.86),mid:hex('4a9cf0',1.0),hor:hex('bce4fb',1.08),hot:hex('e2f2fb',1.12),sun:[1,.93,.79],I:3.7,top:[.40,.60,.96],side:[.45,.57,.78],bot:[.36,.33,.29],fog:[.40,.60,.88],fs:[.72,.78,.80],fd:.00036,night:.02,lit:.08,ex:.80,k:1,sat:1.20,sh:[.97,1,1.04],hi:[1.02,1,.97]},
 {h:15.6,sky:'day',zen:hex('1b5fcc',.84),mid:hex('5aa3ea',.98),hor:hex('cfe3ee',1.05),hot:hex('ffe3b4',1.2),sun:[1,.85,.62],I:3.8,top:[.40,.55,.84],side:[.48,.54,.66],bot:[.36,.32,.27],fog:[.44,.57,.78],fs:[.95,.80,.58],fd:.0004,night:.04,lit:.10,ex:.88,k:1,sat:1.18,sh:[.98,1,1.03],hi:[1.02,1,.96]},
 {h:17.8,sky:'gold',zen:hex('2366c8',.78),mid:hex('86ace6',.86),hor:hex('f6cba6',.94),hot:hex('ffab58',1.45),sun:[1,.73,.42],I:3.8,top:[.33,.44,.70],side:[.41,.43,.52],bot:[.31,.26,.21],fog:[.42,.46,.64],fs:[1.15,.72,.42],fd:0.000306,night:.18,lit:.24,ex:1.0,k:1,sat:1.16,sh:[.98,1,1.03],hi:[1.03,1,.96]},
 {h:19.2,sky:'gold',zen:hex('2358bd',.70),mid:hex('7f92dc',.76),hor:hex('f5ab8c',.88),hot:hex('ff9440',1.5),sun:[1,.66,.33],I:4.2,top:[.30,.40,.68],side:[.38,.39,.52],bot:[.28,.23,.20],fog:[.36,.38,.60],fs:[.98,.55,.36],fd:0.00034,night:.34,lit:.32,ex:1.0,k:1,sat:1.16,sh:[.98,.99,1.04],hi:[1.04,1,.95]},
 {h:20.3,sky:'dusk',zen:hex('1f3f9c',.60),mid:hex('5f62c4',.66),hor:hex('f08c88',.80),hot:hex('ff8240',1.45),sun:[1,.55,.30],I:3.2,top:[.22,.30,.66],side:[.27,.29,.52],bot:[.22,.17,.19],fog:[.24,.25,.52],fs:[1.0,.48,.34],fd:.0004,night:.66,lit:.42,ex:1.06,k:1,sat:1.15,sh:[.97,.98,1.05],hi:[1.04,1,.95]},
 {h:20.95,sky:'dusk',zen:hex('1f2f80',.50),mid:hex('5a4aa4',.55),hor:hex('c06a98',.62),hot:hex('f0785a',.95),sun:[1,.40,.36],I:0,top:[.20,.22,.50],side:[.30,.24,.40],bot:[.15,.12,.17],fog:[.20,.16,.36],fs:[.70,.32,.32],fd:.0007,night:.9,lit:.44,ex:1.10,k:1,sat:1.14,sh:[.96,.97,1.07],hi:[1.04,.99,.95]},
 {h:21.9,sky:'night',zen:hex('0b1c54',.44),mid:hex('1a3f88',.48),hor:hex('3a66a4',.52),hot:hex('6f9fd0',.55),sun:[.50,.66,1],I:.62,top:[.095,.155,.38],side:[.10,.15,.32],bot:[.065,.065,.11],fog:[.04,.085,.20],fs:[.08,.15,.30],fd:.0006,night:1,lit:.44,ex:1.12,k:1,sat:1.14,sh:[.94,.98,1.08],hi:[1.04,1,.94]}];
let room=null;const dir=new THREE.Vector3();
export function setTime(h,force){h=((h%24)+24)%24;let i=KEYS.length-1;while(i>0&&KEYS[i].h>h)i--;const a=KEYS[i],b=KEYS[(i+1)%KEYS.length],t=clamp((h-a.h)/(((b.h-a.h)+24)%24||1)),L=k=>Array.isArray(a[k])?a[k].map((v,j)=>lerp(v,b[k][j],t)):lerp(a[k],b[k],t);
  W.hour=h;W.night=L('night');if(room)return dir;
  const moon=isMoon(h),[az,el]=moon?along(MOONPATH,h<12?h+24:h):along(SUNPATH,h),s=L('sun'),I=moon?.85*ss(20.95,21.7,h<12?h+24:h)*(1-ss(28.6,29.3,h<12?h+24:h)):L('I')*(h<7?ss(5.35,5.9,h):1);
  lightDir(h,dir);U.uSun.value.copy(dir);toDir(az,Math.max(el,1.2),U.uSunD.value);U.uSunC.value.set(...(moon?[.50,.66,1]:s)).multiplyScalar(I);
  const V=(u,k)=>U[u].value.set(...L(k));V('uAmbT','top');V('uAmbS','side');V('uAmbB','bot');V('uFogC','fog');V('uFogS','fs');V('uShT','sh');V('uHiT','hi');U.uFog.value.set(L('fd'),.004,.82,5);U.uNight.value=W.night;U.uLit.value=L('lit');U.uExp.value=L('ex');U.uSkyK.value=L('k');U.uSat.value=L('sat');
  U.uGlowC.value.set(1.9,1.02,.42).multiplyScalar(.10+W.night*.95);U.uShop.value.set(1.9,1.08,.46).multiplyScalar(.10+W.night*.52);
  // The clouds were painted around a gap for the sun. Turn the picture so that the gap follows the sun or moon: they are never covered by a big cloud.
  const S=W.sky;S.none=S.none||blank(0,0,0,255);const sa=S[a.sky]?a.sky:'none',sb=S[b.sky]?b.sky:'none';U.uSkyA.value=S[sa];U.uSkyB.value=S[sb];U.uSkyMix.value=sa===sb?0:ss(.12,.88,t);for(const n in S)if(n!==sa&&n!==sb&&S[n].userData.up){S[n].dispose();S[n].userData.up=false;}S[sa].userData.up=S[sb].userData.up=true;
  const turn=n=>{const z=(n==='night'?along(MOONPATH,h<15?h+24:h):along(SUNPATH,h))[0]*Math.PI/180;return .25-Math.atan2(-Math.cos(z),Math.sin(z))/(2*Math.PI);};U.uSkyRot.value.set(turn(sa),turn(sb));V('uSkyZ','zen');V('uSkyM','mid');V('uSkyH','hor');V('uSkyW','hot');U.uSkyG.value.set(...L('hot')).multiplyScalar(moon?.5:.62);
  const dk=moon?ss(.0,.5,I):ss(0,1.6,L('I'))*ss(-1,2,el);W.disc.value.set(...(moon?[.75,.88,1.1]:[1,lerp(.50,.93,ss(2,40,el)),lerp(.30,.80,ss(2,40,el))]),(moon?2.2:16)*dk);
  sunShadows(h,force);return dir;}
// The clock: a whole day takes about 20 minutes. Late afternoon and sunset pass slowly, the small hours quickly.
const pace=h=>h<4.5||h>22.5?24:h<7.5?60:h<16?44:h<21.2?78:44; // seconds per game hour
W.clock=true;export function update(dt){if(W.clock&&W.hour!==undefined)setTime(W.hour+dt/pace(W.hour));}
// Light for rooms: setRoom({sun:[r,g,b], dir:[x,y,z], top, side, bottom, exposure}) while the player is indoors, setRoom(null) to go back outside.
let low=null,white=null,black=null,keep=null;
export function setRoom(o){if(!o){if(room){room=null;for(const k in keep)U[k].value=keep[k];keep=null;setTime(W.hour,true);}return;}
  if(!low){const H=THREE.DataUtils.toHalfFloat;low=new THREE.DataTexture(new Uint16Array([H(-99),H(-99),H(.4),H(.4)]),1,1,THREE.RGBAFormat,THREE.HalfFloatType);low.needsUpdate=true;white=blank(255);black=blank(0);}
  if(!room)keep={uShH:U.uShH.value,uAO:U.uAO.value,uGlow:U.uGlow.value,uWall:U.uWall.value};room=o;U.uShH.value=low;U.uAO.value=white;U.uGlow.value=black;U.uWall.value=white;
  const s=(u,v,d)=>U[u].value.set(...(v||d));s('uSunC',o.sun,[3,2.6,2]);U.uSun.value.set(...(o.dir||[.4,.7,.5])).normalize();U.uSunD.value.copy(U.uSun.value);s('uAmbT',o.top,[.6,.6,.7]);s('uAmbS',o.side,[.6,.55,.5]);s('uAmbB',o.bottom,[.4,.35,.3]);U.uFog.value.x=0;U.uExp.value=o.exposure??1;U.uShT.value.set(1,1,1);U.uHiT.value.set(1.02,1,.97);U.uSat.value=1.12;U.uNight.value=o.night??.6;}
// Street lamps and string lights: [[x, z, strength], ...]. Paints pools of light on the pavement.
export function setLamps(list){const[X0,Z0,X1,Z1]=meta.rect,w=X1-X0,h=Z1-Z0,b=W.glowBuf,f=new Float32Array(w*h);for(const[x,z,s=1]of list){const cx=x-X0-.5,cz=z-Z0-.5,R=7;for(let j=Math.max(0,Math.ceil(cz-R));j<=Math.min(h-1,cz+R);j++)for(let i=Math.max(0,Math.ceil(cx-R));i<=Math.min(w-1,cx+R);i++){const d2=(i-cx)**2+(j-cz)**2;if(d2<R*R)f[j*w+i]+=s*.95/(1+d2*.22)*(1-d2/(R*R));}}for(let i=0;i<f.length;i++)b[i]=255*(1-Math.exp(-f[i]));U.uGlow.value.needsUpdate=true;if(keep)keep.uGlow.needsUpdate=true;}
// Headlights: call each frame with the cars, [{x,z,a}], a = heading. The six nearest light up the road.
export function setCars(cars,px,pz){const n=[];for(const c of cars){const d=(c.x-px)**2+(c.z-pz)**2;if(d<6400)n.push([d,c]);}n.sort((a,b)=>a[0]-b[0]);const k=Math.min(6,n.length);for(let i=0;i<k;i++){const c=n[i][1];W.cars.value[i].set(c.x,c.z,Math.sin(c.a),Math.cos(c.a));}W.carN.value=k;}
