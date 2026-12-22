// 23/12/2026: ngay trong JSON-LD (src/seo.mjs ldDate / ldLatest / ldModified). API Admin tra ngay khong kem mui gio (gio Ha Noi)
// -> noi +07:00; API chua tra ngay -> khong in dateModified (khong dung ngay hom nay). Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ldDate, ldLatest, ldModified, ORIGIN } from '../src/seo.mjs';

test('ldDate: chuoi API khong mui gio -> noi +07:00, bo phan le cua giay', () => {
  assert.equal(ldDate('2022-04-20T12:00:15.897'), '2022-04-20T12:00:15+07:00');
  assert.equal(ldDate('2026-12-22T09:05:00'), '2026-12-22T09:05:00+07:00');
  assert.equal(ldDate('2026-12-22T09:05:00.1234567'), '2026-12-22T09:05:00+07:00');
  assert.equal(ldDate('2026-12-22 09:05'), '2026-12-22T09:05:00+07:00');
});

test('ldDate: chuoi da co mui gio thi giu mui gio do', () => {
  assert.equal(ldDate('2026-12-22T02:05:00Z'), '2026-12-22T02:05:00Z');
  assert.equal(ldDate('2026-12-22T09:05:00+07:00'), '2026-12-22T09:05:00+07:00');
  assert.equal(ldDate('2026-12-22T11:05:00.5+0900'), '2026-12-22T11:05:00+09:00');
  assert.equal(ldDate('2026-12-22T02:05:00-05'), '2026-12-22T02:05:00-05:00');
});

test('ldDate: chi co ngay thi giu nguyen', () => {
  assert.equal(ldDate('2026-12-22'), '2026-12-22');
});

test('ldDate: trong / sai dang / ngay mac dinh cua .NET -> chuoi rong', () => {
  for (const x of [null, undefined, '', '   ', 'abc', '22/12/2026', '0001-01-01T00:00:00', '1900-01-01T00:00:00', '2026-13-45T00:00:00', '2026-12-22T25:61:00', 0, {}]) {
    assert.equal(ldDate(x), '', `gia tri ${JSON.stringify(x)}`);
  }
});

test('ldLatest: lay ngay moi hon, bo gia tri trong', () => {
  assert.equal(ldLatest('2026-12-20T10:00:00', '2026-12-22T08:00:00'), '2026-12-22T08:00:00+07:00');
  assert.equal(ldLatest('2026-12-22T08:00:00', '2026-12-20T10:00:00'), '2026-12-22T08:00:00+07:00');
  assert.equal(ldLatest(null, '2026-12-20T10:00:00'), '2026-12-20T10:00:00+07:00');
  assert.equal(ldLatest('2026-12-20T10:00:00', undefined), '2026-12-20T10:00:00+07:00');
  assert.equal(ldLatest('0001-01-01T00:00:00', '2025-03-01T00:00:00'), '2025-03-01T00:00:00+07:00');
});

test('ldLatest: so theo thoi diem that khi hai chuoi khac mui gio', () => {
  // 01:00 UTC = 08:00 Ha Noi, muon hon 07:30 Ha Noi
  assert.equal(ldLatest('2026-12-22T07:30:00', '2026-12-22T01:00:00Z'), '2026-12-22T01:00:00Z');
  // chi co ngay = 0 gio Ha Noi cua ngay do
  assert.equal(ldLatest('2026-12-22', '2026-12-21T23:00:00'), '2026-12-22');
  assert.equal(ldLatest('2026-12-22', '2026-12-22T00:00:01'), '2026-12-22T00:00:01+07:00');
});

test('ldLatest: API chua tra ngay nao -> chuoi rong', () => {
  assert.equal(ldLatest(), '');
  assert.equal(ldLatest(null, undefined, ''), '');
});

test('ldModified: API chua tra ngay -> null (khong in nut, khong dung ngay hom nay)', () => {
  for (const modified of [null, undefined, '', '0001-01-01T00:00:00']) {
    assert.equal(ldModified('WebPage', { url: '/vi/x', name: 'X', lang: 'vi', modified }), null);
  }
});

test('ldModified: trang toa nha -> WebPage co dateModified va tro toi thuc the toa nha', () => {
  const url = '/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/vinhomes-metropolis-1';
  const o = ldModified('WebPage', { url, name: 'Vinhomes Metropolis', lang: 'vi', modified: ldLatest('2026-12-01T10:00:00', '2026-12-22T15:30:00.25'), mainId: ORIGIN + url + '#building' });
  assert.equal(o['@type'], 'WebPage');
  assert.equal(o['@id'], ORIGIN + url + '#webpage');
  assert.equal(o.url, ORIGIN + url);
  assert.equal(o.name, 'Vinhomes Metropolis');
  assert.equal(o.inLanguage, 'vi-VN');
  assert.equal(o.dateModified, '2026-12-22T15:30:00+07:00');
  assert.deepEqual(o.mainEntity, { '@id': ORIGIN + url + '#building' });
  assert.equal(o.isPartOf['@id'], ORIGIN + '/#website');
  assert.equal('datePublished' in o, false);
});

test('ldModified: trang khu vuc / dau moi tinh -> CollectionPage, khong co mainEntity', () => {
  const o = ldModified('CollectionPage', { url: '/en/rental-apartment/ha-noi/tay-ho-district', name: 'Tay Ho', lang: 'en', modified: '2026-12-22T09:00:00' });
  assert.equal(o['@type'], 'CollectionPage');
  assert.equal(o.dateModified, '2026-12-22T09:00:00+07:00');
  assert.equal(o.inLanguage, 'en');
  assert.equal('mainEntity' in o, false);
});
