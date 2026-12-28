// The hair: up to 1300 locks. Every lock is a small chain of points with its own length, colour, curl, wetness and combed direction.
// All points live in the space of the head, so turning the chair costs nothing; the picture card draws the locks from two small textures.
import {THREE,V,clamp,lerp,ss,U,GL,rng,lin} from './common.js';
export const K=10,COLS=K+3;
// R curl radius (m), p climb per turn, stiff: how far from the root hair keeps its direction (m), w half width, seg: pieces along a lock
export const TYPES={
 straight:{R:0,p:.05,stiff:.032,w:.0088,seg:11,vol:1,n:860},fine:{R:0,p:.05,stiff:.022,w:.0066,seg:10,vol:.55,n:620},thick:{R:.0032,p:.085,stiff:.045,w:.0098,seg:13,vol:1.45,n:900},
 wavy:{R:.0068,p:.078,stiff:.040,w:.0090,seg:15,vol:1.25,n:820},curly:{R:.0088,p:.036,stiff:.060,w:.0066,seg:24,vol:1.5,n:700},coily:{R:.0060,p:.013,stiff:.55,w:.0105,seg:9,vol:.6,n:1050,puff:1},
 braids:{R:0,p:.05,stiff:.028,w:.0062,seg:18,vol:1.0,n:170,braid:1}};
const HV=`uniform highp sampler2D uP;uniform highp sampler2D uC;uniform mat4 uHead;uniform vec3 uHC;uniform float uK,uWid;varying vec3 vP,vN,vT,vCol;varying vec4 vS;varying vec2 vM;
vec3 pt(int i,int r){return texelFetch(uP,ivec2(clamp(i,0,int(uK)-1),r),0).xyz;}
void main(){int r=gl_InstanceID;int k=int(uK);vec4 A=texelFetch(uP,ivec2(k,r),0),B=texelFetch(uP,ivec2(k+1,r),0),D=texelFetch(uP,ivec2(k+2,r),0);
 float u=position.x,v=position.y;if(B.w<.0005){gl_Position=vec4(2.,2.,2.,1.);vP=vN=vT=vCol=vec3(0.);vS=vec4(0.);vM=vec2(0.);return;}
 float f=v*(uK-1.);int i=int(min(floor(f),uK-2.));float t=f-float(i);vec3 a=pt(i-1,r),b=pt(i,r),c=pt(i+1,r),d=pt(i+2,r);if(i==0)a=b*2.-c;
 vec3 P=.5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t),T=normalize(.5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*t+3.*(3.*b-a-3.*c+d)*t*t)+1e-6);
 vec3 O=P-uHC;O.y*=O.y<0.?.12:1.;O=normalize(mix(D.xyz,normalize(O),smoothstep(0.,.25,v)));O=normalize(O-T*dot(O,T)+1e-5);vec3 S=cross(T,O);
 float seed=B.z,ph=seed*40.,th=ph+A.y*6.2832*v,am=A.x*smoothstep(0.,.16,v);
 #ifdef PUFF
 am*=.35;
 #endif
 vec3 off=(cos(th)*S+sin(th)*O*.8)*am;P+=off;
 vec3 T2=normalize(T+(-sin(th)*S+cos(th)*O*.8)*am*A.y*6.2832/max(B.w,.01));vec3 O2=normalize(O+(cos(th)*S*.75+sin(th)*O)*min(am*90.,.75));O2=normalize(O2-T2*dot(O2,T2));vec3 S2=cross(T2,O2);
 float blunt=B.x;float w=A.z*uWid*mix(.62,1.,smoothstep(0.,.12,v));
 #ifdef PUFF
 w*=sqrt(max(0.,1.-pow(max(v-.62,0.)/.38,2.2)*.92))*(1.+.18*sin(v*B.w*420.+ph));
 #elif defined(BRAID)
 w*=(1.+.22*abs(sin(v*B.w*145.)))*(v>.93?mix(.75,.25,(v-.93)/.07):1.);
 #else
 float tip=smoothstep(mix(.55,.86,blunt),1.,v);w*=1.-tip*mix(.96,.52,blunt);
 #endif
 #ifdef FAT
 w*=FAT;
 #endif
 P+=S2*u*w+O2*(1.-u*u)*w*.42;vec3 n=normalize(O2+S2*u*1.05);
 vec4 q=uHead*vec4(P,1.);vP=q.xyz;vN=mat3(uHead)*n;vT=mat3(uHead)*T2;float cf=v*(uK-1.);int ci=int(min(floor(cf),uK-2.));vec4 c0=texelFetch(uC,ivec2(ci,r),0),c1=texelFetch(uC,ivec2(ci+1,r),0);vec4 cc=mix(c0,c1,cf-float(ci));vCol=cc.rgb*cc.rgb;
 vS=vec4(u,v,seed,B.w);vM=vec2(B.y,cc.a);gl_Position=projectionMatrix*viewMatrix*q;}`;
const HF=`${GL}varying vec3 vP,vN,vT,vCol;varying vec4 vS;varying vec2 vM;uniform float uGlowK;uniform vec3 uGlowP;
void main(){float u=vS.x,v=vS.y,sd=vS.z,len=vS.w;vec3 N=normalize(vN),V=normalize(cameraPosition-vP);bool back=dot(N,V)<0.;
 #ifdef PUFF
 float e=vno(vec2(v*len*330.+sd*70.,u*2.2+sd*9.));if(abs(u)>.62+.5*e||v>.90+.12*e)discard;
 float cx=sin(v*len*620.+u*3.5+sd*30.),cy=cos(v*len*410.-u*5.+sd*11.);N=normalize(N+normalize(vT)*cx*.55+cross(N,normalize(vT))*cy*.45);
 #endif
 vec3 a=vCol*(1.+(sd-.5)*.34);float wet=vM.x;
 #ifdef PUFF
 a*=.62+.55*smoothstep(-.9,.9,cx+cy*.6);
 #elif defined(BRAID)
 float bf=v*len*46.+abs(u)*.55;float g=abs(fract(bf)-.5)*2.;a*=mix(.34,1.12,smoothstep(.05,.55,g))*(1.-.45*smoothstep(.12,.0,abs(u)));N=normalize(N+vec3(0.,(fract(bf)-.5)*.9,0.));
 #else
 float s1=vno(vec2(u*5.+sd*50.,v*len*7.+sd*9.)),s2=vno(vec2(u*13.+sd*90.,v*len*5.));a*=.80+.30*s1+.14*s2;a*=1.-.30*smoothstep(.72,1.,abs(u));N=normalize(N+cross(N,normalize(vT))*(s1-.5)*.5);
 #endif
 a*=mix(1.,.55,wet);float sh=shadow(vP+normalize(vN)*.004,.0035);float nl=dot(N,uL);float d=smoothstep(-.15,.55,nl)*.72+smoothstep(.45,1.,nl)*.24;d*=mix(.25,1.,sh);
 float ao=mix(.42,1.,smoothstep(0.,.34,v))*mix(.80,1.05,fract(sd*7.3));vec3 am=amb(N);vec3 c=a*(uLC*d+am*1.05)*ao;
 vec3 up=vec3(0.,1.,0.);float hb=dot(N,normalize(V+up*1.15+vec3(uL.x*.35,0.,0.)));float j=(fract(sd*13.7)-.5)*.055;float hs=smoothstep(.80+j,.90+j,hb)*(1.-smoothstep(.955+j,.99+j,hb))*(1.-smoothstep(.82,.98,N.y));
 vec3 T=normalize(vT),H=normalize(V+uL);float th=dot(T,H),ks=pow(max(0.,1.-th*th),mix(34.,90.,wet));
 #ifdef PUFF
 c+=(a*.55+.012)*hs*.5*uLC*ao*mix(.4,1.,sh);
 #else
 c+=(a*1.1+.030)*hs*uLC*.62*ao*mix(.35,1.,sh);c+=(a*.6+.05)*ks*uLC*mix(.12,.65,wet)*mix(.2,1.,sh)*step(0.,nl+.2)*ao;
 #endif
 float fr=pow(1.-abs(dot(N,V)),2.6);c+=(a*.9+.02)*uRC*fr*smoothstep(-.1,.7,dot(N,uRD))*1.5*ao;c+=a*vec3(1.,.62,.35)*pow(max(dot(-V,uL),0.),3.)*fr;
 if(uGlowK>.01)c+=vec3(1.,.35,.1)*uGlowK*smoothstep(.05,.0,length(vP-uGlowP));
 c=mix(c,vec3(.9),step(1.5,vM.y));gl_FragColor=vec4(film(c),1.);}`;
export function hairMat(o={}){const d={};if(o.puff)d.PUFF=1;if(o.braid)d.BRAID=1;if(o.fat)d.FAT=o.fat.toFixed(2);return new THREE.ShaderMaterial({uniforms:{...U,uP:{value:null},uC:{value:null},uHC:{value:V()},uK:{value:o.k||K},uWid:{value:1},uGlowK:{value:0},uGlowP:{value:V()},...(o.world?{uHead:{value:new THREE.Matrix4()}}:{})},vertexShader:HV,fragmentShader:o.depth?(o.puff?`varying vec4 vS;void main(){gl_FragColor=vec4(1.);}`:'void main(){gl_FragColor=vec4(1.);}'):HF,defines:d,side:THREE.DoubleSide});}
const ribbon=new Map();export function ribbonGeo(seg,across=2){const k=seg+'|'+across;if(ribbon.has(k))return ribbon.get(k);const pos=[],idx=[];for(let j=0;j<=seg;j++)for(let i=0;i<=across;i++)pos.push(i/across*2-1,j/seg,0);const w=across+1;for(let j=0;j<seg;j++)for(let i=0;i<across;i++){const a=j*w+i;idx.push(a,a+1,a+w,a+1,a+w+1,a+w);}const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);ribbon.set(k,g);return g;}
const geoFor=(seg,n,across)=>{const g=ribbonGeo(seg,across),q=new THREE.InstancedBufferGeometry();q.setAttribute('position',g.attributes.position);q.setIndex(g.index);q.instanceCount=n;return q;};

// ---------- where hair grows. a: turn around the head (0 front, pi back), y: 0 at the eyes, 1 at the top
const HL=[[0,.60],[.35,.60],[.62,.66],[.85,.60],[1.02,.36],[1.16,.02],[1.30,.02],[1.42,.34],[1.75,.36],[1.95,-.05],[2.25,-.42],[2.7,-.62],[3.1416,-.64]];
export const hairline=a=>{a=Math.abs(a);for(let i=1;i<HL.length;i++)if(a<=HL[i][0]){const t=(a-HL[i-1][0])/(HL[i][0]-HL[i-1][0]);return lerp(HL[i-1][1],HL[i][1],t*t*(3-2*t));}return HL[HL.length-1][1];};
export class Hair{
  // o: {type,len(a,y,r),color,flow(root,normal,a,y)->[x,y,z],beard:{n,len,color,type},bald(a,y)->bool,density}
  constructor(person,o){this.p=person;this.map=person.map;this.o=o;this.type=TYPES[o.type]||TYPES.straight;const M=this.map,R=rng(o.seed||7);const T=this.type,want=Math.round(T.n*(o.density??1));this.R=R;
    const roots=[];const topH=M.top-M.ey;const tryAdd=(n,mask,g)=>{const G=Math.PI*(3-Math.sqrt(5)),tot=Math.round(n);let c=0;for(let i=0;i<tot;i++){const y=1-2*(i+.5)/tot,r=Math.sqrt(1-y*y),t=i*G+(R()-.5)*.35,x=Math.sin(t)*r,z=Math.cos(t)*r,q=M.at(x,y+(R()-.5)*.02,z);const a=Math.atan2(q.x,q.z-M.c[2]),Y=(q.y-M.ey)/topH;if(!mask(a,Y,q))continue;roots.push({q,n:M.normal(x,y,z),a,Y,g});c++;}return c;};
    const bald=o.bald||(()=>false),hl=o.hairline||hairline;tryAdd(want*1.72,(a,Y)=>Y>hl(a)+(R()-.5)*.05&&!bald(a,Y),0);this.nScalp=roots.length;
    if(o.beard){const m=person.h.mouth,b=o.beard,ey=M.ey;tryAdd((b.n||200)*6.2,(a,Y,q)=>{const x=Math.abs(q.x);if(q.z<M.c[2]-.012||Math.abs(a)>1.42)return false;const top=x<.030?m[1]+.021:lerp(m[1]+.014,ey-.016,ss(.034,.074,x));if(q.y>top)return false;if(x<.024&&q.y>m[1]-.013&&q.y<m[1]+.007)return false;if(b.stache===0&&x<.034&&q.y>m[1])return false;if(b.only==='stache'&&!(x<.040&&q.y>m[1]+.004))return false;return true;},1);}
    if(o.extra)o.extra(roots,M,R); // hand-placed locks, such as a comb-over
    const N=this.N=roots.length;this.root=new Float32Array(N*3);this.nrm=new Float32Array(N*3);this.g=new Uint8Array(N);this.ang=new Float32Array(N);this.Y=new Float32Array(N);
    this.pos=new Float32Array(N*K*3);this.prev=new Float32Array(N*K*3);this.S=new Float32Array(N*(K-1)*3);this.L=new Float32Array(N);this.L0=new Float32Array(N);this.ax=new Float32Array(N);this.av=new Float32Array(N);
    this.wet=new Float32Array(N);this.hold=new Float32Array(N);this.curl=new Float32Array(N).fill(1);this.set=new Float32Array(N);this.mess=new Float32Array(N);this.layer=new Float32Array(N);this.seed=new Float32Array(N);this.blunt=new Float32Array(N);this.thick=new Float32Array(N);this.tie=new Int16Array(N).fill(-1);this.wake=new Float32Array(N).fill(1.5);this.foam=new Float32Array(N);this.tuck=new Uint8Array(N);this.faceY=person.h.eye[1]+.035;this.faceW=o.tuck||.058;
    this.colr=new Uint8Array(N*COLS*4);this.data=new Float32Array(N*COLS*4);this.base=new Float32Array(N*3);
    const c0=lin(o.color??0x2a1a14),c1=o.color2!==undefined?lin(o.color2):c0;const f=V();roots.forEach((r,i)=>{r.q.toArray(this.root,i*3);r.n.toArray(this.nrm,i*3);this.g[i]=r.g;this.ang[i]=r.a;this.Y[i]=r.Y;this.seed[i]=R();const b=r.g===1?o.beard:null;
      this.L[i]=this.L0[i]=Math.max(.004,r.len??(b?(typeof b.len==='function'?b.len(r.a,r.q.y-person.h.mouth[1],R):b.len*(.8+.4*R())):o.len(r.a,r.Y,R,r.q)));this.thick[i]=(r.w??1)*(.85+.3*R());this.layer[i]=R();
      if(o.tuck&&r.g===0&&Math.abs(r.a)<1.5)this.tuck[i]=r.q.x>(o.part||0)?1:2;const fl=r.flow||(b?[r.n.x*.55,-1,r.n.z*.35+.12]:o.flow?o.flow(r.q,r.n,r.a,r.Y,R):null)||this.fall(r);const m=o.mess??.12;for(let k=0;k<K-1;k++){const s=k*3+i*(K-1)*3;if(r.path){const u=r.path(k,K);f.set(u[0],u[1],u[2]).normalize();this.hold[i]=1;}else f.set(fl[0]+(R()-.5)*m,fl[1]+(R()-.5)*m,fl[2]+(R()-.5)*m).normalize();f.toArray(this.S,s);}
      const cc=b?lin(b.color??o.color):r.color?lin(r.color):R()<(o.mix??0)?c1:c0;this.setCol(i,0,K,cc.r,cc.g,cc.b,1);});
    this.typeOf=i=>this.g[i]===1?(TYPES[o.beard.type]||TYPES.wavy):T;this.tB=o.beard?(TYPES[o.beard.type]||TYPES.wavy):T;
    this.gv=V(0,-9.8,0);this.wind=null;this.dirtyCap=true;this.ties=[];this.capInit();
    const mk=(k)=>{const t=new THREE.DataTexture(k?this.colr:this.data,COLS,N,THREE.RGBAFormat,k?THREE.UnsignedByteType:THREE.FloatType);t.needsUpdate=true;return t;};this.tP=mk(0);this.tC=mk(1);this.dirtyC=true;
    const puff=!!T.puff,braid=!!T.braid;this.matMain=hairMat({puff,braid});this.matDepth=hairMat({puff,braid,depth:1,fat:puff?1.1:1.5});this.matLow=hairMat({puff,braid,fat:1.25});for(const m of[this.matMain,this.matDepth,this.matLow]){m.uniforms.uP.value=this.tP;m.uniforms.uC.value=this.tC;m.uniforms.uHC.value.set(M.c[0],M.c[1],M.c[2]);}
    this.segMax=Math.max(6,Math.min(T.seg,Math.floor(50000/(N*4))));this.seg=this.segMax;this.root3=new THREE.Group();const add=(seg,ac,m)=>{const q=new THREE.Mesh(geoFor(seg,N,ac),m);q.frustumCulled=false;q.renderOrder=2;this.root3.add(q);return q;};
    this.mesh=add(this.seg,2,this.matMain);this.low=add(Math.max(5,Math.min(Math.round(T.seg*.5),Math.floor(13000/(N*2)))),1,this.matLow);this.dep=add(Math.max(4,Math.min(Math.round(T.seg*.4),Math.floor(10000/(N*2)))),1,this.matDepth);this.low.visible=this.dep.visible=false;
    this.neckY=person.h.neck[1];this.initPose();this.pack(true);this.paintCap();}
  quality(k){const s=Math.max(6,Math.round(this.segMax*k));if(s===this.seg)return;this.seg=s;this.mesh.geometry.dispose();this.mesh.geometry=geoFor(s,this.N,2);}
  fall(r){const c=ss(.62,1.02,r.Y);const o=[r.n.x*(1.0),-1+1.0*c,r.n.z*1.0];return o;}
  setCol(i,k0,k1,r,g,b,a){for(let k=k0;k<k1;k++){const o=(i*COLS+k)*4,C=this.colr;C[o]=Math.round(lerp(C[o],Math.sqrt(r)*255,a));C[o+1]=Math.round(lerp(C[o+1],Math.sqrt(g)*255,a));C[o+2]=Math.round(lerp(C[o+2],Math.sqrt(b)*255,a));C[o+3]=255;}this.dirtyC=true;}
  curlOf(i){const T=this.g[i]===1?this.tB:this.type,s=this.set[i];if(s>0){return{R:Math.max(T.R,.011*s),p:lerp(T.p,.046,s)};}return{R:T.R*this.curl[i],p:T.p};}
  // how much of the real length you can see: curls use hair up, water and weight pull them straight
  axis(i,out){const T=this.g[i]===1?this.tB:this.type,s=this.set[i];let R=T.R*this.curl[i],p=T.p;if(s>0){R=Math.max(R,.0115*s);p=lerp(p,.046,s);}const L=this.L[i],q=clamp(this.wet[i]*.82+L*(T.puff?.5:.8)*(1-s*.7),0,.94),f=2*Math.PI*R,sh=p/Math.sqrt(f*f+p*p),den=Math.sqrt(f*f+p*p);if(out){out.R=R*(1-q*.8);out.turns=R>1e-5?L/den:0;}if(T.puff&&this.tie[i]>=0&&this.tieD)return this.tieD[i]+clamp((L-this.tieD[i])*.62,.012,.072);return L*lerp(sh,1,q)*(1+.11*this.wet[i]);}
  initPose(){const N=this.N,f=V();for(let i=0;i<N;i++){this.ax[i]=this.axis(i);const s=this.ax[i]/(K-1);for(let k=0;k<K;k++){const a=(i*K+k)*3;for(let q=0;q<3;q++)this.pos[a+q]=this.prev[a+q]=k?this.pos[a-3+q]+this.S[(i*(K-1)+k-1)*3+q]*s:this.root[i*3+q];}}this.settle(50);}
  settle(n=40){this.wake.fill(1);for(let i=0;i<n;i++)this.step(1/40,1);}
  wakeAll(t=1){for(let i=0;i<this.N;i++)if(this.wake[i]<t)this.wake[i]=t;}
  // dt seconds; k scales damping. Points: Verlet, then shape, length, head.
  step(dt,calm=0){const{N,pos,prev,S,L,root,ax,av,wake,layer,hold,wet,tie}=this,M=this.map,c=M.c,rad=M.rad,gx=this.gv.x,gy=this.gv.y,gz=this.gv.z,dt2=dt*dt,damp=calm?.55:Math.pow(.10,dt*3.2),gl=Math.hypot(gx,gy,gz)||1,ux=gx/gl,uy=gy/gl,uz=gz/gl,W=this.wind,cape=this.cape,T0=this.type,TB=this.tB;let moving=0;
    for(let i=0;i<N;i++){if(wake[i]<=0)continue;wake[i]-=dt;moving++;const T=this.g[i]===1?TB:T0;
      const want=this.axis(i);if(calm){ax[i]=want;av[i]=0;}else{av[i]+=(want-ax[i])*260*dt;av[i]*=Math.exp(-dt*9);ax[i]+=av[i]*dt;if(Math.abs(want-ax[i])>.0006||Math.abs(av[i])>.004)wake[i]=Math.max(wake[i],.25);}
      let seg=Math.max(.0002,ax[i]/(K-1)),i3=i*3,b=i*K*3;pos[b]=root[i3];pos[b+1]=root[i3+1];pos[b+2]=root[i3+2];const tk=this.tuck[i],w=wet[i],hd=hold[i]*(1-w),sl=T.stiff*(1-w*.55)*(1+this.set[i]*.4),lay=layer[i],lx=1-lay;let far=0;
      let px=pos[b],py=pos[b+1],pz=pos[b+2],k0=1;const ti=tie[i];if(ti>=0){k0=this.tieStep(i,ti,dt);px=pos[b+(k0-1)*3];py=pos[b+(k0-1)*3+1];pz=pos[b+(k0-1)*3+2];if(k0>=K)continue;if(k0>1)seg=Math.max(.001,(ax[i]-this.tieD[i])/(K-k0));}
      for(let k=k0;k<K;k++){const a=b+k*3,s=(i*(K-1)+k-1)*3;let x=pos[a],y=pos[a+1],z=pos[a+2];const d=(k-k0+.5)*seg;let st=Math.exp(-d/sl);st=st+(1-st)*hd*.96;
        let vx=(x-prev[a])*damp,vy=(y-prev[a+1])*damp,vz=(z-prev[a+2])*damp;prev[a]=x;prev[a+1]=y;prev[a+2]=z;x+=vx+gx*dt2;y+=vy+gy*dt2;z+=vz+gz*dt2;
        if(W){const wx=x-W.x,wy=y-W.y,wz=z-W.z,al=wx*W.dx+wy*W.dy+wz*W.dz;if(al>0){const r2=wx*wx+wy*wy+wz*wz-al*al,sp=W.r+al*.32;if(r2<sp*sp){const f=(1-r2/(sp*sp))*W.k*dt2*(1-w*.6),n1=Math.sin(W.t*31+i*1.7+k*.9),n2=Math.cos(W.t*27+i*2.3+k*1.3);x+=(W.dx+n1*.55)*f;y+=(W.dy+n2*.5)*f;z+=(W.dz+n1*n2*.5)*f;wake[i]=.6;}}}
        // direction this piece wants: combed direction near the root, straight down further out
        let dx=S[s]*st+ux*(1-st),dy=S[s+1]*st+uy*(1-st),dz=S[s+2]*st+uz*(1-st),l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;const q=(calm?.5:.16)+st*.45;x+=(px+dx/l*seg-x)*q;y+=(py+dy/l*seg-y)*q;z+=(pz+dz/l*seg-z)*q;
        dx=x-px;dy=y-py;dz=z-pz;l=seg/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1);x=px+dx*l;y=py+dy*l;z=pz+dz*l;
        // head, neck, cape
        dx=x-c[0];dy=y-c[1];dz=z-c[2];l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;if(l<.19){const r=rad(dx,dy,dz)+.0022+T.vol*(1-w*.72)*(.0025+.0125*lay)*Math.min(1,d*14)+ (T.puff?0:.0012*k*.2);if(l<r){const e=r/l;x=c[0]+dx*e;y=c[1]+dy*e;z=c[2]+dz*e;}}
        if(tk&&z>c[2]+.012&&y<this.faceY+.05){const lim=this.faceW*ss(this.faceY+.05,this.faceY-.012,y)*(1+.10*lay);if((tk===1?x:-x)<lim)x+=((tk===1?lim:-lim)-x)*.35;}
        if(y<this.neckY+.055){const nz=z-this.neckZ,nr=.052+.010*lay,q2=x*x+nz*nz;if(q2<nr*nr){const e=nr/Math.sqrt(q2+1e-9);x*=e;z=this.neckZ+nz*e;}if(cape)y=Math.max(y,cape(x,z)+.004+.010*lay);}
        const mx=x-prev[a],my=y-prev[a+1],mz=z-prev[a+2],m2=mx*mx+my*my+mz*mz;if(m2>far)far=m2;pos[a]=x;pos[a+1]=y;pos[a+2]=z;px=x;py=y;pz=z;}
      if(far>1.2e-6&&wake[i]<.35)wake[i]=.35;}
    this.moving=moving;if(moving)this.dirty=true;return moving;}
  pack(all){if(!this.dirty&&!all)return;this.dirty=false;const{N,pos,data,ax,thick,seed,blunt,wet,nrm}=this,o={R:0,turns:0};for(let i=0;i<N;i++){if(!all&&this.wake[i]<-.2)continue;const T=this.g[i]===1?this.tB:this.type;let a=i*COLS*4,b=i*K*3;for(let k=0;k<K;k++,a+=4,b+=3){data[a]=pos[b];data[a+1]=pos[b+1];data[a+2]=pos[b+2];}this.axis(i,o);const L=this.L[i];data[a]=o.R;data[a+1]=o.turns;data[a+2]=T.w*thick[i]*(1-.32*wet[i])*Math.min(1,.45+L*9);data[a+3]=0;data[a+4]=blunt[i];data[a+5]=wet[i];data[a+6]=seed[i];data[a+7]=L<.0045?0:ax[i];data[a+8]=nrm[i*3];data[a+9]=nrm[i*3+1];data[a+10]=nrm[i*3+2];}
    this.tP.needsUpdate=true;}
  flush(){if(this.dirty)this.pack(false);if(this.dirtyC){this.tC.needsUpdate=true;this.dirtyC=false;}if(this.dirtyCap)this.paintCap();}
  // colour of the skin under the hair: short hair is a soft shadow, no hair is a shiny head
  capInit(){const P=this.p,L=P.L,pos=L.pos,n=P.h.n;this.cv=[];for(let v=0;v<n;v++){if((L.id[v]!==1&&L.id[v]!==2)||L.w[v]<200)continue;const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];const best=[];for(let i=0;i<this.N;i++){const dx=x-this.root[i*3],dy=y-this.root[i*3+1],dz=z-this.root[i*3+2],d=dx*dx+dy*dy+dz*dz;if(d>.00045)continue;best.push([d,i]);}if(!best.length)continue;best.sort((a,b)=>a[0]-b[0]);this.cv.push([v,best.slice(0,5).map(b=>b[1]),1-ss(.007,.014,Math.sqrt(best[0][0]))]);}}
  paintCap(){this.dirtyCap=false;const cap=this.p.cap,C=this.colr;for(const[v,q,e]of this.cv){let r=0,g=0,b=0,a=0;for(const i of q){const o=i*COLS*4,L=this.L[i];r+=C[o];g+=C[o+1];b+=C[o+2];a+=L<.0022?0:L<.006?.42:ss(.004,.03,L)*.4+.52;}const n=q.length;cap[v*4]=r/n;cap[v*4+1]=g/n;cap[v*4+2]=b/n;cap[v*4+3]=clamp(a/n*e)*255*(this.capK??1);}this.p.ca.needsUpdate=true;}
  dispose(){for(const m of[this.mesh,this.low,this.dep])m.geometry.dispose();for(const m of[this.matMain,this.matDepth,this.matLow])m.dispose();this.tP.dispose();this.tC.dispose();}
}
