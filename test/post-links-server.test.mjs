// Ba cho dan khach sang bai viet, lay tu danh sach bai trong bo nho (src/post-list.mjs, 24/12/2026): dong dan o /buildings (viec 34).
// Phan cuoi chay web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

process.env.PP_INDEX = '0'; // tien trinh thu khong doc chi muc that, khong quet Admin that
const { readPosts, cleanTitle } = await import('../src/post-list.mjs');

const TAKE = 16;
/** Danh sach gia: chia trang nhu Admin (16 bai mot trang). */
const pageOf = (rows, page) => ({ take: TAKE, totalItem: rows.length, listBlog: rows.slice((page - 1) * TAKE, page * TAKE) });
const row = (id, l, o = {}) => ({ id, title: `Bai ${id} ${l}`, alias: `bai-${id}-${l}`, img: `Files/${id}-${l}.jpg`, ...o });

test('doc het cac trang; bo dong ban dich, bai an, bai thieu dia chi; thieu mot trang hoac rong = chua doc duoc', async () => {
  const rows = Array.from({ length: 40 }, (_, i) => row(i + 1, 'vi'));
  Object.assign(rows[2], { idParent: 9 }); Object.assign(rows[3], { isHienThi: false }); Object.assign(rows[4], { alias: '' });
  const asked = [], get = async (l, cat, p) => { asked.push([l, cat, p]); return pageOf(rows, p); };
  const m = await readPosts('vi', get);
  assert.deepEqual(asked, [['vi', '', 1], ['vi', '', 2], ['vi', '', 3]]);
  assert.equal(m.size, 37); assert.ok(m.has(40) && !m.has(3) && !m.has(4) && !m.has(5));
  for (const bad of [undefined, null, {}]) assert.equal(await readPosts('vi', async (l, c, p) => (p === 3 ? bad : pageOf(rows, p))), null);
  assert.equal(await readPosts('vi', async () => pageOf([], 1)), null);
  assert.equal(await readPosts('vi', async () => undefined), null);
  assert.equal(cleanTitle('Bài A | Property Plus'), 'Bài A'); assert.equal(cleanTitle('記事｜プロパティプラス'), '記事');
});

// ---------- Trang that
const S = { mode: 'ok', hidden: new Set(), calls: 0 };
const IDS = [...Array(30).keys()].map((i) => 201 + i).concat(236, 283);
const redirects = [{ id: 1, isActive: true, alias: '/en/blog/bai-236-en-236', aliasRedirect: '/en/blogs' }];
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1] || '', id = Number(u.searchParams.get('id'));
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/Blogs\/GetIndex/.test(u.pathname)) {
    S.calls++;
    if (S.mode === 'loi') { s.writeHead(500); return s.end('loi'); }
    if (S.mode === 'treo') return;
    return J({ result: pageOf(IDS.filter((i) => !S.hidden.has(i)).map((i) => row(i, l)), Number(u.searchParams.get('page')) || 1) });
  }
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? redirects : {} });
};
const unit = (id, pid) => ({ id, pid, order: id, project: `Toa ${pid}`, dslug: 'ba-dinh-district', dname: 'Ba Đình District', price: 900, area: 60, beds: 1, type: 1, lat: 21.03, lng: 105.81, href: `rental-apartment/ha-noi/ba-dinh-district/toa-${pid}/${id}` });
let site;
before(async () => {
  site = await testSite(admin, { PP_COPY_MB: '0', PP_INDEX: '' });
  const items = [unit(1, 1), unit(2, 2)];
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 2, items, viFallback: { 1: 'cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-1', 2: 'cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-2' }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const restart = async (mode) => { await site.stop(); S.mode = mode; S.calls = 0; await site.start(); };
const more = (h) => /<p class="phead__more">.*?<\/p>/.exec(h)?.[0] || '';

test('/buildings: dong dan sang bai 236 dung ngon ngu, nam duoi cau gioi thieu; bai da chuyen huong thi khong co dong', async () => {
  const vi = (await site.get('/vi/buildings')).body, ja = (await site.get('/ja/buildings')).body;
  assert.equal(more(vi), '<p class="phead__more">Bạn tìm nhà mới xây? Xem <a href="/vi/blog/bai-236-vi-236">căn hộ mới bàn giao ở Hà Nội</a>, xếp theo năm hoàn thành.</p>');
  assert.match(more(ja), /href="\/ja\/blog\/bai-236-ja-236">ハノイの新しい賃貸物件<\/a>をご覧ください。/);
  assert.ok(vi.indexOf('phead__lead') < vi.indexOf('phead__more') && vi.indexOf('phead__more') < vi.indexOf('bdir__tools'));
  assert.equal(more((await site.get('/en/buildings')).body), ''); // ban Anh cua bai 236 nam trong bang chuyen huong
});

test('/buildings: trang ket qua tim khong co dong dan; danh sach bai chi doc mot lan cho nhieu luot xem', async () => {
  const n = S.calls, r = await site.get('/vi/buildings?q=toa');
  assert.equal(r.status, 200); assert.match(r.body, /class="rs"/); assert.equal(more(r.body), '');
  for (let i = 0; i < 3; i++) assert.ok(more((await site.get('/vi/buildings')).body));
  assert.equal(S.calls, n);
});

test('/buildings: bai bi tat trong Admin -> mat dong dan sau khi danh sach duoc doc lai; Admin loi thi giu ban cu', async () => {
  S.hidden.add(236); await site.jump(11 * 60_000);
  await site.get('/vi/buildings'); await new Promise((r) => setTimeout(r, 300)); // luot nay kich doc lai o nen
  assert.equal(more((await site.get('/vi/buildings')).body), '');
  S.hidden.clear(); await site.jump(11 * 60_000); await site.get('/vi/buildings'); await new Promise((r) => setTimeout(r, 300));
  assert.ok(more((await site.get('/vi/buildings')).body));
  S.mode = 'loi'; await site.jump(11 * 60_000); await site.get('/vi/buildings'); await new Promise((r) => setTimeout(r, 300));
  assert.ok(more((await site.get('/vi/buildings')).body));
});

test('vua khoi dong ma Admin loi hoac treo: trang van 200, khong co dong dan, khong bi cham', async () => {
  for (const mode of ['loi', 'treo']) {
    await restart(mode);
    const a = await site.get('/vi/buildings'), b = await site.get('/vi/buildings');
    for (const r of [a, b]) { assert.equal(r.status, 200); assert.equal(more(r.body), ''); }
    assert.ok(a.s < 4, `${mode}: ${a.s}`); assert.ok(b.s < 1, `${mode}: ${b.s}`);
  }
  await restart('ok');
});
