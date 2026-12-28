// Start screen and friends: joins the lobby and the network (net.js, lobby.js) to the game. Works, and does nothing, when alone.
import {createNet,ANIMS,CARRY,EMOTES} from '../net.js';import {createLobby} from '../lobby.js';import {blobAt} from './shadow.js';import {clamp,lerp} from './assets.js';import {spawn} from './player.js';
export async function createFriends(ctx){const {G,scene,P,S,People,Marks,Snd,UI,nav}=ctx,all=new Map(),api={playing:false,onEmote:[],onEvent:[]};const emo=new Set(EMOTES);
  const net=createNet({onEvent:(...a)=>got(...a),events:ctx.netEvents||{}});
  const lobby=createLobby({net,hairs:8,look:S.picked?S.look:undefined,onPlay:({mode,look})=>play(mode,look)});api.net=net;api.lobby=lobby;api.open=()=>lobby.open();lobby.hud.id='bFriends';document.querySelector('#tr').prepend(lobby.hud);
  UI.ui.onInvite=()=>lobby.invite();if(lobby.style)UI.ui.onLook=()=>lobby.style();let near=false,clockT=0;
  function play(mode,look){if(S.outfit&&look.hat!==S.look.hat)delete S.outfit.hat;Object.assign(S.look,look);S.picked=true;G.dress?.();Snd.initVoices?.();api.playing=true;lobby.close();if(mode==='look')return;if(mode==='together'&&!net.isHost)near=true;G.started?.();}
  UI.ui.onEmote=k=>{if(!emo.has(k))return;P.emote=k;P.emoteT=2.4;Snd.sfx('pop');if(k==='wave'||k==='cheer')G.mods.life?.waveBack?.();net.send('emote',{kind:k});for(const f of api.onEmote)f(k);};
  function got(type,data,from){if(type==='emote'){const f=all.get(from?.id??from);if(f&&emo.has(data.kind)){f.emo=data.kind;f.emoT=2.4;f.b.set(data.kind,'need').hide(false);f.bT=2.6;Snd.sfx('pop',clamp(1-Math.hypot(f.x-P.x,f.z-P.z)/50,.15,1));}}for(const fn of api.onEvent)fn(type,data,from);}
  const key=p=>[p.skin,p.hair,p.hairColor,p.color,p.hat].join();
  async function add(m){const f={id:m.id,k:key(m),x:0,z:0,y:0,ry:0,sp:0,emoT:0,bT:0,body:null,b:new Marks.Bubble('wave',{size:.7,far:140})};f.b.hide();all.set(m.id,f);try{const q=await People.fromLook(m);if(all.get(m.id)!==f)return;f.body=q;scene.add(q.root);}catch(e){console.warn('friend',e);}}
  const drop=id=>{const f=all.get(id);if(!f)return;all.delete(id);f.b.remove();f.body?.root.removeFromParent();};api.friends=all;
  api.update=dt=>{const op=lobby.isOpen;if(op!==api.was){api.was=op;if(op)ctx.I.enabled=false;else if(!UI.ui.panelOpen&&!G.intro)ctx.I.enabled=true;}net.setLocal({x:P.x,y:P.y,z:P.z,ry:P.ry,anim:ANIMS.includes(P.anim)?P.anim:'idle',carry:CARRY.includes(P.carry)?P.carry:'none',place:P.place});
    const ms=net.members;for(const m of ms){const f=all.get(m.id);if(!f)add(m);else if(f.k!==key(m)){drop(m.id);add(m);}}for(const id of [...all.keys()])if(!ms.some(m=>m.id===id))drop(id);
    for(const v of net.peers()){const f=all.get(v.id);if(!f)continue;const d=Math.hypot(v.x-f.x,v.z-f.z),sp=Math.min(12,d/Math.max(dt,1e-3));f.sp=d>6?0:lerp(f.sp,sp,1-Math.exp(-dt*8));f.x=v.x;f.y=v.y;f.z=v.z;f.ry=v.ry;const see=v.place===P.place;if(f.emoT>0)f.emoT-=dt;if(f.bT>0&&(f.bT-=dt)<=0)f.b.hide();
      if(f.body){f.body.root.visible=see;if(see){f.body.root.position.set(v.x,v.y,v.z);f.body.root.rotation.y=v.ry;f.body.lod(Math.hypot(v.x-P.x,v.z-P.z)*.6);f.body.update(dt,{anim:f.emoT>0?f.emo:v.anim,speed:f.sp,carry:v.carry!=='none',vy:v.vy||0,air:v.anim==='jump'});blobAt(v.x,P.place==='city'?nav.groundY(v.x,v.z):v.y,v.z,.8);}}f.b.at(v.x,v.y+1.75,v.z);if(!see)f.b.hide();
      if(near&&v.place==='city'&&P.place==='city'){near=false;const a=net.slot*2+v.ry,s=nav.safe(v.x+Math.sin(a)*1.5,v.z+Math.cos(a)*1.5,.4)||v,ry=Math.atan2(v.x-s.x,v.z-s.z);spawn(s.x,s.z,ry,ry+Math.PI);G.traffic?.forget?.();}
      // two players never stand inside each other: only my own player moves
      const px=P.x-v.x,pz=P.z-v.z,pl=Math.hypot(px,pz);if(see&&pl<.55&&!P.lock){const q={x:P.x+(pl>.01?px/pl:Math.cos(net.slot))*(.55-pl)*Math.min(1,dt*8),z:P.z+(pl>.01?pz/pl:Math.sin(net.slot))*(.55-pl)*Math.min(1,dt*8)};if(P.place!=='city'||nav.walkDist(q.x,q.z)>.3){P.x=q.x;P.z=q.z;}}}
    if((clockT-=dt)<0){clockT=2;if(net.status==='alone')return;if(net.isHost)net.setShared('clock',Math.round(S.hour*100)/100);else{const h=net.shared.clock;if(Number.isFinite(h)&&h>=0&&h<24&&Math.abs(h-S.hour)>.12)G.setHour(h);}}};
  return api;}
