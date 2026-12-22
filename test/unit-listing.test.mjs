// Can da ngung dang web: 301 ve trang toa nha / 410, khong lo ghi chu noi bo (src/unit-listing.mjs). Chay: node --test   (khong goi API)
// Du lieu gia lap theo dung dang Apartment/_GetDetail tra ve ngay 23/12/2026 (can 1540, 3949 ngung dang; 4484 dang dang).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LISTED, unitListing, isDelisted, publicDescription, delistedOutcome } from '../src/unit-listing.mjs';

const OFF = { apartmentId: 1540, projectId: 32, status: 0, statusDisp: '', isOurApartment: false, description: 'GHI CHU NOI BO - goi chu nha 09xx', alasUrlBaseVi: '/ha-noi/quan-cau-giay/indochina-plaza-hanoi/1540', alasUrlBase: '/ha-noi/cau-giay-district/indochina-plaza-hanoi/1540' };
const ON = { apartmentId: 4484, projectId: 1665, status: 1, statusDisp: 'Đã duyệt', isOurApartment: false, description: 'Căn góc, hai ban công.' };

test('truong trang thai: 1 = dang dang, so khac = ngung dang, thieu truong = khong ro', () => {
  assert.deepEqual(LISTED, { field: 'status', value: 1 });
  assert.equal(unitListing(ON), 'listed');
  assert.equal(unitListing({ status: '1' }), 'listed');
  assert.equal(unitListing(OFF), 'unlisted');
  assert.equal(unitListing({ status: 2 }), 'unlisted');
  for (const a of [{}, { status: null }, { status: '' }, { status: 'abc' }, null, undefined]) assert.equal(unitListing(a), 'unknown', JSON.stringify(a));
});

test('ngung dang phai du CA BA: trang thai khac 1 + khong tich "cua chung toi" + khong co trong chi muc', () => {
  assert.equal(isDelisted(OFF, { ticked: false, inIndex: false }), true);
  assert.equal(isDelisted(OFF, { ticked: false, inIndex: true }), false); // status 0 nhung con trong chi muc -> van 200
  assert.equal(isDelisted(OFF, { ticked: true, inIndex: false }), false); // can tich "cua chung toi" -> van 200
  assert.equal(isDelisted(ON, { ticked: false, inIndex: false }), false); // status 1 -> 200 du chi muc chua co
  assert.equal(isDelisted({ projectId: 32 }, { ticked: false, inIndex: false }), false); // API tra thieu truong -> khong chuyen huong nham
  assert.equal(isDelisted(OFF), true);
});

test('ghi chu noi bo: description chi cong khai khi can dang dang', () => {
  assert.equal(publicDescription(ON), 'Căn góc, hai ban công.');
  assert.equal(publicDescription(OFF), '');
  assert.equal(publicDescription({ description: 'khong ro trang thai' }), '');
  assert.equal(publicDescription({ status: 1 }), '');
});

// Chi muc gia lap: toa 32 dang co can dang; toa 16 khong con can nao nhung trang toa con (co trong sitemap Admin); toa 77 con trang nhung
// chua co trong sitemap; toa 99 khong con.
const ROOT = { vi: 'cho-thue-can-ho', en: 'rental-apartment', ja: 'rental-apartment' };
const DSLUG = { vi: 'quan-cau-giay', en: 'cau-giay-district', ja: 'cau-giay-district' };
const calls = [];
const deps = (lang, over = {}) => ({
  root: ROOT[lang],
  firstUnit: (pid) => (pid === 32 ? { pid: 32, id: 9001 } : null),
  projectPath: (u, l) => `/${l}/${ROOT[l]}/ha-noi/${DSLUG[l]}/indochina-plaza-hanoi-${u.pid}`,
  sitemapPath: (pid, l) => (pid === 16 ? `/${l}/${ROOT[l]}/ha-noi/${DSLUG[l]}/discovery-complex-16` : ''),
  projectExists: async (l, pid) => { calls.push(`${l}/${pid}`); return pid === 16 || pid === 77; },
  ...over,
});

test('can ngung dang, toa dang co can dang -> 301 ve trang toa nha, dung ngon ngu (khong can hoi API)', async () => {
  calls.length = 0;
  assert.deepEqual(await delistedOutcome('vi', OFF, deps('vi')), { redirect: '/vi/cho-thue-can-ho/ha-noi/quan-cau-giay/indochina-plaza-hanoi-32' });
  assert.deepEqual(await delistedOutcome('en', OFF, deps('en')), { redirect: '/en/rental-apartment/ha-noi/cau-giay-district/indochina-plaza-hanoi-32' });
  assert.deepEqual(await delistedOutcome('ja', OFF, deps('ja')), { redirect: '/ja/rental-apartment/ha-noi/cau-giay-district/indochina-plaza-hanoi-32' });
  assert.deepEqual(calls, []);
});

test('toa khong con can dang nhung trang toa con -> 301 theo sitemap Admin, khong co thi ghep tu duong dan cua can', async () => {
  for (const l of ['vi', 'en', 'ja']) assert.deepEqual(await delistedOutcome(l, { ...OFF, projectId: 16 }, deps(l)), { redirect: `/${l}/${ROOT[l]}/ha-noi/${DSLUG[l]}/discovery-complex-16` });
  assert.deepEqual(await delistedOutcome('vi', { ...OFF, projectId: 77 }, deps('vi')), { redirect: '/vi/cho-thue-can-ho/ha-noi/quan-cau-giay/indochina-plaza-hanoi-77' });
  assert.deepEqual(await delistedOutcome('en', { ...OFF, projectId: 77 }, deps('en')), { redirect: '/en/rental-apartment/ha-noi/cau-giay-district/indochina-plaza-hanoi-77' });
});

test('khong biet toa / trang toa khong con / duong dan rac -> 410; API loi -> 503 (khong ket luan voi)', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    assert.deepEqual(await delistedOutcome(l, { ...OFF, projectId: 0 }, deps(l)), { status: 410 });
    assert.deepEqual(await delistedOutcome(l, { ...OFF, projectId: 99 }, deps(l)), { status: 410 }); // trang toa 404
    assert.deepEqual(await delistedOutcome(l, { ...OFF, projectId: 99 }, deps(l, { projectExists: async () => undefined })), { status: 503 });
  }
  // toa 77 con, khong co trong sitemap, duong dan cua can la rac (ban JA cua Admin) -> khong ghep duoc URL -> 410
  assert.deepEqual(await delistedOutcome('ja', { ...OFF, projectId: 77, alasUrlBase: '/ha-noi/cau-giay-district/--/1540' }, deps('ja')), { status: 410 });
  assert.deepEqual(await delistedOutcome('vi', { ...OFF, projectId: 77, alasUrlBaseVi: '' }, deps('vi')), { status: 410 });
  // ham tra cuu tra duong dan la -> khong chuyen huong toi do
  assert.deepEqual(await delistedOutcome('vi', OFF, deps('vi', { projectPath: () => 'https://evil.example/x-1', projectExists: async () => false })), { status: 410 });
});
