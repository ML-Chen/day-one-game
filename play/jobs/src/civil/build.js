// node build.js [voice folder] [output]  ->  ../../civil.html  (one file). Voices: see ../consultant/build.js.
const fs=require('fs'),path=require('path'),d=__dirname,r=f=>fs.readFileSync(path.join(d,f),'utf8'),C='../consultant/';
const font=`@font-face{font-family:UI;font-weight:300 700;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(d,C,'fonts/s_ui.woff2')).toString('base64')}) format('woff2')}`;
const vd=process.argv[2]||path.join(d,'voice'),V={};if(fs.existsSync(vd))for(const f of fs.readdirSync(vd).filter(f=>/\.(mp3|m4a|wav)$/.test(f)))V[f.replace(/\.\w+$/,'')]='data:audio;base64,'+fs.readFileSync(path.join(vd,f)).toString('base64');
const sd=r('sound.js'),L=new Function(sd.slice(0,sd.indexOf('const PITCH'))+'return LINES')();for(const k in V)if(!L[k])console.warn('no such line:',k);
const js=`const VOICE=${JSON.stringify(V)};\n`+[C+'art.js','icons.js','truss.js','site.js','sound.js','main.js',C+'kid.js'].map(r).join('\n');new Function(js);
const out=r(C+'page.html').replace('<title>Consultant</title>','<title>Civil Engineer</title>').replace('aria-label="Ice cream shop"','aria-label="A small harbor where a bridge is needed"').replace('/*FONTS*/',()=>font).replace('</style>',()=>r('civil.css')+r(C+'kid.css')+'</style>').replace('/*SCRIPT*/',()=>`'use strict';\n`+js);
fs.writeFileSync(process.argv[3]||path.join(d,'../../civil.html'),out);console.log('civil.html',out.length,'bytes, voices:',Object.keys(V).length);
fs.writeFileSync(path.join(d,'lines.json'),'[\n'+Object.entries(L).map(([id,[who,text]])=>JSON.stringify({id,who,text})).join(',\n')+'\n]\n');
