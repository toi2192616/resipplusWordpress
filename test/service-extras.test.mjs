// Dich vu chua gom trong gia (viec 66, tach hai muc o viec 75, 28/12/2026): muc tren "dat them duoc", muc duoi cac dong con lai. Khong goi API.
import test from 'node:test';
import assert from 'node:assert/strict';
import { servicesHtml } from '../src/detail-parts.mjs';

const OUT = { vi: 'Chưa gồm trong giá', en: 'Not included', ja: '賃料に含まれないもの' };
const EXTRA = { vi: 'Chưa gồm trong giá, đặt thêm được', en: 'Not included, available as extras', ja: '賃料に含まれないもの（別途お申し込みいただけます）' };
const POWER = { vi: 'Điện nước', en: 'Electricity and water', ja: '電気・水道' };
const NAME = { 3: 'Internet', 4: 'Housekeeping', 5: 'Laundry', 6: 'Detergent', 7: 'Cable TV', 8: 'Power', 9: 'Water', 10: 'Breakfast', 11: 'Building fee', 12: 'Management', 50: 'Gym', 77: 'Car parking' };
const rows = (...ids) => ids.map((id) => ({ id, name: NAME[id], value: '', unit: '' })), names = (...ids) => ids.map((id) => NAME[id]);
const text = (h) => h.replace(/<[^>]*>/g, '');
/** [[ten muc, [ten dong]], ...] theo dung thu tu hien tren trang */
const groups = (l, m, pid = 15) => [...servicesHtml(l, m, pid).matchAll(/<h3 class="dsec__h3">(.*?)<\/h3><ul[^>]*>(.*?)<\/ul>/gs)]
  .map(([, h, ul]) => [text(h), [...ul.matchAll(/<li>(.*?)<\/li>/gs)].map((x) => text(x[1].replace(/<span class="svcl__v">.*?<\/span>/, '')))]);
const at = (t, day) => t.mock.method(Date, 'now', () => Date.parse(`${day}T12:00:00+07:00`));
const LANGS = ['vi', 'en', 'ja'], RESTING = [1, 3, 32, 35, 80, 280, 283, 742, 927];

test('co ca hai loai: hai muc, muc dat them duoc o tren, giu thu tu cua Admin trong tung muc', () => {
  for (const l of LANGS) assert.deepEqual(groups(l, { excluded: rows(4, 11, 12, 10, 9, 8, 7, 6, 5, 3) }), [[EXTRA[l], names(4, 12, 9, 6, 5, 3)], [OUT[l], names(11, 10, 8, 7)]], l);
});

test('chi co mot loai: chi mot muc', () => {
  for (const l of LANGS) for (const ids of [[4], [3, 4, 5, 6, 9, 12]]) assert.deepEqual(groups(l, { excluded: rows(...ids) }), [[EXTRA[l], names(...ids)]], `${l} ${ids}`);
  for (const l of LANGS) for (const ids of [[8], [7, 8, 10, 11]]) assert.deepEqual(groups(l, { excluded: rows(...ids) }), [[OUT[l], names(...ids)]], `${l} ${ids}`);
});

test('dong la (gym, gui xe) o muc duoi', () => {
  for (const l of LANGS) assert.deepEqual(groups(l, { excluded: rows(50, 4, 77) }), [[EXTRA[l], names(4)], [OUT[l], names(50, 77)]], l);
});

test('han muc dien nuoc ghi 0 o cot da gom: mot dong o muc duoi', () => {
  const zero = { id: 8, name: 'Power', value: '0', unit: '' };
  for (const l of LANGS) {
    assert.deepEqual(groups(l, { included: [zero], excluded: rows(4) }), [[EXTRA[l], names(4)], [OUT[l], [POWER[l]]]], l);
    assert.deepEqual(groups(l, { included: [zero] }), [[OUT[l], [POWER[l]]]], l);
  }
});

test('khong co dong nao chua gom: khong hien hai muc nay', () => {
  for (const l of LANGS) assert.equal(groups(l, { included: rows(4) }).length, 1, l);
});

test('9 toa doi chung giu mot muc, ten cu het 20/01/2027, tu 21/01 moi tach', (t) => {
  const m = { excluded: rows(4, 8, 5) }, clock = at(t, '2027-01-20');
  for (const l of LANGS) for (const pid of RESTING) assert.deepEqual(groups(l, m, pid), [[OUT[l], names(4, 8, 5)]], `${l} ${pid}`);
  assert.equal(groups('en', m, 15).length, 2);
  clock.mock.restore(); at(t, '2027-01-21');
  for (const l of LANGS) for (const pid of RESTING) assert.deepEqual(groups(l, m, pid), [[EXTRA[l], names(4, 5)], [OUT[l], names(8)]], `${l} ${pid}`);
});

test('gia tri chi co nghia "khong": hai muc chua gom chi con ten dich vu; gia tri that giu nguyen; cot da gom giu chu', () => {
  const NO = { vi: 'Không', en: 'No', ja: 'なし' }, vals = (h) => [...h.matchAll(/<span class="svcl__v">(.*?)<\/span>/g)].map((x) => x[1]);
  const it = (id, value) => ({ id, name: NAME[id], value, unit: '' });
  for (const l of LANGS) {
    const h = servicesHtml(l, { excluded: [it(6, NO[l]), it(10, ` ${NO[l]} `), it(4, 'USD 50')] }, 725);
    assert.deepEqual(vals(h), ['USD 50'], l); assert.deepEqual(groups(l, { excluded: [it(6, NO[l]), it(10, NO[l])] }, 725), [[EXTRA[l], names(6)], [OUT[l], names(10)]], l);
  }
  for (const l of ['vi', 'ja']) assert.deepEqual(vals(servicesHtml(l, { included: [it(10, NO[l])] }, 760)), [NO[l]], l);
});

test('viec 78: ten dich vu quan ly (ma 12) la link toi trang dich vu cung thu tieng, o ca hai cot; khong them chu', (t) => {
  const TO = { vi: '/vi/service/dich-vu-quan-ly-cua-property-plus-1', en: '/en/service/the-management-of-property-plus-1', ja: '/ja/service/the-management-of-property-plus-1' };
  const links = (h) => [...h.matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map((m) => [m[1], m[2]]), it = [{ id: 12, name: 'Management', value: 'English', unit: '' }];
  const clock = at(t, '2027-01-20');
  for (const l of LANGS) {
    for (const m of [{ included: it, excluded: rows(4) }, { included: rows(3), excluded: [...rows(4, 11), ...it] }]) {
      const h = servicesHtml(l, m, 740), old = servicesHtml(l, m, 32);
      assert.deepEqual(links(h), [[TO[l], 'Management']], l);
      assert.match(h, /<\/a><span class="svcl__v">English<\/span>/); // gia tri nam ngoai link
      assert.equal(links(old).length, 0, l);
    }
    assert.equal(links(servicesHtml(l, { included: rows(4), amenities: it }, 740)).length, 0, 'tien ich toa nha khong gan link');
    for (const pid of RESTING) assert.equal(links(servicesHtml(l, { included: it }, pid)).length, 0, `${l} ${pid}`);
  }
  clock.mock.restore(); at(t, '2027-01-21');
  for (const pid of RESTING) assert.equal(links(servicesHtml('vi', { excluded: it }, pid)).length, 1, pid);
});
