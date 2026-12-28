// Doing things together: the shared café shift, races, and finding pigeons. Rules only, no pictures.
//
//   const coop = createCoop({ net, courses: [{ start: [x, z], finish: [x, z], r: 6 }] });
//   createNet({ onEvent: (type, data, from) => { coop.event(type, data, from); … } })
//   coop.update({ x, z })                 every frame, with your own position
//   coop.on(name, fn)                     what to show; the names are listed at each part below
//
// The host's copy of this file decides. Everybody, the host included, draws from the same small
// state in net.shared, so if the host leaves, the next host simply carries on from there.
// Requests are repeated until the shared state shows that they arrived, so nothing gets lost
// when a phone loses its connection for a moment.
//
// Made for small children playing with big ones: nothing fails and nothing times out. A slow
// order gets a smaller tip, runners who fall behind get a tailwind, and everyone gets a prize.

export const FOODS = ['bagel', 'coffee', 'juice', 'muffin', 'sandwich'];
export const PRIZES = ['crown', 'hotdog', 'umbrella', 'pigeon'];     // places 1 to 4: what lands on your head, all equally silly
export const AWARDS = ['tray', 'clock', 'heart', 'star'];           // carried most, fastest order, best teamwork, brightest smile
const WAGE = 17, SEATS = 6, WALK_IN_MS = 12000, SITTING = [[0, 0], [3, 7], [4, 2]], ASK_AGAIN = 900, JOIN_MS = 25000;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const copy = v => JSON.parse(JSON.stringify(v));
/** The same "random" number on every device for the same two numbers. */
const dice = (seed, k) => { let t = (seed * 7919 + k * 104729 + 0x6d2b79f5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function createCoop({ net, courses = [], customers = 10, pigeons = 10, foods = FOODS } = {}) {
  const ears = new Map(), on = (name, fn) => { if (!ears.has(name)) ears.set(name, new Set()); ears.get(name).add(fn); return () => ears.get(name).delete(fn); };
  const emit = (name, data) => { for (const fn of ears.get(name) ?? []) try { fn(data); } catch (e) { console.error('Day One: showing "' + name + '" failed', e); } };
  const wishes = new Map();                 // key -> a request on its way to the host
  let me = { x: 0, z: 0 }, thinkAt = 0, shift = null, race = null;

  const others = () => net.members ?? [];
  const here = () => [{ id: net.selfId, slot: net.slot, away: false }, ...others()];
  const awake = () => here().filter(p => !p.away);
  const slotOf = id => here().find(p => p.id === id)?.slot ?? -1;
  // A phone that locks or loses its connection is back within seconds. Until then it keeps its place at work or in the race.
  const lostAt = new Map();
  const gone = (id, now, ms = 45000) => { if (here().some(p => p.id === id)) { lostAt.delete(id); return false; } if (!lostAt.has(id)) lostAt.set(id, now); return now - lostAt.get(id) > ms; };
  // The state comes from the host's browser. A broken or changed game there must not break ours.
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
  const listOf = (v, max, ok) => Array.isArray(v) && v.length <= max && v.every(ok), who = (r, n) => Array.isArray(r) && r.length === n && typeof r[0] === 'string';
  const SHAPES = {
    shift: s => int(s.n, 1, 1e9) && ['serve', 'check', 'flood', 'pay'].includes(s.st) && num(s.at, 0, 1e14) && int(s.seed, 0, 1e6) && int(s.k, 0, 9999) && int(s.done, 0, 9999) && int(s.tips, 0, 9999) && int(s.num, 0, 9999)
      && listOf(s.ok, 4, v => int(v, 0, 3)) && listOf(s.team, 4, t => who(t, 4) && int(t[1], 0, 9999) && num(t[2], 0, 1e6) && int(t[3], 0, 9999))
      && listOf(s.hold, 4, h => Array.isArray(h) && h.length <= 4 && int(h[0], 0, 3) && num(h[1], 0, 1e14) && h.slice(2).every(k => foods.includes(k)))
      && listOf(s.go, 4, g => Array.isArray(g) && g.length === 3 && int(g[0], 0, 3) && int(g[1], 0, 9999) && foods.includes(g[2]))
      && listOf(s.orders, 3 * SEATS, o => o && int(o.id, 0, 9999) && int(o.seat, 0, SEATS - 1) && int(o.who, 0, customers - 1) && listOf(o.ks, 2, k => foods.includes(k)) && listOf(o.by, 2, b => int(b, -1, 3)) && o.by.length === o.ks.length && num(o.at, 0, 1e14) && num(o.on, 0, 1e14) && (o.end === undefined || num(o.end, 0, 1e14) && int(o.tip, 0, 9))),
    race: s => int(s.n, 1, 1e9) && int(s.course, 0, courses.length - 1) && num(s.at, 0, 1e14) && num(s.go, 0, 1e14) && num(s.end, 0, 1e14) && listOf(s.in, 4, r => who(r, 2) && int(r[1], 0, 3)) && listOf(s.fin, 4, r => who(r, 2) && int(r[1], 0, 36e5)),
    hunt: s => listOf(s, 99, v => int(v, 0, 99)), shifts: s => int(s, 0, 1e6),
  };
  const known = new WeakMap();
  const read = key => {
    const v = net.shared[key] ?? null;
    if (v === null || typeof v !== 'object') return v !== null && SHAPES[key](v) ? v : null;
    if (!known.has(v)) known.set(v, !!SHAPES[key](v));
    return known.get(v) ? v : null;
  };
  const change = (key, fn) => { const s = copy(read(key)), out = fn(s); net.setShared(key, out === undefined ? s : out); };
  const newNumber = () => Math.floor(net.now() / 1000) % 1e9;

  // ---- asking the host ----
  function pass(type, data) { if (net.isHost) decide(type, data, net.selfId); else net.send(type, data, { to: 'host' }); }
  /** Repeats a request until done() says true or false, at most for `ms`. Resolves to that answer. */
  function wish(key, type, data, done, ms = 6000) {
    wishes.get(key)?.end(false);
    return new Promise(res => {
      const now = net.now(), w = { type, data, done, at: now, until: now + ms, end: v => { if (wishes.get(key) === w) wishes.delete(key); res(v); } };
      wishes.set(key, w); pass(type, data); settle(w, now);
    });
  }
  function settle(w, now) {
    const v = w.done();
    if (v === true || v === false) return w.end(v);
    if (now > w.until) return w.end(false);
    if (now - w.at > ASK_AGAIN) { w.at = now; pass(w.type, w.data); }
  }

  // ---- the host decides ---------------------------------------------------------------------

  function decide(type, d, from) {
    if (!net.isHost || slotOf(from) < 0) return;
    if (type === 'cafe') cafe(d, from); else if (type === 'race') racing(d, from);
  }
  const size = s => 5 + 3 * Math.max(1, s.team.length);              // how many customers come

  // shift: {n, st, at, seed, twist, team: [[id, items carried, best time, orders shared]], k: customers so far,
  //         orders: [{id, seat, who, ks: [food], by: [slot or -1], at, on: when they sit, end, tip}], done, tips, num, ok: [slot],
  //         hold: [[slot, since, food, food]] what everyone is carrying, go: [[slot, order, food]] who should fetch what}
  // What still has to be brought: [{order, seat, item, i, slot}]. slot is the player who is already
  // carrying one for it (show that face on the order), or -1.
  function needs(s = shift) {
    if (s?.st !== 'serve') return [];
    const now = net.now(), out = s.orders.filter(o => !o.end && now >= o.on).flatMap(o => o.ks.map((item, i) => ({ order: o.id, seat: o.seat, item, i, slot: -1 })).filter(n => o.by[n.i] < 0));
    // Someone who has been carrying the same thing for half a minute is doing something else.
    for (const [slot, since, ...items] of s.hold) if (now - since < 30000) for (const k of items) { const n = out.find(n => n.item === k && n.slot < 0); if (n) n.slot = slot; }
    return out;
  }
  /** Give every free player something different to fetch, and let them keep it until it is done.
   *  Without this, friends run for the same bagel. It is only a hint: anyone may bring anything. */
  function share(s) {
    const free = needs(s).filter(n => n.slot < 0), away = here().filter(p => p.away).map(p => p.slot);
    const idle = [...s.team].sort((a, b) => a[1] - b[1]).map(t => slotOf(t[0])).filter(slot => slot >= 0 && !away.includes(slot) && !needs(s).some(n => n.slot === slot));
    const claim = (o, k) => { const i = free.findIndex(n => n.order === o && n.item === k); return i >= 0 && !!free.splice(i, 1); };
    s.go = s.go.filter(g => idle.includes(g[0]) && claim(g[1], g[2]));
    for (const slot of idle) if (free.length && !s.go.some(g => g[0] === slot)) { const n = free.shift(); s.go.push([slot, n.order, n.item]); }
  }
  function cafe(d, from) {
    const now = net.now();
    if (d.op === 'join') {
      const s = read('shift');
      if (!s || s.st === 'pay' && now - s.at > 4000) {
        const count = (read('shifts') ?? 0) + 1;
        net.setShared('shifts', count);
        net.setShared('shift', { n: newNumber(), st: 'serve', at: now, seed: Math.floor(Math.random() * 1e6), twist: count % 2 === 1, team: [], k: 0, orders: [], done: 0, tips: 0, num: 0, ok: [], hold: [], go: [] });
      }
      return change('shift', s => { if ((s.st === 'serve' || s.st === 'check') && !s.team.some(t => t[0] === from)) s.team.push([from, 0, 0, 0]); });
    }
    if (!read('shift')) return;
    change('shift', s => { const out = work(s); if (out !== null) share(s); return out; });
    function work(s) {
      const mine = s.team.find(t => t[0] === from), slot = slotOf(from);
      if (!mine) return;
      if (d.op === 'leave') { s.team = s.team.filter(t => t !== mine); return s.team.length ? s : null; }
      if (d.op === 'hold') { s.hold = s.hold.filter(h => h[0] !== slot); const h = [d.item, d.item2].filter(k => foods.includes(k)); if (h.length) s.hold.push([slot, now, ...h]); return; }
      if (d.op === 'give' && s.st === 'serve') {
        const o = s.orders.find(o => o.id === d.order), i = o && !o.end ? o.ks.findIndex((k, j) => k === d.item && o.by[j] < 0) : -1;
        if (i < 0) return;
        o.by[i] = slot; mine[1]++;
        const h = s.hold.find(h => h[0] === slot), k = h ? h.indexOf(d.item, 2) : -1;
        if (k > 0) { h.splice(k, 1); if (h.length < 3) s.hold = s.hold.filter(x => x !== h); }
        if (o.by.some(b => b < 0)) return;
        const t = Math.max(0, now - o.on) / 1000, team = new Set(o.by).size > 1;
        o.tip = (t < 22 ? 3 : t < 45 ? 2 : 1) + (team ? 1 : 0); o.end = now;
        s.tips += o.tip; s.done++;
        if (!mine[2] || t < mine[2]) mine[2] = Math.max(0.1, Math.round(t * 10) / 10);
        if (team) for (const m of s.team) if (o.by.includes(slotOf(m[0]))) m[3]++;
      } else if (d.op === 'num' && s.st === 'check' && Number.isInteger(d.n)) { if (d.n !== s.num || !s.ok.includes(slot)) { s.num = d.n; s.ok = [slot]; s.at = now; } }
      else if (d.op === 'ok' && (s.st === 'check' || s.st === 'flood') && d.n === s.num && !s.ok.includes(slot)) s.ok.push(slot);
    }
  }
  /** Customer number k: who comes, what they want and which chair they like. */
  function customer(s, k) {
    const r = n => dice(s.seed, k * 8 + n), a = foods[Math.floor(r(1) * foods.length)], b = foods[Math.floor(r(2) * foods.length)];
    let who = (s.seed + k * 7) % customers;
    if (SITTING[k]) who = SITTING[k][1] % customers;
    else for (let i = 0; i < customers && s.orders.some(o => o.who === who); i++) who = (who + 1) % customers;      // nobody is in two places
    return { who, ks: k > 0 && a !== b && r(3) < 0.35 + 0.15 * s.team.length ? [a, b] : [a], seat: SITTING[k]?.[0] ?? Math.floor(r(4) * SEATS) };
  }
  function thinkShift(now) {
    if (!read('shift')) return;
    change('shift', s => {
      s.team = s.team.filter(t => !gone(t[0], now));
      if (!s.team.length) return null;
      s.hold = s.hold.filter(h => awake().some(p => p.slot === h[0] && s.team.some(t => t[0] === p.id)));
      if (s.st === 'serve') {
        s.orders = s.orders.filter(o => !o.end || now - o.end < 6000);
        const open = s.orders.filter(o => !o.end).length, last = Math.max(0, ...s.orders.map(o => o.at)), most = Math.min(SEATS, s.team.length + 2);
        const used = new Set(s.orders.filter(o => !o.end || now - o.end < 2500).map(o => o.seat));
        if (s.k < size(s) && open < most && used.size < SEATS && now - last > 1600) {
          const c = customer(s, s.k), old = s.orders.find(o => o.end && now - o.end > 2500 && !s.orders.some(n => n !== o && n.seat === o.seat && n.at > o.at));
          let walks = WALK_IN_MS;
          if (s.k < SITTING.length) walks = 600; else if (old && s.k % 3) { c.seat = old.seat; c.who = old.who; walks = 900; }      // "One more, please!"
          while (used.has(c.seat)) c.seat = (c.seat + 1) % SEATS;
          s.orders.push({ id: s.k++, seat: c.seat, who: c.who, ks: c.ks, by: c.ks.map(() => -1), at: now, on: now + walks });
        }
        share(s);
        if (s.k >= size(s) && !s.orders.length) { s.st = s.twist ? 'check' : 'pay'; s.at = now; s.num = s.twist ? 400 : 0; }
      } else if (s.st === 'check') {
        // Four eyes see more than two: the order only goes out when everyone at work has said yes.
        const eyes = awake().filter(p => s.team.some(t => t[0] === p.id));
        if (s.ok.length && (eyes.every(p => s.ok.includes(p.slot)) || now - s.at > 60000)) { s.st = s.num <= 40 ? 'pay' : 'flood'; s.at = now; s.ok = []; }
      } else if (s.st === 'flood') {
        // Everyone gives bagels away on their own screen and says OK when the pile is gone.
        const eyes = awake().filter(p => s.team.some(t => t[0] === p.id));
        if (s.ok.length && eyes.every(p => s.ok.includes(p.slot)) || now - s.at > 180000) { s.st = 'pay'; s.at = now; }
      }
      else if (now - s.at > 25000) return null;
    });
  }

  // race: {n, course, at, go: start time or 0, in: [[id, slot]], fin: [[id, ms or 0]], end}
  function racing(d, from) {
    const now = net.now(), slot = slotOf(from);
    if (d.op === 'ready') {
      if (!courses[d.course ?? 0]) return;
      const old = read('race');
      if (!old || old.end && now - old.end > 2000) net.setShared('race', { n: newNumber(), course: d.course ?? 0, at: now, go: 0, in: [], fin: [], end: 0 });
      return change('race', s => { if (!s.go && !s.in.some(r => r[0] === from)) s.in.push([from, slot]); });
    }
    if (!read('race')) return;
    change('race', s => {
      if (!s.in.some(r => r[0] === from) || s.end) return;
      if (d.op === 'cancel') { s.in = s.in.filter(r => r[0] !== from); s.fin = s.fin.filter(r => r[0] !== from); return s.in.length ? s : null; }
      if (d.op !== 'finish' || !s.go || s.fin.some(r => r[0] === from)) return;
      // The host believes its own clock and eyes, not the message.
      const c = courses[s.course], ran = now - s.go, p = from === net.selfId ? me : net.peers().find(p => p.id === from);
      if (ran < Math.hypot(c.finish[0] - c.start[0], c.finish[1] - c.start[1]) / 14 * 1000 || !p || Math.hypot(p.x - c.finish[0], p.z - c.finish[1]) > (c.r ?? 6) + 20) return;
      s.fin.push([from, Math.round(clamp(d.ms ?? ran, ran - 1500, ran))]);
      s.fin.sort((a, b) => a[1] - b[1]);
    });
  }
  function thinkRace(now) {
    if (!read('race')) return;
    change('race', s => {
      s.in = s.in.filter(r => !gone(r[0], now)); s.fin = s.fin.filter(f => s.in.some(r => r[0] === f[0]));
      if (!s.in.length || s.end && now - s.end > 16000) return null;
      if (!s.go) { s.in = s.in.filter(r => !gone(r[0], now, 3000)); if (now - s.at > (awake().every(p => s.in.some(r => r[0] === p.id)) ? 1500 : JOIN_MS)) s.go = now + 4500; return; }
      const all = s.fin.length && s.in.every(r => s.fin.some(f => f[0] === r[0]) || slotOf(r[0]) < 0), late = s.fin.length && now - s.go > s.fin[0][1] + 60000;
      if (!s.end && (all || late || now - s.go > 600000)) {
        s.end = now;
        s.fin.push(...s.in.filter(r => !s.fin.some(f => f[0] === r[0])).map(r => [r[0], 0]));      // still on the way: they get a prize too
      }
    });
  }

  // ---- everybody: what changed since the last look? ------------------------------------------

  // Café events: 'shift' {n, slots} it began (or you came into a city where one is running) ·
  // 'order' {id, seat, who, ks, sitting} a customer comes, or one who sits there already orders · 'given' {id, i, item, slot, mine} ·
  // 'served' {id, tip, slots, team} · 'check' {num, ok: [slot], first} the tablet changed ·
  // 'flood' {num} the wrong number went out · 'pay' {wage, tips, extra, total, num, awards: [{id, slot,
  // award, items}]} once per shift and only for those who worked · 'shiftEnd' {}
  let paid = 0; try { paid = +sessionStorage.getItem('dayone-paid') || 0; } catch { /* fine */ }
  function lookShift() {
    const s = read('shift'), was = shift;
    if (s === was) return;
    shift = s;
    if (!s) return emit('shiftEnd', {});
    const fresh = !was || was.n !== s.n, before = fresh ? null : was, old = new Map((before?.orders ?? []).map(o => [o.id, o]));
    if (fresh) emit('shift', { n: s.n, slots: s.team.map(t => slotOf(t[0])) });
    for (const o of s.orders) {
      const b = old.get(o.id);
      if (!b && o.end) continue;                                   // came and went before we looked
      if (!b) emit('order', { id: o.id, seat: o.seat, who: o.who, ks: [...o.ks], sitting: o.on - o.at < WALK_IN_MS });
      o.by.forEach((slot, i) => { if (slot >= 0 && (b?.by[i] ?? -1) < 0) emit('given', { id: o.id, i, item: o.ks[i], slot, mine: slot === net.slot }); });
      if (o.end && !b.end) emit('served', { id: o.id, tip: o.tip, slots: [...new Set(o.by)], team: new Set(o.by).size > 1 });
    }
    // An order that disappeared before we saw it served: clear the table anyway.
    for (const o of old.values()) if (!o.end && !s.orders.some(n => n.id === o.id)) emit('served', { id: o.id, tip: 0, slots: [], team: false });
    if (s.st === 'check' && (before?.st !== 'check' || before.num !== s.num || before.ok.length !== s.ok.length)) emit('check', { num: s.num, ok: [...s.ok], first: before?.st !== 'check' });
    if (s.st === 'flood' && before?.st !== 'flood') emit('flood', { num: s.num });
    if (s.st === 'pay' && paid !== s.n && s.team.some(t => t[0] === net.selfId)) {
      paid = s.n; try { sessionStorage.setItem('dayone-paid', paid); } catch { /* fine */ }
      const tips = Math.ceil(s.tips / s.team.length), extra = s.num === 40 ? 10 : s.num > 40 ? 5 : 0;
      emit('pay', { wage: WAGE, tips, extra, total: WAGE + tips + extra, num: s.num, awards: awards(s) });
    }
  }
  /** What to do now: {order, seat, item, i, fetch}. fetch: get it from the counter first. Null: nothing. */
  function next(slot = net.slot) {
    const all = needs(), carried = all.find(n => n.slot === slot);
    if (carried) return { ...carried, fetch: false };
    const go = shift?.go.find(g => g[0] === slot), n = go && all.find(n => n.order === go[1] && n.item === go[2] && n.slot < 0);
    return n ? { ...n, fetch: true } : null;
  }
  // Tell the host what I carry, whenever it changed.
  let hands = [], handsAt = 0;
  function syncHands(now) {
    if (shift?.st !== 'serve' || !shift.team.some(t => t[0] === net.selfId) || now - handsAt < 350) return;
    const known = (shift.hold.find(h => h[0] === net.slot) ?? []).slice(2);
    if (known.join() === hands.join()) return;
    handsAt = now;
    pass('cafe', { op: 'hold', ...(hands[0] && { item: hands[0] }), ...(hands[1] && { item2: hands[1] }) });
  }
  /** One award each: whoever stands out in something gets that one. */
  function awards(s) {
    const left = s.team.filter(t => slotOf(t[0]) >= 0), out = [];
    for (const [award, score] of [['tray', t => t[1]], ['clock', t => t[2] ? 100 - t[2] : -1], ['heart', t => t[3]], ['star', () => 1]]) {
      if (!left.length) break;
      left.sort((a, b) => score(b) - score(a));
      const t = left.shift(); out.push({ id: t[0], slot: slotOf(t[0]), award, items: t[1] });
    }
    return out;
  }

  // Race events: 'raceJoin' {course, slots, left, mine} someone wants to race (left: seconds to join) ·
  // 'raceCount' {left: 3, 2, 1, mine} · 'raceGo' {course, mine, late (ms since the start: a device that was asleep hears it later)} · 'raceIn' {slot, place, ms, mine} ·
  // 'podium' {course, places: [{id, slot, place, ms (0 = still running), prize, mine}]} · 'raceEnd' {}
  let beat = -1, went = 0, told = '', sentFinish = 0;
  function lookRace(now) {
    const s = read('race'), was = race;
    if (s !== was) {
      race = s;
      if (!s) { beat = -1; told = ''; return emit('raceEnd', {}); }
      const before = was?.n === s.n ? was : null;
      if (!before) { beat = -1; told = ''; }
      for (const [k, f] of s.fin.entries()) if (f[1] && !before?.fin.some(o => o[0] === f[0])) emit('raceIn', { slot: slotOf(f[0]), place: k + 1, ms: f[1], mine: f[0] === net.selfId });
      if (s.end && !before?.end) emit('podium', { course: s.course, places: s.fin.map((f, k) => ({ id: f[0], slot: slotOf(f[0]), place: k + 1, ms: f[1], prize: PRIZES[k], mine: f[0] === net.selfId })) });
    }
    if (!s) return;
    const mine = s.in.some(r => r[0] === net.selfId);
    if (!s.go) {
      const left = Math.max(0, Math.ceil((s.at + JOIN_MS - now) / 1000)), t = s.in.map(r => r[1]).join() + '/' + left;
      if (t !== told) { told = t; emit('raceJoin', { course: s.course, slots: s.in.map(r => r[1]), left, mine }); }
    } else if (now < s.go) {
      const left = Math.ceil((s.go - now) / 1000);
      if (left !== beat && left <= 3) { beat = left; emit('raceCount', { left, mine }); }
    } else {
      if (went !== s.n) { went = s.n; if (!s.end) emit('raceGo', { course: s.course, mine, late: Math.max(0, now - s.go) }); }      // a phone that froze during the countdown must hear it too, or its player stands locked at the start
      const c = courses[s.course];
      if (c && mine && !s.end && sentFinish !== s.n && !s.fin.some(f => f[0] === net.selfId) && Math.hypot(me.x - c.finish[0], me.z - c.finish[1]) < (c.r ?? 6)) {
        sentFinish = s.n; const n = s.n;
        wish('finish', 'race', { op: 'finish', ms: Math.round(now - s.go) }, () => { const r = read('race'); return !r || r.n !== n ? false : r.fin.some(f => f[0] === net.selfId) ? true : r.end ? false : undefined; }, 15000).then(ok => { if (!ok && sentFinish === n) sentFinish = 0; });
      }
    }
  }
  const toGo = (p, c) => Math.hypot(p.x - c.finish[0], p.z - c.finish[1]);
  const spotOf = (id, ps) => id === net.selfId ? me : ps.find(p => p.id === id);

  // Pigeon events: 'pigeon' {id, slot, mine} somebody took its picture: it counts for everyone in the
  // city, and each player keeps it in their own album · 'allPigeons' {} the city has found them all.
  let foundAll = false;
  function found(id, from) {
    if (!Number.isInteger(id) || id < 0 || id >= pigeons) return;
    emit('pigeon', { id, slot: slotOf(from), mine: from === net.selfId });
    if (net.isHost) { const h = copy(read('hunt') ?? []); if (!h.includes(id)) net.setShared('hunt', [...h, id]); }
  }

  return {
    on,
    /** True when at least one other player is in the city. */
    get together() { return others().length > 0; },
    event(type, data, from) { if (type === 'pigeon') found(data.id, from); else if (type === 'cafe' || type === 'race') decide(type, data, from); },
    update(pos) {
      if (pos) me = { x: pos.x, z: pos.z };
      const now = net.now();
      for (const w of [...wishes.values()]) settle(w, now);
      if (net.isHost && Math.abs(now - thinkAt) > 200) { thinkAt = now; thinkShift(now); thinkRace(now); }
      lookShift(); lookRace(now); syncHands(now);
      const all = (read('hunt')?.length ?? 0) >= pigeons;
      if (all && !foundAll) emit('allPigeons', {});
      foundAll = all;
    },
    shift: {
      /** null, or {n, st: 'serve' | 'check' | 'flood' | 'pay', orders, team, done, tips, …}. Read only. */
      get state() { return shift; },
      get mine() { return !!shift?.team.some(t => t[0] === net.selfId); },
      get total() { return shift ? size(shift) : 0; },
      /** Start a shift, or join the one that is running. */
      join: () => wish('join', 'cafe', { op: 'join' }, () => read('shift')?.team.some(t => t[0] === net.selfId) || undefined),
      leave: () => wish('join', 'cafe', { op: 'leave' }, () => !read('shift')?.team.some(t => t[0] === net.selfId) || undefined),
      /** Call whenever the player's hands change: hold(['bagel', 'coffee']), hold([]). */
      hold(items) { hands = items.filter(k => foods.includes(k)).slice(0, 2); },
      needs, next,
      /** Resolves to true if it counted. False: a friend was faster, so put the item back into the player's hands. */
      give(order, item) {
        const n = read('shift')?.n, o = read('shift')?.orders.find(o => o.id === order);
        if (!o || (o.by[o.ks.indexOf(item)] ?? 0) >= 0) return Promise.resolve(false);
        return wish('give' + order + item, 'cafe', { op: 'give', order, item }, () => {
          const s = read('shift'), o = s?.n === n ? s?.orders.find(o => o.id === order) : null, i = o ? o.ks.indexOf(item) : -1;
          return i < 0 ? false : o.by[i] === net.slot ? true : o.by[i] >= 0 ? false : undefined;
        });
      },
      /** The tablet: one player types a number, then everyone at work taps OK. A new number needs new OKs. */
      number: n => wish('num', 'cafe', { op: 'num', n }, () => { const s = read('shift'); return s?.st !== 'check' ? false : s.num === n && s.ok.includes(net.slot) || undefined; }),
      ok() { const n = read('shift')?.num ?? 0, st = read('shift')?.st; return wish('num', 'cafe', { op: 'ok', n }, () => { const s = read('shift'); return s?.st !== st ? !!s && s.num === n : s.num !== n ? false : s.ok.includes(net.slot) || undefined; }); },
    },
    race: {
      get state() { return race; },
      get mine() { return !!race?.in.some(r => r[0] === net.selfId); },
      /** Hold the player still while this is true: from the start of the countdown until "go". */
      get locked() { return !!race?.go && net.now() < race.go && this.mine; },
      ready: (course = 0) => wish('race', 'race', { op: 'ready', course }, () => { const r = read('race'); return !r || r.end ? undefined : r.in.some(i => i[0] === net.selfId) ? true : r.go ? false : undefined; }),
      cancel: () => wish('race', 'race', { op: 'cancel' }, () => !read('race')?.in.some(r => r[0] === net.selfId) || undefined),
      /** Where to stand at the start: side by side, facing the finish, or the way the street goes (`ry`). */
      spot(slot = net.slot) {
        const c = courses[race?.course ?? 0]; if (!c) return null;
        const a = c.ry ?? Math.atan2(c.finish[0] - c.start[0], c.finish[1] - c.start[1]), k = (slot - 1.5) * 1.3;
        return { x: c.start[0] + Math.cos(a) * k, z: c.start[1] - Math.sin(a) * k, ry: a };
      },
      /** Who is where, for a small bar on the screen: [{slot, part: 0 to 1, done, mine}], the first one first. */
      places() {
        if (!race?.go) return [];
        const c = courses[race.course], whole = toGo({ x: c.start[0], z: c.start[1] }, c), ps = net.peers();
        return race.in.map(([id, slot]) => { const p = spotOf(id, ps), f = race.fin.findIndex(f => f[0] === id && f[1]); return { slot, mine: id === net.selfId, done: f >= 0, part: f >= 0 ? 1 : p ? clamp(1 - toGo(p, c) / whole, 0, 0.99) : 0, f }; })
          .sort((a, b) => (b.done - a.done) || (a.done ? a.f - b.f : b.part - a.part)).map(({ f, ...o }) => o);
      },
      /** Multiply the running speed by this. Whoever is behind gets a tailwind, up to 18 percent. */
      get tailwind() {
        if (!this.mine || !race.go || net.now() < race.go || race.in.length < 2) return 1;
        const c = courses[race.course], ps = net.peers(), best = Math.min(...race.in.map(([id]) => { const p = spotOf(id, ps); return p ? toGo(p, c) : Infinity; }));
        return 1 + 0.18 * clamp((toGo(me, c) - best - 5) / 45, 0, 1);
      },
    },
    pigeons: {
      /** Numbers of the pigeons this city has found so far. */
      get found() { return read('hunt') ?? []; },
      photo(id) { net.send('pigeon', { id }); found(id, net.selfId); },
    },
  };
}
