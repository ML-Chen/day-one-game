import * as A from '/lib/anime.js';
export async function build(ctx){const {THREE,scene,q}=ctx;await A.ready(ctx);await ctx.setSky('kloofendal_48d_partly_cloudy_puresky',{sunAz:145,shadowSize:4,sunIntensity:4,background:false});scene.background=new THREE.Color(0x9fb3c6);
 const L=[{MTH_Fun:.5},{MTH_Up:1},{MTH_Joy:1},{MTH_A:.5},{MTH_A:.4,MTH_Fun:.6},{MTH_E:.6},{MTH_I:.6},{MTH_I:.4,MTH_Fun:.5}];L.forEach((raw,i)=>{const p=A.CAST[q.n||'friend']({face:{jaw:.94,mouth:'smile',brow:'up',raw}});p.position.set((i%4-1.5)*.26,-(i>>2)*.30-p.userData.opts.height*.905,(i>>2)*.25);scene.add(p)});
 const camera=new THREE.PerspectiveCamera(20,1,.05,100);camera.position.set(0,-.15,1.75);camera.lookAt(0,-.15,0);ctx.look.ao=0;ctx.look.fog.density=0;ctx.look.exposure=.9;return {camera};}
