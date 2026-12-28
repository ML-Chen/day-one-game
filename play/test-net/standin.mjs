// Local stand-ins for the public relays, so that the real WebRTC code can be tested without the
// internet: a tiny Nostr relay and a tiny BitTorrent tracker, on one small WebSocket server.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
function accept(req, sock, onText) {
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  let buf = Buffer.alloc(0), parts = [];
  sock.on('error', () => {});
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      let len = buf[1] & 127, at = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); at = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); at = 10; }
      if (buf.length < at + 4 + len) return;
      const mask = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + len)), op = buf[0] & 15, fin = buf[0] & 128;
      for (let i = 0; i < len; i++) body[i] ^= mask[i & 3];
      buf = buf.subarray(at + 4 + len);
      if (op === 8) { sock.end(); return; }
      if (op === 9) { frame(sock, 10, body); continue; }
      if (op > 2) continue;
      parts.push(body);
      if (fin) { const t = Buffer.concat(parts).toString(); parts = []; try { onText(JSON.parse(t)); } catch { /* ignore */ } }
    }
  });
}
function frame(sock, op, body) {
  if (sock.destroyed) return;
  const h = body.length < 126 ? Buffer.from([128 | op, body.length]) : body.length < 65536 ? Buffer.from([128 | op, 126, body.length >> 8, body.length & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 128 | op; b[1] = 127; b.writeBigUInt64BE(BigInt(body.length), 2); return b; })();
  sock.write(Buffer.concat([h, body]));
}
const say = (sock, v) => frame(sock, 1, Buffer.from(JSON.stringify(v)));
export async function relays() {
  const subs = new Map(), swarm = new Map(), stats = { events: 0, bytes: 0, seen: [], offers: 0 }, socks = new Set();
  let nostrDown = false;
  const srv = createServer((q, r) => { r.writeHead(404); r.end(); });
  srv.on('upgrade', (req, sock) => {
    if (nostrDown && req.url === '/nostr') return sock.destroy();
    socks.add(sock); sock.kind = req.url; sock.on('close', () => { socks.delete(sock); subs.delete(sock); for (const s of swarm.values()) for (const [id, p] of s) if (p === sock) s.delete(id); });
    if (req.url === '/nostr') {
      subs.set(sock, new Map());
      accept(req, sock, m => {
        if (m[0] === 'REQ') { subs.get(sock)?.set(m[1], m.slice(2)); say(sock, ['EOSE', m[1]]); }
        else if (m[0] === 'CLOSE') subs.get(sock)?.delete(m[1]);
        else if (m[0] === 'EVENT') {
          const e = m[1]; stats.events++; stats.bytes += JSON.stringify(e).length; if (stats.seen.length < 3000) stats.seen.push(e);
          say(sock, ['OK', e.id, true, '']);
          for (const [s, all] of subs) for (const [id, fs] of all) if (fs.some(f => (!f.kinds || f.kinds.includes(e.kind)) && (!f['#x'] || e.tags.some(t => t[0] === 'x' && f['#x'].includes(t[1]))))) say(s, ['EVENT', id, e]);
        }
      });
    } else accept(req, sock, m => {                                     // tracker
      if (m.action !== 'announce') return;
      const s = swarm.get(m.info_hash) ?? swarm.set(m.info_hash, new Map()).get(m.info_hash);
      s.set(m.peer_id, sock);
      if (m.answer) { const to = s.get(m.to_peer_id); if (to) say(to, { action: 'announce', answer: m.answer, offer_id: m.offer_id, peer_id: m.peer_id, info_hash: m.info_hash }); return; }
      say(sock, { action: 'announce', interval: 10, info_hash: m.info_hash, complete: 0, incomplete: s.size });
      const others = [...s].filter(([id]) => id !== m.peer_id);
      (m.offers ?? []).forEach((o, i) => { const t = others[i % others.length]; if (t) { stats.offers++; say(t[1], { action: 'announce', offer: o.offer, offer_id: o.offer_id, peer_id: m.peer_id, info_hash: m.info_hash }); } });
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const at = `ws://127.0.0.1:${srv.address().port}`;
  return { config: { nostr: [at + '/nostr'], torrent: [at + '/tracker'] }, stats, nostr(on) { nostrDown = !on; if (!on) for (const s of socks) if (s.kind === '/nostr') s.destroy(); }, close() { for (const s of socks) s.destroy(); srv.close(); } };
}
