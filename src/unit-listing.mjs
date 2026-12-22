// Can da NGUNG DANG WEB (23/12/2026).
// API Apartment/_GetDetail van tra chi tiet cua can khong con dang web: trang can truoc day van 200, index,follow, va truong `description`
// cua cac can nay la GHI CHU NOI BO (co so dien thoai). Ban sao du lieu co khoang 3.979 can nhu vay.
// Luat:
//  1. "Ngung dang" = truong trang thai CO gia tri va khac gia tri "dang dang"  VA  khong tich "Can cua chung toi"  VA  khong co trong
//     chi muc can. Phai du ca ba: chi muc thieu, hoac API tra thieu truong, khong duoc lam chuyen huong nham can dang dang.
//  2. Can ngung dang: biet toa va trang toa con -> 301 ve trang toa nha cung ngon ngu (server chi cho trinh duyet nho 1 gio: can co the
//     duoc dang lai). Khong biet toa / trang toa khong con -> 410. API loi khi hoi toa -> 503 (khong ket luan voi).
//  3. Phong thu: `description` chi duoc dua ra trang khi can DANG DANG (trang thai dung gia tri) - ke ca khi trang vi ly do nao do van hien.
// Ham thuan, nhan cac ham tra cuu tu ngoai -> test/unit-listing.test.mjs (khong goi API).

// Truong + gia tri cho biet can dang dang web: apartmentDetail.status = 1 (statusDisp "Đã duyệt"); can khong dang co status = 0.
// (Web Resi 23/12, Backend PP dang xac nhan y nghia truong nay - neu khac thi CHI DOI O DAY.)
export const LISTED = { field: 'status', value: 1 };

/** 'listed' | 'unlisted' | 'unknown' (API khong tra truong trang thai). */
export function unitListing(a) {
  const v = a?.[LISTED.field];
  if (v === undefined || v === null || v === '' || Number.isNaN(Number(v))) return 'unknown';
  return Number(v) === LISTED.value ? 'listed' : 'unlisted';
}
/** Luat 1. ticked: can duoc tich "Can cua chung toi"; inIndex: co trong chi muc can (unitById / ourUnit). */
export const isDelisted = (a, { ticked = false, inIndex = false } = {}) => unitListing(a) === 'unlisted' && !ticked && !inIndex;
/** Luat 3: mo ta cua can chi cong khai khi can dang dang web. */
export const publicDescription = (a) => (unitListing(a) === 'listed' ? String(a?.description || '') : '');

const junk = (s) => !s || /^-+$/.test(s);
/**
 * Luat 2. Tra { redirect } | { status: 410 } | { status: 503 }.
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
