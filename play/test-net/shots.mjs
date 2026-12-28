// Takes pictures of the lobby: node play/test-net/shots.mjs <folder>
import { serve, browser, sleep, until } from './lib.mjs';
const dir = process.argv[2] ?? '.', web = await serve(), b = await browser();
const open = async (o, hash = '') => { const c = o.ctx ?? await b.newContext({ viewport: { width: 360, height: 640 }, colorScheme: 'light', deviceScaleFactor: 1, ...o }); const p = await c.newPage(); p.on('pageerror', e => console.log('page error', String(e))); await p.goto(web.url + '/test-net/lobby.html?net=local' + hash); await p.waitForFunction('window.ready'); await p.waitForSelector('dialog[open]'); await sleep(500); return p; };
const shot = (p, n) => p.screenshot({ path: `${dir}/${n}.png` });
const fits = async (p, n) => { const o = await p.evaluate(() => { const d = document.querySelector('dialog'); return [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight, [...d.querySelectorAll('button,label')].filter(e => { const r = e.getBoundingClientRect(); return r.width < 40 || r.height < 40; }).length]; }); console.log(n, 'overflow x', o[0], 'y', o[1], 'small targets', o[2]); };
const a = await open({}); await shot(a, 'home-phone'); await fits(a, 'home');
for (const k of ['skin', 'hairColor', 'color', 'hat']) { await a.click(`[data-tab=${k}]`); await sleep(300); await shot(a, 'home-' + k); await fits(a, 'home ' + k); }
for (let i = 0; i < 3; i++) { await a.click('[data-act=dice]'); await sleep(450); await shot(a, 'dice-' + i); }
await a.click('[data-act=with]'); await sleep(200); await shot(a, 'with-phone'); await fits(a, 'with');
await a.click('[data-act=make]'); await sleep(500); await shot(a, 'invite-phone'); await fits(a, 'invite');
const code = await a.evaluate(() => net.inviteCode());
const g = await open({ ctx: a.context() });
await g.evaluate(() => { for (const [k, v] of [['skin', 6], ['hair', 1], ['hairColor', 0], ['color', 6], ['hat', 7]]) { document.querySelector(`[data-tab=${k}]`).click(); document.querySelector(`[name=lo-part][value="${v}"]`).click(); } });
await g.click('[data-act=with]'); await g.click('[data-act=keys]');
for (const n of code.slice(0, 4)) await g.click(`.lo-keys [data-i="${n}"]`);
await sleep(200); await shot(g, 'keys-phone'); await fits(g, 'keys');
for (const n of code.slice(4)) await g.click(`.lo-keys [data-i="${n}"]`);
await until('knock', () => a.$('.lo-knock')); await sleep(400); await shot(a, 'knock-phone'); await shot(g, 'asking-phone');
await a.click('.lo-knock [data-act=yes]'); await until('in', () => g.evaluate(() => plays.length === 1 && plays[0].mode === 'together')); await sleep(300); await shot(a, 'joined-phone');
const l = await open({ viewport: { width: 1280, height: 720 }, colorScheme: 'dark' }); await shot(l, 'home-laptop-dark');
await l.click('[data-act=with]'); await l.click('[data-act=make]'); await sleep(400); await shot(l, 'invite-laptop-dark');
const w = await open({ viewport: { width: 667, height: 375 } }); await shot(w, 'home-landscape'); await fits(w, 'home landscape');
await w.click('[data-act=with]'); await w.click('[data-act=keys]'); await sleep(300); await shot(w, 'keys-landscape'); await fits(w, 'keys landscape');
await b.close(); web.close();
