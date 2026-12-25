// Tra ban luu NGAY, hoi Admin o nen (25/12/2026, viec 44). Truoc do ban luu qua TTL (15 - 30 phut) thi khach doi Admin 0,75 - 0,9 giay du ban cu co san;
// web it khach nen da so luot vao roi dung luc do. Luat (api.mjs call):
//  - Chi khi Admin dang khoe (api-health.mjs healthy()). Cham / dung / tu choi hang loat: giu nguyen luat cu.
//  - Ban trong bo nho: chi tiet toa nha, trang quan / loai can, bai viet toi PAGE_MS; chi tiet can toi UNIT_MS va chi khi can con trong chi muc, dung gia.
//  - Bo nho khong co (web vua khoi dong lai, muc bi day ra): lay ban tren dia (disk-copy.mjs) chua qua PAGE_MS; them dia chi toa nha (_Project).
//  - Tuoi tinh tu luc Admin tra ban do. Luot goi nen loi thi tuoi khong doi, qua han la quay ve luat doi.
//  - CHI tra som ban nao ra trang 200 o dung dia chi dang mo. Ban dan toi 404 / 410 / 301 (khong ton tai, biet thu, bai doi alias, dong ban dich) thi doi:
//    trang vua dang lai khong bi 404, va trinh duyet khong nho mot 301 nguoc chieu (dia chi cu <-> moi thanh vong lap).
// PP_EARLY_HOURS, PP_EARLY_UNIT_HOURS: so gio, 0 = tat (chay nhu ban f067ece).
import { adminAlias, priceTop } from './util.mjs';
const ms = (v, d) => (v !== undefined && v !== '' && Number(v) >= 0 ? Number(v) : d) * 3600_000;
export const PAGE_MS = ms(process.env.PP_EARLY_HOURS, 24), UNIT_MS = ms(process.env.PP_EARLY_UNIT_HOURS, 6);

let unitOf = () => null;
/** apt-index.mjs dang ky: ma can -> { price, priceTo } trong chi muc | null (khong import nguoc tu day: vong lap). */
export const setUnitOf = (fn) => { unitOf = fn; };
const has = (x) => Number(x) > 0;
const unitOk = (a) => {
  const x = has(a?.apartmentId) && Number(a.apartmentType) !== 3 ? unitOf(Number(a.apartmentId)) : null;
  return !!x && (Number(a.price) || 0) === x.price && priceTop(a.priceTo ?? a.offerPriceTo ?? x.priceTo, a.price) === x.priceTo; // API chi tiet thieu "gia den" -> lay tu chi muc, nhu models.mjs
};
const areaOk = (ds, lang, alias) => !!ds && String(ds.loai) !== '8' && adminAlias(lang, ds, alias) === alias;
const postOk = (d, lang, alias) => !!d?.id && !!d.title && !has(d.idParent) && (String((lang === 'vi' ? d.aliasVi : lang === 'en' ? d.aliasEn : d.aliasJa) || '').trim() || String(d.alias || alias)) === alias;

// loai API -> [tuoi toi da trong bo nho, tuoi toi da tren dia, ban nay co ra trang 200 khong]
const KINDS = {
  'project/detail': [PAGE_MS, PAGE_MS, (r) => has(r?.projectDetail?.projectId) && Number(r.projectDetail.projectResiType) !== 3],
  'project/_project': [0, PAGE_MS, (r) => has(r?.projectId)],
  'reference/getindex': [PAGE_MS, PAGE_MS, (r, lang, q) => areaOk(r?.dataSelected, lang, q.get('alias') || '')],
  'blogs/getdetail': [PAGE_MS, PAGE_MS, (r, lang, q) => postOk(r?.data, lang, q.get('alias') || '')],
  'apartment/_getdetail': [UNIT_MS, 0, (r) => unitOk(r?.apartmentDetail)],
};
/** { memory, disk: tuoi toi da (ms, 0 = khong tra som), ok(v) } hoac null. */
export function earlyRule(url) {
  let u; try { u = new URL(url); } catch { return null; }
  const m = /\/(vi|en|ja)\/([^/]+\/[^/]+)$/i.exec(u.pathname), k = m && KINDS[m[2].toLowerCase()];
  return k && (k[0] || k[1]) ? { memory: k[0], disk: k[1], ok: (v) => !!v && k[2](v.result, m[1].toLowerCase(), u.searchParams) } : null;
}

const count = { memory: 0, disk: 0, asked: 0, failed: 0, skipped: 0 };
export const noteEarly = (what) => { count[what]++; };
/** Cho /healthz, dem tu luc khoi dong: memory / disk = luot tra ngay; asked = luot hoi Admin o nen, failed = trong do bi loi (khach van nhan ban luu); skipped = luot nen bo vi dang co 2 luot khac. */
export const earlyStats = () => ({ hours: PAGE_MS / 3600_000, unitHours: UNIT_MS / 3600_000, ...count });
