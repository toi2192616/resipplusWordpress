// Thu tai bo nho dem: gui N request toi URL rac khac nhau vao 1 server chay rieng, do /healthz + RSS truoc / trong / sau.
// KHONG dot backend that: server duoc chay voi PP_API = 1 "Admin gia" trong script nay. URL rac (id >= 90.000.000 hoac co "junk")
// duoc tra loi tai cho (70% 301 "khong ton tai", 30% 1 chi tiet can ho co that ~830 KB de thu gioi han dung luong); con lai
// (header, footer, menu, trang Lotte...) chuyen tiep sang Admin that - vai chuc lan.
//
// Chay: node tools/cache-stress.mjs [--n 5000] [--dir <thu muc server, mac dinh repo nay>] [--port 3299] [--conc 16]
// Vd. so sanh ban cu: git worktree add ../old HEAD~1 && node tools/cache-stress.mjs --dir ../old
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N = Number(arg('n', 5000)), CONC = Number(arg('conc', 16)), PORT = Number(arg('port', 3299));
const DIR = path.resolve(arg('dir', path.join(path.dirname(fileURLToPath(import.meta.url)), '..')));
const REAL = 'https://admin.propertyplus.com.vn';
const LOTTE = '/en/rental-apartment/ha-noi/ba-dinh-district/lotte-the-residence-hanoi/5942';
const JUNK = /junk|[?&](id|catalogid)=9\d{7}\b|-9\d{7}\b/;

// ---- Admin gia
let real = 0, fake = 0, big = null;
const mock = http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  if (JUNK.test(req.url) || JUNK.test(body.toString())) {
    fake++;
    if (big && /_GetDetail/.test(req.url) && Math.random() < 0.3) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(big); }
    res.writeHead(301, { Location: '/Account/Login' }); return res.end();
  }
  real++;
  try {
    const r = await fetch(REAL + req.url, { method: req.method, redirect: 'manual', body: body.length ? body : undefined, headers: { Accept: req.headers.accept || '*/*', 'Content-Type': req.headers['content-type'] || 'application/json' } });
    const h = {}; for (const k of ['content-type', 'location']) if (r.headers.get(k)) h[k] = r.headers.get(k);
    res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { res.writeHead(502); res.end(); }
});
await new Promise((r) => mock.listen(0, '127.0.0.1', r));
const MOCK = `http://127.0.0.1:${mock.address().port}`;
big = await (await fetch(`${REAL}/en/Apartment/_GetDetail?id=5942&province=ha-noi&district=ba-dinh-district&project=lotte-the-residence-hanoi`, { headers: { Accept: 'application/json' } })).text();
real++;

// ---- server can thu
const child = spawn(process.execPath, ['server.mjs'], { cwd: DIR, env: { ...process.env, PORT: String(PORT), PP_API: MOCK, PP_NOINDEX: '1', PP_INDEX_TTL: '100000' }, stdio: ['ignore', 'ignore', 'pipe'] });
let errs = ''; child.stderr.on('data', (d) => { errs += d; });
const B = `http://127.0.0.1:${PORT}`;
const rssMB = () => { try { return Math.round(Number(execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${child.pid}).WorkingSet64`]).toString().trim()) / 1048576); } catch { return null; } };
async function health() {
  try { const j = await (await fetch(B + '/healthz')).json(); return { ready: j.ready, cache: j.cache ? `${j.cache.entries}/${j.cache.max} muc, ${j.cache.mb}/${j.cache.maxMb} MB` : '(ban cu: khong co)', heap: j.memoryMB?.heapUsed ?? null, rss: rssMB() }; } catch { return null; }
}
for (let i = 0; i < 240; i++) { const h = await health(); if (h?.ready) break; await new Promise((r) => setTimeout(r, 1000)); }
const time = async (u) => { const t = Date.now(); const r = await fetch(B + u); await r.arrayBuffer(); return `${r.status} ${Date.now() - t} ms`; };

const log = (k, v) => console.log(k.padEnd(26), typeof v === 'string' ? v : JSON.stringify(v));
log('server', DIR);
log('Lotte lan 1 / lan 2', `${await time(LOTTE)} / ${await time(LOTTE)}`);
log('truoc', await health());

// ---- N URL rac
const rnd = () => 90000000 + Math.floor(Math.random() * 9999999);
const junkUrl = (i) => [
  () => `/en/rental-apartment/ha-noi/ba-dinh-district/junk-${i}/${rnd()}`,
  () => `/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/junk-toa-${i}-${rnd()}`,
  () => `/ja/rental-apartment/ha-noi/tay-ho-district/junk-${i}/${rnd()}`,
  () => `/en/blogs/junk-${i}-${rnd()}`,
][i % 4]();
let done = 0, status = {};
const t0 = Date.now();
async function worker() {
  while (done < N) {
    const i = done++;
    try { const r = await fetch(B + junkUrl(i), { redirect: 'manual' }); await r.arrayBuffer(); status[r.status] = (status[r.status] || 0) + 1; } catch { status.err = (status.err || 0) + 1; }
    if ((i + 1) % 1000 === 0) log(`sau ${i + 1} request`, await health());
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
log('xong', `${N} request trong ${Math.round((Date.now() - t0) / 1000)} s, ma tra ve ${JSON.stringify(status)}`);
log('sau', await health());
log('Lotte lan 1 / lan 2', `${await time(LOTTE)} / ${await time(LOTTE)}`);
log('Admin that / gia', `${real} / ${fake}`);
if (errs.trim()) console.log('stderr (dong cuoi):', errs.trim().split('\n').slice(-3).join(' | '));
child.kill(); mock.close();
