// Viec 75 (chinh lan 2, 28/12/2026): dich vu o cot "Da gom" ma gia tri la "Khong" chuyen sang "Chua gom" - bang dich vu, hoi dap, JSON-LD. Chay: node --test
import { test, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { testSite } from '../tools/test-site.mjs';
import { splitServices, saysNo } from '../src/service-split.mjs';

const s = (id, value = '') => ({ id, name: `dv ${id}`, value, unit: '' }), ids = (o) => [o.included.map((x) => x.id), o.excluded.map((x) => x.id)];
test('chi gia tri mang nghia "khong" moi chuyen; phi quan ly (11) va han muc dien nuoc (8) giu cho; khong lap dong da co', () => {
  for (const v of ['Không', ' không ', 'No', 'なし', 'Không'.normalize('NFD')]) assert.ok(saysNo(v), v);
  for (const v of ['', '0', 'Có', 'Yes', 'あり', 'Không giới hạn', '1 buổi/tuần', undefined]) assert.ok(!saysNo(v), String(v));
  assert.deepEqual(ids(splitServices([s(4), s(10, 'No'), s(6, 'Không'), s(11, 'なし'), s(8, 'Không'), s(3, '0')], [s(5)], 760)), [[4, 11, 8, 3], [5, 10, 6]]);
  assert.deepEqual(ids(splitServices([s(10, 'No')], [s(10)], 760)), [[], [10]]);
});
test('9 toa doi chung: giu nguyen toi het 20/01/2027, tu 21/01/2027 moi chuyen', () => {
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-20T23:00:00+07:00') });
  try {
    for (const pid of [1, 3, 32, 35, 80, 280, 283, 742, 927]) assert.deepEqual(ids(splitServices([s(10, 'Không')], [], pid)), [[10], []], pid);
    mock.timers.setTime(Date.parse('2027-01-21T00:01:00+07:00')); assert.deepEqual(ids(splitServices([s(10, 'Không')], [], 1)), [[], [10]]);
  } finally { mock.timers.reset(); }
});

const NAME = { 4: ['Dọn phòng', 'Housekeeping', 'ハウスキーピング'], 10: ['Ăn sáng', 'Breakfast', '朝食'], 6: ['Hóa chất giặt là', 'Laundry detergent', '洗濯洗剤'], 11: ['Phí quản lý tòa nhà', 'Building Management Fee', '物件管理費'] };
const NO = ['Không', 'No', 'なし'], L = ['vi', 'en', 'ja'];
let site;
const admin = (q, r) => {
  const u = new URL(q.url, 'http://x'), J = (o) => { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (/sitemap/.test(u.pathname)) { r.writeHead(200, { 'Content-Type': 'text/xml' }); return r.end('<urlset></urlset>'); }
  const i = Math.max(0, L.indexOf(/\/(vi|en|ja)\//i.exec(u.pathname)?.[1].toLowerCase())), id = Number(u.searchParams.get('id'));
  const sv = { serviceIncludedList: [4, 10, 6, 11].map((k) => ({ serviceId: k, serviceName: NAME[k][i], value: k === 4 ? '' : NO[i] })), serviceNotIncludedList: [] };
  if (/Project\/Detail/i.test(u.pathname) && id === 5001) return J({ result: { projectDetail: { projectId: id, projectName: 'Toa Dep 5001', provinceId: 1, address: 'So 5 Lieu Giai', photoList: [], ...sv }, dataSelected: { id: 1, title: 'Toa Dep 5001' } } });
  if (/Apartment\/_GetDetail/i.test(u.pathname) && id === 90) return J({ result: { apartmentDetail: { apartmentId: 90, projectId: 5001, projectName: 'Toa Dep 5001', districtName: 'Ba Đình', districtNameEn: 'Ba Đình District', address: 'So 5 Lieu Giai', price: 900, area: 55, bedRoomQty: 1, photoList: [], ...sv } } });
  return J({ result: {} });
};
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' }); await site.start(); });
after(() => site?.close());
const open = async (u) => { for (let i = 0; i < 4; i++) { const r = await site.get(u); if (r.status === 200) return r.body; assert.ok(r.status >= 300 && r.status < 400, `${u}: ${r.status}`); u = r.h.get('location'); } throw new Error('chuyen huong vong'); };
const col = (b, cls) => [...b.matchAll(new RegExp(`<ul class="svcl ${cls}">(.*?)</ul>`, 'gs'))].map((m) => m[1].replace(/<\/li>/g, '|').replace(/<span class="svcl__v">/g, ':').replace(/<[^>]*>/g, ''));
test('trang toa va trang can, ba thu tieng: hai cot dung; hoi dap va JSON-LD khong ke dich vu "khong"', async () => {
  for (const [i, l] of L.entries()) {
    const root = l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment', n = (k) => NAME[k][i];
    for (const u of [`/${l}/${root}/ha-noi/ba-dinh-district/toa-dep-5001-5001`, `/${l}/${root}/ha-noi/ba-dinh-district/toa-dep-5001/90`]) {
      const b = await open(u);
      assert.deepEqual(col(b, 'is-in'), [`${n(4)}|${n(11)}${l === 'en' ? '' : `:${NO[i]}`}|`], u); // phi quan ly: giu cach hien dang co
      assert.deepEqual(col(b, 'is-out'), [`${n(6)}|`, `${n(10)}|`], u); // muc tren dat them duoc, muc duoi
      const ld = [...b.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(' ');
      if (/5001$/.test(u)) { assert.ok(ld.includes(n(4)), u); assert.ok(b.split(n(10)).length === 2 && b.split(n(6)).length === 2, `${u}: chi con o bang dich vu`); } else assert.ok(!ld.includes(n(10)));
    }
  }
});
