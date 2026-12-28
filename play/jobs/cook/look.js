// first look at the room
import * as THREE from 'three';import {paintAtlas} from './tex.js';import {uber,G} from './mat.js';import {buildSet,export_seats,TABLES,FD} from './set.js';import {loadFolk,Person} from './folk.js';import * as V3 from './view.js';import {V} from './geo.js';
const q=new URLSearchParams(location.search);
const c=document.getElementById('view');V3.initView(c);const map=paintAtlas();const t0=performance.now();const {S,H,Gl}=buildSet();console.log('set',(performance.now()-t0|0)+'ms','tris',S.i.length/3,H.i.length/3,Gl.i.length/3);
const m=uber({map});const a=new THREE.Mesh(S.geometry(),m),h=new THREE.Mesh(H.geometry(),m);a.castShadow=a.receiveShadow=h.castShadow=h.receiveShadow=true;V3.scene.add(a,h);const gl=new THREE.Mesh(Gl.geometry(),uber({map,transparent:true,opacity:.35,key:'gl'}));gl.renderOrder=5;V3.scene.add(gl);
V3.shot('work',[[0,.90,.80],[0,.02,-.24],70],[[0,.70,1.02],[0,.12,-.62],50]);V3.shot('room',[[0,.75,-.1],[0,.35,-2],60],[[0,.62,.2],[0,.35,-2],46]);V3.shot('abel',[[-.55,.55,-.75],[-1.12,.38,-2.1],44],[[-.55,.55,-.75],[-1.12,.33,-2.1],40]);
await loadFolk(['abel','pip','mum','theo','june','crit']);const P=[];for(const s of export_seats){const p=new Person(s.who);p.root.position.set(s.x,FD,s.z);p.root.rotation.y=s.turn;p.seat=s;V3.scene.add(p.root);P.push(p);}
G.uL0.value.set(0,.8,-.58,.5);G.uL1.value.set(-.6,1.0,-1.8,.8);G.uL2.value.set(.6,1.0,-1.8,.8);
V3.E.t=V3.E.to=+(q.get('t')||0);V3.evening(0);V3.go(q.get('shot')||'work',3,true);V3.resize();
const F=q.get('face');for(const p of P){if(F)p.face(F);for(let i=0;i<30;i++)p.update(.05);}
V3.aim(.01,0);V3.ren.shadowMap.needsUpdate=true;V3.ren.render(V3.scene,V3.cam);console.log('calls',V3.ren.info.render.calls,'tris',V3.ren.info.render.triangles);window.__ready=1;
