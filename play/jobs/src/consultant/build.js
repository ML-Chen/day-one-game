// node build.js  ->  ../../consultant.html  (one file: fonts, voices and code all packed in)
const fs=require('fs'),path=require('path'),d=__dirname,r=f=>fs.readFileSync(path.join(d,f),'utf8');
const names={ui:'UI',navy:'Navy',arcade:'Arcade',crayon:'Crayon',trailer:'Trailer',mast:'Mast',news:'News',comic:'Comic',nature:'Nature',karaoke:'Karaoke'},wt={ui:'300 700',navy:700,trailer:900,mast:700,news:900,nature:600};
const fonts=Object.entries(names).map(([k,n])=>`@font-face{font-family:${n};font-weight:${wt[k]||400};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(d,'fonts',`s_${k}.woff2`)).toString('base64')}) format('woff2')}`).join('\n');
const vd=path.join(d,'voice'),V={},VL={};if(fs.existsSync(vd))for(const f of fs.readdirSync(vd).filter(f=>f.endsWith('.mp3'))){V[f.slice(0,-4)]='data:audio/mpeg;base64,'+fs.readFileSync(path.join(vd,f)).toString('base64');}
if(fs.existsSync(path.join(vd,'lengths.json')))Object.assign(VL,JSON.parse(fs.readFileSync(path.join(vd,'lengths.json'))));
const js=`'use strict';\nconst VOICE=${JSON.stringify(V)},VLEN=${JSON.stringify(VL)};\n`+['art','icons','shop','decks','sound','meet','main'].map(f=>r(f+'.js')).join('\n');
new Function(js.replace("'use strict';",''));// syntax check
const out=r('page.html').replace('/*FONTS*/',()=>fonts).replace('/*SCRIPT*/',()=>js);fs.writeFileSync(path.join(d,'../../consultant.html'),out);console.log('consultant.html',out.length,'bytes, voices:',Object.keys(V).length);
