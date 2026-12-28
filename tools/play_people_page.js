// Runs inside the browser page opened by play_people.mjs.
import * as THREE from 'three';import {MeshoptSimplifier as MS} from '/mo/meshopt_simplifier.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);let A,ren;
const KB=['root','hips','pelvis','spine','chest','neck','head'];for(const s of['L','R'])KB.push('clav'+s,'shoulder'+s,'elbow'+s,'wrist'+s,'hip'+s,'knee'+s,'ankle'+s,'toe'+s);
export async function init(){A=await import('/lib/anime.js');await A.ready({});await MS.ready;ren=new THREE.WebGLRenderer({preserveDrawingBuffer:true});ren.outputColorSpace=THREE.LinearSRGBColorSpace;}
const W=0xffffff,jk={type:'jacket',color:W,color2:0xf4efe4},base={top:jk,bottom:{type:'jeans',color:0x4a6a92},shoes:{color:0xf6f3ec,sole:0xffffff},accessories:['backpack'],accent:0x1f8f8c};
const kid=(o)=>()=>A.makePerson({...base,height:1.52,build:.25,seed:3,...o});
// Skin and hair of the player kids are baked in neutral colours and tinted while the game runs. The eyebrows stay dark.
const SK=0xf0c6a0,HC=0xc4c4c4,BR=0x3a2a22;const LIST={
 kid0:kid({fem:.25,skin:SK,eyeColor:0x6b4020,hair:{style:'tousled',color:HC,brow:BR},face:{jaw:.9,chin:.95,eye:1.04,mouth:'smile',brow:'soft'}}),
 kid1:kid({fem:1,seed:8,skin:SK,eyeColor:0x4a2a18,hair:{style:'curly',color:HC,brow:BR},face:{eye:1.04,noseW:1.1,mouth:'grin',brow:'up'}}),
 kid2:kid({fem:1,seed:9,skin:SK,eyeColor:0x35211a,hair:{style:'bob',color:HC,brow:BR},face:{eye:1,nose:.88,mouth:'smile',brow:'soft',tilt:.4}}),
 kid3:kid({fem:0,seed:12,skin:SK,eyeColor:0x2e1a10,hair:{style:'fade',color:HC,brow:BR},bottom:{type:'jeans',color:0x2f3f5e},face:{noseW:1.12,mouth:'grin',brow:'up'}}),
 kid4:kid({fem:1,seed:13,skin:SK,eyeColor:0x46301c,hair:{style:'hijab',color:HC,brow:BR},bottom:{type:'pants',color:0x3a4a70},face:{mouth:'smile',brow:'soft'}}),
 kid5:kid({fem:1,seed:14,skin:SK,eyeColor:0x5f7a4a,hair:{style:'ponytail',color:HC,brow:BR},accent:0xe2574a,face:{mouth:'grin',brow:'up'}}),
 kid6:kid({fem:0,seed:15,skin:SK,eyeColor:0x4f7d8c,hair:{style:'crop',color:HC,brow:BR},face:{mouth:'smile',brow:'neutral'}}),
 kid7:kid({fem:.2,seed:16,skin:SK,eyeColor:0x3a2214,hair:{style:'fluffy',color:HC,brow:BR},bottom:{type:'pants',color:0x6a5a44},face:{mouth:'smile',brow:'up'}}),
 sal:()=>A.CAST.sal(),neighbor:()=>A.CAST.neighbor(),captain:()=>A.CAST.captain(),
 chef:()=>A.makePerson({name:'chef',height:1.68,build:.55,fem:1,skin:0xb07850,eyeColor:0x3a2214,seed:27,age:.4,hair:{style:'bun',color:0x231815},top:{type:'apron',color:0xf6f1e4,color2:0x2f6d56,sl:.3},bottom:{type:'pants',color:0x33363f},shoes:{color:0x2c2c34},accent:0xf2c24b,face:{mouth:'grin',brow:'up',cheek:1.1}}),
};
const RND=[12,14,22,25,31,33,36,47,57,63,77,81,90,7,104,118,125,131];
for(const s of RND)LIST['p'+s]=()=>A.randomPerson(s);
export const names=()=>Object.keys(LIST);
const fakeShader=m=>{const s={uniforms:{},vertexShader:'',fragmentShader:''};try{m.onBeforeCompile(s);}catch{}return s.uniforms;};
const classOf=(kind,hair,lift)=>kind==='skin'?(lift?2:1):hair?3:lift?4:0; // 0 cloth, 1 skin, 2 face, 3 hair, 4 eyes and mouth, 5 top that can be recoloured
const flatMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{t:{value:null},k:{value:0},hasT:{value:0},c1:{value:new THREE.Color()},c2:{value:new THREE.Color()},c3:{value:new THREE.Color()},hair:{value:0},cut:{value:0},r:{value:new THREE.Vector4()},o:{value:new THREE.Vector2()},R:{value:new THREE.Vector4()},vc:{value:0}},
 vertexShader:`attribute vec4 acl;attribute vec3 vcol;varying vec2 vU;varying vec4 vA;varying vec3 vC;uniform vec4 r,R;uniform vec2 o;uniform float vc;void main(){vU=uv;vA=acl;vC=vc>.5?vcol:vec3(1.);vec2 q=r.xy+(uv-R.xy)*R.zw*r.zw+o;gl_Position=vec4(q*2.-1.,0.,1.);}`,
 fragmentShader:`uniform sampler2D t;uniform float k,hasT,hair,cut;uniform vec3 c1,c2,c3;varying vec2 vU;varying vec4 vA;varying vec3 vC;void main(){vec4 x=hasT>.5?texture2D(t,vU):vec4(1.);vec3 c;float a=1.;
  if(k<.5){vec3 q=mix(mix(c1,c2,x.g),c3,x.b);c=q*pow(x.r,hair>0.?1.5:2.2);a=cut>0.?x.a:1.;}
  else if(k<1.5){vec3 r=pow(x.rgb,vec3(2.2));float l=dot(r,vec3(.3,.6,.1));c=mix(r*c1,(.25+.75*l)*vA.rgb,step(.5,vA.a));}
  else if(k<2.5){c=pow(x.rgb,vec3(2.2))*c1;a=cut>0.?x.a:1.;}
  else c=c1*vC;
  float A=cut>0.?clamp(.5+(a-cut)*.9,0.,1.):1.;gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),.3+.7*A);}`});
export async function bake(name){const root=LIST[name](),U=root.userData,J=U.joints,wheel=!!U.wheelchair,body=wheel?root:U.body,opts=U.opts;const scene=new THREE.Scene();scene.add(root);
  const reset=()=>{A.pose(root,wheel?'sit':'stand');root.updateMatrixWorld(true);};
  let skel=null;root.traverse(o=>{if(o.isSkinnedMesh&&!skel)skel=o.skeleton;});const bw=new Map();skel.bones.forEach((b,i)=>bw.set(b,skel.boneInverses[i].clone().invert()));
  const HIP=V(0,.88,0);bw.set(J.hips,new THREE.Matrix4().setPosition(HIP));reset();const pb=U.body||body;
  const bodyInv=pb.matrixWorld.clone().invert(),W=new Map();for(const b of[...skel.bones,J.hips])W.set(b,new THREE.Matrix4().multiplyMatrices(bodyInv,b.matrixWorld));
  const kept=new Map(KB.slice(1).map((n,i)=>[J[n],i+1]));const keepOf=b=>{let q=b;while(q&&!kept.has(q))q=q.parent;return q;};
  let parts=[],srcTris=0;
  root.traverse(o=>{if(!o.isMesh||!o.visible||o.isInstancedMesh)return;const m=Array.isArray(o.material)?o.material[0]:o.material,g=o.geometry,P=g.attributes.position;if(!P)return;const n=P.count,N=g.attributes.normal,uv=g.attributes.uv;let I=g.index?Array.from(g.index.array):Array.from({length:n},(_,i)=>i);if(!I.length)return;
    const pos=new Float32Array(n*3),nor=new Float32Array(n*3),si=new Uint8Array(n*4),sw=new Float32Array(n*4);const v=V(),nn=V(),t=V(),M3=new THREE.Matrix3();
    if(o.isSkinnedMesh){const SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;const R=skel.bones.map((b,i)=>{const k=keepOf(b);return k===b?null:new THREE.Matrix4().multiplyMatrices(bw.get(k),W.get(k).clone().invert()).multiply(W.get(b)).multiply(skel.boneInverses[i]);});const K=skel.bones.map(b=>kept.get(keepOf(b)));
      for(let i=0;i<n;i++){v.set(0,0,0);nn.set(0,0,0);const acc={};let tw=0;for(let q=0;q<4;q++){const w=SW.getComponent(i,q);if(!w)continue;const b=SI.getComponent(i,q);tw+=w;t.fromBufferAttribute(P,i);if(R[b])t.applyMatrix4(R[b]);v.addScaledVector(t,w);t.fromBufferAttribute(N,i);if(R[b])t.transformDirection(R[b]);nn.addScaledVector(t,w);acc[K[b]]=(acc[K[b]]||0)+w;}
        v.divideScalar(tw||1);nn.normalize();pos.set([v.x,v.y,v.z],i*3);nor.set([nn.x,nn.y,nn.z],i*3);Object.entries(acc).sort((a,b)=>b[1]-a[1]).slice(0,4).forEach(([b,w],q)=>{si[i*4+q]=+b;sw[i*4+q]=w/tw;});}}
    else{let b=o;while(b&&!b.isBone)b=b.parent;const k=b?keepOf(b):null;const L=new THREE.Matrix4().multiplyMatrices(bodyInv,o.matrixWorld);if(k)L.premultiply(W.get(k).clone().invert()).premultiply(bw.get(k));M3.getNormalMatrix(L);const id=k?kept.get(k):0;
      for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).applyMatrix4(L);nn.fromBufferAttribute(N,i).applyMatrix3(M3).normalize();pos.set([v.x,v.y,v.z],i*3);nor.set([nn.x,nn.y,nn.z],i*3);si[i*4]=id;sw[i*4]=1;}if(L.determinant()<0)for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]];}
    const key=String(m.customProgramCacheKey?.()||''),an=key.startsWith('anime'),u=an?fakeShader(m):{},kind=an?['mask','skin','tex','flat'].find(k=>key.startsWith('anime'+k)):(m.map?'tex':'flat'),hair=/H[\d.]+$/.test(key)?1:0,lift=!!u.uLift;
    const c1=(u.uC1?.value||m.color||new THREE.Color(1,1,1)).clone();if(!an&&m.emissive)c1.add(m.emissive.clone().multiplyScalar(.3));
    const UV=new Float32Array(n*2);if(uv)for(let i=0;i<n;i++){UV[i*2]=uv.getX(i);UV[i*2+1]=uv.getY(i);}
    srcTris+=I.length/3;const src=m.map?.source?.data?.src||'';
    parts.push({skin:o.isSkinnedMesh,src,pos,nor,si,sw,I,uv:UV,n,kind,hair,lift,cls:classOf(kind,hair,lift),map:m.map||null,cut:m.alphaTest||0,po:m.polygonOffset?-m.polygonOffsetFactor:0,c1,c2:(u.uC2?.value||c1).clone(),c3:(u.uC3?.value||c1).clone(),acl:g.attributes.acl||null,vcol:m.vertexColors?g.attributes.color:null,rigid:!o.isSkinnedMesh});});
  parts=parts.map(p=>p.hair&&p.rigid&&p.I.length/3>9000?shell(p):p);
  for(const p of parts){if(p.kind==='mask'&&!p.hair&&p.skin&&!/pants|jeans|shoes|skirt/.test(p.src))p.cls=5;
    if(p.po)for(let i=0;i<p.n;i++){for(let q=0;q<3;q++)p.pos[i*3+q]+=p.nor[i*3+q]*.0004*p.po;p.pos[i*3+2]+=.0007*p.po;}
    if(p.lift)for(let i=0;i<p.n;i++){const f=V(p.pos[i*3]*8,.12,.55).normalize(),n=V(p.nor[i*3],p.nor[i*3+1],p.nor[i*3+2]).lerp(f,p.kind==='skin'?.6:.9).normalize();p.nor.set([n.x,n.y,n.z],i*3);}}
  const near=/^kid|sal|neighbor|captain|chef/.test(name),want=[near?6800:5200,2100,640];const lods=[[],[],[]];
  const keepW=(p,l)=>{const face=p.cls===2||p.cls===4;return l===0?(face?1:p.hair?.75:.55):l===1?(face?.55:p.hair?.4:.28):(p.cls===4?.10:face?.12:.07);};
  const WT=[0,0,0];for(let l=0;l<3;l++)for(const p of parts)WT[l]+=p.I.length/3*keepW(p,l);let base=0;
  for(const p of parts){p.base=base;base+=p.n;const at=new Float32Array(p.n*5);for(let i=0;i<p.n;i++){at[i*5]=p.nor[i*3];at[i*5+1]=p.nor[i*3+1];at[i*5+2]=p.nor[i*3+2];at[i*5+3]=p.uv[i*2];at[i*5+4]=p.uv[i*2+1];}
    let idx=Uint32Array.from(p.I);for(let l=0;l<3;l++){const k=Math.min(1,want[l]/WT[l]),t=Math.max(l===2?2:6,Math.floor(p.I.length/3*Math.min(1,keepW(p,l)*k)))*3;
      if(t<idx.length){let[r]=MS.simplifyWithAttributes(idx,p.pos,3,at,5,[.25,.25,.25,.6,.6],null,t,l===0?.03:l===1?.1:.5,l===2?['Prune']:[]);if(r.length>t*1.4&&l>0){const[q]=MS.simplifySloppy(idx,p.pos,3,null,t,.8);if(q.length)r=q;}if(r.length)idx=r;}
      for(const i of idx)lods[l].push(i+p.base);}}
  const AT=near?1024:512;const dens=p=>p.cls===4?3.2:p.cls===2?2.0:p.cls===1?.75:p.hair?.8:1;const tiles=parts.map(p=>{let u0=9,v0=9,u1=-9,v1=-9,aU=0,a3=0;const a=V(),b=V(),c=V();for(let i=0;i<p.I.length;i+=3){const T=[p.I[i],p.I[i+1],p.I[i+2]],[q,r,s]=T;for(const k of T){u0=Math.min(u0,p.uv[k*2]);u1=Math.max(u1,p.uv[k*2]);v0=Math.min(v0,p.uv[k*2+1]);v1=Math.max(v1,p.uv[k*2+1]);}a.fromArray(p.pos,q*3);b.fromArray(p.pos,r*3).sub(a);c.fromArray(p.pos,s*3).sub(a);a3+=b.cross(c).length()/2;aU+=Math.abs((p.uv[r*2]-p.uv[q*2])*(p.uv[s*2+1]-p.uv[q*2+1])-(p.uv[s*2]-p.uv[q*2])*(p.uv[r*2+1]-p.uv[q*2+1]))/2;}
    if(p.kind==='flat'&&!p.vcol||aU<1e-7)return{p,flat:1,w:0,h:.0001,b:[0,0,1,1]};const s=Math.sqrt(a3/aU)*dens(p);let w=(u1-u0)*s,h=(v1-v0)*s;if(p.vcol)w=h=.05;return{p,w:Math.min(w,1.6),h:Math.min(h,1.6),b:[u0,v0,u1,v1]};});
  let S=1.2,ok=false;const pad=3/AT;while(!ok){let x=0,y=0,row=0;ok=true;for(const t of[...tiles].sort((a,b)=>b.h-a.h)){const w=t.flat?6/AT:t.w*S+pad*2,h=t.flat?6/AT:t.h*S+pad*2;if(w>1){ok=false;break;}if(x+w>1){x=0;y+=row;row=0;}if(y+h>1){ok=false;break;}t.x=x;t.y=y;t.W=w;t.H=h;x+=w;row=Math.max(row,h);}if(!ok)S*=.97;}
  const rt=new THREE.WebGLRenderTarget(AT*2,AT*2,{type:THREE.UnsignedByteType,depthBuffer:false});ren.setRenderTarget(rt);ren.setClearColor(0x808080,1);ren.autoClear=false;ren.clear();const sc=new THREE.Scene(),cm=new THREE.Camera(),mesh=new THREE.Mesh(new THREE.BufferGeometry(),flatMat);mesh.frustumCulled=false;sc.add(mesh);
  const uvOut=new Float32Array(base*2),f=flatMat.uniforms;for(const t of tiles){const p=t.p;
    if(t.flat){const q=new THREE.PlaneGeometry(1,1);q.setAttribute('acl',new THREE.BufferAttribute(new Float32Array(16),4));q.setAttribute('vcol',new THREE.BufferAttribute(new Float32Array(12).fill(1),3));mesh.geometry=q;f.k.value=3;f.hasT.value=0;f.cut.value=0;f.c1.value.copy(p.c1);f.r.value.set(t.x,t.y,t.W,t.H);f.R.value.set(0,0,1,1);f.o.value.set(0,0);f.vc.value=0;ren.render(sc,cm);for(let i=0;i<p.n;i++){uvOut[(p.base+i)*2]=t.x+t.W/2;uvOut[(p.base+i)*2+1]=t.y+t.H/2;}continue;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p.pos,3));g.setAttribute('uv',new THREE.BufferAttribute(p.uv,2));g.setAttribute('acl',p.acl||new THREE.BufferAttribute(new Float32Array(p.n*4),4));g.setAttribute('vcol',new THREE.BufferAttribute(p.vcol?Float32Array.from({length:p.n*3},(_,i)=>p.vcol.getComponent(i/3|0,i%3)):new Float32Array(p.n*3).fill(1),3));g.setIndex(p.I);
    const r=[t.x+pad,t.y+pad,t.W-pad*2,t.H-pad*2],[u0,v0,u1,v1]=t.b,du=Math.max(1e-6,u1-u0),dv=Math.max(1e-6,v1-v0);mesh.geometry=g;f.k.value={mask:0,skin:1,tex:2,flat:3}[p.kind];f.hasT.value=p.map?1:0;f.t.value=p.map;f.hair.value=p.hair;f.cut.value=p.cut;f.vc.value=p.vcol?1:0;f.c1.value.copy(p.c1);f.c2.value.copy(p.c2);f.c3.value.copy(p.c3);f.r.value.set(...r);f.R.value.set(u0,v0,1/du,1/dv);
    const e=.5/AT;for(const d of[4,2.5,1.2])for(let a=0;a<8;a++){f.o.value.set(Math.cos(a*.785)*e*d,Math.sin(a*.785)*e*d);ren.render(sc,cm);}f.o.value.set(0,0);ren.render(sc,cm);
    for(let i=0;i<p.n;i++){uvOut[(p.base+i)*2]=r[0]+(p.uv[i*2]-u0)/du*r[2];uvOut[(p.base+i)*2+1]=r[1]+(p.uv[i*2+1]-v0)/dv*r[3];}}
  const px=new Uint8Array(AT*AT*16);ren.readRenderTargetPixels(rt,0,0,AT*2,AT*2,px);ren.setRenderTarget(null);rt.dispose();const c=document.createElement('canvas');c.width=c.height=AT;const x=c.getContext('2d'),id=x.createImageData(AT,AT);for(let y=0;y<AT;y++)for(let X=0;X<AT;X++)for(let k=0;k<4;k++){const o=(y*2*AT*2+X*2)*4+k;id.data[(y*AT+X)*4+k]=(px[o]+px[o+4]+px[o+AT*8]+px[o+AT*8+4]+2)>>2;}x.putImageData(id,0,0);const img=(await new Promise(r=>c.toBlob(r,'image/webp',.86)));
  const map=new Map();for(const l of lods)for(const i of l)if(!map.has(i))map.set(i,map.size);const n=map.size,P=new Int16Array(n*3),NN=new Int8Array(n*4),UV=new Uint16Array(n*2),SI=new Uint8Array(n*4),SW=new Uint8Array(n*4);
  for(const p of parts)for(let i=0;i<p.n;i++){const k=map.get(p.base+i);if(k===undefined)continue;for(let q=0;q<3;q++){P[k*3+q]=Math.round(p.pos[i*3+q]*12000);NN[k*4+q]=Math.round(p.nor[i*3+q]*127);}NN[k*4+3]=p.cls;UV[k*2]=Math.round(uvOut[(p.base+i)*2]*65535);UV[k*2+1]=Math.round(uvOut[(p.base+i)*2+1]*65535);let s=0;for(let q=0;q<4;q++){SI[k*4+q]=p.si[i*4+q];SW[k*4+q]=Math.round(p.sw[i*4+q]*255);s+=SW[k*4+q];}SW[k*4]+=255-s;}
  const bones=KB.map((b,i)=>{if(!i)return{n:b,p:-1,r:[0,0,0]};let par=J[b].parent;while(par&&!kept.has(par)&&par!==pb)par=par.parent;const inv=bw.get(J[b]).clone().invert(),rest=b==='hips'?HIP.toArray():J[b].userData.rest.toArray();return{n:b,p:b==='hips'?0:kept.get(par),r:rest.map(q=>+q.toFixed(5)),inv:inv.elements.map(q=>+q.toFixed(5))};});
  const frames=[],clips={},FS=(KB.length-1)*4+4;const snap=()=>{for(const b of KB.slice(1)){const q=J[b].quaternion;frames.push(q.x*32767,q.y*32767,q.z*32767,q.w*32767);}frames.push(J.hips.position.x*10000,J.hips.position.y*10000,J.hips.position.z*10000,0);};
  const add=(nm,list)=>{clips[nm]=[frames.length/FS,list.length];for(const q of list){q();snap();}},po=(a,b,c)=>()=>A.pose(root,a,b,c);
  // metres (for a body 1.7 m tall) covered by one walk cycle when the foot on the ground does not slide
  let stride;if(!wheel){const z=[],v=V(),k=opts.height/1.7,w=/^kid/.test(name)?'walkKid':'walk';for(let i=0;i<48;i++){A.pose(root,w,1,i/48);root.updateMatrixWorld(true);v.set(0,-U.T.ankleL[1]*.9,.05).applyMatrix4(J.ankleL.matrixWorld);z.push([v.z/k,v.y/k]);}const low=Math.min(...z.map(q=>q[1]));let s=0,c=0;for(let i=0;i<48;i++){const a=z[i],b=z[(i+1)%48];if(a[1]<low+.03&&b[1]<low+.03&&b[0]<a[0]){s+=a[0]-b[0];c++;}}stride=+(s/c*48).toFixed(3);}
  if(wheel)add('sit',[po('sit')]);else{const kd=/^kid/.test(name);add('stand',[po('stand')]);add('walk',Array.from({length:12},(_,i)=>po(kd?'walkKid':'walk',1,i/12+.75)));/* phase 0 = the right foot touches the ground, as in play/js/gait.js */add('run',Array.from({length:12},(_,i)=>po('run',1,i/12)));for(const k of['sit','wave','point','shrug','cheer','hold','phone','crossed','hipHands','think',...(kd?['fall','photo','carryTray','sitEat']:[])])add(k,[po(k)]);if(kd){add('jump',[.1,.35,.6].map(u=>po('jump',1,u)));add('swim',Array.from({length:8},(_,i)=>po('swim',1,i/8)));}}
  const I=lods.map(l=>{const d=new Int32Array(l.length);let q=0;l.forEach((v,i)=>{const a=map.get(v);d[i]=a-q;q=a;});return d;});
  const planes=(a,s,delta)=>{const o=new a.constructor(a.length),n=a.length/s;for(let k=0;k<s;k++){let q=0;for(let i=0;i<n;i++){o[k*n+i]=delta?a[i*s+k]-q:a[i*s+k];q=a[i*s+k];}}return o;};
  const bufs=[planes(P,3,1),planes(UV,2,1),Int16Array.from(frames.map(Math.round)),planes(NN,4),planes(SI,4),planes(SW,4),...I],pad4=u=>{const r=new Uint8Array(Math.ceil(u.byteLength/4)*4);r.set(new Uint8Array(u.buffer,u.byteOffset,u.byteLength));return r;};const all=bufs.map(pad4),bin=new Uint8Array(all.reduce((s,a)=>s+a.length,0));let o=0;const off=[];for(const a of all){bin.set(a,o);off.push(o);o+=a.length;}
  const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);};scene.remove(root);
  return{src:srcTris,bin:b64(bin),img:b64(new Uint8Array(await img.arrayBuffer())),head:{v:n,off,lod:I.map(i=>[0,i.length]),nf:frames.length/FS,clips,bones,stride,scale:+(opts.height/1.7).toFixed(4),h:opts.height,atlas:AT,wheel}};}
// star-shaped bumpy surface around thousands of tiny curls
function shell(p){const c=V();for(let i=0;i<p.n;i++)c.add(V().fromArray(p.pos,i*3));c.divideScalar(p.n);const D=[];for(let i=0;i<p.n;i++){const v=V().fromArray(p.pos,i*3).sub(c),l=v.length()||1e-6;D.push([v.x/l,v.y/l,v.z/l,l,i]);}
  const g0=new THREE.IcosahedronGeometry(1,11).attributes.position,key=new Map(),pos=[],idx=[],src=[];for(let i=0;i<g0.count;i++){const k=[g0.getX(i),g0.getY(i),g0.getZ(i)].map(q=>q.toFixed(4)).join();if(!key.has(k)){key.set(k,pos.length/3);const d=V().fromBufferAttribute(g0,i);let r=0,s=0,best=-1;for(const e of D){const q=e[0]*d.x+e[1]*d.y+e[2]*d.z;if(q>.9965&&e[3]>r){r=e[3];s=e[4];}if(q>best){best=q;if(!r)s=e[4];}}if(!r)r=.02;pos.push(c.x+d.x*r,c.y+d.y*r,c.z+d.z*r);src.push(s);}idx.push(key.get(k));}
  const n=src.length,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const nor=Float32Array.from(g.attributes.normal.array),uv=new Float32Array(n*2),si=new Uint8Array(n*4),sw=new Float32Array(n*4);src.forEach((s,i)=>{for(let q=0;q<4;q++){si[i*4+q]=p.si[s*4+q];sw[i*4+q]=p.sw[s*4+q];}const d=V(pos[i*3]-c.x,pos[i*3+1]-c.y,pos[i*3+2]-c.z).normalize(),q=V().fromArray(nor,i*3).lerp(d,.35).normalize();nor.set([q.x,q.y,q.z],i*3);});
  return{...p,pos:Float32Array.from(pos),nor,uv,si,sw,I:idx,n,kind:'flat',map:null,cut:0,acl:null};}
