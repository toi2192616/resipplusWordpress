// Viec 35 (24/12/2026): "?paged=N", "?sort=N" cua web WordPress cu -> 1 buoc 301 ve trang chinh; trang /page/N chi con danh sach (noindex, khong bai viet).
// Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { dropOldListQuery } from '../src/redirects.mjs';

const ART = `<h2>Muc mot</h2><p>${'BAIVIETDAI noi dung. '.repeat(40)}</p><h2>Muc hai</h2><p>${'BAIVIETDAI tiep. '.repeat(40)}</p>`;
const REC = [
  { id: 1200, loai: '9', title: 'Cho thuê chung cư Hà Nội', aliasVi: 'can-ho-chung-cu', aliasEn: 'condo', aliasJa: 'condo' },
  { id: 1191, loai: '3', title: 'Khu Nhat', aliasVi: 'pho-nguoi-nhat', aliasEn: 'Japanese-area ', aliasJa: 'Japanese-area ' },
  { id: 7, loai: '1', title: 'Quan Tay Ho', aliasVi: 'quan-tay-ho', aliasEn: 'tay-ho-district', aliasJa: 'tay-ho-district' },
].map((x) => ({ ...x, subTitle: x.title, metaTitle: `${x.title} META`, description: '<p>GIOITHIEU ngan ve khu nay.</p>', content: ART, isIndex: true }));
const LOG = [['/en/rental-apartment/ha-noi/west-lake-area', '/en/rental-apartment/ha-noi/tay-ho-district'], ['/vi/du-an/toa-cu-5', '/vi/cho-thue-can-ho/ha-noi/quan-tay-ho/toa-5-5']];
const flat = (s) => String(s || '').trim().toLowerCase();
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1], J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: LOG.map(([alias, aliasRedirect], id) => ({ id, isActive: true, alias, aliasRedirect })) });
  if (/GetIndexProvince/.test(u.pathname)) return J({ result: { dataSelected: { id: 3, title: 'Ha Noi', content: ART, description: '<p>GIOITHIEU Ha Noi.</p>', isIndex: true } } });
  if (/Reference\/GetIndex$/.test(u.pathname)) { const k = { vi: 'aliasVi', en: 'aliasEn', ja: 'aliasJa' }[l]; return J({ result: { dataSelected: REC.find((x) => flat(x[k]) === flat(u.searchParams.get('alias'))) || null, filter: {} } }); }
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  const items = Array.from({ length: 80 }, (_, i) => ({ id: i + 1, pid: i + 1, order: i, project: `Toa ${i}`, building: '', floor: '3', dslug: 'tay-ho-district', dname: 'Tây Hồ District', price: 900, priceTo: 0, area: 60, beds: 1 + (i % 2), baths: 1, type: 1, lat: 21.06, lng: 105.82, photo: '', photoSmall: '', addr: '', href: `rental-apartment/ha-noi/tay-ho-district/toa-${i}/${i + 1}` }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 80, items, viFallback: {}, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const VI = '/vi/cho-thue-can-ho', EN = '/en/rental-apartment', JA = '/ja/rental-apartment';

test('dropOldListQuery: chi trang danh sach, bo paged va sort, giu nguyen van tham so khac', () => {
  const d = (p, s) => { const r = dropOldListQuery(p, s); return r && r.pathname + r.search; };
  assert.equal(d(`${VI}/ha-noi/x`, '?sort=2&paged=3'), `${VI}/ha-noi/x`);
  assert.equal(d(`${VI}/ha-noi/x/page/4`, '?paged=3&utm_source=a%20b&gclid=X_1'), `${VI}/ha-noi/x?utm_source=a%20b&gclid=X_1`);
  assert.equal(d(`${VI}/ha-noi/x/page/4`, '?sort=1'), `${VI}/ha-noi/x/page/4`); // chi sort: van trang do
  assert.equal(d(VI, '?PAGED=1'), VI); assert.equal(d(VI, '?paged='), VI); assert.equal(d(VI, '?paged'), VI);
  for (const [p, s] of [[VI, ''], [VI, '?bedroom_qty=2'], [VI, '?resort=1&sorted=2'], ['/api/finder', '?sort=2'], ['/vi/blogs', '?paged=2'], ['/', '?paged=2'], ['/vi/cho-thue-can-ho-x', '?sort=2']]) assert.equal(d(p, s), null, p + s);
  assert.equal(d(VI, '?%E0%A4%A=1&sort=2'), `${VI}?%E0%A4%A=1`); // tham so hong ma hoa: khong loi
});

const CASES = [
  [`${VI}/ha-noi/can-ho-chung-cu?sort=2&paged=3`, `${VI}/ha-noi/can-ho-chung-cu`],
  [`${EN}/ha-noi/condo?paged=2&sort=2`, `${EN}/ha-noi/condo`], [`${JA}/ha-noi/condo?paged=2`, `${JA}/ha-noi/condo`],
  [`${EN}/ha-noi?sort=2&paged=3`, `${EN}/ha-noi`], [`${VI}?paged=2`, VI], [`${JA}?sort=3`, JA],
  [`${VI}/ha-noi/quan-tay-ho?paged=6&sort=2&utm_source=x`, `${VI}/ha-noi/quan-tay-ho?utm_source=x`],
  [`${VI}/ha-noi/quan-tay-ho?paged=1`, `${VI}/ha-noi/quan-tay-ho`], [`${VI}/ha-noi/quan-tay-ho?paged=999`, `${VI}/ha-noi/quan-tay-ho`],
  [`${VI}/ha-noi/quan-tay-ho?bedroom_qty=2&paged=2&fbclid=Ab-1`, `${VI}/ha-noi/quan-tay-ho?bedroom_qty=2&fbclid=Ab-1`],
  [`${VI}/ha-noi/can-ho-chung-cu/page/2?sort=2`, `${VI}/ha-noi/can-ho-chung-cu/page/2`], [`${VI}/ha-noi/can-ho-chung-cu/page/2?paged=3`, `${VI}/ha-noi/can-ho-chung-cu`],
  [`${EN}/ha-noi/japanese-area?paged=2&sort=1`, `${EN}/ha-noi/Japanese-area`], ['/vi/cho-thue-can-ho/Ha-Noi/Quan-Tay-Ho?sort=2&gclid=Z', `${VI}/ha-noi/quan-tay-ho?gclid=Z`], // sai chu hoa thuong
  [`${EN}/ha-noi/west-lake-area?paged=4&sort=2`, `${EN}/ha-noi/tay-ho-district`], ['/vi/du-an/toa-cu-5?sort=2', `${VI}/ha-noi/quan-tay-ho/toa-5-5`], // bang chuyen huong
  ['/cho-thue-can-ho/ha-noi/quan-tay-ho?paged=2', `${VI}/ha-noi/quan-tay-ho`], ['/en/villa-for-rent/ha-noi?paged=2', `${EN}/ha-noi`],
];
test('301 dung mot buoc ve trang chinh, ke ca khi sai chu hoa thuong hoac nam trong bang chuyen huong', async () => {
  for (const [from, to] of CASES) {
    const r = await site.get(from); assert.equal(r.status, 301, from); assert.equal(r.h.get('location'), to, from);
    if (!/toa-5-5/.test(to)) assert.equal((await site.get(to)).status, 200, to);
  }
});
test('trang khong ton tai: tra dung ma loi, khong 301 roi moi 404; dia chi khong co tham so cu: khong chuyen', async () => {
  assert.equal((await site.get(`${VI}/ha-noi/khong-co-trang-nay?paged=2`)).status, 404);
  for (const p of [`${VI}/ha-noi/quan-tay-ho?bedroom_qty=2`, `${VI}/ha-noi/quan-tay-ho`, `${VI}/ha-noi/quan-tay-ho?utm_source=x`, `${VI}/ha-noi/quan-tay-ho/page/2`]) assert.equal((await site.get(p)).status, 200, p);
  const j = await site.get('/api/finder?lang=vi&base=/vi/cho-thue-can-ho&page=2&sort=2'); assert.equal(j.status, 200); assert.match(JSON.parse(j.body).html, /start="25"/);
});

const robots = (b) => /name="robots" content="([^"]*)/.exec(b)?.[1], h1 = (b) => /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(b)[1].replace(/<[^>]+>/g, '');
test('trang 2 tro di: khong bai viet, khong gioi thieu, H1 co so trang, noindex, khong hreflang, tu canonical, link ve trang dau', async () => {
  for (const [p, no, back] of [[`${VI}/ha-noi/can-ho-chung-cu`, / – Trang 2$/, 'Về trang đầu: Cho thuê chung cư Hà Nội'], [`${EN}/ha-noi/condo`, / – Page 2$/, 'Back to page 1: '], [`${JA}/ha-noi/condo`, /（2ページ目）$/, '1ページ目に戻る：'], [`${VI}/ha-noi`, / – Trang 2$/, 'Về trang đầu: '], [VI, / – Trang 2$/, 'Về trang đầu: ']]) {
    const one = await site.get(p), two = await site.get(`${p}/page/2`); assert.equal(two.status, 200, p);
    if (p !== VI) { assert.ok(one.body.includes('BAIVIETDAI') && one.body.includes('GIOITHIEU'), p); }
    assert.ok(!two.body.includes('BAIVIETDAI') && !two.body.includes('finder__article"') && !/class="finder__intro"/.test(two.body), p);
    assert.match(h1(two.body), no); assert.doesNotMatch(h1(one.body), /Trang 1|Page 1|1ページ/);
    assert.equal(robots(two.body), 'noindex, follow'); assert.match(robots(one.body), /^index, follow/);
    assert.ok(!/<link rel="alternate" hreflang/.test(two.body), p); if (p !== VI) assert.ok(/<link rel="alternate" hreflang/.test(one.body), p); // nut doi ngon ngu (<a hreflang>) van con
    assert.ok(two.body.includes(`rel="canonical" href="https://propertyplus.com.vn${p}/page/2"`), p);
    assert.ok(two.body.includes(`data-first><a href="${p}">${back}`), p); assert.ok(!one.body.includes('data-first'), p);
    assert.ok(two.body.includes(`href="${p}/page/3"`) && two.body.includes('class="plates" start="25"'), p); // danh sach + phan trang con nguyen
  }
});
test('nut doi ngon ngu o trang 2 van sang dung trang 2 cua ngon ngu kia; loc roi thi link ve trang dau giu bo loc', async () => {
  const b = (await site.get(`${VI}/ha-noi/can-ho-chung-cu/page/2`)).body; assert.ok(b.includes(`href="${EN}/ha-noi/condo/page/2"`)); assert.ok(b.includes(`href="${JA}/ha-noi/condo/page/2"`));
  const f = (await site.get(`${VI}/ha-noi/can-ho-chung-cu/page/2?bedroom_qty=1`)).body; assert.ok(f.includes(`data-first><a href="${VI}/ha-noi/can-ho-chung-cu?bedroom_qty=1">`));
});
