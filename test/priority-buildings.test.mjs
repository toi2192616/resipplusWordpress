// Khoi "Toa nha duoc tim nhieu" tren trang quan (src/priority-buildings.mjs). Chay: node --test   (khong goi API)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parsePriority, pickPriority, priorityHtml } from '../src/priority-buildings.mjs';

test('data/priority-buildings.json: dot 1 du 10 toa, id khong lap', () => {
  const list = parsePriority(JSON.parse(fs.readFileSync(new URL('../data/priority-buildings.json', import.meta.url), 'utf8')));
  assert.deepEqual(list.map((x) => x.id), [80, 1, 203, 3, 35, 280, 927, 45, 15, 742]);
  assert.ok(list.every((x) => x.name));
});

test('doc danh sach: bo id sai / lap, nhan ca dang so tran', () => {
  assert.deepEqual(parsePriority({ buildings: [{ id: 80, name: ' Lotte ' }, 15, { id: '203' }, { id: 80 }, { id: -1 }, { id: 'x' }, null, { id: 1.5 }] }),
    [{ id: 80, name: 'Lotte' }, { id: 15, name: '' }, { id: 203, name: '' }]);
  assert.deepEqual(parsePriority(null), []);
  assert.deepEqual(parsePriority({ buildings: 'x' }), []);
});

const INFO = {
  80: { name: 'Lotte The Residence Hanoi', dslug: 'ba-dinh-district', href: '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/lotte-the-residence-hanoi-80', n: 7 },
  1: { name: 'Vinhomes Metropolis', dslug: 'ba-dinh-district', href: '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/vinhomes-metropolis-1', n: 24 },
  203: { name: 'PentStudio Tây Hồ', dslug: 'tay-ho-district', href: '/vi/cho-thue-can-ho/ha-noi/quan-tay-ho/pentstudio-tay-ho--203', n: 3 },
  280: { name: 'The Authentic', dslug: 'tay-ho-district', href: '/vi/cho-thue-can-ho/ha-noi/quan-tay-ho/the-authentic-280', n: 0 },
  927: { name: 'The Five Residences Hanoi', dslug: 'ba-dinh-district', href: '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/the-five-residences-hanoi-927', n: 2, noindex: true },
  45: { name: 'Elegant Suites Westlake', dslug: 'tay-ho-district', href: '', n: 0 },
  15: { name: '', dslug: 'tay-ho-district', href: '/vi/cho-thue-can-ho/ha-noi/quan-tay-ho/ciputra-apartment-hanoi-15', n: 5 },
};
const LIST = [80, 1, 203, 3, 280, 927, 45, 15].map((id) => ({ id, name: '' }));
const look = (b) => (INFO[b.id] ? { id: b.id, ...INFO[b.id] } : null);

test('chi lay toa thuoc dung quan, giu thu tu file; bo toa khong ro URL / ten, toa noindex, toa khong biet', () => {
  assert.deepEqual(pickPriority(LIST, 'ba-dinh-district', look).map((x) => x.id), [80, 1]); // 927 dang noindex
  assert.deepEqual(pickPriority(LIST, 'tay-ho-district', look).map((x) => x.id), [203, 280]); // 45 khong co URL, 15 khong co ten
  assert.deepEqual(pickPriority(LIST, 'cau-giay-district', look), []);
  assert.deepEqual(pickPriority(LIST, '', look), []);
});

test('HTML: tieu de theo quan, link thang trang du an, so can; rong thi khong in gi', () => {
  const h = priorityHtml('vi', pickPriority(LIST, 'tay-ho-district', look), 'Quận Tây Hồ');
  assert.match(h, /<h2 id="tops-h" class="tops__h">Tòa nhà được tìm nhiều ở quận Tây Hồ<\/h2>/);
  assert.match(h, /<li><a href="\/vi\/cho-thue-can-ho\/ha-noi\/quan-tay-ho\/pentstudio-tay-ho--203">PentStudio Tây Hồ<small>3 căn<\/small><\/a><\/li>/);
  assert.match(h, /<li><a href="\/vi\/cho-thue-can-ho\/ha-noi\/quan-tay-ho\/the-authentic-280">The Authentic<\/a><\/li>/); // chua co can -> khong ghi so can
  assert.equal(priorityHtml('vi', [], 'Quận Tây Hồ'), '');
  assert.match(priorityHtml('en', [{ name: 'A & B', href: '/en/x/y/z/a-b-9', n: 1 }], 'Tay Ho'), /Most-searched buildings in Tay Ho<\/h2>[\s\S]*A &amp; B<small>1 home<\/small>/);
  assert.match(priorityHtml('ja', [{ name: 'Lotte', href: '/ja/x/y/z/--80', n: 7 }], 'バーディン区'), /バーディン区でよく検索される建物<\/h2>[\s\S]*Lotte<small>7件<\/small>/);
});
