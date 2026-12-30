// So tang khong con so 0 dung truoc ("Floor 06" -> "Floor 6") o moi cho web in tang (viec 57 bo sung, 27/12/2026). Mau chuoi: can 4830 that.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { floorNo } from '../src/util.mjs';
import { unitHeading } from '../src/seo-auto.mjs';
import { unitView } from '../src/finder-query.mjs';
import { isResting } from '../src/resting.mjs';

test('floorNo: bo so 0 dung truoc, bo duoi -PP, tang 0 thi rong; con lai giu nguyen', () => {
  for (const [a, b] of [['06', '6'], ['09', '9'], ['08-11', '8-11'], ['08-09', '8-9'], ['06-PP', '6'], ['20-PP', '20'], ['15-pp', '15'], ['41 - PP ', '41'], ['12-14-PP', '12-14'], [' 05 ', '5'], ['012A', '12A'], ['007', '7'], ['4 - 05', '4 - 5'], [6, '6']]) assert.equal(floorNo(a), b, a);
  for (const v of ['G', '12A', '10', '20', '100', 'B01', 'E2-16', '35-36', '12-14', '12B', '1 + 2', '7+8+9', 'PP']) assert.equal(floorNo(v), v);
  for (const v of ['', null, undefined, '0', '00', 0, '0-PP']) assert.equal(floorNo(v), '', String(v));
  for (const [a, b] of [['20-PP', '20-PP'], ['09-PP', '9-PP'], ['0', '0'], ['06', '6']]) assert.equal(floorNo(a, true), b, a); // toa doi chung: nhu truoc viec 63
});

const H = {
  vi: (f) => `Vinhomes Westpoint - Tòa W3 - Tầng ${f} (ID: 4830)`, en: (f) => `Vinhomes Westpoint - Building W3 - Floor ${f} (ID: 4830)`, ja: (f) => `Vinhomes Westpoint - W3 ビル - ${f} 階 (ID: 4830)`,
};
test('H1 trang can: chi doi dung so tang, khong doi chu so khac', () => {
  for (const l of ['vi', 'en', 'ja']) {
    assert.equal(unitHeading(H[l]('06'), 'W3', l, '06'), H[l]('6'), l); assert.equal(unitHeading(H[l]('08-11'), 'W3', l, '08-11'), H[l]('8-11'), l);
    for (const f of ['10', '12A', 'G']) assert.equal(unitHeading(H[l](f), 'W3', l, f), H[l](f), l);
    assert.equal(unitHeading('Toa 06 Tay Ho', '', l, '06'), 'Toa 06 Tay Ho', l); // ten toa co so 06
  }
  assert.equal(unitView({ id: 1, pid: 1, project: 'A', building: '', floor: '06', dslug: '', href: '' }, 'en').floor, '6');
});

test('H1 trang can: bo -PP, tang 0 thi bo ca cum tang; so khac trong ten khong doi', () => {
  for (const l of ['vi', 'en', 'ja']) {
    assert.equal(unitHeading(H[l]('15-PP'), 'W3', l, '15-PP'), H[l]('15'), l); assert.equal(unitHeading(H[l]('09-PP'), 'W3', l, '09-PP'), H[l]('9'), l);
    for (const f of ['12-14', '7+8+9', '12B', 'E2-16']) assert.equal(unitHeading(H[l](f), 'W3', l, f), H[l](f), l);
    assert.equal(unitHeading(H[l]('0'), 'W3', l, '0'), H[l]('0').replace(/ - (Tầng 0|Floor 0|0 階)/, ''), l);
    assert.equal(unitHeading(H[l]('20-PP'), 'W3', l, '20-PP', true), H[l]('20-PP'), l);
    assert.equal(unitHeading('Toa 0 Tay Ho', '', l, '0'), 'Toa 0 Tay Ho', l);
  }
  // Mau that: can 3932 va 1917 ban Nhat (Admin gui hai dau cach truoc gach noi)
  assert.equal(unitHeading('メトロ ポリス ハノイ - M2 ビル - 15-PP 階 (ID: 3932)', 'M2', 'ja', '15-PP'), 'メトロ ポリス ハノイ - M2 ビル - 15 階 (ID: 3932)');
  assert.equal(unitHeading('PentStudio Tay Ho  - 0 階 (ID: 1917)', '', 'ja', '0'), 'PentStudio Tay Ho (ID: 1917)');
});

test('9 toa doi chung giu nguyen chu toi het 20/01/2027 (gio Ha Noi), sau do tu theo quy tac chung', () => {
  const last = Date.parse('2027-01-20T23:59:00+07:00'), next = Date.parse('2027-01-21T00:00:00+07:00');
  for (const pid of [1, 3, 32, 35, 80, 280, 283, 742, 927]) { assert.equal(isResting(pid, last), true, pid); assert.equal(isResting(String(pid), next), false, pid); }
  assert.equal(isResting(6, last), false);
  const f = (pid) => unitView({ id: 1, pid, project: 'A', building: '', floor: '20-PP', dslug: '', href: '' }, 'en').floor;
  assert.equal(f(6), '20'); assert.equal(f(35), isResting(35) ? '20-PP' : '20');
});

const ME = { lat: 21.0322, lng: 105.8142 }, HREF = 'rental-apartment/ha-noi/ba-dinh-district/toa', at = (l) => `${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district'}/toa-1022`;
const FLOOR = { 5001: '06', 5002: '08-11', 5003: '12A', 5004: '20-PP', 5005: '0' };
let site;
before(async () => {
  site = await testSite((q, s) => {
    const l = /^\/(vi|en|ja)\//.exec(q.url)?.[1] || 'en', id = Number(new URL(q.url, 'http://x').searchParams.get('id')), base = { projectId: id === 5006 ? 35 : 1022, projectName: 'Hannari Apartment', address: '1 Van Phuc', districtName: 'Ba Dinh District', districtNameEn: 'Ba Dinh District', provinceName: 'Hanoi', ...ME };
    const r = /GetLogUrlSite/.test(q.url) ? [] : /Project\/Detail/i.test(q.url) ? { projectDetail: { ...base, projectResiType: 1, urlHerf: at(l), photoList: [{ url: '/a.webp' }] }, dataSelected: {} }
      : /_GetDetail/.test(q.url) ? { apartmentDetail: { ...base, apartmentId: id, floorNo: FLOOR[id] || '06', buildingName: 'W3', apartmentNameDisp: H[l](FLOOR[id] || '06').replace('4830', id), apartmentType: 1, price: 1200, area: 80, bedRoomQty: 2, bathRoomQty: 1, photoList: [{ url: '/a.webp' }] } } : {};
    s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: r }));
  }, { PP_INDEX: '' });
  const items = Object.entries(FLOOR).map(([id, floor], i) => ({ id: Number(id), pid: 1022, order: i, project: 'Hannari Apartment', building: 'W3', floor, dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1200 + (i || 9), priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, ...ME, photo: '/x.webp', photoSmall: '/x-s.webp', href: `${HREF}/${id}` }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: { 1022: `${at('vi')}/x` }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const h1Of = (body) => /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(body)[1].replace(/<\/?span[^>]*>/g, ''); // chu trong H1, bo the khong xuong dong (viec 65)
const WANT = { vi: ['Tầng 6', 'Tầng 8-11'], en: ['Floor 6', 'Floor 8-11'], ja: ['6階', '8-11階'] };
test('trang can, trang toa, danh sach can, danh sach yeu thich: khong noi nao con so 0 dung truoc', async () => {
  const clean = (body, p) => assert.doesNotMatch(body.replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, ''), /(?:floor|tầng)\s*0\d|(?<!\d)0\d(?:-\d+)?\s*階|"floor":"0|\d-PP(?![\w.])|(?:floor|tầng)\s*0(?!\d)|(?<![\d.,])0\s*階/i, p);
  for (const l of ['vi', 'en', 'ja']) {
    const open = async (p) => { let r = await site.get(p); if (r.status === 301) r = await site.get(new URL(r.h.get('location'), 'http://x').pathname); assert.equal(r.status, 200, p); clean(r.body, p); return r.body; };
    const unit = await open(`/${l}/${at(l).replace('toa-1022', 'toa')}/5001`);
    assert.ok(unit.includes(WANT[l][0]) && unit.includes(WANT[l][1]), l); // duong dan trang + can khac cung toa
    const h1 = h1Of(unit); assert.match(h1, { vi: /^Căn hộ 2 phòng ngủ cho thuê tại .*, tòa W3, tầng 6 \(ID: 5001\)$/, en: /^2-bedroom apartment for rent at .*, Building W3, floor 6 \(ID: 5001\)$/, ja: /W3 ビル 2ベッドルーム 賃貸 6階 \(ID: 5001\)$/ }[l]);
    // viec 85 chi doi chu H1: JSON-LD giu ten cu
    const ld = [...unit.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((o) => o['@type'] === 'Apartment'); assert.match(ld.name, { vi: / - Tầng 6 \(ID: 5001\)$/, en: / - Floor 6 \(ID: 5001\)$/, ja: / - 6 階 \(ID: 5001\)$/ }[l]);
    assert.ok((await open(`/${l}/${at(l)}`)).includes(WANT[l][1]), l);
    const pp = await open(`/${l}/${at(l).replace('toa-1022', 'toa')}/5004`), h2 = h1Of(pp); assert.match(h2, { vi: /, tầng 20 \(/, en: /, floor 20 \(/, ja: / 20階 \(/ }[l]);
    const zero = await open(`/${l}/${at(l).replace('toa-1022', 'toa')}/5005`), h3 = h1Of(zero); assert.match(h3, { vi: /, tòa W3 \(ID/, en: /, Building W3 \(ID/, ja: /W3 ビル 2ベッドルーム 賃貸 \(ID/ }[l]);
    if (isResting(35)) assert.match(h1Of(await open(`/${l}/${at(l).replace('toa-1022', 'toa')}/5006`)), { vi: / - Tòa W3 - Tầng 6 \(ID: 5006\)$/, en: / - Building W3 - Floor 6 \(ID: 5006\)$/, ja: / - W3 ビル - 6 階 \(ID: 5006\)$/ }[l]); // toa doi chung: H1 cu
    assert.doesNotMatch(zero, /<dt>(Tầng|Floor|階)<\/dt>/, l); assert.match(zero, /ID 5005/, l);
    assert.ok((await open(`/${l}/${at(l).split('/').slice(0, 2).join('/')}`)).includes(WANT[l][0]), l); // the toa: ba can gia cao nhat = 5001, 5005 (tang 0), 5004 (20-PP)
    const fav = await site.get(`/api/units?ids=5001,5002,5003,5004,5005&lang=${l}`); assert.deepEqual(JSON.parse(fav.body).items.map((x) => x.floor), ['6', '8-11', '12A', '20', '']);
  }
});
