// The published game: two separate browser programs, the real public address, the real relays.
// node play/test-net/public.test.mjs ''            the published game
// node play/test-net/public.test.mjs '' here       this folder, before publishing it
import { sleep, until, test, check, finish, browser, serve } from './lib.mjs';
const web = process.argv[3] === 'here' && await serve(), url = web ? web.url + '/index.html' : process.argv[3] ?? 'https://ml-chen.github.io/day-one-game/play/', px = process.env.HTTPS_PROXY;
const start = () => browser(px ? { proxy: { server: px, bypass: 'localhost,127.0.0.1' } } : {});
const one = await start(), two = await start(), errors = [];
const page = async (b, address = url) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 780 } })).newPage();
  p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { const P = RTCPeerConnection; window.pcs = []; window.RTCPeerConnection = class extends P { constructor(...a) { super(...a); pcs.push(this); } }; });
  // This machine has no graphics card: drawing the city takes all its time and would spoil the times below. DRAW=1 keeps it on.
  if (!process.env.DRAW) await p.addInitScript(() => { const t = setInterval(() => { if (window.__g) { window.__g.norender = true; if (window.__g.all) clearInterval(t); } }, 5); });
  await p.goto(address, { waitUntil: 'commit' }); await p.waitForSelector('dialog.lo-root[open]', { timeout: 45000 }); return p;
};
/** Which way the two browsers really found each other: host = same network, srflx = through STUN, relay = TURN. */
const way = p => p.evaluate(async () => { const out = []; for (const pc of pcs) { if (pc.connectionState !== 'connected') continue; const s = await pc.getStats(), by = {}; s.forEach(r => { by[r.id] = r; }); s.forEach(r => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') out.push(by[r.localCandidateId]?.candidateType + '-' + by[r.remoteCandidateId]?.candidateType); }); } const kinds = new Set(); for (const pc of pcs) (await pc.getStats()).forEach(r => { if (r.type === 'local-candidate') kinds.add(r.candidateType); }); return `path ${out[0] ?? 'unknown'}, own addresses found: ${[...kinds].join(', ')}`; });
let A, link, code;
await test('the published game opens the lobby', async () => { const t = Date.now(); A = await page(one); await A.click('[data-act=with]'); await A.click('[data-act=make]'); await A.waitForSelector('.lo-qr'); await sleep(1500);
  code = await A.$$eval('.lo-slot.lo-full svg', l => l.length); check(code === 6, 'no picture code'); return `${((Date.now() - t) / 1000).toFixed(1)} s`; });
await test('invite link: a second browser program gets in', async () => {
  await A.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.copied = t; } } }); }); await A.click('[data-act=send]'); link = await until('link', () => A.evaluate(() => window.copied));
  check(link.startsWith(url + '#city='), 'odd link ' + link.replace(/=.*/, '=…')); const B = await page(two, link); await B.waitForSelector('[data-act=golink]'); const t = Date.now(); await B.click('[data-act=golink]');
  await until('lobby closes', () => B.evaluate(() => !document.querySelector('dialog.lo-root[open]')), 40000); const ms = Date.now() - t, n = await A.$$eval('.lo-seat.lo-in', l => l.length); check(n === 2, `the host sees ${n} players`);
  const w = await way(B), game = p => p.evaluate(() => { const g = window.__g, f = g?.mods.friends; return f && { me: [g.P.x, g.P.z], hour: g.S.hour, friends: [...f.friends.values()].map(o => ({ x: o.x, z: o.z, drawn: !!o.body?.root.visible })) }; });
  let seen = 'the game does not show friends yet';
  if (await game(A)) { await A.click('[data-act=close]'); await until('friends are drawn', async () => (await Promise.all([A, B].map(game))).every(g => g.friends.length === 1 && g.friends[0].drawn), 30000);
    await B.evaluate(() => { const g = window.__g; g.bot = I => { I.y = 1; I.z = 1; }; g.P.x += 3; }); await sleep(3000); const [a, c] = await Promise.all([A, B].map(game)), d = Math.hypot(a.friends[0].x - c.me[0], a.friends[0].z - c.me[1]); check(d < 3, `B stands ${d.toFixed(1)} m from where A sees it`); check(Math.abs(a.hour - c.hour) < 0.5, 'different time of day');
    seen = `both see each other in the game, ${d.toFixed(2)} m apart from the true place, clocks ${(Math.abs(a.hour - c.hour) * 60).toFixed(0)} game minutes apart`; 
    if (await A.evaluate(() => !!window.__g.together)) {      // a shift together, over the real connection
      const wake = p => p.evaluate(() => { const g = window.__g; g.mods.opening && g.I && (g.I.any = true); }); await wake(A); await wake(B); await sleep(5000); if (await A.evaluate(() => window.__g.UI.ui.panelOpen)) await A.evaluate(() => window.__g.UI.closePanel());
      await A.evaluate(() => window.__g.together.work()); await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 20000 }); const t1 = Date.now(); await B.click('.tg-card [data-a=yes]');
      await until('both at work', async () => (await Promise.all([A, B].map(p => p.evaluate(() => { const s = window.__g.together.coop.shift.state; return !!window.__g.together.job?.joined && s?.team.length === 2 && s.orders.length > 1 && window.__g.mods.cafe.orders().length > 0; })))).every(Boolean), 30000);
      seen += `; at work together ${Date.now() - t1} ms after "yes"`;
      if (await A.evaluate(() => !!window.__g.mods.friends.lobby.resume)) for (const [p, o, name] of [[B, A, 'guest'], [A, B, 'host']]) {      // a phone takes the graphics memory away: the page loads itself again
        const id = await p.evaluate(() => { const g = window.__g; g.S.picked = true; window.old = true; g.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); return g.mods.friends.net.selfId; });
        await p.waitForFunction(() => !window.old && window.__g?.together && !window.__g.intro, null, { timeout: 60000, polling: 100 }); const t2 = Date.now();
        await until(`the ${name} is back at work`, async () => (await p.evaluate(() => { const g = window.__g, n = g.mods.friends.net; return n.members.length === 1 && !!g.together.job?.joined && g.together.coop.shift.state?.team.length === 2 && n.selfId; })) === id && await o.evaluate(() => window.__g.mods.friends.net.members.length === 1), 40000);
        seen += `; the ${name} lost the picture and was back at work ${Date.now() - t2} ms after the game had loaded`;
      }
      await B.evaluate(() => window.__g.together.coop.shift.leave()); await A.evaluate(() => window.__g.together.coop.shift.leave());
    }
    if (!await A.evaluate(() => window.__g.mods.friends.net.isHost)) { await B.evaluate(() => window.__g.mods.friends.net.leave()); await until('A looks after the city again', () => A.evaluate(() => window.__g.mods.friends.net.isHost), 20000); }
    await A.evaluate(() => window.__g.UI.ui.onInvite()); }
  await B.context().close(); return `in after ${ms} ms; ${w}; ${seen}`; });
await test('picture code: typed in on the second browser, the first says yes', async () => {
  await until('a free place', async () => (await A.$$eval('.lo-slot.lo-full', l => l.length)) === 6, 20000);
  const pics = await A.$$eval('.lo-slot.lo-full', l => l.map(e => e.innerHTML)), B = await page(two); await B.click('[data-act=with]'); await B.click('[data-act=keys]');
  const keys = await B.$$eval('.lo-keys button', l => l.map(e => e.innerHTML)), t = Date.now(); for (const s of pics) await B.click(`.lo-keys [data-i="${keys.indexOf(s)}"]`);
  await A.waitForSelector('.lo-knock', { timeout: 20000 }); const t1 = Date.now(); await A.click('.lo-knock [data-act=yes]'); await until('lobby closes', () => B.evaluate(() => !document.querySelector('dialog.lo-root[open]')), 40000);
  return `knock after ${t1 - t} ms, in ${Date.now() - t1} ms after the yes`; });
await test('no page errors', () => check(!errors.length, errors.slice(0, 3).join(' | ')));
await one.close(); await two.close(); if (web) web.close(); finish();
