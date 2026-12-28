// Viec 73 (28/12/2026): nhieu toa khac dia chi dung chung mot ten -> tieu de tu sinh va H1 co them so nha, ten duong. Toa khong trung ten, toa doi chung
// (data/blog-homes.json "rest"), tieu de va H1 viet tay trong Admin giu nguyen. So ten voi danh ba (data/building-directory.json), khong theo can trong. Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { projectTitle, streetBeside, titlePx } from '../src/seo-auto.mjs';
import { isResting, h1OnHold } from '../src/resting.mjs';

const ROOT = { vi: 'cho-thue-can-ho', en: 'rental-apartment', ja: 'rental-apartment' }, DIST = { vi: 'quan-hai-ba-trung', en: 'hai-ba-trung-district', ja: 'hai-ba-trung-district' };
const HOLD = 328, DNAME = { vi: 'Quận Hai Bà Trưng', en: 'Hai Bà Trưng', ja: 'ハイバーチュン区' }, REST = 283; // REST: toa doi chung; HOLD: ban Viet giu H1 toi het 22/01/2027
// ten: ban Viet khac nhau (1, 2) thi ban Viet khong tinh la trung
const T = {
  5001: { vi: 'Bảo Châu Building 1', x: 'Bao Chau Building', street: '146 Triệu Việt Vương' },
  5002: { vi: 'Bảo Châu Building 2', x: 'Bao Chau Building', street: '85 Bùi Thị Xuân', meta: 'Tieu de rieng cua Admin' },
  5003: { vi: 'Bảo Châu Building 3', x: 'Bao Chau Building', street: '139 Bùi Thị Xuân', title: 'Bao Chau Building near Thien Quang Lake' },
  5004: { vi: 'Grand Spring', x: 'Grand Spring', street: '20 Phạm huy Thông' },
  5005: { vi: 'Grand Spring', x: 'Grand Spring', street: '114 Xuân Diệu' },
  5006: { vi: 'Rieng Mot Minh', x: 'Rieng Mot Minh', street: '9 Tây Hồ' },
  5007: { vi: 'Het Can', x: 'Het Can', street: '7 Kim Mã' }, // cung ten voi 5008, 5008 da het can (khong con trong chi muc)
  5008: { vi: 'Het Can', x: 'Het Can', street: '8 Kim Mã' },
  5009: { vi: 'Rieng Mot Minh', x: 'Rieng Mot Minh', street: '15 Kim Mã' }, // toa moi, chua co trong danh ba
  [HOLD]: { vi: 'Grand Spring', x: 'Grand Spring', street: '114 Xuân Diệu' },
  [REST]: { vi: 'Grand Spring', x: 'Grand Spring', street: '3 Kim Mã' },
};
const latin = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const slug = (l, id) => `${latin(l === 'vi' ? T[id].vi : T[id].x).toLowerCase().replace(/ /g, '-')}-${id}`;
const url = (l, id) => `${ROOT[l]}/ha-noi/${DIST[l]}/${slug(l, id)}`;
const items = Object.keys(T).map(Number).filter((id) => id !== 5008).map((pid) => ({ id: pid * 10, pid, order: pid, project: T[pid].x, building: '', floor: '3', dslug: DIST.en, dname: DNAME.en, price: 900, priceTo: 0, area: 55, beds: 1, baths: 1, type: 1,
  lat: 21.01, lng: 105.85, photo: '', photoSmall: '', addr: '', href: `rental-apartment/ha-noi/${DIST.en}/${slug('en', pid).replace(/-\d+$/, '')}/${pid * 10}` }));
let site, calls = [];
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), l = /^\/(vi|en|ja)\//.exec(u.pathname)?.[1] || 'vi', b = T[id];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { s.writeHead(503); return s.end(); }
  if (!/Project\/Detail/.test(u.pathname)) return J({ result: {} });
  calls.push(id);
  const address = { vi: `Số ${b.street}, Hai Bà Trưng, Hà Nội`, en: `No. ${latin(b.street)}, Hai Ba Trung District, Hanoi`, ja: `ハノイ市ハイバーチュン区 ${latin(b.street)}` }[l];
  J({ result: { projectDetail: { projectId: id, projectName: l === 'vi' ? b.vi : b.x, projectResiType: 1, address, districtName: DNAME[l], districtNameEn: 'Hai Bà Trưng', provinceName: 'Hà Nội', lat: 21.01, lng: 105.85, photoList: [] },
    dataSelected: { id: 1, title: b.title || latin(l === 'vi' ? b.vi : b.x), metaTitle: b.meta || '', content: `<p>${'Bai viet. '.repeat(40)}</p>` } } });
};
before(async () => {
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  const smPath = Object.fromEntries(['vi', 'en', 'ja'].map((l) => [l, Object.fromEntries(Object.keys(T).map((id) => [id, url(l, id)]))]));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: {}, jaPath: smPath.ja, smPath }));
  const row = (l) => Object.keys(T).filter((id) => id !== '5009').map((id) => [Number(id), l === 'vi' ? T[id].vi : T[id].x, DNAME[l], url(l, id)]);
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ built: '2026-11-25', vi: row('vi'), en: row('en'), ja: row('ja'), shell: { vi: [], en: [], ja: [] } }));
  await site.start();
});
after(() => site?.close());
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const head = async (l, id) => {
  let u = `/${l}/${url(l, id)}`;
  for (let i = 0; i < 4; i++) {
    const r = await site.get(u);
    if (r.status === 200) return { title: text(/<title>([\s\S]*?)<\/title>/.exec(r.body)[1]), h1: text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(r.body)[1]).split(' | ')[0], canon: /rel="canonical" href="https?:\/\/[^/"]+([^"]*)"/.exec(r.body)[1] };
    assert.ok(r.status >= 300 && r.status < 400, `${u}: ${r.status}`); u = r.h.get('location');
  }
  throw new Error('chuyen huong vong');
};

test('trung ten: tieu de tu sinh va H1 co so nha, ten duong; dia chi trang khong doi', async () => {
  const en = await head('en', 5001), ja = await head('ja', 5001);
  assert.equal(en.title, 'Bao Chau Building, 146 Trieu Viet Vuong for Rent - Hai Ba Trung');
  assert.equal(en.h1, 'Bao Chau Building, 146 Trieu Viet Vuong');
  assert.equal(ja.title, 'Bao Chau Building（146 Trieu Viet Vuong）賃貸アパート - ハノイ ハイバーチュン区');
  assert.equal(ja.h1, 'Bao Chau Building, 146 Trieu Viet Vuong');
  assert.equal(en.canon, `/en/${url('en', 5001)}`);
  assert.equal((await head('vi', 5004)).h1, 'Grand Spring, 20 Phạm Huy Thông'); // Admin viet "huy" thuong
  assert.equal((await head('vi', 5005)).h1, 'Grand Spring, 114 Xuân Diệu');
  assert.match((await head('vi', 5005)).title, /Grand Spring - 114 Xuân Diệu/); // tieu de ban Viet san co dia chi, khong lap
});
test('tieu de Admin giu nguyen, H1 van them dia chi; H1 viet tay giu nguyen', async () => {
  const a = await head('en', 5002); assert.match(a.title, /^Tieu de rieng cua Admin/); assert.equal(a.h1, 'Bao Chau Building, 85 Bui Thi Xuan');
  const b = await head('en', 5003); assert.equal(b.h1, 'Bao Chau Building near Thien Quang Lake'); assert.match(b.title, /^Bao Chau Building near Thien Quang Lake/);
});
test('khong them dia chi: ten rieng, ten khac nhau o ban Viet, toa doi chung, trang dang cho do', async () => {
  for (const l of ['vi', 'en', 'ja']) { const r = await head(l, 5006); assert.equal(r.h1, 'Rieng Mot Minh', l); if (l !== 'vi') assert.doesNotMatch(r.title, /9 Tay Ho/); }
  assert.equal((await head('vi', 5001)).h1, 'Bảo Châu Building 1');
  for (const l of ['vi', 'en', 'ja']) assert.equal((await head(l, REST)).h1, isResting(REST) ? 'Grand Spring' : `Grand Spring, 3 Kim ${l === 'vi' ? 'Mã' : 'Ma'}`, l);
  assert.equal((await head('vi', HOLD)).h1, h1OnHold('vi', HOLD) ? 'Grand Spring' : 'Grand Spring, 114 Xuân Diệu');
  assert.equal((await head('en', HOLD)).h1, 'Grand Spring, 114 Xuan Dieu'); // chi ban Viet dang cho do
});
test('trang dang cho do: het ngay 22/01/2027 gio Ha Noi thi ap dung nhu toa khac', () => {
  assert.equal(h1OnHold('vi', 328, Date.parse('2027-01-22T23:59:00+07:00')), true);
  assert.equal(h1OnHold('vi', 328, Date.parse('2027-01-23T00:00:00+07:00')), false);
  assert.equal(h1OnHold('ja', 328, Date.parse('2027-01-10T00:00:00+07:00')), false); assert.equal(h1OnHold('vi', 552, Date.parse('2027-01-10T00:00:00+07:00')), false);
});
test('khong doi theo can trong: mot toa het can thi ca hai trang van co dia chi; toa moi trung ten voi danh ba cung co', async () => {
  assert.equal((await head('en', 5007)).h1, 'Het Can, 7 Kim Ma'); assert.equal((await head('en', 5008)).h1, 'Het Can, 8 Kim Ma');
  assert.equal((await head('en', 5009)).h1, 'Rieng Mot Minh, 15 Kim Ma');
});
test('khong goi them Admin: chi hoi dung toa dang mo', async () => {
  calls = []; await site.stop(); await site.start(); await head('en', 5001);
  assert.deepEqual([...new Set(calls)], [5001]);
});
test('streetBeside: tach so nha va ten duong; ten da chua dia chi hoac thieu so nha thi bo', () => {
  assert.equal(streetBeside('No. 30 Lane 184, Hoang Quoc Viet, Cau Giay District, Hanoi', 'X Home'), '30 Lane 184 Hoang Quoc Viet');
  assert.equal(streetBeside('Số 5 ngõ 12 Đặng Thai Mai, Tây Hồ, Hà Nội', 'X Home'), '5 ngõ 12 Đặng Thai Mai');
  for (const [a, n] of [['Phạm Hùng, Nam Từ Liêm, Hà Nội', 'X Home'], ['Số 11 Tôn Thất Thiệp, Hoàn Kiếm', '11 Tôn Thất Thiệp'], ['', 'X Home']]) assert.equal(streetBeside(a, n), '');
});
test('tieu de Anh khong qua 600px: bo "District", roi ten thanh pho', () => {
  const at = (projectName, street, d) => projectTitle({ projectName, districtNameEn: d, districtName: d, provinceName: 'Hà Nội' }, 'en', street);
  assert.equal(at('Paradise Home', '9 Tay Ho', 'Tay Ho'), 'Paradise Home, 9 Tay Ho for Rent - Tay Ho District, Hanoi');
  assert.equal(at('Paradise Home', '21/472 Lac Long Quan', 'Tay Ho'), 'Paradise Home, 21/472 Lac Long Quan for Rent - Tay Ho, Hanoi');
  assert.equal(at('Bao Chau Building', '146 Trieu Viet Vuong', 'Hai Ba Trung'), 'Bao Chau Building, 146 Trieu Viet Vuong for Rent - Hai Ba Trung');
  for (const s of ['1 Xa Dan', '20 Pham Huy Thong', '146 Trieu Viet Vuong']) assert.ok(titlePx(at('Grand Spring Suites', s, 'Hai Ba Trung')) <= 600, s);
});
