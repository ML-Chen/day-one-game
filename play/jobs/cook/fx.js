// Steam, flames, sparks, drops, hearts: all soft pictures in one draw call.
import * as THREE from 'three';import {V,lin,clamp,lerp,TAU} from './geo.js';import {G} from './mat.js';
const N=300,P=[];let g,aP,aC,aT;export let mesh;export const T={puff:0,star:1,ring:2,drop:3,glow:4,flame:5,heart:6,note:7,dot:8,zz:9,shard:10};
export function initFx(scene){g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const A=n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a;};aP=A('iP');aC=A('iC');aT=A('iT');
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uTime:G.uTime},
   vertexShader:`attribute vec4 iP,iC,iT;varying vec2 vU;varying vec4 vC,vT;void main(){vU=position.xy;vC=iC;vT=iT;vec4 c=viewMatrix*vec4(iP.xyz,1.);float a=iT.y;vec2 q=position.xy*iP.w*vec2(1.,iT.w);q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));c.xy+=q;gl_Position=projectionMatrix*c;}`,
   fragmentShader:`uniform float uTime;varying vec2 vU;varying vec4 vC,vT;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vU),a=0.;vec3 c=vC.rgb;int k=int(vT.x+.5);
 if(k==0){float q=n(vU*1.7+vec2(vT.y*7.,-uTime*.5))*.6+n(vU*3.6-uTime*.3)*.4;a=smoothstep(1.,.12,r+.55*(q-.5))*(.55+.6*q);}
 else if(k==1){float d=abs(vU.x)*abs(vU.y);a=smoothstep(.055,.0,d)*smoothstep(1.,.3,r)+smoothstep(.35,0.,r);}
 else if(k==2){a=smoothstep(.12,.0,abs(r-.82));}
 else if(k==3){vec2 q=vU;q.x*=1.+max(q.y,0.)*1.6;float d=length(q-vec2(0.,-.2));a=smoothstep(.72,.62,d);c=mix(c,vec3(1.),smoothstep(.22,.1,length(q-vec2(-.22,.02)))*.8);}
 else if(k==4){a=pow(max(1.-r,0.),2.2);}
 else if(k==5){float q=n(vec2(vU.x*2.+vT.y*9.,vU.y*1.6-uTime*5.));float y=vU.y*.5+.5;float w=(1.-y)*sqrt(max(y,0.))*1.5+.05;float d=abs(vU.x+(q-.5)*y*.9)/w;a=smoothstep(1.,.35,d)*smoothstep(0.,.10,y)*smoothstep(1.,.7,y);c=mix(c,vec3(1.,.95,.7),smoothstep(.7,0.,d)*(1.-y));}
 else if(k==6){vec2 q=vU*1.15;q.y-=.12;float t=q.x*q.x+q.y*q.y-.5;a=smoothstep(.02,-.02,t*t*t-q.x*q.x*q.y*q.y*q.y*1.1);c=mix(c,vec3(1.),smoothstep(.3,.1,length(vU-vec2(-.35,.35)))*.55);}
 else if(k==7){float d=length((vU-vec2(-.25,-.55))*vec2(1.,1.35));a=smoothstep(.34,.28,d);a=max(a,step(abs(vU.x-.04),.06)*step(-.55,vU.y)*step(vU.y,.72));a=max(a,step(.04,vU.x)*step(vU.x,.5)*step(abs(vU.y-.6+vU.x*.55),.10));}
 else if(k==8){a=smoothstep(1.,.8,r);c=mix(c,vec3(1.),smoothstep(.5,.1,length(vU-vec2(-.3,.35)))*.5);}
 else if(k==9){float z=step(abs(vU.y-.6),.12)*step(abs(vU.x),.6)+step(abs(vU.y+.6),.12)*step(abs(vU.x),.6)+step(abs(vU.x-vU.y),.16)*step(abs(vU.y),.6);a=clamp(z,0.,1.);}
 else{a=step(abs(vU.x)+abs(vU.y)*.6,.8);}
 a*=vC.a;if(a<.003)discard;c=pow(c,vec3(1./2.2))*a;gl_FragColor=vec4(c,a*(1.-vT.z));
}`});
  mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=20;scene.add(mesh);g.instanceCount=0;}
// o: x,y,z, vx,vy,vz, life, size, grow, color, a, type, rot, vr, add, grav, drag, stretch, fade('io'), floor
export function emit(o){if(P.length>=N)P.shift();const c=typeof o.c==='number'?lin(o.c):o.c||[1,1,1];P.push({t:0,life:1,size:.02,grow:0,vx:0,vy:0,vz:0,a:1,type:0,rot:0,vr:0,add:0,grav:0,drag:0,st:1,...o,c});return P[P.length-1];}
const rn=(a=1)=>(Math.random()-.5)*2*a;
export const steam=(x,y,z,k=1,c=0xfff0e0)=>emit({x:x+rn(.03)*k,y,z:z+rn(.03)*k,vx:rn(.012),vy:.10+Math.random()*.07,vz:rn(.012),life:1.7+Math.random()*1.1,size:.018*k,grow:.045*k,c,a:.15,type:0,rot:Math.random()*6,vr:rn(.4),drag:.4,io:1});
export const smoke=(x,y,z,k=1)=>emit({x:x+rn(.02),y,z:z+rn(.02),vy:.16,vx:rn(.02),life:1.8,size:.02*k,grow:.07*k,c:0x3a302c,a:.42,type:0,rot:Math.random()*6,vr:rn(.5),io:1});
export function burst(x,y,z,n,o={}){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=(o.s??.35)*(.4+Math.random()*.8);emit({x,y,z,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:(o.up??.5)*(.5+Math.random()*.8),grav:o.grav??1.6,life:(o.life??.6)*(.7+Math.random()*.6),size:(o.size??.005)*(.6+Math.random()*.8),c:Array.isArray(o.cs)?o.cs[i%o.cs.length]:o.c??0xffffff,type:o.type??8,add:o.add??0,rot:Math.random()*6,vr:rn(4),floor:o.floor,a:o.a??1});}}
export const sparkle=(x,y,z,n=8,c=0xffe08a)=>{for(let i=0;i<n;i++){const a=i/n*TAU+Math.random();emit({x:x+Math.cos(a)*.03,y:y+Math.random()*.03,z:z+Math.sin(a)*.03,vx:Math.cos(a)*.10,vy:.10+Math.random()*.12,vz:Math.sin(a)*.10,life:.6+Math.random()*.4,size:.012+Math.random()*.010,c,type:1,add:.8,vr:rn(3),drag:1.5});}};
export const ring=(x,y,z,s=.05,c=0xffe08a)=>emit({x,y,z,life:.45,size:s*.3,grow:s*2.4,c,type:2,add:.6,a:.8});
export const hearts=(x,y,z,n=5)=>{for(let i=0;i<n;i++)emit({x:x+rn(.08),y:y+rn(.03),z:z+.02,vx:rn(.05),vy:.16+Math.random()*.12,life:1.3+Math.random()*.6,size:.018+Math.random()*.014,c:[0xff4a78,0xff8a5a,0xffc04a][i%3],type:6,rot:rn(.3),io:1,delay:i*.09});};
export const count=()=>P.length;const still=[];export const keep=o=>{still.push({st:1,rot:0,add:0,a:1,type:4,on:true,...o,c:lin(o.c)});return still[still.length-1];};
export function update(dt){let n=0;const put=(x,y,z,s,c,a,t,r,ad,st)=>{const i=n*4;aP.array[i]=x;aP.array[i+1]=y;aP.array[i+2]=z;aP.array[i+3]=s;aC.array[i]=c[0];aC.array[i+1]=c[1];aC.array[i+2]=c[2];aC.array[i+3]=a;aT.array[i]=t;aT.array[i+1]=r;aT.array[i+2]=ad;aT.array[i+3]=st;n++;};
  for(const s of still)if(s.on&&n<N)put(s.x,s.y,s.z,s.size,s.c,s.a*(s.k?s.k():1),s.type,s.rot,s.add,s.st);
  for(let i=P.length-1;i>=0;i--){const p=P[i];if(p.delay>0){p.delay-=dt;continue;}p.t+=dt;if(p.t>=p.life){P.splice(i,1);continue;}const d=Math.exp(-dt*p.drag);p.vx*=d;p.vy=p.vy*d-p.grav*dt;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.floor!=null&&p.y<p.floor){p.y=p.floor;p.vx=p.vy=p.vz=0;p.grav=0;}p.rot+=p.vr*dt;p.size+=p.grow*dt;const u=p.t/p.life;const f=p.io?Math.min(1,u*5)*(1-u):Math.min(1,(1-u)*2.5);if(n<N)put(p.x,p.y,p.z,p.size,p.c,p.a*f,p.type,p.rot,p.add,p.st);}
  g.instanceCount=n;aP.needsUpdate=aC.needsUpdate=aT.needsUpdate=true;}
