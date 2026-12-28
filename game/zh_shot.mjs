import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');import http from 'http';import fs from 'fs';import path from 'path';
const R='./site',T={html:'text/html',css:'text/css',js:'text/javascript',jpg:'image/jpeg',mp3:'audio/mpeg'};
const s=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)}})}).listen(0);
const port=s.address().port,b=await chromium.launch(),out='./shots/';
for(const [w,h,scheme,n] of [[1280,800,'light','zh_w'],[390,844,'dark','zh_m']]){const p=await b.newPage({viewport:{width:w,height:h},colorScheme:scheme});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(`http://localhost:${port}/`,{waitUntil:'load'});await p.evaluate(async()=>{document.querySelectorAll('img').forEach(i=>i.loading='eager');for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)});await p.waitForTimeout(500);
 console.log(n,await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));await p.locator('#f-lane').screenshot({path:out+n+'1.png'});await p.locator('#chinese').screenshot({path:out+n+'2.png'});await p.close()}
await b.close();s.close();
