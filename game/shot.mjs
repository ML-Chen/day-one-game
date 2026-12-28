// node shot.mjs <scene> <out.jpg|png> [w=1280] [h=720] [extra query e.g. "style=paint&pr=1.5"]
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch{pw=require(process.execPath.replace(/bin\/node$/,'lib/node_modules/playwright'))}
const [,,scene,out,w='1280',h='720',extra='']=process.argv;const root=path.dirname(new URL(import.meta.url).pathname);
const mime={js:'text/javascript',html:'text/html',jpg:'image/jpeg',png:'image/png',json:'application/json',hdr:'application/octet-stream',bin:'application/octet-stream',woff2:'font/woff2'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f==root+'/'?root+'/index.html':f,(e,b)=>{if(e){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':mime[f.split('.').pop()]||'application/octet-stream'});s.end(b)})}).listen(0);
const t0=Date.now();const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver/.test(t))console.log(t.slice(0,1500))});p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('requestfailed',r=>console.log('REQFAIL',r.url()));p.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))console.log(r.status(),r.url())});
await p.goto(`http://localhost:${srv.address().port}/index.html?scene=${scene}&${extra}`);
await p.waitForFunction('window.__ready||window.__fail',null,{timeout:540000});
await p.screenshot({path:out,...(out.endsWith('jpg')?{type:'jpeg',quality:92}:{}),timeout:120000});await b.close();srv.close();console.log('saved',out,((Date.now()-t0)/1000).toFixed(1)+'s');process.exit(0);
