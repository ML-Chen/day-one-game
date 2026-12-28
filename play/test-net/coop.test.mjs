// The rules for doing things together, played by simulated players. No browser needed.
// node play/test-net/coop.test.mjs
import { test, check, finish } from './lib.mjs';
import { createCoop, FOODS, AWARDS } from '../coop.js';
import { checkEvent, cleanJSON, packJSON, unpackJSON, EVENTS } from '../net-wire.js';

const COURSES = [{ start: [-71, 660], finish: [690, 440], r: 6 }, { start: [0, 0], finish: [100, 0], r: 5 }];
/** A small city in memory: messages take `lag` ms, and `loss` of the requests never arrive. */
function city(n, { lag = 40, loss = 0 } = {}) {
  let now = 1.7e12, seq = 0; const mail = [], players = [], later = (ms, fn) => mail.push({ at: now + ms, k: seq++, fn });
  const alive = () => players.filter(p => !p.gone), host = () => alive()[0];
  const add = () => {
    const p = { id: 'p' + players.length, slot: players.length, away: false, gone: false, pos: { x: 0, z: 0 }, log: [], shared: {} };
    if (players.length) p.shared = host().shared;
    p.net = {
      get isHost() { return host() === p; }, get shared() { return p.shared; }, selfId: p.id, slot: p.slot, now: () => now, peers: () => alive().filter(o => o !== p).map(o => ({ id: o.id, x: o.pos.x, z: o.pos.z })),
      get members() { return alive().filter(o => o !== p).map(o => ({ id: o.id, slot: o.slot, away: o.away })); },
      setShared(k, v) { if (host() !== p) return false; const c = cleanJSON(v); check(c !== undefined && JSON.stringify(c).length < 4096, 'shared value refused: ' + JSON.stringify(v)); if (JSON.stringify(c) === JSON.stringify(p.shared[k])) return true; p.shared = { ...p.shared, [k]: c }; const s = unpackJSON(packJSON({ k: 'set', r: 1, d: p.shared }))?.d; check(s, 'the packed state is refused: ' + JSON.stringify(p.shared).slice(0, 300)); for (const o of alive()) if (o !== p) later(lag, () => { if (!o.gone) o.shared = JSON.parse(JSON.stringify(s)); }); return true; },
      send(t, d, { to } = {}) { const c = checkEvent(EVENTS, t, d); check(c, `event refused: ${t} ${JSON.stringify(d)}`); for (const o of alive()) if (o !== p && (!to || o === host())) if (t === 'pigeon' || Math.random() >= loss) later(lag, () => { if (!o.gone) o.coop.event(t, c, p.id); }); return true; },
    };
    p.coop = createCoop({ net: p.net, courses: COURSES });
    for (const e of ['shift', 'order', 'given', 'served', 'check', 'flood', 'pay', 'shiftEnd', 'raceJoin', 'raceCount', 'raceGo', 'raceIn', 'podium', 'raceEnd', 'pigeon', 'allPigeons']) p.coop.on(e, d => p.log.push([e, d, now]));
    players.push(p); return p;
  };
  for (let i = 0; i < n; i++) add();
  const c = { players, add, alive, host, now: () => now, count: (p, e) => p.log.filter(l => l[0] === e).length, last: (p, e) => p.log.filter(l => l[0] === e).at(-1)?.[1],
    leave(p) { p.gone = true; },
    async step(ms = 50) { now += ms; for (const m of mail.filter(m => m.at <= now).sort((a, b) => a.at - b.at || a.k - b.k)) { mail.splice(mail.indexOf(m), 1); m.fn(); } for (const p of alive()) if (!p.asleep) { p.bot?.(ms / 1000); p.coop.update(p.pos); } await null; await null; await null; },
    async until(f, max = 600000, what = '') { const end = now + max; while (now < end) { await c.step(); const v = f(); if (v) return v; } throw Error('never happened: ' + what); } };
  return c;
}
/** A waiter: sees an order after it sat down, fetches one thing, brings it. `slow` = seconds per trip. */
const waiter = (p, slow = 4) => { let busy = 0, job = null, mine = []; p.rejected = 0; p.given = 0; p.idle = 0; p.bot = dt => {
  const s = p.coop.shift.state; if (!s || !p.coop.shift.mine) return; if (s.st === 'check') { if (!s.ok.includes(p.slot)) s.num === 400 ? (p.reader && p.coop.shift.number(40)) : p.coop.shift.ok(); return; }
  if (s.st !== 'serve') return; if (busy > 0) { busy -= dt; return; } const trip = () => slow / 2 * (0.7 + Math.random() * 0.6);
  if (mine.length) { const k = mine[0], to = p.coop.shift.needs().find(n => n.item === k && n.slot === p.slot) ?? p.coop.shift.needs().find(n => n.item === k); if (!to) { mine = []; p.coop.shift.hold(mine); p.rejected++; return; } if (!job) { job = to; busy = trip(); return; } const o = job.order; job = null; mine = []; p.coop.shift.hold(mine); p.coop.shift.give(o, k).then(ok => ok ? p.given++ : p.rejected++); busy = 0.3; return; }
  if (job) { mine = [job.item]; job = null; p.coop.shift.hold(mine); return; } const n = p.coop.shift.next(); if (n) { job = n; busy = trip(); } else p.idle += dt; }; };

for (const n of [1, 2, 3, 4]) await test(`a café shift with ${n} player${n > 1 ? 's' : ''}: everyone is paid, everyone gets an award`, async () => {
  const c = city(n), [a] = c.players, t0 = c.now(); c.players.forEach((p, i) => { waiter(p, 7); p.reader = !i; });
  for (const p of c.players) p.coop.shift.join(); await c.until(() => c.players.every(p => p.coop.shift.mine), 5000, 'all at work');
  await c.until(() => c.players.every(p => c.count(p, 'pay')), 900000, 'pay'); const secs = (c.now() - t0) / 1000;
  const pays = c.players.map(p => c.last(p, 'pay')), served = c.players.map(p => c.count(p, 'served')); check(served.every(s => s === 5 + 3 * n), 'served ' + served);
  check(pays.every(p => p.wage === 17 && p.extra === 10 && p.total === pays[0].total && p.awards.length === n && new Set(p.awards.map(a => a.award)).size === n), JSON.stringify(pays[0]));
  check(c.players.every(p => c.count(p, 'given') === c.count(a, 'given') && c.count(p, 'order') === 5 + 3 * n), 'the players saw different things');
  await c.until(() => c.players.every(p => c.count(p, 'shiftEnd')), 60000, 'end'); await a.coop.shift.join(); await c.step(300); check(a.coop.shift.state.twist === false, 'the second shift has the same twist');
  return `${secs.toFixed(0)} s, ${5 + 3 * n} customers, $${pays[0].total} each, ${c.players.map(p => p.given).join('+')} items, ${c.players.reduce((s, p) => s + p.rejected, 0)} trips for nothing, ${(c.players.reduce((s, p) => s + p.idle, 0) / n).toFixed(0)} s waiting`;
});
await test('40 percent of the requests get lost: nothing gets stuck, nothing counts twice', async () => {
  const c = city(3, { loss: 0.4, lag: 120 }); c.players.forEach((p, i) => { waiter(p, 3); p.reader = i === 2; p.coop.shift.join(); });
  await c.until(() => c.players.every(p => c.count(p, 'pay')), 900000, 'pay'); const a = c.last(c.players[0], 'pay'), items = a.awards.reduce((s, w) => s + w.items, 0);
  check(items === c.players.reduce((s, p) => s + p.given, 0), `the host counted ${items}, the players ${c.players.map(p => p.given)}`); return `${items} items`;
});
await test('the host leaves in the middle: the others finish the shift and are paid', async () => {
  const c = city(3); c.players.forEach((p, i) => { waiter(p); p.reader = i === 1; p.coop.shift.join(); }); const [a, b, d] = c.players;
  await c.until(() => c.count(b, 'served') === 4, 200000, 'four served'); const done = b.coop.shift.state.done; c.leave(a); await c.until(() => c.count(b, 'pay') && c.count(d, 'pay'), 900000, 'pay after the host left');
  check(done >= 4 && c.last(b, 'pay').awards.length === 2, 'wrong team at the end'); return `$${c.last(b, 'pay').total} each`;
});
await test('someone joins late and someone falls asleep: the shift goes on', async () => {
  const c = city(2); c.players.forEach((p, i) => { waiter(p); p.reader = !i; p.coop.shift.join(); }); const [a, b] = c.players; await c.until(() => c.count(a, 'served') === 2, 200000, 'two served');
  const d = c.add(); waiter(d); d.coop.shift.join(); await c.until(() => d.coop.shift.mine, 3000, 'late player at work'); b.away = b.asleep = true;
  await c.until(() => c.count(a, 'pay') && c.count(d, 'pay'), 900000, 'pay'); check(d.log.some(l => l[0] === 'order'), 'the late player saw no customers'); b.away = b.asleep = false; await c.step(200); await c.step(200); check(c.count(b, 'pay') === 1, 'the sleeper was not paid after waking up');
});
await test('a phone locks for 12 s: it is dropped, comes back, and still has its job and its race', async () => {
  const c = city(3), [a, b, d] = c.players; for (const p of c.players) { waiter(p, 7); p.coop.shift.join(); } a.reader = true; await c.until(() => c.players.every(p => p.coop.shift.mine), 5000); await c.step(8000);
  d.gone = true; await c.until(() => false, 12000).catch(() => {}); check(a.coop.shift.state.team.length === 3, 'the job is gone'); d.gone = false; d.shared = c.host().shared; await c.step(300); check(d.coop.shift.mine, 'has to ask for work again');
  await c.until(() => c.players.every(p => c.count(p, 'pay')), 400000, 'pay'); check(c.last(b, 'pay').awards.length === 3, 'awards');
  await c.until(() => !a.shared.shift, 60000); for (const p of c.players) p.coop.race.ready(1); await c.until(() => c.count(a, 'raceGo'), 20000); d.gone = true; a.pos = { x: 100, z: 0 }; await c.until(() => false, 9000).catch(() => {}); check(!c.count(a, 'podium'), 'did not wait for b'); d.gone = false; d.shared = c.host().shared; b.pos = { x: 100, z: 0 }; await c.step(500); d.pos = { x: 100, z: 0 };
  await c.until(() => c.count(d, 'podium'), 20000, 'podium'); check(c.last(d, 'podium').places.length === 3 && c.last(d, 'podium').places.every(p => p.ms > 0), JSON.stringify(c.last(d, 'podium')));
});
await test('the wrong number goes out: 400 bagels, a good laugh, and still the full pay', async () => {
  const c = city(2); c.players.forEach(p => { waiter(p); p.coop.shift.join(); }); const [a, b] = c.players; await c.until(() => a.coop.shift.state?.st === 'check', 900000, 'the tablet');
  b.bot = a.bot = null; a.coop.shift.ok(); await c.step(500); check(a.coop.shift.state.st === 'check', 'one OK was enough'); b.coop.shift.number(44); await c.until(() => a.coop.shift.state.num === 44, 3000, 'the new number'); check(a.coop.shift.state.ok.join() === '1', 'old OKs still count'); a.coop.shift.ok();
  await c.until(() => c.count(a, 'flood') && c.count(b, 'flood'), 3000, 'the truck'); check(c.last(a, 'flood').num === 44, 'number'); await c.step(3000); check(!c.count(b, 'pay'), 'pay came before the bagels were gone'); a.coop.shift.ok(); await c.step(500); check(!c.count(b, 'pay'), 'one was enough'); b.coop.shift.ok(); await c.until(() => c.count(b, 'pay'), 3000, 'pay'); check(c.last(b, 'pay').wage === 17 && c.last(b, 'pay').extra === 5, 'pay');
});
const runner = (p, speed, course = 0) => { p.bot = dt => { const r = p.coop.race; if (!r.mine || !r.state.go) return; if (r.locked) { p.pos = { ...r.spot() }; p.wasLocked = true; return; } const [x, z] = COURSES[course].finish, d = Math.hypot(x - p.pos.x, z - p.pos.z); if (d < 1) return; const v = speed * r.tailwind * dt; p.wind = Math.max(p.wind ?? 1, r.tailwind); p.pos = { x: p.pos.x + (x - p.pos.x) / d * v, z: p.pos.z + (z - p.pos.z) / d * v }; }; };
await test('a race for four: joined, counted down together, everyone on the podium', async () => {
  const c = city(4), speeds = [7, 8, 5.5, 7.5]; c.players.forEach((p, i) => runner(p, speeds[i])); c.players[2].coop.race.ready(0); await c.step(500); for (const p of [0, 1, 3]) c.players[p].coop.race.ready(0);
  await c.until(() => c.players.every(p => c.count(p, 'raceGo')), 10000, 'go'); const go = c.players.map(p => p.log.find(l => l[0] === 'raceGo')[2]); check(Math.max(...go) - Math.min(...go) <= 50, 'they did not start together');
  check(c.players.every(p => p.log.filter(l => l[0] === 'raceCount').map(l => l[1].left).join() === '3,2,1' && p.wasLocked), 'countdown'); const spots = c.players.map(p => p.coop.race.spot()); check(Math.abs(Math.hypot(spots[0].x - spots[1].x, spots[0].z - spots[1].z) - 1.3) < 0.01, 'two runners on one spot');
  await c.until(() => c.players.every(p => c.count(p, 'podium')), 400000, 'podium'); const pod = c.last(c.players[2], 'podium').places; check(pod.map(p => p.slot).join() === '1,3,0,2', 'places ' + pod.map(p => p.slot)); check(new Set(pod.map(p => p.prize)).size === 4 && pod.every(p => p.ms > 0), 'prizes');
  check(c.players[2].wind > 1.17 && c.players[1].wind < 1.001, 'tailwind'); await c.until(() => c.players.every(p => c.count(p, 'raceEnd')), 20000, 'end'); return `${pod.map(p => (p.ms / 1000).toFixed(1) + ' s').join(', ')}`;
});
await test('a race: one phone freezes for 9 s during the countdown, and still gets its "go"', async () => {
  const c = city(2), [a, b] = c.players; runner(a, 8); runner(b, 8); a.coop.race.ready(0); b.coop.race.ready(0); await c.until(() => c.count(b, 'raceCount'), 10000, 'countdown'); b.asleep = true; for (let t = 0; t < 9000; t += 50) await c.step(); check(c.count(a, 'raceGo') === 1 && !c.count(b, 'raceGo'), 'go');
  b.asleep = false; await c.step(100); check(c.count(b, 'raceGo') === 1 && c.last(b, 'raceGo').late > 4000 && !b.coop.race.locked, 'no "go" after waking up'); await c.until(() => c.count(a, 'podium') && c.count(b, 'podium'), 400000, 'podium'); check(c.last(b, 'podium').places.every(p => p.ms > 0), 'b did not arrive');
});
await test('race: cheaters and quitters', async () => {
  const c = city(3); c.players.forEach((p, i) => i < 2 && runner(p, 9, 1)); const [a, b, d] = c.players; a.coop.race.ready(1); b.coop.race.ready(1); d.coop.race.ready(1); await c.until(() => c.count(b, 'raceGo'), 40000, 'go');
  d.net.send('race', { op: 'finish', ms: 100 }, { to: 'host' }); await c.step(200); check(!a.coop.race.state.fin.length, 'a finish after 0.2 s counted'); for (let t = 0; t < 9000; t += 50) await c.step(); d.pos = { x: 0, z: 0 }; d.net.send('race', { op: 'finish', ms: 100 }, { to: 'host' }); await c.step(200); check(!a.coop.race.state.fin.some(f => f[0] === d.id), 'a finish from the start line counted');
  c.leave(b); await c.until(() => c.count(a, 'raceIn'), 30000, 'a is in'); const t = c.now(); await c.until(() => c.count(a, 'podium'), 70000, 'podium without the one who stands still'); check(c.last(a, 'podium').places.length === 2 && c.last(a, 'podium').places[1].ms === 0, 'places'); return `podium ${((c.now() - t) / 1000).toFixed(0)} s after the first one, though one player just stands there`;
});
await test('pigeons: one photo counts for all', async () => {
  const c = city(3); for (let i = 0; i < 10; i++) { c.players[i % 3].coop.pigeons.photo(i); await c.step(100); } await c.step(200);
  check(c.players.every(p => c.count(p, 'pigeon') === 10 && c.count(p, 'allPigeons') === 1 && p.coop.pigeons.found.length === 10), JSON.stringify(c.players.map(p => [c.count(p, 'pigeon'), c.count(p, 'allPigeons')])));
});
await test('broken shared state from a modified host does no harm', async () => {
  const bad = [1, 'x', [], {}, { n: 1 }, { n: 5, st: 'serve', orders: 7, team: [] }, { n: 5, st: 'serve', at: 1, seed: 1, k: 1, done: 0, tips: 0, num: 0, ok: [], hold: [], go: [], team: [['p0', 0, 0, 0]], orders: [{ id: 1, seat: 77, who: 0, ks: ['bagel'], by: [-1], at: 1, on: 1 }] }, { n: 5, st: 'serve', at: 1, seed: 1, k: 1, done: 0, tips: 0, num: 0, ok: [], hold: [], go: [], team: [['p0', 0, 0, 0]], orders: [{ id: 1, seat: 1, who: 0, ks: ['img'], by: [-1], at: 1, on: 1 }] }, { n: 3, course: 9, at: 1, go: 1, in: [], fin: [], end: 0 }, { n: 3, course: 0, at: 1, go: 1, in: [[1, 2]], fin: [], end: 0 }];
  const c = city(2), b = c.players[1]; for (const v of bad) for (const k of ['shift', 'race', 'hunt', 'shifts']) { b.shared = { [k]: v }; b.coop.update({ x: 1, z: 1 }); b.coop.race.places(); void b.coop.race.tailwind; void b.coop.shift.total; } check(!b.log.some(l => ['order', 'shift', 'raceGo'].includes(l[0])), 'it was shown');
});
finish();
