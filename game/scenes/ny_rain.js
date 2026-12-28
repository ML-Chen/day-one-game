// Late, rainy walk home. A tower that was not there yesterday; robots building it. Nobody explains it.
import {loadCity} from '/lib/city.js';import * as C from '/lib/people.js';import * as N from '/lib/nyset.js';import * as S from '/lib/shanghai.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await C.ready(ctx);
 const cam=(q.p||'-198,1.55,706').split(',').map(Number),l=(q.l||'-166,14,520').split(',').map(Number);
 await ctx.setSky('qwantani_night_puresky',{shadowSize:60,shadowRes:2048,target:[-190,0,680],sunIntensity:.25,sunColor:0x9fb8ff,envIntensity:+(q.env||.16),bgIntensity:+(q.bg||.25),sunDir:[.3,.9,.4]});
 const city=await loadCity(ctx,{night:1,lit:+(q.lit||.2)});const st=N.stage(scene,cam,l),{at,put}=st;
 const mir=S.mirrorPass(ctx,{res:1280,fov:74});const G=city.userData.ground;for(const k of['road','sett','ped','walk'])S.wetPaving(G[k].material,mir,k==='walk'?'.02':'.10');
 // the new tower: steel frame, climbing robots, work lights, two cranes
 {const T=new THREE.Group(),H=+(q.th||330),W=36,cell=6,m=N.M(0x565b64,.55,{metalness:.5}),bm=[];const mat=new THREE.Matrix4(),box=new THREE.BoxGeometry(1,1,1);const push=(x,y,z,a,b,c)=>bm.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(a,b,c)));
  for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){if(i%6&&j%6)continue;push(-W/2+i*cell,H/2,-W/2+j*cell,.6,H,.6);}for(let y=4;y<=H;y+=4.2)for(const s of[-1,1]){push(0,y,s*W/2,W,.45,.45);push(s*W/2,y,0,.45,.45,W);}push(0,H*.47,0,17,H*.94,17);
  const im=new THREE.InstancedMesh(box,m,bm.length);bm.forEach((x,i)=>im.setMatrixAt(i,x));im.frustumCulled=false;T.add(im);
  // finished glass creeping up from below
  const gl=new THREE.Mesh(new THREE.BoxGeometry(W+.6,H*.62,W+.6),new THREE.MeshStandardMaterial({color:0x16202c,roughness:.12,metalness:.4,emissive:0x2c4c74,emissiveIntensity:.18}));gl.position.y=H*.31;T.add(gl);
  const r=N.rng(5),pts=[];for(let i=0;i<340;i++){const y=H*.60+r()*H*.40,s=r()<.5?-1:1,u=(r()-.5)*W;const p=r()<.5?[u,y,s*(W/2+.8)]:[s*(W/2+.8),y,u];pts.push([...p,r()<.7?0xffd9a0:r()<.5?0x9fd8ff:0xff8b3d]);}
  const A=new THREE.InstancedMesh(new THREE.SphereGeometry(.5,8,6),new THREE.MeshBasicMaterial(),pts.length),c=new THREE.Color();pts.forEach((p,i)=>{mat.makeScale(.7+r()*.9,.7+r()*.9,.7+r()*.9);mat.setPosition(p[0],p[1],p[2]);A.setMatrixAt(i,mat);A.setColorAt(i,c.set(p[3]).multiplyScalar(4+r()*8));});A.frustumCulled=false;T.add(A);
  const cr=(x,z,ry)=>{const K=new THREE.Group(),y=N.M(0xf2a81d,.5,{emissive:0xf2a81d,emissiveIntensity:.12});N.add(K,new THREE.BoxGeometry(1.8,46,1.8),y,0,23,0);N.add(K,new THREE.BoxGeometry(58,1.4,1.4),y,18,47,0);N.add(K,new THREE.BoxGeometry(.25,24,.25),y,36,35,0);N.add(K,new THREE.BoxGeometry(7,3,4),y,34,23,0);const b=N.add(K,new THREE.SphereGeometry(1.1,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(12,.8,.5)}),0,49,0);const e=b.clone();e.position.set(46,48,0);K.add(e);K.position.set(x,H,z);K.rotation.y=ry;T.add(K);};cr(-10,-8,.5);cr(12,10,2.5);
  T.position.set(...(q.tw||'-118,0,150').split(',').map(Number));T.rotation.y=.35;scene.add(T);}
 // street life
 for(const[a,b,ry]of[[9,5.2,Math.PI],[22,-6.0,0],[36,5.5,Math.PI],[52,-6.0,0]])N.lamp(scene,at(a,b,.15),{ry:st.face+(b>0?Math.PI*0:Math.PI)+Math.PI/2+(b>0?Math.PI/2:Math.PI/2)-Math.PI/2,I:+(q.lm||13)});
 const wet=(p,col,off=.26)=>{const u=N.brolly(col);u.position.set(-off,1.02*(p.userData.opts?.height||1.65)/1.6,.24);p.add(u);return u;};
 const me=C.CAST.player();C.pose(me,'hold');put(me,5.4,-.9,0,Math.PI*.78);{const u=N.brolly(0xe0a326,{r:.62,h:.95});u.position.copy(at(5.15,-.28,.92));u.rotation.z=.12;scene.add(u);}const rb=N.robot({accent:0xe2574a,mood:'open'});put(rb,5.3,.05,0,Math.PI*1.12);
 const cols=[0x2f6f8c,0xc8442f,0x25304a,0x5e7f5a,0xf2b632,0x7a5a86];let i=0;for(const[a,b,s,ry]of[[10.5,-3.4,21,Math.PI],[14,3.4,32,0],[17,-3.8,43,0],[24,3.6,54,Math.PI],[30,-3.2,65,Math.PI],[38,2.8,76,0]]){const p=C.randomPerson(s);C.pose(p,'walk',1,i*.17%1);put(p,a,b,b>3.3||b<-3.3?.15:0,ry);wet(p,cols[i++%6]);}
 for(const[a,b,ry]of[[13,.9,Math.PI],[19,-1.2,Math.PI],[27,1.4,0]]){const r2=N.robot({accent:[0xf2b632,0x3f8f86,0xe2574a][i++%3]});put(r2,a,b,0,ry);const h=new THREE.PointLight(0xbfe9ff,1.6,5,2);h.position.set(0,.45,.8);r2.add(h);}
 {const b=new THREE.PointLight(0xffc98a,3.2,9,2);b.position.copy(at(4.2,-.4,2.6));scene.add(b);const f=new THREE.PointLight(0xffd2a0,1.8,7,2);f.position.copy(at(3.0,.8,1.6));scene.add(f);}
 const camera=new THREE.PerspectiveCamera(+(q.f||58),1,.1,9000);camera.position.set(...cam);camera.lookAt(...l);camera.updateMatrixWorld();const R=N.rain(scene,camera.position,st.d);mir.render(camera,[R]);
 const L=ctx.look;L.aoRadius=.8;L.exposure=+(q.ex||1.05);L.bloom=+(q.bl||.34);L.bloomThreshold=.9;L.bloomRadius=.75;L.fog={density:+(q.fd||.0016),heightFall:.0018,color:0x2a3550,sun:0x2a3550,sky:.6,max:.86,sunPow:8};L.grade={sat:1.12,con:1.06,vig:.3,tint:[.98,1,1.05],grain:.012};return {camera};}
