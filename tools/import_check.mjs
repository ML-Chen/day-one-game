// Checks that every name a game file imports is really offered by the file it comes from, and that the file exists.
// node tools/import_check.mjs <folder with play files> [files that may be missing, separated by commas]
import fs from 'fs';import path from 'path';
const root=process.argv[2],may=new Set((process.argv[3]||'js/together.js,js/room_home.js,js/pool.js,coop.js').split(',')),bad=[];
const list=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(/^(vendor|test-net|node_modules|tools|src)$/.test(e.name)?[]:list(path.join(d,e.name))):/\.js$/.test(e.name)?[path.join(d,e.name)]:[]);
const names=new Map();function offers(f){if(names.has(f))return names.get(f);const s=fs.readFileSync(f,'utf8'),n=new Set();names.set(f,n);
 for(const m of s.matchAll(/export\s+(?:async\s+)?(?:function\s*\*?|class|const|let|var)\s+([\w$]+)/g))n.add(m[1]);
 for(const m of s.matchAll(/export\s+(?:const|let|var)\s+([^;]*)/g))for(const v of m[1].matchAll(/(?:^|,)\s*([\w$]+)\s*=/g))n.add(v[1]);
 for(const m of s.matchAll(/export\s+(?:const|let)\s*\{([^}]*)\}/g))m[1].split(',').forEach(v=>n.add(v.split(':').pop().split('=')[0].trim()));
 for(const m of s.matchAll(/export\s+(?:const|let|var)\s/g)){let d=0,w='',i=m.index+m[0].length,first=true;for(;i<s.length;i++){const c=s[i];if('([{'.includes(c))d++;if(')]}'.includes(c))d--;if(d===0&&(c===','||first)){const v=/^[,\s]*([\w$]+)\s*=/.exec(s.slice(i,i+80));if(v)n.add(v[1]);first=false;}if(d<0||(d===0&&c===';'))break;}}
 for(const m of s.matchAll(/export\s*\{([^}]*)\}/g))m[1].split(',').forEach(v=>n.add(v.trim().split(/\s+as\s+/).pop()));
 if(/export\s+default/.test(s))n.add('default');if(/export\s*\*/.test(s))n.add('*');return n;}
let count=0;for(const f of list(root)){const s=fs.readFileSync(f,'utf8');
 for(const m of s.matchAll(/import\s*(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s*as\s+[\w$]+)?\s*from\s*['"](\.[^'"]+)['"]/g)){const t=path.resolve(path.dirname(f),m[3].split('?')[0]),r=path.relative(root,t);count++;
  if(!fs.existsSync(t)){if(!may.has(r))bad.push(`${path.relative(root,f)} needs ${r}, which is missing`);continue;}
  const o=offers(t);if(o.has('*'))continue;for(const v of (m[2]||'').split(',').map(v=>v.trim().split(/\s+as\s+/)[0]).filter(Boolean))if(!o.has(v))bad.push(`${path.relative(root,f)} needs "${v}" from ${r}, which does not offer it`);}
 for(const m of s.matchAll(/import\(\s*['"](\.[^'"]+)['"]/g)){const t=path.resolve(path.dirname(f),m[1].split('?')[0]),r=path.relative(root,t);count++;if(!fs.existsSync(t)&&!may.has(r))bad.push(`${path.relative(root,f)} loads ${r}, which is missing`);}}
console.log(bad.length?'IMPORT PROBLEM\n'+bad.join('\n'):`all ${count} imports fit`);process.exit(bad.length?1:0);
