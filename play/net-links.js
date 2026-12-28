// Day One multiplayer: ways to reach other browsers.
//
// The game logic in net.js only knows "links". A link is an open line to one other player:
//   { id, send(bytes), fast(bytes), close(), onData(bytes, isFast), onClose() }
// send() arrives, in order. fast() may get lost or arrive out of order.
//
// Two transports make links:
//   openBroadcast  two tabs of one browser, and the tests. No internet.
//   openTrystero   real players, browser to browser (WebRTC). Public relays introduce them.
// Doors carry the few small messages of the picture code, before there is a link.

import { LIMITS } from './net-wire.js';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const toB64 = u8 => {
  let out = '';
  for (let i = 0; i < u8.length; i += 3) {
    const n = u8[i] << 16 | (u8[i + 1] ?? 0) << 8 | (u8[i + 2] ?? 0);
    out += B64[n >> 18] + B64[n >> 12 & 63] + (i + 1 < u8.length ? B64[n >> 6 & 63] : '') + (i + 2 < u8.length ? B64[n & 63] : '');
  }
  return out;
};
export const fromB64 = s => {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) return null;
  const out = new Uint8Array(s.length * 3 >> 2);
  let n = 0, bits = 0, k = 0;
  for (const c of s) { n = n << 6 | B64.indexOf(c); bits += 6; if (bits >= 8) { bits -= 8; out[k++] = n >> bits & 255; n &= (1 << bits) - 1; } }
  return out;
};
export const randomId = (bytes = 16) => toB64(crypto.getRandomValues(new Uint8Array(bytes)));
const hex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (...parts) => {
  const all = parts.map(p => typeof p === 'string' ? new TextEncoder().encode(p) : p);
  const buf = new Uint8Array(all.reduce((n, p) => n + p.length + 4, 0));
  let k = 0;
  for (const p of all) { new DataView(buf.buffer).setUint32(k, p.length); buf.set(p, k + 4); k += p.length + 4; }
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
};

/** Test helper: loses, delays and jitters messages the way a bad connection does. */
function spoil(link, sim) {
  if (!sim) return link;
  const wait = () => (sim.delay || 0) + Math.random() * (sim.jitter || 0);
  const rawFast = link.fast.bind(link), rawSend = link.send.bind(link);
  let order = Promise.resolve();
  link.fast = b => { if (Math.random() >= (sim.loss || 0)) setTimeout(() => rawFast(b), wait()); };
  link.send = b => { const w = new Promise(r => setTimeout(r, wait())); order = order.then(() => w).then(() => rawSend(b)); };
  return link;
}

// ---- tabs of one browser ------------------------------------------------------------------

export async function openBroadcast({ secret, id, onLink, sim }) {
  const ch = new BroadcastChannel('dayone:' + hex(await sha256('room', secret)).slice(0, 32));
  const links = new Map(), seen = new Map();
  let closed = false;
  const post = (to, k, b) => { if (!closed) ch.postMessage({ from: id, to, k, b }); };
  const drop = (pid, tell) => {
    const l = links.get(pid);
    if (!l) return;
    links.delete(pid); seen.delete(pid);
    if (tell) post(pid, 'bye');
    l.onClose?.();
  };
  const open = pid => {
    if (links.has(pid)) return;
    const link = { id: pid, via: 'tab', send: b => post(pid, 'safe', b), fast: b => post(pid, 'fast', b), close: () => drop(pid, true), onData: null, onClose: null };
    links.set(pid, link); seen.set(pid, performance.now());
    onLink(spoil(link, sim));
  };
  ch.onmessage = ({ data: m }) => {
    if (!m || typeof m !== 'object' || typeof m.from !== 'string' || m.from === id || m.from.length > 64) return;
    if (m.to !== null && m.to !== id) return;
    if (m.k === 'hi') { post(m.from, 'yo'); open(m.from); }
    else if (m.k === 'yo') open(m.from);
    else if (m.k !== 'bye' && !links.has(m.from)) post(m.from, 'hi');      // they still think we are connected: start again
    if (links.has(m.from)) seen.set(m.from, performance.now());
    if (m.k === 'bye') drop(m.from, false);
    else if (m.k === 'safe' || m.k === 'fast') links.get(m.from)?.onData?.(m.b, m.k === 'fast');
  };
  post(null, 'hi');
  let last = performance.now();
  const timer = setInterval(() => {
    const now = performance.now(), slept = now - last > 5000;
    last = now;
    post(null, links.size ? 'beat' : 'hi');
    for (const [pid, t] of seen) if (slept) seen.set(pid, now); else if (now - t > 9000) drop(pid, false);
  }, 1500);
  return {
    kind: 'tab',
    close() {
      if (closed) return;
      for (const pid of [...links.keys()]) drop(pid, true);
      clearInterval(timer); closed = true; ch.close();
    },
  };
}

// ---- real players -------------------------------------------------------------------------

let lib;
export const loadLibrary = () => lib ??= import('./vendor/trystero.js').catch(e => { lib = undefined; throw e; });

const APP = 'day-one-game/city/v1';
// Six public Nostr relays run by different people. On 28 December 2026 each one's info page
// said: no login, no payment, no write limits.
export const RELAYS = ['wss://relay.primal.net', 'wss://relay.nostr.net', 'wss://relay.nostr.com', 'wss://nostr.azzamo.net', 'wss://nostrelay.circum.space', 'wss://yabu.me'];
export const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];

/** network: 'nostr' or 'torrent'. identity: from createUserIdentity(), so that a player has the
 *  same id on both networks. Trystero checks that id against the encrypted connection itself,
 *  so nobody can pretend to be another player. */
// The library can only join a room again once it has finished leaving it.
const leaving = new Map();             // network + secret -> promise

export async function openTrystero({ network, secret, identity, onLink, onTrouble, relays, iceServers = STUN, relayOnly = false, sim }) {
  const L = await loadLibrary();
  const join = network === 'torrent' ? L.joinTorrent : L.joinNostr;
  const urls = relays ?? (network === 'nostr' ? RELAYS : undefined);
  const key = network + secret, soon = () => Promise.race([leaving.get(key), new Promise(r => setTimeout(r, 4000))]);
  while (leaving.has(key)) { const was = leaving.get(key); await soon(); if (leaving.get(key) === was) leaving.delete(key); }
  const room = join({
    appId: APP, identity,
    relayConfig: { ...(urls ? { urls } : {}), warnOnRelayFailure: false },
    rtcConfig: { iceServers, ...(relayOnly ? { iceTransportPolicy: 'relay' } : {}) },
    maxReceiveBytes: 65536,           // we never send files, so refuse them
  }, secret);
  let closed = false;
  const lines = new Map(), ready = new Set();
  const up = room.makeAction('up');

  // Trystero opens the encrypted connection. On top of it we open two channels of our own:
  // a fast one that never waits for a lost message, and one that keeps everything in order.
  const start = ({ peerId, userId }) => {
    if (closed || lines.has(peerId)) return;
    const pc = room.getPeers()[peerId]?.connection;
    if (!pc) return;
    let fast, safe;
    try {
      fast = pc.createDataChannel('fast', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 });
      safe = pc.createDataChannel('safe', { negotiated: true, id: 101 });
    } catch (e) { onTrouble?.('channel', e); return; }
    fast.binaryType = safe.binaryType = 'arraybuffer';
    const line = { fast, safe, link: null, over: false };
    lines.set(peerId, line);
    line.end = () => {
      if (line.over) return;
      line.over = true; lines.delete(peerId); ready.delete(peerId);
      try { fast.close(); safe.close(); } catch { /* already closed */ }
      line.link?.onClose?.();
    };
    const link = {
      id: userId, via: network, onData: null, onClose: null,
      // A full queue means the other side stopped reading. Movement is dropped, not piled up.
      fast(b) { if (fast.readyState === 'open' && fast.bufferedAmount < 4096) try { fast.send(b); } catch { /* closing */ } },
      send(b) {
        if (safe.readyState !== 'open') return;
        if (safe.bufferedAmount > 1 << 20) return link.close();
        try { safe.send(b); } catch { /* closing */ }
      },
      close() { line.end(); try { pc.close(); } catch { /* already closed */ } },
    };
    const take = (e, isFast) => {
      if (!(e.data instanceof ArrayBuffer)) return;           // text or files: not ours
      if (e.data.byteLength > (isFast ? LIMITS.fastBytes : LIMITS.safeBytes)) return;
      link.onData?.(new Uint8Array(e.data), isFast);
    };
    fast.onmessage = e => take(e, true);
    safe.onmessage = e => take(e, false);
    safe.onclose = line.end;
    line.check = () => {
      if (line.link || line.over || safe.readyState !== 'open' || !ready.has(peerId)) return;
      line.link = link;
      onLink(spoil(link, sim));
    };
    const greet = () => { up.send(1, { target: peerId }).catch(() => {}); line.check(); };
    if (safe.readyState === 'open') greet(); else safe.onopen = greet;
  };
  up.onMessage((_, { peerId }) => { if (ready.size < 32) ready.add(peerId); lines.get(peerId)?.check(); });
  room.onPeerLeave(({ peerId }) => { lines.get(peerId)?.end(); ready.delete(peerId); });
  room.onError(e => onTrouble?.(String(e.code)));
  room.onPeerJoin(start, { replay: true });
  try { await room.ready; } catch (e) { closed = true; leaving.set(key, room.leave().catch(() => {})); throw e; }
  return {
    kind: network, room,
    close() {
      if (closed) return Promise.resolve();
      closed = true;
      for (const l of [...lines.values()]) l.end();
      const gone = room.leave().catch(() => {});
      leaving.set(key, gone);
      return gone;
    },
  };
}

/** Can this page reach other players at all? Some places that show the game block it, for example
 *  the private preview on claude.ai. Asks nobody on the internet: the address does not exist. */
export function canConnect() {
  if (typeof RTCPeerConnection !== 'function' || typeof WebSocket !== 'function' || !globalThis.isSecureContext || !crypto?.subtle) return Promise.resolve(false);
  if (/(^|\.)(claude\.ai|claudeusercontent\.com)$/.test(location.hostname)) return Promise.resolve(false);
  return new Promise(done => {
    const end = ok => { removeEventListener('securitypolicyviolation', bad, true); clearTimeout(t); done(ok); };
    const bad = e => { if (/invalid/.test(e.blockedURI)) end(false); };
    const t = setTimeout(end, 250, true);
    addEventListener('securitypolicyviolation', bad, true);
    try { new RTCPeerConnection().close(); new WebSocket('wss://dayone.invalid/').onerror = () => {}; } catch { end(false); }
  });
}

// ---- doors: small messages by topic, before there is a link -------------------------------

export async function openBroadcastDoor({ topic, onMessage }) {
  const ch = new BroadcastChannel('dayone-door:' + topic);
  ch.onmessage = e => { if (typeof e.data === 'string' && e.data.length < 2000) onMessage(e.data); };
  return { reachable: () => 1, publish: s => ch.postMessage(s), close: () => ch.close() };
}

/** Speaks just enough Nostr to publish and read short-lived messages on one topic. */
export async function openNostrDoor({ topic, onMessage, relays = RELAYS }) {
  const L = await loadLibrary();
  const signer = L.createSigner(), kind = L.topicToKind(topic), seen = new Set();
  let closed = false, latest = null;
  const socks = relays.map(url => {
    const s = { url, ws: null, tries: 0, timer: 0 };
    const connect = () => {
      if (closed) return;
      try { s.ws = new WebSocket(url); } catch { return; }
      s.ws.onopen = () => { s.tries = 0; s.ws.send(JSON.stringify(['REQ', 'door', { kinds: [kind], '#x': [topic], since: Math.floor(Date.now() / 1000) - 60 }])); if (latest) s.ws.send(latest); };
      s.ws.onmessage = e => {
        if (typeof e.data !== 'string' || e.data.length > 6000) return;
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (!Array.isArray(m) || m[0] !== 'EVENT' || !m[2] || typeof m[2].content !== 'string' || typeof m[2].id !== 'string') return;
        if (seen.has(m[2].id) || m[2].pubkey === signer.pubkey || m[2].content.length > 2000) return;
        seen.add(m[2].id);
        if (seen.size > 500) seen.delete(seen.values().next().value);
        onMessage(m[2].content);
      };
      s.ws.onclose = () => { if (!closed && s.tries < 6) s.timer = setTimeout(connect, 1000 * 2 ** s.tries++); };
      s.ws.onerror = () => {};
    };
    connect();
    return s;
  });
  return {
    reachable: () => socks.filter(s => s.ws?.readyState === 1).length,
    async publish(text) {
      const event = latest = await L.createEvent(topic, text, signer);
      for (const s of socks) if (s.ws?.readyState === 1) s.ws.send(event);
    },
    close() { closed = true; for (const s of socks) { clearTimeout(s.timer); try { s.ws?.close(); } catch { /* fine */ } } },
  };
}

// ---- the picture code ---------------------------------------------------------------------
//
// Six pictures out of 16 are 24 bits: too few to be a password that can be attacked at leisure.
// So the first three only say which door to knock on, and the last three are used in SPAKE2
// (RFC 9382), a method where both sides prove they know a short code without showing it.
// Someone listening on the relays learns nothing to test guesses against. Each wrong try needs
// a live answer from the host, and after MAX_WRONG wrong tries the code is thrown away.
// Only after the host says yes does the room secret go out, encrypted with the agreed key.

const MAX_WRONG = 5;
const ORDER = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const toBig = u8 => BigInt('0x' + hex(u8));
const fromHexStr = s => Uint8Array.from(s.match(/../g), h => parseInt(h, 16));
export const doorTopic = async code => hex(await sha256('dayone-door-v1', new Uint8Array(code.slice(0, 3))));

let fixed;
async function curve() {
  const { Point } = await loadLibrary();
  if (!fixed) {
    // Two points nobody knows a shortcut between, found by hashing a fixed label.
    const find = async label => {
      for (let i = 0; ; i++) {
        const x = await sha256('dayone-spake2', label, String(i));
        try { return Point.fromBytes(Uint8Array.from([2, ...x])); } catch { /* not on the curve, next */ }
      }
    };
    fixed = { Point, M: await find('M'), N: await find('N') };
  }
  return fixed;
}
const scalar = async (...parts) => {
  const n = toBig(new Uint8Array([...await sha256('a', ...parts), ...await sha256('b', ...parts)])) % ORDER;
  return n || 1n;
};
const freshScalar = () => toBig(crypto.getRandomValues(new Uint8Array(48))) % (ORDER - 1n) + 1n;

/** One side of the exchange. asGuest: true for the player who knocks. */
export async function spake(code, topic, asGuest) {
  const { Point, M, N } = await curve();
  const w = await scalar('dayone-code', topic, new Uint8Array(code.slice(3)));
  const secret = freshScalar();
  const [mine, theirs] = asGuest ? [M, N] : [N, M];
  const pub = Point.BASE.multiply(secret).add(mine.multiply(w)).toBytes();
  return {
    pub: toB64(pub),
    async finish(theirPub) {
      const raw = fromB64(theirPub);
      if (!raw || raw.length !== 33) return null;
      let K;
      try { K = Point.fromBytes(raw).add(theirs.multiply(w).negate()).multiply(secret).toBytes(); } catch { return null; }
      const [a, b] = asGuest ? [pub, raw] : [raw, pub];
      const wBytes = fromHexStr(w.toString(16).padStart(64, '0'));
      const key = async dir => crypto.subtle.importKey('raw', await sha256('dayone-key', dir, topic, a, b, K, wBytes), 'AES-GCM', false, ['encrypt', 'decrypt']);
      return { guest: await key('guest'), host: await key('host') };
    },
  };
}
export async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
  return toB64(new Uint8Array([...iv, ...ct]));
}
export async function unseal(key, text) {
  const raw = fromB64(text);
  if (!raw || raw.length < 29) return null;
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.subarray(0, 12) }, key, raw.subarray(12)))); } catch { return null; }
}

const isSid = s => typeof s === 'string' && /^[A-Za-z0-9_-]{22}$/.test(s);
const parse = text => { try { const m = JSON.parse(text); return m && typeof m === 'object' && isSid(m.s) ? m : null; } catch { return null; } };

/** Host side. onKnock(id, details) is called for people who proved the code. Answer with
 *  answer(id, {yes, ...}). onWorn() is called when the code must be replaced. */
export async function hostDoor({ openDoor, code, onKnock, onWorn }) {
  const topic = await doorTopic(code), visits = new Map();
  let wrong = 0, over = false, door = null;
  const say = (v, m) => { v.last = JSON.stringify(m); v.lastAt = performance.now(); door.publish(v.last); };
  const handle = async text => {
    const m = parse(text);
    if (!m || over) return;
    let v = visits.get(m.s);
    if (m.k === 1) {
      if (v) { if (v.last && performance.now() - v.lastAt > 1500) { v.lastAt = performance.now(); door.publish(v.last); } return; }   // our answer got lost: say it again
      if (visits.size >= 40) return onWorn();                      // someone is hammering on the door
      v = { step: 1, last: null, lastAt: 0, keys: null, pub: '' }; visits.set(m.s, v);
      const side = await spake(code, topic, false);
      v.pub = side.pub;
      v.keys = await side.finish(m.a);
      if (v.keys) say(v, { k: 2, s: m.s, b: side.pub });
    } else if (m.k === 3 && v?.step === 1 && v.keys && m.h === v.pub && typeof m.box === 'string') {
      const d = await unseal(v.keys.guest, m.box);
      if (v.step !== 1) return;
      if (!d) { v.step = 9; say(v, { k: 9, s: m.s, h: v.pub }); if (++wrong >= MAX_WRONG) onWorn(); return; }
      v.step = 2;
      say(v, { k: 4, s: m.s, h: v.pub, box: await seal(v.keys.host, { wait: 1 }) });
      onKnock(m.s, d);
    }
  };
  door = await openDoor({ topic, onMessage: t => { handle(t).catch(() => {}); } });
  return {
    reachable: () => door.reachable(),
    async answer(sid, reply) {
      const v = visits.get(sid);
      if (!v || v.step !== 2) return;
      v.step = 3;
      const m = { k: 5, s: sid, h: v.pub, box: await seal(v.keys.host, reply) };
      say(v, m);
      for (const t of [250, 700, 2500, 6000]) setTimeout(() => door.publish(v.last), t);
    },
    // Stops new visitors at once. People already waiting can still get their answer.
    close(now) { over = true; setTimeout(() => door.close(), now ? 1000 : 130000); },
  };
}

/** Guest side. Resolves to the host's answer, or {fail: 'nobody' | 'wrong' | 'blocked' | 'timeout' | 'stopped'}. */
export async function knock({ openDoor, code, details, onWaiting, signal, patience = 12000, answerTime = 120000 }) {
  const topic = await doorTopic(code), sid = randomId(16), side = await spake(code, topic, true);
  const hello = JSON.stringify({ k: 1, s: sid, a: side.pub });
  // Two hosts can have the same first three pictures. Each one that answers gets its own try.
  const hosts = new Map();
  let waiting = false, door = null, finish;
  const result = new Promise(r => { finish = r; });
  const handle = async text => {
    const m = parse(text);
    if (!m || m.s !== sid) return;
    if (m.k === 2 && typeof m.b === 'string' && !hosts.has(m.b) && hosts.size < 4) {
      const h = { keys: null, sent: '', wrong: false };
      hosts.set(m.b, h);
      h.keys = await side.finish(m.b);
      if (!h.keys) { hosts.delete(m.b); return; }
      h.sent = JSON.stringify({ k: 3, s: sid, h: m.b, box: await seal(h.keys.guest, details) });
      door.publish(h.sent);
      return;
    }
    const h = hosts.get(m.h);
    if (!h?.keys) return;
    if (m.k === 9 && !waiting) {
      h.wrong = true;
      setTimeout(() => { if (!waiting && [...hosts.values()].every(o => o.wrong)) finish({ fail: 'wrong' }); }, 900);
    } else if ((m.k === 4 || m.k === 5) && typeof m.box === 'string') {
      const d = await unseal(h.keys.host, m.box);
      if (!d) return;
      if (m.k === 4) { if (!waiting) { waiting = true; onWaiting?.(); } } else finish(d);
    }
  };
  door = await openDoor({ topic, onMessage: t => { handle(t).catch(() => {}); } });
  door.publish(hello);
  const again = setInterval(() => {
    door.publish(hello);              // also makes the host repeat an answer that got lost
    if (!waiting) for (const h of hosts.values()) if (h.sent && !h.wrong) door.publish(h.sent);
  }, 1800);
  const early = setTimeout(() => { if (!hosts.size) finish({ fail: door.reachable() ? 'nobody' : 'blocked' }); }, patience);
  const late = setTimeout(() => finish({ fail: 'timeout' }), answerTime);
  signal?.addEventListener('abort', () => finish({ fail: 'stopped' }), { once: true });
  const out = await result;
  clearInterval(again); clearTimeout(early); clearTimeout(late);
  setTimeout(() => door.close(), 100);
  return out;
}
