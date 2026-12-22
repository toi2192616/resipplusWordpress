// Can da ngung dang web: 301 ve trang toa nha / 410, khong lo ghi chu noi bo (src/unit-listing.mjs). Chay: node --test   (khong goi API)
// Du lieu gia lap theo dung dang Apartment/_GetDetail tra ve ngay 23/12/2026 (can 1540, 3949 ngung dang; 4484 dang dang).
// webStatus = trang thai dang web (API chua tra, sap co); status = trang thai duyet ho so (Backend PP xac nhan 23/12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEB, APPROVAL, webListing, unitListing, isDelisted, publicDescription, delistedOutcome } from '../src/unit-listing.mjs';

const OFF = { apartmentId: 1540, projectId: 32, status: 0, statusDisp: '', isOurApartment: false, description: 'GHI CHU NOI BO - goi chu nha 09xx', alasUrlBaseVi: '/ha-noi/quan-cau-giay/indochina-plaza-hanoi/1540', alasUrlBase: '/ha-noi/cau-giay-district/indochina-plaza-hanoi/1540' };
const ON = { apartmentId: 4484, projectId: 1665, status: 1, statusDisp: 'Đã duyệt', isOurApartment: false, description: 'Căn góc, hai ban công.' };
const READY = { ticked: false, inIndex: false, indexReady: true }; // chi muc da san sang, can khong co trong chi muc, khong tich

test('ten truong o mot cho; doc gia tri so va chuoi so, thieu truong = khong ro', () => {
  assert.deepEqual(WEB, { field: 'webStatus', on: 1, off: 0 });
  assert.deepEqual(APPROVAL, { field: 'status', approved: 1 });
  assert.deepEqual([{ webStatus: 1 }, { webStatus: '1' }, { webStatus: 0 }, { webStatus: '0' }].map(webListing), ['on', 'on', 'off', 'off']);
  for (const a of [{}, { webStatus: null }, { webStatus: '' }, { webStatus: 'abc' }, { webStatus: 2 }, { webStatus: true }, null]) assert.equal(webListing(a), 'unknown', JSON.stringify(a));
  assert.equal(unitListing(ON), 'listed');
  assert.equal(unitListing({ status: '1' }), 'listed');
  assert.equal(unitListing(OFF), 'unlisted');
  assert.equal(unitListing({ status: 9 }), 'unlisted');
  for (const a of [{}, { status: null }, { status: '' }, { status: 'abc' }, null, undefined]) assert.equal(unitListing(a), 'unknown', JSON.stringify(a));
});

test('API CO webStatus: ngung dang = webStatus 0, bat ke status; webStatus 1 luon giu trang', () => {
  assert.equal(isDelisted({ ...ON, webStatus: 0 }, READY), true); // webStatus 0 + status 1 + khong trong chi muc -> 301 (1.599 can kieu nay)
  assert.equal(isDelisted({ ...OFF, webStatus: 0 }, READY), true);
  assert.equal(isDelisted({ ...OFF, webStatus: 1 }, READY), false); // webStatus 1 + status 0 -> 200 (23 can kieu nay)
  assert.equal(isDelisted({ ...ON, webStatus: 1 }, READY), false);
  assert.equal(isDelisted({ ...ON, webStatus: '0' }, READY), true); // chuoi "0" / "1" cung nhan
  assert.equal(isDelisted({ ...OFF, webStatus: '1' }, READY), false);
  assert.equal(isDelisted({ ...ON, webStatus: 0 }, { ...READY, inIndex: true }), false); // webStatus 0 nhung con trong chi muc -> 200
  assert.equal(isDelisted({ ...ON, webStatus: 0 }, { ...READY, ticked: true }), false); // tich "cua chung toi" -> 200
  assert.equal(isDelisted({ ...OFF, webStatus: 5 }, READY), true); // gia tri webStatus la -> coi nhu API chua tra, dung luat status
  assert.equal(isDelisted({ ...ON, webStatus: 5 }, READY), false);
});

test('API KHONG co webStatus: luat cu (status khac 1 + khong tich + khong trong chi muc)', () => {
  assert.equal(isDelisted(OFF, READY), true);
  assert.equal(isDelisted(OFF, { ...READY, inIndex: true }), false); // status 0 nhung con trong chi muc -> van 200
  assert.equal(isDelisted(OFF, { ...READY, ticked: true }), false); // can tich "cua chung toi" -> van 200
  assert.equal(isDelisted(ON, READY), false); // status 1 -> 200
  assert.equal(isDelisted({ projectId: 32 }, READY), false); // API tra thieu ca hai truong -> khong chuyen huong nham
});

test('chi muc chua san sang / rong -> KHONG chuyen huong, o ca hai nhanh luat', () => {
  const notReady = { ticked: false, inIndex: false, indexReady: false };
  assert.equal(isDelisted(OFF, notReady), false); // khong co webStatus + chi muc chua san sang -> 200
  assert.equal(isDelisted({ ...ON, webStatus: 0 }, notReady), false);
  assert.equal(isDelisted({ ...OFF, webStatus: 0 }, notReady), false);
  assert.equal(isDelisted(OFF), false); // quen truyen indexReady -> mac dinh an toan
  assert.equal(isDelisted(OFF, { ticked: false, inIndex: false }), false);
});

test('ghi chu noi bo: co webStatus thi chi hien khi webStatus 1; khong co thi can status 1 VA co trong chi muc / duoc tich', () => {
  const IN = { inIndex: true }, OUT = { inIndex: false };
  // co webStatus
  assert.equal(publicDescription({ ...ON, webStatus: 1 }, OUT), 'Căn góc, hai ban công.');
  assert.equal(publicDescription({ ...OFF, webStatus: '1' }, OUT), OFF.description); // dang dang web, ho so chua duyet: backend noi la dang dang
  assert.equal(publicDescription({ ...ON, webStatus: 0 }, IN), ''); // khong dang web: khong hien du status 1, du con trong chi muc
  assert.equal(publicDescription({ ...ON, webStatus: '0' }, { ticked: true }), '');
  // khong co webStatus (API hien tai)
  assert.equal(publicDescription(ON, IN), 'Căn góc, hai ban công.');
  assert.equal(publicDescription(ON, { ticked: true }), 'Căn góc, hai ban công.');
  assert.equal(publicDescription(ON, OUT), ''); // status 1 nhung khong co trong chi muc (1.599 can khong dang web): khong lo ghi chu
  assert.equal(publicDescription(ON), '');
  assert.equal(publicDescription(OFF, IN), '');
  assert.equal(publicDescription({ description: 'khong ro trang thai' }, IN), '');
  assert.equal(publicDescription({ status: 1 }, IN), '');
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
  assert.deepEqual(await delistedOutcome('vi', { ...ON, webStatus: 0, projectId: 32 }, deps('vi')), { redirect: '/vi/cho-thue-can-ho/ha-noi/quan-cau-giay/indochina-plaza-hanoi-32' });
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
