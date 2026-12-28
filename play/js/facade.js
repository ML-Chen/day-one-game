// Buildings: real walls from NYC open data, windows painted by the shader. Port of game/lib/city.js to the light model in shade.js.
import * as THREE from 'three';import {U,HEAD,QUAL} from './shade.js';
export function facadeMat({brick,plaster}){return new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{...U,tBrick:{value:brick},tStone:{value:plaster}},defines:{...(QUAL.low?{LOW:1}:{}),...(QUAL.dyn?{DYN:QUAL.dyn.toFixed(1)}:{})},
vertexShader:`precision highp float;in vec4 position;in vec4 aN;in vec4 aM;in vec2 aU;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 vP,vN,vF;flat out vec4 vM;
void main(){vec4 w=modelMatrix*vec4(position.xyz,1.);vN=aN.xyz;vP=w.xyz;float kind=floor(aM.x/16.);vM=vec4(aM.x-kind*16.,aM.y/255.,position.w*.02,kind);vF=vec3(aU.x/32.,position.y*.02,aU.y/32.);gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`precision highp float;precision highp sampler2D;
#define texture2D texture
uniform vec3 cameraPosition;uniform mat4 viewMatrix;out vec4 oC;
${HEAD}in vec3 vP,vN,vF;flat in vec4 vM;uniform sampler2D tBrick,tStone;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){return h1(p.xy+p.z*17.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float bx(vec2 p,vec2 c,vec2 hs,vec2 aa){vec2 d=hs-abs(p-c);vec2 e=clamp(d/max(aa,vec2(1e-4))+.5,0.,1.);return e.x*e.y;}
void main(){vec3 wn=normalize(vN);vec3 toC=cameraPosition-vP;float dist=length(toC);vec3 V=toC/dist;if(dot(wn,V)<0.)wn=-wn;int st=int(vM.x+.5);float sd=vM.y,H=vM.z;vec3 col,em=vec3(0);float G=0.,rough=1.;vec3 rN=wn;
 vec3 pal;float r1=h1(vec2(sd,3.1)),r2=h1(vec2(sd,7.7)),r3=h1(vec2(sd,1.3));
 if(st==1){pal=mix(vec3(.62,.56,.47),vec3(.70,.66,.58),r1);if(r2>.72)pal=mix(vec3(.45,.29,.2),vec3(.55,.40,.29),r1);}
 else if(st==2){pal=r1<.38?mix(vec3(.42,.17,.11),vec3(.50,.24,.16),r2):r1<.62?mix(vec3(.60,.52,.41),vec3(.68,.62,.52),r2):r1<.8?vec3(.72,.70,.66):mix(vec3(.38,.30,.24),vec3(.55,.42,.30),r2);}
 else if(st==3){pal=r1<.4?vec3(.66,.64,.60):r1<.7?vec3(.30,.30,.31):vec3(.52,.44,.36);}
 else if(st==4){pal=r1<.6?mix(vec3(.40,.15,.10),vec3(.52,.25,.17),r2):r1<.8?vec3(.62,.58,.52):vec3(.35,.36,.38);}
 else if(st==5){pal=r1<.5?vec3(.55,.52,.48):r1<.75?vec3(.33,.32,.33):vec3(.48,.34,.27);}
 else if(st==6)pal=vec3(.62,.64,.66);else pal=vec3(.30,.34,.38);
 float big=vn(vP.xz*.07+vP.y*.05)*.5+vn(vec2(vF.x*.6,vF.y*.12))*.5;
 if(vM.w>.5&&vM.w<1.5){float n=vn(vP.xz*1.7)*.4+vn(vP.xz*.22)*.6;vec3 rc=r3<.45?vec3(.30,.29,.28):r3<.75?vec3(.52,.51,.49):vec3(.17,.17,.18);if(wn.y<.93&&H>150.)rc=mix(vec3(.22,.42,.36),vec3(.33,.52,.44),n);else if(wn.y<.93)rc=vec3(.28,.27,.27);col=rc*(.75+.5*n);}
 else if(vM.w>1.5){vec3 tc=st==2||st==4?mix(pal*1.12,vec3(.62,.58,.5),step(.5,r3)):st==1?pal*1.08:vec3(.34,.35,.37);col=tc*(.82+.3*big);if(wn.y<.1&&(st==1||st==2)){float d=fract(vF.x/.62);col*=1.-.28*smoothstep(.55,.6,d)*(1.-smoothstep(.95,1.,d))*(1.-smoothstep(40.,140.,dist));}}
 else{
  float w=max(vF.z,.1),fh,bay,ww,wh,sill,dep=.28;
  if(st==0){fh=4.;bay=1.55;ww=.475;wh=.47;sill=.5;dep=.05;}
  else if(st==1){fh=3.75;bay=2.3+.7*r2;ww=.26+.05*r1;wh=.29+.04*r3;sill=.52;}
  else if(st==2){fh=3.95;bay=1.9+.75*r2;ww=.32+.08*r1;wh=.34+.05*r3;sill=.52;}
  else if(st==3){fh=3.8;bay=1.6+.9*r3;ww=.36+.07*r2;wh=.30+.15*step(.4,r2);sill=.54;dep=.4;}
  else if(st==4){fh=3.2;bay=2.1+.5*r2;ww=.225;wh=.28;sill=.53;dep=.2;}
  else if(st==6){fh=3.3;bay=2.6;ww=.38;wh=.34;sill=.52;dep=.1;}
  else{fh=3.45;bay=2.7+.9*r2;ww=.36+.08*r1;wh=.38;sill=.52;dep=.18;}
  float gfh=st==4?3.6:4.9;bool gf=vF.y<gfh;float u=vF.x,v=vF.y;
  float n=max(1.,floor(w/bay+.5)),cw=w/n;bool tiny=w<1.05&&st!=0&&st!=6;if((st==0||st==6)&&w<bay){cw=bay;}
  vec2 cell=vec2(cw,fh);vec2 q=vec2(u/cw,(v-gfh)/fh);if(gf){cell=vec2(cw*(cw<2.4?2.:1.),gfh);q=vec2(u/cell.x,v/gfh);ww=.43;wh=.36;sill=.47;dep=.35;}
  vec2 id=floor(q),f=q-id;vec2 fw=fwidth(vec2(u,v))/cell+1e-5;float lod=smoothstep(.35,1.0,max(fw.x,fw.y));vec2 hs=vec2(ww,wh),c=vec2(.5,sill);
  bool blank=tiny||(v>H-1.6&&st!=0);
  vec3 Tn=normalize(cross(vec3(0,1,0),wn));vec3 vt=vec3(dot(V,Tn),V.y,max(dot(V,wn),.03)),stS=vec3(dot(uSun,Tn),uSun.y,dot(uSun,wn));
  // u may run either way along the wall; make the tangent follow it
  float ud=dot(vec3(dFdx(u),dFdy(u),0.),vec3(dFdx(dot(vP,Tn)),dFdy(dot(vP,Tn)),0.));if(ud<0.){vt.x=-vt.x;stS.x=-stS.x;}
  float win=blank?0.:bx(f,c,hs,fw);float cov=blank?0.:4.*ww*wh;
  vec2 off=clamp(-(vt.xy/vt.z)*dep/cell,-.9,.9);vec2 g=f+off;float gl=bx(g,c,hs,fw);
  float fr=0.;vec2 gp=(g-c+hs)/(2.*hs);
  if(!gf&&(st==1||st==2||st==4)){fr=1.-smoothstep(.0,.035+fw.y,abs(gp.y-.5)-.018);vec2 e=min(gp,1.-gp)*2.*hs*cell;fr=max(fr,1.-smoothstep(.05,.07+fw.x*cell.x,min(e.x,e.y)));}
  else if(gf||st==5||st==3){vec2 e=min(gp,1.-gp)*2.*hs*cell;fr=1.-smoothstep(.05,.07+fw.x*cell.x,min(e.x,e.y));if(gf)fr=max(fr,1.-smoothstep(.03,.05+fw.y,abs(gp.y-.78)*2.*hs.y*cell.y));}
  float near=1.-smoothstep(60.,260.,dist);vec3 wall=pal;
  bool isBrick=(st==2&&(r1<.38||r1>.8))||st==4&&r1<.6||(st==1&&r2>.72)||(st==5&&r1>=.75);
  float tl=dot(isBrick?texture2D(tBrick,vec2(u,v)*.55).rgb:texture2D(tStone,vec2(u,v)*.35).rgb,vec3(.333));
  if(isBrick)wall*=mix(1.,tl*tl/.24,.75);else{wall*=mix(1.,tl*tl/.42,.35);if(st==1||st==2){vec2 bl=vec2(u/1.3+.5*mod(floor(v/.62),2.),v/.62);vec2 bf=abs(fract(bl)-.5);vec2 bw=fwidth(vec2(u/1.3,v/.62));float j=max(smoothstep(.485-bw.x,.5,bf.x),smoothstep(.47-bw.y,.5,bf.y));wall*=1.-.22*j*near;}}
  wall*=.80+.42*big;wall*=1.-.25*smoothstep(3.,0.,v)*(1.-.4*big);
  if(st==1||st==2){float bn=st==1?6.:99.;float band=smoothstep(.03+fw.y,.0,abs(f.y-.02)-.03)*(mod(id.y,bn)<.5||id.y<1.?1.:.35);wall*=1.-.18*band;float lintel=bx(f,c+vec2(0,wh+.045),vec2(ww+.03,.035),fw)+bx(f,c-vec2(0,wh+.035),vec2(ww+.035,.025),fw);if(!gf)wall=mix(wall,mix(pal,vec3(.70,.66,.58),.65)*(.85+.2*big),clamp(lintel,0.,1.)*.8*(1.-lod));}
  if(st==3){float pier=1.-smoothstep(.10,.12+fw.x,min(f.x,1.-f.x));wall=mix(wall*.72,wall*1.1,pier);}
  if(st==0){float mul=1.-smoothstep(.02,.03+fw.x,min(f.x,1.-f.x));wall=mix(vec3(.13,.15,.17),vec3(.45,.47,.5),mul*(r2>.5?1.:.35));}
  if(st==6)wall*=.85+.25*sin(u*.9+v*.11+sin(v*.07)*2.);
  vec2 wid=id+floor(sd*977.);float hr=h3(vec3(wid,sd)),hr2=h3(vec3(wid.yx,sd+2.));
  vec3 tint=st==0?mix(vec3(.10,.17,.22),vec3(.16,.24,.27),r1):vec3(.07,.085,.10);if(st==0&&r3>.7)tint=mix(vec3(.09,.10,.11),vec3(.22,.24,.24),r2);
  vec3 rc=mix(vec3(.55,.50,.44),vec3(.62,.64,.66),hr2);float ceilL=0.;
#ifndef LOW
  if(dist<90.){vec3 rd=vec3(-vt.x,-vt.y,-vt.z);float rdp=5.5;vec3 ro=vec3(clamp(g.x,0.,1.)*cell.x,clamp(g.y,0.,1.)*cell.y,0.);vec3 inv=1./(rd+vec3(1e-4));vec3 b0=(vec3(0.,0.,-rdp)-ro)*inv,b1=(vec3(cell,0.)-ro)*inv;vec3 bm=max(b0,b1);float tt=min(min(bm.x,bm.y),bm.z);vec3 hp=ro+rd*tt;
   if(bm.y<bm.x&&bm.y<bm.z){if(rd.y>0.){rc*=.95;ceilL=step(.62,sin(hp.x*2.6)*sin(hp.z*1.7));}else rc*=vec3(.42,.36,.30);}
   else if(bm.z<bm.x){rc*=.8;float art=step(.4,fract(hp.x*.7+hr))*step(1.1,hp.y)*step(hp.y,2.1);rc=mix(rc,vec3(h1(wid+3.),h1(wid+5.),h1(wid+9.))*.5+.1,art*.6);float sh=step(hp.y,.95)*step(.35,h1(vec2(floor(hp.x*1.6),hr*9.)));rc*=1.-.65*sh;}
   if(gf){vec2 gq=bm.z<bm.x?hp.xy:hp.zy;vec2 gi=floor(gq*vec2(3.4,2.7));float gh=h1(gi+wid*3.1);vec3 good=gh<.3?vec3(.45,.22,.13):gh<.5?vec3(.62,.50,.33):gh<.66?vec3(.20,.30,.26):gh<.8?vec3(.62,.60,.55):gh<.9?vec3(.55,.34,.12):vec3(.18,.22,.33);good*=.7+.6*h1(gi+7.7);
    vec2 gf2=fract(gq*vec2(3.4,2.7));float it=step(.12,gf2.x)*step(gf2.x,.9)*step(.1,gf2.y)*step(gf2.y,.55+.4*h1(gi+2.));float on=step(gq.y,2.75)*step(.18,h1(gi+wid));vec3 wl=mix(vec3(.55,.46,.36),vec3(.60,.58,.53),hr2);if(!(bm.y<bm.x&&bm.y<bm.z))rc=mix(mix(wl,wl*.45,step(gf2.y,.1)*step(gq.y,2.8)),good,it*on);else rc*=.9;}
   rc*=exp(hp.z*.22);}else rc*=.55;
#else
  rc*=.35+.45*(1.-gp.y)+.15*step(.5,h1(wid+floor(gp*vec2(3.,2.))));
#endif
  float lit=step(1.-uLit*(st==0?1.15:.8),hr);if(gf)lit=step(.18,hr);vec3 lc=mix(uWarm,vec3(.85,.93,1.),st==0||st==3?step(.6,hr2):step(.86,hr2));
  float bl=h3(vec3(wid,sd+5.)),bh=bl<.45?0.:(bl-.45)*1.3;float blind=gf?0.:smoothstep(-.01,.01+fw.y,gp.y-(1.-bh));vec3 bc=mix(vec3(.62,.59,.52),vec3(.45,.46,.47),hr2);
  vec3 inside=mix(rc*.10,bc*.30,blind*.8);vec3 e=lc*(rc*1.1+ceilL*2.4)*mix(1.,.5,blind)*lit*(gf?1.6:1.)*(.55+.9*hr2);
  float fres=pow(1.-clamp(vt.z,0.,1.),4.);vec3 gcol=mix(tint,inside,st==0?.35:.6);
  float sh=1.;if(stS.z>.05){vec2 so=(stS.xy/stS.z)*dep/cell;sh=bx(g+so,c,hs,fw+.01);}
  vec3 wc=mix(wall*.62,mix(gcol,vec3(st==1||st==2||st==4?.30:.12)*mix(1.,1.6,r3),fr*(1.-lod)),gl);
  G=win*gl*(1.-fr*(1.-lod));G=mix(G,cov*.92,lod);col=mix(mix(wall,wc,win),mix(wall,gcol,cov),lod);
  em=e*mix(win*gl*(1.-fr),cov*uLit*.55,lod)*(uNight*1.5+(gf?.34:.015))*(1.-fres*.6);
  // lintel shade: soft dark line at the top of every opening
  col*=1.-.35*win*(1.-gl)*(1.-lod);
  vec2 wv=(vec2(hr,hr2)-.5)*(st==0?.012:.03)+(vec2(vn(vec2(u,v)*.9+sd*50.),vn(vec2(v,u)*.9+sd*90.))-.5)*(st==0?.02:.035);rN=normalize(wn+(Tn*wv.x+vec3(0,1,0)*wv.y)*(1.-lod*.7));
  if(gf&&!blank){float sign=bx(f,vec2(.5,.905),vec2(.46,.055),fw);vec3 sc=.5+.5*cos(6.283*(h1(wid+1.)+vec3(0,.33,.67)));sc=mix(vec3(dot(sc,vec3(.33))),sc,.45)*.34;if(st!=0&&st!=3)col=mix(col,sc,sign*step(.35,hr2)*(1.-lod));}
 }
 col*=.78;float nl=max(dot(wn,uSun),0.),s=citySun(vP+wn*1.6)*dynSun(vP+wn*.05),o=skyOpen(vP);
 vec3 c=col*(uSunC*nl*s+amb(wn)*o+lampLight(vP+wn*.5)*1.2)*(1.-G*.55)+em;
 if(G>.01){vec3 r=reflect(-V,rN);float F=mix(st==0?.42:.30,1.,pow(1.-max(dot(V,rN),0.),5.));vec3 sk=skyT(r,1.);
  // the street reflects the other side of the street, not the sky, when you look at low windows
  float hid=vM.w<.5?smoothstep(26.,2.,vP.y+r.y*30.)*(1.-o*.5):0.;sk=mix(sk,amb(vec3(r.x,0.,r.z))*.35,clamp(hid,0.,.85));sk+=uSunC*1.6*smoothstep(.9985,.9998,dot(r,uSun))*s;c+=sk*F*G;}
 oC=outc(c,vP,1.);}`});}
export function chunkMesh(buf,o,c,mat){const v=c.v,i16=(n)=>{const a=new Int16Array(buf,o,n);o+=n*2;return a;},u16=n=>{const a=new Uint16Array(buf,o,n);o+=n*2;return a;};
  const d=i16(v*3),u=u16(v),w=u16(v),h=u16(v);if(o&3)o+=0;
  const di=new Int32Array(buf.slice(o,o+c.i*4));o+=c.i*4;const s=new Uint8Array(buf,o,v);o+=v;const sd=new Uint8Array(buf,o,v);o+=v;const n=new Int8Array(buf,o,v*3);o+=v*3;o+=(4-(o&3))&3;
  const P=new Int16Array(v*4),N=new Int8Array(v*4),M=new Uint8Array(v*4),Uu=new Uint16Array(v*2);let x=0,y=0,z=0;
  for(let i=0;i<v;i++){x=(x+d[i])<<16>>16;y=(y+d[v+i])<<16>>16;z=(z+d[2*v+i])<<16>>16;P[i*4]=x;P[i*4+1]=y;P[i*4+2]=z;P[i*4+3]=Math.min(32767,h[i]/2);N[i*4]=n[i];N[i*4+1]=n[v+i];N[i*4+2]=n[2*v+i];M[i*4]=s[i];M[i*4+1]=sd[i];Uu[i*2]=u[i];Uu[i*2+1]=w[i];}
  const I=v>65535?new Uint32Array(c.i):new Uint16Array(c.i);let a=0;for(let i=0;i<c.i;i++)I[i]=a+=di[i];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,4));g.setAttribute('aN',new THREE.BufferAttribute(N,4,true));g.setAttribute('aM',new THREE.BufferAttribute(M,4));g.setAttribute('aU',new THREE.BufferAttribute(Uu,2));g.setIndex(new THREE.BufferAttribute(I,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,c.y*25,0),Math.hypot(c.r,c.y/2)*50);const m=new THREE.Mesh(g,mat);m.scale.setScalar(.02);m.position.set(c.x,.15,c.z);m.updateMatrixWorld();m.matrixAutoUpdate=false;return [m,o];}
