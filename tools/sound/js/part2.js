
/* ------------------------------------------------------------------ from score to notes ------------------------------------------------------------------ */
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11},pcOf=s=>PC[s[0]]+(s[1]==='#'?1:s[1]==='b'?-1:0);
export const midi=s=>{const a=s[1]==='#'||s[1]==='b';return pcOf(s)+12*(+s.slice(a?2:1)+1);};
// Notes a small hand would choose for each chord, counted up from the root (the bass plays the root).
const COLOR={'':[0,4,7,12],add9:[4,7,12,14],'69':[4,7,9,14],'6':[4,7,9,12],maj7:[4,7,11,12],maj9:[4,7,11,14],'maj7#11':[4,7,11,18],m7:[3,7,10,12],m9:[3,7,10,14],m6:[3,7,9,12],m69:[3,7,9,14],m7b5:[3,6,10,12],dim7:[0,3,6,9],'7':[4,7,10,12],'9':[4,7,10,14],'13':[4,9,10,14],'7b9':[4,7,10,13],'9sus':[5,7,10,14],'9#11':[4,10,14,18]};
const FIFTH={m7b5:6,dim7:6};
export function chord(s){const n=s[1]==='#'||s[1]==='b'?2:1,q=s.slice(n),c=COLOR[q];if(!c)throw Error('chord '+s);return{s,q,r:pcOf(s),c,pcs:c.map(x=>(x+pcOf(s))%12),five:FIFTH[q]||7,minor:/^m(?!aj)|dim/.test(q)};}
// Closest comfortable way to play a chord after the one before it.
function voicing(ch,prev,lo,hi){let best=null,bc=1e9;const p=[...new Set(ch.pcs.map(x=>(x+12)%12))];const place=(i,used,notes)=>{if(i===p.length){const v=[...notes].sort((a,b)=>a-b);let c=Math.abs((v[0]+v[v.length-1])/2-(lo+hi)/2)*.35;for(let k=1;k<v.length;k++){const g=v[k]-v[k-1];if(g===1)c+=k===v.length-1?6:2.2;if(g>7)c+=(g-7)*1.5;if(v[0]<53&&k===1&&g<4)c+=5;}
      if(prev)for(let k=0;k<v.length;k++)c+=Math.abs(v[k]-(prev[k]??prev[prev.length-1]))*.55;if(c<bc){bc=c;best=v;}return;}
    for(let n=lo+((p[i]-lo)%12+12)%12;n<=hi;n+=12)place(i+1,used,[...notes,n]);};place(0,0,[]);return best||p.map(x=>60+x).sort((a,b)=>a-b);}
const parseMel=s=>{let t=0;const o=[];s.split('|').forEach((b,i)=>{for(const w of b.trim().split(/\s+/)){const[a,d]=w.split('/'),g=a[0]==='^',n=g?a.slice(1):a;if(n!=='-')o.push({t,d:+d,n:midi(n),g});t+=+d;}});return o;};
const bassNear=(pc,from,lo=28,hi=50)=>{let b=null;for(let n=lo;n<=hi;n++)if(((n-pc)%12+12)%12===0&&(b===null||Math.abs(n-from)<Math.abs(b-from)))b=n;return b;};

// Every way of playing along. c: one bar {bar,beats,ch:[{t,len,c}],next,last,sec}. e(beat,len,note,vel) writes a note. m: memory of this part.
const STRUM=(v,t,len,vel,e,roll=.012)=>v.forEach((n,k)=>e(t,len,n,vel*(k===v.length-1?1.08:.9),k*roll));
const PLAY={
 broken(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi),p=[[0,2,1,3,2,1,3,2],[0,1,2,3,1,2,3,1],[0,3,2,1,3,2,1,2]][c.bar%4===3?2:(c.bar>>1)%2],k=h.len*2;for(let i=0;i<k;i++){if(i&&r()<.10)continue;e(h.t+i/2,Math.max(.9,h.len-i/2),v[p[i%8]],(i%4===0?.78:i%2?.5:.6)*(.92+r()*.14));}if(h.t===0)e(0,h.len,v[0]>=60?v[0]-12:v[0],.5);}},
 charleston(c,e,m,r,o){const P=[[[0,1.2],[1.5,.4]],[[.5,.4],[2.5,.5]],[[0,.4],[1.5,.4],[3,.4]],[[1,.4],[2.5,1]]],two=c.ch.length>1,p=two?[[0,.8],[2,.4],[3.5,.35]]:P[(c.bar*7+(r()*2|0))%4];for(const[t,d]of p){const h=[...c.ch].reverse().find(h=>h.t<=t+.01);if(!m.v||m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}STRUM(m.v,t,d,.62+r()*.16,e,.006);}},
 stride(c,e,m,r,o){for(let b=0;b<4;b++){const h=[...c.ch].reverse().find(h=>h.t<=b);if(m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}if(b%2)STRUM(m.v,b,.32,.7+r()*.1,e,.004);else if(r()<.16)STRUM(m.v.slice(1),b+.5,.25,.45,e,.004);}},
 waltz(c,e,m,r,o){const h=c.ch[0],v=m.v=voicing(h.c,m.v,o.lo,o.hi),k=(c.bar*5+(r()*2|0))%4;if(k===0){STRUM(v,1,.8,.55,e);STRUM(v.slice(1),2,.7,.48,e);}else if(k===1){STRUM(v,1.5,1.3,.58,e);}else if(k===2){e(0,2.8,v[0],.5);e(.5,2.4,v[1],.44);e(1,2,v[2],.5);e(1.5,1.4,v[3]??v[1],.52);e(2,1,v[2],.42);}else{STRUM(v,1,1.8,.56,e,.02);}},
 bossa(c,e,m,r,o){for(const t of c.bar%2?[1,2.5,3.5]:[0,1.5,3]){const h=[...c.ch].reverse().find(h=>h.t<=t+.01);if(m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}STRUM(m.v,t,t===3.5?.45:t%1?.8:.6,.58+r()*.12,e,.008);}},
 bassbossa(c,e,m,r){const a=c.ch[0].c,b=c.ch[1]?.c,n=bassNear(a.r,m.n??38,30,45),f=n+a.five>47?n+a.five-12:n+a.five;e(0,1.4,n,.95);if(b){const q=bassNear(b.r,n,30,45);e(1.5,.45,f,.6);e(2,1.4,q,.88);m.n=q;}else{e(1.5,.45,f,.62);e(2,1.4,f,.82);m.n=n;}if(c.next&&r()<.75)e(3.5,.45,bassNear(c.next.r,m.n,30,45),.6);},
 rimclave(c,e,m,r){for(const t of c.bar%2?[1,2.5]:[0,1.5,3])e(t,.2,'rim',.7+r()*.12);},
 jigshake(c,e,m,r){for(let i=0;i<6;i++)e(i/2,.1,i%2?'shkB':'shkA',(i===0?1:i%2?.45:.65)*(.85+r()*.2));},
 jigdrum(c,e,m,r){e(0,.4,c.bar%2?'kick2':'kick',c.bar%2?.5:.8);if(c.bar%2)e(1,.2,'tapA',.7);if(c.bar%4===3)e(2,.2,'tapC',.6);},
 oompah(c,e,m,r,o){const h=c.ch[0],v=m.v=voicing(h.c,m.v,o.lo,o.hi);for(const b of[1,2])for(const n of v.slice(0,3))e(b,.5,n,b===1?.6:.52);},
 ballad(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi);STRUM(v,h.t,h.len*.96,.55+r()*.08,e,.026);if(h.len>=4&&r()<.75){const u=v.slice(-2);e(h.t+2.5,1.4,u[0],.34);e(h.t+3,1,u[1],.38);if(r()<.4)e(h.t+3.5,.6,u[1]+(h.c.minor?3:2)<78?h.c.pcs.includes((u[1]+3)%12)?u[1]+3:u[1]:u[1],.3);}}},
 guide(c,e,m,r){for(const h of c.ch){const w=[h.c.pcs[0],h.c.pcs[2]];let b=null;for(let n=57;n<=71;n++)if(w.includes(n%12)&&(b===null||Math.abs(n-(m.n??64))<Math.abs(b-(m.n??64))))b=n;m.n=b;e(h.t,h.len*1.02,b,.6);}},
 pad(c,e,m,r,o){for(const h of c.ch){const same=m.c===h.c.s;const v=m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;if(same&&c.beats*c.bar%2)continue;const len=c.hold(h);for(const n of[v[0],v[2],v[3]??v[1]])e(h.t,len,n,.55);}},
 arpup(c,e,m,r,o){const h=c.ch[0],lo=c.beats===3?48:50,root=lo+((h.c.r-lo)%12+12)%12,sc=h.c.c,ns=[root,root+h.c.five,root+12+sc[0]%12,root+12+sc[1]%12,root+12+sc[2]%12,root+24+(sc[3]%12===0?0:sc[3]%12)];const N=c.beats*2,down=c.bar%2;for(let i=0;i<Math.min(N,6);i++)e(i/2,c.beats-i/2+.6,ns[down?5-i:i],.42+.05*(down?6-i:i));},
 arpwide(c,e,m,r){for(const h of c.ch){const lo=43,root=lo+((h.c.r-lo)%12+12)%12,s=h.c.c.map(x=>x%12).sort((a,b)=>a-b),ns=[root,root+h.c.five,root+12,root+12+s[0],root+12+h.c.five,root+12+(s[s.length-1]||12),root+24+s[0],root+24+(s[1]||7)];const pat=c.bar%2?[0,2,4,6,5,4,3,1]:[0,1,3,4,5,7,6,4];for(let i=0;i<h.len*2;i++){if(i&&r()<.12)continue;e(h.t+i/2,1.8,ns[pat[i%8]],(i?.5:.75)+r()*.12);}}},
 sparkle(c,e,m,r,o){if(c.bar%2===0&&r()<.35)return;const h=c.ch[c.ch.length-1],t0=c.beats-1.5-(r()<.5?.5:0),b=72+((h.c.pcs[3%h.c.pcs.length]-72)%12+12)%12,q=[...h.c.pcs].map(p=>72+((p-72)%12+12)%12).sort((x,y)=>x-y);let i=r()*2|0;for(let t=t0;t<c.beats-.01;t+=.5){e(t,2.2,q[i%q.length]+(o.up&&i>1?12:0),.4+r()*.12);i++;}},
 off8(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi);for(let b=0;b<h.len;b++){const u=v[(b*2+c.bar)%v.length];e(h.t+b+.5,.4,u,.7+r()*.1);if(b%2)e(h.t+b,.4,v[(b+1)%v.length],.5);}}},
 offpizz(c,e,m,r,o){for(let b=0;b<c.beats;b++){const h=[...c.ch].reverse().find(h=>h.t<=b);if(m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}if(b%2){e(b,.35,m.v[1],.7);e(b,.35,m.v[m.v.length-1],.65,.004);}else if(b&&r()<.5)e(b+.5,.3,m.v[2],.45);}},
 marim(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi),p=[[0,1,-1,2,3,-1,2,-1],[3,-1,2,1,-1,2,3,-1]][c.bar%2];for(let i=0;i<h.len*2;i++){const k=p[i%8];if(k>=0)e(h.t+i/2,.5,v[k%v.length],(i%2?.55:.7)+r()*.1);}}},
 kal(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi);[[.5,2],[1,3],[2.5,1],[3,2],[3.5,3]].forEach(([t,k])=>{if(t<h.len&&r()<.8)e(h.t+t,1.4,v[k%v.length],.5+r()*.2);});}},
 waltzbell(c,e,m,r){const h=c.ch[0];if(c.bar%2)return;const q=[...h.c.pcs].map(p=>84+((p-84)%12+12)%12).sort((x,y)=>x-y);e(0,2,q[c.bar/2%q.length|0],.6);e(2,1.5,q[(c.bar/2+1)%q.length|0],.42);},
 bass2(c,e,m,r){for(const h of c.ch){const b=bassNear(h.c.r,m.n??38,31,46);e(h.t,h.len===4?1.7:1.6,b,.95);if(h.len===4){let f=b+h.c.five;if(f>48)f-=12;e(2,1.5,r()<.8?f:b+12>48?b:b+12,.82);}m.n=b;}
   if(c.next&&r()<.55){const t=bassNear(c.next.r,m.n,31,46);e(c.beats-.5,.45,t+(r()<.5?-1:t>40?2:-2),.62);}},
 walk(c,e,m,r){for(const h of c.ch){let b=bassNear(h.c.r,m.n??40,30,48);const nx=h===c.ch[c.ch.length-1]?c.next:c.ch[1].c,g=nx?bassNear(nx.r,b,30,48):b,third=h.c.minor?3:h.c.q==='9sus'?5:4;let line;if(h.len>=4){const up=g>=b?1:-1;line=up>0?[b,b+third,b+h.c.five,0]:[b,b-12+(h.c.q.includes('maj')||h.c.q==='69'||h.c.q==='6'?9:10),b-12+h.c.five,0];if(line.some(n=>n&&n<28))line=[b,b+third,b+h.c.five,0];line[3]=g+(line[2]>g?1:-1);if(c.same)line=[b,b+h.c.five,b+12>50?b:b+12,b+h.c.five];}else line=[b,g+(b>g?1:b<g?-1:7)];line.forEach((n,i)=>e(h.t+i,.92,n,(i%2?.98:.86)+r()*.05));m.n=line[line.length-1];}},
 bass3(c,e,m,r){const h=c.ch[0],b=bassNear(h.c.r,m.n??38,31,46);if(c.bar%2&&c.held)e(0,2.6,b+h.c.five>47?b+h.c.five-12:b+h.c.five,.8);else e(0,2.6,b,.95);if(c.ch[1])e(c.ch[1].t,1.2,bassNear(c.ch[1].c.r,b,31,46),.85);else if(c.next&&r()<.4)e(2,.9,bassNear(c.next.r,b,31,46)+(r()<.5?-1:2),.6);m.n=b;},
 bassbal(c,e,m,r){for(const h of c.ch){const b=bassNear(h.c.r,m.n??38,29,45);e(h.t,h.len>2?2.4:1.8,b,.95);if(h.len>2){const f=b+h.c.five>47?b+h.c.five-12:b+h.c.five;e(h.t+2.5,.5,f,.55);e(h.t+3,1,r()<.5?b:f,.72);}m.n=b;}},
 basslong(c,e,m,r){for(const h of c.ch){const b=bassNear(h.c.r,m.n??38,29,45);if(c.held&&c.bar%2){e(2,1.8,b+12>48?b:b+12,.5);}else e(h.t,Math.min(3.6,h.len),b,.9);m.n=b;}},
 // drums and little noises
 shaker(c,e,m,r){for(let i=0;i<c.beats*2;i++)e(i/2,.1,i%2?'shkB':'shkA',(i%4===2?1:i%2?.6:.8)*(.85+r()*.2));},
 shaker16(c,e,m,r){for(let i=0;i<c.beats*4;i++)e(i/4,.08,i%2?'shkB':'shkA',(i%4===2?1:i%4===0?.7:.45)*(.85+r()*.25));},
 brushpop(c,e,m,r){e(1,.3,'tapA',.8);e(3,.3,'tapC',.9);if(r()<.4)e(3.5,.2,'tapB',.35);if(c.bar%4===3){e(2.5,.2,'tapB',.4);e(3.5,.2,'tapA',.6);}},
 kick4(c,e,m,r){e(0,.4,'kick',.9);e(2,.4,'kick',.75);if(c.bar%2)e(1.5,.4,'kick',.45);},
 brushjazz(c,e,m,r){e(0,.5,'swA',.55);e(2,.5,'swB',.55);e(1,.3,'tapA',.75);e(3,.3,'tapC',.8);if(r()<.5)e(1.5,.2,'tapB',.3);if(r()<.5)e(3.5,.2,'tapB',.32);e(1,.1,'hatP',.35);e(3,.1,'hatP',.35);e(0,.4,'kick',.5);if(c.bar%4===3){e(2.5,.2,'tapA',.45);e(3.5,.2,'tapC',.55);}},
 brushtrain(c,e,m,r){for(let i=0;i<8;i++)e(i/2,.2,['tapB','tapB','tapA','tapB'][i%4],[.42,.3,.95,.36][i%4]*(.9+r()*.2));e(0,.4,'kick',.75);e(2,.4,'kick',.65);if(c.bar%4===3){e(3.25,.2,'tapA',.5);e(3.75,.2,'tapC',.6);}},
 brushwaltz(c,e,m,r){e(0,.6,c.bar%2?'swB':'swA',.6);e(1,.3,'tapB',.55);e(2,.3,'tapA',.62);if(r()<.35)e(2.5,.2,'tapB',.32);if(c.bar%2===0)e(0,.4,'kick',.4);e(1,.1,'hatP',.3);},
 brushbal(c,e,m,r){e(0,1,'swB',.55);e(1,1,'swA',.5);e(2,1,'swB',.55);e(3,1,'swA',.5);e(1,.2,'tapB',.3);e(3,.2,'tapB',.34);},
 ridejazz(c,e,m,r){for(const[t,v]of[[0,.7],[1,.9],[1.5,.5],[2,.7],[3,.9],[3.5,.5]])e(t,1.2,v>.6?'rideA':'rideB',v*(.9+r()*.2));},
 ridewaltz(c,e,m,r){e(0,1.4,'rideA',.8);e(1,1,'rideB',.7);e(1.5,.8,'rideB',.45);e(2,1,'rideB',.75);},
 ridebal(c,e,m,r){for(const[t,v]of[[0,.6],[1,.75],[1.66,.35],[2,.6],[3,.75],[3.66,.35]])e(t,1.4,'rideB',v);},
 claps24(c,e,m,r){e(1,.2,'clapA',.75);e(3,.2,'clapB',.85);},
 blocks(c,e,m,r){const p=[[0,'blkB'],[.5,'blkA'],[1.5,'blkA'],[2,'blkB'],[3,'blkA']];if(c.bar%4===3)for(const[t,n]of p)e(t,.2,n,.7);else if(c.bar%2)e(3,.2,'blkA',.5);},
 tamb(c,e,m,r){for(let b=0;b<4;b++){e(b+.5,.2,'tambS',.55);if(b%2)e(b,.2,'tamb',.7);}},
 walk3(c,e,m,r){const h=c.ch[0],b=48+((h.c.r-48)%12+12)%12,t=h.c.minor?3:h.c.q==='9sus'?5:4;[b,b+t,b+h.c.five].forEach((n,i)=>e(i,.5,n+12,.6+(i===0?.15:0)));}};
// Instrument manners: rel = how long a note rings after the finger leaves, bright = tone follows loudness
const MAN={piano:{rel:.28,ring:.35,br:1,g:1.1},harp:{rel:.7,ring:1.6},vibes:{rel:.6,ring:.9,br:1},flute:{rel:.12,wind:1,g:.8},clar:{rel:.1,wind:1,g:.74},sax:{rel:.12,wind:1,g:.95},trump:{rel:.16,wind:1,g:.8},bass:{rel:.1,ring:.05,g:.68},pizz:{rel:.2,ring:.5},strings:{rel:.45,wind:1,pad:1,g:1.3},glock:{rel:.5,ring:1.6},marimba:{rel:.2,ring:.8},kalimba:{rel:.4,ring:1.2},drums:{rel:.1,ring:3,g:1.2}};
const LEADG={glock:.6,marimba:.95,kalimba:.74,flute:.86,clar:.82,vibes:.82,piano:.76,trump:.86,sax:1.1,strings:.72},LEADPAN={glock:0,marimba:-.1,kalimba:.1,flute:.12,clar:.1,vibes:.05,piano:-.05,trump:.08,sax:0,strings:0};

// One section (8 bars or so) becomes a list of notes {t,d (seconds), n, v, i, g, pan, L}.
function* writeSection(T,id,lead,mem,r,t0,nextFirst){const s=T.S[id],B=T.beats,spb=60/T.bpm,sw=T.swing,out=[];
  const time=b=>{const w=Math.floor(b+1e-6),f=b-w;return t0+(w+(f<.5?f*2*sw:sw+(f-.5)*2*(1-sw)))*spb;};
  const tr=T.tr||0;let last='';const bars=s.ch.split('|').map(b=>{const l=b.trim().split(/\s+/).map(x=>x==='.'?last:(last=x));return l.map((x,i)=>({t:i*B/l.length|0,len:B/l.length,c:chord(x)}));});bars.forEach(b=>{if(b.length>1){b[0].len=Math.ceil(B/2);b[1].t=Math.ceil(B/2);b[1].len=B-b[1].t;}b.forEach(h=>{if(tr&&!h.c.tr){h.c.r=(h.c.r+tr+12)%12;h.c.pcs=h.c.pcs.map(p=>(p+tr+12)%12);h.c.tr=1;}});});
  const n=bars.length;let fin=n;if(s.end){fin=n-1;while(fin>0&&bars[fin-1][bars[fin-1].length-1].c.s===bars[n-1][0].c.s)fin--;}
  const nz=()=>(r()+r()+r()-1.5)*.009;
  for(let pi=0;pi<T.parts.length;pi++){const o=T.parts[pi];if(o.in&&!o.in.split(' ').includes(id))continue;const m=mem[pi]||(mem[pi]={}),man=MAN[o.i];for(let b=0;b<Math.min(n,fin);b++){const ch=bars[b],nx=bars[b+1]?bars[b+1][0].c:nextFirst;
      const c={bar:b,beats:B,ch,next:nx,sec:id,held:b>0&&bars[b-1][bars[b-1].length-1].c.s===ch[0].c.s,same:nx&&nx.s===ch[0].c.s,hold:h=>{let len=h.len;if(h===ch[ch.length-1])for(let k=b+1;k<Math.min(n,fin);k++){if(bars[k].length===1&&bars[k][0].c.s===h.c.s&&len<B*1.99)len+=B;else break;}return Math.min(len,4.4/spb);}};
      PLAY[o.p](c,(t,d,note,v,late=0)=>{const a=time(b*B+t);out.push({t:Math.max(0,a+nz()+late),d:d*spb,n:note,v,i:o.i,g:o.g*(man.g||1),pan:o.pan||0,L:o.L||0});},m,r,o);}yield;}
  if(s.mel){let mel=parseMel(s.mel);const G=LEADG[lead],oct=lead==='trump'&&Math.max(...mel.map(x=>x.n))>84?-12:T.leadUp?.[lead]||0;mel.forEach((x,k)=>{const nx=mel[k+1],pv=mel[k-1],leg=pv&&Math.abs(pv.t+pv.d-x.t)<.01&&Math.abs(pv.n-x.n)<=5&&pv.n!==x.n,wind=MAN[lead].wind;
      const strong=x.t%1===0?(x.t%B===0?.1:.05):0,arch=.06*Math.sin(Math.PI*((x.t%(4*B))/(4*B))),v=clamp(.72+strong+arch+(x.n-74)*.006+(r()-.5)*.07,.4,1);
      const a=time(x.t)+nz()*.7+(wind?-.026:.003),end=time(x.t+x.d),join=nx&&Math.abs(nx.t-x.t-x.d)<.01;let d=end-time(x.t);if(wind)d=join?d+.03:d*.9;else if(x.d<=.5&&!join)d*=.7;
      if(x.g)out.push({t:a-.07,d:.075,n:x.n-1+oct+tr,v:v*.6,i:lead,g:G,pan:LEADPAN[lead],L:0,lead:1});
      out.push({t:Math.max(0,a),d,n:x.n+oct+tr,v,i:lead,g:G,pan:LEADPAN[lead],L:0,leg:wind&&leg,lead:1});
      if(T.dbl&&/^A/.test(id)&&x.d<=1.5)out.push({t:Math.max(0,a+.018),d:.5,n:x.n+T.dbl.up,v:v*.8,i:T.dbl.i,g:T.dbl.g,pan:.3,L:1});});}
  if(s.end){const c=bars[fin][0].c,t=time(fin*B),v=voicing(c,null,55,74),root=bassNear(c.r,38,31,43),dry=T.dry;if(!dry){v.forEach((n,k)=>out.push({t:t+k*.035,d:3.4,n,v:.6,i:'piano',g:.6,pan:-.15,L:0}));out.push({t:t+.9,d:3,n:v[v.length-1]+12,v:.42,i:'vibes',g:.4,pan:.3,L:0});out.push({t,d:2.5,n:'tri',v:.5,i:'drums',g:.12,pan:.3,L:0});}out.push({t,d:2.6,n:root,v:.9,i:'bass',g:1,pan:0,L:0});}
  else if(!T.dry&&id!=='I')out.push({t:t0,d:2.4,n:id==='B'?'tri':'rideB',v:.6,i:'drums',g:id==='B'?.10:.16,pan:-.3,L:0});
  if(id==='B'&&!T.dry&&T.bpm<140)out.push({t:t0+(n*B-1)*spb,d:2,n:'fcym',v:.4,i:'drums',g:.1,pan:.35,L:0});
  const len=n*B*spb;out.sort((a,b)=>a.t-b.t);return{ev:out,len,bars:n,first:bars[0][0].c};}
// A whole piece, ready to be mixed a few bars at a time. pieceWriter writes one section per step, so no frame has to do it all.
export function pieceWriter(name,seed=1,formNo=0){const T=SCORE[name],r=rng(seed*7919+13),form=T.forms[formNo%T.forms.length].split(' '),mem={},blocks=[],cnt={},spb=60/T.bpm,inst=new Set(T.parts.map(p=>p.i));let t=0,k=0;if(T.S.O)['piano','vibes','bass','drums'].forEach(i=>inst.add(i));if(T.dbl)inst.add(T.dbl.i);if(!T.dry)inst.add('drums');
  let g=null,id;const w={piece:null,step(){if(g){const q=g.next();if(!q.done)return false;g=null;return done(q.value);}id=form[k];const o=T.lead[id];let lead=null;if(o){cnt[id]=(cnt[id]??seed)+1;lead=o[cnt[id]%o.length];inst.add(lead);}const nx=form[k+1]&&chord(T.S[form[k+1]].ch.split('|')[0].trim().split(/\s+/)[0]);g=writeSection(T,id,lead,mem,r,.03,nx);return false;}};
  const done=s=>{
    const barLen=T.beats*spb,per=Math.max(2,Math.min(s.bars,Math.round(9/barLen/2)*2));for(let b=0;b<s.bars;b+=per){const a=b*barLen,z=Math.min(s.len,(b+per)*barLen);blocks.push({t:t+a,len:z-a,ev:s.ev.filter(e=>e.t-.03>=(b?a-.025:-9)&&e.t-.03<(b+per<s.bars?z-.025:1e9)).map(e=>({...e,t:Math.max(0,e.t-a)})),sec:id,last:false});}t+=s.len;
    if(++k<form.length)return false;blocks[blocks.length-1].last=true;w.piece={name,T,form,blocks,len:t,inst:[...inst]};return true;};return w;}
export function writePiece(name,seed,formNo){const w=pieceWriter(name,seed,formNo);while(!w.step());return w.piece;}
