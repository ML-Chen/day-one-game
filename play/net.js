// Day One multiplayer. Up to 4 players share one city, browser to browser, with no game server.
//
//   const net = createNet({onState, onEvent, onPeers});
//   net.setLocal({x,y,z,ry,anim,carry,place})              every frame (the look comes from the lobby)
//   net.peers()                                           every frame, already smoothed
//   net.send(type, data, {to})                            shared events (shapes in net-wire.js)
//   net.shared, net.setShared(key, value)                 small state owned by the host
//   net.isHost, net.now(), net.status, net.selfId, net.slot, net.leave()
//
// With nobody else around, all of this still works and does nothing, so the game can always
// call it. How it works, in plain words: docs/multiplayer.md
//
// Every player has a direct line to every other player (a "full mesh": at most 6 lines for 4
// people). One player is the host. The host decides who is in, and owns the shared state.
// Movement goes straight between players, so nothing breaks when the host leaves: the others
// already have lines to each other and a copy of the state, and pick a new host. If two
// guests cannot reach each other directly, the host passes their messages on.

import {
  PROTOCOL, MAX_PLAYERS, ANIMS, CARRY, HATS, COLORS, HAIRS, SKINS, HAIR_COLORS, LOOK, EVENTS, LIMITS, KIND, Bucket, Smoother, isId, isInt, isNum,
  cleanJSON, checkEvent, cleanLook, lookList, packMove, unpackMove, packJSON, unpackJSON, packClock, unpackClock,
} from './net-wire.js';
import { openBroadcast, openBroadcastDoor, openNostrDoor, openTrystero, loadLibrary, canConnect, hostDoor, knock, randomId, STUN } from './net-links.js';

export { ANIMS, CARRY, HATS, COLORS, HAIRS, SKINS, HAIR_COLORS, LOOK, EVENTS, MAX_PLAYERS };
export { EMOTES } from './net-wire.js';

export const SETTINGS = {
  // Address of a small script that returns {"iceServers":[...]} with short-lived passwords for
  // a TURN relay. Empty = no relay, players connect directly. See docs/multiplayer.md.
  relayUrl: '',
};

const SEND_MS = 80;                  // 12.5 updates a second while moving
const IDLE_MS = 500;                 // 2 a second while standing still
const BEAT_MS = 1000;                // "I am here" message
const HOST_SILENT_MS = 5000;         // after this long without a word, the host counts as gone
const LINE_GRACE_MS = 12000;         // a dropped line keeps its place in the city this long
const SILENT_MS = 60000;             // a sleeping phone keeps its place this long
const QUIET_MS = 8000;               // ... but after this long, a newcomer may have the place if the city is full
const CODE_MS = 10 * 60 * 1000;      // a picture code lives 10 minutes
const SHARED_TOTAL = 12000;
const SECRET = /^[A-Za-z0-9_-]{22}$/;
const SESSION = 'dayone-city';

const mono = () => performance.now();
const localClock = () => performance.timeOrigin + performance.now();
const frozen = o => { if (o && typeof o === 'object') { Object.values(o).forEach(frozen); Object.freeze(o); } return o; };
const safely = (fn, ...a) => { try { return fn?.(...a); } catch (e) { console.error('Day One: a game callback failed', e); } };
const store = {
  get() { try { return JSON.parse(sessionStorage.getItem(SESSION)); } catch { return null; } },
  set(v) { try { v ? sessionStorage.setItem(SESSION, JSON.stringify(v)) : sessionStorage.removeItem(SESSION); } catch { /* private mode */ } },
};

export function createNet({ onState, onEvent, onPeers, events = {}, config = {} } = {}) {
  const shapes = { ...EVENTS, ...events };
  const byUrl = typeof location !== 'undefined' && new URLSearchParams(location.search).get('net');
  const local = (config.transport ?? (byUrl === 'local' ? 'tab' : 'auto')) === 'tab';
  const ears = new Map();
  const emit = (type, data) => { for (const fn of ears.get(type) ?? []) safely(fn, data); };

  let status = 'alone', reason = '', joined = false;
  let look = cleanLook({});
  let myId = randomId(16), mySlot = 0, secret = null, ticket = '', identity = null;
  let transports = [], run = 0, startedAt = 0, troubles = new Set(), resuming = false;
  let epoch = 0, hostId = null, nextOrder = 1, locked = false, relayOnly = false;
  let shared = Object.freeze({}), rev = 0;
  const lines = new Map();           // id -> line: everyone we have a connection to, member or not
  const roster = new Map();          // id -> {slot, order}: members, decided by the host
  const actors = new Map();          // id -> {smooth, view, buckets}
  const downAt = new Map();          // id -> when we last lost the line to them
  const sleepers = new Set();        // players the host has not heard from for a while
  const banned = new Set(), tickets = new Set(), passed = new Set(), dirty = new Set();
  const known = new Set();           // host: people already let in once; they may come back without a new yes
  const replaced = new Set();        // hosts whose place I took while they were away
  const knocks = new Map();          // people waiting for yes or no
  let door = null, codeTimer = 0, wantDoor = false, noCount = 0, abort = null;
  let suspectUntil = 0, unsureUntil = 0, goneSince = 0, waitFor = null, waitUntil = 0, helloAt = 0;
  let aloneSince = 0, reopenAt = 0, reopenWait = 0;

  const isHost = () => !joined || hostId === myId;
  const setStatus = (s, why = '') => {
    if (s === status && why === reason) return;
    status = s; reason = why;
    emit('status', { status, reason });
  };
  const refresh = () => { if (joined) setStatus(roster.size > 1 ? 'together' : 'waiting'); };
  const others = () => [...roster.keys()].filter(id => id !== myId);
  const list = () => others().map(id => {
    const l = lines.get(id), a = actors.get(id);
    return { id, slot: roster.get(id).slot, ...(l?.look ?? cleanLook(a?.view) ?? cleanLook({})), away: !!(l?.away ?? a?.view.away) || id !== myId && quietFor(id, mono()) > QUIET_MS, isHost: id === hostId };
  });
  const announce = (change = {}) => { refresh(); safely(onPeers, list(), { joined: [], left: [], hostChanged: false, ...change }); emit('peers', list()); };

  // ---- sending ----------------------------------------------------------------------------

  const pipe = l => l.pipes[0];
  const tell = (id, obj) => { const l = lines.get(id); if (l) pipe(l).send(packJSON(obj)); };
  const tellMembers = obj => { const b = packJSON(obj); for (const id of others()) { const l = lines.get(id); if (l) pipe(l).send(b); } };
  const rosterList = () => [...roster].map(([id, m]) => [id, m.slot, m.order]);
  const hello = id => tell(id, { k: 'hello', v: PROTOCOL, o: lookList(look), tk: ticket });
  const beat = () => {
    const now = mono(), h = lines.get(hostId), unsure = hostId === myId && now < unsureUntil;
    const m = {
      k: 'beat', e: epoch, h: joined && hostId && !unsure ? hostId : '', a: hostId === myId ? 0 : Math.round(h ? Math.min(1e6, now - h.lastAt) : 1e6),
      l: [...lines.keys()].slice(0, 8), o: lookList(look), w: hidden() ? 1 : 0,
    };
    if (joined && hostId === myId && !unsure) { m.r = rev; m.ro = rosterList(); m.lk = locked ? 1 : 0; }
    const b = packJSON(m);
    for (const l of lines.values()) pipe(l).send(b);
  };
  const welcome = id => tell(id, { k: 'in', e: epoch, ro: rosterList(), r: rev, d: shared });
  const flush = () => {
    if (!dirty.size) return;
    const d = {};
    for (const k of dirty) d[k] = shared[k];
    dirty.clear();
    rev = (rev + 1) % 1e9;
    tellMembers({ k: 'set', r: rev, d });
  };

  // ---- where I am -------------------------------------------------------------------------

  const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';
  let me = null, seq = 0, lastSend = 0, lastMoved = 0, lastFrame = 0, urgent = false;
  function setLocal(s) {
    const now = mono();
    if (!s || !isNum(s.x, -LIMITS.pos, LIMITS.pos) || !isNum(s.y, LIMITS.yMin, LIMITS.yMax) || !isNum(s.z, -LIMITS.pos, LIMITS.pos)) return;
    const own = cleanLook({ ...look, ...(isInt(s.skin, 0, 99) && { skin: s.skin }), ...(isInt(s.hair, 0, 99) && { hair: s.hair }), ...(isInt(s.hairColor, 0, 99) && { hairColor: s.hairColor }), ...(isInt(s.color, 0, 99) && { color: s.color }), ...(isInt(s.hat, 0, 99) && { hat: s.hat }), ...(typeof s.wear === 'string' && { wear: s.wear }) });
    const dressed = own && own.wear !== look.wear;
    if (own) look = own;
    if (dressed && joined) beat();                      // clothes are not part of the movement packets
    const n = { ...look, x: s.x, y: s.y, z: s.z, ry: isNum(s.ry) ? s.ry : 0, anim: s.anim, carry: s.carry ?? 'none', place: s.place ?? 'city', vx: 0, vy: 0, vz: 0, jump: 0 };
    if (me) {
      const dt = Math.max(0.001, (now - lastFrame) / 1000);
      const dx = n.x - me.x, dy = n.y - me.y, dz = n.z - me.z, d = Math.hypot(dx, dy, dz);
      n.jump = me.jump;
      if (d > 3 && d / dt > 45) { n.jump = me.jump + 1 & 3; urgent = true; }        // subway, door, reset: others must not see a slide
      else {
        const k = 1 - Math.exp(-dt / 0.03);
        n.vx = me.vx + (dx / dt - me.vx) * k; n.vy = me.vy + (dy / dt - me.vy) * k; n.vz = me.vz + (dz / dt - me.vz) * k;
      }
      if (d > 0.002 || Math.abs(n.ry - me.ry) > 0.01) lastMoved = now;
      if (n.anim !== me.anim || n.carry !== me.carry || n.place !== me.place || lookList(n).join() !== lookList(me).join()) { urgent = true; lastMoved = now; }
    }
    me = n; lastFrame = now;
    sendMove(now);
  }
  function sendMove(now, force) {
    if (!me || !joined || roster.size < 2) return;
    const gap = now - lastSend, every = now - lastMoved < 300 ? SEND_MS : IDLE_MS;
    if (!force && gap < every - 4 && !(urgent && gap > 25)) return;
    lastSend = gap < every * 1.5 ? lastSend + Math.min(gap, every) : now;             // keeps the average rate steady at any frame rate
    urgent = false;
    if (hidden() || now - lastFrame > 400) { me.vx = me.vy = me.vz = 0; }
    const b = packMove({ ...me, away: hidden() }, seq = seq + 1 & 0xffff, now);
    for (const id of others()) { const l = lines.get(id); if (l) pipe(l).fast(b); }
  }

  function peers() {
    const now = mono(), out = [];
    for (const [id, m] of roster) {
      if (id === myId) continue;
      const a = actors.get(id), v = a?.smooth.at(now);
      if (!v) continue;
      Object.assign(a.view, v, { id, slot: m.slot, away: v.away || now - a.smooth.lastRecv > 6000 });
      out.push(a.view);
    }
    return out;
  }
  const actor = id => {
    let a = actors.get(id);
    if (!a) actors.set(id, a = { smooth: new Smoother(), view: { id }, buckets: new Map() });
    return a;
  };

  // ---- shared events ----------------------------------------------------------------------

  function send(type, data, { to } = {}) {
    const d = checkEvent(shapes, type, data);
    if (!d) { console.warn('Day One: event not sent, wrong type or shape:', type, data); return false; }
    if (!joined) return false;
    const goals = to === undefined ? others() : [to === 'host' ? hostId : to];
    for (const id of goals) {
      if (id === myId || !roster.has(id)) continue;
      if (lines.has(id)) tell(id, { k: 'ev', t: type, d });
      else if (hostId !== myId) tell(hostId, { k: 'ev', t: type, d, to: id });       // no direct line: the host passes it on
    }
    return true;
  }
  function gotEvent(from, m) {
    const d = checkEvent(shapes, m.t, m.d);
    if (!d) return;
    const a = actor(from);
    let b = a.buckets.get(m.t);
    if (!b) a.buckets.set(m.t, b = new Bucket(shapes[m.t].rate ?? 5));
    if (b.take(mono())) safely(onEvent, m.t, d, from);
  }
  function setShared(key, value) {
    if (!isHost() || !isId(key)) return false;
    const v = cleanJSON(value);
    if (v === undefined) { console.warn('Day One: shared value refused (numbers, booleans and short ids only):', key); return false; }
    const text = JSON.stringify(v);
    if (Object.hasOwn(shared, key) && JSON.stringify(shared[key]) === text) return true;
    const next = { ...shared, [key]: frozen(v) };
    if (text.length > LIMITS.sharedValueBytes || Object.keys(next).length > LIMITS.sharedKeys || JSON.stringify(next).length > SHARED_TOTAL) return false;
    shared = Object.freeze(next);
    if (joined) dirty.add(key);
    return true;
  }
  const takeShared = (d, whole) => {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return;
    const next = whole ? { ...d } : { ...shared, ...d };
    if (Object.keys(next).length > LIMITS.sharedKeys) return;
    const changed = Object.keys(d).filter(k => JSON.stringify(shared[k]) !== JSON.stringify(d[k]));
    if (whole) for (const k of Object.keys(shared)) if (!Object.hasOwn(d, k)) changed.push(k);
    shared = frozen(next);
    if (changed.length) safely(onState, shared, changed);
  };

  // ---- one clock for everybody --------------------------------------------------------------

  let clockShift = 0, clockSynced = false, pongs = [], pingAt = 0;
  const netNow = () => localClock() + clockShift;
  function gotPong([sent, theirs]) {
    const back = localClock(), trip = back - sent;
    if (trip < 0 || trip > 4000) return;
    pongs.push({ trip, shift: theirs + trip / 2 - back });
    if (pongs.length > 8) pongs.shift();
    const best = pongs.reduce((a, b) => b.trip < a.trip ? b : a);
    const diff = best.shift - clockShift;
    if (!clockSynced || Math.abs(diff) > 250) { clockShift = best.shift; clockSynced = pongs.length > 2; } else clockShift += Math.max(-15, Math.min(15, diff));
  }

  // ---- lines to other browsers --------------------------------------------------------------

  function onLink(link, gen) {
    if (gen !== run || link.id === myId || !isId(link.id)) return link.close();
    let l = lines.get(link.id);
    if (!l) {
      if (lines.size >= 8 || banned.has(link.id)) return link.close();
      l = { id: link.id, pipes: [], lastAt: mono(), beatAt: 0, claimAt: 0, host: '', hostAge: 1e6, links: [], look: null, away: false, since: mono(), strikes: 0,
        fast: new Bucket(45, 90), safe: new Bucket(30, 90) };
      lines.set(link.id, l);
    }
    l.pipes.push(link);
    link.onData = (b, isFast) => { try { receive(l, b, isFast); } catch (e) { console.warn('Day One: message dropped', e); } };
    link.onClose = () => {
      l.pipes = l.pipes.filter(p => p !== link);
      if (l.pipes.length || lines.get(l.id) !== l) return;
      lines.delete(l.id); downAt.set(l.id, mono());
      if (pendingLine(l.id)) dropKnock('line:' + l.id);
      if (joined && l.id === hostId) tick();
    };
    if (l.pipes.length === 1) { hello(l.id); beat(); }
  }
  const pendingLine = id => knocks.has('line:' + id);

  function receive(l, b, isFast) {
    const now = mono();
    if (!(b instanceof Uint8Array) || b.length < 2 || b.length > (isFast ? LIMITS.fastBytes : LIMITS.safeBytes)) return strike(l);
    const bucket = isFast ? l.fast : l.safe;
    bucket.rate = isFast ? (l.id === hostId ? 150 : 45) : (l.id === hostId ? 90 : 30);
    if (!bucket.take(now)) return strike(l);
    const member = roster.has(l.id), kind = b[0];
    if (kind === KIND.MOVE) {
      const m = unpackMove(b);
      if (!m) return strike(l);
      l.lastAt = now;
      if (!member) return;
      actor(l.id).smooth.add(m, now);
      if (!l.look || l.look.color !== m.color || l.look.hat !== m.hat) l.look = { ...cleanLook(m), wear: l.look?.wear ?? '' };
      if (hostId === myId) passOn(l.id, b);
    } else if (kind === KIND.RELAY) {
      // Only the host may speak for someone else, and only for players we cannot hear ourselves.
      if (l.id !== hostId) return strike(l);
      const from = [...roster].find(([, m]) => m.slot === b[1])?.[0], m = unpackMove(b.subarray(2));
      if (m && from && from !== myId && from !== hostId && !lines.has(from)) actor(from).smooth.add(m, now);
    } else if (kind === KIND.PING) {
      const t = unpackClock(b);
      if (t && hostId === myId && member) pipe(l).fast(packClock(KIND.PONG, t[0], netNow()));
    } else if (kind === KIND.PONG) {
      const t = unpackClock(b);
      if (t && l.id === hostId) gotPong(t);
    } else if (kind === KIND.JSON && !isFast) {
      const m = unpackJSON(b);
      if (!m) return strike(l);
      l.lastAt = now;
      handle(l, m, now);
    } else strike(l);
  }
  /** Bad messages are dropped. Someone who keeps sending them is disconnected. */
  function strike(l) {
    const now = mono();
    l.strikes = Math.max(0, l.strikes - (now - (l.strikeAt ?? now)) / 50) + 1;
    l.strikeAt = now;
    if (l.strikes > 300) { console.warn('Day One: disconnected a player who kept sending bad messages'); cut(l.id); }
  }
  function cut(id) {
    banned.add(id);
    const l = lines.get(id);
    if (l) for (const p of [...l.pipes]) p.close();
    lines.delete(id);
    if (joined && hostId === myId && roster.has(id)) removeMembers([id]);
  }
  function passOn(from, b) {
    const slot = roster.get(from)?.slot;
    let wrapped = null;
    for (const id of others()) {
      const l = lines.get(id);
      if (id === from || !l || !l.beatAt || l.links.includes(from)) continue;
      if (!wrapped) { wrapped = new Uint8Array(b.length + 2); wrapped[0] = KIND.RELAY; wrapped[1] = slot; wrapped.set(b, 2); }
      pipe(l).fast(wrapped);
    }
  }

  function handle(l, m, now) {
    const fromHost = joined && l.id === hostId, member = roster.has(l.id);
    switch (m.k) {
      case 'hello': {
        const lk = cleanLook(m.o);
        if (!lk) return strike(l);
        l.look = lk;
        if (joined && hostId === myId) decide(l, m);
        return;
      }
      case 'beat': {
        if (!isId(m.h) && m.h !== '' || !isInt(m.e, 0, 1e6) || !isNum(m.a, 0, 1e6) || !Array.isArray(m.l) || m.l.length > 8 || !m.l.every(isId)) return strike(l);
        l.beatAt = now; l.host = m.h; l.hostAge = m.a; l.epoch = m.e; l.links = m.l; l.look = cleanLook(m.o) ?? l.look;
        const away = m.w === 1;
        if (away !== l.away) { l.away = away; if (member) announce(); }
        if (m.h === l.id) { l.claimAt = now; l.claim = m; hostClaim(l, m, now); }
        else if (fromHost && m.h) {                     // my host now follows someone else: so do I
          const n = lines.get(m.h);
          if (n?.claim && n.host === n.id) follow(n, n.claim, now);
        }
        return;
      }
      case 'in': {
        if (!isInt(m.e, 0, 1e6) || !isInt(m.r, 0, 1e9)) return strike(l);
        const ro = readRoster(m.ro);
        if (!ro || !ro.has(myId) || !ro.has(l.id)) return;
        if (!(joined ? fromHost : l.host === l.id && (status === 'connecting' || status === 'asking'))) return;
        const first = !joined, changed = hostId !== l.id;
        joined = true; l.claimAt = now; goneSince = 0; epoch = m.e; hostId = l.id; rev = m.r; resuming = false; passed.clear(); waitFor = null;
        if (first || changed) { pongs = []; clockSynced = false; pingAt = 0; }
        takeRoster(ro, first || changed);
        takeShared(m.d, true);
        remember();
        return;
      }
      case 'no': {
        if (joined ? !fromHost : l.host !== l.id) return;
        const why = ['full', 'declined', 'removed', 'version'].includes(m.r) ? m.r : 'declined';
        return stop(why);
      }
      case 'wait': if (!joined && status === 'connecting') setStatus('asking'); return;
      case 'set': {
        if (!fromHost || !isInt(m.r, 0, 1e9)) return;
        if (m.r !== (rev + 1) % 1e9) tell(hostId, { k: 'sync' });
        rev = m.r;
        return takeShared(m.d, false);
      }
      case 'sync': if (hostId === myId && member) welcome(l.id); return;
      case 'ev': {
        if (!member || !joined) return;
        if (m.f !== undefined) { if (fromHost && isId(m.f) && m.f !== myId && roster.has(m.f) && !lines.has(m.f)) gotEvent(m.f, m); return; }
        if (m.to === undefined || m.to === myId) return gotEvent(l.id, m);
        if (hostId === myId && roster.has(m.to) && checkEvent(shapes, m.t, m.d)) tell(m.to, { k: 'ev', t: m.t, d: m.d, f: l.id });
        return;
      }
      case 'bye': {
        if (hostId === myId && member) removeMembers([l.id]);
        for (const p of [...l.pipes]) p.close();
        lines.delete(l.id); downAt.set(l.id, 0);
        if (joined && l.id === hostId) { l.gone = true; hostLeft = l.id; tick(); }
        return;
      }
      default: strike(l);
    }
  }

  // ---- who is in ----------------------------------------------------------------------------

  function readRoster(v) {
    if (!Array.isArray(v) || !v.length || v.length > MAX_PLAYERS) return null;
    const out = new Map(), slots = new Set();
    for (const e of v) {
      if (!Array.isArray(e) || !isId(e[0]) || !isInt(e[1], 0, MAX_PLAYERS - 1) || !isInt(e[2], 0, 1e6) || out.has(e[0]) || slots.has(e[1])) return null;
      slots.add(e[1]); out.set(e[0], { slot: e[1], order: e[2] });
    }
    return out;
  }
  function takeRoster(ro, hostChanged = false) {
    const came = [...ro.keys()].filter(id => id !== myId && !roster.has(id));
    const left = [...roster.keys()].filter(id => id !== myId && !ro.has(id));
    roster.clear();
    for (const [id, m] of ro) roster.set(id, m);
    for (const id of left) actors.delete(id);
    if (ro.has(myId)) mySlot = ro.get(myId).slot;
    if (came.length || left.length || hostChanged) announce({ joined: came, left, hostChanged });
  }
  /** How long a player has not been heard from. */
  const quietFor = (id, now) => { const l = lines.get(id); return now - (l ? l.lastAt : downAt.get(id) ?? now) + (l ? 0 : 5000); };
  const quietest = () => { const now = mono(); return others().filter(id => quietFor(id, now) > QUIET_MS).sort((a, b) => quietFor(b, now) - quietFor(a, now))[0]; };
  const full = () => roster.size >= MAX_PLAYERS && !quietest();
  function removeMembers(ids) {
    const ro = new Map(roster);
    for (const id of ids) ro.delete(id);
    if (ro.size === roster.size) return;
    takeRoster(ro); beat(); syncDoor();
  }
  /** Host: someone with the room secret is at the door. */
  function decide(l, m) {
    const no = r => tell(l.id, { k: 'no', r });
    if (m.v !== PROTOCOL) return no('version');
    if (banned.has(l.id)) return no('removed');
    if (roster.has(l.id)) return welcome(l.id);
    if (full()) return no('full');
    if (locked && !known.has(l.id) && !(isId(m.tk) && tickets.has(m.tk))) {
      tell(l.id, { k: 'wait' });
      if (!pendingLine(l.id)) addKnock('line:' + l.id, l.look, yes => { if (yes) letIn(l.id); else { no('declined'); } });
      return;
    }
    letIn(l.id);
  }
  function letIn(id) {
    if (!lines.has(id) || roster.has(id)) return;
    known.add(id);
    if (full()) return tell(id, { k: 'no', r: 'full' });
    if (roster.size >= MAX_PLAYERS) removeMembers([quietest()]);
    const used = new Set([...roster.values()].map(m => m.slot));
    const ro = new Map(roster);
    ro.set(id, { slot: [0, 1, 2, 3].find(s => !used.has(s)), order: nextOrder++ });
    flush();
    takeRoster(ro); welcome(id); beat(); syncDoor();
  }

  // ---- the host leaves ----------------------------------------------------------------------

  let hostLeft = null;
  const hostGone = now => { const l = lines.get(hostId); return !hostId || hostLeft === hostId || !l || now - l.claimAt > HOST_SILENT_MS; };
  /** Do all the others who can speak for themselves already follow this player? */
  const backed = (l, now) => [...lines.values()].every(o => o === l || !roster.has(o.id) || now - o.beatAt > 2500 || o.host === l.id || o.host === '');

  function hostClaim(l, m, now) {
    if (!joined) { if (now - helloAt > 2500) { helloAt = now; hello(l.id); } return; }
    if (hostId === l.id) {
      if (m.e < epoch) return;
      epoch = m.e; goneSince = 0;
      const ro = readRoster(m.ro);
      if (!ro || !ro.has(l.id)) return;
      if (!ro.has(myId)) { if (now - helloAt > 2500) { helloAt = now; hello(l.id); } return; }
      takeRoster(ro); locked = m.lk === 1;
      if (m.r !== rev && isInt(m.r, 0, 1e9)) { rev = m.r; tell(hostId, { k: 'sync' }); }
      return;
    }
    if (hostId === myId) {
      // Two hosts. Simply saying "I am the host" is never enough to take a city over. I give way
      // only when I have my own reason to: I took this player's place while they were cut off and
      // they are back, or I was asleep myself and the others moved on, or we are both stand-ins.
      const back = replaced.has(l.id);
      const slept = now < suspectUntil && m.e > epoch && backed(l, now);
      const standIns = replaced.size > 0 && (roster.size === 1 || backed(l, now) && (m.e > epoch || m.e === epoch && l.id < myId));
      if (back || slept || standIns) follow(l, m, now);
    } else if (hostGone(now) && roster.has(l.id) && m.e > epoch && (l.id === waitFor || now - goneSince > 4000)) follow(l, m, now);
  }
  function follow(l, m, now) {
    hostId = l.id; hostLeft = null; epoch = m.e; rev = -1; waitFor = null; goneSince = 0; passed.clear(); dirty.clear(); replaced.clear();
    pongs = []; clockSynced = false; helloAt = now;
    closeDoor(); dropKnocks();
    const ro = readRoster(m.ro);
    if (ro?.has(l.id) && ro.has(myId)) takeRoster(ro, true); else announce({ hostChanged: true });
    hello(l.id);
  }
  function becomeHost() {
    const old = hostId;
    if (old && old !== myId) replaced.add(old);
    joined = true; hostId = myId; hostLeft = null; waitFor = null; goneSince = 0; passed.clear(); resuming = false;
    for (const id of others()) known.add(id);
    epoch = Math.min(1e6, Math.max(epoch, ...[...lines.values()].map(l => l.epoch ?? 0)) + 1);
    if (!roster.has(myId)) roster.set(myId, { slot: 0, order: 0 });
    nextOrder = Math.max(...[...roster.values()].map(m => m.order)) + 1;
    rev = (Math.max(0, rev) + 1) % 1e9;
    const ro = new Map(roster);
    if (old && old !== myId) ro.delete(old);
    if (!ro.size) ro.set(myId, { slot: 0, order: 0 });
    dirty.clear();
    takeRoster(ro, true);
    beat();
    for (const id of others()) welcome(id);
    useNetwork('torrent'); remember();
  }
  /** Everybody works this out from the same facts, so they normally agree at once: the member
   *  with lines to the most others, awake before asleep, then the one who joined first. */
  function elect(now) {
    const alive = id => id === myId || lines.has(id) && now - lines.get(id).lastAt < HOST_SILENT_MS;
    const c = others().concat(myId).filter(id => id !== hostId && alive(id) && !passed.has(id));
    const score = id => {
      const l = lines.get(id), reach = id === myId ? [...lines.keys()] : l.links;
      return c.filter(o => o !== id && reach.includes(o)).length * 10 + ((id === myId ? hidden() : l.away) ? 0 : 5);
    };
    const best = c.sort((a, b) => score(b) - score(a) || roster.get(a).order - roster.get(b).order)[0];
    goneSince ||= now;
    if (!best || best === myId) return becomeHost();
    if (waitFor !== best) { waitFor = best; waitUntil = now + 3500; } else if (now > waitUntil) passed.add(best);
  }

  // ---- once every half second -----------------------------------------------------------------

  let lastTick = mono(), lastBeat = 0, savedAt = 0, wokeAt = 0;
  function tick() {
    const now = mono(), slept = now - lastTick;
    if (slept > 4000) {                                // we were asleep: do not blame the others for the silence
      suspectUntil = now + 30000;
      if (hostId === myId && lines.size) unsureUntil = now + 2500;       // listen first: maybe someone took over
      for (const l of lines.values()) { l.lastAt = Math.max(l.lastAt, now - 1000); l.claimAt = Math.max(l.claimAt, now - 2000); }
      if (slept > 8000) wokeAt = now;                  // a phone that was locked: its lines may be dead without knowing it
    }
    lastTick = now;
    if (status === 'alone') return;
    if (joined && now - savedAt > 60000) { savedAt = now; remember(); }
    if (now - lastBeat >= BEAT_MS - 50) { lastBeat = now; beat(); }
    if (wokeAt && now - wokeAt > 3000) {
      for (const l of [...lines.values()]) if (l.lastAt < wokeAt) for (const p of [...l.pipes]) p.close();
      wokeAt = 0; aloneSince ||= 1;
    }
    heal(now);
    if (joined) {
      if (now - lastSend > IDLE_MS) sendMove(now, true);
      if (hostId === myId) {
        flush();
        const gone = others().filter(id => {
          const l = lines.get(id);
          if (l) return now - l.lastAt > SILENT_MS;
          if (!downAt.has(id)) downAt.set(id, now);
          return now - downAt.get(id) > LINE_GRACE_MS;
        });
        if (gone.length) removeMembers(gone);
        for (const id of others()) if (quietFor(id, now) > QUIET_MS !== sleepers.has(id)) { sleepers.has(id) ? sleepers.delete(id) : sleepers.add(id); announce(); syncDoor(); }
      } else if (hostGone(now)) {
        // Maybe only my own line broke. If someone else still hears the host, wait for it to heal.
        const heard = hostLeft !== hostId && [...lines.values()].some(l => l.id !== hostId && roster.has(l.id) && l.host === hostId && l.hostAge < 4000 && now - l.beatAt < 2500);
        if (!heard) elect(now);
      } else if (now - pingAt > (pongs.length < 5 ? 250 : 2000)) {
        pingAt = now;
        pipe(lines.get(hostId)).fast(packClock(KIND.PING, localClock()));
      }
    } else if (status === 'asking' && transports.length && !lines.size) setStatus('connecting');
    else if (status === 'connecting' && transports.length) {
      const waited = now - startedAt;
      if (!lines.size) {
        if (waited > 3000) useNetwork('torrent');
        if (resuming && waited > 9000) return becomeHost();
        if (waited > (config.patience ?? 60000)) stop(troubles.has('peer-connect-failed') || troubles.has('relay-failed') ? 'blocked' : 'nobody');
      } else if ([...lines.values()].every(l => l.beatAt && l.host === '' && now - l.since > 3000) && [...lines.keys()].every(id => myId < id)) {
        becomeHost();                                  // friends came back to a room whose host is gone
      } else if (waited > (config.patience ?? 60000) + 15000) stop('nobody');
    }
  }
  /** If all lines to the others are gone, knock on the relays again, as if joining anew. That is
   *  what brings a phone back after its screen was locked or it changed networks. */
  function heal(now) {
    if (!joined || local || !transports.length) return;
    const lost = [...downAt.values()].some(t => t > 0 && now - t < 30 * 60e3);      // someone vanished without a goodbye
    if (!lost || lines.size) { aloneSince = 0; if (lines.size) reopenWait = 0; return; }
    aloneSince ||= now;
    if (now - aloneSince < 3000 || now < reopenAt || hidden()) return;
    reopenWait = Math.min(120000, reopenWait ? reopenWait * 2 : 12000);
    reopenAt = now + reopenWait;
    const old = transports, gen = run, nets = [...using];
    transports = []; using.clear();
    Promise.allSettled(old.map(t => t.close())).then(() => { if (gen === run) for (const n of nets) useNetwork(n); });
  }
  const timer = setInterval(tick, 500);
  const flusher = setInterval(() => { if (joined && hostId === myId) flush(); }, 250);

  // ---- starting and stopping --------------------------------------------------------------------

  let ice = null;
  async function relayServers() {
    if (!SETTINGS.relayUrl) return null;
    if (ice && Date.now() - ice.at < 3600e3) return ice.list;
    try {
      const r = await fetch(SETTINGS.relayUrl, { signal: AbortSignal.timeout(5000), credentials: 'omit', referrerPolicy: 'no-referrer' });
      const raw = (await r.json()).iceServers;
      const good = (Array.isArray(raw) ? raw : [raw]).flatMap(s => {
        const urls = [s?.urls].flat().filter(u => typeof u === 'string' && /^turns?:[a-z0-9.-]+(:\d+)?(\?transport=(udp|tcp))?$/i.test(u));
        return urls.length && typeof s.username === 'string' && typeof s.credential === 'string' ? [{ urls, username: s.username, credential: s.credential }] : [];
      }).slice(0, 4);
      ice = { at: Date.now(), list: good.length ? good : null };
      return ice.list;
    } catch { return null; }
  }

  const using = new Set();
  async function useNetwork(network) {
    if (local) { if (network === 'torrent') return; network = 'tab'; }
    if (using.has(network) || !secret) return;
    using.add(network);
    const gen = run, linkIn = l => onLink(l, gen);
    try {
      let t;
      if (local) t = await openBroadcast({ secret, id: myId, onLink: linkIn, sim: config.sim });
      else {
        const turn = await relayServers();
        if (relayOnly && !turn) throw new Error('no relay');
        t = await openTrystero({
          network, secret, identity, onLink: linkIn, relayOnly, relays: config.relays?.[network], sim: config.sim,
          iceServers: [...(config.iceServers ?? STUN), ...(turn ?? [])],
          onTrouble: code => { if (gen === run) { troubles.add(code); emit('trouble', code); } },
        });
      }
      if (gen !== run) t.close(); else transports.push(t);
    } catch (e) {
      if (gen !== run) return;                         // an older attempt; nobody is waiting for it
      using.delete(network);
      console.warn('Day One: could not open a connection', e);
      if (!transports.length && !joined) stop('blocked');
      else { troubles.add('relay-failed'); emit('trouble', 'relay-failed'); }
    }
  }
  async function begin(newSecret, lk, saved) {
    clear();
    look = cleanLook({ wear: look.wear, ...lk }) ?? look;
    secret = newSecret; startedAt = mono(); troubles = new Set();
    const gen = run;
    if (!local) {
      const L = await loadLibrary();
      identity = saved ? await L.importUserIdentity(saved).catch(() => null) : null;
      identity ??= await L.createUserIdentity();
      if (gen !== run) return false;
      myId = identity.userId;
    } else myId = saved && isId(saved) ? saved : randomId(16);
    startedAt = mono();
    return true;
  }
  async function remember() {
    if (!secret || !joined) return;
    let key = myId;
    if (!local) try { key = (await loadLibrary()).exportUserIdentity(identity); } catch { return; }
    if (!joined) return;
    store.set({ secret, ticket, key, id: myId, at: Date.now() });
    holdLock(myId);
  }

  /** Start a city that friends can join, with a picture code. Resolves to true once it is open. */
  async function host(lk) {
    try {
      if (!await begin(randomId(16), lk)) return false;
      roster.set(myId, { slot: 0, order: 0 });
      epoch = 1; hostId = myId; joined = true; nextOrder = 1; rev = 1; mySlot = 0;
      wantDoor = true;
      setStatus('waiting');
      remember(); newCode();
      await useNetwork('nostr');
      if (joined) useNetwork('torrent');
      return joined;
    } catch (e) { console.warn('Day One: multiplayer is not available', e); stop('blocked'); return false; }
  }
  /** Join with the secret from a link. Watch the status to see how it goes. */
  async function join(theSecret, lk, { ticket: tk = '', saved = null } = {}) {
    if (!SECRET.test(theSecret)) return stop('nobody');
    try {
      const starting = begin(theSecret, lk, saved);
      ticket = isId(tk) ? tk : ''; resuming = !!saved;
      setStatus('connecting');
      if (await starting) await useNetwork('nostr');
    } catch (e) { console.warn('Day One: multiplayer is not available', e); stop('blocked'); }
  }
  /** Join with six pictures (numbers 0 to 15). The host sees jacket and hat and says yes or no. */
  async function joinCode(code, lk) {
    clear();
    look = cleanLook({ wear: look.wear, ...lk }) ?? look;
    setStatus('knocking');
    const ctl = abort = new AbortController(), gen = run;
    let r;
    try {
      r = await knock({ openDoor, code: code.map(n => n & 15), details: { o: lookList(look) }, signal: ctl.signal, patience: config.patience ? Math.min(config.patience, 12000) : 12000,
        onWaiting: () => { if (gen === run) setStatus('asking'); } });
    } catch (e) { console.warn('Day One: multiplayer is not available', e); r = { fail: 'blocked' }; }
    if (gen !== run) return;
    if (r.secret && SECRET.test(r.secret)) return join(r.secret, lk, { ticket: r.tk });
    stop(r.full ? 'full' : r.no ? 'declined' : r.fail ?? 'declined');
  }
  /** After a reload (phones reload pages they threw out of memory): go back to the same city.
   *  Resolves to false if there is nothing to go back to. */
  async function resume(lk) {
    const saved = store.get();
    if (!saved || !SECRET.test(saved.secret) || !(Date.now() - saved.at < 30 * 60e3) || !await holdLock(String(saved.id), 6)) return false;
    join(saved.secret, lk, { ticket: saved.ticket, saved: saved.key });
    return true;
  }
  /** A copied tab also copies the saved session. The lock keeps it from becoming a twin. */
  let lockName = '', letGo = null;
  async function holdLock(name, tries = 1) {        // after a reload the old page may need a moment to let go
    for (; tries > 1; tries--) { if (await tryLock(name)) return true; await new Promise(r => setTimeout(r, 250)); }
    return tryLock(name);
  }
  function tryLock(name) {
    if (lockName === name) return Promise.resolve(true);
    letGo?.(); letGo = null; lockName = '';
    if (!name) return Promise.resolve(true);
    if (!navigator.locks) return Promise.resolve(performance.getEntriesByType?.('navigation')[0]?.type === 'reload');
    return new Promise(done => {
      navigator.locks.request('dayone:' + name, { ifAvailable: true }, lock => {
        if (!lock) return done(false);
        lockName = name; done(true);
        return new Promise(r => { letGo = r; });
      }).catch(() => done(false));
    });
  }

  function clear() {
    run++;
    if (lines.size) { const b = packJSON({ k: 'bye' }); for (const l of lines.values()) pipe(l)?.send(b); }
    const old = transports;
    transports = []; using.clear();
    setTimeout(() => old.forEach(t => t.close()), 60);       // lets the goodbye out first
    abort?.abort(); abort = null;
    closeDoor(true); dropKnocks();
    const left = others();
    lines.clear(); roster.clear(); actors.clear(); downAt.clear(); banned.clear(); known.clear(); sleepers.clear(); replaced.clear(); tickets.clear(); passed.clear(); dirty.clear();
    joined = false; hostId = hostLeft = null; goneSince = unsureUntil = aloneSince = reopenAt = reopenWait = 0; epoch = 0; mySlot = 0; locked = false; ticket = ''; secret = null; noCount = 0; resuming = false; suspectUntil = 0;
    if (left.length) safely(onPeers, [], { joined: [], left, hostChanged: true });
  }
  /** Back to playing alone, with the reason for the lobby to show. The city stays as it is. */
  function stop(why) { clear(); store.set(null); holdLock(''); setStatus('alone', why); emit('end', why); }
  function leave() { clear(); store.set(null); holdLock(''); setStatus('alone'); }

  // ---- picture code and yes or no -------------------------------------------------------------

  const openDoor = o => local ? openBroadcastDoor(o) : openNostrDoor({ ...o, relays: config.relays?.nostr });
  /** Host: show a picture code. It is replaced after 10 minutes, wrong tries, or two no's. */
  async function inviteCode() {
    wantDoor = true;
    if (!joined || hostId !== myId || full()) return null;
    if (door) return door.code;
    return newCode();
  }
  async function newCode() {
    door?.closed(); door = null;
    clearTimeout(codeTimer);
    if (!wantDoor || !joined || hostId !== myId || full()) { emit('code', null); return null; }
    const code = [...crypto.getRandomValues(new Uint8Array(6))].map(n => n & 15), gen = run, d = { code, closed() {}, reachable: () => 0 };
    door = d; noCount = 0;
    codeTimer = setTimeout(newCode, config.codeMs ?? CODE_MS);
    emit('code', { code, until: Date.now() + (config.codeMs ?? CODE_MS) });
    try {
      const h = await hostDoor({
        openDoor, code,
        onWorn: () => { if (door === d) newCode(); },
        onKnock: (sid, details) => {
          const lk = cleanLook(details?.o);
          if (gen !== run || !lk || knocks.size >= 3) return h.answer(sid, { no: 1 });
          if (full()) return h.answer(sid, { full: 1 });
          addKnock('door:' + sid, lk, yes => {
            if (yes && !full()) { const tk = randomId(16); tickets.add(tk); h.answer(sid, { secret, tk }); }
            else h.answer(sid, yes ? { full: 1 } : { no: 1 });
            if (!yes && ++noCount >= 2 && door === d) newCode();
          });
        },
      });
      d.closed = now => h.close(now); d.reachable = h.reachable;
      setTimeout(() => { if (door === d && !h.reachable()) emit('trouble', 'door-blocked'); }, 8000);
      if (door !== d) h.close(gen !== run);
    } catch (e) { console.warn('Day One: picture codes are not available', e); if (door === d) { door = null; emit('code', null); } }
    return code;
  }
  function closeDoor(now) { wantDoor = false; clearTimeout(codeTimer); if (door) { door.closed(now); door = null; emit('code', null); } }
  function syncDoor() { if (joined && hostId === myId) { if (full()) { const w = wantDoor; closeDoor(); wantDoor = w; for (const id of [...knocks.keys()]) answerKnock(id, true); } else if (wantDoor && !door) newCode(); } }
  function addKnock(id, lk, done) {
    knocks.set(id, { done, timer: setTimeout(() => answerKnock(id, false), 115000) });
    emit('knock', { id, ...lk });
  }
  function dropKnock(id) { const k = knocks.get(id); if (!k) return null; clearTimeout(k.timer); knocks.delete(id); emit('knockgone', { id }); return k; }
  function dropKnocks() { for (const id of [...knocks.keys()]) dropKnock(id); }
  function answerKnock(id, yes) { dropKnock(id)?.done(!!yes); }
  /** Host: ask a player to go. The link alone no longer opens the city: new people need a yes. */
  function remove(id) {
    if (!joined || hostId !== myId || id === myId || !roster.has(id)) return false;
    tell(id, { k: 'no', r: 'removed' });
    locked = true; tickets.clear(); known.delete(id); banned.add(id);
    removeMembers([id]);
    setTimeout(() => { const l = lines.get(id); if (l) for (const p of [...l.pipes]) p.close(); }, 300);
    return true;
  }

  // ---- the page itself --------------------------------------------------------------------------

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!hidden()) { reopenAt = 0; tick(); } if (joined) { beat(); sendMove(mono(), true); } });
  if (typeof addEventListener !== 'undefined') addEventListener('pagehide', () => { if (lines.size) { const b = packJSON({ k: 'bye' }); for (const l of lines.values()) pipe(l)?.send(b); } });

  return {
    setLocal, peers, send, setShared, leave, host, join, joinCode, resume, inviteCode, answerKnock, remove,
    now: netNow,
    /** The door closes by itself; call this when the invite panel closes to stop making new codes. */
    stopInviting() { wantDoor = false; },
    mayResume: () => SECRET.test(store.get()?.secret ?? ''),
    available: () => local ? Promise.resolve(true) : canConnect(),
    link: () => secret && joined ? location.href.split('#')[0] + '#city=' + secret : '',
    on(type, fn) { if (!ears.has(type)) ears.set(type, new Set()); ears.get(type).add(fn); return () => ears.get(type).delete(fn); },
    setLook(lk) { look = cleanLook({ wear: look.wear, ...lk }) ?? look; },
    setRelayOnly(v) { relayOnly = !!v; },
    get relayOffered() { return !!SETTINGS.relayUrl; },
    get shared() { return shared; },
    get isHost() { return isHost(); },
    get status() { return status; },
    get reason() { return reason; },
    get selfId() { return myId; },
    get slot() { return mySlot; },
    get look() { return { ...look }; },
    get members() { return list(); },
    get direct() { return [...lines.values()].map(l => ({ id: l.id, via: pipe(l)?.via })); },
    destroy() { leave(); clearInterval(timer); clearInterval(flusher); },
  };
}

/** The secret from a link like https://…/#city=…, removed from the address bar so that it does
 *  not stay in the browser history. Returns null if there is none. */
export function takeLinkSecret() {
  const m = /^#city=([A-Za-z0-9_-]{22})$/.exec(location.hash);
  if (location.hash.startsWith('#city=')) history.replaceState(null, '', location.pathname + location.search);
  return m ? m[1] : null;
}
