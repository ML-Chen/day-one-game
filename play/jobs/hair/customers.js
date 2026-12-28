// The customers: how their hair starts, what they say, what they mean, and how to tell if you listened.
import {lerp,ss,clamp,V} from './common.js';
const part=(px=0,down=-.3,back=-.18)=>(q,n,a,Y)=>{if(Y<.42)return null;const s=q.x>px?1:-1,f=ss(.42,.75,Y),k=ss(0,.03,Math.abs(q.x-px));return[lerp(n.x,s*(1.05+.2*k),f),lerp(-.9,down,f),lerp(n.z,n.z*.35+back,f)];};
const bangs=(w,base)=>(q,n,a,Y,R)=>{if(Math.abs(a)<w&&Y>.52&&Y<1.04)return[n.x*.55,-.5,1];return base?base(q,n,a,Y,R):null;};
export const HAIR={
 mina:{type:'straight',color:0x17141a,color2:0x221b26,mix:.4,brow:0x17141a,seed:3,len:(a,y,r)=>Math.abs(a)<.72&&y>.5?.160+.022*r():.225+.02*r()+.02*ss(.4,-.4,y),flow:bangs(.8)},
 theo:{type:'wavy',color:0x5a3018,color2:0x774021,mix:.4,brow:0x4a2a1a,seed:5,density:1.05,len:(a,y,r)=>.265+.05*r(),flow:part(-.022,-.25,-.42),tuck:.062,part:-.022},
 zuri:{type:'coily',color:0x1a110e,color2:0x2a1a14,mix:.3,brow:0x17100e,seed:7,len:(a,y,r)=>.185+.03*r(),flow:(q,n)=>[n.x,n.y+.12,n.z]},
 anatol:{type:'fine',color:0xcfcac0,color2:0xa9a49a,mix:.35,brow:0xb9b2a6,seed:9,density:1.1,len:(a,y,r)=>.055+.02*r(),bald:(a,Y)=>Y>.66-.10*Math.cos(a)*-1||Math.abs(a)<.95&&Y>.3,flow:(q,n,a)=>[n.x*.5,-.7,n.z*.5-.35],
  beard:{n:230,len:(a,y,R)=>.075+.03*R(),color:0xd8d4ca,type:'wavy'},
  // nine brave hairs, combed over from the left ear to the right
  extra:(roots,M,R)=>{for(let k=0;k<9;k++){const z=-.060+k*.0145,A=t=>{const h=lerp(.42,2.66,t);return M.at(Math.cos(h),Math.sin(h)*1.05,z/.115+.10*Math.sin(h*2+k));},q=A(0),n=M.normal(Math.cos(.42),Math.sin(.42),z/.115);roots.push({q,n,a:Math.atan2(q.x,q.z-M.c[2]),Y:.8,g:0,len:.215+.02*R(),w:1.5,path:(j,K)=>{const u=A(j/(K-1)),v=A((j+1)/(K-1));return[v.x-u.x,v.y-u.y,v.z-u.z];}});}}},
 leo:{type:'curly',color:0xb24a1c,color2:0xd0672a,mix:.4,brow:0x9a4a22,seed:11,len:(a,y,r)=>.155+.04*r(),flow:(q,n)=>[n.x,n.y*.8+.1,n.z]},
 rosa:{type:'wavy',color:0xe9e5dc,color2:0xcfc9be,mix:.35,brow:0x9a948a,seed:13,density:.95,len:(a,y,r)=>Math.abs(a)<.7&&y>.5?.10+.02*r():.145+.02*r(),flow:part(.03,-.1,-.05)},
 amara:{type:'braids',color:0x1b1210,color2:0x2c1a14,mix:.3,brow:0x17110f,seed:15,len:(a,y,r)=>.40+.03*r(),flow:part(0,-.2,-.35),tuck:.060},
 kai:{type:'straight',color:0x3a2418,color2:0x4a2e1e,mix:.4,brow:0x2a1c18,seed:17,density:1.05,len:(a,y,r)=>.135+.03*r(),flow:bangs(1.0)},
 sam:{type:'curly',color:0x2a1a14,brow:0x2a1a14,seed:19,density:0,len:()=>.01,beard:{n:300,len:(a,y,R)=>.20+.06*R(),color:0x3a2018,type:'wavy'}},
 priya:{type:'thick',color:0x1f1412,color2:0x33201a,mix:.35,brow:0x1c1412,seed:21,len:(a,y,r)=>.52+.04*r(),flow:part(0,-.22,-.4),tuck:.062},
};
const pk=a=>a[(Math.random()*a.length)|0];
// say: first line. ask: what they tell you when you listen, one line per tap. t text, p picture, f face, v voice name.
export const WHO={
 mina:{kit:['comb','scissors','water','dryer'],cape:0,say:{t:"I can't see anything!",p:'noeyes',f:'worry'},ask:[{t:'Is that a cat?',p:'cat',f:'happy'}],wish:'eyes',
  judge:(s,c)=>s.bald>.4?[1,'It is very... airy.','wow']:s.eyes<.05?[3,'I can see! Hello, cat!','joy']:s.eyes<.2?[2,'I can see with one eye!','happy']:[1,'Hello? Where are you?','hm']},
 theo:{kit:['comb','scissors','water','dryer'],cape:1,say:{t:'Just a little off, please.',p:'little',f:'smile'},ask:[{t:'My sister cut it last time.',p:'sister',f:'worry'},{t:'So: little. This little.',p:'finger',f:'calm'}],wish:'little',ouch:['Was that... a little?','That was a big little.'],
  judge:(s,c)=>s.kept>.985&&s.dye<.05?[1,'Did you start?','hm']:s.kept>.74?[3,'Exactly a little!','joy']:s.kept>.5?[2,'A bigger little. I like it.','happy']:s.kept>.2?[0,'That is the opposite of little.','shock']:[0,'My head is cold.','shock']},
 leo:{kit:['scissors','comb','clips','gel'],cape:2,say:{t:'No scissors!',p:'noscissors',f:'scared'},fear:1,ask:[{t:'This is Snip the crocodile.',p:'croc',f:'hm',me:1},{t:'He never eats boys. Only hair.',p:'yum',f:'wow',me:1},{t:'Is he hungry? Feed him!',p:'croc',f:'laugh',brave:1}],wish:'croc',
  judge:(s,c)=>c.fear?[1,'We can try tomorrow.','calm']:s.cut>.06||s.kept<.96?[3,'Can Snip come home with me?','joy']:[2,'Snip is still hungry!','happy']},
 zuri:{kit:['brush','clips','tie','scissors'],cape:3,say:{t:'I want THIS one!',p:'star',f:'happy'},ask:[{t:'She is never scared on stage.',p:'brave',f:'wow'},{t:'And her hair is PINK!',p:'pink',f:'joy'}],wish:'star',ouch:['My cloud!','That was a lot of cloud.'],
  judge:(s,c)=>{const p=(s.hues[0]||0)+(s.hues[5]||0);if(s.kept<.35&&s.dye<.12)return[0,'Where did my cloud go?','sad'];if(s.dye>.10&&p>0)return[3,"It's me! But pink!",'joy'];if(s.dye>.10)return[3,'Even better than pink!','joy'];if(s.tied>.3)return[2,'I look brave!','happy'];return[1,'Hm. Not very pink.','hm'];}},
 anatol:{kit:['clippers','scissors','comb','clips'],cape:4,say:{t:'The usual, please.',p:'comb',f:'calm'},ask:[{t:'My grandson gets married today.',p:'cake',f:'happy'},{t:'He says my beard is a hedge.',p:'hedge',f:'worry'},{t:'Careful on top. That one is Boris.',p:'hair1',f:'smug'}],wish:'cake',ouch:['Boris!','Not Boris!'],
  judge:(s,c)=>{const k=s.beard/(s.beard0||1),b=c.top();if(b<.6)return[k<.8?2:1,'Goodbye, Boris. I feel light!','laugh'];if(k<.10)return[2,'A chin! I remember you.','wow'];if(k<.82)return[3,'Now I am the handsome one.','joy'];return[1,'The hedge is still here.','hm'];}},
 rosa:{kit:['water','shampoo','dryer','iron'],cape:0,say:{t:'Just a wash, dear.',p:'bubbles',f:'smile'},ask:[{t:'My cat moved in with the baker.',p:'baker',f:'sad'},{t:'He gives her salmon.',p:'fish',f:'hm'},{t:'I would go too, for salmon.',p:'cat',f:'laugh'},{t:'You are a good listener.',p:'tea',f:'joy'}],wish:'bubbles',talker:1,ouch:['Oh! That is brave.','I only came for a wash!'],
  judge:(s,c)=>c.asked>=3?(s.kept<.5?[2,'Short! The baker will stare.','laugh']:[3,'Best haircut in years.','joy']):s.kept<.6?[0,'Oh dear. I look like a peach.','shock']:c.asked>0?[2,'Same time next week?','happy']:[1,'Very quiet in here today.','calm']},
 amara:{kit:['clips','tie','brush','scissors'],cape:1,say:{t:'I play drums tonight!',p:'drum',f:'happy'},ask:[{t:'Gold beads, please. Lots.',p:'beads',f:'smile'},{t:'My aunt braided this. Nine hours!',p:'clock9',f:'smug'}],wish:'beads',ouch:['Nine hours...','My aunt is going to call you.'],
  judge:(s,c)=>s.kept<.93?(c.clips>2?[2,'Short and golden. Loud!','laugh']:[0,'Nine hours, on the floor.','shock']):c.clips>=3?[3,'Listen to me sparkle!','joy']:c.clips>0||s.dye>.08||s.tied>.2?[2,'Ready for the stage!','happy']:[1,'It needs more gold.','hm']},
 kai:{kit:['scissors','clippers','brush','gel'],cape:2,say:{t:'Surprise me.',p:'gift',f:'calm'},ask:[{t:'Everybody at school looks the same.',p:'same',f:'hm'},{t:'I want my grandma to scream.',p:'gift',f:'smug'}],wish:'gift',brave:1,
  judge:(s,c)=>{const n=s.dye*1.6+Math.abs(1-s.kept)*.9+s.tied*1.1+s.set*.8+s.hold*.9+c.clips*.08+Math.abs(s.left-s.right)*5+(s.bald>.8?.5:0);return n>.62?[3,'Grandma is going to scream!','joy']:n>.25?[2,'Ha! That is new.','happy']:[1,'Surprise! It is still me.','hm'];}},
 sam:{kit:['scissors','clippers','comb','clips'],cape:3,say:{t:'It is so hot in here.',p:'sun',f:'worry'},ask:[{t:'My daughter loves this beard.',p:'toy',f:'happy'},{t:'She hides toys in it.',p:'toy',f:'laugh'}],wish:'sun',toy:1,ouch:['Oh! A breeze.'],
  judge:(s,c)=>{const k=s.beard/(s.beard0||1);return k<.06?[1,'Is that my chin? Hello, chin.','wow']:k<.72?[3,'Cool chin. Happy daughter.','joy']:c.clips>1||s.tiedB?[2,'She will love this.','laugh']:[1,'Still very hot.','hm'];}},
 priya:{kit:['tie','scissors','comb','iron'],cape:4,say:{t:'Cut it. All of it.',p:'longhair',f:'smile'},ask:[{t:'It is for a wig. For a kid.',p:'wig',f:'happy'},{t:'They need long pieces!',p:'longhair',f:'calm'}],wish:'wig',brave:1,
  judge:(s,c)=>s.kept>.9?[1,'Go on. Be brave for me.','calm']:c.longest>.22?[3,'Somebody will love this hair.','joy']:s.kept<.6?[2,'Oh! We made confetti.','laugh']:[1,'A longer piece, please.','hm']},
};
export const DAYS=[['theo','leo','zuri','anatol'],['rosa','amara','kai','priya'],['sam','zuri','rosa','theo'],['kai','anatol','amara','leo']];
export const ALL=['mina','theo','leo','zuri','anatol','rosa','amara','kai','priya','sam'];
// small things people say while you work
export const CHAT={big:['Oh!','Oh no.','Is that all mine?','Eep!'],bald:['It is windy up here.','Smooth!'],water:['Brr!','Warm. Nice.'],dry:['Wheee!'],tickle:['That tickles!'],wetcurl:['Dry it first?'],dye:['Ooh, what colour?','Is it blue?'],ear:['Careful, my ear!'],clip:['Fancy!'],wetshort:['It jumped up!']};
