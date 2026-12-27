// So tang khong con so 0 dung truoc ("Floor 06" -> "Floor 6") o moi cho web in tang (viec 57 bo sung, 27/12/2026). Mau chuoi: can 4830 that.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { floorNo } from '../src/util.mjs';
import { unitHeading } from '../src/seo-auto.mjs';
import { unitView } from '../src/finder-query.mjs';

test('floorNo: bo so 0 dung truoc, con lai giu nguyen', () => {
  for (const [a, b] of [['06', '6'], ['09', '9'], ['08-11', '8-11'], ['08-09', '8-9'], ['06-PP', '6-PP'], [' 05 ', '5'], ['012A', '12A'], ['007', '7'], ['4 - 05', '4 - 5'], [6, '6']]) assert.equal(floorNo(a), b, a);
  for (const v of ['G', '12A', '10', '20', '100', '0', 'B01', 'E2-16', '35-36', '1 + 2', '7+8+9', '20-PP']) assert.equal(floorNo(v), v);
  for (const v of ['', null, undefined]) assert.equal(floorNo(v), '');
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

const ME = { lat: 21.0322, lng: 105.8142 }, HREF = 'rental-apartment/ha-noi/ba-dinh-district/toa', at = (l) => `${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district'}/toa-1022`;
const FLOOR = { 5001: '06', 5002: '08-11', 5003: '12A' };
let site;
before(async () => {
  site = await testSite((q, s) => {
    const l = /^\/(vi|en|ja)\//.exec(q.url)?.[1] || 'en', id = Number(new URL(q.url, 'http://x').searchParams.get('id')), base = { projectId: 1022, projectName: 'Hannari Apartment', address: '1 Van Phuc', districtName: 'Ba Dinh District', districtNameEn: 'Ba Dinh District', provinceName: 'Hanoi', ...ME };
    const r = /GetLogUrlSite/.test(q.url) ? [] : /Project\/Detail/i.test(q.url) ? { projectDetail: { ...base, projectResiType: 1, urlHerf: at(l), photoList: [{ url: '/a.webp' }] }, dataSelected: {} }
      : /_GetDetail/.test(q.url) ? { apartmentDetail: { ...base, apartmentId: id, floorNo: FLOOR[id], buildingName: 'W3', apartmentNameDisp: H[l](FLOOR[id]).replace('4830', id), apartmentType: 1, price: 1200, area: 80, bedRoomQty: 2, bathRoomQty: 1, photoList: [{ url: '/a.webp' }] } } : {};
    s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: r }));
  }, { PP_INDEX: '' });
  const items = Object.entries(FLOOR).map(([id, floor], i) => ({ id: Number(id), pid: 1022, order: i, project: 'Hannari Apartment', building: 'W3', floor, dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1200 + i, priceTo: 0, area: 80, beds: 2, baths: 1, type: 1, ...ME, photo: '/x.webp', photoSmall: '/x-s.webp', href: `${HREF}/${id}` }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: { 1022: `${at('vi')}/x` }, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
});
after(() => site?.close());

const WANT = { vi: ['Tầng 6', 'Tầng 8-11'], en: ['Floor 6', 'Floor 8-11'], ja: ['6階', '8-11階'] };
test('trang can, trang toa, danh sach can, danh sach yeu thich: khong noi nao con so 0 dung truoc', async () => {
  const clean = (body, p) => assert.doesNotMatch(body.replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, ''), /(?:floor|tầng)\s*0\d|(?<!\d)0\d(?:-\d+)?\s*階|"floor":"0\d/i, p);
  for (const l of ['vi', 'en', 'ja']) {
    const open = async (p) => { let r = await site.get(p); if (r.status === 301) r = await site.get(new URL(r.h.get('location'), 'http://x').pathname); assert.equal(r.status, 200, p); clean(r.body, p); return r.body; };
    const unit = await open(`/${l}/${at(l).replace('toa-1022', 'toa')}/5001`);
    assert.ok(unit.includes(WANT[l][0]) && unit.includes(WANT[l][1]), l); // duong dan trang + can khac cung toa
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(unit)[1]; assert.match(h1, { vi: /- Tầng 6 \(/, en: /- Floor 6 \(/, ja: /- 6 階 \(/ }[l]);
    assert.ok((await open(`/${l}/${at(l)}`)).includes(WANT[l][1]), l);
    assert.ok((await open(`/${l}/${at(l).split('/').slice(0, 2).join('/')}`)).includes(WANT[l][0]), l);
    const fav = await site.get(`/api/units?ids=5001,5002,5003&lang=${l}`); assert.deepEqual(JSON.parse(fav.body).items.map((x) => x.floor), ['6', '8-11', '12A']);
  }
});
