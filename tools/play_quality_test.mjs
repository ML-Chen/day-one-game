// Fakes frame times on slow, middling, fast and capped devices and checks that the picture quality settles. node tools/play_quality_test.mjs
import {Governor,LEVELS,START} from '../play/js/quality.js';
let bad=0;const pxAt=(l,w=1440,h=900)=>Math.min(LEVELS[l].res**2*w*h,LEVELS[l].cap);
const DEV={'very slow':l=>14+pxAt(l)/5e6*220,'slow laptop, many pixels':l=>7+pxAt(l,2560,1600)/1e6*19,'middling phone':l=>5+pxAt(l,390,844)/1e6*13+LEVELS[l].crowd*.25,'fast':l=>2+pxAt(l)/1e6*1.5,'fast but capped at 30':l=>-33.3,'exactly on the edge':l=>16.2+(l-6)*2.1};
for(const[name,f]of Object.entries(DEV))for(const taste of['normal','smoother','prettier']){let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;const g=new Governor({taste});let now=0,late=0;const T=240000;while(now<T){let c=f(g.level),ms;if(c<0)ms=-c;else{c*=.93+.14*R();if(R()<.01)c+=60;ms=Math.max(1,Math.ceil(c/16.67-.02))*16.67;}if(R()<.0004)ms=900;now+=ms;const ch=g.feed(ms,now);if(ch&&now>120000)late++;}
  const c=f(g.level),fps=c<0?1000/-c:Math.min(60,1000/(Math.ceil(c/16.67-.02)*16.67));const flick=late>3;if(flick)bad++;console.log(name.padEnd(28),taste.padEnd(9),'level',START,'->',String(g.level).padStart(2),'fps',fps.toFixed(0).padStart(2),'changes',String(g.log.length).padStart(2),'after 2 min',late,flick?'FLICKERS':'settled');}
console.log(bad?'FAIL':'PASS');process.exit(bad?1:0);
