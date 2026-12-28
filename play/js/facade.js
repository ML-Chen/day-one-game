// Buildings: real walls from NYC open data, windows painted by the shader. Port of game/lib/city.js to the light model in shade.js.
import * as THREE from 'three';import {U,HEAD} from './shade.js';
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
void main(){vec3 wn=normalize(vN);vec3 toC=cameraPosition-vP;float dist=length(toC);vec3 V=toC/dist;if(dot(wn,V)<0.)wn=-wn;int st=int(vM.x+.5);float sd=vM.y,H=vM.z;vec3 col,em=vec3(0);float G=0.;vec3 rN=wn;
 vec3 pal;float r1=h1(vec2(sd,3.1)),r2=h1(vec2(sd,7.7)),r3=h1(vec2(sd,1.3)),r4=h1(vec2(sd,5.9));
 // real New York materials, a little richer than life: limestone, honey sandstone, red and brown brick, painted brick, dark metal
 if(st==1){pal=r1<.45?mix(vec3(.72,.63,.49),vec3(.80,.72,.58),r3):r1<.75?mix(vec3(.70,.52,.33),vec3(.74,.60,.42),r3):mix(vec3(.60,.58,.55),vec3(.68,.64,.60),r3);if(r2>.72)pal=mix(vec3(.50,.23,.14),vec3(.60,.34,.20),r1);}
 else if(st==2){pal=r1<.38?mix(vec3(.50,.145,.085),vec3(.60,.23,.13),r2):r1<.56?mix(vec3(.68,.52,.33),vec3(.76,.64,.46),r2):r1<.68?vec3(.80,.77,.70):r1<.8?mix(vec3(.40,.50,.47),vec3(.42,.48,.56),step(.5,r2)):mix(vec3(.40,.20,.13),vec3(.58,.34,.20),r2);}
 else if(st==3){pal=r1<.35?mix(vec3(.70,.63,.52),vec3(.74,.70,.62),r3):r1<.6?vec3(.20,.21,.23):r1<.8?vec3(.58,.42,.29):vec3(.50,.52,.55);}
 else if(st==4){pal=r1<.6?mix(vec3(.47,.13,.08),vec3(.60,.25,.15),r2):pick(r2,vec3(.78,.70,.55),vec3(.45,.54,.47),vec3(.46,.55,.63),vec3(.80,.77,.70),vec3(.76,.55,.34));}
 else if(st==5){pal=r1<.4?vec3(.68,.60,.50):r1<.6?vec3(.30,.31,.34):r1<.75?vec3(.72,.69,.63):vec3(.56,.30,.20);}
 else if(st==6)pal=vec3(.64,.67,.70);else pal=vec3(.30,.35,.40);
 float big=vn(vP.xz*.07+vP.y*.05)*.5+vn(vec2(vF.x*.6,vF.y*.12))*.5,rim=0.;
 if(vM.w>.5&&vM.w<1.5){float n=vn(vP.xz*1.7)*.4+vn(vP.xz*.22)*.6;vec3 rc=r3<.4?vec3(.36,.34,.32):r3<.7?vec3(.62,.59,.54):r3<.88?vec3(.21,.21,.23):vec3(.46,.24,.17);if(wn.y<.93&&H>150.)rc=mix(vec3(.18,.46,.37),vec3(.32,.58,.46),n);else if(wn.y<.93)rc=vec3(.30,.27,.26);col=rc*(.75+.5*n);}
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
  vec2 id=floor(q),f=q-id;vec2 fw=fwidth(vec2(u,v))/cell+1e-5;float lod=smoothstep(.35,1.0,max(fw.x,fw.y));vec2 hs=vec2(ww,wh),c=vec2(.5,sill);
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
  float shopId=floor(id.x/2.)+floor(sd*331.),sh1=h1(vec2(shopId,2.7)),sh2=h1(vec2(shopId,8.1));vec3 paint=pick(sh1,vec3(.035,.20,.17),vec3(.05,.10,.26),vec3(.38,.055,.06),vec3(.55,.33,.06),vec3(.10,.26,.10));if(sh2>.8)paint=vec3(.70,.64,.52);
  if(gf&&!tiny&&old){float base=smoothstep(.62,.55,v);vec2 pf=abs(vec2(fract(u/cell.x*3.)-.5,(v-.3)/.6));float panel=smoothstep(.40,.36,pf.x)*smoothstep(.40,.34,pf.y)*base;vec3 pw=paint*(.9+.25*big)*(1.-.35*panel);wall=mix(wall,pw,st==1&&r4<.5?0.:1.);wall=mix(wall,wall*1.9+.02,smoothstep(.05,.02,abs(v-.64))*near*.6);}
  vec3 tint=st==0?mix(vec3(.08,.17,.23),vec3(.14,.25,.29),r1):vec3(.06,.08,.10);if(st==0&&r3>.7)tint=mix(vec3(.09,.10,.12),vec3(.24,.22,.18),r2);
  // --- what you see through the glass
  vec3 wc1=pick(hr2,vec3(.70,.62,.50),vec3(.55,.66,.62),vec3(.74,.52,.42),vec3(.60,.62,.70),vec3(.72,.68,.60)),rc=wc1;vec3 lc=hr3<.62?uWarm:hr3<.80?vec3(1.,.82,.58):hr3<.9?vec3(1.,.62,.44):vec3(.80,.90,1.);if(st==0||st==3||st==5)lc=mix(lc,vec3(.95,.93,.86),step(.45,hr2));if(gf)lc=sh2<.6?vec3(1.,.74,.42):sh2<.8?vec3(1.,.84,.62):vec3(1.,.60,.40);
  float lit=step(1.-uLit*(st==0?1.15:.85),hr);if(gf)lit=step(.03,h1(vec2(shopId,4.4)));
  vec3 day=vec3(0),glowIn=vec3(0);float cover=0.,pool=.55;vec3 cc=vec3(0);bool detail=dist<95.&&uRoom>.5;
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
    vec2 gq=back?hp.xy:hp.zy;vec2 gs=vec2(3.0+2.*sh1,2.3+sh2);vec2 gi=floor(gq*gs),g2=fract(gq*gs);float gh=h1(gi+shopId*3.1);vec3 A=pick(sh1,vec3(.62,.30,.10),vec3(.70,.12,.12),vec3(.16,.40,.24),vec3(.72,.50,.14),vec3(.20,.26,.52)),B=pick(fract(sh1*7.3),vec3(.80,.62,.36),vec3(.85,.80,.70),vec3(.80,.34,.42),vec3(.16,.42,.46),vec3(.66,.26,.12));vec3 good=mix(A,B,step(.5,gh));good*=good*(.8+.9*h1(gi+7.7))*1.3;
    float it=step(.10,g2.x)*step(g2.x,.90)*step(.10,g2.y)*step(g2.y,.55+.4*h1(gi+2.)),on=step(gq.y,2.9)*step(.14,h1(gi+wid));vec3 wl=pick(sh2,vec3(.34,.17,.08),vec3(.50,.36,.22),vec3(.10,.22,.20),vec3(.42,.24,.13),vec3(.36,.26,.24));if(!flat_)rc=mix(mix(wl,vec3(.20,.10,.05),step(g2.y,.10)*step(gq.y,2.9)),good,it*on);
    float wx=u-sl.x*(2.2+dep);float lx=(fract(wx/1.5)-.5)*1.5,ly=v-sl.y*(2.2+dep)-3.05;float bl=length(vec2(lx,ly*1.1));glowIn=lc*(smoothstep(.17,.13,bl)*3.2+exp(-bl*4.2)*.55);pool=.38+.75*exp(-abs(hp.y-2.2)*.7)*exp(hp.z*.12);
    if(h1(wid+12.3)>.72){vec2 m=vec2(u-(id.x+.3+.4*hr)*cell.x-sl.x*1.6-sin(uTime*.25+hr*50.)*.35,v-sl.y*1.6);float b=min(length((m-vec2(0.,1.62))*vec2(1.,.88))-.125,length((m-vec2(0.,1.0))*vec2(1.,.46))-.24);float k=smoothstep(.02,-.01,b);rc=mix(rc,mix(good,vec3(.10,.09,.12),.6)*.5,k);}
   }}
  else{rc=gf?mix(wc1,pick(sh1,vec3(.62,.36,.16),vec3(.66,.22,.18),vec3(.32,.46,.30),vec3(.72,.52,.22),vec3(.34,.38,.56)),.6)*(.55+.6*h1(wid+floor(gp*vec2(4.,3.)))):wc1*.8;pool=gf?.55+.35*gp.y:.45+.5*hr2;}
  float bl=h3(vec3(wid,sd+5.)),bh=bl<.62?0.:(bl-.62)*1.9;float blind=gf?0.:smoothstep(-.01,.01+fw.y,gp.y-(1.-bh));vec3 bc=mix(vec3(.74,.68,.56),vec3(.52,.55,.56),hr2);if(st!=0&&detail)bc*=.82+.18*step(.35,fract(gp.y*22.));
  cover=max(cover,blind);day=mix(day,bc,blind);
  vec3 inside=mix(rc*.10,day*.42,cover);vec3 e=(mix(lc*rc*pool*1.5,lc*day*.62,cover)+glowIn*(1.-cover))*lit*(gf?.95:1.)*(.65+.7*hr2);
  float fres=pow(1.-clamp(vt.z,0.,1.),4.);vec3 gcol=mix(tint,inside,st==0?.40:.75);
  float sh=1.;if(stS.z>.05){vec2 so=(stS.xy/stS.z)*dep/cell;sh=bx(g+so,c,hs,fw+.01);}
  vec3 fcol=gf&&old?paint*1.5:st==1?vec3(.20,.17,.14):st==2||st==4?(r3<.4?vec3(.78,.75,.68):r3<.7?vec3(.06,.13,.11):vec3(.12,.10,.09)):vec3(.14,.14,.15);
  vec3 wc=mix(wall*.55,mix(gcol,fcol,fr*(1.-lod)),gl);
  G=win*gl*(1.-fr*(1.-lod));G=mix(G,cov*.92,lod);col=mix(mix(wall,wc,win),mix(wall,gcol,cov),lod);
  em=e*mix(win*gl*(1.-fr),cov*(gf?.8:1.),lod)*(uNight*1.55+(gf?.30:.02))*(1.-fres*.6);
  // soft dark line at the top of every opening
  col*=1.-.42*win*(1.-gl)*(1.-lod);
  vec2 wv=(vec2(hr,hr2)-.5)*(st==0?.012:.03)+(vec2(vn(vec2(u,v)*.9+sd*50.),vn(vec2(v,u)*.9+sd*90.))-.5)*(st==0?.02:.035);rN=normalize(wn+(Tn*wv.x+vec3(0,1,0)*wv.y)*(1.-lod*.7));
  if(gf&&!blank&&old){float sg=bx(f,vec2(.5,.905),vec2(.47,.055),fw),ed=sg-bx(f,vec2(.5,.905),vec2(.455,.046),fw);col=mix(col,mix(paint*1.25+.01,vec3(.72,.52,.20),clamp(ed,0.,1.)),sg*(1.-lod));}
  // cornice: a pale stone lip that catches the sun, with a deep shadow under it
  if(old&&!gf&&H>7.){float t=H-v;vec3 cs=isBrick?(r4<.6?vec3(.78,.70,.55):r4<.8?vec3(.22,.38,.31):vec3(.40,.20,.13)):pal*1.15;float cz=1.-smoothstep(1.28,1.34+fw.y*fh,t);float de=step(.45,fract(u/.5))*step(abs(t-.95),.17)*(1.-lod);col=mix(col,cs*(.9+.25*big)*(1.-.45*de),cz);rim=cz*smoothstep(.42,.36,t);col*=1.-.5*smoothstep(1.32,1.36,t)*(1.-smoothstep(1.5,2.0,t));}
 }
 vec2 lt=cityLit(vP+wn*1.6);vec3 ln=normalize(wn+vec3(0,rim*1.1,0));float nl=max(dot(ln,uSun),0.),s=lt.x*dynSun(vP+wn*.05),o=skyOpen(vP),hy=max(vP.y-.15,0.),foot=1.-.40*exp(-hy*1.7)-.14*exp(-hy*.35);
 vec3 c=col*(uSunC*nl*s+(amb(ln)*o+bounce(wn,lt.y))*foot+lampLight(vP+wn*.5)*1.2+(vM.w<.5?uShop*.10*exp(-hy*.28):vec3(0.)))*(1.-G*.55)+em;
 if(G>.01){vec3 r=reflect(-V,rN);float F=mix(st==0?.46:.26,1.,pow(1.-max(dot(V,rN),0.),5.));vec3 sk=skyT(r,1.);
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
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,c.y*25,0),Math.hypot(c.r,c.y/2)*50);const m=new THREE.Mesh(g,mat);m.scale.setScalar(.02);m.position.set(c.x,.15,c.z);m.updateMatrixWorld();m.matrixAutoUpdate=false;return [m,o];}
