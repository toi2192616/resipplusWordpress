// JSON-LD khoang gia theo so phong ngu cua trang toa nha (src/price-table.mjs rentOffersLd). Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bedRows, rentOffersLd } from '../src/price-table.mjs';

const u = (beds, price, area, more = {}) => ({ beds, price, area, ...more });
const O = { name: 'Vinhomes Metropolis', lang: 'vi', url: 'https://propertyplus.com.vn/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/vinhomes-metropolis-1', placeId: 'https://propertyplus.com.vn/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/vinhomes-metropolis-1#building', sellerId: 'https://propertyplus.com.vn/#organization' };
// 1 PN: 2 can; 2 PN: 3 can (1 can ghi 8 m², 1 can co gia den); 3 PN: 1 can chua co gia; studio: 1 can
const UNITS = [u(1, 1150, 50), u(1, 1300, 56), u(2, 1400, 79), u(2, 1500, 84, { priceTo: 1700 }), u(2, 1600, 8), u(3, 0, 120), u(0, 700, 35)];

test('moi loai can co gia -> 1 AggregateOffer dung so lieu cua bang; loai chua co gia bi bo', () => {
  const ld = rentOffersLd(bedRows(UNITS), O);
  assert.equal(ld['@context'], 'https://schema.org');
  const g = ld['@graph'];
  assert.deepEqual(g.map((x) => x.itemOffered.numberOfBedrooms ?? 0), [0, 1, 2]); // 3 PN khong co gia -> khong co offer
  assert.deepEqual(g[2], {
    '@type': 'AggregateOffer',
    name: 'Giá thuê căn 2 phòng ngủ tại Vinhomes Metropolis',
    url: O.url + '#gia-thue',
    lowPrice: 1400, highPrice: 1700, priceCurrency: 'USD', offerCount: 3,
    priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: 1400, maxPrice: 1700, priceCurrency: 'USD', unitText: 'MONTH' },
    businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut', availability: 'https://schema.org/InStock',
    seller: { '@id': 'https://propertyplus.com.vn/#organization' },
    itemOffered: { '@type': 'Apartment', name: 'Căn 2 phòng ngủ tại Vinhomes Metropolis', numberOfBedrooms: 2, floorSize: { '@type': 'QuantitativeValue', minValue: 79, maxValue: 84, unitCode: 'MTK' }, containedInPlace: { '@id': O.placeId } },
  });
  assert.deepEqual([g[1].lowPrice, g[1].highPrice, g[1].offerCount], [1150, 1300, 2]);
  // studio: khong ghi numberOfBedrooms; 1 muc dien tich -> value
  assert.equal('numberOfBedrooms' in g[0].itemOffered, false);
  assert.deepEqual(g[0].itemOffered.floorSize, { '@type': 'QuantitativeValue', value: 35, unitCode: 'MTK' });
  assert.deepEqual([g[0].lowPrice, g[0].highPrice], [700, 700]);
});

test('JSON hop le: chi so va chuoi, khong undefined / null, gia la so, tien te USD', () => {
  const ld = rentOffersLd(bedRows(UNITS), O);
  const json = JSON.stringify(ld);
  assert.deepEqual(JSON.parse(json), ld); // khong mat truong nao khi chuyen thanh JSON (khong co undefined)
  assert.doesNotMatch(json, /null|undefined|NaN/);
  for (const x of ld['@graph']) {
    assert.equal(typeof x.lowPrice, 'number');
    assert.ok(x.highPrice >= x.lowPrice && x.offerCount >= 1);
    assert.equal(x.priceCurrency, 'USD');
    assert.equal(x.priceSpecification.priceCurrency, 'USD');
    assert.equal(x['@type'], 'AggregateOffer');
    assert.equal(x.itemOffered['@type'], 'Apartment'); // khong gan Product
  }
  assert.doesNotMatch(json, /"Product"|VND|triệu/);
});

test('ten theo ngon ngu; id bang gia theo ngon ngu; khong co gia nao -> null', () => {
  const rows = bedRows([u(2, 1400, 79), u(2, 1700, 84)]);
  const en = rentOffersLd(rows, { ...O, lang: 'en' })['@graph'][0];
  assert.equal(en.name, 'Rent for 2-bedroom apartments at Vinhomes Metropolis');
  assert.equal(en.itemOffered.name, '2-bedroom apartments at Vinhomes Metropolis');
  assert.match(en.url, /#rent$/);
  const ja = rentOffersLd(rows, { ...O, lang: 'ja', name: 'メトロポリス' })['@graph'][0];
  assert.equal(ja.name, 'メトロポリス 2LDKの賃料');
  assert.equal(ja.itemOffered.name, 'メトロポリスの2LDK');
  assert.match(ja.url, /#yachin$/);
  assert.equal(rentOffersLd(bedRows([u(1, 0, 50), u(2, 0, 80)]), O), null);
  assert.equal(rentOffersLd(null, O), null);
  const bare = rentOffersLd(rows, { name: 'X', lang: 'vi', url: 'https://a/b' })['@graph'][0];
  assert.equal('seller' in bare, false);
  assert.equal('containedInPlace' in bare.itemOffered, false);
});
