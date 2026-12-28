// Message checks, in Node alone: node play/test-net/wire.test.mjs
import * as w from '../net-wire.js';
import { toB64, fromB64 } from '../net-links.js';
import { test, check, finish } from './lib.mjs';
const good = { x: 12.5, y: 1, z: -3, vx: 1, vy: 0, vz: 2, ry: 1.2, anim: 'run', color: 3, hat: 2, skin: 6, hair: 9, hairColor: 4, carry: 'tray', jump: 1, place: 'cafe' };
await test('a movement message survives the trip', () => {
  const m = w.unpackMove(w.packMove(good, 70000, 5e9));
  check(m && Math.abs(m.x - 12.5) < 1e-6 && Math.abs(m.ry - 1.2) < 1e-3 && m.place === 'cafe' && m.skin === 6 && m.hair === 9 && m.hairColor === 4 && w.ANIMS[m.anim] === 'run', JSON.stringify(m));
  return w.packMove(good, 1, 1).length + ' bytes';
});
await test('200,000 random and damaged messages: no crash, nothing out of range gets through', () => {
  let through = 0;
  for (let i = 0; i < 200000; i++) {
    let u = w.packMove(good, i, i);
    if (i % 2) { u = crypto.getRandomValues(new Uint8Array(Math.random() * 70 | 0)); if (u.length) u[0] = 1 + (i % 5); }
    else for (let k = 0; k < 1 + i % 4; k++) u[Math.random() * u.length | 0] = Math.random() * 256;
    const m = w.unpackMove(u);
    w.unpackJSON(u); if (u.length) w.unpackClock(u);
    if (!m) continue;
    through++;
    check([m.x, m.z].every(v => Number.isFinite(v) && Math.abs(v) <= 1e4) && Number.isFinite(m.y) && w.ANIMS[m.anim] && w.HATS[m.hat] && w.COLORS[m.color] && w.SKINS[m.skin] && w.HAIRS[m.hair] && w.HAIR_COLORS[m.hairColor] && w.CARRY[m.carry] && /^[a-z0-9_]+$/.test(m.place), 'bad value passed: ' + JSON.stringify(m));
  }
  return through + ' damaged but harmless messages passed';
});
await test('JSON: free text, HTML, prototype tricks, depth and size are refused', () => {
  const bad = ['<img src=x onerror=alert(1)>', 'hello you', 'a'.repeat(33), 'javascript:alert(1)//', '"', '\u0000', '你好'];
  for (const b of bad) check(w.unpackJSON(w.packJSON({ k: 'ev', d: b })) === null, 'passed: ' + b);
  const raw = s => { const e = new TextEncoder().encode(s); const u = new Uint8Array(e.length + 1); u[0] = 2; u.set(e, 1); return u; };
  for (const s of ['{"__proto__":{"x":1}}', '{"constructor":1}', '{"a":{"prototype":1}}', '[1]', '1', 'null', '{"a":1e999}', '{', '{"a":[[[[[[[[1]]]]]]]]}', '{"a b":1}']) check(w.unpackJSON(raw(s)) === null, 'passed: ' + s);
  check(w.unpackJSON(raw('{"a":[' + '1,'.repeat(3000) + '1]}')) === null, 'long list passed');
  check(({}).x === undefined, 'prototype was changed');
});
await test('events: only known types, fields and ranges', () => {
  const c = (t, d) => w.checkEvent(w.EVENTS, t, d);
  check(c('emote', { kind: 'wave', text: 'hi', extra: 5 }) && Object.keys(c('emote', { kind: 'wave', text: 'hi' })).length === 1, 'extra field kept');
  check(c('pet', { kind: 'cat', color: 'grey', seed: 7, act: 'ball', x: 1.5, z: -2 }) && c('pet', { kind: 'none', act: 'here' }), 'a pet was refused');
  for (const d of [{ act: 'here' }, { kind: 'dragon' }, { kind: 'cat', act: 'bite' }, { kind: 'cat', color: '<b>' }, { kind: 'cat', seed: -1 }, { kind: 'cat', x: NaN }]) check(!c('pet', d), 'let through: ' + JSON.stringify(d));
  for (const [t, d] of [['emote', { kind: 'rude' }], ['emote', {}], ['toString', {}], ['__proto__', {}], ['chat', { text: 'hi' }], ['race', { op: 'finish', ms: Infinity }], ['race', { op: 'finish', ms: '5' }], ['ball', { x: 1e9 }], ['pigeon', { id: '<b>' }], ['pigeon', { id: 1e9 }], ['cafe', { op: 'give', item: '<b>' }], ['cafe', [1]], ['cafe', 'take']]) check(c(t, d) === null, 'passed: ' + t);
});
await test('base64 both ways', () => { for (let n = 0; n < 40; n++) { const u = crypto.getRandomValues(new Uint8Array(n)); check(String(fromB64(toB64(u))) === String(u), 'n=' + n); } check(fromB64('a') === null && fromB64('<b>') === null, 'bad input'); });
await test('smoother: 30 percent loss, 40 ms jitter, 100 simulated runs', () => {
  const path = t => ({ x: 30 * Math.cos(t / 5000), z: 30 * Math.sin(t / 5000), vx: -6 * Math.sin(t / 5000), vz: 6 * Math.cos(t / 5000) });
  let sum = 0, n = 0, max = 0;
  for (let run = 0; run < 100; run++) {
    const sm = new w.Smoother(), q = [];
    for (let t = 1000; t < 21000; t += 80) if (Math.random() > 0.3) q.push({ at: t + 50 + Math.random() * 40, m: { t, ...path(t), y: 0, vy: 0, ry: 0, anim: 2, color: 0, hat: 0, carry: 0, jump: 0, place: 'city', away: false } });
    q.sort((a, b) => a.at - b.at);
    for (let now = 1000; now < 21000; now += 16.7) {
      while (q.length && q[0].at <= now) { const e = q.shift(); sm.add(e.m, e.at); }
      if (now < 4000) continue;
      const v = sm.at(now), p = path(now - 50 - w.DELAY), d = Math.hypot(v.x - p.x, v.z - p.z);
      sum += d; n++; max = Math.max(max, d);
    }
  }
  check(sum / n < 0.12, 'mean error ' + sum / n);
  return `mean error ${(sum / n * 100).toFixed(1)} cm, worst ${(max * 100).toFixed(0)} cm, at 6 m/s`;
});
finish();
