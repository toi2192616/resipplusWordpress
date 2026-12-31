// Viec 87 (31/12/2026): sitemap_quan / sitemap_type khong phat dong thua o lan doc dau (moi khoi dong, moi dang hang tram bai toa), va so ghi con lai
// qua lan khoi dong lai. Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', V = '/vi/cho-thue-can-ho/ha-noi/', E = '/en/rental-apartment/ha-noi/', J = '/ja/rental-apartment/ha-noi/';
const TEXT = `<p>${'Bai viet dai cua trang nay. '.repeat(20)}</p>`;
// Dung bang trang web that tra ngay 31/12: sitemap_quan 72 dong, sitemap_type 66 dong.
const DIST = ['tay-ho', 'ba-dinh', 'dong-da', 'cau-giay', 'hoan-kiem', 'hai-ba-trung', 'nam-tu-liem', 'bac-tu-liem', 'hoang-mai', 'thanh-xuan', 'long-bien'];
const BEDS_VI = ['studio', '01-phong-ngu', '2-phong-ngu', '3-phong-ngu', '04-phong-ngu'];
const KIND = ['luxury-apartment', 'studio-apartment-hanoi', 'truc-bac-area', 'Japanese-area', 'dao-tan-linh-lang-kim-ma-area', 'cheap-apartments', 'condo', 'ciputra-area', 'times-city-park-hill-area',
  '1-bedroom-apartment-hanoi', '2-bedroom-apartment-hanoi', '3-bedroom-apartment-hanoi', '4-bedroom-apartment-hanoi', 'lake-view', 'easy-access-to-japanese-school-hanoi',
  'easy-access-to-industrial-parks', 'shopping-area', 'gym-swimming-pool', 'serviced-apartment'];
const EN = [...DIST.map((d) => `${E}${d}-district`), ...KIND.map((a) => E + a)];
const JA = [...DIST.map((d) => `${J}${d}-district`), ...[...KIND, 'west-lake-area'].map((a) => J + (a === 'easy-access-to-japanese-school-hanoi' ? 'Easy-access-to-Japanese-School-Hanoi' : a))];
const QUAN = [...DIST.map((d) => `${V}quan-${d}`), ...EN, ...JA], TYPE = [...BEDS_VI.map((a) => V + a), ...EN, ...JA];
// 300 trang tong quan toa moi: mot nua dan ve trang du an (co can trong chi muc), mot nua Admin tat o Index. Ten ngan lan ten dai.
const NEW = Array.from({ length: 300 }, (_, i) => `${[V, E, J][i % 3]}${i % 4 < 2 ? `toa-moi-${i}` : `overview-of-apartments-for-rent-in-new-building-${i}`}`);
const CANON = (i) => i % 2 === 0;
// Trang moi that ma goi web chua biet ten: lan dau tam chua dua vao, hoi xong thi co.
const LATE = `${E}my-dinh-living`;
const mixed = (real) => [...NEW.slice(0, 150), ...real, LATE, ...NEW.slice(150)];

let asked = [], broken = false, off = new Set(), site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), O = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const map = /sitemap_(quan|type)/.exec(u.pathname);
  if (map) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end(`<urlset>${mixed(map[1] === 'quan' ? QUAN : TYPE).map((p) => `<url><loc>${H}${p}</loc></url>`).join('')}</urlset>`); }
  if (/Reference\/GetIndex$/.test(u.pathname)) {
    const l = u.pathname.split('/')[1], a = u.searchParams.get('alias'), key = `${{ vi: V, en: E, ja: J }[l]}${a}`, i = NEW.indexOf(key);
    asked.push(key);
    if (broken) { s.writeHead(500); return s.end('loi'); }
    if (i < 0 && !QUAN.includes(key) && !TYPE.includes(key) && key !== LATE) { s.writeHead(302, { Location: '/admin/Login/Index' }); return s.end(); }
    const d = i < 0 ? { loai: '1' } : { loai: '4', idApi: 5000 + i, isIndex: CANON(i) };
    return O({ result: { dataSelected: { id: 5, title: 'Tieu de', metaTitle: 'Tieu de', subTitle: 'Khu vuc', isIndex: !off.has(key), alias: a, aliasVi: a, aliasEn: a, aliasJa: a, content: TEXT, ...d }, filter: i < 0 ? { district: 'Long Biên' } : { project_id: 5000 + i } } });
  }
  return O({ result: {} });
};
const seed = () => {
  const items = [], viFallback = {};
  NEW.forEach((p, i) => {
    if (!CANON(i)) return;
    const pid = 5000 + i, id = 90000 + i;
    items.push({ id, pid, order: i, project: `Toa ${i}`, building: '', floor: '3', dslug: 'cau-giay-district', dname: 'Cau Giay District', price: 900, priceTo: 0, area: 55, beds: 1, baths: 1, type: 1, lat: 21.03, lng: 105.8, photo: '', photoSmall: '',
      addr: '', href: `rental-apartment/ha-noi/cau-giay-district/toa-${i}/${id}` });
    viFallback[pid] = `cho-thue-can-ho/ha-noi/quan-cau-giay/toa-${i}/${id}`;
  });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const file = () => path.join(site.data, 'landing-canon.json');
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' }); seed(); await site.start(); });
after(() => site?.close());
const inMap = async (n) => { const r = await site.get(`/sitemaps/sitemap_${n}.xml`); assert.equal(r.status, 200); return [...r.body.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => decodeURIComponent(m[1].slice(H.length))); };
const settle = async (n, want) => { let got; for (let i = 0; i < 200; i++) { got = await inMap(n); if (got.join() === want.join()) break; await wait(50); } return got; };

test('lan doc dau, chua biet gi: du 72 trang quan va 66 trang loai can, khong dong nao trong 300 trang tong quan moi', async () => {
  assert.equal(QUAN.length, 72); assert.equal(TYPE.length, 66);
  assert.deepEqual(await inMap('quan'), QUAN);
  assert.deepEqual(await inMap('type'), TYPE);
});
test('hoi xong: trang that chua co ten trong goi duoc dua vao, 300 trang tong quan van khong', async () => {
  assert.deepEqual(await settle('quan', [...QUAN, LATE]), [...QUAN, LATE]);
  assert.deepEqual(await settle('type', [...TYPE, LATE]), [...TYPE, LATE]);
});
test('khoi dong lai van nho, khong hoi Admin lai; dia chi bua khach go khong vao so', async () => {
  assert.equal((await site.get(`${E}khong-co-that-123`)).status, 404);
  // Moi lan chi mot dot hoi: doc lai hai tep de cac trang con sot (so phong ngu chi co o sitemap_type) duoc hoi not.
  await wait(500); await inMap('quan'); await inMap('type');
  await wait(5600); // so ghi tre 5 giay
  const saved = Object.keys(JSON.parse(fs.readFileSync(file(), 'utf8')));
  assert.equal(saved.length, 300 + 77 + 1);
  assert.ok(!saved.some((k) => k.includes('khong-co-that')));
  await site.stop(); asked = []; await site.start();
  assert.deepEqual(await inMap('quan'), [...QUAN, LATE]);
  assert.deepEqual(await inMap('type'), [...TYPE, LATE]);
  await wait(200);
  assert.deepEqual(asked, []);
});
test('ghi qua 7 ngay: van dung trong luc cho, hoi lai o nen roi moi doi; Admin loi thi giu nguyen', async () => {
  broken = true; await site.jump(8 * 24 * 3600 * 1000);
  asked = [];
  assert.deepEqual(await inMap('quan'), [...QUAN, LATE]);
  await wait(500);
  assert.ok(asked.length > 0, 'phai hoi lai');
  assert.deepEqual(await inMap('quan'), [...QUAN, LATE]);
  broken = false; off = new Set([`${E}condo`]); await site.jump(31 * 60_000);
  const want = [...QUAN, LATE].filter((p) => p !== `${E}condo`);
  assert.deepEqual(await settle('quan', want), want);
  off = new Set();
});
test('tep so ghi hong: coi nhu chua biet gi, van khong co dong thua', async () => {
  await site.stop();
  fs.writeFileSync(file(), '{"en|ha-noi|condo":{"n":1,"t":');
  await site.start();
  assert.deepEqual(await inMap('quan'), QUAN);
});
