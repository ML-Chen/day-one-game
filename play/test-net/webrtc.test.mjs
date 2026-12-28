// The real transport (Trystero over WebRTC), with local stand-ins for the public relays.
// node play/test-net/webrtc.test.mjs
import { serve, browser, sleep, until, test, check, finish } from './lib.mjs';
import { relays } from './standin.mjs';
const web = await serve(), relay = await relays(), b = await browser(), errors = [];
let ctx = await b.newContext();
const conf = { relays: relay.config, iceServers: [] };
const page = async (extra = {}, where = ctx) => { const p = await where.newPage(); p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (process.env.LOG) console.log(m.text().slice(0, 300)); }); await p.goto(web.url + '/test-net/page.html'); await p.waitForFunction('window.ready'); await p.evaluate(c => make(c), { ...conf, ...extra }); return p; };
const secretOf = p => p.evaluate(() => net.link().split('=').pop());
const enter = async (host, look, extra) => { const s = await secretOf(host), p = await page(extra), t0 = Date.now(); await p.evaluate(([s, l]) => void net.join(s, l), [s, look]); await until('joined', () => p.evaluate(() => net.status === 'together'), 20000); p.took = Date.now() - t0; return p; };
const sees = (p, n) => until(`sees ${n}`, () => p.evaluate(n => net.members.length === n && net.peers().length === n, n), 15000);
let A, B, C, D;
await test('4 players connect over WebRTC and see each other move', async () => {
  A = await page(); await A.evaluate(() => net.host({ color: 0, hat: 0 })); await A.evaluate(() => { net.setShared('clock', 9.5); walk(0); });
  B = await enter(A, { color: 1, hat: 1 }); await B.evaluate(() => walk(1));
  C = await enter(A, { color: 2, hat: 2 }); await C.evaluate(() => walk(2));
  D = await enter(A, { color: 3, hat: 3 }); await D.evaluate(() => walk(3));
  for (const p of [A, B, C, D]) await sees(p, 3);
  await until('full mesh', async () => (await Promise.all([A, B, C, D].map(p => p.evaluate(() => net.direct.length)))).every(n => n === 3), 15000);
  check(await D.evaluate(() => net.shared.clock) === 9.5, 'late joiner state');
  const r = await D.evaluate(id => watch(id, 0, 5000), await A.evaluate(() => net.selfId));
  check(r.meanM < 0.15, JSON.stringify(r));
  const via = await D.evaluate(() => net.direct.map(d => d.via).join());
  return `time to join: ${[B, C, D].map(p => p.took + ' ms').join(', ')}; lines: ${via}\n        movement: ${JSON.stringify(r)}`;
});
await test('events, and a 5th player refused', async () => {
  await B.evaluate(() => net.send('emote', { kind: 'cheer' }));
  await until('emote', () => C.evaluate(() => events.some(e => e.t === 'emote' && e.d.kind === 'cheer')));
  const s = await secretOf(A), E = await page(); await E.evaluate(s => void net.join(s, { color: 4, hat: 4 }), s);
  await until('full', () => E.evaluate(() => net.reason === 'full'), 20000); await E.close();
  check(await A.evaluate(() => net.members.length) === 3, 'A lost someone');
});
await test('host closes the tab: a new host, state survives', async () => {
  const t0 = Date.now(); await A.close({ runBeforeUnload: true });
  await until('new host', async () => { const v = await Promise.all([B, C, D].map(p => p.evaluate(() => [net.isHost, net.members.length, net.shared.clock]))); return v.filter(x => x[0]).length === 1 && v.every(x => x[1] === 2 && x[2] === 9.5); }, 20000);
  return Date.now() - t0 + ' ms';
});
await test('a player reloads the page and is back in the same city', async () => {
  const id = await D.evaluate(() => net.selfId);
  await D.reload(); await D.waitForFunction('window.ready'); await D.evaluate(c => make(c), conf);
  check(await D.evaluate(() => net.mayResume()), 'nothing to resume'); const t0 = Date.now();
  check(await D.evaluate(() => net.resume({ color: 3, hat: 3 })), 'resume refused');
  await until('back', () => D.evaluate(() => net.status === 'together' && net.members.length === 2), 20000);
  check(await D.evaluate(() => net.selfId) === id, 'a new id');
  return Date.now() - t0 + ' ms';
});
await test('a flood over WebRTC: the sender is cut off, the others stay smooth', async () => {
  await ctx.close(); ctx = await b.newContext();
  A = await page(); await A.evaluate(() => net.host({ color: 0, hat: 0 })); await A.evaluate(() => walk(0));
  B = await enter(A, { color: 1, hat: 1 }); await B.evaluate(() => walk(1)); await sees(B, 1);
  const secret = await secretOf(A), E = await page();
  const run = E.evaluate(async ([secret, relays]) => {
    const L = await import('../vendor/trystero.js'), lines = [], identity = await L.createUserIdentity(); let sent = 0, over = 0;
    await links.openTrystero({ network: 'nostr', secret, identity, relays, iceServers: [], onLink: l => { lines.push(l); l.onClose = () => over++; l.send(wire.packJSON({ k: 'hello', v: 1, o: [0, 0, 0, 5, 5], tk: '' })); } });
    while (lines.length < 2) await new Promise(r => setTimeout(r, 50));
    await new Promise(r => setTimeout(r, 1000));
    for (let round = 0; round < 80 && over < 2; round++) {
      for (let i = 0; i < 400; i++) { const u = crypto.getRandomValues(new Uint8Array(2 + Math.random() * 120 | 0)); u[0] = i % 6; for (const l of lines) { l.fast(u); if (i % 4 === 0) l.send(u); sent++; } }
      for (const l of lines) l.send(new Uint8Array(60000).fill(2));
      await new Promise(r => setTimeout(r, 25));
    }
    return { sent, over };
  }, [secret, conf.relays.nostr]);
  await sleep(1500);
  const smooth = await B.evaluate(id => watch(id, 0, 5000), await A.evaluate(() => net.selfId)), e = await run;
  check(e.over === 2, 'not cut off: ' + JSON.stringify(e));
  check(await A.evaluate(() => net.isHost && net.members.length === 1) && smooth.meanM < 0.2, JSON.stringify(smooth));
  return `cut off after ${e.sent} messages; B still sees A: ${JSON.stringify(smooth)}`;
});
await test('picture code over the relay, then WebRTC', async () => {
  const code = await A.evaluate(() => net.inviteCode()); await sleep(300);
  const N = await page(), t0 = Date.now(); await N.evaluate(c => void net.joinCode(c, { color: 6, hat: 7 }), code);
  const k = await until('knock', () => A.evaluate(() => knocks[0]), 15000), t1 = Date.now(); check(k.color === 6 && k.hat === 7, 'look');
  await A.evaluate(id => net.answerKnock(id, true), k.id);
  await until('in', () => N.evaluate(() => net.status === 'together'), 20000);
  const raw = JSON.stringify(relay.stats.seen), secret = await secretOf(A);
  check(!raw.includes(secret) && !raw.includes('candidate:'), 'the relay saw the secret or an address');
  return `knock after ${t1 - t0} ms, in ${Date.now() - t1} ms after the yes; relay carried ${relay.stats.events} events, ${(relay.stats.bytes / 1024).toFixed(0)} KB in all tests, none readable`;
});
await test('Nostr relays unreachable: the BitTorrent trackers take over', async () => {
  await ctx.close(); ctx = await b.newContext(); relay.nostr(false);
  A = await page(); await A.evaluate(() => net.host({ color: 0, hat: 0 }));
  B = await enter(A, { color: 1, hat: 1 }); relay.nostr(true);
  return 'joined in ' + B.took + ' ms over ' + await B.evaluate(() => net.direct[0].via);
});
await test('phone locks its screen for 20 s and loses every connection: it rejoins by itself', async () => {
  await ctx.close(); ctx = await b.newContext();
  await ctx.addInitScript(() => { const P = RTCPeerConnection; window.pcs = []; window.RTCPeerConnection = class extends P { constructor(...a) { super(...a); pcs.push(this); } };
    // Relay connections that can die without telling anyone, as they do on a sleeping phone.
    const W = WebSocket; window.wss = []; window.WebSocket = class extends W { constructor(...a) { super(...a); wss.push(this); this.addEventListener('message', e => { if (this.dead) e.stopImmediatePropagation(); }); } send(d) { if (!this.dead) super.send(d); } }; });
  A = await page(); await A.evaluate(() => net.host({ color: 0, hat: 0 })); await A.evaluate(() => { net.setShared('clock', 12); walk(0); });
  B = await enter(A, { color: 1, hat: 1 }); await B.evaluate(() => walk(1)); await sees(A, 1);
  C = await enter(A, { color: 2, hat: 2 });
  await until('C is in', () => C.evaluate(() => net.members.length === 2));
  const nap = B.evaluate(() => { pcs.forEach(p => p.close()); wss.forEach(w => { w.dead = true; }); const t = performance.now(); while (performance.now() - t < 20000); });
  await until('A and C notice', async () => (await Promise.all([A, C].map(p => p.evaluate(() => net.members.length)))).every(n => n === 1), 25000);
  await nap; const t0 = Date.now();
  await until('all three together', async () => { const v = await Promise.all([A, B, C].map(p => p.evaluate(() => [net.isHost, net.members.length]))); return v[0][0] && !v[1][0] && !v[2][0] && v.every(x => x[1] === 2); }, 30000);
  return `back ${((Date.now() - t0) / 1000).toFixed(1)} s after waking up`;
});
await test('three guests crash without a goodbye: friends can join again right away', async () => {
  await ctx.close(); ctx = await b.newContext(); const crash = await b.newContext();
  A = await page(); await A.evaluate(() => net.host({ color: 0, hat: 0 })); await A.evaluate(() => walk(0));
  const s = await A.evaluate(() => net.link().split('=').pop());
  for (let i = 1; i < 4; i++) { const p = await page({}, crash); await p.evaluate(([s, i]) => void net.join(s, { color: i, hat: i }), [s, i]); await until('in', () => p.evaluate(() => net.status === 'together')); }
  const no = await A.evaluate(() => net.inviteCode()); await crash.close(); const t0 = Date.now();
  await until('shown asleep', () => A.evaluate(() => net.members.filter(m => m.away).length === 3), 15000); const t1 = Date.now();
  const code = await until('a new code', () => A.evaluate(() => net.inviteCode()), 3000);
  B = await page(); await B.evaluate(c => void net.joinCode(c, { color: 5, hat: 5 }), code);
  const k = await until('knock', () => A.evaluate(() => knocks[0]), 8000); await A.evaluate(id => net.answerKnock(id, true), k.id);
  await until('in', () => B.evaluate(() => net.status === 'together'));
  check(no == null, 'a full city still gave out a code');
  return `sleeping after ${t1 - t0} ms, new friend in after ${Date.now() - t0} ms`;
});
await test('no page errors', () => check(!errors.length, errors.join('\n')));
await b.close(); web.close(); relay.close(); finish();
