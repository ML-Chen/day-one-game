// The shared activities in the real game: several tabs of one browser, joined without the internet (?net=local).
// Each player is a small robot that only does what the arrow and the big button tell it to do.
// node play/test-net/together.test.mjs [word] · SHOTS=folder saves pictures (slow without a graphics card)
import { mkdir } from 'node:fs/promises';
import { sleep, until as wait, test, check, finish, browser, serve } from './lib.mjs';
const web = await serve(), b = await browser(), errors = [], SHOTS = process.env.SHOTS, OFF = process.env.OFF ?? 'life,street,traffic,glow,mypet,pets';
if (SHOTS) await mkdir(SHOTS, { recursive: true });
let ctx;
const robot = () => {
  const { P, UI, Marks } = __g; let t = 0; window.took = 0; window.wrongTake = 0; window.gags = 0;
  // Sal fills quiet moments with jokes when a child works alone. In a shared shift they would cover what the guests say.
  setInterval(() => { if (__g.together.job && !UI.el.say.hidden && /Dance break|four bagels|toaster Kevin|Look busy|Smell that|Too quiet/.test(UI.el.say.textContent)) window.gags++; }, 300);
  __g.updates.push(dt => {
    const c = __g.mods.cafe, n = __g.together.job && c.shared && __g.together.coop.shift.state?.st === 'serve' ? __g.together.coop.shift.next() : null, g = Marks.getGoal();
    if (window.lazy || P.lock || UI.ui.panelOpen || !g) return;
    const dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz), v = Math.min(d, (window.speed ?? 6) * dt);
    if (d > 0.35) { P.x += dx / d * v; P.z += dz / d * v; P.ry = Math.atan2(dx, dz); P.sp = 6; }
    t -= dt; if (d > 0.9 || t > 0 || !n || !UI.ui.actCb) return;
    const label = UI.el.bAct.getAttribute('aria-label'), before = c.kit.getHands();
    if (label !== (n.fetch ? 'Take' : 'Give')) return;
    t = 0.7; UI.ui.actCb(); if (n.fetch) { took++; const now = c.kit.getHands(); if (!now.includes(n.item)) wrongTake++; }
  });
};
const page = async (size = { width: 390, height: 780 }) => {
  const p = await ctx.newPage(); await p.setViewportSize(size);
  p.on('pageerror', e => errors.push(String(e.stack || e).slice(0, 400)));
  p.on('console', m => { if (/Day One|skipped|shift|failed/.test(m.text()) && !/404/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { const t = setInterval(() => { if (window.__g) { window.__g.norender = true; clearInterval(t); } }, 5); });
  await p.goto(`${web.url}/index.html?net=local&level=2&off=${OFF}`); await p.waitForFunction(() => window.__g?.together, null, { timeout: 60000, polling: 250 }).catch(async e => { throw Error('the game did not start: ' + JSON.stringify(await p.evaluate(() => window.__g && { log: __g.log, mods: Object.keys(__g.mods), T: __g.T }))); });
  await p.evaluate(robot); return p;
};
const start = async (n, size) => {
  await ctx?.close(); ctx = await b.newContext(); const ps = [];
  for (let i = 0; i < n; i++) ps.push(await page(size));
  await ps[0].evaluate(() => { const f = __g.mods.friends; Object.assign(__g.S.look, { skin: 1, hair: 0, hairColor: 1, color: 0, hat: 7 }); __g.dress?.(); f.net.host(__g.S.look); f.lobby.close(); f.playing = true; __g.started(true); });
  const secret = await ps[0].evaluate(() => __g.mods.friends.net.link().split('=').pop());
  for (const [i, p] of ps.entries()) if (i) await p.evaluate(([s, i]) => { const f = __g.mods.friends; Object.assign(__g.S.look, { skin: 1 + i * 2, hair: i, hairColor: i, color: i * 2, hat: i }); __g.dress?.(); f.net.join(s, __g.S.look); f.lobby.close(); f.playing = true; __g.started(true); }, [secret, i]);
  await until('everyone is in', async () => (await Promise.all(ps.map(p => p.evaluate(() => __g.mods.friends.net.members.length)))).every(m => m === n - 1), 20000);
  return ps;
};
/** Stop the game a few moments after this player's finish, and take a picture of each. */
const arrival = async (p, moments) => {
  await p.bringToFront(); await p.evaluate(list => { let t = 0, i = 0; __g.updates.push(dt => { if (!__g.together.racing?.done || i >= list.length) return; __g.norender = false; t += dt; if (t > list[i][1]) { window.stopped = list[i++][0]; __g.paused = true; } }); }, moments);
};
const pictures = async (p, moments) => { for (const [name] of moments) { await until('picture ' + name, () => p.evaluate(n => window.stopped === n, name), 110000); await sleep(400); await p.screenshot({ path: `${SHOTS}/${name}.png` }); await p.evaluate(() => { __g.paused = false; }); } await p.evaluate(() => { __g.norender = true; }); };
const shot = async (p, name) => { if (!SHOTS) return; await p.bringToFront(); await p.evaluate(async () => { __g.norender = false; await new Promise(r => setTimeout(r, 2500)); }); await p.screenshot({ path: `${SHOTS}/${name}.png`, timeout: 60000 }); await p.evaluate(() => { __g.norender = true; }); };
/** Like until(), but says what the players see when it takes too long. */
const until = (what, fn, ms) => wait(what, fn, ms).catch(async e => {
  const see = await Promise.all((ctx?.pages() ?? []).map(p => p.evaluate(() => { const t = __g.together, P = __g.P; return JSON.stringify({ at: [P.x | 0, P.z | 0, P.place], lock: P.lock, busy: __g.busy, intro: __g.intro, panel: __g.UI.ui.panelOpen, job: t.job && Object.keys(t.job).filter(k => t.job[k]).join(), race: t.racing && Object.keys(t.racing).filter(k => t.racing[k]).join(), shift: t.coop.shift.state, raceState: t.coop.race.state, next: t.coop.shift.next(), hands: __g.mods.cafe.kit.getHands(), act: __g.UI.el.bAct.getAttribute('aria-label'), status: __g.mods.friends.net.status, host: __g.mods.friends.net.isHost, cafe: __g.mods.cafe.busy, T: __g.T | 0, log: __g.log }); }).catch(e => String(e).slice(0, 200))));
  throw Error(e.message + '\n' + see.join('\n'));
});
const all = (ps, fn, ...a) => Promise.all(ps.map(p => p.evaluate(fn, ...a)));

await test('a shift for two: join, serve, forty bagels, pay, awards', async () => {
  const ps = await start(2), [A, B] = ps, t0 = Date.now();
  await A.evaluate(() => __g.together.work());
  await until('B is asked to help', () => B.$('.tg-card [data-a=yes]'), 15000); await shot(B, 'help');
  await B.click('.tg-card [data-a=yes]');
  await until('both at work', async () => (await all(ps, () => __g.together.coop.shift.state?.team.length === 2 && !!__g.together.job?.joined)).every(Boolean), 15000);
  if (SHOTS) { await sleep(4000); await shot(A, 'work'); }
  await until('the tablet', async () => (await all(ps, () => !!document.querySelector('.tg-tab'))).every(Boolean), 130000);
  const served = Date.now() - t0; await A.click('.tg-tab [data-a=ok]'); await sleep(1200); await shot(B, 'tablet');
  check(await B.evaluate(() => __g.together.coop.shift.state.st === 'check'), 'one player alone sent the order');
  await B.click('.tg-tab [data-a=fix]'); await B.waitForSelector('.tabl');
  for (const k of ['4', '0']) await B.click(`.pad [data-k="${k}"]`);
  await sleep(1500); check(await B.$eval('.tabl .num', e => e.textContent) === '400', 'the zero key did not stick'); await B.click('.pad [data-k=x]'); await B.click('.pad [data-k=ok]');
  await until('A sees 40', () => A.evaluate(() => document.querySelector('.tg-tab .num')?.textContent === '40'), 8000); await A.click('.tg-tab [data-a=ok]');
  await until('pay', async () => (await all(ps, () => !!document.querySelector('.pay'))).every(Boolean), 25000);
  for (const p of ps) { await p.click('.pay .btn'); await p.waitForSelector('.tg-aw', { timeout: 10000 }); } await shot(A, 'awards');
  for (const p of ps) await p.click('.tg-aw ~ .tg-go .btn');
  await until('a choice of what to do next', async () => (await all(ps, () => !__g.together.job && !__g.busy && !!document.querySelector('.card .pic'))).every(Boolean), 12000);
  const r = await all(ps, () => ({ money: __g.S.money, shifts: __g.S.shifts, took, wrongTake, bubbles: __g.mods.cafe.orders().length, views: __g.together.views.size }));
  check(r.every(o => o.money >= 27 && o.shifts === 1 && !o.bubbles && !o.views), JSON.stringify(r)); check(r.every(o => o.took > 2), 'one of them had nothing to do ' + JSON.stringify(r));
  return `served in ${(served / 1000).toFixed(0)} s, ${r.map(o => `$${o.money}, ${o.took} things fetched, ${o.wrongTake} wrong`).join('; ')}`;
});
await test('the invitation stays for as long as there are customers, even with a fast child at work', async () => {
  const [A, B] = await start(2); await A.evaluate(() => { __g.S.shifts = 1; __g.together.work(); }); await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 15000 });
  await until('the last customer', async () => { const s = await A.evaluate(() => { const s = __g.together.coop.shift.state; return [s?.k, s?.st]; }); check(s[1] === 'serve', 'the shift was over too soon'); check(await B.$('.tg-card [data-a=yes]'), 'the card vanished at customer ' + s[0]); return s[0] >= 8; }, 60000);
  await B.click('.tg-card [data-a=yes]'); await until('both at work, with three more customers', async () => (await all([A, B], () => !!__g.together.job?.joined && __g.together.coop.shift.total === 11 && __g.together.coop.shift.state.k > 8)).every(Boolean), 15000);
});
/** What a phone does after its screen was locked: it takes the graphics memory away, and the page loads itself again. */
const loseMemory = async p => {
  await p.evaluate(() => { __g.S.picked = true; window.old = true; __g.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  await p.waitForFunction(() => !window.old && window.__g?.together, null, { timeout: 90000, polling: 250 }); await p.evaluate(robot);
};
await test('a phone loses its picture in the middle of a shift: first the guest, then the host', async () => {
  const [A, B] = await start(2); const state = p => p.evaluate(() => { const c = __g.together.coop.shift, n = __g.mods.friends.net; return { st: c.state?.st, n: c.state?.n, k: c.state?.k, team: c.state?.team.length, mine: !!c.mine, job: !!__g.together.job?.joined, slot: n.slot, id: n.selfId, host: n.isHost, friends: n.members.length, card: !!document.querySelector('dialog.lo-root[open]'), intro: !!__g.intro }; });
  await all([A, B], () => { window.speed = 2.5; __g.S.shifts = 1; }); await A.evaluate(() => __g.together.work()); await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 15000 }); await B.click('.tg-card [data-a=yes]');
  await until('both at work', async () => (await all([A, B], () => !!__g.together.job?.joined)).every(Boolean), 15000);
  for (const [p, other, name] of [[B, A, 'the guest'], [A, B, 'the host']]) {
    const before = await state(p); await p.bringToFront(); const t = Date.now(); await loseMemory(p); const loaded = Date.now(); await p.evaluate(() => { window.speed = 2.5; });
    await until(name + ' is back', async () => { const s = await state(p); check(!s.card, 'a card covers the game'); return s.friends === 1 && s.job; }, 25000);
    const now = await state(p), o = await state(other); console.log(`        ${name}: game loaded again after ${((loaded - t) / 1000).toFixed(1)} s, back at work ${((Date.now() - loaded) / 1000).toFixed(1)} s later; host before ${before.host}, now ${now.host}`);
    check(now.id === before.id && now.slot === before.slot, 'came back as somebody else'); check(now.n === before.n && now.mine && now.team === 2, 'not the same shift: ' + JSON.stringify([before, now])); check(!now.intro, 'the start screen is back');
    check(now.host !== o.host && o.friends === 1 && o.job, 'the other one lost something: ' + JSON.stringify(o));
  }
  await all([A, B], () => { window.speed = 6; }); const table = () => all([A, B], () => __g.together.coop.shift.state?.st === 'check' && __g.UI.ui.panelOpen && !!document.querySelector('.tg-tab'));
  await until('everybody is served, and both look at the order', async () => (await table()).every(Boolean), 90000);
  await B.bringToFront(); await loseMemory(B); await until('the guest is back at the order', async () => (await table()).every(Boolean) && (await state(B)).friends === 1, 25000);
  await sleep(1500); await B.evaluate(() => { __g.S.picked = true; window.old = true; __g.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  for (let i = 0; i < 60 && await A.evaluate(() => __g.together.coop.shift.state?.st) === 'check'; i++) { await A.evaluate(() => { __g.together.coop.shift.number(12); }); await sleep(500); }
  check(await A.evaluate(() => __g.together.coop.shift.state?.st) === 'pay', 'A could not finish without B'); await B.waitForFunction(() => !window.old && window.__g?.together, null, { timeout: 90000, polling: 250 });
  await B.waitForSelector('#panel .pay .sum', { timeout: 40000 }); await sleep(3000); console.log(`        the guest lost the picture at the last moment and still gets ${await B.textContent('#panel .pay .sum')}`);
  await until('the guest is free again', async () => { await B.evaluate(() => document.querySelector('#panel .btn')?.click()); return !await B.evaluate(() => !!__g.together.job || !!__g.busy); }, 20000);
});
await test('halfway: both devices show the same guests, and whoever walks away is paid for that half', async () => {
  const ps = await start(2), [A, B] = ps; await A.evaluate(() => { __g.S.shifts = 1; __g.together.work(); }); await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 15000 }); await B.click('.tg-card [data-a=yes]');
  // Who sits where, and what do they want? A seat that both devices show with an order must hold the same guest with the same order.
  const guests = () => __g.mods.cafe.orders().map(o => [__g.mods.cafe.kit.seats.indexOf(o.seat), o.seat.who?.ci, o.ks.join('+')].join(' '));
  const differ = (a, b) => a.find(x => b.some(y => y !== x && y.split(' ')[0] === x.split(' ')[0])); let same = 0;
  await until('five served', async () => {
    let [a, b] = await all(ps, guests); if (differ(a, b)) { await sleep(1500); [a, b] = await all(ps, guests); check(!differ(a, b), `other guests: ${a.join(', ')} here and ${b.join(', ')} there`); }
    same += a.filter(x => b.includes(x)).length; await sleep(250); return A.evaluate(() => __g.together.coop.shift.state?.done >= 5);
  }, 90000); check(same > 5, 'hardly any guest was compared: ' + same);
  const gags = await all(ps, () => window.gags); check(gags.every(g => g === 0), 'Sal told jokes during a shared shift');
  const money = await B.evaluate(() => { window.lazy = true; __g.P.x = 200; __g.P.z = 560; return __g.S.money; }); await until('B is free', () => B.evaluate(() => !__g.busy && !__g.together.job), 40000); const got = await B.evaluate(m => __g.S.money - m, money); check(got > 5, 'B got $' + got);
  const n = await A.evaluate(() => __g.together.coop.shift.state.done); await until('A goes on alone', () => A.evaluate(n => __g.together.coop.shift.state?.done > n && __g.together.coop.shift.state.team.length === 1, n), 30000); return `${same} times a guest was compared, always equal; B left halfway with $${got}`;
});
/** The host skips the rest of the customers, so that a test does not have to serve them all again. */
const skip = p => p.evaluate(() => { const { net } = __g.mods.friends, s = JSON.parse(JSON.stringify(net.shared.shift)); s.k = 99; s.orders = []; net.setShared('shift', s); });
await test('400 bagels: both said yes too fast, and both give them away', async () => {
  const ps = await start(2), [A, B] = ps; await A.evaluate(() => __g.together.work()); await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 15000 }); await B.click('.tg-card [data-a=yes]');
  await until('both at work', async () => (await all(ps, () => __g.together.coop.shift.state?.team.length === 2)).every(Boolean), 15000); await sleep(1500); await skip(A);
  await until('the tablet', async () => (await all(ps, () => !!document.querySelector('.tg-tab'))).every(Boolean), 20000); for (const p of ps) await p.click('.tg-tab [data-a=ok]');
  await until('the pile', async () => (await all(ps, () => !!__g.mods.cafe.pile)).every(Boolean), 60000); const t0 = Date.now(); await all(ps, () => { window.speed = 8; }); await B.evaluate(() => { window.lazy = true; }); if (SHOTS) { await sleep(3000); await shot(A, 'pile'); }
  await until('pay', async () => (await all(ps, () => !!document.querySelector('.pay'))).every(Boolean), 120000); const ms = Date.now() - t0; for (const p of ps) { await p.click('.pay .btn'); await p.waitForSelector('.tg-aw', { timeout: 10000 }); await p.click('.tg-aw ~ .tg-go .btn'); }
  await until('work can start again', async () => (await all(ps, () => !__g.busy && !__g.together.job && __g.mods.cafe.state().st === 'idle')).every(Boolean), 12000); return `one of them gave everything away in ${(ms / 1000).toFixed(0)} s, and it counted for both`;
});
await test('three at work, the host closes the game, and the other two finish', async () => {
  const ps = await start(3), [A, B, C] = ps; await A.evaluate(() => __g.together.work()); for (const p of [B, C]) { await p.waitForSelector('.tg-card [data-a=yes]', { timeout: 15000 }); await p.click('.tg-card [data-a=yes]'); }
  await until('all at work', async () => (await all(ps, () => __g.together.coop.shift.state?.team.length === 3)).every(Boolean), 15000); await until('three served', () => B.evaluate(() => __g.together.coop.shift.state?.done >= 3), 60000);
  await A.close(); const two = [B, C]; const n = await B.evaluate(() => __g.together.coop.shift.state.done);
  await until('the shift goes on', () => C.evaluate(n => __g.together.coop.shift.state?.done > n, n + 1), 40000); await skip(await B.evaluate(() => __g.mods.friends.net.isHost) ? B : C);
  await until('the tablet', async () => (await all(two, () => !!document.querySelector('.tg-tab'))).every(Boolean), 20000); await B.click('.tg-tab [data-a=fix]'); await B.waitForSelector('.tabl'); for (const k of ['1', '2']) await B.click(`.pad [data-k="${k}"]`); await B.click('.pad [data-k=ok]');
  await until('C sees 12', () => C.evaluate(() => document.querySelector('.tg-tab .num')?.textContent === '12'), 8000); await C.click('.tg-tab [data-a=ok]');
  await until('pay', async () => (await all(two, () => !!document.querySelector('.pay'))).every(Boolean), 25000);
});
await test('the host does homework, and the friend can still work', async () => {
  const [A, B] = await start(2); await A.evaluate(() => { __g.paused = true; }); await B.evaluate(() => { __g.P.x = -82; __g.P.z = 671; __g.together.work(); });
  await until('B serves three', () => B.evaluate(() => __g.together.coop.shift.state?.done >= 3), 60000);
});
await test('the race alone: the friend runs along, podium, no leftovers', async () => {
  const [A] = await start(1); await A.evaluate(() => { __g.S.shifts = 1; __g.P.x = __g.together.flag.x + 1; __g.P.z = __g.together.flag.z - 0.6; });
  await until('the Race button', () => A.evaluate(() => __g.UI.el.bAct.getAttribute('aria-label') === 'Race' && !!__g.UI.ui.actCb)); await A.evaluate(() => { window.speed = 10; __g.UI.ui.actCb(); });
  await until('go', () => A.evaluate(() => __g.together.racing?.on), 40000); const way = await A.evaluate(() => { const t = __g.together, r = __g.Marks.route(t.start.x, t.start.z, 60), g = __g.Marks.getGoal(); return JSON.stringify([g && [g.x, g.z], r.length, ...r.filter((_, i) => i % 3 === 0).map(q => q.map(v => Math.round(v)))]); }); if (SHOTS) { await sleep(1500); await shot(A, 'race-alone'); }
  // The robot runs straight through houses, so move it along the real way instead.
  await A.evaluate(() => { window.lazy = true; const g = __g, way = g.Marks.route(g.P.x, g.P.z, 4000); let i = 0; g.updates.push(dt => { if (!g.together.racing || g.together.racing.done || !way[i]) return; let d = 14 * dt; while (d > 0 && way[i]) { const dx = way[i][0] - g.P.x, dz = way[i][1] - g.P.z, l = Math.hypot(dx, dz); if (l <= d) { g.P.x = way[i][0]; g.P.z = way[i][1]; d -= l; i++; } else { g.P.x += dx / l * d; g.P.z += dz / l * d; d = 0; } } }); });
  await until('half way', () => A.evaluate(() => { const f = __g.together.racing.friend; return f && Math.hypot(f.x - 678, f.z - 443) < 400; }), 100000); const gap = await A.evaluate(() => { const f = __g.together.racing.friend, P = __g.P; return Math.hypot(f.x - P.x, f.z - P.z); });
  const mo = [['top-falls', 0.95], ['top-alone', 1.9]]; if (SHOTS) { await arrival(A, mo); await pictures(A, mo); } await until('podium', () => A.$('.tg-pod'), 100000); await sleep(1100); await shot(A, 'podium-alone'); const faces = await A.$$eval('.tg-pod .tg-f', l => l.length); check(faces === 2, faces + ' faces');
  await A.click('.tg-go [data-a=ok]'); await sleep(800); const r = await A.evaluate(() => ({ lock: __g.P.lock, busy: __g.busy, wind: __g.P.wind, bar: !!document.querySelector('.tg-bar'), act: __g.activity }));
  check(!r.lock && !r.busy && r.wind === 1 && !r.bar && !r.act, JSON.stringify(r)); return `the friend was ${gap.toFixed(0)} m away half way; the way from the start: ${way}`;
});
await test('a race for two: asked, side by side, counted down, podium, once more', async () => {
  const ps = await start(2), [A, B] = ps; await B.evaluate(() => { __g.P.x = 200; __g.P.z = 560; }); await A.evaluate(() => __g.together.race()); await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 15000 }); await shot(B, 'race-ask'); await B.click('.tg-card [data-a=yes]');
  await until('both stand at the start', async () => (await all(ps, () => __g.P.lock && Math.hypot(__g.P.x - __g.together.start.x, __g.P.z - __g.together.start.z) < 3)).every(Boolean), 20000);
  const [a, c] = await all(ps, () => [__g.P.x, __g.P.z]); check(Math.hypot(a[0] - c[0], a[1] - c[1]) > 0.7, 'they stand inside each other'); if (SHOTS) await shot(A, 'race-two');
  await until('go', async () => (await all(ps, () => __g.together.racing?.on && !__g.P.lock)).every(Boolean), 15000);
  await all(ps, () => { window.lazy = true; });
  for (let k = 1; k <= 20; k++) { await A.evaluate(k => { __g.P.x = -71 + 749 * k / 20; __g.P.z = 660 - 217 * k / 20; }, k); if (k <= 14) await B.evaluate(k => { __g.P.x = -71 + 749 * k / 20; __g.P.z = 660 - 217 * k / 20; }, k); await sleep(k === 1 ? 6000 : 2900); }
  const goal = await B.evaluate(() => { const g = __g.Marks.getGoal(); return g ? [g.x, g.z].join() : 'nothing'; }); check(goal === '678,443', 'the arrow of a new player points at ' + goal);
  const wind = await B.evaluate(() => __g.P.wind); check(wind > 1.1, 'no tailwind for the one behind: ' + wind); await shot(B, 'race-bar'); check(await A.evaluate(() => __g.together.racing.done), 'A did not arrive');
  const mo = [['top-two', 2.1]]; if (SHOTS) await arrival(B, mo); await B.evaluate(() => { __g.P.x = 677; __g.P.z = 444; }); if (SHOTS) await pictures(B, mo); await until('podium', async () => (await all(ps, () => !!document.querySelector('.tg-pod'))).every(Boolean), 15000); await sleep(1100); await shot(A, 'podium-two');
  check(await A.evaluate(() => !!document.querySelector('.tg-pod .n1 .me')) && await B.evaluate(() => !!document.querySelector('.tg-pod .n2 .me')), 'wrong places'); await B.click('[data-a=ok]'); await A.click('[data-a=again]');
  await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 15000 }); await B.click('.tg-card [data-a=no]'); await A.waitForSelector('.tg-card [data-a=no]'); await A.click('.tg-card [data-a=no]');
  await until('nothing is left over', async () => (await all(ps, () => !__g.busy && !__g.P.lock && !document.querySelector('.tg-bar') && !__g.together.coop.race.state)).every(Boolean), 12000);
});
await test('pigeons, fireworks and clothes reach the friend', async () => {
  const ps = await start(2), [A, B] = ps; await A.evaluate(() => { __g.S.photos.push('white'); __g.together.pigeon('white'); }); await until('B has it too', () => B.evaluate(() => __g.S.photos.includes('white') || !__g.addPigeon), 8000);
  await B.evaluate(() => { __g.S.outfit = { coat: 'plaid', glasses: 'heart', scarf: null, boots: 'red', hat: null }; }); await until('A sees the coat', () => A.evaluate(() => [...__g.mods.friends.friends.values()][0]?.body?.outfitId?.includes('plaid')), 20000);
  if (SHOTS) { const [x, z] = [-72, 661]; await B.evaluate(([x, z]) => { const P = __g.P; P.x = x; P.z = z; P.ry = Math.atan2(1.4, -1.9); }, [x, z]); await A.evaluate(([x, z]) => { const P = __g.P; P.x = x + 1.4; P.z = z - 1.9; P.ry = Math.atan2(-1.4, 1.9); __g.cam.yaw = Math.atan2(1.4, -1.9) + 0.5; __g.cam.pitch = 0.1; }, [x, z]); await sleep(1200); await shot(A, 'clothes'); }
  await A.evaluate(() => __g.mods.friends.net.send('fireworks', {})); return await B.evaluate(() => `album and fireworks part of the game loaded: ${!!__g.addPigeon}, ${!!__g.fireworks}`);
});
const word = process.argv[2]; if (word) process.argv[2] = '';      // always look at the page errors
await test('no page errors', () => check(!errors.length, [...new Set(errors)].slice(0, 6).join('\n')));
await b.close(); web.close(); finish();
