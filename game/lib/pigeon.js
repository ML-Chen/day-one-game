import * as THREE from 'three';import {mesh,smin,smax,ell,cone} from '/lib/sdf.js';
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// Real pigeon proportions, about 0.33 m tall, faces +z. buckle 0..1 bends the legs. shock opens the beak.
export function pigeon({buckle=0,shock=0,res=150,legScale=1}={}){const g=new THREE.Group();const drop=buckle*.045;
  const f=(x,y,z)=>{const ax=Math.abs(x);let d=ell(ax,y,z,0,.168,-.005,.061,.066,.108);d=smin(d,ell(ax,y,z,0,.178,.05,.05,.058,.055),.05);d=smin(d,cone(ax,y,z,[0,.205,.066],[0,.272,.083],.041,.0235),.045);d=smin(d,ell(ax,y,z,0,.29,.089,.0245,.0255,.029),.018);
    // tail: flat fan
    {const t=Math.min(1,Math.max(0,(-z-.07)/.13)),w=.024+.018*t,ty=.168-.42*(-z-.07)*.55;const q=Math.max(Math.abs(y-ty)-.0055,ax-w,-z-.205,z+.05);d=smin(d,q,.02);}
    // wings lie on the body, tips cross the tail
    {const zz=z+.035,yy=y-.178+zz*-.12;const q=ell(ax,yy,zz,.052,0,0,.017,.043,.105);const tip=cone(ax,y,z,[.045,.172,-.08],[.020,.150,-.178],.022,.005);d=smin(d,smin(q,tip,.02),.006);}
    // thighs
    d=smin(d,ell(ax,y,z,.027,.115,.008,.02,.03,.022),.02);return d;};
  const col=(x,y,z,nx,ny,nz)=>{const ax=Math.abs(x);let c=[.36,.39,.45];const neck=ss(.195,.225,y)*(1-ss(.262,.272,y))*ss(.0,.03,z);const ir=.5+.5*Math.sin(nx*5+y*70);c=mix(c,mix([.05,.30,.22],[.32,.10,.33],ir),neck*.85);c=mix(c,[.26,.29,.35],ss(.262,.275,y));
    const wing=ss(.052,.058,ax)*(y>.13?1:0)*(z<.05?1:0);if(wing){c=mix(c,[.60,.63,.67],.9);const u=z+(y-.178)*.6;for(const b of[-.062,-.098])if(Math.abs(u-b)<.0085)c=[.08,.085,.1];}
    if(z<-.12&&ax<.05){c=mix(c,[.42,.45,.51],.6);if(z<-.178)c=[.09,.095,.11];}
    const fe=.93+.10*Math.sin(z*420+Math.cos(ax*380)*1.6)*Math.sin(y*380+z*90);return c.map(v=>v*fe);};
  const body=new THREE.Mesh(mesh(f,[-.09,.05,-.215],[.09,.33,.13],res,col),new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.62,sheen:.6,sheenRoughness:.4,sheenColor:new THREE.Color(.5,.55,.7),iridescence:.25,iridescenceIOR:1.6}));
  const B=new THREE.Group();B.add(body);const S=(r,c,p,o={})=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,32,20),new THREE.MeshStandardMaterial({color:c,roughness:.25,...o}));m.position.set(...p);return m;};
  for(const s of[-1,1]){const E=new THREE.Group();E.position.set(s*.0205,.2945,.0945);E.rotation.y=s*1.05;const k=1+shock*.55;const rim=S(.0082*k,0xc9c3bd,[0,0,0],{roughness:.6});rim.scale.z=.6;const iris=S(.0072*k,0xf07a18,[0,0,.0022*k]);iris.scale.z=.7;const pu=S(.0040*k*(1-shock*.25),0x050505,[0,0,.0049*k],{roughness:.05});pu.scale.z=.6;const hi=S(.0013*k,0xffffff,[.0016,.002,.0068*k],{emissive:0xffffff,emissiveIntensity:1.2});E.add(rim,iris,pu,hi);B.add(E);}
  const beak=(up)=>{const h=new THREE.Mesh(new THREE.ConeGeometry(.0068,.027,20),new THREE.MeshStandardMaterial({color:0x3b3436,roughness:.4}));h.rotation.x=Math.PI/2+(up?.12-shock*.14:.18+shock*.55);h.scale.set(1,1,up?.75:.5);h.position.set(0,.284+(up?.0015+shock*.002:-.003-shock*.0045),.127-(up?0:.002+shock*.002));return h;};B.add(beak(true),beak(false));
  for(const s of[-1,1])B.add(S(.0046,0xe6e2dd,[s*.003,.289,.1165],{roughness:.8}));
  B.position.y=-drop;B.rotation.z=buckle*.10;B.rotation.x=buckle*-.05;g.add(B);
  const pink=new THREE.MeshStandardMaterial({color:0xc4483f,roughness:.55});
  for(const s of[-1,1]){const hip=new THREE.Vector3(s*(.027),.10-drop+(s*buckle*.004),.008),foot=new THREE.Vector3(s*(.027+buckle*.045),.004,.012+buckle*s*.02);const bow=new THREE.Vector3(s*(.027+buckle*.075),.058-drop*.45,.004-buckle*.03);
    const c=new THREE.QuadraticBezierCurve3(hip,bow.clone().multiplyScalar(1).lerp(hip.clone().lerp(foot,.5),1-Math.min(1,buckle*1.2)),foot);const r=.0046*legScale;g.add(new THREE.Mesh(new THREE.TubeGeometry(c,40,r,14),pink));
    const kn=S(r*1.45,0xb8403a,c.getPoint(.52).toArray(),{roughness:.55});g.add(kn);for(let i=1;i<12;i++){const t=.5+i*.04,p=c.getPoint(t),ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.01,r*.13,6,18),pink);ring.position.copy(p);ring.lookAt(p.clone().add(c.getTangent(t)));g.add(ring);}
    for(const[a,l]of[[-.45,.036],[0,.044],[.45,.036],[Math.PI,.02]]){const aa=a+s*(.15+buckle*.5),dir=new THREE.Vector3(Math.sin(aa),0,Math.cos(aa));const e=foot.clone().addScaledVector(dir,l);const tc=new THREE.CatmullRomCurve3([foot,foot.clone().addScaledVector(dir,l*.5).setY(.0065),e.clone().setY(.0028)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(tc,14,r*.68,10),pink));const cl=new THREE.Mesh(new THREE.ConeGeometry(.0024,.008,10),new THREE.MeshStandardMaterial({color:0x2a2424,roughness:.4}));cl.position.copy(e).setY(.0026).addScaledVector(dir,.003);cl.rotation.set(Math.PI/2,0,0);cl.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);g.add(cl);}}
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});return g;}
