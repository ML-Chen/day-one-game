// The shared activities in the real game: several tabs of one browser, joined without the internet (?net=local).
// Each player is a small robot that only does what the arrow and the big button tell it to do.
// node play/test-net/together.test.mjs [word] · SHOTS=folder saves pictures (slow without a graphics card)
import { mkdir } from 'node:fs/promises';
import { sleep, until, test, check, finish, browser, serve } from './lib.mjs';
const web = await serve(), b = await browser(), errors = [], SHOTS = process.env.SHOTS, OFF = process.env.OFF ?? 'life,street,traffic,glow,mypet,pets';
if (SHOTS) await mkdir(SHOTS, { recursive: true });
let ctx;
const robot = () => {
  const { P, UI, Marks } = __g; let t = 0; window.took = 0; window.wrongTake = 0;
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
  await p.goto(`${web.url}/index.html?net=local&level=2&off=${OFF}`); await p.waitForFunction(() => window.__g?.together, null, { timeout: 90000 });
  await p.evaluate(robot); return p;
};
const start = async (n, size) => {
  await ctx?.close(); ctx = await b.newContext(); const ps = [];
  for (let i = 0; i < n; i++) ps.push(await page(size));
  await ps[0].evaluate(() => { const f = __g.mods.friends; f.net.host({ skin: 1, hair: 0, hairColor: 1, color: 0, hat: 7 }); f.lobby.close(); f.playing = true; __g.started(); });
  const secret = await ps[0].evaluate(() => __g.mods.friends.net.link().split('=').pop());
  for (const [i, p] of ps.entries()) if (i) await p.evaluate(([s, i]) => { const f = __g.mods.friends; Object.assign(__g.S.look, { skin: 1 + i * 2, hair: i, hairColor: i, color: i * 2, hat: i }); f.net.join(s, __g.S.look); f.lobby.close(); f.playing = true; __g.started(); }, [secret, i]);
  await until('everyone is in', async () => (await Promise.all(ps.map(p => p.evaluate(() => __g.mods.friends.net.members.length)))).every(m => m === n - 1), 20000);
  return ps;
};
const shot = async (p, name) => { if (!SHOTS) return; await p.bringToFront(); await p.evaluate(async () => { __g.norender = false; await new Promise(r => setTimeout(r, 2500)); }); await p.screenshot({ path: `${SHOTS}/${name}.png`, timeout: 60000 }); await p.evaluate(() => { __g.norender = true; }); };
const all = (ps, fn, ...a) => Promise.all(ps.map(p => p.evaluate(fn, ...a)));

await test('a shift for two: join, serve, forty bagels, pay, awards', async () => {
  const ps = await start(2), [A, B] = ps, t0 = Date.now();
  await A.evaluate(() => __g.together.work());
  await until('B is asked to help', () => B.$('.tg-card [data-a=yes]'), 15000); await shot(B, 'help');
  await B.click('.tg-card [data-a=yes]');
  await until('both at work', async () => (await all(ps, () => __g.together.coop.shift.state?.team.length === 2 && !!__g.together.job?.joined)).every(Boolean), 15000);
  if (SHOTS) { await sleep(4000); await shot(A, 'work'); }
  await until('the tablet', async () => (await all(ps, () => !!document.querySelector('.tg-tab'))).every(Boolean), 130000).catch(async e => { throw Error(e.message + JSON.stringify(await all(ps, () => ({ s: __g.together.coop.shift.state, next: __g.together.coop.shift.next(), hands: __g.mods.cafe.kit.getHands(), at: [__g.P.x, __g.P.z], goal: __g.Marks.getGoal(), act: __g.UI.el.bAct.getAttribute('aria-label') })))); });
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
await test('no page errors', () => check(!errors.length, [...new Set(errors)].slice(0, 6).join('\n')));
await b.close(); web.close(); finish();
