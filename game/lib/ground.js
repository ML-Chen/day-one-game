// Which spots on the map are lawn? Uses the real park and planting shapes from the city data.
export async function lawns(cx,cz,R){const J=await (await fetch('/data/city.json')).json(),gb=new Float32Array(await (await fetch('/data/ground.bin')).arrayBuffer()),a=gb.subarray(J.ground.green[0],J.ground.green[0]+J.ground.green[1]),T=[];
 for(let i=0;i<a.length;i+=6){const t=a.subarray(i,i+6),x0=Math.min(t[0],t[2],t[4]),x1=Math.max(t[0],t[2],t[4]),z0=Math.min(t[1],t[3],t[5]),z1=Math.max(t[1],t[3],t[5]);if(x1>cx-R&&x0<cx+R&&z1>cz-R&&z0<cz+R)T.push([t,x0,x1,z0,z1]);}
 const s=(ax,az,bx,bz,x,z)=>(bx-ax)*(z-az)-(bz-az)*(x-ax);
 return (x,z)=>{for(const [t,x0,x1,z0,z1] of T){if(x<x0||x>x1||z<z0||z>z1)continue;const a=s(t[0],t[1],t[2],t[3],x,z),b=s(t[2],t[3],t[4],t[5],x,z),c=s(t[4],t[5],t[0],t[1],x,z);if((a>=0&&b>=0&&c>=0)||(a<=0&&b<=0&&c<=0))return true;}return false;};}
