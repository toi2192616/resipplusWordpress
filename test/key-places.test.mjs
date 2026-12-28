// Viec 76 (28/12/2026): bang duong chim bay toi 5 diem, cuoi phan "Quanh toa nha". Web that ben canh Admin gia, khong mo anh nao. Chay: node --test
import { test, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { testSite } from '../tools/test-site.mjs';

process.env.PP_API = 'http://127.0.0.1:9';
const { keyPlaces, keyPlacesHtml } = await import('../src/key-places.mjs');

const A = { id: 2375, lat: 21.0325, lng: 105.8171, provinceId: 1 }; // Lieu Giai
const rows = (h) => [...h.matchAll(/<dt>([^<]*)<\/dt><dd class="num">([^<]*)<\/dd>/g)].map((m) => [m[1], m[2]]);

test('du 5 diem, dung thu tu, dung ten ba thu tieng, ghi ro duong chim bay', () => {
  const en = keyPlacesHtml('en', A), vi = keyPlacesHtml('vi', A), ja = keyPlacesHtml('ja', A);
  assert.deepEqual(rows(en).map((r) => r[0]), ['Hoan Kiem Lake', 'The Japanese School of Hanoi', 'Embassy of Japan', 'Keangnam (My Dinh)', 'Noi Bai Airport']);
  assert.deepEqual(rows(vi).map((r) => r[0]), ['Hồ Hoàn Kiếm', 'Trường Nhật Bản Hà Nội', 'Đại sứ quán Nhật Bản', 'Keangnam (Mỹ Đình)', 'Sân bay Nội Bài']);
  assert.deepEqual(rows(ja).map((r) => r[0]), ['ホアンキエム湖', 'ハノイ日本人学校', '在ベトナム日本国大使館', 'Keangnam（ミーディン）', 'ノイバイ国際空港']);
  assert.match(vi, /Đường chim bay tới các điểm chính/); assert.match(en, /Straight-line distance to key places/); assert.match(ja, /主要スポットまでの直線距離/);
  assert.doesNotMatch(en, /<(a|img|script|link)\b/); // khong link, khong tai them gi
});
test('lam tron: duoi 1 km toi 10 m, tu 1 km mot so le; sat 1 km khong ra "1000 m"; tieng Viet dung dau phay', () => {
  const north = (km) => rows(keyPlacesHtml('en', { ...A, lat: 21.032949 + km / 110.6, lng: 105.815079 }))[2][1]; // cach Dai su quan dung km ve phia bac
  assert.equal(north(0.204), '200 m'); assert.equal(north(0.206), '210 m'); assert.equal(north(0.994), '990 m'); assert.equal(north(0.997), '1 km'); assert.equal(north(1.26), '1.3 km');
  assert.deepEqual(rows(keyPlacesHtml('vi', A)).map((r) => r[1]), ['3,7 km', '5 km', '220 m', '3,8 km', '20,7 km']);
  assert.deepEqual(rows(keyPlacesHtml('en', A)).map((r) => r[1]), rows(keyPlacesHtml('vi', A)).map((r) => r[1].replace(',', '.')));
});
test('khong hien: thieu toa do, ngoai Ha Noi, toa do sai; toa chinh la diem do thi bo dong do', () => {
  for (const x of [{ lat: 0, lng: 0 }, { lat: undefined }, { lng: NaN }, { provinceId: 2 }, { lat: 10.77, lng: 106.7 }]) assert.equal(keyPlacesHtml('en', { ...A, ...x }), '', JSON.stringify(x));
  assert.equal(keyPlaces({ ...A, provinceId: 0 }).length, 5); // Admin khong tra tinh: con dua vao toa do
  assert.deepEqual(keyPlaces({ ...A, lat: 21.0174, lng: 105.784 }).map((x) => x.name[1]), ['Hoan Kiem Lake', 'The Japanese School of Hanoi', 'Embassy of Japan', 'Noi Bai Airport']);
});
test('9 toa doi chung: khong hien toi het 20/01/2027, tu 21/01/2027 thi co', () => {
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-20T23:59:00+07:00') });
  try {
    for (const id of [1, 3, 32, 35, 80, 280, 283, 742, 927]) assert.equal(keyPlacesHtml('ja', { ...A, id }), '', id);
    mock.timers.setTime(Date.parse('2027-01-21T00:01:00+07:00'));
    for (const id of [1, 3, 32, 35, 80, 280, 283, 742, 927]) assert.equal(rows(keyPlacesHtml('ja', { ...A, id })).length, 5, id);
  } finally { mock.timers.reset(); }
});

let site;
const T = { 5001: { ...A, near: true }, 5002: { ...A, lat: 21.3, lng: 105.9 }, 5003: { near: true } }; // 5002: o Soc Son, khong co dia diem hay truong nao quanh; 5003: thieu toa do
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end('<urlset></urlset>'); }
  const m = T[id];
  if (/Project\/Detail/i.test(u.pathname) && m) return J({ result: { projectDetail: { projectId: id, projectName: `Toa Dep ${id}`, provinceId: 1, lat: m.lat, lng: m.lng, address: 'So 5 Lieu Giai', photoList: [],
    specialLocationList: m.near ? [{ id: 9, name: 'Cho Lieu Giai', type: 1, locationLat: 21.033, locationLng: 105.817, address: 'x' }] : [] }, dataSelected: { id: 1, title: `Toa Dep ${id}` } } });
  return J({ result: {} });
};
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' }); await site.start(); });
after(() => site?.close());
const sec = async (id) => { const r = await site.get(`/en/rental-apartment/ha-noi/ba-dinh-district/toa-dep-${id}-${id}`); assert.equal(r.status, 200); return /<section class="dsec" aria-labelledby="s-near">[\s\S]*?<\/section>/.exec(r.body)?.[0] || ''; };
test('trang toa: bang nam cuoi phan Quanh toa nha, sau ban do; toa khong co dia diem quanh van co bang; thieu toa do thi khong bang', async () => {
  const a = await sec(5001); assert.ok(a.indexOf('class="near') > 0 && a.indexOf('class="near') < a.indexOf('class="far"')); assert.match(a, /<\/dl><\/div><\/section>$/); assert.equal(rows(a).length, 5);
  const b = await sec(5002); assert.match(b, /Around the building<\/h2><div class="far">/); assert.equal(rows(b).length, 5);
  assert.doesNotMatch(await sec(5003), /class="far"/);
});
