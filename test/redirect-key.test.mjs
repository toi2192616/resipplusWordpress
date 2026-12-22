// Bang chuyen huong khop ca hai dang Unicode cua URL tieng Nhat (23/12/2026). Chay: node --test   (khong goi API)
// Admin luu alias dang tach dau (NFD), dong chuyen huong go tay o dang gop (NFC) -> truoc day hai dang khong khop nhau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redirectKey } from '../src/api.mjs';
import { tidy } from '../src/sitemap.mjs';

const NFC = '/ja/rental-apartment/ha-noi/ハノイの高級アパートの賃貸'.normalize('NFC');
const NFD = NFC.normalize('NFD');
const TO = '/ja/rental-apartment/ha-noi/luxury-apartment';
const CANHOS = '/ja/can-hos/ベトナムのハノイのサービス付きアパート-38';

test('hai dang Unicode la hai chuoi khac nhau nhung cung mot khoa', () => {
  assert.notEqual(NFC, NFD); // パ (1 ky tu) khac ハ + dau (2 ky tu)
  assert.ok(NFD.length > NFC.length);
  assert.equal(redirectKey(NFD), redirectKey(NFC));
  assert.equal(redirectKey(encodeURI(NFD)), redirectKey(NFC)); // trinh duyet / Googlebot gui dang %XX
  assert.equal(redirectKey(encodeURI(NFC) + '/'), redirectKey(NFD));
  assert.equal(redirectKey(CANHOS.normalize('NFD')), redirectKey(CANHOS.normalize('NFC')));
});

// Mo phong cach server tra bang: khoa cua bang = redirectKey(alias), tra bang redirectKey(duong dan yeu cau).
const table = (rows) => new Map(rows.map(([alias, to]) => [redirectKey(alias), to]));
const lookup = (map, path) => map.get(redirectKey(path)) || null;

test('alias bang NFC + yeu cau NFD -> khop; alias bang NFD + yeu cau NFC -> khop', () => {
  const byNfc = table([[NFC, TO], [CANHOS.normalize('NFC'), '/ja/rental-apartment/ha-noi/serviced-apartment']]);
  assert.equal(lookup(byNfc, NFD), TO);
  assert.equal(lookup(byNfc, encodeURI(NFD)), TO);
  assert.equal(lookup(byNfc, NFC), TO);
  assert.equal(lookup(byNfc, CANHOS.normalize('NFD')), '/ja/rental-apartment/ha-noi/serviced-apartment');
  const byNfd = table([[NFD, TO]]);
  assert.equal(lookup(byNfd, NFC), TO);
  assert.equal(lookup(byNfd, encodeURI(NFC)), TO);
  assert.equal(lookup(byNfd, NFD + '/'), TO);
  assert.equal(lookup(byNfd, '/ja/rental-apartment/ha-noi/別のページ'), null);
});

test('URL ASCII va tieng Viet: khoa nhu truoc (giai ma, chu thuong, bo "/" cuoi)', () => {
  assert.equal(redirectKey('/EN/Rental-Apartment/Ha-Noi/Tay-Ho-District/'), '/en/rental-apartment/ha-noi/tay-ho-district');
  assert.equal(redirectKey('/vi/cho-thue-can-ho/ha-noi/quan-tay-ho'), '/vi/cho-thue-can-ho/ha-noi/quan-tay-ho');
  assert.equal(redirectKey('/vi/blog/a%20b'), '/vi/blog/a b');
  assert.equal(redirectKey('/'), '/');
  assert.equal(redirectKey(''), '');
  assert.equal(redirectKey('/vi/x/%E0%A4%A'), '/vi/x/%e0%a4%a'); // %XX hong: giu nguyen, khong nem loi
  assert.equal(redirectKey('/vi/Tây-Hồ'.normalize('NFD')), redirectKey('/vi/tây-hồ'.normalize('NFC'))); // chu Viet co dau cung vay
});

// Sitemap: URL da chuyen huong duoc thay bang URL dich o ca hai dang; cung mot URL viet 2 dang khong nam 2 lan.
const SM = (locs) => `<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((l) => `<url><loc>https://propertyplus.com.vn${l}</loc></url>`).join('')}</urlset>`;
const locsOf = (xml) => [...xml.matchAll(/<loc>https:\/\/propertyplus\.com\.vn([^<]*)<\/loc>/g)].map((m) => decodeURI(m[1]));

test('sitemap: URL tieng Nhat da chuyen huong duoc thay o ca dang NFD lan NFC', async () => {
  const map = table([[NFC, TO]]);
  const redirectOf = async (p) => lookup(map, p);
  for (const form of [NFD, NFC, encodeURI(NFD)]) {
    const out = await tidy('pages', SM([form, '/ja/contact']), redirectOf);
    assert.deepEqual(locsOf(out), [TO, '/ja/contact'], JSON.stringify(form.length));
  }
  // sitemap quan / type: URL dich la trang khu vuc (khong ket thuc bang -so) -> thay; khong co bang -> giu nguyen
  const keep = await tidy('pages', SM([NFD]), async () => null);
  assert.deepEqual(locsOf(keep), [NFD]);
});

test('sitemap: cung mot URL o hai dang Unicode chi con mot dong', async () => {
  const other = '/ja/rental-apartment/ha-noi/ガーデン';
  const out = await tidy('pages', SM([other.normalize('NFD'), other.normalize('NFC'), '/ja/contact', '/ja/contact']), async () => null);
  assert.equal(locsOf(out).length, 2);
});
