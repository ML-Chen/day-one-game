// Picture quality follows measured speed, never the kind of device. Every device starts at START.
// Order when too slow: resolution first, then shadows, then crowd, reflections, trees and view distance. Same order backwards when there is room.
export const LEVELS=[
 {res:.5,cap:.45e6,sh:0,shEvery:3,crowd:8,birds:10,tree:.35,refl:0,room:0,far:900},
 {res:.5,cap:.5e6,sh:0,shEvery:3,crowd:12,birds:14,tree:.5,refl:0,room:0,far:1500},
 {res:.5,cap:.5e6,sh:512,shEvery:3,crowd:14,birds:16,tree:.7,refl:7,room:0,far:6000},
 {res:.5,cap:.5e6,sh:512,shEvery:2,crowd:18,birds:20,tree:.85,refl:10,room:1,far:6000},
 {res:.5,cap:.5e6,sh:1024,shEvery:1,crowd:22,birds:24,tree:1,refl:14,room:1,far:6000},
 {res:.6,cap:.6e6},{res:.72,cap:.75e6},{res:.85,cap:.9e6},{res:1,cap:1.05e6},{res:1.25,cap:1.5e6},
 {res:1.5,cap:2.1e6,crowd:26,birds:30,refl:18},{res:2,cap:3.2e6,sh:2048,crowd:28,birds:34,refl:18}];
for(let i=1;i<LEVELS.length;i++)LEVELS[i]={...LEVELS[i-1],...LEVELS[i]};
export const START=7,TASTE={smoother:17.8,normal:20.5,prettier:35};
// Small screens never go below a readable number of pixels. The floor still falls a little with every level, so each step down saves something.
LEVELS.forEach((L,i)=>{L.floor=(.11+.012*i)*1e6;});
export const pixelRatio=(L,w,h)=>Math.max(.3,Math.min(1.5,Math.sqrt((L.floor||0)/(w*h))),Math.min(L.res,Math.sqrt(L.cap/(w*h))));
// The usual frame time of one second: the middle one, or the average without the slowest twelfth when many frames miss their turn (uneven pictures feel slow too).
const usual=a=>{const b=[...a].sort((x,y)=>x-y),n=Math.ceil(b.length*11/12);let s=0;for(let i=0;i<n;i++)s+=b[i];return Math.max(b[b.length>>1],s/n);};
// Pure logic, so it can be tested with fake frame times: feed(ms, nowMs) returns true when the level changed.
export class Governor{constructor({level=START,taste='normal',onChange=()=>{}}={}){this.level=Math.max(0,Math.min(LEVELS.length-1,level|0));this.taste=taste;this.onChange=onChange;this.buf=[];this.quiet=3500;this.slow=0;this.good=0;this.wait=Array(LEVELS.length).fill(6000);this.limit=0;this.fall=null;this.log=[];this.lastUp=-1e9;this.calm=0;this.win=0;}
  get want(){return Math.max(TASTE[this.taste]||20.5,this.limit);}
  hold(ms=1500){this.quiet=Math.max(this.quiet,ms);this.buf.length=0;this.win=0;}
  set(l,now,why){l=Math.max(0,Math.min(LEVELS.length-1,l));if(l===this.level)return false;this.log.push([Math.round(now),this.level,l,why]);this.level=l;this.buf.length=0;this.win=0;this.quiet=700;this.slow=0;this.good=0;this.calm=0;this.onChange(l);return true;}
  feed(ms,now){if(ms>250||ms<=0)return false;if(this.quiet>0){this.quiet-=ms;return false;}this.buf.push(ms);this.win+=ms;if(this.win<1000||this.buf.length<12)return false;const m=usual(this.buf);this.buf.length=0;this.win=0;this.med=m;this.calm+=1000;
    if(m>this.want){this.good=0;this.slow++;const bad=m>this.want*1.75;if(!bad&&this.slow<2)return false;
      // a step up that did not work: go back and wait longer before the next try
      if(now-this.lastUp<9000)this.wait[this.level]=Math.min(this.wait[this.level]*2.5,600000);
      // Some browsers cap the frame rate (battery saver). If three steps down change nothing, it is a cap: return and accept it.
      if(!this.fall)this.fall={m,from:this.level,n:0};this.fall.n++;if(this.fall.n>3&&m>this.fall.m*.93){const back=this.fall.from;this.limit=m*1.12;this.fall=null;return this.set(back,now,'cap');}
      return this.level>0?this.set(this.level-(bad&&this.level>1?2:1),now,'slow '+m.toFixed(1)):false;}
    this.slow=0;if(this.calm>=4000)this.fall=null;this.good+=1000;const up=this.level+1;if(up<LEVELS.length&&m<this.want*.9&&this.good>=this.wait[up]){this.lastUp=now;return this.set(up,now,'room '+m.toFixed(1));}return false;}}
