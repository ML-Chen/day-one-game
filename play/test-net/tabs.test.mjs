// Four to six pages of one browser, talking over BroadcastChannel (no internet).
// node play/test-net/tabs.test.mjs
import { serve, browser, sleep, until, test, check, finish } from './lib.mjs';
const web = await serve(), b = await browser(), ctx = await b.newContext();
const errors = [];
const page = async (config = {}) => {
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(web.url + '/test-net/page.html?net=local');
  await p.waitForFunction('window.ready');
  await p.evaluate(c => make(c), config);
  return p;
};
const secretOf = p => p.evaluate(() => net.link().split('=').pop());
const idOf = p => p.evaluate(() => net.selfId);
const joined = (p, n) => until('page sees ' + n + ' others', () => p.evaluate(n => net.status === 'together' && net.members.length === n, n));
const enter = async (host, look, config) => { const s = await secretOf(host), p = await page(config); await p.evaluate(([s, l]) => net.join(s, l), [s, look]); return p; };
let A, B, C, D;

await test('4 pages join, each sees the 3 others move, colors and hats arrive', async () => {
  A = await page(); await A.evaluate(() => net.host({ color: 0, hat: 0 }));
  await A.evaluate(() => { net.setShared('clock', 9.5); net.setShared('orders', [1, 'latte', 3]); });
  B = await enter(A, { color: 1, hat: 1 }); await joined(B, 1);
  C = await enter(A, { color: 2, hat: 2 }); await joined(C, 2);
  D = await enter(A, { color: 3, hat: 3 }); await joined(D, 3); await joined(A, 3); await joined(B, 3);
  const all = [A, B, C, D];
  for (const [i, p] of all.entries()) await p.evaluate(i => walk(i), i);
  await sleep(1500);
  const seen = await Promise.all(all.map(p => p.evaluate(async () => { const f = () => net.peers().map(p => ({ ...p })); const a = f(); await new Promise(r => setTimeout(r, 500)); const b = f(); return b.map((q, i) => ({ slot: q.slot, color: q.color, hat: q.hat, moved: Math.hypot(q.x - a[i].x, q.z - a[i].z) })); })));
  for (const s of seen) { check(s.length === 3, 'sees ' + s.length); for (const q of s) check(q.moved > 1.5 && q.color === q.slot && q.hat === q.slot, JSON.stringify(q)); }
  const slots = await Promise.all(all.map(p => p.evaluate(() => net.slot)));
  check(String(slots) === '0,1,2,3', 'slots ' + slots);
  return 'moved in half a second: ' + seen[0].map(q => q.moved.toFixed(1) + ' m').join(', ');
});
await test('late joiner has the shared state, and later changes arrive', async () => {
  const s = await D.evaluate(() => ({ shared: net.shared, states }));
  check(s.shared.clock === 9.5 && s.shared.orders[1] === 'latte' && s.states.length > 0, JSON.stringify(s));
  await A.evaluate(() => net.setShared('clock', 10));
  await until('clock', () => D.evaluate(() => net.shared.clock === 10));
  check(await B.evaluate(() => net.setShared('clock', 3)) === false, 'a guest could change shared state');
});
await test('events arrive once, from the right player; wrong ones are not sent', async () => {
  const id = await idOf(B);
  await B.evaluate(() => { net.send('emote', { kind: 'wave' }); net.send('emote', { kind: 'rude' }); net.send('cafe', { op: 'take', order: 'o1' }, { to: 'host' }); });
  await sleep(200);
  const [a, c] = await Promise.all([A, C].map(p => p.evaluate(() => events)));
  check(a.length === 2 && c.length === 1 && c[0].from === id && c[0].d.kind === 'wave' && a[1].t === 'cafe', JSON.stringify([a, c]));
});
await test('all clocks agree', async () => {
  await sleep(1200);
  const offs = await Promise.all([A, B, C, D].map(p => p.evaluate(() => net.now() - performance.timeOrigin - performance.now())));
  check(offs.every(o => Math.abs(o) < 15), String(offs));
  return 'largest difference ' + Math.max(...offs.map(Math.abs)).toFixed(1) + ' ms';
});
await test('a 5th player is told the city is full, the others keep playing', async () => {
  const E = await enter(A, { color: 4, hat: 4 });
  await until('full', () => E.evaluate(() => net.status === 'alone' && net.reason === 'full'));
  check(await E.evaluate(() => net.isHost && net.peers().length === 0), 'E should play alone');
  check(await A.evaluate(() => net.members.length) === 3, 'A lost someone');
  await E.close();
});
await test('host closes the tab: a new host takes over, state survives, a new friend can join', async () => {
  await A.evaluate(() => { net.setShared('pigeons', ['p1', 'p7']); }); await sleep(500);
  const t0 = Date.now();
  await A.close({ runBeforeUnload: true });
  const rest = [B, C, D];
  await until('one host', async () => { const h = await Promise.all(rest.map(p => p.evaluate(() => [net.isHost, net.members.length]))); return h.filter(x => x[0]).length === 1 && h.every(x => x[1] === 2); });
  const took = Date.now() - t0;
  for (const p of rest) check(await p.evaluate(() => net.shared.pigeons?.[1] === 'p7' && net.shared.clock === 10), 'state lost');
  const host = (await Promise.all(rest.map(p => p.evaluate(() => net.isHost)))).indexOf(true);
  await rest[host].evaluate(() => net.setShared('clock', 11));
  for (const p of rest) await until('new clock', () => p.evaluate(() => net.shared.clock === 11));
  A = await enter(rest[host], { color: 5, hat: 5 }); await joined(A, 3);
  check(await A.evaluate(() => net.shared.pigeons[0] === 'p1' && net.shared.clock === 11 && net.slot === 0), 'late joiner after host change');
  return 'took ' + took + ' ms';
});
await test('host vanishes without a goodbye: others take over', async () => {
  const all = [A, B, C, D], hs = await Promise.all(all.map(p => p.evaluate(() => net.isHost))), h = all[hs.indexOf(true)], rest = all.filter(p => p !== h);
  await h.evaluate(() => { BroadcastChannel.prototype.postMessage = () => {}; });      // pulled the plug
  const t0 = Date.now();
  await until('new host', async () => (await Promise.all(rest.map(p => p.evaluate(() => net.isHost)))).filter(Boolean).length === 1, 15000);
  const took = Date.now() - t0;
  for (const p of rest) check(await p.evaluate(() => net.shared.clock === 11), 'state lost');
  await h.close();
  await until('three left', async () => (await Promise.all(rest.map(p => p.evaluate(() => net.members.length)))).every(n => n === 2), 20000);
  return `took ${(took / 1000).toFixed(1)} s`;
});
await test('no page errors', () => check(!errors.length, errors.join('\n')));
await b.close(); web.close(); finish();
