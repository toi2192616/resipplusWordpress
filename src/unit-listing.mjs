// Can da NGUNG DANG WEB (23/12/2026; chinh theo xac nhan cua Backend PP cung ngay).
// API Apartment/_GetDetail van tra chi tiet cua can khong con dang web: trang can truoc day van 200, index,follow, va truong `description`
// cua cac can nay la GHI CHU NOI BO (co so dien thoai). Ban du lieu co khoang 3.979 can nhu vay.
//
// HAI TRUONG (Backend PP doc code + dem du lieu):
//  - webStatus = trang thai DANG WEB: 0 khong dang, 1 dang dang. API hien CHUA tra (Backend PP da them vao _GetDetail tren nhanh rieng).
//  - status    = trang thai DUYET HO SO (0 chua duyet, 1 da duyet, 2 tu choi, 9 da huy) - KHONG phai trang thai dang web: co 1.599 can
//    khong dang web ma status = 1, va 23 can dang dang web ma status khac 1.
//
// LUAT:
//  1. Chi ket luan khi CHI MUC CAN DA SAN SANG va khong rong (indexReady). Chua co chi muc thi khong biet can co "trong chi muc" hay khong
//     -> khong chuyen huong, trang hien nhu cu.
//  2. Can tich "Can cua chung toi" hoac co trong chi muc -> luon giu trang.
//  3. API CO tra webStatus (gia tri so, ke ca chuoi "0" / "1"): ngung dang = webStatus = 0. webStatus = 1 -> luon giu trang, bat ke status.
//  4. API KHONG tra webStatus (ban API hien tai): ngung dang = status co gia tri va khac 1. (Bo sot cac can khong dang ma status = 1 -
//     se het khi API co webStatus; thieu ca hai truong -> khong ro -> khong chuyen huong.)
//  5. Can ngung dang: biet toa va trang toa con -> 301 ve trang toa nha cung ngon ngu (server chi cho trinh duyet nho 1 gio: can co the
//     duoc dang lai). Khong biet toa / trang toa khong con -> 410. API loi khi hoi toa -> 503 (khong ket luan voi).
//  6. Phong thu cho `description` (ghi chu noi bo): co webStatus -> chi hien khi webStatus = 1. Khong co webStatus -> chi hien khi status = 1
//     VA can co trong chi muc / duoc tich "cua chung toi" (chat hon luat 4: 1.599 can khong dang ma status = 1 deu khong co trong chi muc,
//     nen ghi chu cua chung khong lo ra du trang van hien).
// Ham thuan, nhan cac ham tra cuu tu ngoai -> test/unit-listing.test.mjs (khong goi API).

// Ten truong + gia tri: CHI DOI O DAY neu backend doi.
export const WEB = { field: 'webStatus', on: 1, off: 0 };
export const APPROVAL = { field: 'status', approved: 1 };

const numOf = (v) => (v === undefined || v === null || v === '' || typeof v === 'boolean' || Number.isNaN(Number(v)) ? null : Number(v));
/** Trang thai dang web theo webStatus: 'on' | 'off' | 'unknown' (API khong tra, hoac gia tri la). */
export function webListing(a) {
  const v = numOf(a?.[WEB.field]);
  return v === WEB.on ? 'on' : v === WEB.off ? 'off' : 'unknown';
}
/** Trang thai duyet ho so theo status: 'listed' (da duyet) | 'unlisted' (gia tri khac) | 'unknown' (API khong tra). */
export function unitListing(a) {
  const v = numOf(a?.[APPROVAL.field]);
  return v === null ? 'unknown' : v === APPROVAL.approved ? 'listed' : 'unlisted';
}
/**
 * Luat 1-4. ticked: can duoc tich "Can cua chung toi"; inIndex: co trong chi muc can (unitById / ourUnit);
 * indexReady: chi muc can da dung xong va khong rong. Mac dinh indexReady = false -> khong bao gio chuyen huong khi quen truyen.
 */
export function isDelisted(a, { ticked = false, inIndex = false, indexReady = false } = {}) {
  if (!indexReady || ticked || inIndex) return false;
  const web = webListing(a);
  if (web !== 'unknown') return web === 'off';
  return unitListing(a) === 'unlisted';
}
/** Luat 6: mo ta cua can chi cong khai khi biet chac can dang dang web. */
export function publicDescription(a, { ticked = false, inIndex = false } = {}) {
  const desc = String(a?.description || '');
  const web = webListing(a);
  if (web !== 'unknown') return web === 'on' ? desc : '';
  return unitListing(a) === 'listed' && (inIndex || ticked) ? desc : '';
}

const junk = (s) => !s || /^-+$/.test(s);
/**
 * Luat 5. Tra { redirect } | { status: 410 } | { status: 503 }.
 * deps: firstUnit(pid) -> 1 can dang dang cua toa | null;  projectPath(unit, lang);  sitemapPath(pid, lang) -> '/vi/...' | '';
 *       projectExists(lang, pid) -> true | false | undefined (API loi);  root: doan goc cua ngon ngu ("cho-thue-can-ho" / "rental-apartment").
 */
export async function delistedOutcome(lang, a, deps) {
  const pid = Number(a?.projectId) || 0;
  if (!pid) return { status: 410 };
  const ok = (p) => typeof p === 'string' && /^\/(vi|en|ja)\/[^/]+\/[^/]+\/[^/]+\/[^/]*-\d+$/.test(p);
  const u0 = deps.firstUnit(pid);
  if (u0) { const p = deps.projectPath(u0, lang); if (ok(p)) return { redirect: p }; } // toa dang co can dang -> trang toa chac chan con
  const exists = await deps.projectExists(lang, pid); // toa khong con can dang nao: hoi xem trang toa con khong
  if (exists === undefined) return { status: 503 };
  if (!exists) return { status: 410 };
  const sm = deps.sitemapPath(pid, lang);
  if (ok(sm)) return { redirect: sm };
  // Chua co trong sitemap Admin (hoac chi muc chua dung xong): ghep tu duong dan cua chinh can ("/ha-noi/quan-cau-giay/indochina-plaza-hanoi/1540").
  const base = String((lang === 'vi' ? a.alasUrlBaseVi : a.alasUrlBase) || '').replace(/\/\d+\/?$/, '');
  const seg = base.split('/').filter(Boolean);
  const p = seg.length === 3 && !seg.some(junk) ? `/${lang}/${deps.root}/${seg.join('/')}-${pid}` : '';
  return ok(p) ? { redirect: p } : { status: 410 };
}
