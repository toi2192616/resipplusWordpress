// Viec 83 (30/12/2026): chay web that ben canh Admin gia (chi 127.0.0.1). Luat chi tiet: visit-log.test.mjs; phan trinh duyet: visit-log-browser.test.mjs.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', KEY = 'khoa-thu-1234567890';
const C = '11111111-2222-4333-8444-555555555555', V = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const DIR = 'cho-thue-can-ho/ha-noi/quan-ba-dinh', DIRE = 'rental-apartment/ha-noi/ba-dinh-district', H = 'https://propertyplus.com.vn';
let mode = 'ok', site; const got = []; let live = 0, most = 0; const held = [];
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), en = /^\/en\//.test(u.pathname);
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (u.pathname === '/Visit/SaveBatch') {
    let b = ''; q.on('data', (x) => { b += x; }).on('end', () => {
      live++; most = Math.max(most, live); s.once('close', () => { live--; });
      got.push({ rows: JSON.parse(b).rows, key: q.headers['x-visit-key'], type: q.headers['content-type'], method: q.method });
      if (mode === 'treo') return held.push(s);
      if (mode === 'loi') { s.writeHead(302, { Location: '/Error' }); return s.end(); }
      return J({ ok: mode === 'ok' });
    });
    return undefined;
  }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [] });
  if (/_GetApartments/.test(u.pathname)) return J({ result: { total_count: 0, listApartments: [] } });
  if (/Project\/Detail/.test(u.pathname)) return J({ result: id === 11 ? { projectDetail: { projectId: 11, projectName: en ? 'Ngoc Khanh Apt' : 'Ngọc Khánh Apt', lat: 21, lng: 105 }, dataSelected: { id: 1, title: 'Ngoc Khanh Apt', content: '' }, hrefVi: `/vi/${DIR}/ngoc-khanh-apt-11`, hrefEn: `/en/${DIRE}/ngoc-khanh-apt-11`, hrefJa: `/ja/${DIRE}/ngoc-khanh-apt-11` } : {} });
  return J({ result: {} });
};
const unit = (id) => ({ id, pid: 11, order: id, project: 'Ngoc Khanh Apt', building: 'Ngoc Khanh Apt', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1000, priceTo: 0, area: id, beds: 1, baths: 1, type: 1, lat: 21.03, lng: 105.81, photo: `${H}/Photos/a.jpg`, photoSmall: '', addr: '', href: `${DIRE}/ngoc-khanh-apt/${id}` });
const seed = () => {
  const row = (n, q, p) => [[11, n, q, p]];
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: row('Ngọc Khánh Apt', 'Quận Ba Đình', `${DIR}/ngoc-khanh-apt-11`), en: row('Ngoc Khanh Apt', 'Ba Dinh District', `${DIRE}/ngoc-khanh-apt-11`), ja: row('Ngoc Khanh Apt', 'バーディン区', `${DIRE}/ngoc-khanh-apt-11`) }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 2, items: [101, 102].map(unit), jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
};
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0', PP_NOINDEX: '', PP_ORIGIN: '', PP_LIVE_FORMS: '1', PP_VISIT_LOG: '', PP_VISIT_KEY: KEY, PP_VISIT_MS: '50', PP_VISIT_LIMIT: '20' }); seed(); await site.start(); });
after(async () => { await site?.close(); });
beforeEach(() => { mode = 'ok'; });

let ip = 0;
const body = (x = {}) => JSON.stringify({ k: ['View'], c: C, v: V, p: '/en', n: 'Other|Trang chủ', l: 'en', ref: 'google.com', us: '', um: '', uc: '', ad: 0, d: 'Mobile', ...x });
const send = (b = body(), h = {}, method = 'POST') => site.call('/api/visit', { method, body: method === 'GET' ? undefined : b, headers: { 'User-Agent': UA, 'X-Forwarded-For': `10.1.${ip >> 8}.${ip++ & 255}`, 'Sec-Fetch-Site': 'same-origin', ...h } });
const until = async (ok, ms = 6000) => { for (const end = Date.now() + ms; Date.now() < end;) { const x = await ok(); if (x) return x; await new Promise((r) => setTimeout(r, 25)); } throw new Error('khong thay'); };
const stats = async () => (await site.health()).visitLog;
const idle = () => until(async () => (await stats()).waiting === 0);

test('goi hop le: tra 204 rong, Admin nhan dung dang, kem khoa; khoa khong co o /healthz hay trong trang', async () => {
  const n = got.length, r = await send(body({ k: ['View', 'Zalo'], ad: 1 }), { 'X-Forwarded-For': '::ffff:203.0.113.9, 10.0.0.1' });
  assert.equal(r.status, 204); assert.equal(await r.text(), ''); assert.match(r.headers.get('cache-control'), /no-store/);
  const g = await until(() => got[n]);
  assert.equal(g.method, 'POST'); assert.match(g.type, /application\/json; charset=utf-8/); assert.equal(g.key, KEY);
  assert.deepEqual(g.rows.map((x) => [x.k, x.c, x.v, x.p, x.pk, x.n, x.l, x.ref, x.ad, x.d, x.b, x.ip]), ['View', 'Zalo'].map((k) => [k, C, V, '/en', 'Other', 'Trang chủ', 'en', 'google.com', true, 'Mobile', 'iPhone 18 Safari 18', '203.0.113.9']));
  assert.ok(Math.abs(Date.parse(g.rows[1].t) - Date.now()) < 5000); assert.match(g.rows[0].t, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  await idle(); const h = await site.get('/healthz'); assert.ok(!h.body.includes(KEY)); assert.equal((await stats()).state, 'on'); assert.ok(!(await site.get('/')).body.includes(KEY));
});

test('yeu cau tu trang khac 403, GET 405, goi qua lon 413; may tu dong, JSON hong, o sai: 204 nhung khong ghi', async () => {
  await idle(); const n = got.length;
  assert.equal((await send(body(), { 'Sec-Fetch-Site': 'cross-site' })).status, 403); assert.equal((await send(body(), { Origin: 'https://la.vn' })).status, 403);
  assert.equal((await send('', {}, 'GET')).status, 405); assert.equal((await send(body({ n: 'Other|' + 'x'.repeat(9000) }))).status, 413);
  for (const [b, h] of [[body(), { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }], ['{hong', {}], ['', {}], [body({ k: ['Mua'] }), {}]]) assert.equal((await send(b, h)).status, 204);
  await new Promise((r) => setTimeout(r, 200)); assert.equal(got.length, n); assert.equal((await stats()).waiting, 0);
});

test('gioi han theo IP: ban lien tuc tu mot IP thi phan vuot bi bo, IP khac khong anh huong', async () => {
  await idle(); const n = got.flatMap((g) => g.rows).length, one = { 'X-Forwarded-For': '198.51.100.7' };
  for (let i = 0; i < 30; i++) assert.equal((await send(body(), one)).status, 204);
  await send(); await idle(); assert.equal(got.flatMap((g) => g.rows).length - n, 21);
});

test('Admin treo: trang va /api/visit van nhanh, chi mot goi dang gui, moi goi toi da 100 dong', async () => {
  await idle(); mode = 'treo'; most = 0; const n = got.length;
  await send(); await until(() => got[n]);
  const t = performance.now(); await Promise.all(Array.from({ length: 130 }, () => send())); const each = (performance.now() - t) / 130;
  assert.ok(each < 100, `moi goi ${Math.round(each)} ms`); assert.ok((await site.get('/vi/lien-he')).s < 2);
  await new Promise((r) => setTimeout(r, 300)); assert.equal(got.length, n + 1); assert.equal(most, 1); assert.equal((await stats()).waiting, 131);
  mode = 'ok'; for (const s of held.splice(0)) { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end('{"ok":true}'); }
  await idle(); assert.deepEqual(got.slice(n).map((g) => g.rows.length), [1, 100, 30]); assert.equal(most, 1);
});

test('Admin chua co cong nhan (chuyen huong toi trang loi) hoac tra ok=false: giu lai, sau do gui lai cung ma dong', async () => {
  for (const m of ['loi', 'false']) {
    await idle(); mode = m; const n = got.length; await send(); await until(async () => (await stats()).state === 'retrying');
    await new Promise((r) => setTimeout(r, 200)); assert.equal(got.length, n + 1); assert.equal((await stats()).waiting, 1); // chua toi luc thu lai
    mode = 'ok'; await site.jump(31_000); await idle();
    assert.equal(got.length, n + 2); assert.equal(got[n].rows[0].id, got[n + 1].rows[0].id); assert.equal((await stats()).state, 'on');
  }
});

const attr = (h) => (/ data-visit="([^"]*)" data-visit-js="([^"]*)"/.exec(h) || []);
const PAGES = { '/': 'Other|Trang chủ', '/vi': 'Other|Trang chủ', '/vi/lien-he': 'Other|Liên hệ', '/en/contact': 'Other|Liên hệ', '/vi/cho-thue-can-ho': 'List|Danh sách căn hộ', [`/vi/${DIR}/ngoc-khanh-apt-11`]: 'Unit|Tòa Ngọc Khánh Apt', [`/en/${DIRE}/ngoc-khanh-apt-11`]: 'Unit|Tòa Ngọc Khánh Apt', '/en/khong-co-trang-nay': 'Other|Trang không tìm thấy' };
const seen = {};
test('trang co san loai va ten do may chu dat, tieng Viet ca o ban Anh; trang cam on khong ghi', async () => {
  for (const [p, want] of Object.entries(PAGES)) { const r = await site.get(p); assert.equal(attr(r.body)[1], want, `${p} ${r.status} ${r.h.get('location') || ''}`); assert.match(attr(r.body)[2], /^\/assets\/js\/visit-log\.js\?v=/); seen[p] = r.body; }
  const js = await site.get(attr(seen['/'])[2]); assert.equal(js.status, 200); assert.match(js.h.get('cache-control'), /immutable/);
  assert.equal(attr((await site.get('/Apartment/IssueLeaseApartmentSuccses')).body).length, 0);
});

test('chua dat khoa thi khong gui dau yeu cau X-Visit-Key', async () => {
  await site.stop(); seed(); await site.start({ PP_VISIT_KEY: '' }); const n = got.length; await send(); assert.equal((await until(() => got[n])).key, undefined);
});

test('ban thu, may dev, loikaka hoac PP_VISIT_LOG=0: trang giong het truoc, /api/visit 404, khong goi Admin', async () => {
  for (const [env, why] of [[{ PP_VISIT_LOG: '0' }, /PP_VISIT_LOG/], [{ PP_LIVE_FORMS: '' }, /PP_LIVE_FORMS/], [{ PP_NOINDEX: '1' }, /PP_NOINDEX/]]) {
    await site.stop(); seed(); await site.start(env); const n = got.length;
    const s = await stats(); assert.equal(s.state, 'off'); assert.match(s.why, why); assert.equal((await send()).status, 404);
    for (const p of ['/', '/vi/lien-he']) { const h = (await site.get(p)).body; assert.ok(!/data-visit|visit-log/.test(h)); if (env.PP_VISIT_LOG) assert.equal(h, seen[p].replace(/ data-visit="[^"]*" data-visit-js="[^"]*"/, '')); }
    await new Promise((r) => setTimeout(r, 150)); assert.equal(got.length, n);
  }
});
