// Chu cua anh tren trang that (viec 48, 25/12/2026): trang VI / JA lay chu bot viet cho ca alt lan chu thich, EN giu chu cua Admin; khop ten + chu Anh moi dung.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { build, pack } from '../tools/photo-text.mjs';

const dir = (l) => `${l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment'}/ha-noi/${l === 'vi' ? 'quan-tay-ho' : 'tay-ho-district'}`;
const unit = (id, pid, o = {}) => ({ id, pid, order: id, project: 'Grand Spring Suites', building: '', floor: '3', dslug: 'tay-ho-district', dname: 'Tây Hồ District', price: 900, priceTo: 0, area: 60, beds: 2, baths: 1, type: 1, lat: 21.06, lng: 105.82, photo: '/p.webp', photoSmall: '/p.webp', addr: '', href: `${dir('en')}/toa-${pid}/${id}`, ...o });
const items = [unit(7001, 9328), unit(7002, 9552)];
const base = (pid) => ({ projectId: pid, projectName: 'Grand Spring Suites', address: 'Tây Hồ, Hà Nội', districtName: 'Quận Tây Hồ', provinceName: 'Hà Nội', lat: 21.06, lng: 105.82 });
const photo = (name, alt, caption) => ({ name: name + '.webp', url: `https://x/Photos\\202612\\${name}.webp`, alt, caption });
const EXT = 'grand-spring-suites-building-exterior-01', K = (n, kind) => `0${n}-grand-spring-suites-ab12c${n}-${kind}-id7001`;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')); let result = {};
  if (/GetLogUrlSite/.test(u.pathname)) result = [];
  else if (/Project\/Detail/i.test(u.pathname)) result = { projectDetail: { ...base(id), projectResiType: 1, photoList: [photo(EXT, id === 9328 ? 'Facade by the lake' : 'Facade on a hill', 'Admin caption.'), ...(id === 9328 ? [photo('grand-spring-suites-lobby-entrance-02', 'Lobby of the other tower', 'Lobby.')] : [])] }, dataSelected: {} };
  else if (/_GetDetail/.test(u.pathname)) result = { apartmentDetail: { ...base(9328), apartmentId: 7001, apartmentType: 1, status: 1, webStatus: 1, price: 900, bedRoomQty: 2, area: 60,
    photoList: [photo(K(1, 'living-room'), 'Living room with a sofa', 'A sofa by the window.'), photo(K(2, 'kitchen'), 'Kitchen after the photo changed', 'New kitchen.'), photo(K(3, 'bedroom'), 'Bedroom not in the file', 'A bed.'), photo('7001 (1)', null, null), photo('05-Phòng-ĐẸP-ab12c5-balcony-view-ID7001', 'Balcony', 'A view.')] } };
  s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result }));
};
const UP = '05-phòng-đẹp-ab12c5-balcony-view-id7001'; // o Admin ten tep viet hoa, co dau
const DATA = {
  vi: { [`9328/${EXT}`]: ['Mặt ngoài bên hồ', 'Tòa nhà bên hồ.'], [`9552/${EXT}`]: ['Mặt ngoài trên đồi', 'Tòa nhà trên đồi.'], [K(1, 'living-room')]: ['Phòng khách với sofa "chữ L"', 'Sofa cạnh cửa sổ.'], [K(2, 'kitchen')]: ['Bếp cũ', 'Bếp cũ.'], [UP]: ['Ban công nhìn ra hồ', 'Khung cảnh từ ban công.'] },
  en: { [`9328/${EXT}`]: ['Facade by the lake', 'x'], [`9552/${EXT}`]: ['Facade on a hill', 'x'], [K(1, 'living-room')]: ['Living  room with a sofa', 'x'], [K(2, 'kitchen')]: ['Old kitchen', 'x'], [UP]: ['Balcony', 'x'] },
  ja: { [`9328/${EXT}`]: ['湖畔の外観', '湖畔の建物です。'], [`9552/${EXT}`]: ['丘の外観', '丘の建物です。'], [K(1, 'living-room')]: ['6 Quảng Khánhのリビング', '窓際のソファです。'], [K(2, 'kitchen')]: ['古いキッチン', '古いキッチンです。'], [UP]: ['湖が見えるバルコニー', 'バルコニーからの眺めです。'] },
};
let site;
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: Object.fromEntries(items.map((x) => [x.pid, `${dir('vi')}/toa-${x.pid}/x`])), jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  const g = build(DATA).groups; for (const l of ['vi', 'ja']) fs.writeFileSync(path.join(site.data, `photo-text.${l}.br`), pack(g[l]));
  await site.start();
});
after(() => site?.close());
const open = async (p) => { let r = await site.get(p); for (let i = 0; i < 3 && r.h.get('location'); i++) r = await site.get(r.h.get('location')); assert.equal(r.status, 200, p); return r.body; };
const gal = (h) => JSON.parse(/data-gal-data>([^<]*)</.exec(h)[1]).map((x) => [x.a, x.c]);
const toa = (l, pid) => open(`/${l}/${dir(l)}/toa-${pid}`), can = (l) => open(`/${l}/${dir(l)}/toa-9328/7001`);

test('trang toa: hai toa trung ten tep, moi toa mot cau; anh bot co y bo khoi tep -> cau tu ghep; EN giu chu cua Admin', async () => {
  assert.deepEqual([gal(await toa('vi', 9328)), gal(await toa('vi', 9552))], [[['Mặt ngoài bên hồ', 'Tòa nhà bên hồ.'], ['Sảnh và lối vào Grand Spring Suites', 'Sảnh và lối vào Grand Spring Suites']], [['Mặt ngoài trên đồi', 'Tòa nhà trên đồi.']]]);
  assert.deepEqual([gal(await toa('ja', 9328)), gal(await toa('ja', 9552))], [[['湖畔の外観', '湖畔の建物です。'], ['Grand Spring Suitesのロビー・エントランス', 'Grand Spring Suitesのロビー・エントランス']], [['丘の外観', '丘の建物です。']]]);
  assert.deepEqual(gal(await toa('en', 9328)), [['Facade by the lake', 'Admin caption.'], ['Lobby of the other tower', 'Lobby.']]);
});

test('trang can: khop thi dung chu trong tep; anh da doi, anh khong co trong tep, anh khong ten chuan -> cau tu ghep cho ca alt lan chu thich', async () => {
  const same = (x) => [x, x], vi = await can('vi'), N = 'Grand Spring Suites';
  assert.deepEqual(gal(vi), [['Phòng khách với sofa "chữ L"', 'Sofa cạnh cửa sổ.'], same(`Bếp căn hộ 2 phòng ngủ tại ${N}, Quận Tây Hồ`), same(`Phòng ngủ căn hộ 2 phòng ngủ tại ${N}, Quận Tây Hồ`), same(`Căn hộ 2 phòng ngủ tại ${N}, Quận Tây Hồ, ảnh 4`), ['Ban công nhìn ra hồ', 'Khung cảnh từ ban công.']]);
  assert.match(vi, /<a class="gal__a[^>]*>[\s\S]*?alt="Phòng khách với sofa &quot;chữ L&quot;"/); // chu nam san trong HTML
  const ja = gal(await can('ja')); assert.deepEqual(ja[0], ['6 Quang Khanhのリビング', '窓際のソファです。']); // ten Viet khong dau
  assert.deepEqual(ja[1], same(`${N} 2ベッドルームのお部屋のキッチン（タイホー区）`)); assert.doesNotMatch(JSON.stringify(ja), /Admin|sofa|kitchen|–/i);
  assert.deepEqual(gal(await can('en')).slice(0, 3), [['Living room with a sofa', 'A sofa by the window.'], ['Kitchen after the photo changed', 'New kitchen.'], ['Bedroom not in the file', 'A bed.']]);
});

test('/healthz bao so anh; thieu mot tep, tep kia hong: web van chay, moi trang dung cau tu ghep', async () => {
  assert.deepEqual((await site.health()).photoText, { vi: 5, ja: 5, built: null });
  await site.stop();
  fs.rmSync(path.join(site.data, 'photo-text.vi.br')); fs.writeFileSync(path.join(site.data, 'photo-text.ja.br'), 'hong');
  await site.start();
  assert.deepEqual((await site.health()).photoText, { vi: null, ja: null, built: null });
  assert.deepEqual(gal(await toa('vi', 9328))[0], ['Mặt ngoài Grand Spring Suites, Quận Tây Hồ', 'Mặt ngoài Grand Spring Suites, Quận Tây Hồ']);
  assert.deepEqual(gal(await toa('ja', 9328))[0], ['Grand Spring Suitesの外観（タイホー区）', 'Grand Spring Suitesの外観（タイホー区）']);
});
