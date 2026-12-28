// Things friends do together: a café shift, a race to the bridge, pigeon photos and fireworks.
// The rules are in ../coop.js, where the host decides. This file only shows them and passes on what the player does.
// Alone, everything here still works: a shift is the normal shift, and the race is against the friend.
import { createCoop, PRIZES } from '../coop.js';
import { person } from '../lobby-art.js';
import { ICON, img } from './icons.js';
import { Mesher, box, cyl, sph, cone, canvasTex } from './build.js';
import { W } from './cafe.js';
import { I, toggleRun } from './input.js';
import { spawn } from './player.js';
import { clamp } from './assets.js';
import { save } from './save.js';

const pic = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128" fill="none" stroke="#33214f" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
const OWN = {
  flag: pic('<path d="M14 60V5" stroke-width="5"/><path d="M14 8h40v28H14z" fill="#fff"/><path d="M14 8h10v7H14zM34 8h10v7H34zM24 15h10v7H24zM44 15h10v7H44zM14 22h10v7H14zM34 22h10v7H34zM24 29h10v7H24zM44 29h10v7H44z" fill="#33214f" stroke="none"/><path d="M14 8h40v28H14"/>'),
  crown: pic('<path d="M8 20l12 12 12-20 12 20 12-12-5 34H13z" fill="#ffcf4a"/><path d="M13 46h38" /><circle cx="32" cy="38" r="4" fill="#ff6b57"/><circle cx="8" cy="18" r="4" fill="#ff9fb8"/><circle cx="32" cy="10" r="4" fill="#7fe08f"/><circle cx="56" cy="18" r="4" fill="#7fb7d8"/>'),
  umbrella: pic('<path d="M32 10v40a6 6 0 0 0 12 0" stroke-width="5"/><path d="M5 34a27 26 0 0 1 54 0c-6-5-12-5-18 0-6-5-12-5-18 0-6-5-12-5-18 0z" fill="#ff6b57"/><path d="M23 34c0-12 4-20 9-26 5 6 9 14 9 26-6-5-12-5-18 0z" fill="#fff1d6"/>'),
  hotdog: pic('<rect x="7" y="25" width="50" height="25" rx="12" fill="#e8b46a"/><rect x="3" y="17" width="58" height="17" rx="8.5" fill="#d4502f"/><path d="M11 26l6-4 6 6 6-6 6 6 6-6 6 6 6-4" stroke="#ffd23a" stroke-width="4.6"/>'),
  clock: pic('<circle cx="32" cy="34" r="24" fill="#fff"/><path d="M32 20v14l10 6" stroke-width="5"/><path d="M12 10l-6 6M52 10l6 6" stroke-width="5"/>'),
  star: pic('<path d="M32 5l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2z" fill="#ffcf4a"/><path d="M25 32v2M39 32v2M26 40c3 4 9 4 12 0"/>'),
  tray: pic('<path d="M14 26a10 9 0 0 1 20 0z" fill="#e3a04e"/><path d="M38 14h12l-2 12h-8z" fill="#fff"/><path d="M6 28h52l-6 9H12z" fill="#cfd3d8"/><path d="M22 38c0 8 4 12 10 12s10-4 10-12" fill="#ffd2a6"/><path d="M32 50v9" stroke-width="5"/>'),
  pencil: pic('<path d="M12 44L42 12l11 10-31 32-14 4z" fill="#ffcf4a"/><path d="M36 18l11 10M12 44l10 10"/><path d="M42 12l5-5 11 10-5 5z" fill="#ff9fb8"/>'),
};

const CSS = `
#tg{position:fixed;inset:0;pointer-events:none;z-index:3}#tg button{pointer-events:auto}body.photo #tg{display:none}
.tg-f{display:inline-block;width:46px;height:46px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px #fff,0 0 0 6px #33214f55;overflow:hidden;flex:none;position:relative}.tg-f svg{display:block;width:100%;height:100%}.tg-f.me{box-shadow:0 0 0 3px #fff,0 0 0 7px var(--gold)}
.tg-card{position:absolute;left:50%;top:calc(226px + var(--sat));transform:translateX(-50%);display:flex;align-items:center;gap:14px;background:var(--cream);border-radius:28px;padding:12px 16px;box-shadow:0 5px 0 #33214f44,0 12px 30px #0005;animation:drop .3s;font-size:26px;font-weight:900;white-space:nowrap;max-width:96vw}
.tg-card>img{width:52px;height:52px}.tg-card .fs{display:flex;gap:12px;padding:0 6px}.tg-card button{width:64px;height:64px;border-radius:50%;background:var(--gold);display:grid;place-items:center;box-shadow:0 4px 0 #33214f44;flex:none}.tg-card button.no{background:#fff;width:52px;height:52px}.tg-card button img{width:38px;height:38px}.tg-card button.no img{width:24px;height:24px}.tg-card b{min-width:1.3em;text-align:center;font-variant-numeric:tabular-nums}
.tg-bar{position:absolute;left:50%;top:calc(140px + var(--sat));transform:translateX(-50%);width:min(560px,92vw);height:58px;background:#fff6e4ee;border-radius:99px;box-shadow:0 4px 0 #33214f33,0 8px 20px #0003}
.tg-bar i{position:absolute;left:30px;right:104px;top:27px;height:6px;border-radius:3px;background:repeating-linear-gradient(90deg,#33214f55 0 12px,#0000 12px 22px)}.tg-bar>img{position:absolute;right:56px;top:6px;width:44px;height:44px}.tg-bar .way{position:absolute;left:30px;right:104px;top:6px;height:46px}.tg-bar .tg-f{position:absolute;top:0;width:42px;height:42px;margin-left:-21px;transition:left .3s linear}.tg-bar .tg-f.me{z-index:2}
.tg-bar button{position:absolute;right:8px;top:8px;width:42px;height:42px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 3px 0 #33214f33}.tg-bar button:before{content:"";position:absolute;inset:-8px}.tg-bar button img{width:18px;height:18px}
.tg-big{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:clamp(120px,30vmin,240px);line-height:1;font-weight:900;color:#fff6e4;-webkit-text-stroke:.05em #33214f;paint-order:stroke fill;text-shadow:0 .05em 0 #33214f;animation:tgbig .9s both}
@keyframes tgbig{0%{opacity:0;transform:scale(1.9)}22%{opacity:1;transform:scale(1)}72%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.8)}}
.tg-pod{display:flex;align-items:flex-end;justify-content:center;gap:clamp(6px,2vw,16px);padding-top:6px}.tg-pod div{display:grid;justify-items:center;gap:8px}.tg-pod .pz{margin-bottom:-22px;z-index:1;animation:tgtop .7s .25s both}@keyframes tgtop{0%{transform:translateY(-70px) rotate(-50deg);opacity:0}45%{transform:none;opacity:1}58%{transform:scale(1.3,.6)}75%{transform:scale(.9,1.15)}}.tg-pod .tg-f{width:clamp(58px,15vw,92px);height:clamp(58px,15vw,92px)}.tg-pod .pz{width:clamp(38px,9vw,58px);height:clamp(38px,9vw,58px)}.tg-pod s{text-decoration:none;display:grid;place-items:center;width:clamp(66px,18vw,112px);border-radius:16px 16px 0 0;background:var(--gold);font-size:40px;font-weight:900;box-shadow:inset 0 -8px 0 #33214f22}
.tg-pod .n1 s{height:clamp(72px,18vh,116px)}.tg-pod .n2 s{height:clamp(52px,13vh,84px);background:#cfd8ea}.tg-pod .n3 s{height:clamp(42px,9vh,60px);background:#e8a872}.tg-pod .n4 s{height:clamp(36px,7vh,46px);background:#9adfb0}
.tg-go{display:flex;gap:14px;justify-content:center;margin-top:16px;flex-wrap:wrap}
.tg-aw{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}.tg-aw div{background:#fff;border-radius:24px;padding:14px 16px;display:grid;justify-items:center;gap:8px;min-width:108px;box-shadow:0 5px 0 #33214f22;font-size:24px;font-weight:900}.tg-aw .tg-f{width:72px;height:72px}.tg-aw .n{display:flex;align-items:center;gap:6px}
.tg-tab{text-align:center}.tg-tab .ask{display:flex;align-items:center;justify-content:center;gap:12px;font-size:30px;font-weight:900}.tg-tab .num{min-width:240px;background:#33214f0f;border-radius:22px;padding:4px 14px;margin:10px 0 14px}.tg-tab .fs{display:flex;gap:18px;justify-content:center;min-height:62px}.tg-tab .tg-f{overflow:visible;width:56px;height:56px;opacity:.55}.tg-tab .tg-f svg{border-radius:50%}.tg-tab .tg-f.yes{opacity:1}.tg-tab .tg-f.yes:after{content:"";position:absolute;right:-9px;bottom:-7px;width:30px;height:30px;background:center/contain no-repeat var(--ok)}.tg-tab .btn[disabled]{opacity:.5}
body:has(#say:not([hidden])) .tg-bar{top:calc(214px + var(--sat))}
@media (max-height:480px){.tg-bar,.tg-card{top:calc(10px + var(--sat));width:auto}.tg-bar{width:min(330px,40vw);height:50px}.tg-bar i{top:23px}.tg-bar .way,.tg-bar>img,.tg-bar button{top:3px}.tg-card{padding:6px 10px;gap:8px;font-size:20px}.tg-card>img{width:36px;height:36px}.tg-card .tg-f{width:36px;height:36px}.tg-card .fs{gap:0;padding:0 6px}.tg-card .fs .tg-f+.tg-f{margin-left:-6px}body.touch .tg-card{top:auto;bottom:calc(14px + var(--sab));left:calc(50% - 20px)}.tg-card button,.tg-card button.no{width:48px;height:48px}.tg-card button img{width:30px;height:30px}body:has(#say:not([hidden])) .tg-bar{top:calc(10px + var(--sat))}}
@media (max-width:420px){.tg-card{gap:8px;padding:10px;font-size:22px}.tg-card>img{width:42px;height:42px}.tg-card .tg-f{width:40px;height:40px}}`;

const FRIEND = { skin: 4, hair: 5, hairColor: 0, color: 2, hat: 1 };      // the same child who looks for pigeons with you
const FINISH = [678, 443], START = [-69.2, 657.2], LEAVE = 2.36, REACH = 7;      // LEAVE: the way the street goes from the start, so that nobody stands facing a wall

export async function createTogether(ctx) {
  const { G, scene, nav, P, S, UI, Snd, Marks, Actors, mat } = ctx, { sfx } = Snd;
  Object.assign(ICON, OWN);
  const friends = G.mods.friends, net = friends?.net;
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
  document.documentElement.style.setProperty('--ok', `url("data:image/svg+xml;utf8,${encodeURIComponent(ICON.check)}")`);
  const root = document.createElement('div'); root.id = 'tg'; document.body.append(root);
  const coop = net ? createCoop({ net, courses: [{ start: START, finish: FINISH, ry: LEAVE, r: REACH }], customers: G.mods.cafe?.kit?.CUST.length ?? 10 }) : null;

  // ---- small helpers ----
  const timers = new Set(), wait = s => new Promise(r => timers.add({ t: s, r }));
  const cafe = () => G.mods.cafe, kit = () => G.mods.cafe?.kit;
  const looks = slot => slot === net?.slot || slot < 0 ? S.look : net?.members.find(m => m.slot === slot) ?? null;
  const face = (look, o = {}) => look ? `<span class="tg-f ${o.cls ?? ''}">${person(look, o.mood)}</span>` : '';
  const faces = slots => slots.map(s => face(looks(s), { cls: s === net?.slot ? 'me' : '' })).join('');
  const src = n => 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[n] ?? ICON.star);
  /** Put HTML into a box on the screen, and only touch the page when it changed. */
  const boxes = {};
  function show(name, html, click) {
    let b = boxes[name];
    if (!html) { b?.el.remove(); delete boxes[name]; return; }
    if (!b) { b = boxes[name] = { el: document.createElement('div'), html: '' }; b.el.className = 'tg-' + name; root.append(b.el); b.el.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t) { sfx('pop'); t.blur(); b.click?.(t.dataset.a); } }); }
    b.click = click;
    if (b.html !== html) { b.html = html; b.el.innerHTML = html; }
    return b.el;
  }
  function big(text) { show('big', ''); const el = show('big', String(text)); setTimeout(() => { if (boxes.big?.el === el) show('big', ''); }, 950); }
  async function hop(x, z, ry) {
    if (P.place !== 'city') await G.leavePlace?.(true);
    G.ride?.(null); const s = nav.safe(x, z, 0.4) ?? { x, z };
    UI.flash(true); sfx('whoosh'); spawn(s.x, s.z, ry, ry + Math.PI); G.traffic?.forget?.();
  }
  const free = () => !G.busy && !G.intro && !G.mods.opening?.on && !G.photo && !UI.ui.panelOpen && !friends?.lobby?.isOpen;

  // ---- the café shift --------------------------------------------------------------------------
  // Customers are drawn from the shared state again and again, so it does not matter whether
  // somebody comes late, was asleep for a while, or the host changed.
  const views = new Map();            // order id -> {o: from the host, seat, od: the café's own order, …}
  let job = null;                     // my own part in the shift: {joined, paid, last, away, gone}
  let owed = null;                    // the pay of a shift that ended while this page was loading itself again

  function begin() {
    const c = cafe();
    job = { joined: false, paid: false, last: null, away: 0, gone: 0, flood: null };
    c.shared = true; G.busy = true; G.activity = 'shift'; G.setQuest?.(null); G.quest = null; G.freezeTime = true;
    Marks.setGoal(null); kit().setHands([], 2);
    return job;
  }
  function end() {
    if (!job) return;
    job = null; cafe().shared = false; kit().setHands([], 1); kit().setWant?.(null);
    G.busy = false; G.activity = null; G.freezeTime = false; UI.goal(null); Marks.setGoal(null);
  }
  async function join() {
    if (job || cafe()?.busy || race) return;
    const me = begin(), first = !coop.shift.state, ok = await coop.shift.join();
    if (job !== me) return;
    if (!ok) { end(); if (!coop.together) cafe().start(); else UI.toast('bagel', 'One moment!'); return; }
    me.joined = true;
    if (coop.shift.state?.st === 'check' && !me.checked) return void forty();      // the last customer left while I said yes
    if (!S.shifts && first) { await kit().talkSal("You're early! I like you already.", 'g_sal_hello'); if (job === me) kit().talkSal('Look at the picture. Bring them that.', 'g_sal_howto'); }
    else kit().talkSal('The food is on the counter. Go!', 'g_sal_tray');
  }

  async function bring(v) {           // the customer comes, sits down and orders
    const k = kit(), seat = v.seat;
    while (seat.taken) await wait(0.1);
    seat.taken = true;
    try {
      for (let i = 0; seat.who === 'coming' && i < 40; i++) await wait(0.1);
      const soon = () => v.o.on - net.now() < 3000, a = seat.who;
      if (a && a !== 'coming' && a.ci === v.o.who && a.sitting()) k.clear(seat);
      else {
        if (a && a !== 'coming') { if (soon()) { k.clear(seat); a.remove(); seat.who = null; } else k.leave(seat); }
        if (!v.over) await k.arrive(v.o.who, seat, { seated: soon() });
      }
    } finally { seat.taken = false; }
    while (!v.over && net.now() < v.o.on) await wait(0.1);
    if (v.over || !seat.who?.top) return;
    v.od = k.order(seat, [...v.o.ks], {}); v.shown = v.o.ks.map(() => false); v.key = v.shown.join();
    refresh(v);
  }
  function refresh(v) {
    const { o, od, seat } = v, k = kit();
    if (!od || v.served) return;
    const got = o.by.map((b, i) => b >= 0 || v.sent.has(i)), key = got.join();
    if (key !== v.key) {
      v.key = key; od.got = got;
      if (v.shown.some((s, i) => s && !got[i])) { k.clear(seat); v.shown.fill(false); }
      got.forEach((g, i) => { if (!g || v.shown[i]) return; v.shown[i] = true; k.plate(seat, o.ks[i], i - (o.ks.length - 1) / 2); if (!v.sent.has(i) && !o.end) sfx('coin', 0.5); });
      const rest = o.ks.filter((_, i) => !got[i]); if (rest.length) od.b.set(rest);
    }
    if (o.end) { v.served = true; od.tip = o.tip; k.served(od); if (new Set(o.by).size > 1) { sfx('cheer', 0.4); Marks.popText('Team!', seat.x, 2.4, seat.z, '#9ff0b0'); } }
  }
  function drop(id, v) {
    v.over = true; views.delete(id);
    if (!v.od || v.served) return;
    const l = cafe().orders(), i = l.indexOf(v.od); if (i >= 0) l.splice(i, 1);
    v.od.b.remove(); if (v.seat.order === v.od) v.seat.order = null;
  }
  function drawShift() {
    const c = cafe(), s = coop.shift.state;
    if (!c?.kit) return;
    const home = c.home, see = s && !c.busy && !G.intro && (job || Math.hypot(P.x - home[0], P.z - home[1]) < 130);
    for (const [id, v] of views) if (!see || v.n !== s.n || !s.orders.some(o => o.id === id)) drop(id, v);
    if (see) for (const o of s.orders) {
      let v = views.get(o.id);
      if (!v) { if (o.end || !c.kit.seats[o.seat]) continue; v = { n: s.n, o, seat: c.kit.seats[o.seat], od: null, sent: new Set(), over: false, served: false }; views.set(o.id, v); bring(v).catch(e => console.warn('Day One: a customer got lost', e)); }
      v.o = o; refresh(v);
    }
    // After a reload in the middle of a shift: simply carry on.
    if (!job && (owed || coop.shift.mine && s.st !== 'pay') && !race && free() && !c.busy) {
      begin().joined = true;
      if (owed) { payday(owed); owed = null; } else if (s.st === 'check') forty(); else if (s.st === 'flood') job.flood = flood(s.num);
    }
    if (!job) return;
    if (coop.shift.mine) { job.joined = true; job.last = s; job.gone = 0; }
    else if (!job.joined || job.paid || net.status === 'connecting' || ++job.gone < 25) { /* wait a little */ }
    else if (s && s.st !== 'pay') { job.gone = 0; coop.shift.join(); }            // I was away for longer: back to work
    else payday({ wage: 17, tips: Math.ceil((job.last?.tips ?? 0) / Math.max(1, job.last?.team.length ?? 1)), extra: 0, num: 0, awards: [] });
    pile(c.pile);
    if (s?.st !== 'serve' || job.paid) return;
    const n = coop.shift.next(), text = `${s.done}/${coop.shift.total}`;
    if (!n) { UI.goal('check', text); Marks.setGoal(null); }
    else {
      const st = n.fetch && c.kit.stations.find(t => t.k === n.item), seat = c.kit.seats[n.seat];
      if (st) c.kit.setWant?.(st);
      UI.goal(n.item, text); Marks.setGoal(st ? { x: st.x, z: st.z, y: 1.95 } : { x: seat.give[0], z: seat.give[1], y: 2.9 });
    }
    // Somebody who wanders off for good is not kept at work.
    job.away = Math.hypot(P.x - home[0], P.z - home[1]) > 90 || P.place !== 'city' ? job.away + 1 : 0;
    if (job.away > 120) {              // paid for the part that is done, just like in a shift alone
      const pay = (s.done ? Math.max(1, Math.round(17 * s.done / coop.shift.total)) : 0) + Math.ceil(s.tips / s.team.length);
      coop.shift.leave(); end(); if (pay) { UI.earn(pay); sfx('register'); UI.toast('coin', '+$' + pay); }
    }
  }
  function give(seat) {
    if (!job || job.paid) return false;
    const v = [...views.values()].find(v => v.seat === seat && v.od && !v.o.end);
    if (!v) return true;
    const hands = kit().getHands(), left = v.o.ks.map((k, i) => i).filter(i => v.o.by[i] < 0 && !v.sent.has(i));
    if (!left.length) return true;
    const i = left.find(i => hands.includes(v.o.ks[i]));
    if (i === undefined) return false;                              // the café says "That's a different one."
    const item = v.o.ks[i];
    hands.splice(hands.indexOf(item), 1); v.sent.add(i); kit().setHands(hands); sfx('good', 0.7); refresh(v);
    coop.shift.give(v.o.id, item).then(ok => {
      v.sent.delete(i);
      if (!ok && job && !job.paid) { const h = kit().getHands(); if (h.length < 2) kit().setHands([...h, item]); sfx('back'); }
      refresh(v);
    });
    return true;
  }

  // Forty bagels, please. Everyone at work looks at the same number, and all of them have to say yes.
  function tablet() {
    const s = coop.shift.state;
    if (!job?.tablet) return;
    if (s?.st !== 'check') { job.tablet = job.typing = false; UI.closePanel(); return; }
    if (job.typing) return;
    const yes = s.ok.includes(net.slot), people = s.team.map(t => t[0] === net.selfId ? net.slot : net.members.find(m => m.id === t[0])?.slot).filter(v => v !== undefined);
    const html = `<div class="tg-tab"><div class="ask">${img('bagel', 64)}<span>40, please!</span></div><div class="num">${s.num}</div><div class="fs">${people.map(p => face(looks(p), { cls: (s.ok.includes(p) ? 'yes ' : '') + (p === net.slot ? 'me' : '') })).join('')}</div><div class="tg-go"><button class="btn alt" data-a="fix">${img('pencil', 44)}Change</button><button class="btn" data-a="ok" ${yes ? 'disabled' : ''}>${img('check', 44)}Send</button></div></div>`;
    if (html === job.tabHtml && UI.ui.panelOpen) return;
    job.tabHtml = html;
    const card = UI.panel(html, { soft: false });
    card.querySelector('[data-a=ok]').onclick = () => { sfx('good'); coop.shift.ok(); };
    card.querySelector('[data-a=fix]').onclick = async () => {
      const me = job; me.typing = true; me.tabHtml = ''; sfx('pop');
      const n = await kit().tablet(); if (job !== me) return;
      await coop.shift.number(n); me.typing = false; if (job === me) tablet();
    };
  }
  async function forty() {
    const me = job; me.checked = true;
    kit().setHands([]); UI.goal(null); Marks.setGoal(null); await wait(1);
    await kit().talkSal('We need forty bagels for tomorrow.', 'g_sal_order');
    if (job === me && coop.shift.state?.st === 'check') { me.tablet = true; tablet(); }
  }
  async function flood(num) {
    const me = job, k = kit();
    if (me.tablet) { me.tablet = me.typing = false; UI.closePanel(); }
    k.setHands([]); UI.goal(null); bags.clear(); heap = null;
    await k.flood(num);
    if (job === me) k.setHands([], 2);
    for (let i = 0; i < 8 && coop.shift.state?.st === 'flood' && !await coop.shift.ok(); i++);
  }
  // The pile of 400 is one pile: a bagel that a friend gives away is gone from my pile too.
  const bags = new Set();
  let heap = null;
  function pile(now) {
    heap = now ?? heap;                // the café forgets the pile together with the last bagel, and friends need to hear about that one too
    heap?.people.forEach((q, i) => {
      if (q.got && !bags.has(i)) { bags.add(i); net.send('cafe', { op: 'bag', n: i }); }
      else if (now && !q.got && bags.has(i)) now.hand(q);
    });
  }
  async function payday(d) {
    const me = job, k = kit();
    if (!me || me.paid) return;
    me.paid = true;
    if (me.tablet) { me.tablet = me.typing = false; UI.closePanel(); }
    k.setHands([]); UI.goal(null); Marks.setGoal(null);
    try { await me.flood; } catch (e) { console.warn('Day One: flood', e); }
    if (d.extra === 10) { sfx('fanfare'); Marks.popText('+$10', P.x, 2.1, P.z); await k.talkSal('Good eyes! You just saved my street.', 'g_sal_caught'); }
    else if (d.num > 0 && d.num < 40) await k.talkSal(`Only ${d.num}? Small breakfast. Okay!`);
    await wait(0.4); k.talkSal("Good shift. Here's your pay.", 'g_sal_end');
    const rows = [['coffee', '1 hour', d.wage], ['heart', 'Tips', d.tips]]; if (d.extra) rows.push(['bagel', 'Extra', d.extra]);
    await k.pay(rows); S.shifts++; save();
    if (d.awards.length > 1) await awards(d.awards);
    if (job === me) { end(); G.chooseNext?.(); }
  }
  const awards = list => new Promise(res => {
    sfx('fanfare1');
    const c = UI.panel(`<div class="tg-aw">${list.map(a => `<div>${face(looks(a.slot), { cls: a.id === net.selfId ? 'me' : '', mood: 'cheer' })}<img src="${src(a.award)}" width="58" height="58" alt=""><span class="n">${img('bagel', 28)}${a.items}</span></div>`).join('')}</div><div class="tg-go"><button class="btn">${img('check', 44)}Yay!</button></div>`, { onClose: res });
    c.querySelector('.btn').onclick = () => UI.closePanel();
  });

  // ---- the race --------------------------------------------------------------------------------
  let race = null;                    // while I run: {solo, on: running, done, before: was "run" on?, …}
  const said = new Set();             // invitations I answered

  function lineUp(solo) {
    race = { solo, on: false, done: false, before: I.runLock }; clearTops();
    G.busy = true; G.activity = 'race'; G.setQuest?.(null); G.quest = 'race'; UI.goal(null); Marks.setGoal(null); show('card', '');      // with no quest at all, the café would point the arrow at Sal
    cafe()?.hold?.(20); P.lock = true; return race;
  }
  function go() {
    race.on = true; P.lock = false; toggleRun(true); big('GO!'); sfx('go');
    Marks.setGoal({ x: FINISH[0], z: FINISH[1], y: 4.6 });
  }
  function arrived(place) {
    race.done = true; P.wind = 1; toggleRun(race.before); Marks.setGoal(null); UI.goal(null);
    big(place); sfx('fanfare1'); sfx('cheer'); P.emote = 'cheer'; P.emoteT = place > 1 ? 1.3 : 2.4;
    clearTops(); top(net?.slot ?? 0, place, () => G.me, true); lookAtMe();
  }
  /** For a moment the camera stands in front of me, so that I can see what lands on my head. A step or a tap does not end it: it is short. */
  function lookAtMe() {
    if (G.view) return;
    const me = race, at = new T.Vector3(), to = new T.Vector3(), up = new T.Vector3(0, 1, 0), m = new T.Matrix4(), q = new T.Quaternion(); let t = 0;
    P.lock = true;
    const v = G.view = (c, dt) => {
      if (race !== me || (t += dt) > 3) { if (G.view === v) G.view = null; if (race === me) P.lock = false; return; }
      const k = clamp(Math.min(t / 0.55, (3 - t) / 0.4)), e = k * k * (3 - 2 * k), a = P.ry + 0.32;
      at.set(P.x + Math.sin(a) * 2.7, P.y + 1.55, P.z + Math.cos(a) * 2.7); to.set(P.x, P.y + 1.42, P.z);
      q.setFromRotationMatrix(m.lookAt(at, to, up)); c.position.lerp(at, e); c.quaternion.slerp(q, e); c.updateMatrixWorld();
    };
  }
  function stopRace() {
    if (!race) return;
    if (race.on && !race.done) toggleRun(race.before);
    race.friend?.remove(); race = null; P.wind = 1; P.lock = false; G.busy = false; G.activity = null; if (G.quest === 'race') G.quest = null;
    UI.goal(null); Marks.setGoal(null); show('bar', ''); show('big', '');
  }
  function podium(places) {
    show('bar', ''); sfx('fanfare'); Marks.setGoal(null); UI.goal(null); race.pod = true;
    const order = [1, 0, 2, 3].filter(i => places[i]), solo = race.solo; let again = false;
    const c = UI.panel(`<div class="tg-pod">${order.map(i => { const p = places[i]; return `<div class="n${i + 1}"><img class="pz" src="${src(p.prize)}" alt="">${face(p.look, { cls: p.mine ? 'me' : '', mood: 'cheer' })}<s>${i + 1}</s></div>`; }).join('')}</div><div class="tg-go"><button class="btn alt" data-a="again">${img('run', 44)}Again!</button><button class="btn" data-a="ok">${img('check', 44)}Yay!</button></div>`, { soft: false, onClose: () => { stopRace(); if (again) solo ? alone() : ready(); else if (S.shifts) G.chooseNext?.(); } });
    c.querySelector('[data-a=again]').onclick = () => { again = true; UI.closePanel(); };
    c.querySelector('[data-a=ok]').onclick = () => UI.closePanel();
  }
  function bar(list) {
    const el = show('bar', `<i></i>${img('flag', 44)}<div class="way"></div><button data-a="stop" aria-label="Stop">${img('x', 18)}</button>`, () => { if (race && !race.solo) coop.race.cancel(); stopRace(); }), way = el.querySelector('.way');
    for (const p of list) {
      let f = way.querySelector(`[data-p="${p.slot}"]`);
      if (!f) { way.insertAdjacentHTML('beforeend', face(p.look, { cls: p.mine ? 'me' : '' })); f = way.lastElementChild; if (!f) continue; f.dataset.p = p.slot; }
      f.style.left = `calc(${(p.part * 100).toFixed(1)}% + ${way.children.length > 1 && !p.mine ? 9 * (p.slot % 4 + 1) * (1 - p.part) : 0}px)`;      // at the start they would hide each other
    }
    for (const f of [...way.children]) if (!list.some(p => String(p.slot) === f.dataset.p)) f.remove();
  }
  const meters = () => Math.max(0, Math.round((Math.hypot(P.x - FINISH[0], P.z - FINISH[1]) - REACH) / 10) * 10);
  async function ready() {
    if (!coop?.together) return alone();
    const ok = await coop.race.ready(0);
    if (!ok && !race) UI.toast('flag', 'Next race!');
  }

  // Alone: the friend runs along, never far ahead and never far behind.
  async function alone() {
    if (race || G.busy) return;
    const me = lineUp(true), a = LEAVE, side = k => [START[0] + Math.cos(a) * k, START[1] - Math.sin(a) * k];
    await hop(...side(-0.8), a); P.lock = true;
    const s = nav.safe(...side(0.9), 0.4) ?? { x: START[0], z: START[1] }, f = await Actors.actor('friend', { look: FRIEND, x: s.x, z: s.z, ry: a });
    if (race !== me) { f.remove(); return; }
    me.friend = f; f.anim = 'wave'; UI.talk('friend', 'Race you to the bridge!', 'g_race'); await wait(2.2); f.anim = 'idle';
    for (let k = 3; k; k--) { if (race !== me) return; big(k); sfx('tick'); await wait(1); }
    if (race !== me) return;
    go(); me.whole = Marks.wayLeft(P.x, P.z) || 1;
    const way = Marks.route(f.x, f.z, 4000).filter((_, i, l) => i && (i % 3 === 0 || i === l.length - 1)); way.push([FINISH[0] + 2.2, FINISH[1] + 1.5]);
    f.walk(way, 8.5).then(() => { if (race === me) { me.first ??= 'friend'; me.fdone = true; f.anim = 'cheer'; f.ry = a + Math.PI; top('friend', me.first === 'me' ? 2 : 1, () => me.friend === f && race === me ? f.p : null); } });
  }
  function runAlone() {
    const f = race.friend, mineLeft = race.done ? 0 : Marks.wayLeft(P.x, P.z), his = race.fdone ? 0 : Marks.wayLeft(f.x, f.z), part = v => clamp(1 - v / race.whole, 0, 1);
    const ahead = (part(his) - part(mineLeft)) * 900;               // metres the friend is in front of me
    if (!race.fdone) f.sp0 = race.done ? 9 : clamp(9 - ahead * 0.13, 3.2, part(his) > 0.85 ? 8.8 : 11);
    if (!race.done) { P.wind = 1 + 0.18 * clamp((ahead - 5) / 45, 0, 1); if (Math.hypot(P.x - FINISH[0], P.z - FINISH[1]) < REACH) { race.first ??= 'me'; arrived(race.first === 'me' ? 1 : 2); } else UI.goal('bridge', meters() + ' m'); }
    bar([{ slot: 9, look: FRIEND, part: part(his) }, { slot: 0, look: S.look, mine: true, part: part(mineLeft) }]);
    if (race.done && race.fdone && !race.pod) {
      race.pod = true; const me = race, me1 = { look: S.look, mine: true }, he = { look: FRIEND };
      wait(2.9).then(() => { if (race === me) podium((race.first === 'me' ? [me1, he] : [he, me1]).map((p, i) => ({ ...p, prize: PRIZES[i] }))); });
    }
  }

  // ---- what the rules tell us ----
  if (coop) {
    friends.onEvent.push((type, data, from) => {
      coop.event(type, data, from?.id ?? from);
      if (type === 'cafe' && data.op === 'bag') bags.add(data.n);
      if (type === 'fireworks' && !G.busy && !G.intro) G.fireworks?.(true);
    });
    coop.on('check', () => { if (job && !job.paid) { if (!job.checked) forty(); else tablet(); } });
    coop.on('flood', d => { if (job && !job.paid) job.flood = flood(d.num); });
    coop.on('pay', d => { if (job) payday(d); else owed = d; });
    coop.on('raceCount', async d => {
      if (!d.mine) return;
      if (!race) {
        if (G.busy || G.intro) return void coop.race.cancel();
        if (UI.ui.panelOpen) UI.closePanel();
        const me = lineUp(false), s = coop.race.spot();
        await hop(s.x, s.z, s.ry); if (race === me && coop.race.locked) P.lock = true;
      }
      big(d.left); sfx('tick');
    });
    coop.on('raceGo', async d => {
      clearTops(); if (!d.mine) return;
      if (race) return void (race.solo || go());
      if (d.late > 20000 || !free()) return void coop.race.cancel();      // this page was loaded again in the middle of the race, or it slept through it
      const me = lineUp(false), s = coop.race.spot(); await hop(s.x, s.z, s.ry); if (race === me) go();
    });
    coop.on('raceIn', d => { if (d.mine && race && !race.solo && !race.done) return arrived(d.place); if (race) sfx('cheer', 0.4); theirs(d); });
    coop.on('podium', d => {
      if (!race || race.solo) return;
      const me = race, list = d.places.map(p => ({ ...p, look: looks(p.slot) }));
      if (!me.done) { me.done = true; P.wind = 1; toggleRun(me.before); }
      for (const p of d.places) if (!p.mine) theirs(p);
      wait(2.9).then(() => { if (race === me) podium(list); });
    });
    coop.on('raceEnd', () => { if (race && !race.solo && !race.pod) stopRace(); });
    coop.on('pigeon', d => { if (d.mine) return; const p = G.PIGEONS?.[d.id]; if (p && G.addPigeon?.(p.id, d.slot)) thanks(d.slot, 'pigeon'); });
  }
  /** A friend did something for me: their face and a picture for a moment. */
  let thankT = 0;
  function thanks(slot, icon) { const f = face(looks(slot)); if (f) { show('card', `<span class="fs">${f}</span>${img(icon, 52)}`); thankT = 2.6; } }

  function invitations(dt) {
    if ((thankT -= dt) > 0) return;
    const r = coop.race.state, s = coop.shift.state;
    if (r && !r.go && coop.race.mine) {                              // I said yes: wait for the others
      const left = Math.max(0, Math.ceil((r.at + 25000 - net.now()) / 1000));
      return void show('card', `${img('flag', 52)}<span class="fs">${faces(r.in.map(i => i[1]))}</span><b>${left}</b><button class="no" data-a="no" aria-label="No">${img('x', 24)}</button>`, () => coop.race.cancel());
    }
    const wants = r && !r.go ? { kind: 'race', n: r.n } : s && s.st === 'serve' && !coop.shift.mine ? { kind: 'shift', n: s.n } : null;      // to the very end: whoever joins brings three more customers
    if (!wants || said.has(wants.kind + wants.n) || !free() || race || job || cafe()?.busy) return void show('card', '');
    const { kind, n } = wants, who = kind === 'race' ? r.in.map(i => i[1]) : s.team.map(t => net.members.find(m => m.id === t[0])?.slot).filter(v => v !== undefined);
    show('card', `<span class="fs">${faces(who)}</span>${img(kind === 'race' ? 'flag' : 'bagel', 52)}<span>${kind === 'race' ? 'Race?' : 'Help?'}</span><button data-a="yes" aria-label="Yes">${img('check', 38)}</button><button class="no" data-a="no" aria-label="No">${img('x', 24)}</button>`, async a => {
      said.add(kind + n); show('card', '');
      if (a !== 'yes') return;
      if (kind === 'race') return void ready();
      const [x, z] = W(0, 0.6); if (Math.hypot(P.x - x, P.z - z) > 25) await hop(x, z, 0.79);
      join();
    });
  }

  // ---- what lands on your head at the finish ----
  // First: a crown. Second: a hot dog, in slow motion. Third: a tiny umbrella. Fourth: a pigeon. Everybody in the
  // city sees it, and you keep it on for a while. It hangs on the head bone, so it goes wherever the head goes.
  const TOPS = {
    crown(m) { m.add(cyl(0.125, 0.112, 0.075, 20), 0xffc52e, 0, 0.04, 0); m.add(cyl(0.118, 0.105, 0.02, 20), 0xc8402f, 0, 0.075, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = Math.sin(a) * 0.116, z = Math.cos(a) * 0.116; m.add(cone(0.036, 0.11, 8), 0xffc52e, x, 0.12, z); m.add(sph(0.017, 10, 8), [0xff6b57, 0x4fa36b, 0x3f6fd1][i % 3], x, 0.18, z); } },
    hotdog(m) { for (const s of [-1, 1]) m.add(sph(1, 20, 12), 0xe8b46a, 0, 0.052, s * 0.042, 0, 0, 0, 0.215, 0.054, 0.056); m.add(sph(1, 20, 12), 0xc8452f, 0, 0.088, 0, 0, 0, 0, 0.255, 0.042, 0.042); for (let i = 0; i < 29; i++) { const u = i / 28 * 2 - 1; m.add(sph(0.0125, 8, 6), 0xffd23a, u * 0.2, 0.088 + 0.043 * Math.sqrt(1 - u * u * 0.61), Math.sin(i * 0.95) * 0.021); } },
    umbrella(m) { m.add(cyl(0.007, 0.007, 0.34, 8), 0xfff1d6, 0, 0.16, 0); for (let i = 0; i < 8; i++) { const g = new T.ConeGeometry(0.24, 0.12, 3, 1, false, i / 8 * Math.PI * 2, Math.PI / 4); m.add(g, i % 2 ? 0xfff1d6 : 0xff6b57, 0, 0.3, 0); } m.add(sph(0.014, 8, 6), 0xffb52e, 0, 0.37, 0); },
    pigeon(m) { m.add(sph(1, 16, 12), 0x8f9bb0, 0, 0.075, 0, 0.25, 0, 0, 0.066, 0.072, 0.105); m.add(sph(0.043, 14, 10), 0x5f7f86, 0, 0.158, 0.078); m.add(sph(1, 12, 8), 0x6fa08f, 0, 0.12, 0.066, 0.5, 0, 0, 0.044, 0.06, 0.044); m.add(cone(0.012, 0.036, 8), 0xf2a23a, 0, 0.152, 0.128, Math.PI / 2); for (const s of [-1, 1]) { m.add(sph(0.0085, 8, 6), 0xff8a3a, s * 0.034, 0.17, 0.1); m.add(sph(1, 12, 8), 0x6e7a92, s * 0.06, 0.085, -0.02, 0.2, 0, s * 0.2, 0.018, 0.048, 0.09); } m.add(box(0.06, 0.012, 0.1), 0x57627a, 0, 0.075, -0.125, 0.25); },
  };
  const tops = new Map(), SHAPE = {}, FALL = 1.25, KEEP = 60, crowns = new WeakMap();
  /** How far above the head bone does the hair, or the hat, end? Measured on the model at rest. */
  function crownOf(b) {
    if (!crowns.has(b)) {
      let y = 0.24;
      b.root.traverse(o => { if (!o.isSkinnedMesh || crowns.has(b)) return; const i = o.skeleton.bones.indexOf(b.bones.head); if (i < 0) return; o.geometry.computeBoundingBox(); y = o.geometry.boundingBox.max.y - new T.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[i].clone().invert()).y; crowns.set(b, y); });
      crowns.set(b, clamp(y, 0.16, 0.4));
    }
    const hat = b.hatM?.geometry; if (hat && !hat.boundingBox) hat.computeBoundingBox();
    return Math.max(crowns.get(b), hat ? hat.boundingBox.max.y : 0) - 0.035;
  }
  function top(key, place, body, mine = false) {
    const kind = PRIZES[place - 1]; if (!TOPS[kind] || tops.has(key)) return;
    if (!SHAPE[kind]) { const m = new Mesher(); TOPS[kind](m); SHAPE[kind] = m.geo(); }
    const g = new T.Mesh(SHAPE[kind], paint); g.layers.enable(3); g.userData.cast = true; tops.set(key, { g, body, mine, t: 0, funny: place > 1 });
    if (mine) sfx('whoosh');
  }
  const theirs = d => { const id = net.members.find(m => m.slot === d.slot)?.id; if (id) top(d.slot, d.place, () => friends.friends.get(id)?.body); };
  function clearTops() { for (const o of tops.values()) o.g.removeFromParent(); tops.clear(); }
  function moveTops(dt) {
    for (const [key, o] of tops) {
      const { g } = o, was = o.t, b = o.body(), t = o.t += dt, u = t - FALL;
      if (t > KEEP || !b && t > 5) { g.removeFromParent(); tops.delete(key); continue; }
      if (!b?.bones?.head) { g.removeFromParent(); continue; }
      if (g.parent !== b.bones.head) b.bones.head.add(g);
      // it falls fast, floats for a second just above the head, turning, and then: bonk
      const h = t < 0.3 ? 3.2 - 8 * t : t < FALL - 0.1 ? 0.8 - 0.42 * (t - 0.3) / (FALL - 0.4) : u < 0 ? -u * 3.8 : 0.05 * Math.abs(Math.sin(u * 13)) * Math.exp(-u * 5), s = u < 0 ? 0 : 0.5 * Math.exp(-u * 7) * Math.cos(u * 24), end = clamp((KEEP - t) / 0.3);
      g.position.set(0, crownOf(b) + h, 0.005); g.rotation.set(0, u < 0 ? -u * 7 : 0, u < 0 ? -u * 0.9 : 0.1 + 0.2 * Math.exp(-u * 3) * Math.sin(u * 15)); g.scale.set((1 + s * 0.6) * end, (1 - s) * end, (1 + s * 0.6) * end);
      if (was < FALL && u >= 0 && o.mine) { sfx(o.funny ? 'boing' : 'good'); if (o.funny && race?.done) { P.emote = 'shrug'; P.emoteT = 1.5; } }
    }
  }

  // ---- the flags ----
  const cloth = canvasTex(256, 160, x => { for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? '#fff9ec' : '#33214f'; x.fillRect(i * 32, j * 32, 32, 32); } });
  const clothMat = mat({ map: cloth, double: true, frag: 'em+=a*(.10+uNight*.35);' }), paint = mat({ vertexColors: true });
  const flags = [], T = G.THREE;
  function flag(x, z, ry) {
    const g = new T.Group(), m = new Mesher();
    m.add(cyl(0.26, 0.32, 0.16, 16), 0x33214f, 0, 0.08, 0); m.add(cyl(0.035, 0.04, 3.1, 10), 0xfff1d6, 0, 1.6, 0); m.add(sph(0.08, 10, 8), 0xffb52e, 0, 3.18, 0);
    const pole = new T.Mesh(m.geo(), paint); pole.layers.enable(3); g.add(pole);
    const c = new T.Mesh(new T.PlaneGeometry(1.35, 0.84, 9, 1).translate(0.71, 2.68, 0), clothMat); c.layers.enable(3); g.add(c);
    g.position.set(x, nav.groundY(x, z), z); g.rotation.y = ry; scene.add(g); nav.addObst(x, z, 0.24, 3);
    flags.push({ c, base: c.geometry.attributes.position.array.slice(), x, z });
  }
  const [fx, fz] = W(14.5, 1.5); flag(fx, fz, -0.79);
  {                                   // the finish: two poles with a checkered banner between them
    const w = 2.7, a = -Math.PI / 2, m = new Mesher(), g = new T.Group();
    for (const s of [-1, 1]) { m.add(cyl(0.07, 0.09, 4.1, 12), 0xff6b57, s * w, 2.05, 0); m.add(cyl(0.3, 0.36, 0.2, 16), 0x33214f, s * w, 0.1, 0); m.add(sph(0.15, 12, 8), 0xffb52e, s * w, 4.2, 0); }
    m.add(box(w * 2, 0.06, 0.06), 0xff6b57, 0, 4.02, 0);
    const p = new T.Mesh(m.geo(), paint); p.layers.enable(3); g.add(p);
    const t = cloth.clone(); t.wrapS = T.RepeatWrapping; t.repeat.set(3, 0.6); t.needsUpdate = true;
    const b = new T.Mesh(new T.PlaneGeometry(w * 2 - 0.1, 0.66).translate(0, 3.64, 0), mat({ map: t, double: true, frag: 'em+=a*(.10+uNight*.35);' })); b.layers.enable(3); g.add(b);
    g.position.set(FINISH[0], nav.groundY(...FINISH), FINISH[1]); g.rotation.y = a; scene.add(g);
    for (const s of [-1, 1]) nav.addObst(FINISH[0] + Math.cos(a) * s * w, FINISH[1] - Math.sin(a) * s * w, 0.3, 4);
  }
  const mark = new Marks.Bubble('flag', { style: 'need', size: 0.62, far: 45 }).at(fx, 3.3, fz);
  const raceOn = () => { const r = coop?.race.state; return !!race || !!r && !r.end && (!!r.go || coop.race.mine); };
  G.act({ x: fx, z: fz, r: 2.3, icon: 'flag', label: 'Race', pri: 0.3, when: () => !G.busy && !raceOn(), fn: () => ready() });

  // ---- every frame ----
  let slow = 0, wave = 0, listed = false, ticked = performance.now();
  // The host's copy of the rules must keep running while the host does homework (the game is paused then) or looks at another tab.
  if (coop) setInterval(() => { if (performance.now() - ticked > 400) coop.update({ x: P.x, z: P.z }); }, 250);
  return {
    coop, flag: { x: fx, z: fz }, start: { x: START[0], z: START[1] }, finish: { x: FINISH[0], z: FINISH[1] }, views,
    get job() { return job; }, get racing() { return race; },
    /** "Work" was tapped. True: friends are here, so this is a shift together. */
    work() { if (!coop?.together || !kit()) return false; join(); return true; },
    give,
    hands(items) { coop?.shift.hold(items); },
    pigeon(id) { const i = G.PIGEONS?.findIndex(p => p.id === id) ?? -1; if (i >= 0) coop?.pigeons.photo(i); },
    fireworks() { net?.send('fireworks', {}); },
    race: ready,
    update(dt) {
      for (const t of [...timers]) if ((t.t -= dt) <= 0) { timers.delete(t); t.r(); }
      ticked = performance.now(); coop?.update({ x: P.x, z: P.z }); moveTops(dt);
      if (race && !race.solo) {
        if (coop.race.locked) P.lock = true;
        else if (race.on && !race.done) P.wind = coop.race.tailwind;
      }
      const cp = G.camera.position; wave += dt;
      for (const f of flags) if (Math.hypot(cp.x - f.x, cp.z - f.z) < 70) { const p = f.c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = (f.base[i * 3] - 0.035) / 1.35; p.array[i * 3 + 2] = Math.sin(wave * 5 - u * 5) * 0.13 * u; p.array[i * 3 + 1] = f.base[i * 3 + 1] + Math.sin(wave * 3.1 - u * 3) * 0.05 * u; } p.needsUpdate = true; }
      if ((slow -= dt) > 0) return;
      if (!listed && G.mods.quests?.quests) { listed = true; G.mods.quests.quests.race = { goal: () => ({ x: fx, z: fz, y: 3.4 }) }; }      // so that "Where to?" can point at the flag
      slow = 0.12; mark.hide(G.busy || G.intro || raceOn());
      if (coop) { drawShift(); invitations(0.12); if (job?.tablet) tablet(); }
      if (race?.on && !race.pod) {
        if (race.solo) runAlone();
        else { bar(coop.race.places().map(p => ({ ...p, look: looks(p.slot) }))); if (!race.done) UI.goal('bridge', meters() + ' m'); }
      }
    },
  };
}
