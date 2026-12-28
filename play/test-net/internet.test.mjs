// Real public relays, real WebRTC. Needs the internet, so it is not part of the normal tests.
// The two players sit on this machine; what it proves is that strangers' relays introduce them.
// node play/test-net/internet.test.mjs
import { serve, browser, sleep, until, test, check, finish } from './lib.mjs';
const web = await serve(), px = process.env.HTTPS_PROXY;
const b = await browser(px ? { proxy: { server: px, bypass: 'localhost,127.0.0.1' } } : {});
const got = {}, failed = {};
const mk = async (config = {}) => {
  const p = await (await b.newContext()).newPage();
  p.on('websocket', w => { const h = new URL(w.url()).host; w.on('framereceived', () => { got[h] = (got[h] ?? 0) + 1; }); w.on('socketerror', () => { failed[h] = (failed[h] ?? 0) + 1; }); });
  await p.goto(web.url + '/test-net/page.html'); await p.waitForFunction('window.ready'); await p.evaluate(c => make(c), config); return p;
};
const report = () => { const s = `answered: ${Object.entries(got).map(([h, n]) => h + ' ' + n).join(', ') || 'none'}; failed: ${Object.keys(failed).join(', ') || 'none'}`; for (const o of [got, failed]) for (const k in o) delete o[k]; return s; };
let A;
await test('link, over public Nostr relays', async () => {
  A = await mk(); await A.evaluate(() => net.host({ color: 0, hat: 0 })); await sleep(2500);
  const s = await A.evaluate(() => net.link().split('=').pop()), times = [];
  for (let i = 0; i < 3; i++) { const B = await mk(), t = Date.now(); await B.evaluate(s => void net.join(s, { color: 1, hat: 1 }), s); await until('together', () => B.evaluate(() => net.status === 'together'), 25000); times.push(Date.now() - t + ' ms ' + await B.evaluate(() => net.direct[0].via)); await B.context().close(); await sleep(800); }
  return times.join(', ') + '\n        ' + report();
});
await test('picture code, over public Nostr relays', async () => {
  if (!A) { A = await mk(); await A.evaluate(() => net.host({ color: 0, hat: 0 })); }
  const C = await mk(), code = await until('a code', () => A.evaluate(() => net.inviteCode()), 15000), t = Date.now();   // typed in at once, before the relays have all answered
  await C.evaluate(c => void net.joinCode(c, { color: 2, hat: 2 }), code);
  const k = await until('knock', () => A.evaluate(() => knocks[0]), 15000).catch(async e => { throw Error(`${e.message}; guest: ${JSON.stringify(await C.evaluate(() => [net.status, net.reason]))}, host sees ${JSON.stringify(await A.evaluate(() => net.members.map(m => [m.slot, m.away])))}`); }), t1 = Date.now();
  await A.evaluate(id => net.answerKnock(id, true), k.id); await until('together', () => C.evaluate(() => net.status === 'together'), 25000);
  await C.context().close(); return `knock heard after ${t1 - t} ms, playing ${Date.now() - t1} ms after the yes\n        ` + report();
});
await test('link, over public BitTorrent trackers only', async () => {
  await A.context().close();
  const dead = { relays: { nostr: ['wss://dayone.invalid'] } };
  A = await mk(dead); await A.evaluate(() => void net.host({ color: 0, hat: 0 })); await sleep(4000);
  const s = await A.evaluate(() => net.link().split('=').pop()), B = await mk(dead), t = Date.now();
  await B.evaluate(s => void net.join(s, { color: 1, hat: 1 }), s); await until('together', () => B.evaluate(() => net.status === 'together'), 30000);
  return `${Date.now() - t} ms ${await B.evaluate(() => net.direct[0].via)}\n        ` + report();
});
await b.close(); web.close(); finish();
