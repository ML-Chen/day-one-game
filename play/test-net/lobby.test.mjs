// The lobby itself: first visit, keyboard only, link, slow and failed joins, blocked pages.
// node play/test-net/lobby.test.mjs
import { serve, browser, sleep, until, test, check, finish } from './lib.mjs';
import { relays } from './standin.mjs';
const web = await serve(), relay = await relays(), b = await browser(), errors = [];
const conf = { relays: relay.config, iceServers: [] };
const open = async ({ hash = '', local = false, config = conf, ctx, csp, ...o } = {}) => {
  ctx ??= await b.newContext({ viewport: { width: 390, height: 780 }, ...o });
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (process.env.LOG) console.log(m.text().slice(0, 400)); });
  await p.addInitScript(c => { window.conf = c; }, config);
  if (csp) await p.route('**/lobby.html*', async r => { const a = await r.fetch(); r.fulfill({ response: a, headers: { ...a.headers(), 'content-security-policy': csp } }); });
  await p.goto(web.url + '/test-net/lobby.html' + (local ? '?net=local' : '') + hash); await p.waitForFunction('window.ready'); await p.waitForSelector('dialog[open]'); return p;
};
const title = p => p.evaluate(() => document.querySelector('#lo-title')?.textContent ?? '');
const titled = (p, t, ms) => until('screen: ' + t, async () => (await title(p)) === t, ms).catch(async e => { throw Error(`${e.message}, but it shows "${await title(p)}"`); });
const look = p => p.evaluate(() => ({ ...lobby.look }));
const focus = p => p.evaluate(() => { const a = document.activeElement; return a.getAttribute('aria-label') ?? a.textContent.trim(); });

await test('first visits start with different looks, and a look is kept', async () => {
  const seen = new Set(), count = { skin: new Set(), hair: new Set() };
  for (let i = 0; i < 14; i++) { const p = await open({ local: true }), l = await look(p); seen.add(JSON.stringify(l)); count.skin.add(l.skin); count.hair.add(l.hair); if (i) await p.context().close(); else { await p.click('[data-act=dice]'); const l2 = await look(p); await p.reload(); await p.waitForFunction('window.ready'); check(JSON.stringify(await look(p)) === JSON.stringify(l2), 'the look was not kept'); await p.context().close(); } }
  check(seen.size > 11, `only ${seen.size} different looks in 14 visits`); check(count.skin.size > 3 && count.hair.size > 3, 'too little variety');
  return `${seen.size} different looks in 14 visits, ${count.skin.size} skins, ${count.hair.size} hair styles`;
});
await test('old or broken saved looks do no harm', async () => {
  for (const bad of ['{"color":3,"hat":7}', '{"skin":99,"hair":"<img>","hairColor":-1}', '[1,2]', 'null', '{{{', '{"hair":12}']) {
    const ctx = await b.newContext(); await ctx.addInitScript(v => localStorage.setItem('dayone-look', v), bad); const p = await open({ ctx, local: true }), l = await look(p);
    check(l.skin < 8 && l.hair < 16 && l.hairColor < 10 && l.color < 8 && l.hat < 8 && Object.values(l).every(Number.isInteger), bad + ' gave ' + JSON.stringify(l));
    if (bad.includes('"hat":7')) check(l.color === 3 && l.hat === 7, 'jacket and hat were lost'); await ctx.close();
  }
});
await test('keyboard only: change the look, open a city, let a friend in', async () => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), a = await open({ ctx, local: true }), press = async (p, ...k) => { for (const x of k) { await p.keyboard.press(x); await sleep(30); } };
  const to = async (p, name) => { for (let i = 0; i < 40; i++) { if ((await focus(p)) === name) return; await p.keyboard.press('Tab'); } throw Error(`Tab never reached "${name}"`); };
  const l0 = await look(a); await to(a, 'Hair'); await press(a, 'ArrowRight'); check((await focus(a)).startsWith('Hair color'), 'arrow keys do not move between tabs');
  await press(a, 'Shift+Tab', 'Shift+Tab'); await press(a, 'ArrowRight'); const l1 = await look(a); check(l1.hairColor !== l0.hairColor, 'arrow keys do not change the color');
  await to(a, 'Play together'); await press(a, 'Enter'); await titled(a, 'Play together'); await to(a, 'My city'); await press(a, 'Enter'); await titled(a, 'Invite your friends');
  const code = await until('code', () => a.evaluate(() => net.inviteCode())), g = await open({ ctx, local: true });
  await to(g, 'Play together'); await press(g, 'Enter'); await to(g, 'Friend’s city'); await press(g, 'Enter'); await titled(g, 'Tap your friend’s pictures');
  await to(g, 'bagel'); let at = 0;
  for (const n of code) { while (at >> 2 !== n >> 2) { await press(g, at >> 2 < n >> 2 ? 'ArrowDown' : 'ArrowUp'); at += at >> 2 < n >> 2 ? 4 : -4; } while (at !== n) { await press(g, at < n ? 'ArrowRight' : 'ArrowLeft'); at += at < n ? 1 : -1; } await press(g, 'Enter'); }
  await titled(g, 'Knock, knock!'); await a.waitForSelector('.lo-knock'); await a.bringToFront(); await to(a, 'Yes'); await press(a, 'Enter');
  await until('in', () => g.evaluate(() => net.status === 'together' && plays.length === 1 && !lobby.isOpen)); await ctx.close();
});
await test('changing the look during the game reaches the others', async () => {
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 } }), a = await open({ ctx, local: true }); await a.click('[data-act=with]'); await a.click('[data-act=make]');
  const h = await until('link', () => a.evaluate(() => net.link().split('#')[1])), g = await open({ ctx, local: true, hash: '#' + h }); await g.click('[data-act=golink]'); await until('in', () => g.evaluate(() => net.status === 'together'));
  await g.evaluate(() => lobby.style()); check(!await g.$('.lo-pics'), 'the start buttons are shown'); const before = await look(g); await g.click('[data-act=dice]'); await g.keyboard.press('Escape'); const now = await look(g);
  check(await g.evaluate(() => !lobby.isOpen && plays.at(-1).mode === 'look' && net.status === 'together'), 'Escape does not end the character maker'); check(JSON.stringify(before) !== JSON.stringify(now), 'the dice did nothing');
  await until('seen by the host', () => a.evaluate(l => Object.keys(l).every(k => net.members[0][k] === l[k]), now), 4000); await ctx.close();
});
await test('a friend’s link: one tap and you are in; a wrong link offers "Try again"', async () => {
  const a = await open(); await a.click('[data-act=with]'); await a.click('[data-act=make]'); await titled(a, 'Invite your friends');
  const url = await until('link', () => a.evaluate(() => net.link())), g = await open({ hash: '#' + url.split('#')[1] });
  await titled(g, 'Your friend is waiting!'); check(!g.url().includes('city='), 'the secret stayed in the address bar'); const t = Date.now();
  await g.click('[data-act=golink]'); await until('in', () => g.evaluate(() => net.status === 'together' && plays.length === 1)); const ms = Date.now() - t;
  const [x, y] = await Promise.all([a.evaluate(() => net.members[0]), look(g)]); for (const k in y) check(x[k] === y[k], `the host sees a different ${k}`);
  await a.context().close(); await g.context().close(); return `in after ${ms} ms, and the host sees the right look`;
});
await test('nobody there: after 20 s a picture, "Try again" and "Play alone"', async () => {
  const p = await open({ hash: '#city=' + 'A'.repeat(22), config: { ...conf, patience: 26000 } }); await p.click('[data-act=golink]'); await titled(p, 'Finding your friend'); const t = Date.now();
  await titled(p, 'This is taking long', 24000); const slow = Date.now() - t; check(slow > 18000 && slow < 22000, 'the slow screen came after ' + slow + ' ms');
  check(await p.$('[data-act=again]') && await p.$('[data-act=alone]'), 'buttons are missing'); await titled(p, 'Nobody is home', 12000);
  await p.click('[data-act=again]'); await titled(p, 'Finding your friend'); await p.click('[data-act=back]'); await p.click('[data-act=back]'); await p.click('[data-act=alone]');
  check(await p.evaluate(() => plays.at(-1).mode === 'alone' && net.status === 'alone'), 'cannot play alone after a failed join'); await p.context().close(); return `slow screen after ${(slow / 1000).toFixed(1)} s`;
});
await test('wrong pictures: the slots shake and you can try again', async () => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 } }), a = await open({ ctx, local: true }); await a.click('[data-act=with]'); await a.click('[data-act=make]');
  const code = await until('code', () => a.evaluate(() => net.inviteCode())), g = await open({ ctx, local: true }); await g.click('[data-act=with]'); await g.click('[data-act=keys]');
  for (const n of [...code.slice(0, 5), (code[5] + 1) % 16]) await g.click(`.lo-keys [data-i="${n}"]`);
  await g.waitForSelector('.lo-shake'); check(await g.$$eval('.lo-slot.lo-full', l => l.length) === 0, 'the slots are not empty again');
  for (const n of code) await g.click(`.lo-keys [data-i="${n}"]`); await a.waitForSelector('.lo-knock'); await a.click('.lo-knock [data-act=no]'); await titled(g, 'Not this time'); await ctx.close();
});
await test('a page that blocks connections (like the preview link): only "Play alone", no error', async () => {
  for (const csp of ["connect-src 'self'", "default-src 'self' 'unsafe-inline' 'unsafe-eval'"]) {
    const t = Date.now(), p = await open({ csp }); check(await p.$('[data-act=alone]') && !await p.$('[data-act=with]'), 'Play together is still offered with ' + csp);
    check((await title(p)) === 'Who are you today?', 'an error is shown'); await p.click('[data-act=alone]'); check(await p.evaluate(() => plays.length === 1 && !lobby.isOpen), 'cannot start alone');
    await p.evaluate(() => lobby.invite()); check(!await p.$('[data-act=with]'), 'the badge offers Play together'); await p.context().close();
  }
});
await test('no page errors', () => check(!errors.length, errors.slice(0, 3).join(' | ')));
await b.close(); web.close(); relay.close(); finish();
