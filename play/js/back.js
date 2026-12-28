// The back button, or a swipe from the edge of a phone where the walking thumb is, must not throw a child out of the game.
// Browsers skip history entries that were added without a touch, so every touch or key adds one until a small stack of them stands ready.
// Each "back" takes one away and closes whatever is open; in the open street nothing happens. The next touches fill the stack again.
const DEPTH=6;
export function guardBack(G,UI,Snd){const num=s=>Number.isInteger(s?.g)?s.g:-1;let at=Math.max(0,num(history.state)),last=-1e9;
  const put=(n,push)=>{try{history[push?'pushState':'replaceState']({g:n},'');at=n;}catch{}};put(at,false);
  // while a job or homework page is open its own entries lie on top: adding one of ours would mix them up
  const grow=e=>{if(e.type==='pointerup'&&e.pointerType!=='mouse'||e.code==='Escape'||e.repeat)return;const n=performance.now();if(at>=DEPTH||n-last<250||G.page)return;last=n;put(at+1,true);};
  for(const t of['touchend','pointerup','keydown'])addEventListener(t,grow,{capture:true,passive:true});
  // iPhones: a touch on the game picture right at the edge starts walking or looking, not the browser's own "back" swipe
  addEventListener('touchstart',e=>{const x=e.touches[0]?.clientX;if((x<30||x>innerWidth-30)&&e.cancelable&&e.target?.id==='c')e.preventDefault();},{capture:true,passive:false});
  const close=()=>{if(G.page){G.page.back();return;}const d=document.querySelector('dialog.lo-root[open]');if(d){d.dispatchEvent(new Event('cancel',{cancelable:true}));return;}
    const m=document.querySelector('#meet .x');if(m){m.click();return;}if(G.photo){document.querySelector('#view .bk')?.click();return;}
    if(UI.ui.panelOpen&&document.querySelector('#panel')._soft){Snd.sfx('back');UI.closePanel();}};
  addEventListener('popstate',e=>{if(!e.state&&location.hash){/* an invitation link, not a step back */setTimeout(()=>{if(!history.state)put(0,false);},60);return;}
    const g=Math.max(0,num(e.state)),back=g<at||num(e.state)<0;at=g;if(!back)return;try{close();}catch(x){console.warn('back',x);}if(at===0)put(1,true);});
  return{get depth(){return at;}};}
