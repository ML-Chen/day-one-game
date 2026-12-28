// Two very different children in two browser programs, through the real start screens: does each one recognize
// themselves and their friend on the street, in the race and on the podium? SHOTS=folder saves the pictures.
// node play/test-net/looks.test.mjs '' here       this folder        without "here": the published game
import { sleep, until, test, check, finish, browser, serve } from './lib.mjs';
import { COLORS } from '../net-wire.js';
const web = process.argv[3] === 'here' && await serve(), url = web ? web.url + '/index.html' : 'https://ml-chen.github.io/day-one-game/play/', px = process.env.HTTPS_PROXY, SHOTS = process.env.SHOTS;
const start = () => browser(px ? { proxy: { server: px, bypass: 'localhost,127.0.0.1' } } : {}), one = await start(), two = await start(), errors = [];
const ANNA = { skin: 5, hair: 4, color: 6 }, BEN = { skin: 0, hair: 1, hairColor: 3, color: 3, hat: 1 };      // a hijab and a purple jacket; curls, a beanie and a green jacket
const page = async (b, address) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 780 } })).newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { const t = setInterval(() => { if (window.__g) { window.__g.norender = true; if (window.__g.all) clearInterval(t); } }, 5); });
  await p.goto(address, { waitUntil: 'commit' }); await p.waitForSelector('dialog.lo-root[open]', { timeout: 45000 }); return p;
};
/** Choose the look by hand, tab by tab, like a child does. */
const choose = async (p, look) => { for (const [k, v] of Object.entries(look)) { await p.click(`.lo-tabs [data-tab=${k}]`); await p.click(`.lo-row label:has(input[value="${v}"])`); } if (SHOTS) await p.screenshot({ path: `${SHOTS}/${look === ANNA ? 'a' : 'b'}-1-choose.png` }); };
const snap = async (p, name) => { if (!SHOTS) return; await p.bringToFront(); await p.evaluate(async () => { __g.norender = false; await new Promise(r => setTimeout(r, 3000)); }); await p.screenshot({ path: `${SHOTS}/${name}.png`, timeout: 60000 }); await p.evaluate(() => { __g.norender = true; }); };
/** What this device believes about me and about my friend: saved look, sent look, the figure on the street. */
const believes = p => p.evaluate(() => { const g = __g, f = g.mods.friends, m = f.net.members[0], b = m && f.friends.get(m.id), pick = l => l && ({ skin: l.skin, hair: l.hair, hairColor: l.hairColor, color: l.color, hat: l.hat }); return { me: pick(g.S.look), sent: pick(f.net.look), friend: pick(m), body: g.me?.name, friendBody: b?.body?.name, drawn: !!b?.body?.root.visible }; });
const same = (got, want) => got && Object.entries(want).every(([k, v]) => got[k] === v), both = f => Promise.all([f(A, ANNA, BEN), f(B, BEN, ANNA)]);
const right = where => both(async (p, me, friend) => { const s = await believes(p); check(same(s.me, me) && same(s.sent, me) && same(s.friend, friend), `${where}: ${JSON.stringify(s)}`); return s; });
const faces = (p, sel) => p.$$eval(sel, l => l.map(e => e.outerHTML.toLowerCase())), jacket = l => COLORS[l.color].toLowerCase();
let A, B;
await test('two children choose their looks on the start screen and meet', async () => {
  A = await page(one, url); await choose(A, ANNA); await A.click('[data-act=with]'); await A.click('[data-act=make]'); await A.waitForSelector('.lo-qr');
  await A.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.copied = t; } } }); }); await A.click('[data-act=send]'); const link = await until('link', () => A.evaluate(() => window.copied));
  B = await page(two, link); await B.waitForSelector('[data-act=golink]'); await choose(B, BEN); await B.click('[data-act=golink]'); await until('B is in', () => B.evaluate(() => !document.querySelector('dialog.lo-root[open]')), 40000); await A.click('[data-act=close]');
  await until('both are drawn', async () => (await Promise.all([A, B].map(believes))).every(s => s.drawn), 40000); await both(p => p.evaluate(() => { __g.I.any = true; })); await sleep(5000);
  const s = await right('on the street'); return JSON.stringify(s.map(q => [q.body, q.friendBody]));
});
const stand = (x, z, ry, run) => both((p, me) => p.evaluate(([x, z, ry, k, run]) => {
  const g = __g, P = g.P; x += Math.cos(ry) * k; z -= Math.sin(ry) * k; if (g.UI.ui.panelOpen) g.UI.closePanel(); g.cam.yaw = ry + Math.PI; g.bot = run ? I => { I.y = 1; I.z = 1; } : null;
  if (window.pin) g.updates.splice(g.updates.indexOf(window.pin), 1); window.pin = () => { P.x = x; P.z = z; if (!run) P.ry = ry; }; g.updates.push(window.pin); window.unpin = () => { g.updates.splice(g.updates.indexOf(window.pin), 1); window.pin = null; g.bot = null; g.view = null; };
  const at = new g.THREE.Vector3(), cx = x - Math.cos(ry) * k, cz = z + Math.sin(ry) * k; g.view = c => { at.set(cx, P.y + 1.15, cz); c.position.set(cx + Math.sin(ry) * 3.1, P.y + 1.5, cz + Math.cos(ry) * 3.1); c.lookAt(at); c.updateMatrixWorld(); };
}, [x, z, ry, me === ANNA ? -0.5 : 0.5, run]));
const unpin = () => both(p => p.evaluate(() => window.unpin()));
await test('on the street, in the race and on the podium: the right two children', async () => {
  await stand(-69.2, 657.2, 2.36); await sleep(1500); await snap(A, 'a-2-street'); await snap(B, 'b-2-street'); await unpin(); if (!await A.evaluate(() => !!__g.together)) return 'this version has no race yet';
  await A.evaluate(() => __g.together.race()); await B.waitForSelector('.tg-card [data-a=yes]', { timeout: 20000 }); check((await faces(B, '.tg-card .tg-f'))[0].includes(jacket(ANNA)), 'the invitation shows somebody else'); await B.click('.tg-card [data-a=yes]');
  await until('go', async () => (await both(p => p.evaluate(() => __g.together.racing?.on && !__g.P.lock))).every(Boolean), 40000); const t0 = Date.now();
  await stand(-30, 629, 1.89, true); await sleep(1500); await right('in the race');
  await both(async (p, me, friend) => { const all = await faces(p, '.tg-bar .tg-f'), mine = await faces(p, '.tg-bar .tg-f.me'); check(all.length === 2 && mine.length === 1 && mine[0].includes(jacket(me)) && all.find(f => f !== mine[0]).includes(jacket(friend)), 'wrong faces on the race bar'); });
  await snap(A, 'a-3-race'); await snap(B, 'b-3-race'); await unpin(); await sleep(Math.max(0, 60000 - (Date.now() - t0)));
  await A.evaluate(() => { __g.P.x = 676; __g.P.z = 442; }); await until('A is in', () => B.evaluate(() => __g.together.coop.race.state?.fin.length === 1), 15000); await B.evaluate(() => { __g.P.x = 676; __g.P.z = 444; });
  await until('podium', async () => (await both(p => p.evaluate(() => !!document.querySelector('.tg-pod')))).every(Boolean), 30000); await sleep(1200);
  await both(async (p, me) => { const [first] = await faces(p, '.tg-pod .n1 .tg-f'), [second] = await faces(p, '.tg-pod .n2 .tg-f'), [mine] = await faces(p, '.tg-pod .tg-f.me'); check(first.includes(jacket(ANNA)) && second.includes(jacket(BEN)) && mine.includes(jacket(me)), 'wrong faces on the podium'); });
  await right('on the podium'); await snap(A, 'a-4-podium'); await snap(B, 'b-4-podium'); await both(p => p.click('[data-a=ok]')); await stand(676, 443, -1.57); await sleep(800); await snap(A, 'a-5-prizes'); await snap(B, 'b-5-prizes');
});
await test('no page errors', () => check(!errors.length, errors.slice(0, 3).join(' | ')));
await one.close(); await two.close(); if (web) web.close(); finish();
