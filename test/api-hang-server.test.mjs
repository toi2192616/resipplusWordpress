// Web that + Admin gia bi treo (23/12/2026). Chay: node --test   (server.mjs chay tren ban chep o thu muc tam, chi goi 127.0.0.1)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fork } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'resi-hang-'));
const OWN = /^(apt-index|our-units|project-robots|img-size|sitemap-lastmod)/; // server tu ghi: khong chep
let mode = 'ok', gen = 1, calls = 0, port = 0, kid = null;
// fs.cpSync cua Node 22 lam sap tien trinh tren Windows khi duong dan co dau tieng Viet -> chep tay.
const copy = (from, to) => {
  if (!fs.statSync(from).isDirectory()) { fs.writeFileSync(to, fs.readFileSync(from)); return; }
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) copy(path.join(from, f), path.join(to, f));
};
const TEXT = 'Bai viet ve toa nha. '.repeat(30);

const admin = http.createServer((q, s) => {
  calls++;
  if (mode === 'hang') return; // giu ket noi, khong bao gio tra loi
  if (mode === '504') { s.writeHead(504); s.end('x'); return; }
  if (mode === 'login') { s.writeHead(302, { Location: '/admin/Login/Index' }); s.end(); return; } // loi hang loat, giong het "khong ton tai"
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (u.pathname.startsWith('/sitemaps/')) { s.writeHead(200, { 'Content-Type': 'text/xml' }); s.end(`<urlset><url><loc>https://propertyplus.com.vn/vi/doi-${gen}</loc></url></urlset>`); return; }
  if (u.pathname.endsWith('/Project/Detail')) return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id} doi ${gen}`, lat: 21, lng: 105 }, dataSelected: { title: `Toa ${id} doi ${gen}`, content: TEXT } } });
  if (u.pathname.endsWith('/Blogs/GetDetail')) return J({ result: { data: { id, title: `Bai doi ${gen}`, alias: 'bai', aliasVi: 'bai', content: TEXT } } });
  if (/GetIndexProvince/.test(u.pathname)) return J({ result: { dataSelected: q.url.startsWith('/en/') ? null : { title: `Ha Noi doi ${gen}`, content: TEXT } } });
  if (/\/Reference\//.test(u.pathname)) return J({ result: { dataSelected: null } });
  return J({ result: {} });
});
const listen = (srv) => new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));
const jump = (ms) => new Promise((r) => { kid.once('message', r); kid.send({ jump: ms }); }); // nhay dong ho cua web: ban luu het han
const get = async (p) => {
  const t = performance.now();
  const r = await fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  const body = await r.text();
  return { status: r.status, s: (performance.now() - t) / 1000, body, h: r.headers };
};
const HOME = '/vi', TOA = '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-11', BLOG = '/vi/blog/bai-5', MAP = '/sitemaps/sitemap_posts.xml';

before(async () => {
  for (const f of ['server.mjs', 'package.json', 'src']) copy(path.join(ROOT, f), path.join(TMP, f));
  fs.mkdirSync(path.join(TMP, 'data'));
  for (const f of fs.readdirSync(path.join(ROOT, 'data'))) if (f.endsWith('.json') && !OWN.test(f)) copy(path.join(ROOT, 'data', f), path.join(TMP, 'data', f));
  fs.symlinkSync(path.join(ROOT, 'public'), path.join(TMP, 'public'), 'junction');
  const clock = path.join(TMP, 'clock.mjs');
  fs.writeFileSync(clock, "const n = Date.now.bind(Date); let o = 0; Date.now = () => n() + o; process.on('message', (m) => { o += m.jump; process.send('ok'); }); process.channel?.unref?.();");
  const free = http.createServer(); port = await listen(free); await new Promise((r) => free.close(r));
  const api = await listen(admin);
  kid = fork(path.join(TMP, 'server.mjs'), [], {
    cwd: TMP, stdio: ['ignore', 'ignore', 'ignore', 'ipc'], execArgv: ['--import', pathToFileURL(clock).href],
    env: { ...process.env, PORT: String(port), ASPNETCORE_PORT: '', HTTP_PLATFORM_PORT: '', PP_API: `http://127.0.0.1:${api}`, PP_INDEX: '0', PP_LIVE_FORMS: '', PP_API_WAIT_MS: '', PP_API_REST_MS: '' },
  });
  for (let i = 0; i < 100; i++) { try { if ((await get('/healthz')).status === 200) return; } catch { /* chua len */ } await new Promise((r) => setTimeout(r, 50)); }
  throw new Error('web khong khoi dong duoc');
});
after(async () => {
  if (kid && kid.exitCode === null) { const gone = new Promise((r) => kid.once('exit', r)); kid.kill(); await gone; }
  admin.closeAllConnections(); admin.close();
  fs.rmSync(path.join(TMP, 'public'), { force: true, recursive: false }); // chi go lien ket, khong dung vao public that
  fs.rmSync(TMP, { recursive: true, force: true });
});

test('server vua bat, Admin dang loi, chua co ban luu: 503 + Retry-After, khong 404 (ke ca URL la)', async () => {
  mode = '504';
  for (const p of [TOA, BLOG, '/vi/cho-thue-can-ho/ha-noi/khu-vuc-nao-do', MAP, '/vi/du-an/toa-cu-nao-do']) {
    const r = await get(p);
    assert.equal(r.status, 503, p); assert.ok(r.h.get('retry-after'), p);
  }
  assert.equal(JSON.parse((await get('/healthz')).body).api.state, 'down');
});

test('Admin song lai -> trang ra binh thuong, URL la lai 404', async () => {
  mode = 'ok'; await jump(61_000); // qua 30 giay nghi + 60 giay menu du phong (menu.mjs) -> menu co ban luu that
  for (const p of [TOA, HOME, BLOG, MAP]) assert.equal((await get(p)).status, 200, p);
  assert.match((await get(TOA)).body, /doi 1/);
  assert.equal((await get('/vi/khong-co-trang')).status, 404);
  assert.equal(JSON.parse((await get('/healthz')).body).api.state, 'ok');
});

test('Admin treo, ban luu da het han: moi trang duoi 2 giay, van 200 voi noi dung cu', async () => {
  await jump(3 * 3600_000); mode = 'hang'; gen = 2; calls = 0;
  for (const p of [TOA, HOME, BLOG, MAP, TOA, HOME]) {
    const r = await get(p);
    assert.equal(r.status, 200, p); assert.ok(r.s < 2, `${p}: ${r.s.toFixed(2)} s`);
    if (p !== HOME) assert.match(r.body, /doi[ -]1/, p);
  }
  assert.ok(calls <= 4, `khong don luot goi vao Admin dang treo: ${calls}`);
  assert.equal(JSON.parse((await get('/healthz')).body).api.state, 'slow');
});

test('Admin song lai -> luot sau ra noi dung moi', async () => {
  admin.closeAllConnections(); mode = 'ok';
  for (let i = 0; i < 100 && JSON.parse((await get('/healthz')).body).api.inflight; i++) await new Promise((r) => setTimeout(r, 20)); // web ghi nhan cac luot bi dut
  await jump(31_000); // qua 30 giay nghi
  await get(TOA); // luot dau co the con la ban luu, dong thoi lay ban moi
  for (const p of [TOA, BLOG, MAP]) { let r; for (let i = 0; i < 2; i++) r = await get(p); assert.match(r.body, /doi[ -]2/, p); }
  assert.equal(JSON.parse((await get('/healthz')).body).api.state, 'ok');
  assert.equal(kid.exitCode, null);
});

// ---- Admin tra 302 dang nhap cho MOI dia chi (api-gone.mjs)
const HUB = '/vi/cho-thue-can-ho/ha-noi', health = async () => JSON.parse((await get('/healthz')).body);
const robots = async () => { await new Promise((r) => setTimeout(r, 5200)); try { return JSON.parse(fs.readFileSync(path.join(TMP, 'data', 'project-robots.json'), 'utf8')); } catch { return {}; } };

test('Admin bao "khong ton tai" hang loat, ban luu het han: trang van 200 voi noi dung cu, trang chua tung mo 503, khong 404', async () => {
  await jump(3 * 3600_000); mode = 'login';
  await get(HOME); // trang dau tien goi cac dia chi luon ton tai -> nhan ra Admin loi
  for (const p of [TOA, BLOG, HOME, MAP]) { const r = await get(p); assert.equal(r.status, 200, p); if (p !== HOME) assert.match(r.body, /doi[ -]2/, p); }
  for (const p of ['/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-12', '/vi/blog/bai-6']) { const r = await get(p); assert.equal(r.status, 503, p); assert.ok(r.h.get('retry-after'), p); }
  assert.equal((await health()).api.state, 'refused');
});

test('Admin het loi -> noi dung moi ngay, khong co toa nha nao bi ghi nham la 404', async () => {
  mode = 'ok'; gen = 3;
  for (const p of [TOA, BLOG, '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-12']) { const r = await get(p); assert.equal(r.status, 200, p); assert.match(r.body, /doi 3/, p); }
  await jump(61_000); await get(HOME); // menu.mjs giu menu 60 giay
  assert.equal((await health()).api.state, 'ok');
  assert.deepEqual(Object.values(await robots()).filter((v) => v.n === 1), []);
});

test('/healthz bao trang tinh dang dung tieu de mac dinh o ngon ngu nao', async () => {
  assert.deepEqual((await health()).provinceTitle, { default: [], unseen: ['vi', 'en', 'ja'] });
  // Chi muc can ho tat trong phep thu nay (PP_INDEX=0) -> danh sach hoi API; chi quan tam tieu de
  assert.equal((await get(HUB)).status, 200); assert.equal((await get('/en/rental-apartment/ha-noi')).status, 200);
  assert.deepEqual((await health()).provinceTitle, { default: ['en'], unseen: ['ja'] });
});
