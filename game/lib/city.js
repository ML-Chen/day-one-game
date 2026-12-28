// Lower Manhattan from NYC Open Data. Origin = Fulton St & Broadway. +x east, +y up, -z north. Meters.
import {streetTrees} from '/lib/green.js';import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const TL=new THREE.TextureLoader();
const T=async(n,srgb)=>{const t=await TL.loadAsync(`/tex/${n}.jpg`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
export const cityU={uNight:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uDetail:{value:1},uWarm:{value:new THREE.Color(1,.72,.42)},uLit:{value:.35},uGlassTint:{value:1}};
export async function facadeMaterial(opts={}){
  const [brick,brickN,stone,stoneN]=await Promise.all([T('red_brick_03_diff',true),T('red_brick_03_nor'),T('plastered_wall_diff',true),T('plastered_wall_nor')]);
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:0,side:THREE.DoubleSide,...opts});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,cityU,{tBrick:{value:brick},tBrickN:{value:brickN},tStone:{value:stone},tStoneN:{value:stoneN}});
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
     attribute vec3 aUV;attribute vec4 aMeta;varying vec3 vF;flat varying vec4 vM;varying vec3 vWP;varying vec3 vWN;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     vF=aUV;vM=aMeta;vWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
     varying vec3 vF;flat varying vec4 vM;varying vec3 vWP;varying vec3 vWN;uniform float uNight,uDetail,uLit,uGlassTint;uniform vec3 uSun,uWarm;uniform sampler2D tBrick,tBrickN,tStone,tStoneN;
     float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
     float h3(vec3 p){return h1(p.xy+p.z*17.13);}
     float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
     float bx(vec2 p,vec2 c,vec2 hs,vec2 aa){vec2 d=hs-abs(p-c);vec2 e=clamp(d/max(aa,vec2(1e-4))+.5,0.,1.);return e.x*e.y;}
     vec3 gEmis;float gRough,gMetal;vec3 gNTS;float gUseN;vec3 gT;`)
    .replace('#include <map_fragment>',`
     gEmis=vec3(0);gRough=.85;gMetal=0.;gUseN=0.;gNTS=vec3(0,0,1);
     vec3 wn=normalize(vWN);vec3 V=normalize(cameraPosition-vWP);float dist=length(cameraPosition-vWP);
     int st=int(vM.x+.5);float sd=vM.y,H=vM.z;vec3 col=vec3(.6);
     vec3 pal;float r1=h1(vec2(sd,3.1)),r2=h1(vec2(sd,7.7)),r3=h1(vec2(sd,1.3));
     if(st==1){pal=mix(vec3(.62,.56,.47),vec3(.70,.66,.58),r1);if(r2>.72)pal=mix(vec3(.45,.29,.2),vec3(.55,.40,.29),r1);}
     else if(st==2){pal=r1<.38?mix(vec3(.42,.17,.11),vec3(.50,.24,.16),r2):r1<.62?mix(vec3(.60,.52,.41),vec3(.68,.62,.52),r2):r1<.8?vec3(.72,.70,.66):mix(vec3(.38,.30,.24),vec3(.55,.42,.30),r2);}
     else if(st==3){pal=r1<.4?vec3(.66,.64,.60):r1<.7?vec3(.30,.30,.31):vec3(.52,.44,.36);}
     else if(st==4){pal=r1<.6?mix(vec3(.40,.15,.10),vec3(.52,.25,.17),r2):r1<.8?vec3(.62,.58,.52):vec3(.35,.36,.38);}
     else if(st==5){pal=r1<.5?vec3(.55,.52,.48):r1<.75?vec3(.33,.32,.33):vec3(.48,.34,.27);}
     else if(st==6)pal=vec3(.62,.64,.66);else pal=vec3(.30,.34,.38);
     float big=vn(vWP.xz*.07+vWP.y*.05)*.5+vn(vec2(vF.x*.6,vF.y*.12))*.5;
     bool isRoof=vF.z<-.5&&vF.z>-1.5,trim=vF.z<-1.5;
     if(isRoof){float n=vn(vWP.xz*1.7)*.4+vn(vWP.xz*.22)*.6;vec3 rc=r3<.45?vec3(.30,.29,.28):r3<.75?vec3(.52,.51,.49):vec3(.17,.17,.18);
       if(wn.y<.93&&H>150.)rc=mix(vec3(.22,.42,.36),vec3(.33,.52,.44),n);else if(wn.y<.93)rc=vec3(.28,.27,.27);
       col=rc*(.75+.5*n);gRough=.92;}
     else if(trim){vec3 tc=st==2||st==4?mix(pal*1.12,vec3(.62,.58,.5),step(.5,r3)):st==1?pal*1.08:vec3(.34,.35,.37);col=tc*(.82+.3*big);
       if(wn.y<.1){float d=fract(vF.x/.62);col*=mix(1.,.72,(st==1||st==2)?smoothstep(.55,.6,d)*(1.-smoothstep(.95,1.,d))*(1.-smoothstep(40.,140.,dist)):0.);}gRough=.8;}
     else{
       float w=max(vF.z,.1),fh,bay,ww,wh,sill,dep=.28;
       if(st==0){fh=4.;bay=1.55;ww=.475;wh=.47;sill=.5;dep=.05;}
       else if(st==1){fh=3.75;bay=2.3+.7*r2;ww=.26+.05*r1;wh=.29+.04*r3;sill=.52;}
       else if(st==2){fh=3.95;bay=1.9+.75*r2;ww=.32+.08*r1;wh=.34+.05*r3;sill=.52;}
       else if(st==3){fh=3.8;bay=1.6+.9*r3;ww=.36+.07*r2;wh=.30+.15*step(.4,r2);sill=.54;dep=.4;}
       else if(st==4){fh=3.2;bay=2.1+.5*r2;ww=.225;wh=.28;sill=.53;dep=.2;}
       else if(st==6){fh=3.3;bay=2.6;ww=.38;wh=.34;sill=.52;dep=.1;}
       else{fh=3.45;bay=2.7+.9*r2;ww=.36+.08*r1;wh=.38;sill=.52;dep=.18;}
       float gfh=st==4?3.6:4.9;bool gf=vF.y<gfh;
       float u=vF.x,v=vF.y;if(st==0||st==6)w=max(w,.01);
       float n=max(1.,floor(w/bay+.5)),cw=w/n;bool tiny=w<1.05&&st!=0&&st!=6;if((st==0||st==6)&&w<bay){cw=bay;n=1.;}
       vec2 cell=vec2(cw,fh);vec2 q=vec2(u/cw,(v-gfh)/fh);
       if(gf){cell=vec2(cw*(cw<2.4?2.:1.),gfh);q=vec2(u/cell.x,v/gfh);ww=.43;wh=.36;sill=.47;dep=.35;}
       vec2 id=floor(q),f=q-id;vec2 fw=fwidth(q)+1e-5;float lod=smoothstep(.35,1.0,max(fw.x,fw.y));
       vec2 hs=vec2(ww,wh),c=vec2(.5,sill);
       bool top=v>H-1.6&&st!=0;bool blank=tiny||top;
       // tangent frame
       vec3 Tn=normalize(cross(vec3(0,1,0),wn));vec3 Bn=cross(wn,Tn);gT=Tn;
       vec3 vt=vec3(dot(V,Tn),dot(V,Bn),max(dot(V,wn),.03)),stS=vec3(dot(uSun,Tn),dot(uSun,Bn),dot(uSun,wn));
       float win=blank?0.:bx(f,c,hs,fw);float cov=blank?0.:4.*ww*wh;
       // glass plane seen through reveal
       vec2 off=-(vt.xy/vt.z)*dep/cell;off=clamp(off,-.9,.9);vec2 g=f+off;float gl=bx(g,c,hs,fw*1.0);
       // frame & mullions on the glass plane
       float fr=0.;vec2 gp=(g-c+hs)/(2.*hs);
       if(!gf&&(st==1||st==2||st==4)){fr=1.-smoothstep(.0,.035+fw.y,abs(gp.y-.5)-.018);vec2 e=min(gp,1.-gp)*2.*hs*cell;fr=max(fr,1.-smoothstep(.05,.07+fw.x*cell.x,min(e.x,e.y)));}
       else if(gf||st==5||st==3){vec2 e=min(gp,1.-gp)*2.*hs*cell;fr=1.-smoothstep(.05,.07+fw.x*cell.x,min(e.x,e.y));if(gf)fr=max(fr,1.-smoothstep(.03,.05+fw.y,abs(gp.y-.78)*2.*hs.y*cell.y));}
       float near=1.-smoothstep(60.,260.,dist);
       // wall
       vec3 wall=pal;vec2 tuv=vec2(u,v);
       bool isBrick=(st==2&&(r1<.38||r1>.8))||st==4&&r1<.6||(st==1&&r2>.72)||(st==5&&r1>=.75);
       if(isBrick){vec3 t=texture2D(tBrick,tuv*.55).rgb;float l=dot(t,vec3(.333));wall*=mix(1.,l/.21,.75);gNTS=texture2D(tBrickN,tuv*.55).xyz*2.-1.;gUseN=near;}
       else {vec3 t=texture2D(tStone,tuv*.35).rgb;float l=dot(t,vec3(.333));wall*=mix(1.,l/.42,.35);gNTS=texture2D(tStoneN,tuv*.35).xyz*2.-1.;gUseN=near*.6;
         if(st==1||st==2){vec2 bl=vec2(u/1.3+.5*mod(floor(v/.62),2.),v/.62);vec2 bf=abs(fract(bl)-.5);vec2 bw=fwidth(bl);float j=max(smoothstep(.485-bw.x,.5,bf.x),smoothstep(.47-bw.y,.5,bf.y));wall*=1.-.22*j*near;}}
       wall*=.80+.42*big;wall*=1.-.25*smoothstep(3.,0.,v)*(1.-.4*big); // grime near the street
       // streaks under sills
       wall*=1.-.14*vn(vec2(u*3.,v*.25))*near;
       if(st==1||st==2){float bn=st==1?6.:99.;float band=smoothstep(.03+fw.y,.0,abs(f.y-.02)-.03)*(mod(id.y,bn)<.5||id.y<1.?1.:.35);wall*=1.-.18*band;
         float lintel=bx(f,c+vec2(0,wh+.045),vec2(ww+.03,.035),fw)+bx(f,c-vec2(0,wh+.035),vec2(ww+.035,.025),fw);if(!gf)wall=mix(wall,mix(pal,vec3(.70,.66,.58),.65)*(.85+.2*big),clamp(lintel,0.,1.)*.8*(1.-lod));}
       if(st==3){float pr=smoothstep(.0,.02,abs(f.x-.0)-.0);float pier=1.-smoothstep(.10,.12+fw.x,min(f.x,1.-f.x));wall=mix(wall*.72,wall*1.1,pier);}
       if(st==0){float mul=1.-smoothstep(.02,.03+fw.x,min(f.x,1.-f.x));wall=mix(vec3(.13,.15,.17),vec3(.45,.47,.5),mul*(r2>.5?1.:.35));}
       if(st==6){float wave=sin(u*.9+v*.11+sin(v*.07)*2.);wall*=.85+.25*wave;gMetal=.75;gRough=.32;}
       // glass
       vec2 wid=id+floor(sd*977.);float hr=h3(vec3(wid,sd));float hr2=h3(vec3(wid.yx,sd+2.));
       vec3 tint=st==0?mix(vec3(.10,.17,.22),vec3(.16,.24,.27),r1):vec3(.07,.085,.10);tint*=uGlassTint;
       if(st==0&&r3>.7)tint=mix(vec3(.09,.10,.11),vec3(.22,.24,.24),r2);
       // interior parallax room
       vec3 rd=vec3(-vt.x,-vt.y,-vt.z);vec2 rs=cell;float rdp=5.5;vec3 ro=vec3(clamp(g.x,0.,1.)*rs.x,clamp(g.y,0.,1.)*rs.y,0.);
       vec3 inv=1./(rd+vec3(1e-4));vec3 b0=(vec3(0.,0.,-rdp)-ro)*inv,b1=(vec3(rs,0.)-ro)*inv;vec3 bm=max(b0,b1);float tt=min(min(bm.x,bm.y),bm.z);vec3 hp=ro+rd*tt;
       vec3 rc=mix(vec3(.55,.50,.44),vec3(.62,.64,.66),hr2);float ceilL=0.;
       if(bm.y<bm.x&&bm.y<bm.z){if(rd.y>0.){rc*=.95;ceilL=step(.62,sin(hp.x*2.6)*sin(hp.z*1.7));}else rc*=vec3(.42,.36,.30);}
       else if(bm.z<bm.x){rc*=.8;float art=step(.4,fract(hp.x*.7+hr))*step(1.1,hp.y)*step(hp.y,2.1);rc=mix(rc,vec3(h1(wid+3.),h1(wid+5.),h1(wid+9.))*.5+.1,art*.6);float sh=step(hp.y,.95)*step(.35,h1(vec2(floor(hp.x*1.6),hr*9.)));rc*=1.-.65*sh;}
       if(gf){vec2 gq=bm.z<bm.x?hp.xy:hp.zy;vec2 gi=floor(gq*vec2(3.4,2.7));float gh=h1(gi+wid*3.1);vec3 good=gh<.3?vec3(.45,.22,.13):gh<.5?vec3(.62,.50,.33):gh<.66?vec3(.20,.30,.26):gh<.8?vec3(.62,.60,.55):gh<.9?vec3(.55,.34,.12):vec3(.18,.22,.33);good*=.7+.6*h1(gi+7.7);
         vec2 gf2=fract(gq*vec2(3.4,2.7));float it=step(.12,gf2.x)*step(gf2.x,.9)*step(.1,gf2.y)*step(gf2.y,.55+.4*h1(gi+2.));float on=step(gq.y,2.75)*step(.18,h1(gi+wid));vec3 wl=mix(vec3(.55,.46,.36),vec3(.60,.58,.53),hr2);
         if(!(bm.y<bm.x&&bm.y<bm.z))rc=mix(mix(wl,wl*.45,step(gf2.y,.1)*step(gq.y,2.8)),good,it*on);else rc*=.9;}
       rc*=exp(hp.z*.22);
       float lit=step(1.-uLit*(st==0?1.15:.8),hr);if(gf)lit=step(.18,hr);
       vec3 lc=mix(uWarm,vec3(.85,.93,1.),st==0||st==3?step(.45,hr2):step(.86,hr2));
       float bl=h3(vec3(wid,sd+5.));float bh=bl<.45?0.:(bl-.45)*1.3;float blind=gf?0.:smoothstep(-.01,.01+fw.y,gp.y-(1.-bh));vec3 bc=mix(vec3(.62,.59,.52),vec3(.45,.46,.47),hr2);
       vec3 inside=rc*(.10+.0*uNight);inside=mix(inside,bc*.30,blind*.8);
       vec3 em=lc*(rc*1.1+ceilL*2.4)*mix(1.,.5,blind)*lit*(gf?1.6:1.)*(.55+.9*hr2);
       float fres=pow(1.-clamp(vt.z,0.,1.),4.);
       vec3 gcol=mix(tint,inside,st==0?.35:.6);
       // sun shadow of the reveal on the glass plane
       float sh=1.;if(stS.z>.05){vec2 so=(stS.xy/stS.z)*dep/cell;sh=bx(g+so,c,hs,fw+.01);}
       vec3 reveal=wall*.62;vec3 wc=mix(reveal,mix(gcol,vec3(st==1||st==2||st==4?.30:.12)*mix(1.,1.6,r3),fr*(1.-lod)),gl);
       float G=win*gl*(1.-fr*(1.-lod));G=mix(G,cov*.92,lod);
       col=mix(wall,wc,win);vec3 avg=mix(wall,gcol,cov);col=mix(col,avg,lod);
       gRough=mix(gRough,st==0?.045:.09,G);gMetal=mix(gMetal,gf?.22:(st==0?.62:.42),G);gUseN*=1.-G;
       // brighten glass base color so the metal-like reflection keeps energy
       col=mix(col,mix(col,vec3(.52,.58,.62)*(st==0?1.:.7),gf?.2:(st==0?.62:.42)),G);
       gEmis+=em*mix(win*gl*(1.-fr),cov*uLit*.55,lod)*(uNight*1.5+(gf?.34:.015))*(1.-fres*.6);
       // wavy panes
       if(G>.3){vec2 wv=(vec2(hr,hr2)-.5)*(st==0?.012:.03)+(vec2(vn(vec2(u,v)*.9+sd*50.),vn(vec2(v,u)*.9+sd*90.))-.5)*(st==0?.02:.035);gNTS=vec3(wv*(1.-lod*.7),1.);gUseN=1.;}
       if(gf&&!blank){float sign=bx(f,vec2(.5,.905),vec2(.46,.055),fw);vec3 sc=.5+.5*cos(6.283*(h1(wid+1.)+vec3(0,.33,.67)));sc=mix(vec3(dot(sc,vec3(.33))),sc,.32)*.30;if(st!=0&&st!=3)col=mix(col,sc,sign*step(.35,hr2)*(1.-lod));}
     }
     diffuseColor.rgb=col*.78;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMetal;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     if(gUseN>.001){vec3 Tw=gT,Bw=cross(wn,Tw);vec3 nn=normalize(wn+(Tw*gNTS.x+Bw*gNTS.y)*gUseN);normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEmis;');
  };
  return m;
}
export async function loadCity(ctx,{night=0,lit=.35,cull=null,trees=true,noTrees=[]}={}){
  const {scene}=ctx;const g=new THREE.Group();g.name='city';scene.add(g);
  const J=await (await fetch('/data/city.json')).json(),buf=await (await fetch('/data/city.bin')).arrayBuffer(),gb=new Float32Array(await (await fetch('/data/ground.bin')).arrayBuffer());
  cityU.uNight.value=night;cityU.uLit.value=lit;if(ctx.sunDir)cityU.uSun.value.copy(ctx.sunDir);
  const n=J.n,F=(o,k)=>new Float32Array(buf,o*4,n*k),geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(F(0,3),3));geo.setAttribute('normal',new THREE.BufferAttribute(F(n*3,3),3));geo.setAttribute('aUV',new THREE.BufferAttribute(F(n*6,3),3));geo.setAttribute('aMeta',new THREE.BufferAttribute(F(n*9,4),4));
  const fm=await facadeMaterial();const city=new THREE.Mesh(geo,fm);city.castShadow=city.receiveShadow=true;city.frustumCulled=false;city.position.y=.15;g.add(city);
  // ground
  const sec=k=>gb.subarray(J.ground[k][0],J.ground[k][0]+J.ground[k][1]);
  const flat=async(k,y,tex,rep,tint)=>{const a=sec(k),c=a.length/2,p=new Float32Array(c*3),uv=new Float32Array(c*2),nn=new Float32Array(c*3);for(let i=0;i<c;i++){p[i*3]=a[i*2];p[i*3+1]=y;p[i*3+2]=a[i*2+1];nn[i*3+1]=1;uv[i*2]=a[i*2]/rep;uv[i*2+1]=-a[i*2+1]/rep;}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('normal',new THREE.BufferAttribute(nn,3));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    const m=typeof tex==='string'?await ctx.pbr(tex,1,{color:tint??0xffffff,metalness:0}):tex;const M=new THREE.Mesh(G,m);M.receiveShadow=true;M.name=k;g.add(M);return M;};
  g.userData.ground={road:await flat('road',0,'asphalt_02',7,0x8f9196),sett:await flat('sett',.012,'cobblestone_floor_08',3.2),ped:await flat('ped',.165,'cobblestone_floor_08',3.2),walk:await flat('walk',.15,sidewalkMat(),6),green:await flat('green',.17,new THREE.MeshStandardMaterial({color:0x4c6a2c,roughness:1}),4)};
  const strip=(k,y0,y1,mat)=>{const e=sec(k),c=e.length/4,p=[],nn=[];for(let i=0;i<c;i++){const [a,b,x,z]=e.subarray(i*4,i*4+4),l=Math.hypot(x-a,z-b)||1,nx=(z-b)/l,nz=-(x-a)/l;p.push(a,y0,b,x,y0,z,x,y1,z,a,y0,b,x,y1,z,a,y1,b);for(let q=0;q<6;q++)nn.push(nx,0,nz);}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));const M=new THREE.Mesh(G,mat);M.receiveShadow=true;g.add(M);};
  strip('curb',-.02,.15,new THREE.MeshStandardMaterial({color:0x8d8a85,roughness:.9,side:THREE.DoubleSide}));strip('shore',-3.5,.15,new THREE.MeshStandardMaterial({color:0x5f5a53,roughness:.95,side:THREE.DoubleSide}));
  {const a=sec('marks'),c=a.length/6,M=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xcfcdc4,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2}),c),m=new THREE.Matrix4(),x=new THREE.Vector3(),z=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
   for(let i=0;i<c;i++){const [px,pz,dx,dz,L,W]=a.subarray(i*6,i*6+6);x.set(dx*L,0,dz*L);z.set(-dz*W,0,dx*W);m.makeBasis(x,up,z).setPosition(px,.022,pz);M.setMatrixAt(i,m);}M.receiveShadow=true;M.frustumCulled=false;g.add(M);}
  // rooftop details
  const inst=(geo,mat,list,sy=1,filter)=>{const M=new THREE.InstancedMesh(geo,mat,list.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);list.forEach((t,i)=>{p.set(t[0],t[1]+.15,t[2]);q.setFromAxisAngle(Y,t[3]);s.setScalar(t[4]);m.compose(p,q,s);M.setMatrixAt(i,m);});M.castShadow=M.receiveShadow=true;M.frustumCulled=false;g.add(M);return M;};
  const std=(c,r=.8,k=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:k});
  const box=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z);
  {const legs=[];for(const x of[-1.15,1.15])for(const z of[-1.15,1.15])legs.push(box(.16,3,.16,x,0,z));for(const y of[1.2,2.75]){legs.push(box(2.5,.12,.12,0,y,1.15),box(2.5,.12,.12,0,y,-1.15),box(.12,.12,2.5,1.15,y,0),box(.12,.12,2.5,-1.15,y,0));}legs.push(box(3.3,.16,3.3,0,2.95,0));
   inst(mergeGeometries(legs),std(0x4a4540,.7,.3),J.items.tank);inst(new THREE.CylinderGeometry(1.75,1.85,3.7,24).translate(0,4.95,0),new THREE.MeshStandardMaterial({color:0x7a5a3e,roughness:.9}),J.items.tank);
   const h=[];for(const y of[3.5,4.3,5.1,5.9,6.6])h.push(new THREE.TorusGeometry(1.82,.025,4,24).rotateX(Math.PI/2).translate(0,y,0));inst(mergeGeometries(h),std(0x33302d,.6,.5),J.items.tank);inst(new THREE.ConeGeometry(2.05,1.25,24).translate(0,7.4,0),std(0x4d463f,.85),J.items.tank);}
  inst(mergeGeometries([box(2.6,1.3,1.7,0,.25,0),box(.15,.3,1.7,-1,0,0),box(.15,.3,1.7,1,0,0)]),std(0x9a9c9b,.55,.35),J.items.hvac);inst(mergeGeometries([new THREE.CylinderGeometry(.55,.55,.12,20).translate(.55,1.6,0),new THREE.CylinderGeometry(.55,.55,.12,20).translate(-.6,1.6,0),box(4.2,.45,.45,2.6,.25,.4)]),std(0x5c5e5f,.6,.4),J.items.hvac);
  inst(mergeGeometries([box(4.2,3.1,3.1),box(4.5,.18,3.4,0,3.1,0)]),std(0x8d857b,.9),J.items.bulk);inst(box(.95,2.05,.08,.7,0,1.56),std(0x4a5054,.6,.2),J.items.bulk);
  // trees
  if(trees){const a=sec('trees'),list=[];for(let i=0;i<a.length;i+=4)if(!noTrees.some(([x,z,r])=>Math.hypot(a[i]-x,a[i+1]-z)<r))list.push([a[i],0,a[i+1],a[i+3]*6.28,a[i+2]]);const tr=cityTrees(ctx,list,trees===true?{}:trees);g.add(tr);}
  // One World Trade Center: square base, chamfered into eight tall triangles, spire. 417 m roof, 541 m tip.
  g.add(oneWTC(fm));
  return g;
}
export function sidewalkMat(){const c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=1024;const x=c.getContext('2d'),y=b.getContext('2d');let s=4242;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  const n=4,q=1024/n;y.fillStyle='#999';y.fillRect(0,0,1024,1024);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=150+R()*26;x.fillStyle=`rgb(${v},${v-1},${v-5})`;x.fillRect(i*q,j*q,q,q);}
  for(let i=0;i<26000;i++){const v=R()<.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${.05+R()*.07})`;x.fillRect(R()*1024,R()*1024,1+R()*2,1+R()*2);}
  for(let i=0;i<26;i++){const r=30+R()*110,px=R()*1024,py=R()*1024,g=x.createRadialGradient(px,py,0,px,py,r);const d=R()<.6;g.addColorStop(0,d?'rgba(60,56,50,.16)':'rgba(220,218,210,.14)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r);}
  for(let i=0;i<70;i++){x.fillStyle='rgba(50,48,46,.5)';x.beginPath();x.arc(R()*1024,R()*1024,1.5+R()*2.6,0,7);x.fill();}
  for(const g of[x,y]){g.strokeStyle=g===x?'rgba(70,68,64,.75)':'#111';g.lineWidth=4;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*q,0);g.lineTo(i*q,1024);g.moveTo(0,i*q);g.lineTo(1024,i*q);g.stroke();}}
  const T=(k,srgb)=>{const t=new THREE.CanvasTexture(k);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};return new THREE.MeshStandardMaterial({map:T(c,true),bumpMap:T(b),bumpScale:2,roughness:.88,color:0xc4c2bd,onBeforeCompile:glitter(1)});}
// Mica flecks in New York sidewalks: tiny facets that flash when they line up with the sun or a street lamp
export function glitter(amt=1){return s=>{s.uniforms.uSun=cityU.uSun;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGw=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vGw;uniform vec3 uSun;vec3 gh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec3 glint(vec2 p,float c,vec3 H,vec3 V){vec2 i=floor(p/c),f=fract(p/c);vec3 r=gh(i+c*917.),t=gh(i+31.7);vec3 n=normalize(vec3((r.x-.5)*1.9,1.,(r.y-.5)*1.9));float a=pow(max(dot(n,H),0.),260.),d=length(f-.5-(t.xy-.5)*.6);float tw=step(.965,fract(r.z*7.+dot(V,vec3(3.1,1.7,2.3))*2.));return mix(vec3(1.,.93,.8),mix(vec3(.8,.92,1.),vec3(1.,.82,.92),t.x),.55)*(a*3.+tw*.55)*smoothstep(.26,.04,d);}`)
 .replace('#include <opaque_fragment>',`{vec3 V=normalize(cameraPosition-vGw);float D=length(cameraPosition-vGw);vec3 H=normalize(V+uSun);float px=max(D*.0016/max(V.y,.12),.007),l=log2(px/.007),k=floor(l),w=l-k;float c0=.007*exp2(k);vec3 g=glint(vGw.xz,c0*2.,H,V)*(1.-w)+glint(vGw.xz,c0*4.,H,V)*w;float lit=min(1.6,dot(reflectedLight.directDiffuse,vec3(.33))*5.);outgoingLight+=g*lit*${(3.4*amt).toFixed(2)}*smoothstep(60.,8.,D);}
#include <opaque_fragment>`);};}

export function leafTexture(seed=1,hue=[.25,.46,.62]){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');let s=seed*9301;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<1500;i++){const a=R()*6.283,r=Math.sqrt(R())*225,px=256+Math.cos(a)*r,py=256+Math.sin(a)*r*.9,l=8+R()*11;x.save();x.translate(px,py);x.rotate(R()*6.28);const lum=(hue[2]*(.6+R()*.6))*100;x.fillStyle=`hsl(${hue[0]*360+(R()-.5)*26},${hue[1]*100}%,${lum*.72}%)`;x.beginPath();x.ellipse(0,0,l*.62,l*.3,0,0,6.3);x.fill();x.restore();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
// Street trees now come from green.js. Pass {old:true} for the first, simpler version below.
export function cityTrees(ctx,list,opts={}){if(!opts.old&&!ctx.q?.oldTrees)try{return streetTrees(ctx,list,opts);}catch(e){console.warn('streetTrees failed, using the simple trees:',e.message);}return simpleTrees(ctx,list,opts);}
function simpleTrees(ctx,list,{hue=[.25,.46,.62]}={}){
  const g=new THREE.Group(),V=3,by=Array.from({length:V},()=>[]);list.forEach((t,i)=>by[i%V].push(t));
  for(let k=0;k<V;k++){let s=(k+3)*7919;const R=()=>(s=(s*16807)%2147483647)/2147483647;const cards=[],wood=[];
    const seg=(a,b,r0,r1)=>{const d=new THREE.Vector3().subVectors(b,a),L=d.length(),c=new THREE.CylinderGeometry(r1,r0,L,7,1,true).translate(0,L/2,0);c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));c.translate(a.x,a.y,a.z);wood.push(c);};
    const top=new THREE.Vector3((R()-.5)*.3,2.9,(R()-.5)*.3);seg(new THREE.Vector3(),top,.17,.12);
    const cl=[];for(let i=0;i<7;i++){const a=i/7*6.28+R(),e=new THREE.Vector3(Math.cos(a)*(1.5+R()*1.1),4.6+R()*2.2,Math.sin(a)*(1.5+R()*1.1));seg(top,e,.07,.025);cl.push(e);}cl.push(new THREE.Vector3(0,7.4,0),new THREE.Vector3(.3,5.8,.2));
    for(const c of cl)for(let i=0;i<15;i++){const p=new THREE.PlaneGeometry(1.15+R()*.6,1.15+R()*.6);p.rotateX(R()*3.14);p.rotateY(R()*6.28);const o=new THREE.Vector3((R()-.5)*2.5,(R()-.5)*1.9,(R()-.5)*2.5).add(c);p.translate(o.x,o.y,o.z);
      const nn=p.attributes.normal,pp=p.attributes.position;for(let j=0;j<nn.count;j++){const v=new THREE.Vector3(pp.getX(j),(pp.getY(j)-5.2)*1.25,pp.getZ(j)).normalize();nn.setXYZ(j,v.x,v.y*.85+.15,v.z);}cards.push(p);}
    const mk=(geo,mat,leaf)=>{const M=new THREE.InstancedMesh(geo,mat,by[k].length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);by[k].forEach((t,i)=>{q.setFromAxisAngle(Y,t[3]);m.compose(new THREE.Vector3(t[0],(t[1]||0)+.12,t[2]),q,new THREE.Vector3(t[4],t[4]*1.05,t[4]));M.setMatrixAt(i,m);});M.castShadow=true;M.receiveShadow=!leaf;M.frustumCulled=false;g.add(M);};
    const tx=leafTexture(k+1,hue);mk(mergeGeometries(cards),new THREE.MeshStandardMaterial({map:tx,alphaTest:.4,side:THREE.DoubleSide,roughness:.7,emissive:0x5c7a22,emissiveMap:tx,emissiveIntensity:.13}),true);mk(mergeGeometries(wood),new THREE.MeshStandardMaterial({color:0x4e4238,roughness:.95}));}
  return g;}
export function oneWTC(){const [cx,cz]=[-354,-244],s=31,y0=57,y1=417,rot=-.49;const g=new THREE.Group();g.position.set(cx,.15,cz);g.rotation.y=rot;
  const b=[[-s,-s],[s,-s],[s,s],[-s,s]],r=s*.98,t=[[0,-r],[r,0],[0,r],[-r,0]];const P=[],U=[];const V=(p,y)=>new THREE.Vector3(p[0],y,p[1]);
  const tri=(a,b,c)=>{const n=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a));const m=new THREE.Vector3().add(a).add(b).add(c).setY(0);if(n.dot(m)<0)[b,c]=[c,b];for(const v of[a,b,c]){P.push(v.x,v.y,v.z);}};
  for(let i=0;i<4;i++){const j=(i+1)%4;tri(V(b[i],y0),V(b[j],y0),V(t[i],y1));tri(V(t[i],y1),V(t[j],y1),V(b[j],y0));tri(V(t[0],y1),V(t[i],y1),V(t[j],y1));}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({color:0x8fa3b2,metalness:.85,roughness:.07});m.onBeforeCompile=q=>{q.uniforms.uNight=cityU.uNight;q.uniforms.uLit=cityU.uLit;q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;uniform float uNight,uLit;float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}')
   .replace('#include <map_fragment>',`float fl=vP.y/4.;float a=abs(vP.x)>abs(vP.z)?vP.z:vP.x;float wf=fwidth(fl),wa=fwidth(a/1.52);float l=1.-smoothstep(.06,.09+wf,min(fract(fl),1.-fract(fl)));l=mix(l,.12,smoothstep(.3,.9,wf));float k=1.-smoothstep(.02,.04+wa,min(fract(a/1.52),1.-fract(a/1.52)));k=mix(k,.05,smoothstep(.3,.9,wa));diffuseColor.rgb*=1.-.42*l-.25*k;`)
   .replace('#include <emissivemap_fragment>',`{vec2 id=vec2(floor(a/3.04),floor(fl));float hv=mix(step(1.-uLit,hh(id)),uLit*.6,smoothstep(.3,.9,wf));totalEmissiveRadiance+=vec3(1.,.86,.66)*hv*uNight*.9*(1.-l);}`)};
  const M=new THREE.Mesh(G,m);M.castShadow=M.receiveShadow=true;g.add(M);
  const st=(c,r,k)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:k});
  const base=new THREE.Mesh(new THREE.BoxGeometry(s*2,y0,s*2).translate(0,y0/2,0),st(0xa9b4ba,.25,.6));base.castShadow=true;g.add(base);
  const ring=new THREE.Mesh(new THREE.CylinderGeometry(19,19,4,40,1,true).translate(0,y1+6,0),st(0xcfd4d8,.4,.7));g.add(ring);const sp=new THREE.Mesh(new THREE.CylinderGeometry(.5,2.6,124,12).translate(0,y1+62,0),st(0xd7dbde,.35,.7));sp.castShadow=true;g.add(sp);
  for(let i=0;i<10;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(3.4-i*.24,.25,6,20).rotateX(Math.PI/2).translate(0,y1+14+i*10,0),st(0xc8cdd1,.4,.7));g.add(t);}
  return g;}
// Brooklyn Bridge between its two real tower positions
export function brooklynBridge(){const A=new THREE.Vector3(864,0,318),B=new THREE.Vector3(1227,0,678);/*tower centers*/const g=new THREE.Group();const d=new THREE.Vector3().subVectors(B,A),span=d.length();g.position.copy(A);g.rotation.y=-Math.atan2(d.z,d.x);
  const granite=new THREE.MeshStandardMaterial({color:0xa08c76,roughness:.92}),steel=new THREE.MeshStandardMaterial({color:0x8d8574,roughness:.7,metalness:.3}),cable=new THREE.MeshStandardMaterial({color:0xb9b2a4,roughness:.6,metalness:.4});
  TL.load('/tex/granite_tile_diff.jpg');
  const arch=(x,w,h0,h1,pt)=>{const p=new THREE.Path();p.moveTo(x-w,h0);p.lineTo(x-w,h1);p.quadraticCurveTo(x-w,h1+pt*.62,x,h1+pt);p.quadraticCurveTo(x+w,h1+pt*.62,x+w,h1);p.lineTo(x+w,h0);p.closePath();return p;};
  const tower=()=>{const t=new THREE.Group();const s=new THREE.Shape();s.moveTo(-13,0);s.lineTo(13,0);s.lineTo(13,79);s.lineTo(-13,79);s.closePath();s.holes.push(arch(-6,4.9,36,60,8),arch(6,4.9,36,60,8));const G=new THREE.ExtrudeGeometry(s,{depth:15,bevelEnabled:false}).translate(0,0,-7.5).rotateY(Math.PI/2);const m=new THREE.Mesh(G,granite);t.add(m);
    for(const[y,h,e]of[[79,2,1.2],[81,2.4,.4],[76.5,1,.7],[34,1.4,.5]]){const b=new THREE.Mesh(new THREE.BoxGeometry(15+e*2,h,26+e*2).translate(0,y+h/2,0),granite);t.add(b);}for(const z of[-12.2,0,12.2]){const b=new THREE.Mesh(new THREE.BoxGeometry(17.5,76,2.6).translate(0,38,z),granite);t.add(b);}const f=new THREE.Mesh(new THREE.BoxGeometry(20,8,32).translate(0,2,0),granite);t.add(f);return t;};
  const t1=tower(),t2=tower();t2.position.x=span;g.add(t1,t2);
  const deckY=x=>{const u=(x+280)/(span+560);return 27+13*Math.sin(Math.PI*Math.min(1,Math.max(0,u)))};const S=-284,E=span+284;
  const deck=[];for(let x=S;x<E;x+=6){const y=deckY(x+3);deck.push(new THREE.BoxGeometry(6.1,1,26).translate(x+3,y,0));for(const z of[-13,-4.5,4.5,13]){deck.push(new THREE.BoxGeometry(6.1,.35,.35).translate(x+3,y+4.6,z));deck.push(new THREE.BoxGeometry(.3,4.6,.3).translate(x,y+2.3,z));const dg=new THREE.BoxGeometry(7.5,.2,.2).rotateZ(.65).translate(x+3,y+2.3,z);deck.push(dg);}deck.push(new THREE.BoxGeometry(6.1,.3,5).translate(x+3,y+4.7,0));}
  g.add(new THREE.Mesh(mergeGeometries(deck),steel));
  const cy=x=>{if(x<0)return THREE.MathUtils.lerp(80,deckY(S)+1,Math.pow(-x/284,1))-14*Math.sin(Math.PI*Math.min(1,-x/284))*.6;if(x>span){const q=x-span;return THREE.MathUtils.lerp(80,deckY(E)+1,q/284)-14*Math.sin(Math.PI*Math.min(1,q/284))*.6;}const u=x/span*2-1;return 41+39*u*u;};
  const hang=[],rod=(a,b,r)=>{const d=new THREE.Vector3().subVectors(b,a),L=d.length();const c=new THREE.CylinderGeometry(r,r,L,5,1,true).translate(0,L/2,0);c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));c.translate(a.x,a.y,a.z);hang.push(c);};
  for(const z of[-12.5,-4.2,4.2,12.5]){const pts=[];for(let x=S;x<=E;x+=8)pts.push(new THREE.Vector3(x,cy(x),z));g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),220,.32,8),cable));
    for(let x=S+6;x<E;x+=6){const a=cy(x),b=deckY(x)+4;if(a>b+.4)rod(new THREE.Vector3(x,b,z),new THREE.Vector3(x,a,z),.055);}
    for(const T of[0,span])for(let k=1;k<=15;k++)for(const s of[-1,1]){const x=T+s*k*8;rod(new THREE.Vector3(T,79,z),new THREE.Vector3(x,deckY(x)+4,z),.05);}}
  g.add(new THREE.Mesh(mergeGeometries(hang),cable));g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});return g;}
