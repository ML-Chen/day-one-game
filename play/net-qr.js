// A small QR code maker (byte mode, medium error correction, versions 1 to 10), written for this
// game from the published standard. Returns an SVG path string, or null if the text is too long.
const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const gmul = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = r << 1 ^ (r >> 7) * 0x11d; r ^= (b >> i & 1) * a; } return r; };
const rawBits = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = (v / 7 | 0) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n; };
const aligns = v => { if (v === 1) return []; const n = (v / 7 | 0) + 2, size = v * 4 + 17, step = Math.ceil((size - 13) / (n * 2 - 2)) * 2, out = [6]; for (let p = size - 7; out.length < n; p -= step) out.splice(1, 0, p); return out; };

export function qr(text) {
  const bytes = new TextEncoder().encode(text);
  let v = 1;
  const room = v => (rawBits(v) >> 3) - EC[v] * BLOCKS[v];
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > room(v) * 8) v++;
  if (v > 10) return null;
  // data bits, padding, error correction blocks
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, room(v) * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xec; bits.length < room(v) * 8; p ^= 0xec ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const ec = EC[v], nb = BLOCKS[v], total = rawBits(v) >> 3, short = nb - total % nb, len = total / nb | 0;
  let gen = Array(ec).fill(0); gen[ec - 1] = 1;
  for (let i = 0, root = 1; i < ec; i++, root = gmul(root, 2)) gen = gen.map((g, j) => gmul(g, root) ^ (gen[j + 1] ?? 0));
  const blocks = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = data.slice(k, k += len - ec + (i < short ? 0 : 1)); let rem = Array(ec).fill(0);
    for (const b of d) { const f = b ^ rem.shift(); rem.push(0); rem = rem.map((r, j) => r ^ gmul(gen[j], f)); }
    blocks.push({ d, rem });
  }
  const out = [];
  for (let i = 0; i <= len - ec; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
  for (let i = 0; i < ec; i++) for (const b of blocks) out.push(b.rem[i]);
  // the drawing
  const size = v * 4 + 17, m = Array.from({ length: size }, () => Array(size).fill(0)), fixed = Array.from({ length: size }, () => Array(size).fill(false));
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = on ? 1 : 0; fixed[y][x] = true; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
  const al = aligns(v);
  al.forEach((y, i) => al.forEach((x, j) => { if (i === 0 && j === 0 || i === 0 && j === al.length - 1 || i === al.length - 1 && j === 0) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const on = b >> i & 1, a = size - 11 + i % 3, c = i / 3 | 0; set(a, c, on); set(c, a, on); } }
  const format = mask => {
    let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537;       // medium correction = 00
    const b = (mask << 10 | r) ^ 0x5412, bit = i => b >> i & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let n = 0; n < size; n++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - n : n; if (!fixed[y][x] && k < out.length * 8) { m[y][x] = out[k >> 3] >> 7 - (k & 7) & 1; k++; } }
  }
  const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = i => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[i](x, y) === 0) m[y][x] ^= 1; };
  const ugly = () => {      // the standard's penalty for patterns that confuse scanners
    let p = 0, dark = 0;
    for (const at of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < size; a++) {
      let run = 0, last = -1, line = '';
      for (let b = 0; b < size; b++) { const c = at(a, b); line += c; if (c === last) { if (++run === 5) p += 3; else if (run > 5) p++; } else { run = 1; last = c; } }
      line = '0000' + line + '0000';
      for (let i = line.indexOf('1011101'); i >= 0; i = line.indexOf('1011101', i + 1)) if (line.slice(i - 4, i) === '0000' || line.slice(i + 7, i + 11) === '0000') p += 40;
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3; }
    return p + (Math.abs(dark * 20 - size * size * 10) / (size * size) | 0) * 10;
  };
  let best = 0, bestP = Infinity;
  for (let i = 0; i < 8; i++) { format(i); flip(i); const p = ugly(); if (p < bestP) { bestP = p; best = i; } flip(i); }
  format(best); flip(best);
  let d = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (m[y][x]) { let w = 1; while (m[y][x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; }
  return { size, d };
}
