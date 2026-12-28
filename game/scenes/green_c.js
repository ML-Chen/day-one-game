import {loadCity} from '/lib/city.js';import {romance} from '/lib/romance.js';
// real tree positions in the city, at eye level. q: p, l, look, az, season
export async function build(ctx){const {THREE,scene,q}=ctx,n=(s,d)=>(s||d).split(',').map(Number),p=n(q.p,'-748,1.8,350'),l=n(q.l,'-700,9,250');await romance(ctx,q.look||'gold',{sunAz:+(q.az||250),size:90,target:[(p[0]+l[0])/2,0,(p[2]+l[2])/2]});
 await loadCity(ctx,{night:+(q.night||.1),trees:{season:q.season||'summer'}});const c=new THREE.PerspectiveCamera(+(q.f||50),1,.1,9000);c.position.set(...p);c.lookAt(...l);return{camera:c};}
