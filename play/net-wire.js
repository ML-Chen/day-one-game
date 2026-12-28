// Day One multiplayer: message formats and checks.
//
// Everything that arrives from another player goes through this file first. It has no
// browser or network code, so it can be tested in Node. The rule: rebuild each value
// from scratch out of known pieces, and drop the message if anything is off.

export const PROTOCOL = 1;
export const MAX_PLAYERS = 4;

// Order matters: these lists are sent as numbers. Add new entries at the end only.
export const ANIMS = ['idle', 'walk', 'run', 'jump', 'sit', 'swim', 'wave', 'cheer', 'shrug', 'point', 'carry', 'work', 'sleep'];
export const CARRY = ['none', 'coffee', 'bagel', 'tray', 'bag', 'book', 'ball', 'key', 'umbrella', 'pigeon', 'robotcoffee'];
export const HATS = ['none', 'beanie', 'cap', 'bucket', 'headphones', 'beret', 'helmet', 'crown'];
export const COLORS = ['#f2843a', '#e0483e', '#f3c23c', '#4fa36b', '#2f8f9d', '#3f6fd1', '#8a5cc2', '#e583a8'];
export const HAIRS = ['tousled', 'curly', 'bob', 'fade', 'hijab', 'ponytail', 'crop', 'fluffy', 'long', 'afro', 'braids', 'bun', 'locs', 'buzz', 'turban', 'patka'];
export const SKINS = ['#f7dcc4', '#f0c6a0', '#dfa878', '#c98d62', '#a86f47', '#8a5638', '#66402b', '#472c1f'];
export const HAIR_COLORS = ['#1f1a1c', '#3d2a20', '#6b4226', '#a8552c', '#c99a56', '#e8cf9a', '#8f8a92', '#d8557f', '#3f9fb0', '#6f58b8'];
/** What a player looks like: five small numbers, each an index into one of the lists above. */
export const LOOK = { skin: SKINS, hair: HAIRS, hairColor: HAIR_COLORS, color: COLORS, hat: HATS };
const LOOK_KEYS = Object.keys(LOOK), WEAR = 5;             // WEAR: coat, glasses, scarf, boots, hat
export const EMOTES = ['wave', 'cheer', 'shrug', 'point'];

export const LIMITS = {
  pos: 10000, yMin: -200, yMax: 2000,
  safeBytes: 16384,      // largest reliable message
  fastBytes: 128,        // largest movement message
  sharedKeys: 24, sharedValueBytes: 4096,
};

// Shapes of the shared events. An array of strings = allowed values, [min, max] = number
// range, 'id' = short id, 'bool' = true or false. Fields may be left out by the sender,
// except `op` and `kind`. `rate` = messages per second one player may send (default 5).
export const EVENTS = {
  emote: { kind: EMOTES, rate: 3 },
  cheer: { rate: 3 },
  fireworks: { rate: 1 },
  // Pets of friends (js/petfriends.js). color is only a short id: look it up in a list of your own.
  pet: { kind: ['none', 'mutt', 'fluffy', 'cat', 'rabbit', 'snake', 'lizard', 'parrot', 'fish'], color: 'id', seed: [0, 9999], act: ['here', 'happy', 'love', 'ball'], x: [-1e4, 1e4], z: [-1e4, 1e4], rate: 4 },
  // The next three belong to coop.js.
  pigeon: { id: [0, 99] },
  cafe: { op: ['join', 'leave', 'hold', 'give', 'num', 'ok', 'bag'], order: [0, 9999], item: 'id', item2: 'id', n: [0, 9999], rate: 8 },
  race: { op: ['ready', 'cancel', 'finish'], course: [0, 15], ms: [0, 36e5] },
  homework: { game: 'id', op: ['start', 'progress', 'done'], score: [0, 1e6] },
  visit: { op: ['knock', 'enter', 'leave'], home: 'id' },
  ball: { x: [-1e4, 1e4], y: [-200, 2000], z: [-1e4, 1e4], vx: [-60, 60], vy: [-60, 60], vz: [-60, 60], rate: 15 },
};

const ID = /^[A-Za-z0-9_:.-]{1,32}$/;
const PLACE = /^[a-z0-9_]{1,24}$/;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const isId = v => typeof v === 'string' && ID.test(v) && !BAD_KEYS.has(v);
export const isPlace = v => typeof v === 'string' && PLACE.test(v);
export const isNum = (v, lo = -Infinity, hi = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
export const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const isPlain = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/** A clean copy of a JSON value: numbers, booleans, null, short ids, and small lists and
 *  objects of those. Returns undefined if anything else is inside. Free text never passes. */
export function cleanJSON(v, depth = 0, budget = { n: 600 }) {
  if (--budget.n < 0) return undefined;
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string') return v === '' || isId(v) ? v : undefined;
  if (typeof v !== 'object' || depth >= 7) return undefined;
  if (Array.isArray(v)) {
    if (v.length > 200) return undefined;
    const out = [];
    for (const item of v) {
      const c = cleanJSON(item, depth + 1, budget);
      if (c === undefined) return undefined;
      out.push(c);
    }
    return out;
  }
  const out = {};
  const keys = Object.keys(v);
  if (keys.length > 100) return undefined;
  for (const k of keys) {
    if (!isId(k)) return undefined;
    const c = cleanJSON(v[k], depth + 1, budget);
    if (c === undefined) return undefined;
    out[k] = c;
  }
  return out;
}

/** Keeps only the fields the shape names. Returns null if the event is unknown or wrong. */
export function checkEvent(events, type, data) {
  if (typeof type !== 'string' || !Object.hasOwn(events, type)) return null;
  const shape = events[type];
  if (data === undefined || data === null) data = {};
  if (!isPlain(data)) return null;
  const out = {};
  for (const key of Object.keys(shape)) {
    if (key === 'rate') continue;
    const rule = shape[key];
    if (!Object.hasOwn(data, key)) {
      if (key === 'op' || key === 'kind') return null;
      continue;
    }
    const v = data[key];
    let ok;
    if (rule === 'id') ok = isId(v);
    else if (rule === 'bool') ok = typeof v === 'boolean';
    else if (Array.isArray(rule) && typeof rule[0] === 'string') ok = rule.includes(v);
    else if (Array.isArray(rule)) ok = isNum(v, rule[0], rule[1]);
    if (!ok) return null;
    out[key] = v;
  }
  return out;
}

/** Takes {skin, hair, hairColor, color, hat, wear} or the same numbers in a list. wear = clothes from
 *  the shop as five numbers in a text such as '1.10.0.20.23' (see js/wear.js), or '' for none. */
export function cleanLook(v) {
  if (!Array.isArray(v) && !isPlain(v)) return null;
  const list = Array.isArray(v) ? v : LOOK_KEYS.map(k => v[k] ?? 0), n = LOOK_KEYS.length;
  if (list.length !== n && list.length !== n + WEAR) return null;
  const wear = Array.isArray(v) ? list.slice(n) : typeof v.wear === 'string' && v.wear.length < 16 && v.wear ? v.wear.split('.').map(Number) : [];
  if (wear.length && wear.length !== WEAR || !wear.every(w => isInt(w, 0, 99))) return null;
  const out = { wear: wear.some(Boolean) ? wear.join('.') : '' };
  for (const [i, k] of LOOK_KEYS.entries()) { if (!isInt(list[i], 0, LOOK[k].length - 1)) return null; out[k] = list[i]; }
  return out;
}
export const lookList = look => [...LOOK_KEYS.map(k => look[k]), ...(look.wear ? look.wear.split('.').map(Number) : [])];

/** Allows `rate` messages per second with short bursts. */
export class Bucket {
  constructor(rate, burst = rate * 2) { this.rate = rate; this.burst = burst; this.level = burst; this.at = 0; }
  take(now, n = 1) {
    this.level = Math.min(this.burst, this.level + Math.max(0, now - this.at) * this.rate / 1000);
    this.at = now;
    if (this.level < n) return false;
    this.level -= n;
    return true;
  }
}

// ---- bytes ------------------------------------------------------------------------------
// The first byte says what follows: 1 = movement, 2 = JSON, 3 = movement passed on by the
// host for a player we have no direct connection to, 4 and 5 = clock question and answer.

export const KIND = { MOVE: 1, JSON: 2, RELAY: 3, PING: 4, PONG: 5 };
const HEAD = 34;
const TAU = Math.PI * 2;
const i16 = v => Math.max(-32767, Math.min(32767, Math.round(v)));
const at = (list, v) => { const i = typeof v === 'number' ? v : list.indexOf(v ?? list[0]); return i >= 0 && i < list.length ? i | 0 : 0; };

/** About 38 bytes: position, speed, direction, animation, look, what they carry, place. */
export function packMove(s, seq, t) {
  const place = isPlace(s.place) ? s.place : 'city';
  const u8 = new Uint8Array(HEAD + place.length), d = new DataView(u8.buffer);
  u8[0] = KIND.MOVE;
  d.setUint16(1, seq & 0xffff, true);
  d.setUint32(3, Math.round(t) >>> 0, true);
  d.setFloat32(7, s.x, true); d.setFloat32(11, s.y, true); d.setFloat32(15, s.z, true);
  d.setInt16(19, i16(s.vx * 100), true); d.setInt16(21, i16(s.vy * 100), true); d.setInt16(23, i16(s.vz * 100), true);
  d.setUint16(25, Math.round((((s.ry % TAU) + TAU) % TAU) / TAU * 65535), true);
  u8[27] = at(ANIMS, s.anim);
  u8[28] = at(COLORS, s.color) << 4 | at(HATS, s.hat);
  u8[29] = at(CARRY, s.carry);
  u8[30] = (s.away ? 1 : 0) | (s.jump & 3) << 1;
  u8[31] = place.length;
  u8[32] = at(SKINS, s.skin) << 4 | at(HAIRS, s.hair);
  u8[33] = at(HAIR_COLORS, s.hairColor);
  for (let i = 0; i < place.length; i++) u8[HEAD + i] = place.charCodeAt(i);
  return u8;
}

/** Returns a checked movement sample, or null. */
export function unpackMove(u8) {
  if (!(u8 instanceof Uint8Array) || u8.length < HEAD + 1 || u8.length > HEAD + 24) return null;
  if (u8[0] !== KIND.MOVE || u8[31] !== u8.length - HEAD) return null;
  const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const x = d.getFloat32(7, true), y = d.getFloat32(11, true), z = d.getFloat32(15, true);
  if (!isNum(x, -LIMITS.pos, LIMITS.pos) || !isNum(z, -LIMITS.pos, LIMITS.pos) || !isNum(y, LIMITS.yMin, LIMITS.yMax)) return null;
  const anim = u8[27], color = u8[28] >> 4, hat = u8[28] & 15, carry = u8[29], skin = u8[32] >> 4, hair = u8[32] & 15, hairColor = u8[33];
  if (anim >= ANIMS.length || color >= COLORS.length || hat >= HATS.length || carry >= CARRY.length || skin >= SKINS.length || hair >= HAIRS.length || hairColor >= HAIR_COLORS.length || u8[30] > 7) return null;
  let place = '';
  for (let i = HEAD; i < u8.length; i++) place += String.fromCharCode(u8[i]);
  if (!isPlace(place)) return null;
  return {
    seq: d.getUint16(1, true), t: d.getUint32(3, true), x, y, z,
    vx: d.getInt16(19, true) / 100, vy: d.getInt16(21, true) / 100, vz: d.getInt16(23, true) / 100,
    ry: d.getUint16(25, true) / 65535 * TAU,
    anim, skin, hair, hairColor, color, hat, carry, away: !!(u8[30] & 1), jump: u8[30] >> 1, place,
  };
}

const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });

export function packJSON(obj) {
  const body = enc.encode(JSON.stringify(obj)), u8 = new Uint8Array(body.length + 1);
  u8[0] = KIND.JSON; u8.set(body, 1);
  return u8;
}

/** Returns a clean plain object, or null. */
export function unpackJSON(u8) {
  if (!(u8 instanceof Uint8Array) || u8.length < 3 || u8.length > LIMITS.safeBytes || u8[0] !== KIND.JSON) return null;
  try {
    const v = cleanJSON(JSON.parse(dec.decode(u8.subarray(1))));
    return isPlain(v) ? v : null;
  } catch { return null; }
}

export function packClock(kind, ...times) {
  const u8 = new Uint8Array(1 + 8 * times.length), d = new DataView(u8.buffer);
  u8[0] = kind;
  times.forEach((t, i) => d.setFloat64(1 + 8 * i, t, true));
  return u8;
}

export function unpackClock(u8) {
  const n = u8[0] === KIND.PING ? 1 : u8[0] === KIND.PONG ? 2 : 0;
  if (!n || u8.length !== 1 + 8 * n) return null;
  const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = [];
  for (let i = 0; i < n; i++) {
    const t = d.getFloat64(1 + 8 * i, true);
    if (!isNum(t, 0, 1e13)) return null;
    out.push(t);
  }
  return out;
}

// ---- smoothing --------------------------------------------------------------------------

export const DELAY = 120;            // show others this many ms behind their latest message
const KEEP = 40, COAST = 220;        // samples kept, and ms to keep gliding without news

/** Turns movement samples that arrive late, twice, out of order or not at all into smooth
 *  motion. Shows the player DELAY ms in the past, curves between samples using their speed,
 *  glides on briefly if messages are missing, and blends out any correction. */
export class Smoother {
  constructor() { this.s = []; this.offset = null; this.recent = []; this.err = [0, 0, 0]; this.errAt = 0; this.lastRecv = 0; }

  /** @param m a sample from unpackMove  @param now local clock in ms */
  add(m, now) {
    const s = this.s, last = s[s.length - 1];
    if (last && Math.abs(m.t - last.t) > 60000) { s.length = 0; this.offset = null; this.recent.length = 0; }
    if (s.some(o => o.t === m.t)) return false;
    // The fastest message of the last 10 s tells us the difference between the two clocks.
    const lag = now - m.t;
    this.recent.push([now, lag]);
    while (this.recent.length > 1 && (now - this.recent[0][0] > 10000 || this.recent.length > 200)) this.recent.shift();
    let best = Infinity;
    for (const r of this.recent) if (r[1] < best) best = r[1];
    const before = this.offset === null ? null : this.at(now);
    if (this.offset === null || Math.abs(best - this.offset) > 400) this.offset = best;
    else this.offset += (best - this.offset) * (best < this.offset ? 0.3 : 0.05);

    let i = s.length;
    while (i > 0 && s[i - 1].t > m.t) i--;
    s.splice(i, 0, m);
    while (s.length > KEEP) s.shift();
    this.lastRecv = now;

    if (before) {          // keep the picture where it was, then let the difference fade
      const after = this.at(now, true);
      const e = [before.x - after.x, before.y - after.y, before.z - after.z];
      if (before.place !== after.place || Math.hypot(...e) > 4) this.err = [0, 0, 0];
      else this.err = e;
      this.errAt = now;
    }
    return true;
  }

  at(now, raw = false) {
    const s = this.s;
    if (!s.length) return null;
    const t = now - this.offset - DELAY;
    let i = s.length - 1;
    while (i > 0 && s[i].t > t) i--;
    const a = s[i], b = s[i + 1];
    let x = a.x, y = a.y, z = a.z, ry = a.ry, from = a;
    let vx = a.vx, vy = a.vy, vz = a.vz;
    if (t > a.t && b) {
      const h = (b.t - a.t) / 1000, u = (t - a.t) / (b.t - a.t);
      if (a.jump !== b.jump || a.place !== b.place) { from = a; }          // teleported: do not slide across the city
      else {
        const u2 = u * u, u3 = u2 * u;
        const h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2;
        const curve = (p, q, vp, vq) => h1 * p + h2 * h * vp + h3 * q + h4 * h * vq;
        if (h < 1) { x = curve(a.x, b.x, a.vx, b.vx); y = curve(a.y, b.y, a.vy, b.vy); z = curve(a.z, b.z, a.vz, b.vz); }
        else { x += (b.x - a.x) * u; y += (b.y - a.y) * u; z += (b.z - a.z) * u; }
        let dr = (b.ry - a.ry) % TAU;
        if (dr > Math.PI) dr -= TAU; else if (dr < -Math.PI) dr += TAU;
        ry = a.ry + dr * u;
        vx += (b.vx - a.vx) * u; vy += (b.vy - a.vy) * u; vz += (b.vz - a.vz) * u;
      }
    } else if (t > a.t && !b) {
      // No newer news: glide on at full speed for COAST ms, then slow to a stop.
      const dt = (t - a.t) / 1000, full = COAST / 1000, tail = 0.12;
      const g = dt <= full ? dt : full + tail * (1 - Math.exp(-(dt - full) / tail));
      x += a.vx * g; y += a.vy * Math.min(g, 0.08); z += a.vz * g;   // little up or down, so nobody sinks into the floor
      if (dt > full) { const k = Math.exp(-(dt - full) / tail); vx *= k; vy *= k; vz *= k; }
    }
    if (!raw) {
      const k = Math.exp(-(now - this.errAt) / 90);
      x += this.err[0] * k; y += this.err[1] * k; z += this.err[2] * k;
    }
    return {
      x, y, z, ry, speed: Math.hypot(vx, vz), anim: ANIMS[from.anim], skin: from.skin, hair: from.hair, hairColor: from.hairColor, color: from.color, hat: from.hat,
      carry: CARRY[from.carry], place: from.place, away: from.away,
    };
  }
}
