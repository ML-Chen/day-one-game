// Progress lives only in this browser (localStorage). Nothing is sent anywhere.
const KEY='dayone1';const base=()=>({v:1,money:0,shifts:0,photos:[],finds:[],keys:[],seen:[],hw:[],look:{skin:1,hair:0,hairColor:1,color:0,hat:0},picked:false,pet:null,owned:[],jobs:{},outfit:null,level:null,taste:'normal',mute:false,music:true,hour:14.2,pos:null,tip:{}});
export let S=base();try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j&&j.v===1){S=Object.assign(base(),j);S.look=Object.assign(base().look,j.look||{});for(const k of['photos','finds','keys','seen','hw'])if(!Array.isArray(S[k]))S[k]=[];if(!Number.isFinite(S.money))S.money=0;}}catch{}
let t=0;export function save(now){clearTimeout(t);const w=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch{}};now?w():t=setTimeout(w,400);}
export function add(list,v){if(S[list].includes(v))return false;S[list].push(v);save();return true;}
export function reset(){const k={level:S.level,taste:S.taste,mute:S.mute,music:S.music,look:S.look};S=Object.assign(base(),k);save(true);}
addEventListener('pagehide',()=>save(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true);});
