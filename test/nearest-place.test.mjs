// Viec 57 (27/12/2026): ba dong "gan nhat" cua khoi "Quanh toa nha" chon dung loai dia diem; thu y khong mang nhan Benh vien. Khong goi Admin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nearby } from '../src/models.mjs';
import { nearbyHtml } from '../src/detail-parts.mjs';
import { buildingFaq } from '../src/faq.mjs';
import { placeType } from '../src/place-parts.mjs';
import { FACILITY, PLACE_TYPES, VET, MALL, realType, isMall, nearestShop, nearestCare } from '../src/place-types.mjs';
import { testSite } from '../tools/test-site.mjs';

const LANGS = ['vi', 'en', 'ja'], ME = { lat: 21.06, lng: 105.82, name: 'Toa' };
let id = 0;
/** step: so buoc di xa toa (moi buoc ~110 m). name: mot ten, hoac [vi, en, ja]. */
const spot = (type, name, step) => ({ id: ++id, type, name, step });
const list = (l, spots) => nearby(spots.map((s) => ({ ...s, name: Array.isArray(s.name) ? s.name[LANGS.indexOf(l)] : s.name, locationLat: ME.lat + s.step * 0.001, locationLng: ME.lng })), ME.lat, ME.lng, l);
const html = (l, spots) => nearbyHtml(l, list(l, spots), ME);
/** Cac dong noi bat: [[nhan, ten]]; nut phai tro dung dia diem trong du lieu ban do. */
const plain = (s) => s.replace(/&amp;/g, '&');
const keys = (l, spots) => {
  const h = html(l, spots), near = JSON.parse(/id="near-data">([\s\S]*?)<\/script>/.exec(h)[1]).near;
  return [...h.matchAll(/<span class="near__k">(.*?)<\/span><button type="button" class="near__kn" data-near="(\d+)">(.*?)<\/button>/g)].map(([, k, i, n]) => { assert.equal(near[i].n, plain(n)); return [k, plain(n)]; });
};
/** Danh sach theo nhom: { nhan: [cham mau, ten...] }. */
const groups = (l, spots) => Object.fromEntries([...html(l, spots).matchAll(/<div class="near__g"><h3><span class="near__dot near__dot--(\w+)"><\/span>(.*?)<\/h3>([\s\S]*?)<\/ul>/g)].map(([, dot, k, ul]) => [k, [dot, ...[...ul.matchAll(/<button[^>]*><span>(.*?)<\/span>/g)].map((m) => plain(m[1]))]]));

const SUPER = ['Siêu thị gần nhất', 'Nearest supermarket', '最寄りのスーパー'], MARKET = ['Chợ gần nhất', 'Nearest market', '最寄りの市場'];
const CARE = ['Cơ sở y tế gần nhất', 'Nearest clinic or hospital', '最寄りの医療機関'], DENTIST = ['Nha khoa gần nhất', 'Nearest dental clinic', '最寄りの歯科クリニック'];
const HOM = ['Chợ Hôm', 'Hom market', 'Hom市場'], FLOWERS = ['Chợ hoa Quảng Bá', 'Quang Ba flower market', 'クアンバ花市場'];
const VETS = [['Asvelis Veterinary Hospital', 'Asvelis Veterinary Hospital', 'Asvelis Veterinary病院'], ['Phòng Khám Thú Gaia', 'Gaia Pets Clinic & Resort', 'Gaia Pets クリニック＆リゾート'], ['Bệnh viện thú y Hà Nội', 'Happy Pet Clinic', 'ハッピーペットクリニック'], ['Thú y Tây Hồ', 'Hanoi veterinarian', 'ハノイ動物病院']];

test('sieu thi: xa hon cho van chon sieu thi; chi co cho thi doi nhan; chi co cho hoa thi khong hien dong, van con trong danh sach', () => {
  for (const [i, l] of LANGS.entries()) {
    assert.deepEqual(keys(l, [spot(13, HOM, 1), spot(12, 'Home Food', 5)]), [[SUPER[i], 'Home Food']], l);
    assert.deepEqual(keys(l, [spot(13, FLOWERS, 1), spot(13, HOM, 3)]), [[MARKET[i], HOM[i]]], l);
    assert.deepEqual(keys(l, [spot(13, FLOWERS, 1)]), [], l);
    assert.deepEqual(groups(l, [spot(13, FLOWERS, 1)]), { [FACILITY[13][i]]: ['shop', FLOWERS[i]] }, l);
  }
  // ten Admin chua dich: ban Anh, Nhat hien ten bo dau, van phan biet cho hoa voi cho Hoa Binh
  for (const l of ['en', 'ja']) assert.deepEqual(keys(l, [spot(13, 'Chợ hoa Quảng Bá', 1), spot(13, 'Chợ Hòa Bình', 2)]).map((x) => x[1]), ['Cho Hoa Binh'], l);
});

test('y te: bo qua thu y va nha khoa du gan hon; chi co nha khoa thi doi nhan; chi co thu y thi khong hien dong', () => {
  for (const [i, l] of LANGS.entries()) {
    for (const vet of VETS) assert.deepEqual(keys(l, [spot(1, vet, 1), spot(2, 'Raffles Medical', 4)]), [[CARE[i], 'Raffles Medical']], `${l} ${vet[i]}`);
    assert.deepEqual(keys(l, VETS.map((v, k) => spot(1, v, k + 1))), [], l);
    // Admin xep nha khoa vao loai 7, hoac nham vao loai 1, 2
    for (const type of [7, 2, 1]) {
      const dental = spot(type, ['Nha khoa Westcoast', 'Westcoast Dental Clinic', 'ウェストコーストデンタルクリニック'], 1);
      assert.deepEqual(keys(l, [dental, spot(1, 'Raffles Medical', 2)]), [[CARE[i], 'Raffles Medical']], `${l} ${type}`);
      assert.deepEqual(keys(l, [dental]), [[DENTIST[i], dental.name[i]]], `${l} ${type}`);
    }
    // phong kham da khoa co ca khoa rang van la phong kham
    const both = ['Phòng khám đa khoa và nha khoa Sakura', 'Sakura Medical & Dental Clinic', 'さくら総合診療・歯科クリニック'];
    assert.deepEqual(keys(l, [spot(2, both, 1), spot(1, 'Raffles Medical', 2)]), [[CARE[i], both[i]]], l);
    assert.deepEqual(keys(l, [spot(2, 'さくら総合歯科', 1)]), [[DENTIST[i], 'さくら総合歯科']], l); // 総合歯科 = nha khoa tong quat
  }
});

test('thu y: nhom rieng, mau Dich vu khac, xep cuoi; benh vien that giu nhan; trang dia diem dung cung nhan', () => {
  assert.deepEqual(FACILITY[VET], ['Thú y', 'Veterinary clinic', '動物病院']);
  for (const [i, l] of LANGS.entries()) {
    const g = groups(l, [spot(1, VETS[0], 1), spot(1, 'Vinmec', 2), spot(5, 'Van Phuc Piano', 3), spot(2, VETS[1], 4)]);
    assert.deepEqual(Object.keys(g), [FACILITY[1][i], FACILITY[5][i], FACILITY[VET][i]], l);
    assert.deepEqual(g[FACILITY[1][i]], ['med', 'Vinmec'], l);
    assert.deepEqual(g[FACILITY[VET][i]], ['svc', VETS[0][i], VETS[1][i]], l);
    for (const vet of VETS) assert.equal(placeType({ type: 1, typeDisp: '1.Bệnh viện', name: vet[i] }, l), FACILITY[VET][i], vet[i]);
    assert.equal(placeType({ typeDisp: '1.Bệnh viện', name: VETS[0][i] }, l), FACILITY[VET][i]);
    assert.equal(placeType({ type: 1, typeDisp: '1.Bệnh viện', name: 'Vinmec' }, l), FACILITY[1][i]);
  }
  // "pet" phai la ca tu: nhan pet clinic, pet hospital, petcare; khong bat chu co "pet" nam trong tu khac
  for (const n of ['Happy Pet Clinic', 'PET HOSPITAL', 'Hanoi Petcare', 'Pet-care Tay Ho', 'Pets & Vets', 'ハッピーペットクリニック']) assert.equal(realType(2, n), VET, n);
  for (const n of ['Petrovietnam Hospital', 'Carpet Clinic', 'Competent Care', 'St Peter Clinic', 'Petite Clinic', 'Bệnh viện Việt Pháp']) assert.equal(realType(2, n), 2, n);
  // chi xet ten o loai y te
  assert.deepEqual([realType(5, 'Pet shop'), realType(8, 'ペットカフェ'), realType(1, 'Petrolimex Hospital'), realType('2', 'Raffles')], [5, 8, 1, 2]);
});

test('cau hoi thuong gap cua toa nha chon cung dia diem voi dong noi bat', () => {
  const faq = (l, spots) => buildingFaq(l, { name: 'Toa', near: list(l, spots) });
  for (const [i, l] of LANGS.entries()) {
    const spots = [spot(13, FLOWERS, 1), spot(13, HOM, 2), spot(12, 'Home Food', 5), spot(1, VETS[0], 1), spot(7, 'Picasso', 2), spot(2, 'Raffles Medical', 6)];
    const text = faq(l, spots)[0].text;
    for (const [, n] of keys(l, spots)) assert.ok(text.includes(n), `${l}: ${n}`);
    for (const n of [FLOWERS[i], HOM[i], VETS[0][i], 'Picasso']) assert.ok(!text.includes(n), `${l}: ${n}`);
    assert.equal(faq(l, [spot(13, FLOWERS, 1), spot(1, VETS[0], 1)]).length, 0, l);
    assert.ok(faq(l, [spot(2, 'Peace Dental Clinic', 1)])[0].text.toLowerCase().includes(FACILITY[7][i].toLowerCase()), l);
  }
});

// Admin ghi 16 sieu thi AEON MaxValu (ma 453-468) la loai 13 (Cho)
const MAXVALU = ['AEON MaxValu The Five', 'AEON Max Valu', 'aeon maxvalu', 'AEON MAX  VALU Kosmo', 'イオンマックスバリュ', 'マックス バリュ'];
test('AEON MaxValu ghi loai cho: tinh la sieu thi o dong noi bat, danh sach nhom, cau hoi, nhan trang dia diem; Admin doi thanh loai 12 van ra nhu vay', () => {
  for (const [i, l] of LANGS.entries()) for (const type of [13, 12]) {
    for (const n of MAXVALU) {
      assert.equal(realType(type, n), 12, n); assert.equal(realType(String(type), n), 12, n);
      for (const d of [{ type, name: n }, { type, typeDisp: type === 13 ? '13.Chợ' : '12.Siêu thị', name: n }, { typeDisp: type === 13 ? '13.Chợ' : '12.Siêu thị', name: n }]) if (d.typeDisp || l !== 'vi') assert.equal(placeType(d, l), PLACE_TYPES[12][i], `${l} ${type} ${n}`);
    }
    // gan hon sieu thi khac thi duoc chon; cho gan hon khong thang sieu thi
    const spots = [spot(13, HOM, 1), spot(type, MAXVALU[0], 2), spot(12, 'Home Food', 5)];
    assert.deepEqual(keys(l, spots), [[SUPER[i], MAXVALU[0]]], `${l} ${type}`);
    assert.deepEqual(groups(l, spots), { [FACILITY[12][i].replace('&', '&amp;')]: ['shop', MAXVALU[0], 'Home Food'], [FACILITY[13][i]]: ['shop', HOM[i]] }, `${l} ${type}`);
    const f = buildingFaq(l, { name: 'Toa', near: list(l, spots) })[0]; assert.ok(f.text.includes(MAXVALU[0]) && !f.text.includes(HOM[i]) && f.q.toLowerCase().includes(PLACE_TYPES[12][i].toLowerCase()), f.text);
  }
  // cho that va loai khac khong doi
  for (const [t, n] of [[13, 'Chợ Hôm'], [13, 'Maximark'], [13, 'Value Market'], [3, 'MaxValu Food Court'], [5, 'MaxValu']]) assert.equal(realType(t, n), t, n);
  assert.equal(placeType({ type: 13, typeDisp: '13.Chợ', name: 'Chợ Hôm' }, 'vi'), 'Chợ');
});

test('trang dia diem AEON MaxValu: nhan va mo ta tu sinh la sieu thi, khong con chu cho', async () => {
  const detail = { id: 465, type: 13, typeDisp: '13.Chợ', name: 'AEON MaxValu The Five', address: '343 Doi Can', description: '', photoList: [], locationLat: 21.06, locationLng: 105.82 };
  const site = await testSite((q, s) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: /EasyLiving\/_Detail/.test(q.url) ? { detail, otherList: [] } : [] })); });
  try {
    await site.start();
    for (const [i, l] of LANGS.entries()) {
      const { status, body } = await site.get(`/${l}/easy-living/465`), main = /<main[\s\S]*<\/main>/.exec(body)[0];
      assert.equal(status, 200); assert.ok(main.includes(PLACE_TYPES[12][i]), l);
      assert.ok(/<meta name="description" content="([^"]*)"/.exec(body)[1].startsWith(PLACE_TYPES[12][i]), l);
      assert.doesNotMatch(main, />\s*(?:Chợ|Market|市場)\s*[<·]/u, l);
    }
  } finally { await site.close(); }
});

// Ten that trong Admin (loai 12), ban Viet, Anh, Nhat; cung mot noi thi ba thu tieng phai ra nhu nhau.
const MALLS = [['Tràng Tiền Plaza', 'Trang Tien Plaza', 'Trang Tien Plaza'], ['Vincom Mega Mall Royal City', 'Vincom Mega Mall Royal City', 'Vincom Mega Mall Royal City'], ['Vincom Center Metropolis Liễu Giai', 'Vincom Center Metropolis Lieu Giai', 'Vincom Center Metropolis Lieu Giai'],
  ['Aeon Mall Long Biên', 'Long Bien Aeon Mall', 'イオンモールロンビエン'], ['Trung Tâm Thương Mại The Garden', 'The Garden shopping center', 'The Garden Big C ショッピングセンター'], ['Syrena Shopping Center', 'Syrena Shopping Center', 'Syrena ショッピングセンター'], ['Vincom Mega Mall Smart City', 'Vincom Mega Mall Smart City', 'Vincom Mega Mall Smart City']];
const SHOPS = [['Siêu Thị Big C Thăng Long', 'Thang Long Big C Shopping Center', 'Thang Long Big C ショッピングセンター'], ['Shop Akuruhi', 'Shop Akuruhi - Japanese Minh Nhat Food Shop', 'アクルヒスーパーマーケット'], ['LOTTE Mart', 'LOTTE Mart', 'LOTTE Mart'], ['Aeon Citimart', 'Aeon Citimart', 'Aeon Citimart'], ['WinMart Vincom Nguyễn Chí Thanh', 'WinMart Vincom Nguyen Chi Thanh', 'WinMart Vincom Nguyen Chi Thanh店'], ['Smallmart', 'Small Shop', 'Small Shop']];
test('trung tam thuong mai: chi vao dong noi bat khi khong co sieu thi, khong co cho; nhan rieng, cau hoi cung chu; toa doi chung cach cu', () => {
  const NEAR_MALL = ['Trung tâm thương mại gần nhất', 'Nearest shopping mall', '最寄りのショッピングモール'];
  for (const [i, l] of LANGS.entries()) {
    for (const m of MALLS) assert.ok(isMall({ type: 12, name: m[i] }), m[i]);
    for (const s of SHOPS) assert.ok(!isMall({ type: 12, name: s[i] }), s[i]);
    const mall = spot(12, MALLS[0], 1), more = [spot(12, 'WinMart+', 5), spot(13, HOM, 3), spot(13, FLOWERS, 2)];
    assert.deepEqual(keys(l, [mall, ...more]), [[SUPER[i], 'WinMart+']], l);
    assert.deepEqual(keys(l, [mall, ...more.slice(1)]), [[MARKET[i], HOM[i]]], l);
    assert.deepEqual(keys(l, [mall, more[2]]), [[NEAR_MALL[i], MALLS[0][i]]], l); // cho hoa khong tinh
    const f = buildingFaq(l, { name: 'Toa', near: list(l, [mall]) })[0]; assert.ok(f.q.includes(['trung tâm thương mại', 'shopping mall', 'ショッピングモール'][i]) && f.text.includes(MALLS[0][i]) && !/siêu thị|supermarket|スーパー/i.test(f.q + f.text), f.text);
    // danh sach: mot nhom chung; the tren ban do noi ve tung noi
    const h = html(l, [mall, more[0]]), map = JSON.parse(/id="near-data">([\s\S]*?)<\/script>/.exec(h)[1]).near;
    assert.deepEqual(groups(l, [mall, more[0]]), { [['Siêu thị, trung tâm thương mại', 'Supermarkets & malls', 'スーパー・ショッピングモール'][i].replace('&', '&amp;')]: ['shop', MALLS[0][i], 'WinMart+'] }, l);
    assert.deepEqual(map.map((x) => x.l), [PLACE_TYPES[MALL][i], PLACE_TYPES[12][i]], l);
    const old = nearestShop(list(l, [mall, ...more]), true); assert.deepEqual([old.type, old.place.name], [12, MALLS[0][i]], l);
    assert.equal(buildingFaq(l, { name: 'Toa', near: list(l, [mall, ...more]), rest: true })[0].text.includes(MALLS[0][i]), true, l);
  }
});

test('danh sach rong hoac thieu loai: khong co dong nao', () => {
  assert.equal(nearestShop([]), undefined); assert.equal(nearestCare([]), undefined);
  assert.equal(nearestCare(list('en', [spot(3, 'Pho Thin', 1)])), undefined);
});

test('trang dia diem cua phong kham thu y: khong con chu benh vien trong nhan va mo ta tu sinh', async () => {
  const detail = { id: 81, type: 1, typeDisp: '1.Bệnh viện', name: 'Asvelis Veterinary', address: '98 To Ngoc Van', description: '', photoList: [], locationLat: 21.06, locationLng: 105.82 };
  const site = await testSite((q, s) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: /EasyLiving\/_Detail/.test(q.url) ? { detail, otherList: [] } : [] })); });
  try {
    await site.start();
    for (const [i, l] of LANGS.entries()) {
      const { status, body } = await site.get(`/${l}/easy-living/81`), main = /<main[\s\S]*<\/main>/.exec(body)[0];
      assert.equal(status, 200); assert.ok(main.includes(FACILITY[VET][i]), l);
      assert.ok(/<meta name="description" content="([^"]*)"/.exec(body)[1].startsWith(FACILITY[VET][i]), l);
      assert.doesNotMatch(main, /Bệnh viện|\bHospital|病院(?<!動物病院)/, l);
    }
  } finally { await site.close(); }
});
