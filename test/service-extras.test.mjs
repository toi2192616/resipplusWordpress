// Ten muc "Chua gom trong gia" (viec 66, 28/12/2026): them "dat them duoc" chi khi moi dong deu la dich vu dat them duoc. Khong goi API.
import test from 'node:test';
import assert from 'node:assert/strict';
import { servicesHtml } from '../src/detail-parts.mjs';

const OLD = { vi: 'Chưa gồm trong giá', en: 'Not included', ja: '賃料に含まれないもの' };
const NEW = { vi: 'Chưa gồm trong giá, đặt thêm được', en: 'Not included, available as extras', ja: '賃料に含まれないもの（別途お申し込みいただけます）' };
const NAME = { 3: 'Internet', 4: 'Housekeeping', 5: 'Laundry', 6: 'Detergent', 7: 'Cable TV', 8: 'Power', 9: 'Water', 10: 'Breakfast', 11: 'Building fee', 12: 'Management', 50: 'Gym', 77: 'Car parking' };
const rows = (...ids) => ids.map((id) => ({ id, name: NAME[id], value: '', unit: '' }));
const heads = (l, m, pid) => [...servicesHtml(l, m, pid).matchAll(/<h3 class="dsec__h3">(.*?)<\/h3>/g)].map((x) => x[1].replace(/<\/?span[^>]*>/g, ''));
const at = (t, day) => t.mock.method(Date, 'now', () => Date.parse(`${day}T12:00:00+07:00`));

test('moi dong deu dat them duoc: ten moi, ba ngon ngu', () => {
  for (const l of ['vi', 'en', 'ja']) for (const ids of [[4], [3, 4, 5, 6, 9, 12]]) assert.deepEqual(heads(l, { excluded: rows(...ids) }, 15), [NEW[l]], `${l} ${ids}`);
});

test('co mot dong khac: giu ten cu', () => {
  for (const l of ['vi', 'en', 'ja']) for (const id of [7, 8, 10, 11, 50, 77]) assert.deepEqual(heads(l, { excluded: rows(4, id) }, 15), [OLD[l]], `${l} ${id}`);
});

test('chi co dien nuoc, hoac han muc ghi 0 o cot da gom: giu ten cu', () => {
  const zero = { id: 8, name: 'Power', value: '0', unit: '' };
  for (const l of ['vi', 'en', 'ja']) {
    assert.deepEqual(heads(l, { excluded: rows(8) }, 15), [OLD[l]], l);
    assert.deepEqual(heads(l, { included: [zero], excluded: rows(4) }, 15), [OLD[l]], l);
  }
});

test('khong co dong nao chua gom: khong hien muc', () => {
  for (const l of ['vi', 'en', 'ja']) assert.equal(heads(l, { included: rows(4) }, 15).length, 1, l);
});

test('9 toa doi chung giu ten cu het 20/01/2027, tu 21/01 moi doi', (t) => {
  const m = { excluded: rows(4, 5) }, clock = at(t, '2027-01-20');
  for (const pid of [1, 3, 32, 35, 80, 280, 283, 742, 927]) assert.deepEqual(heads('en', m, pid), [OLD.en], String(pid));
  assert.deepEqual(heads('en', m, 15), [NEW.en]);
  clock.mock.restore(); at(t, '2027-01-21');
  assert.deepEqual(heads('en', m, 1), [NEW.en]);
});
