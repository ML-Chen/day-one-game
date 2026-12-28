// Buildings: real walls from NYC open data, windows painted by the shader. Port of game/lib/city.js to the light model in shade.js.
import {pieces} from './hide.js';import * as THREE from 'three';import {U,HEAD} from './shade.js';
export function facadeMat({brick,plaster}){return new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{...U,tBrick:{value:brick},tStone:{value:plaster}},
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
vec3 pick(float h,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e){return h<.2?a:h<.4?b:h<.6?c:h<.8?d:e;}
// --- shop window displays: a few large, soft things on a ledge close behind the glass. m = metres from the middle of the sill, w = half width, s = random number of the shop
float el(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
float rb(vec2 p,vec2 r,float c){vec2 q=abs(p)-r+c;return length(max(q,0.))+min(max(q.x,q.y),0.)-c;}
void put(inout vec4 o,float d,vec3 c,float aa){float k=smoothstep(aa,-aa,d);o=vec4(mix(o.rgb,c,k),max(o.a,k));}
vec4 show(int kind,vec2 m,float w,float s,float aa,vec3 lc,inout vec3 gw){vec4 o=vec4(0.);if(fract(s*7.3)>.5)m.x=-m.x;float r1=fract(s*13.7),r2=fract(s*29.1),r3=fract(s*51.9);
 if(kind==0){ // bakery: basket of long loaves, round loaves, a cake on a stand
  vec2 b=m-vec2(-w*.66,0.);for(int i=0;i<4;i++){float a=(float(i)-1.5)*.16;vec2 q=b-vec2(0.,.30);q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a))-vec2((float(i)-1.5)*.07,.22);put(o,el(q,vec2(.050,.34)),mix(vec3(.46,.23,.08),vec3(.70,.44,.19),smoothstep(-.03,.03,q.x+.02*sin(q.y*46.))),aa);}
  put(o,rb(b-vec2(0.,.20),vec2(.21-.03*step(b.y,.12),.15),.04),vec3(.40,.24,.10)*(.75+.35*sin(b.y*70.)*sin(b.x*46.)),aa);
  for(int i=0;i<3;i++){vec2 q=m-vec2(-w*.10+(i==2?.17:float(i)*.34),i==2?.32:.16);vec3 c=mix(vec3(.36,.16,.05),vec3(.70,.43,.18),smoothstep(-.08,.10,q.y+.03*q.x));c*=1.+.45*smoothstep(.014,.002,abs(abs(q.x+q.y*.4)-.055))*step(-.01,q.y);put(o,el(q,vec2(.185,.115)),c,aa);}
  vec2 c=m-vec2(w*.68,.05);put(o,rb(c-vec2(0.,.12),vec2(.022,.13),.01),vec3(.55,.48,.38),aa);put(o,rb(c-vec2(0.,.255),vec2(.27,.014),.01),vec3(.70,.63,.50),aa);put(o,rb(c-vec2(0.,.36),vec2(.21,.095),.03),vec3(.52,.27,.15),aa);put(o,rb(c-vec2(0.,.52),vec2(.14,.075),.03),vec3(.55,.30,.17),aa);put(o,rb(c-vec2(0.,.445+.012*sin(c.x*52.)),vec2(.215,.022),.015),vec3(.82,.70,.58),aa);put(o,rb(c-vec2(0.,.60+.010*sin(c.x*60.)),vec2(.145,.020),.015),vec3(.82,.70,.58),aa);put(o,length(c-vec2(0.,.655))-.034,vec3(.60,.06,.06),aa);}
 else if(kind==1){ // books: three picture books on stands, a pile, a globe
  for(int i=0;i<3;i++){float z=fract(s*(17.+float(i)*9.)),h=.27+.09*z;vec2 q=m-vec2(-w*.72+float(i)*w*.52,.08+h);q.x+=q.y*(z-.5)*.10;float hw=h*(.68+.2*fract(z*7.));vec3 cv=pick(z,vec3(.40,.085,.06),vec3(.07,.20,.32),vec3(.52,.35,.11),vec3(.10,.27,.19),vec3(.34,.16,.30));put(o,rb(q-vec2(.018,-.004),vec2(hw,h),.012),vec3(.60,.54,.42),aa);put(o,rb(q,vec2(hw,h),.012),cv*(.85+.35*smoothstep(-h,h,q.y)),aa);float pic=z<.4?length(q+vec2(0.,h*.15))-hw*.52:z<.7?abs(q.x)*.85+abs(q.y+h*.15)-hw*.60:max(abs(q.x)-hw*.6,abs(q.y+h*.2)-h*.38);put(o,pic,mix(cv,vec3(.78,.66,.44),.6),aa);put(o,rb(q-vec2(0.,h*.66),vec2(hw*.62,.022),.01),vec3(.74,.64,.46),aa);}
  vec2 b=m-vec2(w*.72,.05);for(int i=0;i<4;i++){float z=fract(r1+float(i)*.37);put(o,rb(b-vec2((z-.5)*.07,.045+float(i)*.082),vec2(.20-.02*float(i),.036),.012),pick(z,vec3(.36,.08,.06),vec3(.08,.20,.30),vec3(.50,.34,.12),vec3(.10,.25,.18),vec3(.54,.46,.34)),aa);}
  vec2 g=b-vec2(0.,.60);put(o,abs(length(g)-.185)-.010,vec3(.60,.42,.14),aa);float gd=length(g)-.155;vec3 gc=mix(vec3(.07,.24,.36),vec3(.25,.38,.16),smoothstep(.48,.54,vn(g*9.+s*9.)));put(o,gd,gc*(1.1-1.8*length(g-vec2(-.05,.05))),aa);put(o,rb(b-vec2(0.,.385),vec2(.075,.028),.01),vec3(.30,.16,.07),aa);}
 else if(kind==2){ // flowers: big round bunches in buckets, tall greenery behind
  for(int i=0;i<4;i++){float fi=float(i),z=fract(s*(11.+fi*7.));bool hi=i<2;vec2 q=m-vec2(hi?(fi-.5)*w*.95:(fi-2.5)*w*1.25,0.);float bh=hi?.42:.20,R=hi?.33:.29;vec2 c=q-vec2(0.,bh+R*.75);float a=atan(c.y,c.x),d=length(c*vec2(1.,1.1))-R*(1.+.07*sin(a*9.+z*20.)+.05*sin(a*17.));vec3 fl=pick(z,vec3(.66,.13,.22),vec3(.70,.40,.08),vec3(.40,.20,.46),vec3(.74,.62,.50),vec3(.68,.28,.18));vec2 g=c/.115+z*7.;g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g);float pt=length(fract(g)-.5-(vec2(h1(id),h1(id+3.))-.5)*.25);vec3 col=mix(vec3(.07,.20,.06),fl*(.72+.5*h1(id+6.)),smoothstep(.50,.34,pt)*step(.16,h1(id+8.)));col*=.62+.55*smoothstep(-R,R,c.y);put(o,d,col,aa);
   put(o,rb(q-vec2(0.,bh*.5+.02),vec2(.15+.10*(q.y-bh*.5),bh*.5),.02),pick(fract(z*5.),vec3(.34,.36,.36),vec3(.40,.18,.09),vec3(.13,.25,.28),vec3(.46,.40,.30),vec3(.30,.32,.32))*(1.15-2.2*abs(q.x+.04)),aa);}}
 else if(kind==3){ // clothes: two dress forms and a hat
  for(int i=0;i<2;i++){float z=fract(s*(19.+float(i)*13.));vec2 q=m-vec2((float(i)*2.-1.)*w*.46,.04);vec3 cl=pick(z,vec3(.42,.09,.08),vec3(.10,.22,.34),vec3(.52,.35,.12),vec3(.12,.28,.20),vec3(.52,.42,.32));put(o,rb(q-vec2(0.,.22),vec2(.014,.22),.01),vec3(.22,.12,.06),aa);put(o,el(q-vec2(0.,.02),vec2(.16,.025)),vec3(.22,.12,.06),aa);
   float y=q.y,wd_=mix(mix(.30,.135,smoothstep(.36,.92,y)),.205,smoothstep(.92,1.22,y));wd_=mix(wd_,.055,smoothstep(1.24,1.36,y));float d=max(abs(q.x)-wd_,max(.36+.02*sin(q.x*30.)-y,y-1.42));vec3 c=cl*(.74+.30*cos(q.x*7.))*(1.+.16*sin(q.x*44./(.5+wd_*2.))*step(y,.90));c=mix(c,vec3(.50,.34,.12),step(abs(y-.92),.022));c=mix(c,vec3(.62,.50,.36),step(1.30,y));put(o,d*.8,c,aa);}
  vec2 h=m-vec2(0.,.06);put(o,rb(h-vec2(0.,.16),vec2(.012,.16),.006),vec3(.42,.28,.10),aa);put(o,el(h-vec2(0.,.33),vec2(.20,.030)),vec3(.46,.34,.18),aa);put(o,max(el(h-vec2(0.,.35),vec2(.115,.13)),.33-h.y),vec3(.50,.38,.21),aa);put(o,rb(h-vec2(0.,.362),vec2(.115,.020),.004),vec3(.36,.08,.07),aa);}
 else if(kind==4){ // toys: a bear, a ball, blocks, a little boat
  vec2 b=m-vec2(-w*.48,.05);vec3 f=r1<.5?vec3(.40,.22,.09):vec3(.55,.40,.22),fd=f*.72;b.y-=.02;for(int i=0;i<2;i++){float x=float(i)*2.-1.;put(o,length(b-vec2(x*.155,.70))-.075,fd,aa);put(o,el(b-vec2(x*.21,.34),vec2(.075,.13)),fd,aa);}put(o,el(b-vec2(0.,.27),vec2(.215,.27)),f*(.8+.4*smoothstep(.0,.5,b.y)),aa);put(o,el(b-vec2(0.,.25),vec2(.125,.17)),f*1.35,aa);for(int i=0;i<2;i++){float x=float(i)*2.-1.;put(o,length(b-vec2(x*.17,.085))-.095,f*.95,aa);put(o,length(b-vec2(x*.17,.085))-.050,f*1.4,aa);}put(o,length(b-vec2(0.,.60))-.180,f*(.85+.5*smoothstep(.45,.8,b.y)),aa);put(o,el(b-vec2(0.,.545),vec2(.085,.065)),f*1.5,aa);put(o,el(b-vec2(0.,.575),vec2(.030,.020)),vec3(.05),aa);put(o,length(vec2(abs(b.x)-.068,b.y-.635))-.019,vec3(.04),aa);put(o,rb(b-vec2(0.,.435),vec2(.10,.030),.02),vec3(.50,.09,.08),aa);
  vec2 q=m-vec2(w*.10,.22);float a=atan(q.y,q.x)+q.x*3.;put(o,length(q)-.17,mix(vec3(.62,.54,.40),pick(r2,vec3(.50,.10,.08),vec3(.08,.27,.42),vec3(.58,.38,.08),vec3(.12,.34,.22),vec3(.44,.18,.34)),step(0.,sin(a*3.)))*(1.15-1.6*length(q-vec2(-.05,.06))),aa);
  vec2 c=m-vec2(w*.66,.05);put(o,rb(c-vec2(-.11,.115),vec2(.105),.02),vec3(.10,.27,.36),aa);put(o,rb(c-vec2(.115,.115),vec2(.105),.02),vec3(.54,.36,.10),aa);put(o,rb(c-vec2(.0,.33),vec2(.105),.02),vec3(.46,.11,.08),aa);put(o,max(abs(c.x)-(.62-c.y)*.62,.44-c.y),vec3(.12,.30,.20),aa);}
 else if(kind==5){ // café: a small round table with a cloth, a pot and cups, two chairs
  vec2 q=m;for(int i=0;i<2;i++){float x=float(i)*2.-1.;vec2 c=q-vec2(x*w*.62,.30);put(o,max(abs(rb(c-vec2(0.,.22),vec2(.17,.30),.12))-.018,-c.y-.1),vec3(.26,.13,.06),aa);put(o,rb(c-vec2(0.,.05),vec2(.19,.022),.01),vec3(.34,.10,.07),aa);}
  put(o,max(abs(q.x)-(.40-.10*q.y+.012*sin(q.x*42.)),abs(q.y-.24)-.26),mix(vec3(.62,.54,.42),pick(r1,vec3(.44,.10,.08),vec3(.10,.24,.34),vec3(.12,.30,.22),vec3(.52,.36,.14),vec3(.44,.10,.08)),step(.5,fract(q.x*6.))*.75)*(.6+.8*q.y),aa);put(o,el(q-vec2(0.,.50),vec2(.38,.035)),vec3(.70,.62,.50),aa);
  vec2 t=q-vec2(-.03,.60);put(o,el(t,vec2(.10,.082)),vec3(.16,.32,.34)*(1.2-3.*length(t-vec2(-.03,.03))),aa);put(o,rb(t-vec2(.115,.015),vec2(.030,.012),.01),vec3(.14,.28,.30),aa);put(o,length(t-vec2(0.,.092))-.018,vec3(.50,.34,.12),aa);for(int i=0;i<2;i++)put(o,rb(q-vec2((float(i)*2.-1.)*.24,.555),vec2(.042,.035),.018),vec3(.72,.64,.52),aa);
  vec2 l=q-vec2(0.,1.45);gw+=lc*(smoothstep(aa,-aa,max(abs(l.x)-.24+l.y*.9,abs(l.y-.02)-.09))*1.7+exp(-length(l+vec2(0.,.12))*4.5)*.7);}
 else{ // lamps: standing, table and hanging lamps, all softly glowing
  for(int i=0;i<4;i++){float fi=float(i),z=fract(s*(23.+fi*5.));bool hang=i==3;vec2 q=m-vec2((fi-1.5)*w*.56,hang?1.30:.55+.48*z);vec3 sc=mix(lc,pick(z,vec3(1.,.50,.22),vec3(1.,.78,.44),vec3(.90,.86,.62),vec3(.62,.88,.66),vec3(1.,.62,.44)),.6);float d=z<.6?max(abs(q.x)-.17+q.y*.62,abs(q.y)-.12):el(q,vec2(.15,.14));if(!hang){put(o,rb(q+vec2(0.,q.y>0.?0.:.0),vec2(.012,20.),.0)+max(q.y,0.)*9.,vec3(.42,.29,.11),aa);put(o,el(m-vec2((fi-1.5)*w*.56,.06),vec2(.12,.035)),vec3(.36,.24,.09),aa);}else put(o,rb(q-vec2(0.,1.),vec2(.007,1.),.0),vec3(.1),aa);float k=smoothstep(aa,-aa,d);o.a*=1.-k;gw+=sc*(k*(1.25+.5*smoothstep(.16,-.1,abs(q.x)))+exp(-max(d,0.)*5.5)*.34);}}
 put(o,rb(m-vec2(0.,.02),vec2(w*1.2,.045),.01),vec3(.22,.115,.055),aa);return o;}
void main(){vec3 wn=normalize(vN);vec3 toC=cameraPosition-vP;float dist=length(toC);vec3 V=toC/dist;if(dot(wn,V)<0.)wn=-wn;int st=int(vM.x+.5);float sd=vM.y,H=vM.z;vec3 col,em=vec3(0);float G=0.;vec3 rN=wn;
 vec3 pal;float r1=h1(vec2(sd,3.1)),r2=h1(vec2(sd,7.7)),r3=h1(vec2(sd,1.3)),r4=h1(vec2(sd,5.9));
 // real New York materials, a little richer than life: limestone, honey sandstone, red and brown brick, painted brick, dark metal
 if(st==1){pal=r1<.40?mix(vec3(.55,.46,.34),vec3(.66,.57,.43),r3):r1<.75?mix(vec3(.55,.37,.21),vec3(.62,.47,.30),r3):mix(vec3(.42,.42,.42),vec3(.52,.50,.47),r3);if(r2>.62)pal=mix(vec3(.50,.23,.14),vec3(.60,.34,.20),r1);}
 else if(st==2){pal=r1<.38?mix(vec3(.50,.145,.085),vec3(.60,.23,.13),r2):r1<.56?mix(vec3(.68,.52,.33),vec3(.76,.64,.46),r2):r1<.68?vec3(.80,.77,.70):r1<.8?mix(vec3(.40,.50,.47),vec3(.42,.48,.56),step(.5,r2)):mix(vec3(.40,.20,.13),vec3(.58,.34,.20),r2);}
 else if(st==3){pal=r1<.35?mix(vec3(.52,.45,.36),vec3(.60,.55,.47),r3):r1<.6?vec3(.20,.21,.23):r1<.8?vec3(.58,.42,.29):vec3(.50,.52,.55);}
 else if(st==4){pal=r1<.6?mix(vec3(.47,.13,.08),vec3(.60,.25,.15),r2):pick(r2,vec3(.78,.70,.55),vec3(.45,.54,.47),vec3(.46,.55,.63),vec3(.80,.77,.70),vec3(.76,.55,.34));}
 else if(st==5){pal=r1<.4?vec3(.55,.46,.36):r1<.6?vec3(.24,.26,.30):r1<.75?vec3(.60,.56,.50):vec3(.56,.30,.20);}
 else if(st==6)pal=vec3(.50,.54,.58);else pal=vec3(.30,.35,.40);
 float big=vn(vP.xz*.07+vP.y*.05)*.5+vn(vec2(vF.x*.6,vF.y*.12))*.5,rim=0.;
 if(vM.w>.5&&vM.w<1.5){float n=vn(vP.xz*1.7)*.4+vn(vP.xz*.22)*.6;vec3 rc=r3<.4?vec3(.27,.26,.25):r3<.7?vec3(.42,.39,.35):r3<.88?vec3(.21,.21,.23):vec3(.46,.24,.17);if(wn.y<.93&&H>150.)rc=mix(vec3(.18,.46,.37),vec3(.32,.58,.46),n);else if(wn.y<.93)rc=vec3(.30,.27,.26);col=rc*(.75+.5*n);}
 else if(vM.w>1.5){vec3 tc=st==2||st==4?mix(pal*1.12,vec3(.74,.67,.54),step(.45,r3)):st==1?pal*1.10:vec3(.38,.39,.41);if(st==4&&r3>.8)tc=vec3(.20,.36,.30);col=tc*(.86+.3*big);if(wn.y<.1&&(st==1||st==2||st==4)){float d=fract(vF.x/.62);col*=1.-.34*smoothstep(.55,.6,d)*(1.-smoothstep(.95,1.,d))*(1.-smoothstep(40.,140.,dist));}rim=.5;}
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
  vec2 id=floor(q),f=q-id;vec2 fw=fwidth(vec2(u,v))/cell+1e-5;float lod=smoothstep(.22,.75,max(fw.x,fw.y));vec2 hs=vec2(ww,wh),c=vec2(.5,sill);
  bool blank=tiny||(v>H-1.6&&st!=0),old=st==1||st==2||st==4;
  vec3 Tn=normalize(cross(vec3(0,1,0),wn));vec3 vt=vec3(dot(V,Tn),V.y,max(dot(V,wn),.03)),stS=vec3(dot(uSun,Tn),uSun.y,dot(uSun,wn));
  // u may run either way along the wall; make the tangent follow it
  float ud=dot(vec3(dFdx(u),dFdy(u),0.),vec3(dFdx(dot(vP,Tn)),dFdy(dot(vP,Tn)),0.));if(ud<0.){vt.x=-vt.x;stS.x=-stS.x;}
  float win=blank?0.:bx(f,c,hs,fw);float cov=blank?0.:4.*ww*wh;
  vec2 sl=vt.xy/vt.z,off=clamp(-sl*dep/cell,-.9,.9);vec2 g=f+off;float gl=bx(g,c,hs,fw);
  float fr=0.;vec2 gp=(g-c+hs)/(2.*hs);
  if(!gf&&old){fr=1.-smoothstep(.0,.035+fw.y,abs(gp.y-.5)-.018);vec2 e=min(gp,1.-gp)*2.*hs*cell;fr=max(fr,1.-smoothstep(.05,.07+fw.x*cell.x,min(e.x,e.y)));if(st==2&&r3>.45)fr=max(fr,1.-smoothstep(.02,.035+fw.x*cell.x,abs(g.x-.5)*cell.x));}
  else if(gf||st==5||st==3){vec2 e=min(gp,1.-gp)*2.*hs*cell;fr=1.-smoothstep(.05,.07+fw.x*cell.x,min(e.x,e.y));if(gf)fr=max(fr,1.-smoothstep(.03,.05+fw.y,abs(gp.y-.78)*2.*hs.y*cell.y));}
  float near=1.-smoothstep(60.,260.,dist);vec3 wall=pal;
  bool isBrick=(st==2&&(r1<.38||r1>.8))||st==4||(st==1&&r2>.72)||(st==5&&r1>=.75);
  float tl=dot(isBrick?texture2D(tBrick,vec2(u,v)*.55).rgb:texture2D(tStone,vec2(u,v)*.35).rgb,vec3(.333));
  if(isBrick){wall*=mix(1.,tl*tl/.24,.75);if(dist<45.){vec2 bk=vec2(u/.22+.5*mod(floor(v/.075),2.),v/.075);float t=h1(floor(bk)+sd*31.);wall*=mix(vec3(1.),mix(vec3(.74,.78,.86),vec3(1.24,1.10,.96),t),.7*smoothstep(45.,18.,dist));}}
  else{wall*=mix(1.,tl*tl/.42,.35);if(st==1||st==2){vec2 bl=vec2(u/1.3+.5*mod(floor(v/.62),2.),v/.62);vec2 bf=abs(fract(bl)-.5);vec2 bw=fwidth(vec2(u/1.3,v/.62));float j=max(smoothstep(.485-bw.x,.5,bf.x),smoothstep(.47-bw.y,.5,bf.y));wall*=mix(1.,.90+.2*h1(floor(bl)+sd*9.),near)*(1.-.26*j*near);}}
  wall*=.84+.36*big;
  if(st==1||st==2){float bn=st==1?6.:99.;float band=smoothstep(.03+fw.y,.0,abs(f.y-.02)-.03)*(mod(id.y,bn)<.5||id.y<1.?1.:.35);wall*=1.-.20*band;}
  if(old&&!gf){float lintel=bx(f,c+vec2(0,wh+.045),vec2(ww+.03,.035),fw)+bx(f,c-vec2(0,wh+.035),vec2(ww+.035,.025),fw);vec3 trim=isBrick?vec3(.78,.71,.58):pal*1.18;wall=mix(wall,trim*(.88+.2*big),clamp(lintel,0.,1.)*.85*(1.-lod));wall*=1.-.38*bx(f,c-vec2(0,wh+.085),vec2(ww+.03,.028),fw)*(1.-lod);}
  if(st==3){float pier=1.-smoothstep(.10,.12+fw.x,min(f.x,1.-f.x));wall=mix(wall*.70,wall*1.12,pier);}
  if(st==0){float mul=1.-smoothstep(.02,.03+fw.x,min(f.x,1.-f.x));wall=mix(vec3(.12,.15,.18),vec3(.48,.50,.53),mul*(r2>.5?1.:.35));}
  if(st==6)wall*=.85+.25*sin(u*.9+v*.11+sin(v*.07)*2.);
  vec2 wid=id+floor(sd*977.);float hr=h3(vec3(wid,sd)),hr2=h3(vec3(wid.yx,sd+2.)),hr3=h1(wid*1.7+sd*3.3);
  // painted wooden shop fronts in strong colours
  float shopId=floor(id.x/2.)+floor(sd*331.),sh1=h1(vec2(shopId,2.7)),sh2=h1(vec2(shopId,8.1));vec3 paint=pick(sh1,vec3(.035,.20,.17),vec3(.05,.10,.26),vec3(.38,.055,.06),vec3(.17,.075,.035),vec3(.05,.155,.07));if(sh2>.8)paint=vec3(.62,.55,.43);
  if(gf&&!tiny&&old){float base=smoothstep(.62,.55,v);vec2 pf=abs(vec2(fract(u/cell.x*3.)-.5,(v-.3)/.6));float panel=smoothstep(.40,.36,pf.x)*smoothstep(.40,.34,pf.y)*base;vec3 pw=paint*(.9+.25*big)*(1.-.35*panel);wall=mix(wall,pw,st==1&&r4<.5?0.:1.);wall=mix(wall,wall*1.9+.02,smoothstep(.05,.02,abs(v-.64))*near*.6);}
  vec3 tint=st==0?mix(vec3(.08,.17,.23),vec3(.14,.25,.29),r1):vec3(.06,.08,.10);if(st==0&&r3>.7)tint=mix(vec3(.09,.10,.12),vec3(.24,.22,.18),r2);
  // --- what you see through the glass
  vec3 wc1=pick(hr2,vec3(.70,.62,.50),vec3(.55,.66,.62),vec3(.74,.52,.42),vec3(.60,.62,.70),vec3(.72,.68,.60)),rc=wc1;vec3 lc=hr3<.62?uWarm:hr3<.80?vec3(1.,.82,.58):hr3<.93?vec3(1.,.62,.40):vec3(.70,.84,1.);if(st==0||st==3||st==5)lc=mix(lc,vec3(1.,.86,.62),step(.35,hr2));if(gf)lc=sh2<.6?vec3(1.,.74,.42):sh2<.8?vec3(1.,.84,.62):vec3(1.,.60,.40);
  float fl=h1(vec2(id.y+sd*57.,sd*3.7)),lit=step(1.-uLit*(st==0||st==3||st==5?mix(.25,1.75,smoothstep(.35,.65,fl)):.85),hr);if(gf)lit=step(.03,h1(vec2(shopId,4.4)));
  lit=gf?lit:mix(lit,uLit*.8,lod);vec3 day=vec3(0),glowIn=vec3(0);float cover=0.,pool=.55;vec3 cc=vec3(0);bool detail=dist<95.&&uRoom>.5;
  if(detail){vec3 rd=vec3(-vt.x,-vt.y,-vt.z);float rdp=gf?6.5:4.6;vec3 ro=vec3(clamp(g.x,0.,1.)*cell.x,clamp(g.y,0.,1.)*cell.y,0.);vec3 inv=1./(rd+vec3(1e-4));vec3 b0=(vec3(0.,0.,-rdp)-ro)*inv,b1=(vec3(cell,0.)-ro)*inv;vec3 bm=max(b0,b1);float tt=min(min(bm.x,bm.y),bm.z);vec3 hp=ro+rd*tt;bool flat_=bm.y<bm.x&&bm.y<bm.z,back=!flat_&&bm.z<bm.x;
   vec2 w0=(g-c)*cell,hw=hs*cell;
   if(flat_){if(rd.y>0.)rc=vec3(.80,.76,.68);else rc=vec3(.40,.24,.13)*(.8+.3*step(.5,fract(hp.x*2.5)));}
   if(!gf){
    if(back){float art=step(abs(hp.x-cell.x*(.3+.4*hr)),.42)*step(abs(hp.y-1.75),.33);rc=mix(rc,vec3(h1(wid+3.),h1(wid+5.),h1(wid+9.))*.6+.12,art);float sh=step(hp.y,1.9)*step(cell.x*.55,hp.x)*step(.45,hr2);vec2 bq=vec2(hp.x*9.,hp.y*2.6);rc=mix(rc,mix(vec3(.24,.13,.07),pick(h1(floor(bq)+wid),vec3(.6,.15,.1),vec3(.1,.3,.35),vec3(.75,.55,.2),vec3(.2,.25,.45),vec3(.65,.6,.5)),step(.14,fract(bq.y))*step(.15,h1(floor(bq)+3.))),sh);}
    vec3 lp=vec3(cell.x*(.25+.5*h1(wid+6.6)),1.55,-2.2);pool=.22+1.25*exp(-length(hp-lp)*.85);
    // one small story per window: a lamp, a person, a plant, a cat, a television
    float who=h1(wid*2.3+sd*7.);
    if(who<.30){vec2 m=w0-sl*1.3;m.x-=(hr-.5)*hw.x;m.y+=hw.y;float shd=step(abs(m.x),.20+(.95-m.y)*.28)*step(abs(m.y-.82),.14);glowIn=lc*(shd*3.6+exp(-length(m-vec2(0.,.8))*3.4)*.8);rc=mix(rc,vec3(.1),step(abs(m.x),.02)*step(m.y,.7));}
    else if(who<.42){vec2 m=w0-sl*1.0;m.x-=(hr-.5)*hw.x*.9+sin(uTime*.35+hr*40.)*.12;m.y+=hw.y;float b=min(length((m-vec2(0.,1.12))*vec2(1.,.86))-.125,max(length((m-vec2(0.,.42))*vec2(1.,.55))-.27,-m.y-1.));float k=smoothstep(.02,-.01,b);rc=mix(rc,pick(hr2,vec3(.30,.07,.05),vec3(.05,.14,.22),vec3(.28,.18,.05),vec3(.10,.17,.09),vec3(.18,.09,.18)),k);pool=mix(pool,.55,k);}
    else if(who>.90){pool=.28;lc=vec3(.42,.62,1.)*(.65+.55*vn(vec2(uTime*2.2+hr*90.,hr2*9.)));lit=max(lit,step(.35,hr)*step(.3,uNight));}
    if(who>.42&&who<.72&&vt.z>.12){vec2 m=w0-sl*.16;m.x-=(hr-.5)*hw.x*1.1;m.y+=hw.y;vec2 l=m-vec2(0.,.40);float an=atan(l.y,l.x),lf=length(l*vec2(1.,.9))-(.17+.08*sin(an*7.+hr*30.)+.03*sin(an*13.));float k=smoothstep(.02,-.01,lf),pt=step(abs(m.x),.11-(.0-m.y)*-.02)*step(m.y,.21)*step(0.,m.y);day=mix(day,mix(vec3(.10,.30,.07),vec3(.26,.46,.12),.5+.5*sin(an*7.+hr*30.)),k);cover=max(cover,k);day=mix(day,vec3(.62,.25,.12),pt);cover=max(cover,pt);if(who>.62){float fl=k*step(.62,h1(floor(l*14.)+wid));day=mix(day,hr2<.5?vec3(.85,.16,.28):vec3(.92,.62,.12),fl);}}
    else if(who>=.72&&who<.76){vec2 m=w0-sl*.12;m.x-=(hr-.5)*hw.x;m.y+=hw.y;float ct=min(length((m-vec2(0.,.15))*vec2(.62,1.))-.14,length(m-vec2(.17,.33))-.085);ct=min(ct,max(abs(abs(m.x-.17)-.05)-.028+(m.y-.40)*.5,abs(m.y-.41)-.035));float k=smoothstep(.015,-.01,ct);vec3 fur=pick(hr2,vec3(.70,.36,.12),vec3(.07,.07,.08),vec3(.80,.76,.70),vec3(.40,.38,.38),vec3(.52,.36,.22));day=mix(day,fur,k);cover=max(cover,k);}
    // curtains
    float cw1=hw.x*(.20+.34*h1(wid+2.2))*step(.42,h1(wid+8.8));vec2 c0=w0-sl*.07;float hang=abs(c0.x)+.10*hw.x*(1.-c0.y/hw.y)*step(.6,hr3);float k=smoothstep(hw.x-cw1-.012,hw.x-cw1+.012,hang)*(1.-cover);cc=pick(h1(wid+4.1),vec3(.80,.74,.62),vec3(.72,.30,.22),vec3(.34,.50,.42),vec3(.80,.60,.24),vec3(.40,.46,.66))*(.70+.30*sin(c0.x*42.+sin(c0.y*3.+hr*9.)*1.3));day=mix(day,cc,k*step(.001,cw1));cover=max(cover,k*step(.001,cw1));}
   else{ // shops: shelves of colourful goods, hanging lamps, now and then a customer
    // kinds of shop: bakery, books, flowers, clothes, toys, small restaurant
    vec2 gq=back?hp.xy:hp.zy;int kind=int(fract(h1(vec2(shopId,5.5))*7.13+shopId*.382)*6.99);vec3 wl=pick(fract(sh2*3.7),vec3(.30,.17,.09),vec3(.36,.25,.15),vec3(.09,.18,.15),vec3(.25,.115,.075),vec3(.13,.15,.20)),shelf=vec3(.16,.075,.03);
    if(!flat_){rc=wl;float up=step(gq.y,2.95);
     // calm back wall: dark panelling below, two boards with big soft shapes above
     float bx1=gq.x*2.1,row=floor((gq.y-1.15)/.72),py=fract((gq.y-1.15)/.72);vec2 bi=vec2(floor(bx1+row*.37),row);float z=h1(bi+shopId),ht=.30+.38*h1(bi+4.),ob=smoothstep(.05,-.05,max(abs(fract(bx1+row*.37)-.5)-.20-.14*z,py-ht))*step(.2,h1(bi+9.));vec3 oc=mix(wl*1.7,pick(z,vec3(.42,.16,.09),vec3(.14,.26,.28),vec3(.50,.36,.16),vec3(.20,.30,.16),vec3(.52,.44,.32)),.5);rc=mix(rc,oc,ob*.7*step(0.,row)*step(row,1.));rc=mix(rc,shelf*1.6,smoothstep(.10,.06,py)*step(0.,row)*step(row,2.));rc=mix(rc,shelf*(1.1+.5*step(.06,abs(fract(gq.x*1.4)-.5))),step(gq.y,1.05));rc*=.75+.35*smoothstep(0.,2.8,gq.y);}
    rc=mix(rc,wl,.6*smoothstep(12.,42.,dist));vec3 good=vec3(.3,.12,.08);
    {vec2 dm=w0-sl*.62;dm.y+=hw.y-.02;float aa=.004+dist*.0016;float ds=clamp(hw.x*.92,.8,1.6);vec4 dv=show(kind,dm/ds,hw.x*.92/ds,h1(vec2(shopId,id.x+3.3)),aa/ds,lc,glowIn);float far=smoothstep(26.,60.,dist)*.6;day=mix(dv.rgb*1.5,wl*1.5,far);cover=dv.a;}
    float wx=u-sl.x*(2.2+dep);float lx=(fract(wx/1.5)-.5)*1.5,ly=v-sl.y*(2.2+dep)-3.05;float bl=length(vec2(lx,ly*1.1));glowIn+=lc*(smoothstep(.17,.13,bl)*3.2+exp(-bl*4.2)*.55);pool=.38+.75*exp(-abs(hp.y-2.2)*.7)*exp(hp.z*.12);
    if(h1(wid+12.3)>.72){vec2 m=vec2(u-(id.x+.3+.4*hr)*cell.x-sl.x*1.6-sin(uTime*.25+hr*50.)*.35,v-sl.y*1.6);float b=min(length((m-vec2(0.,1.62))*vec2(1.,.88))-.125,length((m-vec2(0.,1.0))*vec2(1.,.46))-.24);float k=smoothstep(.02,-.01,b);rc=mix(rc,mix(good,vec3(.10,.09,.12),.6)*.5,k);}
   }}
  else{rc=wc1*.8;pool=.45+.5*hr2;if(gf){ // cheap version: a warm wall with two boards, a dark ledge and round lamps
    rc=pick(fract(sh2*3.7),vec3(.30,.17,.09),vec3(.36,.25,.15),vec3(.09,.18,.15),vec3(.25,.115,.075),vec3(.13,.15,.20))*(.75+.5*gp.y);float bd=smoothstep(.02,.012,abs(gp.y-.42))+smoothstep(.02,.012,abs(gp.y-.62));rc=mix(rc,vec3(.22,.115,.055),max(bd,smoothstep(.20,.17,gp.y))*(1.-lod));pool=.55+.5*gp.y;float lx=(fract(u/1.5)-.5)*1.5;glowIn=lc*(1.-lod)*exp(-length(vec2(lx,(gp.y-.80)*cell.y*.6))*6.)*1.1;}}
  float bl=h3(vec3(wid,sd+5.)),bh=bl<.62?0.:(bl-.62)*1.9;float blind=gf?0.:smoothstep(-.01,.01+fw.y,gp.y-(1.-bh));vec3 bc=mix(vec3(.74,.68,.56),vec3(.52,.55,.56),hr2);if(st!=0&&detail)bc*=.82+.18*step(.35,fract(gp.y*22.));
  cover=max(cover,blind);day=mix(day,bc,blind);
  vec3 inside=mix(rc*.10,day*.42,cover);vec3 e=(mix(lc*rc*pool*1.5,lc*day*.62,cover)+glowIn*(1.-cover))*lit*(gf?.95:1.)*(.65+.7*hr2);
  float fres=pow(1.-clamp(vt.z,0.,1.),4.);vec3 gcol=mix(tint,inside,st==0?.40:.75);
  float sh=1.;if(stS.z>.05){vec2 so=(stS.xy/stS.z)*dep/cell;sh=bx(g+so,c,hs,fw+.01);}
  vec3 fcol=gf&&old?paint*1.5:st==1?vec3(.20,.17,.14):st==2||st==4?(r3<.4?vec3(.78,.75,.68):r3<.7?vec3(.06,.13,.11):vec3(.12,.10,.09)):vec3(.14,.14,.15);
  vec3 wc=mix(wall*.55,mix(gcol,fcol,fr*(1.-lod)),gl);
  G=win*gl*(1.-fr*(1.-lod));G=mix(G,cov*.92,lod);col=mix(mix(wall,wc,win),mix(wall,gcol,cov),lod);
  em=e*mix(win*gl*(1.-fr),cov*(gf?.8:1.),lod)*(uNight*(gf?1.05:1.05)+(gf?.36:.02))*(1.-fres*.6);
  // soft dark line at the top of every opening
  col*=1.-.42*win*(1.-gl)*(1.-lod);
  vec2 wv=(vec2(hr,hr2)-.5)*(st==0?.012:.03)+(vec2(vn(vec2(u,v)*.9+sd*50.),vn(vec2(v,u)*.9+sd*90.))-.5)*(st==0?.02:.035);rN=normalize(wn+(Tn*wv.x+vec3(0,1,0)*wv.y)*(1.-lod*.7));
  if(gf&&!blank&&old){float sg=bx(f,vec2(.5,.905),vec2(.47,.055),fw),ed=sg-bx(f,vec2(.5,.905),vec2(.455,.046),fw);col=mix(col,mix(paint*1.25+.01,vec3(.72,.52,.20),clamp(ed,0.,1.)),sg*(1.-lod));}
  // cornice: a pale stone lip that catches the sun, with a deep shadow under it
  if(old&&!gf&&H>7.){float t=H-v;vec3 cs=isBrick?(r4<.6?vec3(.78,.70,.55):r4<.8?vec3(.22,.38,.31):vec3(.40,.20,.13)):pal*1.15;float cz=1.-smoothstep(1.28,1.34+fw.y*fh,t);float de=step(.45,fract(u/.5))*step(abs(t-.95),.17)*(1.-lod);col=mix(col,cs*(.9+.25*big)*(1.-.45*de),cz);rim=cz*smoothstep(.42,.36,t);col*=1.-.5*smoothstep(1.32,1.36,t)*(1.-smoothstep(1.5,2.0,t));}
 }
 vec2 lt=cityLit(vP+wn*1.1);vec3 ln=normalize(wn+vec3(0,rim*1.1,0));float nl=max(dot(ln,uSun),0.),s=lt.x*dynSun(vP+wn*.05),o=skyOpen(vP),hy=max(vP.y-.15,0.),foot=1.-.40*exp(-hy*1.7)-.14*exp(-hy*.35);
 vec3 c=col*(uSunC*nl*s+(amb(ln)*o*(1.-.42*uNight*smoothstep(4.,40.,vP.y))+bounce(wn,lt.y))*foot+lampLight(vP+wn*.5)*1.2+(vM.w<.5?uShop*.10*exp(-hy*.28):vec3(0.)))*(1.-G*.55)+em;
 if(G>.01){vec3 r=reflect(-V,rN);float F=mix(st==0?.46:vM.w<.5&&vP.y<5.?.13:.26,1.,pow(1.-max(dot(V,rN),0.),5.));vec3 sk=skyT(r,1.);
  // the street reflects the other side of the street, not the sky, when you look at low windows
  float hid=vM.w<.5?smoothstep(30.,3.,vP.y+r.y*34.)*(1.-o*.4):0.;sk=mix(sk,amb(vec3(r.x,0.,r.z))*.26+bounce(-r,lt.y)*.8,clamp(hid,0.,.9));sk+=uSunC*1.8*smoothstep(.9985,.9998,dot(r,uSunD))*s;c+=sk*F*G;}
 oC=outo(c,vP);}`});}
export function chunkMesh(buf,o,c,mat){const v=c.v,i16=(n)=>{const a=new Int16Array(buf,o,n);o+=n*2;return a;},u16=n=>{const a=new Uint16Array(buf,o,n);o+=n*2;return a;};
  const d=i16(v*3),u=u16(v),w=u16(v),h=u16(v);if(o&3)o+=0;
  const di=new Int32Array(buf.slice(o,o+c.i*4));o+=c.i*4;const s=new Uint8Array(buf,o,v);o+=v;const sd=new Uint8Array(buf,o,v);o+=v;const n=new Int8Array(buf,o,v*3);o+=v*3;o+=(4-(o&3))&3;
  const P=new Int16Array(v*4),N=new Int8Array(v*4),M=new Uint8Array(v*4),Uu=new Uint16Array(v*2);let x=0,y=0,z=0;
  for(let i=0;i<v;i++){x=(x+d[i])<<16>>16;y=(y+d[v+i])<<16>>16;z=(z+d[2*v+i])<<16>>16;P[i*4]=x;P[i*4+1]=y;P[i*4+2]=z;P[i*4+3]=Math.min(32767,h[i]/2);N[i*4]=n[i];N[i*4+1]=n[v+i];N[i*4+2]=n[2*v+i];M[i*4]=s[i];M[i*4+1]=sd[i];Uu[i*2]=u[i];Uu[i*2+1]=w[i];}
  const I=v>65535?new Uint32Array(c.i):new Uint16Array(c.i);let a=0;for(let i=0;i<c.i;i++)I[i]=a+=di[i];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,4));g.setAttribute('aN',new THREE.BufferAttribute(N,4,true));g.setAttribute('aM',new THREE.BufferAttribute(M,4));g.setAttribute('aU',new THREE.BufferAttribute(Uu,2));g.setIndex(new THREE.BufferAttribute(I,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,c.y*25,0),Math.hypot(c.r,c.y/2)*50);const X=new THREE.Matrix4().makeScale(.02,.02,.02).setPosition(c.x,.15,c.z);return [pieces(g,mat,X,c.r>200?60:28),o];}
