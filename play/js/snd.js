// Thin, safe door to sound.js: if it is missing or fails, the game is simply quiet.
let M=null;export const ready=import('./sound.js').then(m=>{M=m;}).catch(e=>console.warn('skipped sound.js',e?.message||e));const t=f=>{try{return f();}catch(e){console.warn('sound',e?.message||e);}};
export const sfx=(...a)=>{t(()=>M?.sfx?.(...a));},setMute=v=>{t(()=>M?.setMute?.(v));},setMusic=v=>{t(()=>M?.setMusic?.(v));},stopVoice=()=>{t(()=>M?.stopVoice?.());},initVoices=()=>t(()=>M?.initVoices?.()),tickSound=(...a)=>{t(()=>M?.tickSound?.(...a));},audio=()=>t(()=>M?.audio?.())||null;
export const say=async n=>{if(!n)return 0;try{return(await M?.say?.(n))||0;}catch{return 0;}};export const mod=()=>M;
