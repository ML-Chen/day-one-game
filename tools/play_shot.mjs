// Open play/ in a headless browser, optionally run a script file against it, save screenshots.
// node tools/play_shot.mjs "<query>" <out prefix> [script.js] [w] [h]   script gets (page, shot, g) helpers
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const require=createRequire('/');let pw;try{pw=require('playwright')}catch{pw=createRequire(import.meta.url)(process.execPath.replace(/bin\/node$/,'lib/node_modules/playwright'))}
const [,,query='',out='shot',script='',w='960',h='540']=process.argv;const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const mime={js:'text/javascript',html:'text/html',css:'text/css',jpg:'image/jpeg',png:'image/png',webp:'image/webp',json:'application/json',mp3:'audio/mpeg'};let bytes=0;const files=[];
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0].replace(/^\/sub/,'')));fs.readFile(f,(e,b)=>{if(e){s.writeHead(404);s.end();console.log('404',q.url);return}bytes+=b.length;files.push([f.slice(root.length),b.length]);s.writeHead(200,{'content-type':mime[f.split('.').pop()]||'application/octet-stream'});s.end(b)})}).listen(0);
const t0=Date.now(),el=()=>((Date.now()-t0)/1000).toFixed(1)+'s';const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h},hasTouch:query.includes('phone')});p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver/.test(t))console.log('>',t.slice(0,1800))});p.on('pageerror',e=>console.log('PAGEERR',e.message,e.stack?.slice(0,600)));p.on('request',r=>{if(!r.url().startsWith('http://localhost')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))console.log('OUTSIDE',r.url())});
await p.goto(`http://localhost:${srv.address().port}/sub/play/index.html?manual&${query}`);
await p.waitForFunction('(window.__g&&window.__g.ready)||window.__fail',null,{timeout:120000});console.log('ready',el(),'bytes',bytes);const first=bytes;
await p.waitForFunction('window.__g.far||window.__fail',null,{timeout:40000});
const shot=async n=>{await p.screenshot({path:out+(n?'_'+n:'')+'.png',timeout:60000});console.log('saved',out+(n?'_'+n:'')+'.png',el());};
const step=(n=1,dt=1/30)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)__g.frame(dt);return 0},[n,dt]);
const info=()=>p.evaluate(()=>{const i=__g.renderer.info;return {calls:i.render.calls,tris:i.render.triangles,geos:i.memory.geometries,tex:i.memory.textures,x:__g.P.x.toFixed(1),z:__g.P.z.toFixed(1)}});
if(script){const f=(await import(path.resolve(script))).default;await f({p,shot,step,info,files,first,total:()=>bytes,el});}else{await step(2);await shot('');console.log(JSON.stringify(await info()));}
await b.close();srv.close();process.exit(0);
