// Viec 63 (28/12/2026): 0 phong ngu chi la studio khi khong qua 60 m². Rong hon = chua ro so phong: khong noi nao ghi Studio, khong xep vao loai can nao,
// nhung van nam trong danh sach va van tinh vao tong so can. Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import * as util from '../src/util.mjs';
import { apartmentTitle, apartmentDescription } from '../src/seo-auto.mjs';
import { bedRows, groupStats, rentOffersLd } from '../src/price-table.mjs';
import { buildingFaq, districtFaq } from '../src/faq.mjs';
import { unitAlt } from '../src/image-alt.mjs';
import { bedsText, bedsShort } from '../src/page-parts.mjs';

const LANGS = ['vi', 'en', 'ja'], WORD = /studio|スタジオ/i, IS = { vi: 'Studio', en: 'Studio', ja: 'スタジオ' };

test('moc 60 m2; chua ghi dien tich van la studio nhu truoc', () => {
  for (const area of [undefined, null, 0, '', 35, 60]) assert.deepEqual([util.isStudio({ beds: 0, area }), util.roomsUnknown({ beds: 0, area })], [true, false], String(area));
  for (const area of [61, 80, 180, '200']) assert.deepEqual([util.isStudio({ beds: 0, area }), util.roomsUnknown({ beds: 0, area })], [false, true], String(area));
  for (const u of [{ beds: 1, area: 30 }, { beds: 3, area: 200 }]) assert.deepEqual([util.isStudio(u), util.roomsUnknown(u)], [false, false]);
});

test('tieu de, mo ta trang can: bo chu Studio, cau van tron', () => {
  const d = { apartmentId: 5626, projectName: 'MIT Serviced Apartment', bedRoomQty: 0, price: 700, districtName: 'Quận Ba Đình', districtNameEn: 'Ba Dinh District' };
  const T = { vi: /^(Cho )?Thuê Căn Hộ Tại MIT Serviced Apartment - /, en: /^Apartment for Rent at MIT Serviced Apartment - /, ja: /^MIT Serviced Apartment 賃貸(アパート)? - / };
  const D = { vi: 'Cho thuê căn hộ tại MIT Serviced Apartment', en: 'Apartment for rent at MIT Serviced Apartment', ja: 'MIT Serviced Apartmentの賃貸アパートです' };
  for (const l of LANGS) {
    const big = { ...d, area: 80, districtName: l === 'ja' ? 'バーディン区' : d.districtName }, small = { ...big, area: 35 };
    const long = { ...big, projectName: 'Hanoi Westlake Residence Number One Tower' };
    const title = apartmentTitle(big, l), desc = apartmentDescription(big, l);
    assert.match(title, T[l]); assert.match(title, /\(ID 5626\)$/); assert.ok(desc.startsWith(D[l]), desc);
    for (const s of [title, desc, apartmentTitle(long, l), apartmentDescription(long, l)]) { assert.doesNotMatch(s, WORD); assert.doesNotMatch(s, /\s{2}|^\s|undefined/, s); }
    assert.match(apartmentTitle(small, l), WORD); assert.match(apartmentDescription(small, l), WORD);
  }
  assert.equal(apartmentTitle({ ...d, area: 80, price: 0, districtName: '', districtNameEn: '' }, 'en'), 'Apartment for Rent at MIT Serviced Apartment (ID 5626)');
});

test('bang gia, JSON-LD, cau hoi, chu anh, chu so phong', () => {
  const mk = (beds, area, price) => ({ pid: 1, beds, area, price }), big = mk(0, 180, 2600), units = [big, mk(1, 45, 700), mk(1, 50, 800), mk(2, 90, 1500)];
  assert.deepEqual(bedRows(units).map((r) => [r.beds, r.n]), [[1, 2], [2, 1]]); assert.equal(groupStats(units).n, 4);
  assert.deepEqual(bedRows([...units, mk(0, 35, 500)]).map((r) => [r.beds, r.n, r.hi]), [[0, 1, 500], [1, 2, 800], [2, 1, 1500]]);
  assert.deepEqual(bedRows([big]), []); assert.equal(rentOffersLd(bedRows([big]), { name: 'X', lang: 'en', url: 'u' }), null);
  for (const l of LANGS) {
    assert.doesNotMatch(JSON.stringify(rentOffersLd(bedRows(units), { name: 'X', lang: l, url: 'u' })), WORD);
    const faq = buildingFaq(l, { name: 'X', units }), size = faq.find((q) => q.topic === 'size').a;
    assert.doesNotMatch(JSON.stringify(faq), WORD); assert.match(size, /45.*90/); assert.doesNotMatch(size, /180/); // dien tich khop voi cac loai ke ngay sau do
    assert.match(faq.find((q) => q.topic === 'price').a, /4/); // tong so can van du
    assert.deepEqual(buildingFaq(l, { name: 'X', units: [big] }).map((q) => q.topic), ['price']);
    const area = districtFaq(l, { area: 'Ba Dinh', units }); assert.doesNotMatch(JSON.stringify(area), WORD); assert.match(area.find((q) => q.topic === 'count').a, /4/);
    assert.match(JSON.stringify(buildingFaq(l, { name: 'X', units: [mk(0, 35, 500)] })), WORD);
    assert.deepEqual([bedsText(0, l, 180), bedsShort(0, l, 180), bedsText(0, l, 35), bedsShort(0, l)], ['', '', IS[l], IS[l]]);
  }
  const at = (area, l) => unitAlt(l, { beds: 0, area, project: 'X', district: 'Y' });
  assert.deepEqual(LANGS.map((l) => at(180, l)), ['Căn hộ tại X, Y', 'Apartment at X, Y', 'Xのお部屋（Y）']);
  assert.deepEqual(LANGS.map((l) => at(35, l)), ['Căn hộ studio tại X, Y', 'Studio apartment at X, Y', 'X スタジオのお部屋（Y）']);
});

// Toa 11: mat bang 180 m² + ba can thuong. Toa 12: studio 35 m² + hai can thuong. Ca hai o quan Ba Dinh.
const DN = { vi: 'quan-ba-dinh', en: 'ba-dinh-district', ja: 'ba-dinh-district' };
const items = [[11, 5107, 0, 180, 2600], [11, 5104, 2, 95, 1500], [11, 5105, 2, 90, 1600], [11, 5106, 1, 50, 900], [12, 6001, 0, 35, 500], [12, 6002, 1, 45, 700], [12, 6003, 2, 80, 1100]]
  .map(([pid, id, beds, area, price]) => ({ id, pid, order: id, project: `Toa ${pid}`, building: '', floor: '1', dslug: DN.en, dname: 'Ba Đình District', price, priceTo: 0, area, beds, baths: 0, type: 1, lat: 21.032, lng: 105.81, photo: `/${id}.webp`, photoSmall: `/${id}-s.webp`, href: `rental-apartment/ha-noi/${DN.en}/toa-${pid}/${id}`, addr: 'x' }));
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')); let result = {};
  const base = (pid) => ({ projectId: pid, projectName: `Toa ${pid}`, districtName: 'Quận Ba Đình', districtNameEn: 'Ba Dinh District', lat: 21.032, lng: 105.81 });
  if (/GetLogUrlSite/.test(u.pathname)) result = [];
  else if (/Project\/Detail/.test(u.pathname)) result = { projectDetail: base(id), dataSelected: {} };
  else if (/_GetDetail/.test(u.pathname)) { const x = items.find((y) => y.id === id); result = { apartmentDetail: { ...base(x.pid), apartmentId: id, apartmentType: 1, status: 1, webStatus: 1, price: x.price, bedRoomQty: x.beds, area: x.area, floorNo: '1', photoList: [{ name: `01-toa-580bf5-living-room-id${id}.webp`, url: '/a.webp' }, { name: 'IMG_1.jpg', url: '/b.jpg' }] } }; }
  else if (/Reference\/GetIndex$/.test(u.pathname) && /ba-dinh/.test(u.searchParams.get('alias'))) result = { dataSelected: { id: 7, loai: '1', title: 'Quan', subTitle: 'Quận Ba Đình', aliasVi: DN.vi, aliasEn: DN.en, aliasJa: DN.ja }, filter: { district: 'Ba Đình' } };
  else if (/HeaderInvokeAsync/.test(u.pathname)) result = { dataLists: [{ id: 7, alias: u.pathname.startsWith('/vi/') ? DN.vi : DN.en, subTitle: 'Ba Dinh' }] };
  s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result }));
};
let site;
before(async () => {
  site = await testSite(admin, { PP_INDEX: '' });
  const viFallback = Object.fromEntries([11, 12].map((p) => [p, `cho-thue-can-ho/ha-noi/${DN.vi}/toa-${p}/x`]));
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());
const root = (l) => (l === 'vi' ? '/vi/cho-thue-can-ho/ha-noi' : `/${l}/rental-apartment/ha-noi`);
/** Phan rieng cua trang (tieu de, mo ta, JSON-LD, noi dung), bo menu va chan trang. */
const own = async (p) => {
  let r = await site.get(p); if (r.h.get('location')) r = await site.get(r.h.get('location'));
  assert.equal(r.status, 200, p);
  return { html: r.body, text: [/<title>[^<]*/.exec(r.body)[0], /<meta name="description"[^>]*>/.exec(r.body)?.[0], ...(r.body.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []), /<main[\s\S]*<\/main>/.exec(r.body)[0]].join('\n') };
};

test('trang toa nha co mat bang 180 m2: khong cho nao ghi Studio, can van hien, so can van du', async () => {
  for (const l of LANGS) {
    const { text } = await own(`${root(l)}/${DN[l]}/toa-11`);
    assert.doesNotMatch(text, WORD, l); assert.ok(text.includes('5107'), l);
    assert.match(text, /<div class="ugrp"><ul class="urows">/); assert.equal((text.match(/<div class="ugrp" id="beds-\d">/g) || []).length, 2); assert.ok(!text.includes('beds-0'));
    assert.match(text, /<span class="urow__t">180 m²<\/span>/);
    assert.match(/<p class="ptab__foot">([^<]*)/.exec(text)[1], { vi: /theo 4 căn/, en: /the 4 homes/, ja: /4室/ }[l]);
    const small = (await own(`${root(l)}/${DN[l]}/toa-12`)).text;
    assert.match(small, new RegExp(`id="beds-0"><h3 class="dsec__h3">${IS[l]} <span class="num">\\(1\\)`)); assert.match(small, new RegExp(`urow__t">${IS[l]} · 35 m²`)); assert.ok(small.includes(`<a href="#beds-0">${IS[l]}</a>`));
  }
});

test('trang can: 180 m2 khong ghi Studio va khong co muc phong ngu; 35 m2 van ghi', async () => {
  for (const l of LANGS) {
    const big = (await own(`${root(l)}/${DN[l]}/toa-11/5107`)).text, small = (await own(`${root(l)}/${DN[l]}/toa-12/6001`)).text, bed = { vi: 'Phòng ngủ', en: 'Bedrooms', ja: '寝室' }[l];
    assert.doesNotMatch(big, WORD, l); assert.ok(!big.includes(`<dt>${bed}</dt>`)); assert.match(big, /<ul class="dstrip"><li>[\s\S]{0,400}?<span>180 m²<\/span><\/li><\/ul>/); assert.doesNotMatch(big, /<span><\/span><\/li>|dcard__m"> · /);
    assert.ok(small.includes(`<dt>${bed}</dt><dd>${IS[l]}</dd>`)); assert.match(/<title>[^<]*/.exec(small)[0], WORD);
  }
});

test('trang quan: the toa nha, bang gia, cau hoi, ghim ban do', async () => {
  for (const l of LANGS) {
    const { text, html } = await own(`${root(l)}/${DN[l]}`), plate = (pid) => new RegExp(`<li class="plate" data-pid="${pid}"[\\s\\S]*?plate__rooms">[\\s\\S]*?</p>`).exec(text)[0];
    assert.doesNotMatch(plate(11), WORD, l); assert.match(plate(11), /<span class="u__spec">180 m² · /); assert.match(plate(11), /<small>×2<\/small>/); assert.match(plate(12), WORD);
    const rows = [...text.matchAll(/<th scope="row">([\s\S]*?)<\/th><td[^>]*><span class="num">(\d+)/g)].map((m) => [m[1].replace(/<[^>]+>/g, ''), Number(m[2])]);
    assert.deepEqual(rows.map((r) => r[1]), [1, 2, 3, 7], l); assert.equal(rows[0][0], IS[l]); // studio 1 can, dong tong du 7 can
    assert.doesNotMatch(/<tbody>[\s\S]*?<\/tr>/.exec(text)[0], /180/);
    assert.match(text, { vi: /Studio: 1 căn/, en: /Studio: 1 home\b/, ja: /スタジオ1室/ }[l]);
    assert.doesNotMatch(html, /4\/12: o Sap xep/); // ghi chu noi bo khong gui ra trang
  }
  const pins = JSON.parse((await site.get('/api/pins?lang=en')).body), list = pins.pins || pins, by = (id) => list.find((p) => p.id === id);
  assert.deepEqual([by(11).b, by(12).b], [[1, 2], [1, 2]]);
});

test('danh sach yeu thich: may chu bao can nao la studio', async () => {
  for (const l of LANGS) {
    const u = JSON.parse((await site.get(`/api/units?lang=${l}&ids=5107,6001,5106`)).body).items;
    assert.deepEqual(u.map((x) => x.studio), [false, true, false]); assert.doesNotMatch(u[0].alt, WORD); assert.match(u[1].alt, WORD);
  }
  assert.match(fs.readFileSync(new URL('../public/js/pages.js', import.meta.url), 'utf8'), /u\.studio \? T\('Studio', 'Studio', 'スタジオ'\) : ''/);
});
