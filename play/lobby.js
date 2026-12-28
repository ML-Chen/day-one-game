// Day One lobby: how players start alone or find each other. Pictures first, few words,
// nothing to type, no names. Works with touch, mouse and keyboard.
//
//   const lobby = createLobby({net, onPlay({mode, look}) {…}});
//   lobby.open()     the first screen
//   lobby.invite()   from a button in the game
//   lobby.hud        a small button that shows who is in the city; put it anywhere
//
// Every piece of HTML below is built from this file's own text and pictures. The only things
// that come from other players are two small checked numbers, their jacket and their hat.

import { COLORS, HATS, takeLinkSecret } from './net.js';
import { PICTURES, SCENES, MARKS, HAT_NAMES, person } from './lobby-art.js';
import { qr } from './net-qr.js';

const SLOW_MS = 20000;
const LOOK = 'dayone-look';
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const btn = (act, mark, text, cls = '') => `<button type="button" class="lo-btn ${cls}" data-act="${act}">${mark ? MARKS[mark] : ''}<span>${text}</span></button>`;

// What to show when joining did not work. [title, picture, can try again]
const ENDS = {
  full: ['This city is full', 'full', true, 'Four players are already inside.'],
  declined: ['Not this time', 'door', true, 'Your friend said no.'],
  removed: ['You left the city', 'door', false, 'You can play alone.'],
  timeout: ['Nobody opened the door', 'door', true, 'Ask your friend to look at their screen.'],
  nobody: ['Nobody is home', 'nobody', true, 'Is your friend’s game open? Check the pictures.'],
  blocked: ['No way across', 'blocked', true, 'This internet won’t let the games connect. Another Wi-Fi may work.'],
  version: ['This game is old', 'slow', true, 'Reload the page to get the new one.'],
  slow: ['This is taking long', 'slow', true, 'Still trying…'],
};

export function createLobby({ net, onPlay, look: startLook } = {}) {
  if (!document.querySelector('link[data-lobby]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = new URL('./lobby.css', import.meta.url).href; l.dataset.lobby = '';
    document.head.append(l);
  }
  const look = { color: 0, hat: 0, ...startLook };
  try { const s = JSON.parse(localStorage.getItem(LOOK)); if (COLORS[s?.color] && HATS[s?.hat]) Object.assign(look, { color: s.color, hat: s.hat }); } catch { /* first visit */ }
  const saveLook = () => { net.setLook(look); try { localStorage.setItem(LOOK, JSON.stringify(look)); } catch { /* private mode */ } };
  saveLook();

  const box = el('<dialog class="lo-root" aria-labelledby="lo-title"></dialog>');
  document.body.append(box);
  let screen = '', playing = false, together = true, linkSecret = takeLinkSecret(), entered = [], goal = null, slowTimer = 0, code = null, toastTimer = 0;
  const checked = net.available().then(ok => { together = ok; if (screen === 'home') home(); return ok; }).catch(() => { together = false; });

  // Keys and taps in the lobby must not also steer the game underneath.
  for (const t of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) box.addEventListener(t, e => e.stopPropagation());
  box.addEventListener('cancel', e => { e.preventDefault(); box.querySelector('[data-act=back],[data-act=close],[data-act=stay]')?.click(); });
  box.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act(b.dataset.act, b); });

  function show(name, html, cls = '') {
    const same = name === screen;
    screen = name;
    const old = box.querySelector('.lo-page');
    const page = el(`<div class="lo-page ${cls}">${html}</div>`);
    old ? old.replaceWith(page) : box.append(page);
    if (!box.open) { box.showModal ? box.showModal() : box.setAttribute('open', ''); knockPlace(); }
    if (!same) { box.scrollTop = 0; const h = page.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    return page;
  }
  const hide = () => { screen = ''; clearTimeout(slowTimer); if (box.open) box.close ? box.close() : box.removeAttribute('open'); knockPlace(); };
  const top = (title, back = 'back', mark = 'back') => `<div class="lo-top">${back ? `<button type="button" class="lo-round" data-act="${back}" aria-label="${mark === 'no' ? 'Close' : 'Back'}">${MARKS[mark]}</button>` : '<i></i>'}<h1 id="lo-title">${title}</h1><i></i></div>`;

  // ---- jacket and hat ----
  const COLOR_NAMES = ['orange', 'red', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
  const chooser = () => `<div class="lo-me"><div class="lo-face">${person(look.color, look.hat)}</div>
    <fieldset class="lo-row" aria-label="Jacket">${COLORS.map((c, i) => `<label title="${COLOR_NAMES[i]}"><input type="radio" name="lo-c" value="${i}" aria-label="${COLOR_NAMES[i]} jacket" ${i === look.color ? 'checked' : ''}><span class="lo-dot" style="background:${c}"></span></label>`).join('')}</fieldset>
    <fieldset class="lo-row" aria-label="Hat">${HAT_NAMES.map((h, i) => `<label title="${h === 'none' ? 'no hat' : h}"><input type="radio" name="lo-h" value="${i}" aria-label="${h === 'none' ? 'no hat' : h}" ${i === look.hat ? 'checked' : ''}><span class="lo-hat">${person(look.color, i)}</span></label>`).join('')}</fieldset></div>`;
  box.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'lo-c') look.color = +t.value; else if (t.name === 'lo-h') look.hat = +t.value; else if (t.name === 'lo-relay') return net.setRelayOnly(t.checked); else return;
    saveLook();
    box.querySelector('.lo-face').innerHTML = person(look.color, look.hat);
    if (t.name === 'lo-c') box.querySelectorAll('.lo-hat').forEach((h, i) => { h.innerHTML = person(look.color, i); });
  });

  // ---- screens ----
  function home() {
    show('home', `${top('Who are you today?', playing ? 'close' : '', 'no')}${chooser()}
      <div class="lo-pics ${together ? '' : 'lo-one'}"><button type="button" data-act="alone"><span class="lo-pic">${SCENES.alone}</span><b>Play alone</b></button>
      ${together ? `<button type="button" data-act="with"><span class="lo-pic">${SCENES.together}</span><b>Play together</b></button>` : ''}</div>`, 'lo-wide');
  }
  function linkHome() {
    show('link', `${top('Your friend is waiting!', '')}${chooser()}<div class="lo-pics lo-one"><button type="button" class="lo-big" data-act="golink"><span class="lo-pic">${SCENES.together}</span><b>Go to your friend</b></button></div>
      <button type="button" class="lo-btn" data-act="home">Play alone</button>`, 'lo-wide');
  }
  const safetyNote = () => `<div class="lo-note">${MARKS.shield}<span>For grown-ups: only play with people you know. There is no chat and there are no names. ${net.relayOffered ? 'The devices connect directly and can see each other’s internet address, unless you tick the box.' : 'The devices connect directly, so they can see each other’s internet address (IP).'}</span></div>`;
  function withFriends() {
    show('with', `${top('Play together')}<div class="lo-pics"><button type="button" data-act="make"><span class="lo-pic">${SCENES.make}</span><b>My city</b></button><button type="button" data-act="keys"><span class="lo-pic">${SCENES.join}</span><b>Friend’s city</b></button></div>
      ${net.relayOffered ? '<label class="lo-check"><input type="checkbox" name="lo-relay"> Hide my internet address (slower)</label>' : ''}${safetyNote()}`);
  }
  const slots = list => `<div class="lo-slots" role="img" aria-label="${list.length} of 6 pictures">${[0, 1, 2, 3, 4, 5].map(i => PICTURES[list[i]] ? `<div class="lo-slot lo-full">${PICTURES[list[i]].art}</div>` : '<div class="lo-slot"></div>').join('')}</div>`;
  function keypad(shake) {
    if (screen !== 'keys') {
      show('keys', `${top('Tap your friend’s pictures')}<div class="lo-span" data-slots>${slots(entered)}</div>
        <div class="lo-keys lo-span">${PICTURES.map((p, i) => `<button type="button" data-act="pic" data-i="${i}" aria-label="${p.name}">${p.art}</button>`).join('')}</div>
        <button type="button" class="lo-btn lo-span" data-act="erase" aria-label="Take the last picture away">${MARKS.erase}</button>`);
    } else box.querySelector('[data-slots]').innerHTML = slots(entered);
    if (shake) box.querySelector('.lo-slots').classList.add('lo-shake');
  }
  box.addEventListener('keydown', e => {          // arrow keys walk over the picture grid
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key], keys = [...box.querySelectorAll('.lo-keys button')], i = keys.indexOf(document.activeElement);
    if (screen === 'keys' && e.key === 'Backspace') return act('erase');
    if (!step || i < 0) return;
    e.preventDefault();
    const cols = getComputedStyle(keys[0].parentNode).gridTemplateColumns.split(' ').length;
    keys[i + (Math.abs(step) === 4 ? Math.sign(step) * cols : step)]?.focus();
  });
  function calling(asking) {
    if (asking) return show('asking', `${top('Knock, knock!')}<div class="lo-scene lo-door">${SCENES.door}${person(look.color, look.hat)}</div><p>Your friend sees you at the door and has to say yes.</p>`);
    show('calling', `${top('Finding your friend')}<div class="lo-scene">${SCENES.calling}</div><p>This takes a few seconds.</p>`);
  }
  function ended(why) {
    const [title, pic, again, text] = ENDS[why] ?? ENDS.nobody;
    clearTimeout(slowTimer);
    const art = pic === 'full' ? `<div class="lo-people">${[1, 2, 5, 6].map(c => `<div class="lo-seat lo-in">${person(c, c)}</div>`).join('')}</div>` : `<div class="lo-scene">${SCENES[pic]}</div>`;
    show('end-' + why, `${top(title, '')}${art}<p>${text}</p><div class="lo-btns">${again ? btn(why === 'version' ? 'reload' : 'again', 'again', why === 'version' ? 'Reload' : 'Try again') : ''}${btn(playing ? 'close' : 'alone', 'play', 'Play alone', 'lo-go')}</div>`);
  }
  let trouble = false;
  function people() {
    const seats = net.status === 'alone' ? [{ color: look.color, hat: look.hat, self: true }] : [{ color: look.color, hat: look.hat, slot: net.slot, self: true }, ...net.members];
    seats.sort((a, b) => a.slot - b.slot);
    return `<div class="lo-people">${[0, 1, 2, 3].map(i => {
      const p = seats[i];
      if (!p) return `<div class="lo-seat">${MARKS.plus}</div>`;
      const mayRemove = net.isHost && !p.self, attrs = `class="lo-seat lo-in ${p.self ? 'lo-self' : ''} ${p.away ? 'lo-away' : ''}"`;
      const art = person(p.color, p.hat, p.away ? 'sleep' : 'happy');
      return mayRemove ? `<button type="button" ${attrs} data-act="friend" data-id="${p.id}" aria-label="Friend, ${COLOR_NAMES[p.color]} jacket">${art}</button>` : `<div ${attrs}>${art}</div>`;
    }).join('')}</div>`;
  }
  function inviting() {
    const host = net.isHost && net.status !== 'alone', full = net.members.length > 2, link = net.link(), square = link && qr(link);
    const page = show('invite', `${top(full ? 'Everyone is here!' : host ? 'Invite your friends' : 'In this city', 'close', 'no')}<div data-people>${people()}</div>
      ${full ? '' : `${host && code ? `<div class="lo-span"><p>In the same room? Tap these pictures on the other device:</p>${slots(code)}</div>` : ''}
      ${trouble ? '<div class="lo-warn">Friends may not be able to reach you on this internet.</div>' : ''}
      <div class="lo-share">${square ? `<div class="lo-qr" role="img" aria-label="Code to scan with a phone camera"><svg viewBox="-1 -1 ${square.size + 2} ${square.size + 2}" shape-rendering="crispEdges"><path d="${square.d}"/></svg></div>` : ''}<div>${btn('send', 'send', 'Send link')}${btn('close', 'play', 'Go!', 'lo-go')}</div></div>${safetyNote()}`}
      ${full ? btn('close', 'play', 'Go!', 'lo-go') : ''}${playing && net.status !== 'alone' ? btn('leave', 'leave', 'Leave my friends') : ''}`);
    return page;
  }
  function friendCard(id) {
    const f = net.members.find(m => m.id === id);
    if (!f) return inviting();
    show('friend', `${top('Ask this player to leave?', '')}<div class="lo-face" style="width:150px;margin:auto">${person(f.color, f.hat)}</div><div class="lo-btns">${btn('stay', 'yes', 'Stay', 'lo-go')}<button type="button" class="lo-btn lo-stop" data-act="bye" data-id="${f.id}">${MARKS.no}<span>Leave</span></button></div>`);
  }

  // ---- what the buttons do ----
  function start(mode) {
    hide();
    const first = !playing;
    playing = true;
    if (first || mode === 'together') onPlay?.({ mode, look: { ...look } });
  }
  function go(how) {                                // how: a function that starts joining, kept for "try again"
    goal = how; calling(); how();
    clearTimeout(slowTimer);
    slowTimer = setTimeout(() => { if (screen === 'calling') ended('slow'); }, SLOW_MS);
  }
  async function act(name, b) {
    switch (name) {
      case 'alone': case 'close': if (name === 'alone' && net.status !== 'alone') net.leave(); net.stopInviting(); return start(net.status === 'alone' ? 'alone' : 'together');
      case 'home': linkSecret = null; return home();
      case 'back': if (['calling', 'asking'].includes(screen)) net.leave(); clearTimeout(slowTimer); return screen === 'with' ? home() : withFriends();
      case 'with': return withFriends();
      case 'make': return makeCity();
      case 'keys': entered = []; return keypad();
      case 'golink': { const s = linkSecret; return go(() => net.join(s, look)); }
      case 'pic': {
        if (entered.length >= 6) return;
        entered.push(+b.dataset.i); keypad();
        if (entered.length === 6) { const c = [...entered]; setTimeout(() => { if (screen === 'keys') go(() => net.joinCode(c, look)); }, 350); }
        return;
      }
      case 'erase': entered.pop(); return keypad();
      case 'again': net.leave(); return goal ? go(goal) : withFriends();
      case 'reload': return location.reload();
      case 'send': return share(b);
      case 'friend': return friendCard(b.dataset.id);
      case 'stay': return inviting();
      case 'bye': net.remove(b.dataset.id); return inviting();
      case 'leave': net.leave(); return start('alone');
    }
  }
  async function makeCity() {
    trouble = false; code = null;
    screen = 'opening';
    net.host(look);                                  // open at once; the relays connect in the background
  }
  async function share(b) {
    const url = net.link(), label = b.querySelector('span');
    const phone = matchMedia('(pointer:coarse)').matches;
    if (phone && navigator.share) { try { await navigator.share({ title: 'Day One', url }); } catch { /* they changed their mind */ } return; }
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch {
      const t = document.createElement('textarea'); t.value = url; box.append(t); t.select(); try { ok = document.execCommand('copy'); } catch { /* no clipboard */ } t.remove();
    }
    label.textContent = ok ? 'Copied!' : 'Scan the code';
    setTimeout(() => { if (label.isConnected) label.textContent = 'Send link'; }, 2500);
  }

  // ---- somebody at the door ----
  const waiting = [];
  let card = null;
  const knockPlace = () => { if (card) (box.open ? box : document.body).append(card); };
  function nextKnock() {
    card?.remove(); card = null;
    const k = waiting[0];
    if (!k) return;
    card = el(`<div class="lo-root lo-knock" role="alertdialog" aria-live="assertive" aria-label="A player in a ${COLOR_NAMES[k.color]} jacket wants to come in"><div class="lo-face">${person(k.color, k.hat)}</div><b>May this friend come in?</b><div class="lo-btns">${btn('no', 'no', 'No', 'lo-stop')}${btn('yes', 'yes', 'Yes', 'lo-go')}</div></div>`);
    card.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; e.stopPropagation(); net.answerKnock(k.id, b.dataset.act === 'yes'); });
    for (const t of ['pointerdown', 'touchstart', 'keydown']) card.addEventListener(t, e => e.stopPropagation());
    knockPlace();
  }
  net.on('knock', k => { waiting.push(k); if (waiting.length === 1) nextKnock(); });
  net.on('knockgone', ({ id }) => { const i = waiting.findIndex(k => k.id === id); if (i >= 0) { waiting.splice(i, 1); if (i === 0) nextKnock(); } });

  // ---- keeping up with the network ----
  const seen = new Map();
  function toast(p, bye) {
    document.querySelector('.lo-toast')?.remove(); clearTimeout(toastTimer);
    const t = el(`<div class="lo-root lo-toast ${bye ? 'lo-bye' : ''}" role="status" aria-label="A friend in a ${COLOR_NAMES[p.color]} jacket ${bye ? 'left' : 'is here'}">${person(p.color, p.hat, bye ? 'sleep' : 'happy')}${bye ? MARKS.leave : MARKS.yes}</div>`);
    document.body.append(t); toastTimer = setTimeout(() => t.remove(), 2600);
  }
  net.on('code', c => { code = c?.code ?? null; if (screen === 'invite') inviting(); });
  net.on('trouble', c => { if (c === 'relay-failed' || c === 'door-blocked') { trouble = true; if (screen === 'invite') inviting(); } });
  net.on('peers', list => {
    const now = new Set(list.map(p => p.id));
    for (const p of list) { if (!seen.has(p.id) && playing && !box.open) toast(p, false); seen.set(p.id, p); }
    for (const [id, p] of seen) if (!now.has(id)) { seen.delete(id); if (playing && !box.open) toast(p, true); }
    if (screen === 'invite') { const full = list.length > 2, was = !box.querySelector('.lo-share'); if (full !== was) inviting(); else box.querySelector('[data-people]').innerHTML = people(); }
    drawHud();
  });
  net.on('status', ({ status, reason }) => {
    drawHud();
    if (status === 'waiting' && screen === 'opening') return void inviting();
    if (status === 'asking' && (screen === 'calling' || screen === 'end-slow')) { clearTimeout(slowTimer); calling(true); }
    else if (status === 'connecting' && screen === 'asking') { calling(false); clearTimeout(slowTimer); slowTimer = setTimeout(() => { if (screen === 'calling') ended('slow'); }, SLOW_MS); }
    else if (status === 'together' && ['calling', 'asking', 'end-slow'].includes(screen)) start('together');
    else if (status === 'waiting' && ['calling', 'end-slow'].includes(screen)) start('together');        // back in my own city after a reload
    else if (status === 'alone' && reason) {
      if (reason === 'wrong') { entered = []; screen = 'x'; keypad(true); return; }
      if (['calling', 'asking', 'end-slow', 'opening', 'invite'].includes(screen) || playing) ended(reason);
    }
  });
  addEventListener('hashchange', () => { const s = takeLinkSecret(); if (s) { linkSecret = s; checked.then(() => together ? linkHome() : home()); } });

  const hud = el('<button type="button" class="lo-root lo-hud" aria-label="Friends"></button>');
  hud.addEventListener('click', () => invite());
  function drawHud() {
    hud.innerHTML = person(look.color, look.hat) + net.members.map(m => person(m.color, m.hat, m.away ? 'sleep' : 'happy')).join('') + (net.members.length > 2 ? '' : MARKS.plus);
  }
  drawHud();

  /** The first screen: a link takes you to your friend, a reload takes you back, otherwise choose. */
  async function open() {
    playing = false;
    await checked;
    if (together && linkSecret) return linkHome();
    if (together && net.mayResume()) {
      calling(); goal = null;
      if (await net.resume(look)) { clearTimeout(slowTimer); slowTimer = setTimeout(() => { if (screen === 'calling') ended('slow'); }, SLOW_MS); return; }
    }
    home();
  }
  function invite() {
    if (!together) return home();
    if (net.status === 'alone') return withFriends();
    if (net.isHost) { inviting(); net.inviteCode().then(c => { if (c) { code = c; if (screen === 'invite') inviting(); } }); } else inviting();
  }
  return { open, invite, close: hide, hud, look, get isOpen() { return box.open; } };
}
