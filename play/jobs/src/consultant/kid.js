// Shared by the job pages. Three things a child does that must never break the game:
// presses the phone's back button (a card asks: carry on, or leave?), stops for a while (the next thing to tap wiggles), leaves the page.
let paused=false;const KID={idle:performance.now(),n:0,armed:false,leaving:false};
const DOOR=`<svg viewBox="0 0 64 64" fill="none" stroke="#33214f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M14 58V10a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v48" fill="#fff"/><path d="M14 58V8l18 8v46z" fill="#ff6b57"/><path d="M27 34v5M8 58h48M50 32h8M54 27l5 5-5 5"/></svg>`;
const inGame=parent!==window;if(inGame)document.body.classList.add('ingame');// the game draws its own close button at the top right
const arm=()=>{if(KID.armed||KID.leaving)return;KID.armed=true;try{history.pushState({job:1},'');}catch(e){}};
addEventListener('click',()=>arm(),true);
addEventListener('popstate',()=>{if(KID.leaving)return;KID.armed=false;arm();pauseCard();});
function hold(v){paused=v;KID.idle=performance.now();if(ac)v?ac.suspend():ac.resume();}
function pauseCard(){if($('#pause'))return;hold(true);const e=el2(`<div id="pause"><div><h2>Keep going?</h2><div class="pics"><button class="pic" aria-label="Keep going">${I.play}</button><button class="pic" data-leave aria-label="Leave">${DOOR}</button></div></div></div>`,document.body),[a,b]=e.querySelectorAll('button');a.onclick=()=>{e.remove();hold(false);S.tap();};b.onclick=()=>{b.disabled=true;leave(earned(),true);};a.focus();}
// Money is earned hour by hour. The city keeps the last amount it was told, and asks with {type:'leave'} when the child presses its X.
let hours=0;const tell=(type,dollars)=>{try{parent.postMessage({type,dollars},'*');}catch(e){}},earned=()=>hours*RATE;
function hour(n){if(n>hours){hours=n;tell('earned',earned());}}
addEventListener('message',e=>{if(!inGame||e.source!==parent||e.data?.type!=='leave')return;KID.leaving=true;tell('done',earned());if(KID.armed){KID.armed=false;try{history.back();}catch(q){}}});
// the page's own way out: the extra history step is taken back first, so the next press of back works as it should
function leave(dollars,out){KID.leaving=true;let sent=false;const go=()=>{if(sent)return;sent=true;tell('done',dollars);if(!inGame&&out)location.reload();KID.leaving=false;};if(!KID.armed){go();return;}KID.armed=false;addEventListener('popstate',go,{once:true});setTimeout(go,250);try{history.back();}catch(e){go();}}
document.addEventListener('visibilitychange',()=>{if(!ac||paused)return;document.hidden?ac.suspend():ac.resume();});
for(const k of['pointerdown','keydown'])addEventListener(k,()=>{KID.idle=performance.now();KID.n=0;document.querySelectorAll('.nudge').forEach(e=>e.classList.remove('nudge'));},true);
setInterval(()=>{if(paused||document.hidden)return;const L=[...document.querySelectorAll('button')].filter(b=>!b.closest('#pad,#pause')&&!b.disabled&&!b.hidden&&!b.dataset.done&&!b.classList.contains('off')&&b.getClientRects().length);if(!L.length){KID.idle=performance.now();return;}
 if((performance.now()-KID.idle)*SPEED/1000<8+KID.n*7)return;KID.n++;L.forEach(b=>flash(b,'nudge'));const g=said[said.length-1];if(KID.n<3&&g&&LINES[g][0]==='guide')say(g);else S.pop();},500);
