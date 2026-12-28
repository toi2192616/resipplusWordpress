// Alt tren trang that (viec 47, 25/12/2026): the can, dong can, khung anh toa / can, trang chu, bai blog, danh sach yeu thich - du ba ngon ngu.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const NAME = '6 Quảng  Khánh Apt', EN_ALT = 'Living room at 6 Quảng Khánh Apt with a sofa'; // hai dau cach nhu trong back4resi
const dir = (l) => `${l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment'}/ha-noi/${l === 'vi' ? 'quan-tay-ho' : 'tay-ho-district'}`;
const items = [2, 0, 3, 1].map((beds, i) => ({ id: 5000 + i, pid: 2896, order: 9 - i, project: NAME, building: 'Tòa Đông', floor: '7', dslug: 'tay-ho-district', dname: 'Tây Hồ District', price: 1900 - i * 100, priceTo: 0, area: beds ? 80 : 35, beds, baths: 1, type: 1,
  lat: 21.06, lng: 105.82, photo: `/p201-${i}.webp`, photoSmall: `/p201-${i}-s.webp`, href: `${dir('en')}/toa/${5000 + i}`, addr: 'Số 6 Quảng Khánh' }));
const base = { projectId: 2896, projectName: NAME, address: 'Số 6 Quảng Khánh, Tây Hồ, Hà Nội', districtName: 'Quận Tây Hồ', provinceName: 'Hà Nội', lat: 21.06, lng: 105.82 };
const photo = (name, alt = EN_ALT) => ({ name, url: `/x/${name}`, alt, caption: null });
const post = (id) => ({ id, title: `Bài ${id} "hay"`, alias: `bai-${id}`, aliasVi: `bai-${id}`, aliasEn: `bai-${id}`, aliasJa: `bai-${id}`, img: `/b${id}.webp`, content: '<p>x</p>', subTitle: '' });
const admin = (q, s) => {
  const p = q.url; let result = {};
  if (/GetLogUrlSite/.test(p)) result = [];
  else if (/Project\/Detail/i.test(p)) result = { projectDetail: { ...base, projectResiType: 1, videoUrl: 'https://youtu.be/abcdefghijk', photoList: [photo('a-building-exterior-01.webp'), photo('a-lobby-entrance-02.webp'), photo('IMG_1.jpg', null)] }, dataSelected: {} };
  else if (/_GetDetail/.test(p)) result = { apartmentDetail: { ...base, apartmentId: 5000, apartmentType: 1, status: 1, webStatus: 1, price: 1900, bedRoomQty: 2, area: 80, floorNo: '7', buildingName: 'Tòa Đông', photoList: [photo('01-a-580bf5-living-room-id5000.webp'), photo('Apt201 601 (1).jpg', null)] } };
  else if (/Blogs\/GetIndex/.test(p)) result = { listBlog: [post(1), post(2)], totalItem: 2, take: 16 };
  else if (/Blogs\/GetDetail/.test(p)) result = { data: post(1), listLQ: [post(2)] };
  s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result }));
};

let site;
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: { 2896: `${dir('vi')}/toa-2896/x` }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const T = {
  vi: { s: 'Căn hộ studio tại 6 Quảng Khánh Apt, Quận Tây Hồ', rows: ['Căn hộ studio, 35 m², tầng 7, tại 6 Quảng Khánh Apt, Quận Tây Hồ', 'Căn hộ 2 phòng ngủ, 80 m², tầng 7, tại 6 Quảng Khánh Apt, Quận Tây Hồ'], u: 'Căn hộ 2 phòng ngủ tại 6 Quảng Khánh Apt, Quận Tây Hồ', b: ['Mặt ngoài 6 Quảng Khánh Apt, Quận Tây Hồ', 'Sảnh và lối vào 6 Quảng Khánh Apt', 'Tòa nhà 6 Quảng Khánh Apt, Quận Tây Hồ, ảnh 3'], g: ['Phòng khách căn hộ 2 phòng ngủ tại 6 Quảng Khánh Apt, Quận Tây Hồ', 'Căn hộ 2 phòng ngủ tại 6 Quảng Khánh Apt, Quận Tây Hồ, ảnh 2'] },
  en: { s: 'Studio apartment at 6 Quang Khanh Apt, Tay Ho', rows: ['Studio apartment, 35 m², floor 7, at 6 Quang Khanh Apt, Tay Ho', '2-bedroom apartment, 80 m², floor 7, at 6 Quang Khanh Apt, Tay Ho'], u: '2-bedroom apartment at 6 Quang Khanh Apt, Tay Ho', b: ['Living room at 6 Quang Khanh Apt with a sofa', 'Living room at 6 Quang Khanh Apt with a sofa', '6 Quang Khanh Apt, Tay Ho, photo 3'], g: ['Living room at 6 Quang Khanh Apt with a sofa', '2-bedroom apartment at 6 Quang Khanh Apt, Tay Ho, photo 2'] },
  ja: { s: '6 Quang Khanh Apt スタジオのお部屋（タイホー区）', rows: ['6 Quang Khanh Apt 7階、35 m²のスタジオのお部屋（タイホー区）', '6 Quang Khanh Apt 7階、80 m²の2ベッドルームのお部屋（タイホー区）'], u: '6 Quang Khanh Apt 2ベッドルームのお部屋（タイホー区）', b: ['6 Quang Khanh Aptの外観（タイホー区）', '6 Quang Khanh Aptのロビー・エントランス', '6 Quang Khanh Apt（タイホー区） 写真3'], g: ['6 Quang Khanh Apt 2ベッドルームのお部屋のリビング（タイホー区）', '6 Quang Khanh Apt 2ベッドルームのお部屋（タイホー区） 写真2'] },
};
const open = async (p) => { const r = await site.get(p), to = r.h.get('location'); return to ? site.get(to) : r; }; // theo mot lan chuyen huong ve duong dan chuan
const imgs = (html, cls) => [...html.matchAll(new RegExp(`<(?:span|a|picture|li|figure)[^>]*class="${cls}[^"]*"[^>]*>[\\s\\S]*?<img[^>]*>`, 'g'))].map((m) => ({ alt: /<img[^>]*\salt="([^"]*)"/.exec(m[0])[1], hidden: /^<[^>]*aria-hidden="true"/.test(m[0]) }));

test('ba ngon ngu: the can, dong can, khung anh trang toa va trang can', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const list = await site.get(`/${l}/${dir(l).split('/').slice(0, 2).join('/')}`);
    assert.deepEqual(imgs(list.body, 'plate__ph'), [{ alt: T[l].u, hidden: true }], `${l} the`);
    const toa = await open(`/${l}/${dir(l)}/toa-2896`); assert.equal(toa.status, 200, l);
    assert.deepEqual(imgs(toa.body, 'gal__a').map((x) => x.alt), T[l].b, l);
    assert.deepEqual(imgs(toa.body, 'gal__vbase'), [{ alt: T[l].b[0], hidden: true }], l);
    assert.match(toa.body, /class="gal__vyt"[^>]*alt=""/); // anh bia YouTube giu alt trong
    const rows = imgs(toa.body, 'urow__ph'); assert.equal(rows.length, 4); assert.ok(rows.every((x) => x.hidden)); assert.deepEqual([rows[0].alt, rows[2].alt], T[l].rows, l); // xep theo so phong ngu: studio, 1, 2, 3
    // Hop xem anh, chu hien duoi anh (c): EN giu chu cua Admin; VI / JA chua co chu bot viet -> chinh cau alt (viec 48)
    const shown = JSON.parse(/data-gal-data>([^<]*)</.exec(toa.body)[1]).map((x) => x.c);
    assert.deepEqual(shown, l === 'en' ? [T.en.b[0], T.en.b[1], '6 Quang  Khanh Apt – 3'] : T[l].b);
    const can = await open(`/${l}/${dir(l)}/toa/5000`); assert.equal(can.status, 200, l);
    assert.deepEqual(imgs(can.body, 'gal__a').map((x) => x.alt), T[l].g, l);
    const all = [list, toa, can].flatMap((r) => [...r.body.matchAll(/\salt="([^"]*)"/g)].map((m) => m[1]));
    for (const a of all) assert.doesNotMatch(a, /undefined|null|\s{2}|201|500\d|Tòa Đông|Toa Dong/, `${l}: ${a}`); // khong so phong, ma can, ten thap
  }
});

test('danh sach yeu thich va bai blog', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const u = JSON.parse((await site.get(`/api/units?lang=${l}&ids=5000,5001`)).body).items; assert.deepEqual(u.map((x) => x.alt), [T[l].u, T[l].s]);
    const list = (await site.get(`/${l}/blogs`)).body;
    assert.deepEqual([...imgs(list, 'bfeat__ph'), ...imgs(list, 'bcard__ph')], [{ alt: 'Bài 1 &quot;hay&quot;', hidden: true }, { alt: 'Bài 2 &quot;hay&quot;', hidden: true }], l);
    const one = await site.get(`/${l}/blog/bai-1-1`); assert.equal(one.status, 200, l);
    assert.deepEqual(imgs(one.body, 'art__hero'), [{ alt: 'Bài 1 &quot;hay&quot;', hidden: false }]); assert.ok(imgs(one.body, 'bcard__ph').every((x) => x.alt && x.hidden));
  }
});
