// Test FAQ tu sinh (src/faq.mjs). Chay: node --test test/   (khong goi API, du lieu gia lap)
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildingFaq, districtFaq, mergeFaq, topicOf } from '../src/faq.mjs';
import { plainText } from '../src/util.mjs';
import { _setFx } from '../src/fx.mjs';

_setFx({ rate: 26170, date: '2026-12-01' }); // ty gia co dinh cho test (22/12: cau tra loi ve gia kem so tien dong quy doi)

const NOW = new Date(2026, 11, 12); // 12/2026
const opt = { now: NOW };

// Toa du du lieu: 3 can, dich vu da gom, sieu thi + phong kham + nha khoa gan
const full = {
  name: 'Lotte The Residence Hanoi',
  units: [
    { price: 2728, priceTo: 0, area: 64, beds: 1 },
    { price: 3000, priceTo: 3450, area: 120, beds: 2 },
    { price: 2900, priceTo: 0, area: 98, beds: 2 },
  ],
  included: [
    { id: 1, name: 'Dọn phòng', value: '3 lần/tuần', unit: '' },
    { id: 2, name: 'Internet', value: 'Có', unit: '' },
    { id: 8, name: 'Điện nước', value: '131', unit: 'USD / tháng' },
  ],
  near: [
    { type: 7, name: 'Nha khoa Dentist', km: 0.1 },
    { type: 12, name: 'Lotte Mart', km: 0.05 },
    { type: 2, name: 'Phòng khám Family Medical', km: 1.24 },
    { type: 12, name: 'Siêu thị xa hơn', km: 0.9 },
  ],
};

test('toa du du lieu: 4 cau, moi cau co so cua toa (vi)', () => {
  const f = buildingFaq('vi', full, opt);
  assert.deepEqual(f.map((x) => x.topic), ['price', 'size', 'services', 'near']);
  const [price, size, svc, near] = f.map((x) => x.text);
  assert.match(price, /Tháng 12\/2026, Lotte The Residence Hanoi đang có 3 căn cho thuê, giá từ \$2,728 đến \$3,450\/tháng \(khoảng 71 – 90 triệu đồng\)\./);
  assert.match(size, /từ 64 đến 120 m²/);
  assert.match(size, /1 phòng ngủ \(1 căn\), 2 phòng ngủ \(2 căn\)/);
  assert.match(svc, /Dọn phòng \(3 lần\/tuần\)/);
  assert.match(svc, /Internet(?! \()/); // "Có" khong in kem
  assert.match(svc, /Điện nước \(131 USD \/ tháng\)/);
  assert.match(near, /Siêu thị gần nhất là Lotte Mart, cách khoảng 50 m \(đường chim bay, khoảng 1 phút đi bộ\)\./);
  assert.match(near, /Phòng khám gần nhất là Phòng khám Family Medical, cách khoảng 1,2 km/);
  assert.doesNotMatch(near, /Nha khoa/); // nha khoa khong tinh la co so y te
  for (const x of f) assert.equal(x.a, `<p>${x.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')}</p>`);
});

test('toa du du lieu: en + ja (です・ます)', () => {
  const en = buildingFaq('en', { ...full, included: [{ id: 1, name: 'Housekeeping', value: '3 times a week' }, { id: 9, name: 'Dọn phòng hàng ngày', value: '' }] }, opt);
  assert.match(en[0].text, /^As of 12\/2026, Lotte The Residence Hanoi has 3 homes for rent, from \$2,728 to \$3,450 a month \(about VND 71–90 million\)\.$/);
  assert.match(en[2].text, /^Included in the rent: Housekeeping \(3 times a week\)\.$/); // ten chua dich (tieng Viet) bi bo
  assert.match(en[3].text, /The nearest supermarket is Lotte Mart, about 50 m away/);
  const ja = buildingFaq('ja', { ...full, included: [{ id: 1, name: '清掃', value: '週3回' }] }, opt);
  assert.equal(ja.length, 4);
  assert.match(ja[0].text, /^2026年12月現在、Lotte The Residence Hanoiでは3室を募集しており、賃料は月額\$2,728〜\$3,450（約7,100万〜9,000万ドン）です。$/);
  assert.match(ja[1].text, /64〜120m²/);
  for (const x of ja) assert.match(x.text, /(です|ます|おります)。$/, x.text);
  for (const x of ja) assert.match(x.q, /(か|ください)。?？?$/, x.q);
});

test('toa KHONG co du lieu: khong sinh cau nao (khong viet cau chung chung)', () => {
  assert.deepEqual(buildingFaq('vi', { name: 'Toa trong', units: [], included: [], near: [] }, opt), []);
  assert.deepEqual(buildingFaq('ja', { name: 'Toa trong' }, opt), []);
  assert.deepEqual(buildingFaq('en', { name: '', units: full.units }, opt), []);
});

test('thieu tung phan thi bo dung cau do', () => {
  // can khong co gia -> bo cau gia, van co cau dien tich
  const noPrice = buildingFaq('vi', { name: 'A', units: [{ price: 0, area: 50, beds: 0 }] }, opt);
  assert.deepEqual(noPrice.map((x) => x.topic), ['size']);
  assert.match(noPrice[0].text, /^Căn đang cho thuê rộng 50 m², studio\.$/);
  // chi co nha khoa quanh toa -> noi ro la nha khoa (viec 57)
  assert.equal(buildingFaq('vi', { name: 'A', near: [{ type: 7, name: 'Westcoast', km: 0.2 }] }, opt)[0].q, 'Từ A đến nha khoa gần nhất bao xa?');
  // chi co sieu thi -> cau hoi chi noi sieu thi
  const shop = buildingFaq('en', { name: 'A', near: [{ type: 12, name: 'Mart', km: 3.4 }] }, opt);
  assert.equal(shop[0].q, 'How far is A from the nearest supermarket?');
  assert.match(shop[0].text, /about 3\.4 km away \(straight-line distance\)\.$/); // xa -> khong ghi phut di bo
  // tat ca ten dich vu chua dich tren trang EN -> khong co cau dich vu
  assert.equal(buildingFaq('en', { name: 'A', included: [{ name: 'Dọn phòng hàng ngày' }, { name: 'Truyền hình cáp' }] }, opt).length, 0);
  // 1 can, gia "tu - den"
  const one = buildingFaq('vi', { name: 'B', units: [{ price: 900, priceTo: 1100, area: 0, beds: 2 }] }, opt);
  assert.match(one[0].text, /đang có 1 căn cho thuê, giá từ \$900 đến \$1,100\/tháng \(khoảng 24 – 29 triệu đồng\)\./);
  assert.match(one[1].text, /^Căn đang cho thuê 2 phòng ngủ\.$/);
  // nhieu can cung gia
  const same = buildingFaq('en', { name: 'C', units: [{ price: 700, beds: 1 }, { price: 700, beds: 1 }] }, opt);
  assert.match(same[0].text, /has 2 homes for rent, all at \$700 a month \(about VND 18 million\)\./);
});

test('cau Admin dat truoc, cau tu sinh chi bo sung chu de chua hoi', () => {
  const admin = [{ q: 'Giá thuê đã bao gồm những gì?', a: '<p>Đã gồm phí dịch vụ.</p>' }, { q: 'Tòa nhà có bể bơi không?', a: '<p>Có.</p>' }];
  assert.equal(topicOf(admin[0].q), 'services'); // "giá ... bao gồm" = dich vu, khong phai gia
  assert.equal(topicOf(admin[1].q), '');
  const merged = mergeFaq(admin, buildingFaq('vi', full, opt));
  assert.deepEqual(merged.map((x) => x.topic || 'admin'), ['admin', 'admin', 'price', 'size', 'near']);
  assert.equal(merged[0].q, admin[0].q);
  assert.deepEqual(mergeFaq([{ q: 'How much is the rent?', a: 'x' }], buildingFaq('en', full, opt)).map((x) => x.topic || 'admin'), ['admin', 'size', 'services', 'near']);
  assert.equal(topicOf('最寄りのスーパーはどこですか？'), 'near');
  assert.deepEqual(mergeFaq([], []), []);
});

test('trang quan: gia, so toa, so can, loai can', () => {
  const units = [
    { pid: 1, price: 500, beds: 0 }, { pid: 1, price: 800, priceTo: 950, beds: 1 },
    { pid: 2, price: 1200, beds: 2 }, { pid: 3, price: 0, beds: 2 },
  ];
  const vi = districtFaq('vi', { area: 'Quận Tây Hồ', units }, opt);
  assert.deepEqual(vi.map((x) => x.topic), ['price', 'count', 'beds']);
  assert.equal(vi[0].q, 'Giá thuê căn hộ ở quận Tây Hồ khoảng bao nhiêu?');
  assert.match(vi[0].text, /Tháng 12\/2026, giá thuê căn hộ ở quận Tây Hồ trên Property Plus từ \$500 đến \$1,200\/tháng, khoảng 13 – 31 triệu đồng \(4 căn đang cho thuê\)\./);
  assert.match(vi[1].text, /Property Plus đang có 4 căn cho thuê trong 3 tòa nhà ở quận Tây Hồ \(tháng 12\/2026\)\./);
  assert.match(vi[2].text, /Studio: 1 căn, từ \$500\/tháng; 1 phòng ngủ: 1 căn, từ \$800\/tháng; 2 phòng ngủ: 2 căn, từ \$1,200\/tháng\./);
  const en = districtFaq('en', { area: 'Tay Ho District', units }, opt);
  assert.match(en[1].text, /^Property Plus has 4 homes for rent in 3 buildings in Tay Ho District \(as of 12\/2026\)\.$/);
  const ja = districtFaq('ja', { area: 'タイホ区', units }, opt);
  for (const x of ja) assert.match(x.text, /(です|ます|おります)[。）]*$/, x.text);
  assert.match(ja[0].text, /賃料は月額\$500〜\$1,200（約1,300万〜3,100万ドン）です。$/);
});

test('trang quan KHONG co du lieu: khong sinh cau nao', () => {
  assert.deepEqual(districtFaq('vi', { area: 'Quận X', units: [] }, opt), []);
  assert.deepEqual(districtFaq('en', { area: '', units: [{ pid: 1, price: 500, beds: 1 }] }, opt), []);
  // co can nhung khong can nao co gia -> bo cau gia, van co so can + loai can (khong in "tu $..")
  const np = districtFaq('vi', { area: 'Quận Y', units: [{ pid: 1, price: 0, beds: 1 }] }, opt);
  assert.deepEqual(np.map((x) => x.topic), ['count', 'beds']);
  assert.match(np[1].text, /1 phòng ngủ: 1 căn\.$/);
});

test('du lieu Admin ban: nha khoa xep loai benh vien, gia tri "あり", thuc the HTML', () => {
  const near = [{ type: 1, name: 'Peace Dental Clinic', km: 0.03 }, { type: 1, name: 'Bệnh viện Việt Pháp', km: 2.1 }];
  const vi = buildingFaq('vi', { name: 'A', near }, opt);
  assert.match(vi[0].text, /^Bệnh viện gần nhất là Bệnh viện Việt Pháp, cách khoảng 2,1 km \(đường chim bay, khoảng 33 phút đi bộ\)\.$|^Bệnh viện gần nhất là Bệnh viện Việt Pháp, cách khoảng 2,1 km \(đường chim bay\)\.$/);
  assert.match(buildingFaq('vi', { name: 'A', near: near.slice(0, 1) }, opt)[0].text, /^Nha khoa gần nhất là Peace Dental Clinic, /); // chi co nha khoa -> khong goi la benh vien
  const ja = buildingFaq('ja', { name: 'A', included: [{ name: '物件管理費', value: 'あり' }, { name: '清掃', value: '週6回' }] }, opt);
  assert.equal(ja[0].text, '賃料には、物件管理費、清掃（週6回）が含まれております。');
  assert.equal(plainText('<p>S&acirc;n bay N&ocirc;i B&agrave;i&nbsp;&amp; <b>x</b></p>'), 'Sân bay Nôi Bài & x');
});

test('dien tich < 15 m² (nhap sai) khong vao khoang min-max', () => {
  const units = [{ price: 1600, area: 8, beds: 2 }, { price: 1500, area: 15, beds: 1 }, { price: 3000, area: 120, beds: 3 }];
  const size = (lang) => plainText(buildingFaq(lang, { name: 'Vinhomes Metropolis', units }, opt).find((x) => x.id === 'size' || x.topic === 'size' || /rộng|big|広さ/.test(x.q)).a);
  assert.match(size('vi'), /từ 15 đến 120 m²/);
  assert.match(size('en'), /15 to 120 m²/);
  assert.match(size('ja'), /15〜120m²/);
  const only = buildingFaq('vi', { name: 'X', units: [{ price: 900, area: 8, beds: 1 }] }, opt).find((x) => /rộng/.test(x.q));
  assert.doesNotMatch(plainText(only.a), /m²/);
});
