// A hostile page, a bad connection, picture codes, a cut-off host. No internet.
// node play/test-net/rough.test.mjs
import { serve, browser, sleep, until, test, check, finish } from './lib.mjs';
const web = await serve(), b = await browser();
const errors = [];
let ctx;
const page = async (config = {}) => {
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(String(e)));
  p.on('dialog', d => { errors.push('a dialog opened: ' + d.message()); d.dismiss(); });
  await p.goto(web.url + '/test-net/page.html?net=local');
  await p.waitForFunction('window.ready');
  await p.evaluate(c => make(c), config);
  return p;
};
const secretOf = p => p.evaluate(() => net.link().split('=').pop());
const enter = async (host, look, config) => { const s = await secretOf(host), p = await page(config); await p.evaluate(([s, l]) => net.join(s, l), [s, look]); await until('joined', () => p.evaluate(() => net.status === 'together')); return p; };
const fresh = async (...configs) => { await ctx?.close(); ctx = await b.newContext(); const h = await page(configs[0]); await h.evaluate(() => net.host({ color: 0, hat: 0 })); const all = [h]; for (const [i, c] of configs.slice(1).entries()) all.push(await enter(h, { color: i + 1, hat: i + 1 }, c)); return all; };

await test('30 percent loss, 40 ms delay, 40 ms jitter: movement stays smooth', async () => {
  const sim = { loss: 0.3, delay: 40, jitter: 40 };
  const [A, B] = await fresh({ sim }, { sim });
  await A.evaluate(() => walk(0)); await sleep(2500);
  const id = await A.evaluate(() => net.selfId);
  const r = await B.evaluate(id => watch(id, 0, 12000), id);
  check(r.meanM < 0.15 && r.p95M < 0.45 && r.speedP05 > 2 && r.speedP95 < 11, JSON.stringify(r));
  const [C, D] = await fresh({}, {});
  await C.evaluate(() => walk(0)); await sleep(1500);
  const clean = await D.evaluate(id => watch(id, 0, 6000), await C.evaluate(() => net.selfId));
  return `bad line: ${JSON.stringify(r)}\n        clean line: ${JSON.stringify(clean)}`;
});
await test('a jump across the map is not shown as a slide', async () => {
  const [A, B] = await fresh({}, {});
  await A.evaluate(() => { window.pos = { x: 0, y: 0, z: 0 }; setInterval(() => net.setLocal({ ...pos, ry: 0, anim: 'idle', color: 0, hat: 0 }), 16); });
  await sleep(700);
  const seen = B.evaluate(() => new Promise(r => { const xs = []; const i = setInterval(() => { const p = net.peers()[0]; if (p) xs.push(p.x); if (xs.length > 60) { clearInterval(i); r(xs); } }, 16); }));
  await sleep(200); await A.evaluate(() => { pos = { x: 500, y: 0, z: 300 }; });
  const xs = await seen;
  check(xs[0] < 1 && xs.at(-1) > 499 && xs.every(x => x < 1 || x > 499), 'slid: ' + xs.filter(x => x > 1 && x < 499).slice(0, 5));
});
await test('hostile page: bad messages do no harm, nobody is moved, it cannot become host', async () => {
  const [A, B, C] = await fresh({}, {}, {});
  await A.evaluate(() => walk(0)); await B.evaluate(() => { events.length = 0; walk(1); }); await sleep(600);
  const secret = await secretOf(A), ids = await Promise.all([A, B, C].map(p => p.evaluate(() => net.selfId)));
  await C.evaluate(() => { document.title = 'clean'; });
  const E = await page();
  // E joins properly, so that it is a member, then misbehaves with its own copy of the tools.
  await E.evaluate(s => net.join(s, { color: 5, hat: 5 }), secret);
  await until('E is in', () => E.evaluate(() => net.status === 'together'));
  await until('C sees E', () => C.evaluate(() => net.members.length === 3));
  const evil = await E.evaluate(async ([secret, ids]) => {
    const { packMove, packJSON, packClock } = wire, me = net.selfId, lines = [];
    net.leave(); await new Promise(r => setTimeout(r, 200));
    await links.openBroadcast({ secret, id: me, onLink: l => { lines.push(l); l.send(packJSON({ k: 'hello', v: 1, o: [0, 0, 0, 5, 5], tk: '' })); } });
    await new Promise(r => setTimeout(r, 600));
    const all = b => lines.forEach(l => l.send(b)), quick = b => lines.forEach(l => l.fast(b));
    const xss = '<img src=x onerror="document.title=1;alert(1)">';
    const spoofMove = packMove({ x: 9000, y: 0, z: 9000, vx: 0, vy: 0, vz: 0, ry: 0, anim: 'run', color: 1, hat: 1, carry: 'none', jump: 1, place: 'city' }, 1, performance.now());
    // 1. pretend to be the host, speak for others, throw others out
    all(packJSON({ k: 'beat', e: 999999, h: me, a: 0, l: ids, o: [0, 0, 0, 1, 1], r: 1, ro: [[me, 0, 0]] }));
    all(packJSON({ k: 'in', e: 999999, r: 1, ro: [[me, 0, 0], [ids[1], 1, 1]], d: { clock: 1 } }));
    all(packJSON({ k: 'no', r: 'removed' }));
    all(packJSON({ k: 'set', r: 2, d: { clock: 23 } }));
    for (let s = 0; s < 4; s++) quick(new Uint8Array([3, s, ...spoofMove]));
    all(packJSON({ k: 'ev', t: 'emote', d: { kind: 'wave' }, f: ids[1] }));
    // 2. text, HTML, wrong shapes
    all(packJSON({ k: 'ev', t: xss, d: {} })); all(packJSON({ k: 'ev', t: 'emote', d: { kind: xss } })); all(packJSON({ k: 'ev', t: 'pigeon', d: { id: xss } })); all(packJSON({ k: xss }));
    all(packJSON({ k: 'hello', v: 1, o: xss, tk: [] })); all(packJSON({ k: 'beat', e: -1, h: xss, a: null, l: 'x' }));
    for (const v of [null, undefined, 1, 'x', {}, [], new Uint8Array(0), new Uint8Array(1e6), new ArrayBuffer(9)]) { all(v); quick(v); }
    // 3. flood
    let n = 0;
    for (let round = 0; round < 30; round++) {
      for (let i = 0; i < 40; i++) { const u = crypto.getRandomValues(new Uint8Array(2 + Math.random() * 60 | 0)); u[0] = i % 6; quick(u); if (i % 5 === 0) all(u); n += lines.length; }
      await new Promise(r => setTimeout(r, 50));
      if (round % 6 === 0) all(packJSON({ k: 'beat', e: 999999, h: me, a: 0, l: ids, o: [0, 0, 0, 1, 1], r: 1, ro: [[me, 0, 0]] }));
    }
    return n;
  }, [secret, ids]);
  await sleep(1500);
  const st = await Promise.all([A, B, C].map(p => p.evaluate(() => ({ host: net.isHost, n: net.members.length, clock: net.shared.clock ?? null, title: document.title, ev: events.length, imgs: document.images.length }))));
  check(st[0].host && !st[1].host && !st[2].host, 'host changed ' + JSON.stringify(st));
  check(st.every(s => s.n === 2 && s.clock === null && s.imgs === 0 && s.ev === 0), JSON.stringify(st));
  check(st[2].title === 'clean', 'title was changed');
  // Tabs talking through BroadcastChannel cannot cut a flooder off, so C first has to work through the pile.
  let far; const t0 = Date.now();
  await until('A and B are where they should be', async () => { far = await C.evaluate(ids => { const now = performance.timeOrigin + performance.now(); return ids.slice(0, 2).map((id, lane) => { const p = net.peers().find(p => p.id === id), t = truth(now - 130, lane); return Math.hypot(p.x - t.x, p.z - t.z); }); }, ids); return far.every(d => d < 1.5); }, 12000).catch(e => { throw Error(`${e.message}, off by ${far}`); });
  return evil + ' bad messages sent; A and B are where they should be (off by ' + far.map(d => d.toFixed(2) + ' m').join(', ') + `) after ${Date.now() - t0} ms of catching up`;
});
await test('picture code: right code + yes gets in, no is a no, wrong code fails', async () => {
  await ctx?.close(); ctx = await b.newContext();
  const A = await page(); await A.evaluate(() => net.host({ color: 0, hat: 0 }));
  const code = await A.evaluate(() => net.inviteCode());
  check(code.length === 6 && code.every(n => n >= 0 && n < 16), 'code ' + code);
  await sleep(300);
  const B = await page();
  const wrong = [...code]; wrong[5] = (wrong[5] + 1) % 16;
  await B.evaluate(c => void net.joinCode(c, { color: 6, hat: 7 }), wrong);
  await until('wrong', () => B.evaluate(() => net.reason === 'wrong'));
  check(await A.evaluate(() => knocks.length) === 0, 'a wrong code must not disturb the host');
  await B.evaluate(c => void net.joinCode(c, { color: 6, hat: 7 }), code);
  const k = await until('knock', () => A.evaluate(() => knocks[0]));
  check(k.color === 6 && k.hat === 7, JSON.stringify(k));
  await until('asking', () => B.evaluate(() => net.status === 'asking'));
  await A.evaluate(id => net.answerKnock(id, false), k.id);
  await until('declined', () => B.evaluate(() => net.status === 'alone' && net.reason === 'declined'));
  await B.evaluate(c => void net.joinCode(c, { color: 6, hat: 7 }), code);
  const k2 = await until('knock', () => A.evaluate(() => knocks[0]));
  await A.evaluate(id => net.answerKnock(id, true), k2.id);
  const t0 = Date.now();
  await until('in', () => B.evaluate(() => net.status === 'together'));
  return 'from yes to playing together: ' + (Date.now() - t0) + ' ms';
});
await test('five wrong codes: the code is replaced', async () => {
  await ctx?.close(); ctx = await b.newContext();
  const A = await page(); await A.evaluate(() => { window.codes = []; net.on('code', c => codes.push(c && c.code.join())); return net.host({ color: 0, hat: 0 }); }); await until('code', () => A.evaluate(() => codes.length));
  const code = (await A.evaluate(() => codes[0])).split(',').map(Number);
  const B = await page();
  for (let i = 1; i <= 5; i++) { const w = [...code]; w[4] = (w[4] + i) % 16; await B.evaluate(c => void net.joinCode(c, { color: 1, hat: 1 }), w); await until('no', () => B.evaluate(() => net.reason === 'wrong' && net.status === 'alone')); }
  await until('new code', () => A.evaluate(() => codes.length === 2 && codes[1] !== codes[0]));
});
await test('removed player stays out, and the link then needs a yes', async () => {
  const [A, B] = await fresh({}, {}); const s = await secretOf(A), id = await B.evaluate(() => net.selfId);
  await A.evaluate(id => net.remove(id), id);
  await until('B is told', () => B.evaluate(() => net.reason === 'removed'));
  const C = await page(); await C.evaluate(s => net.join(s, { color: 2, hat: 0 }), s);
  const k = await until('knock', () => A.evaluate(() => knocks[0]));
  await until('asking', () => C.evaluate(() => net.status === 'asking'));
  await A.evaluate(id => net.answerKnock(id, true), k.id);
  await until('in', () => C.evaluate(() => net.status === 'together'));
});
await test('host freezes for 9 s like a sleeping phone, then returns as a guest; one host remains', async () => {
  const [A, B, C] = await fresh({}, {}, {});
  await A.evaluate(() => net.setShared('clock', 8)); await sleep(400);
  const nap = A.evaluate(() => { const t = performance.now(); while (performance.now() - t < 9000); });
  await until('new host', async () => (await Promise.all([B, C].map(p => p.evaluate(() => net.isHost)))).filter(Boolean).length === 1, 12000);
  await nap;
  await until('one host, three people', async () => { const v = await Promise.all([A, B, C].map(p => p.evaluate(() => [net.isHost, net.members.length]))); return v.filter(x => x[0]).length === 1 && !v[0][0] && v.every(x => x[1] === 2); }, 12000);
  check(await C.evaluate(() => net.shared.clock) === 8, 'state lost');
});
await test('host loses its connection for 20 s, then it heals: everybody ends up together again', async () => {
  const [A, B, C] = await fresh({}, {}, {});
  await A.evaluate(() => { const post = BroadcastChannel.prototype.postMessage; BroadcastChannel.prototype.postMessage = () => {}; setTimeout(() => { BroadcastChannel.prototype.postMessage = post; }, 20000); });
  await until('stand-in host', async () => (await Promise.all([B, C].map(p => p.evaluate(() => net.isHost)))).filter(Boolean).length === 1, 12000);
  await sleep(13000);
  const t0 = Date.now();
  await until('together again', async () => { const v = await Promise.all([A, B, C].map(p => p.evaluate(() => [net.isHost, net.members.length]))); return v.filter(x => x[0]).length === 1 && v.every(x => x[1] === 2); }, 25000);
  return ((Date.now() - t0) / 1000).toFixed(1) + ' s after the test started looking';
});
await test('no page errors, no dialogs', () => check(!errors.length, errors.join('\n')));
await b.close(); web.close(); finish();
