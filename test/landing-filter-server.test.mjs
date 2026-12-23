// Pham vi trang khu vuc / loai can theo bo loc Admin (23/12/2026), chay web that ben canh Admin gia: danh sach, ghim, so can, bang gia, JSON-LD, /api va
// phan trang cung mot pham vi. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

process.env.PP_INDEX = '0'; // tien trinh thu: khong doc chi muc that, khong quet Admin that (web chay thu ben duoi bat lai voi chi muc gia)
const { inScope, matchDistricts } = await import('../src/apt-index.mjs');
const { scopeFromReference, landingScope, onlyDistrict, runFinder, parseQuery } = await import('../src/finder-query.mjs');

const zone = (s, w, n, e) => JSON.stringify({ BlLocationLat: s, BlLocationLng: w, BrLocationLat: s, BrLocationLng: e, TlLocationLat: n, TlLocationLng: w, TrLocationLat: n, TrLocationLng: e });
// 60 toa Tay Ho gia cao + vai can dac biet
const unit = (id, o) => ({ id, pid: id, order: id, project: `Toa ${id}`, building: '', floor: '3', dslug: 'tay-ho-district', dname: 'Tây Hồ District', price: 2000, priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, lat: 21.06, lng: 105.82, photo: '', photoSmall: '', addr: '', href: `rental-apartment/ha-noi/${o?.dslug || 'tay-ho-district'}/toa-${id}/${id}`, ...o });
const ITEMS = [
  ...Array.from({ length: 60 }, (_, i) => unit(100 + i)),
  unit(1, { dslug: 'hoang-mai', dname: 'Hoang Mai District', lat: 20.98, lng: 105.86, price: 500, beds: 1, area: 45 }),
  unit(2, { dslug: 'hoang-mai', dname: 'Hoang Mai District', lat: 20.98, lng: 105.86, price: 900, beds: 1, area: 50 }),
  unit(3, { dslug: 'ba-dinh-district', lat: 21.045, lng: 105.84, price: 650, beds: 1, area: 49.5 }), // trong khung Truc Bach
  unit(4, { dslug: 'ba-dinh-district', lat: 21.045, lng: 105.84, price: 0, beds: 1, area: 0 }), // chua co gia, chua co dien tich
  unit(5, { dslug: 'ba-dinh-district', lat: 21.03, lng: 105.81, price: 13000, beds: 3, area: 200 }),
];
const TEXT = `<p>${'Bai viet dai cua trang nay. '.repeat(20)}</p>`;
const P = {
  'quan-hoang-mai': { loai: '1', aliasEn: 'hoang-mai-district', content: TEXT, f: { province: 'Hà Nội', district: 'Hoàng Mai', zone_stringify: zone(20.96, 105.84, 20.99, 105.88), price_to: 15000 } },
  'hoang-mai-district': { loai: '1', aliasEn: 'hoang-mai-district', content: TEXT, f: { province: 'Hà Nội', district: 'Hoàng Mai', price_to: 15000 } },
  'truc-bach': { loai: '3', aliasEn: 'truc-bac-area', content: TEXT, f: { zone_stringify: zone(21.0419, 105.8355, 21.0504, 105.8443), price_to: 12000 } },
  'can-ho-gia-re': { loai: '3', aliasEn: 'cheap-apartments', content: TEXT, f: { province: 'Hà Nội', price_to: 700 } },
  'can-ho-dich-vu': { loai: '3', aliasEn: 'serviced-apartment', content: TEXT, f: { province: 'Hà Nội', apartmentTypeList: '1', price_to: 12000 } },
  studio: { loai: '9', aliasEn: 'studio-apartment-hanoi', content: TEXT, f: { bedroom_qty: 1, area_to: 49, price_to: 12000 } },
  '01-phong-ngu': { loai: '9', aliasEn: '1-bedroom-apartment-hanoi', content: TEXT, f: { bedroom_qty: 1, area_from: 50, area_to: 1000 } },
  'quan-ha-dong': { loai: '1', aliasEn: null, content: '', f: {} },
  'quan-co-bai': { loai: '1', aliasEn: null, content: TEXT, f: {} },
};
let site; let down = false;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/Reference\/GetIndex$/.test(u.pathname)) {
    if (down) { s.writeHead(500); s.end('loi'); return; }
    const p = P[u.searchParams.get('alias')]; if (!p) { s.writeHead(302, { Location: '/admin/Login/Index' }); s.end(); return; }
    const { f, ...d } = p; return J({ result: { dataSelected: { id: 1, title: 'Tieu de Admin', metaTitle: 'Tieu de Admin', subTitle: 'Khu vuc', isIndex: true, ...d }, filter: f } });
  }
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [] });
  return J({ result: {} });
};
before(async () => {
  site = await testSite(admin, { PP_COPY_MB: '0', PP_INDEX: '' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: ITEMS.length, items: ITEMS, viFallback: Object.fromEntries(ITEMS.map((x) => [x.id, x.href.replace('rental-apartment', 'cho-thue-can-ho')])), jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const U = (alias, l = 'vi') => `/${l}/${l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment'}/ha-noi/${alias}`;
const read = async (alias, { l = 'vi', qs = '' } = {}) => {
  const r = await site.get(U(alias, l) + (qs ? '?' + qs : '')); assert.equal(r.status, 200, alias);
  const sum = /data-sum[^>]*>([^<]*)/.exec(r.body)[1], pids = [...r.body.matchAll(/class="plate" data-pid="(\d+)"/g)].map((m) => Number(m[1]));
  const pins = JSON.parse(/id="finder-data">([\s\S]*?)<\/script>/.exec(r.body)[1]).pins.map((p) => p.id);
  const ld = [...r.body.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat()).find((x) => x['@type'] === 'ItemList');
  const api = JSON.parse((await site.get(`/api/finder?lang=${l}&scope=${encodeURIComponent(alias)}&base=${encodeURIComponent(U(alias, l))}${qs ? '&' + qs : ''}`)).body);
  // moi khoi cua trang cung mot pham vi, va giong /api
  assert.deepEqual(pins, pids, `${alias}: ghim`); assert.deepEqual(api.pins.map((p) => p.id), pids, `${alias}: /api`); assert.equal(api.summary, sum, alias);
  assert.equal(ld?.itemListElement?.length || 0, pids.length, `${alias}: JSON-LD`);
  return { body: r.body, sum, pids, api, robots: /name="robots" content="([^"]*)/.exec(r.body)[1] };
};
const sorted = (a) => a.slice().sort((x, y) => x - y);

test('1. quan Hoang Mai: alias "hoang-mai-district", can mang slug "hoang-mai" -> van ra can; o chon quan va cau hoi cung slug that', async () => {
  for (const [a, l] of [['quan-hoang-mai', 'vi'], ['hoang-mai-district', 'en'], ['hoang-mai-district', 'ja']]) {
    const r = await read(a, { l }); assert.deepEqual(sorted(r.pids), [1, 2]); assert.equal(r.api.total, 2);
    assert.match(r.body, /<option value="hoang-mai" selected/); assert.match(r.body, /"@type":"FAQPage"/);
  }
});

test('1b. matchDistricts: khop theo phan loi, quan nhieu can truoc; khong khop thi giu nguyen', () => {
  const list = ['tay-ho-district', 'hoang-mai', 'hoang-mai-district'];
  assert.deepEqual(matchDistricts('quan-hoang-mai', list), ['hoang-mai', 'hoang-mai-district']);
  assert.deepEqual(matchDistricts('Tay-Ho-District', list), ['tay-ho-district']);
  assert.deepEqual(matchDistricts('bac-tu-liem-district', ['nam-tu-liem-district']), ['bac-tu-liem-district']);
});

test('2. trang co khung ban do ma khong co tinh -> chi can trong khung', async () => {
  const r = await read('truc-bach'); assert.deepEqual(sorted(r.pids), [3, 4]);
});

test('2b. khung hong -> khong co pham vi (nhu cu), khong lam hong trang', () => assert.deepEqual(scopeFromReference({ zone_stringify: '{hong' }), {}));

test('3. gia re: chi can tu 700 tro xuong, gia thap truoc, bo can chua co gia; tran 12000 / 15000 = khong gioi han', async () => {
  const r = await read('can-ho-gia-re'); assert.deepEqual(r.pids, [1, 3]);
  const s = await read('can-ho-dich-vu'); assert.equal(s.api.total, ITEMS.length); assert.equal(s.pids[0], 5, 'gia cao truoc, can 13.000 USD va can chua co gia van con');
  assert.equal(scopeFromReference({ price_to: 15000 }).priceTo, undefined); assert.equal(scopeFromReference({ price_to: 1500 }).sort, undefined);
});

test('4. studio va 1 phong ngu chia het cac can 1 phong ngu, khong trung, khong sot; can chua co dien tich o trang 1 phong ngu', async () => {
  const a = await read('studio'), b = await read('01-phong-ngu');
  assert.deepEqual(sorted(a.pids), [1, 3]); assert.deepEqual(sorted(b.pids), [2, 4]);
  const one = ITEMS.filter((x) => x.beds === 1).map((x) => x.id); assert.deepEqual(sorted([...a.pids, ...b.pids]), one);
});

test('5. trang quan Admin chua gan quan va chua co bai -> noindex, follow; co bai hoac co quan thi index', async () => {
  assert.equal((await read('quan-ha-dong')).robots, 'noindex, follow');
  assert.match((await read('quan-co-bai')).robots, /^index/); assert.match((await read('quan-hoang-mai')).robots, /^index/);
});

test('bo loc cua khach chi thu hep; khong khop thi moi tim tiep tren ca Ha Noi', async () => {
  const a = await read('01-phong-ngu', { qs: 'bedroom_qty=2' }); assert.deepEqual(a.pids, []);
  assert.match(a.body, /href="\/vi\/cho-thue-can-ho\?bedroom_qty=2"/); assert.match(a.api.html, /href="\/vi\/cho-thue-can-ho\?bedroom_qty=2"/);
  assert.deepEqual((await read('can-ho-gia-re', { qs: 'price_to=1000' })).pids, [1, 3]);
  assert.deepEqual((await read('can-ho-gia-re', { qs: 'price_from=600&price_to=1000' })).pids, [3]);
  assert.deepEqual((await read('truc-bach', { qs: 'bedroom_qty=3' })).pids, []);
});

test('/page/N vuot so trang moi -> 302 ve trang cuoi; Admin khong tra loi -> /api bao loi, khong liet ke ca Ha Noi', async () => {
  const r = await site.get(U('truc-bach') + '/page/9'); assert.equal(r.status, 302); assert.equal(r.h.get('location'), U('truc-bach'));
  const d = await site.get(U('can-ho-dich-vu') + '/page/9'); assert.equal(d.status, 302); assert.equal(d.h.get('location'), U('can-ho-dich-vu') + '/page/3');
  down = true; const e = await site.get('/api/finder?lang=en&scope=truc-bac-area'); down = false; assert.equal(e.status, 502);
});

test('ham thuan: landingScope, onlyDistrict, inScope', () => {
  const s = landingScope({ filter: { district: 'Quận Tây Hồ', price_to: 15000 }, dataSelected: {} }, 'quan-tay-ho'); assert.equal(onlyDistrict(s), 'tay-ho-district');
  assert.equal(onlyDistrict({ districts: new Set(['a']), priceTo: 700 }), ''); assert.equal(onlyDistrict({ beds: 1 }), '');
  assert.deepEqual(inScope(ITEMS, {}).length, ITEMS.length); assert.deepEqual(inScope(ITEMS, { priceFrom: 10000 }).map((x) => x.id), [5]);
});

test('chua co chi muc: goi API voi cung pham vi; bo loc trai pham vi -> khong co can nao, khong goi API', async () => {
  const real = globalThis.fetch, sent = [];
  globalThis.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return new Response(JSON.stringify({ result: { total_count: 0, listApartments: [] } }), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
  try {
    const go = async (rf, q = {}) => { sent.length = 0; const r = await runFinder('vi', parseQuery(q), landingScope({ filter: rf }, 'quan-x')); return [sent[0], r]; };
    let [b] = await go({ price_to: 700 }, { price_from: '500', price_to: '1000' }); assert.deepEqual([b.price_from, b.price_to, b.price_sort_type], [500, 700, 1]);
    [b] = await go({ province: 'Hà Nội', district: 'Quận Ba Đình', price_to: 15000 }); assert.deepEqual([b.district, b.price_to, b.price_sort_type], ['Quận Ba Đình', undefined, 2]);
    [b] = await go({ bedroom_qty: 1, area_to: 49 }); assert.deepEqual([b.bedroom_qty, b.area_to], [1, 49]);
    [b] = await go({ zone_stringify: zone(21.04, 105.83, 21.05, 105.84) }); assert.deepEqual([b.sw_lat, b.ne_lng], [21.04, 105.84]);
    for (const [rf, q] of [[{ bedroom_qty: 1 }, { bedroom_qty: '2' }], [{ price_to: 700 }, { price_from: '1000' }], [{ apartment_type: 2 }, { apartment_type: '1' }], [{ project_ids: '5' }, { project_id: '6' }]]) { const [x, r] = await go(rf, q); assert.equal(x, undefined); assert.equal(r.ok, true); assert.equal(r.total, 0); }
  } finally { globalThis.fetch = real; }
});
