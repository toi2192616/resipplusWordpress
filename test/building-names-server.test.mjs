// Ten toa co dau tren trang danh sach (viec 46, 25/12/2026): EN / JA khong dau o the, ghim, alt anh, JSON-LD, JSON; VI giu dau; duong dan khong doi.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const VI = '6 Quảng Khánh Đẹp Apt', LA = '6 Quang Khanh Dep Apt', JA = 'ガーデニア ハノイ'; // JA: ten chu Nhat, co dau dakuten
const at = (l, pid) => `${l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment'}/ha-noi/${l === 'vi' ? 'quan-tay-ho' : 'tay-ho-district'}/toa-${pid}`;
const items = [[2896, VI], [11, JA]].flatMap(([pid, project], k) => [0, 1, 2, 3].map((i) => ({ id: 5000 + k * 10 + i, pid, order: 90 - k * 10 - i, project, building: i ? 'Tòa Đông' : '', floor: '3', dslug: 'tay-ho-district', dname: 'Tây Hồ District',
  price: 1100 + i * 100, priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, lat: 21.06, lng: 105.82, photo: '/x.webp', photoSmall: '/x-s.webp', href: `rental-apartment/ha-noi/tay-ho-district/toa/${5000 + k * 10 + i}`, addr: 'Số 6 Quảng Khánh, Tây Hồ, Hà Nội', ourP: pid === 2896 })));
const admin = (q, s) => {
  const l = /[?&]lang(?:uage)?=(\w\w)/i.exec(q.url)?.[1] || 'en';
  const detail = /Project\/Detail/i.test(q.url) ? { projectDetail: { projectId: 2896, projectName: VI, projectResiType: 1, address: 'Số 6 Quảng Khánh, Tây Hồ, Hà Nội', districtName: 'Tay Ho District', districtNameEn: 'Tay Ho District', provinceName: 'Hanoi', lat: 21.06, lng: 105.82, urlHerf: at(l, 2896),
    photoList: [{ url: '/a.webp', alt: `Facade of ${VI} with a balcony`, caption: `${VI}, lobby` }, { url: '/b.webp' }] }, dataSelected: {} } : null;
  const ul = /^\/(vi|en|ja)\//.exec(q.url)?.[1], disp = { vi: 'Tòa Đông - Tầng 3', en: 'Building Tòa Đông - Floor 3', ja: 'Tòa Đông ビル - 3 階'.normalize('NFD') }[ul]; // trang can: Admin ghep san ten (viec 53)
  const unit = /_GetDetail/.test(q.url) ? { apartmentDetail: { apartmentId: 5001, projectId: 2896, projectName: VI, buildingName: 'Tòa Đông', apartmentNameDisp: `${VI} - ${disp} (ID: 5001)`, floorNo: '3', price: 1200, area: 80, bedRoomQty: 2, bathRoomQty: 1, apartmentType: 1, address: 'Số 6 Quảng Khánh, Tây Hồ, Hà Nội', lat: 21.06, lng: 105.82, photoList: [{ url: '/a.webp' }] } } : null;
  s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: /GetLogUrlSite/.test(q.url) ? [] : detail || unit || {} }));
};

let site;
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  const viFallback = Object.fromEntries([2896, 11].map((p) => [p, `${at('vi', p)}/x`]));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [[2896, VI, 'Quận Tây Hồ', at('vi', 2896)]], en: [[2896, VI, 'Tay Ho District', at('en', 2896)]], ja: [[11, JA, 'タイホー区', at('ja', 11)], [2896, VI, 'タイホー区', at('ja', 2896)]] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const has = (body, name) => body.normalize('NFC').includes(name);
const pages = (l) => [l === 'en' ? '/' : `/${l}`, `/${l}/${l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment'}/ha-noi`, `/${l}/buildings`, `/${l}/${l === 'vi' ? 'du-an-cua-chung-toi' : 'our-residences'}`,
  `/api/pins?lang=${l}`, `/api/units?lang=${l}&ids=5000,5001,5010`, `/api/finder?lang=${l}`];

test('EN / JA: the, ghim, JSON-LD, danh sach yeu thich, /buildings, trang chu, Du an cua chung toi khong con ten co dau; VI giu dau', async () => {
  for (const l of ['vi', 'en', 'ja']) for (const p of pages(l)) {
    const r = await site.get(p); assert.equal(r.status, 200, p);
    assert.equal(has(r.body, VI), l === 'vi', `${p}: ten co dau`); assert.equal(has(r.body, LA), l !== 'vi', `${p}: ten khong dau`);
    assert.doesNotMatch(r.body, /[\u3040-\u30ff][\u3099\u309a]/, `${p}: chu Nhat bi tach dau`);
  }
  const list = await site.get('/ja/rental-apartment/ha-noi'); assert.ok(list.body.includes(JA)); // ten chu Nhat giu nguyen
  assert.match(list.body, new RegExp(`"name":"${LA}"[^}]*`)); assert.ok(list.body.includes(`/ja/${at('ja', 2896)}`)); // JSON-LD / ghim; duong dan cu
});

test('trang toa va trang can: alt, chu thich anh nhap trong Admin cung khong dau o EN / JA', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const r = await site.get(`/${l}/${at(l, 2896)}`); assert.equal(r.status, 200, `${l} ${r.h.get('location')}`);
    // viec 47: alt tieng Anh cua Admin chi con o ban EN (ban VI / JA ghep cau rieng, test/image-alt*.test.mjs); viec 48: chu thich cung vay (test/photo-text*.test.mjs)
    assert.equal(has(r.body, `alt="Facade of ${LA} with a balcony"`), l === 'en', l); assert.equal(has(r.body, `${LA}, lobby`), l === 'en', l); assert.ok(!has(r.body, `${VI}, lobby`), l);
    if (l !== 'vi') assert.ok(!has(r.body, VI), l);
  }
});

test('trang can (viec 53): H1 va ten trong JSON-LD ban EN / JA khong con chu "Toa" thua; VI giu nguyen', async () => {
  const h1Moi = { vi: `Căn hộ 2 phòng ngủ cho thuê tại ${VI}, tòa Đông, tầng 3 (ID: 5001)`, en: `2-bedroom apartment for rent at ${LA}, Building Dong, floor 3 (ID: 5001)`, ja: `${LA} Dong ビル 2ベッドルーム 賃貸 3階 (ID: 5001)` }; // viec 85: H1 la cau moi, JSON-LD giu cau cu
  const want = { vi: `${VI} - Tòa Đông - Tầng 3 (ID: 5001)`, en: `${LA} - Building Dong - Floor 3 (ID: 5001)`, ja: `${LA} - Dong ビル - 3 階 (ID: 5001)` };
  for (const l of ['vi', 'en', 'ja']) {
    const path5001 = `/${l}/${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-tay-ho' : 'rental-apartment/ha-noi/tay-ho-district'}/toa/5001`;
    let r = await site.get(path5001); if (r.status === 301) r = await site.get(new URL(r.h.get('location'), 'http://x').pathname);
    assert.equal(r.status, 200, `${l} ${r.h.get('location')}`);
    const body = r.body.normalize('NFC');
    assert.equal(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(body)?.[1].replace(/<\/?span[^>]*>/g, ''), h1Moi[l], l); assert.ok(body.includes(`"name":"${want[l]}"`), `${l}: JSON-LD`);
    if (l !== 'vi') assert.doesNotMatch(body, /\bToa Dong\b/, l);
  }
});
