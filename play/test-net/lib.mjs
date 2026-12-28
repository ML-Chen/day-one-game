// Shared by the tests: a small static file server and one browser.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const PLAY = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
export async function serve() {
  const srv = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    try {
      const body = await readFile(join(PLAY, path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { url: `http://localhost:${srv.address().port}`, close: () => srv.close() };
}
export function browser(opts = {}) {
  const { chromium } = createRequire('/')('playwright');
  // Hidden pages of one browser must keep their timers, or four "players" would throttle each other.
  return chromium.launch({ ...opts, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=WebRtcHideLocalIpsWithMdns', ...(opts.args ?? [])] });
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function until(what, fn, ms = 10000) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error('timed out: ' + what);
    await sleep(60);
  }
}
let failed = 0;
// A word on the command line runs only the tests with that word in the name.
export async function test(name, fn) {
  if (process.argv[2] && !name.includes(process.argv[2])) return;
  const t0 = Date.now();
  try { const note = await fn(); console.log(`ok    ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s)${note ? '\n        ' + note : ''}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n        ${String(e.stack || e).split('\n').slice(0, 14).join('\n        ')}`); }
}
export const check = (ok, msg) => { if (!ok) throw new Error(msg); };
export const finish = () => { console.log(failed ? `${failed} failed` : 'all passed'); process.exitCode = failed ? 1 : 0; };
