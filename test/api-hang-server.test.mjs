// Web that + Admin gia bi treo (23/12/2026). Chay: node --test   (server.mjs chay tren ban chep o thu muc tam, chi goi 127.0.0.1)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

let mode = '504', gen = 1, calls = 0, site = null; // web khoi dong khi Admin dang loi: chua co ban luu nao
const TEXT = 'Bai viet ve toa nha. '.repeat(30);

const admin = (q, s) => {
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
};
const get = (p) => site.get(p), jump = (ms) => site.jump(ms);
const quiet = async () => { for (let i = 0; i < 200 && JSON.parse((await get('/healthz')).body).api.inflight; i++) await new Promise((r) => setTimeout(r, 20)); }; // khong con luot goi Admin nao dang cho
const HOME = '/vi', TOA = '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-11', BLOG = '/vi/blog/bai-5', MAP = '/sitemaps/sitemap_posts.xml';

before(async () => { site = await testSite(admin, { PP_INDEX: '0', PP_COPY_MB: '0' }); await site.start(); }); // ban luu tren dia: xem disk-copy-server.test.mjs
after(() => site?.close());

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
  site.api.closeAllConnections(); mode = 'ok';
  await quiet(); // web ghi nhan cac luot bi dut
  await jump(31_000); // qua 30 giay nghi
  await get(TOA); await quiet(); // het nghi: luot dau chi tham do, trang con la ban luu
  for (const p of [TOA, BLOG, MAP]) { await get(p); await quiet(); assert.match((await get(p)).body, /doi[ -]2/, p); } // luot dau ra ban luu ngay va hoi Admin o nen (viec 44)
  assert.equal(JSON.parse((await get('/healthz')).body).api.state, 'ok');
  assert.equal(site.kid.exitCode, null);
});

// ---- Admin tra 302 dang nhap cho MOI dia chi (api-gone.mjs)
const HUB = '/vi/cho-thue-can-ho/ha-noi', health = async () => JSON.parse((await get('/healthz')).body);
const robots = async () => { await new Promise((r) => setTimeout(r, 5200)); try { return JSON.parse(fs.readFileSync(path.join(site.data, 'project-robots.json'), 'utf8')); } catch { return {}; } };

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
  await jump(61_000); await get(HOME); await get(BLOG); // menu.mjs giu menu 60 giay, post-list.mjs 60 giay sau moi hoi lai danh sach bai
  assert.equal((await health()).api.state, 'ok');
  assert.deepEqual(Object.values(await robots()).filter((v) => v.n === 1), []);
});

test('/healthz bao Admin thieu ban ghi trang tinh o ngon ngu nao, ke ca khi trang hien ban du phong', async () => {
  assert.deepEqual((await health()).provinceTitle, { default: [], fallback: [], unseen: ['vi', 'en', 'ja'] });
  // Chi muc can ho tat trong phep thu nay (PP_INDEX=0) -> danh sach hoi API; chi quan tam tieu de
  assert.equal((await get(HUB)).status, 200); assert.equal((await get('/en/rental-apartment/ha-noi')).status, 200);
  assert.deepEqual((await health()).provinceTitle, { default: ['en'], fallback: ['en'], unseen: ['ja'] });
});
