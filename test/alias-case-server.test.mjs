// Dia chi trang khu vuc / quan chi khac alias Admin o chu hoa, chu thuong hoac khoang trang -> 1 buoc 301 ve dung dang Admin (23/12/2026).
// Web that ben canh Admin gia (Admin khong phan biet hoa thuong, alias co dau cach cuoi nhu that). Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { adminAlias } from '../src/models.mjs';

const REC = [
  { id: 1191, loai: '3', title: 'Khu Nhat', aliasVi: 'pho-nguoi-nhat', aliasEn: 'Japanese-area ', aliasJa: 'Japanese-area ' },
  { id: 1300, loai: '3', title: 'Truong Nhat', aliasVi: 'thuan-tien-di-truong-quoc-te-nhat', aliasEn: 'easy-access-to-japanese-school-hanoi', aliasJa: 'Easy-access-to-Japanese-School-Hanoi' },
  { id: 7, loai: '1', title: 'Tay Ho', aliasVi: 'quan-tay-ho', aliasEn: 'tay-ho-district', aliasJa: 'tay-ho-district' },
  { id: 10, loai: '3', title: 'Fraser', aliasVi: 'fraser', aliasEn: 'fraser', aliasJa: '-フレイザー-51スアン\u3000ディエウ-' },
  { id: 9, loai: '3', title: 'Trong alias', aliasVi: '', aliasEn: '', aliasJa: '' },
].map((x) => ({ ...x, content: `<p>${'Bai viet. '.repeat(40)}</p>`, isIndex: true }));
// bang chuyen huong: dong tro toi dang chu thuong, va dong chi doi chu hoa thuong (dich trung khoa voi nguon)
const LOG = [['/en/japan-homes', '/en/rental-apartment/ha-noi/japanese-area'], ['/ja/rental-apartment/ha-noi/japanese-area', '/ja/rental-apartment/ha-noi/Japanese-area'], ['/ja/rental-apartment/ha-noi/Japanese-area', '/ja/rental-apartment/ha-noi/japanese-area']];
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
let site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1], J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: LOG.map(([alias, aliasRedirect], id) => ({ id, isActive: true, alias, aliasRedirect })) });
  if (/GetIndexProvince/.test(u.pathname)) return J({ result: { dataSelected: { id: 3, title: 'Ha Noi', content: 'x' } } });
  if (/Reference\/GetIndex$/.test(u.pathname)) {
    const a = flat(u.searchParams.get('alias')), k = { vi: 'aliasVi', en: 'aliasEn', ja: 'aliasJa' }[l];
    const r = a === 'trong-alias' ? REC.at(-1) : REC.find((x) => flat(x[k]) === a);
    return J({ result: { dataSelected: r || null, filter: {} } });
  }
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  const items = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, pid: i + 1, order: i, project: `Toa ${i}`, building: '', floor: '3', dslug: 'tay-ho-district', dname: 'Tây Hồ District', price: 900, priceTo: 0, area: 60, beds: 1, baths: 1, type: 1, lat: 21.06, lng: 105.82, photo: '', photoSmall: '', addr: '', href: `rental-apartment/ha-noi/tay-ho-district/toa-${i}/${i + 1}` }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 60, items, viFallback: {}, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

test('adminAlias: chi sua chu hoa thuong va khoang trang, khac hon the thi giu nguyen', () => {
  const d = REC[0];
  for (const a of ['japanese-area', 'JAPANESE-AREA', 'Japanese-area ', ' Japanese-area']) assert.equal(adminAlias('ja', d, a), 'Japanese-area');
  assert.equal(adminAlias('en', d, 'Japanese-area'), 'Japanese-area');
  const j = '-フレイザー-51スアン\u3000ディエウ-'; assert.equal(adminAlias('ja', { aliasJa: j }, j), j); assert.equal(adminAlias('ja', { aliasJa: j }, j.replace('\u3000', ' ')), j); // dau cach toan kho trong alias: giu nguyen van
  assert.equal(adminAlias('en', d, 'pho-nguoi-nhat'), 'pho-nguoi-nhat'); assert.equal(adminAlias('en', { aliasEn: '' }, 'X'), 'X'); assert.equal(adminAlias('en', null, 'X'), 'X');
});

const EN = '/en/rental-apartment/ha-noi', JA = '/ja/rental-apartment/ha-noi', VI = '/vi/cho-thue-can-ho/ha-noi';
const CASES = [
  [`${EN}/japanese-area`, `${EN}/Japanese-area`], [`${JA}/JAPANESE-AREA`, `${JA}/Japanese-area`], [`${JA}/Japanese-area%20`, `${JA}/Japanese-area`],
  [`${JA}/easy-access-to-japanese-school-hanoi`, `${JA}/Easy-access-to-Japanese-School-Hanoi`], [`${EN}/Easy-access-to-Japanese-School-Hanoi`, `${EN}/easy-access-to-japanese-school-hanoi`],
  [`${VI}/Quan-Tay-Ho`, `${VI}/quan-tay-ho`], [`${EN}/Tay-Ho-District`, `${EN}/tay-ho-district`],
  [`${EN}/japanese-area/page/2`, `${EN}/Japanese-area/page/2`], [`${EN}/japanese-area/page/2?bedroom_qty=1&budget=0-1000`, `${EN}/Japanese-area/page/2?bedroom_qty=1&budget=0-1000`],
  [`${JA}/japanese-area?bedroom_qty=2`, `${JA}/Japanese-area?bedroom_qty=2`],
  ['/en/rental-apartment/Ha-Noi/japanese-area', `${EN}/Japanese-area`], ['/vi/cho-thue-can-ho/Ha-Noi', VI], ['/vi/cho-thue-can-ho/HA-NOI/page/2?bedroom_qty=1', `${VI}/page/2?bedroom_qty=1`],
];
test('301 mot buoc ve dung dang Admin, giu so trang va tham so; dich 200, tu canonical', async () => {
  for (const [from, to] of CASES) {
    const r = await site.get(from); assert.equal(r.status, 301, from); assert.equal(r.h.get('location'), to, from);
    const d = await site.get(to); assert.equal(d.status, 200, to);
    if (!to.includes('?')) assert.ok(d.body.includes(`rel="canonical" href="https://propertyplus.com.vn${to}"`), to);
  }
});

test('dang dung va alias Admin de trong: khong chuyen huong; bang chuyen huong co dong chi khac hoa thuong khong tao vong lap', async () => {
  for (const p of [`${EN}/Japanese-area`, `${JA}/Japanese-area`, `${VI}/pho-nguoi-nhat`, `${EN}/tay-ho-district`, `${EN}/Trong-Alias`, EN, `${JA}/${encodeURIComponent('-フレイザー-51スアン\u3000ディエウ-')}`]) assert.equal((await site.get(p)).status, 200, p);
  let p = '/en/japan-homes', n = 0; for (let r; (r = await site.get(p)).status === 301; n++) { p = r.h.get('location'); assert.ok(n < 3, 'vong lap'); }
  assert.equal(p, `${EN}/Japanese-area`); assert.ok(n <= 2);
});

test('khong con hai dia chi cung noi dung trong hreflang va link cua trang', async () => {
  const r = await site.get(`${EN}/Japanese-area`); assert.ok(r.body.includes(`href="https://propertyplus.com.vn${JA}/Japanese-area"`)); assert.ok(!r.body.includes('/japanese-area"'));
});
