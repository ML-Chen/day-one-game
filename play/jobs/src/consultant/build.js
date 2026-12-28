// node build.js [voice folder] [output]  ->  ../../consultant.html  (one file: fonts, voices and code all packed in)
// Voices: put <line id>.mp3 (also m4a or wav) in voice/ and run this again. The ids and words are LINES in sound.js.
const fs=require('fs'),path=require('path'),d=__dirname,r=f=>fs.readFileSync(path.join(d,f),'utf8');
const names={ui:'UI',navy:'Navy',arcade:'Arcade',crayon:'Crayon',trailer:'Trailer',mast:'Mast',news:'News',comic:'Comic',nature:'Nature',karaoke:'Karaoke'},wt={ui:'300 700',navy:700,trailer:900,mast:700,news:900,nature:600};
const fonts=Object.entries(names).map(([k,n])=>`@font-face{font-family:${n};font-weight:${wt[k]||400};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(d,'fonts',`s_${k}.woff2`)).toString('base64')}) format('woff2')}`).join('\n');
const vd=process.argv[2]||path.join(d,'voice'),V={};if(fs.existsSync(vd))for(const f of fs.readdirSync(vd).filter(f=>/\.(mp3|m4a|wav)$/.test(f)))V[f.replace(/\.\w+$/,'')]='data:audio;base64,'+fs.readFileSync(path.join(vd,f)).toString('base64');
for(const k in V)if(!r('sound.js').includes(` ${k}:[`)&&!r('sound.js').includes(`,${k}:[`))console.warn('no such line:',k);
const js=`'use strict';\nconst VOICE=${JSON.stringify(V)};\n`+['art','icons','shop','decks','sound','meet','main','kid'].map(f=>r(f+'.js')).join('\n');
new Function(js.replace("'use strict';",''));// syntax check
const out=r('page.html').replace('/*FONTS*/',()=>fonts).replace('</style>',()=>r('kid.css')+'</style>').replace('/*SCRIPT*/',()=>js);fs.writeFileSync(process.argv[3]||path.join(d,'../../consultant.html'),out);console.log('consultant.html',out.length,'bytes, voices:',Object.keys(V).length);
// the line list for whoever records the voices
const sd=r('sound.js'),L=new Function(sd.slice(0,sd.indexOf('const PITCH'))+'return LINES')();fs.writeFileSync(path.join(d,'lines.json'),'[\n'+Object.entries(L).map(([id,[who,text]])=>JSON.stringify({id,who,text})).join(',\n')+'\n]\n');
