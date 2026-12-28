// Thin, safe door to sound.js: if it is missing or fails, the game is simply quiet.
let M=null;export const ready=import('./sound.js').then(m=>{M=m;}).catch(e=>console.warn('skipped sound.js',e?.message||e));const t=f=>{try{return f();}catch(e){console.warn('sound',e?.message||e);}};
export const log=[];const note=n=>{if(log.length>300)log.splice(0,150);log.push([Math.round(performance.now()),n]);};
export const sfx=(...a)=>{note(a[0]);t(()=>M?.sfx?.(...a));},setMute=v=>{t(()=>M?.setMute?.(v));},setMusic=v=>{t(()=>M?.setMusic?.(v));},stopVoice=()=>{t(()=>M?.stopVoice?.());},initVoices=()=>t(()=>M?.initVoices?.()),tickSound=(...a)=>{t(()=>M?.tickSound?.(...a));},audio=()=>t(()=>M?.audio?.())||null;
export const say=async n=>{if(!n)return 0;note('voice '+n);try{return(await M?.say?.(n))||0;}catch{return 0;}};export const mod=()=>M;
