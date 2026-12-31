// Client goi cung API .NET voi theme WordPress Resi (inc/api-client.php). Cache TTL trong bo nho, gop request trung nhau,
// tra ban cu (stale) khi API loi. Ban ghi KHONG ton tai -> null: backend hien tra 302 -> trang dang nhap, ban sau se tra 404 (hieu ca hai).
// Hang loat dia chi cung bao "khong ton tai" = Admin loi, khong phai bi go -> src/api-gone.mjs.
// Admin cham / treo: cho ngan roi tra ban cu, nghi goi, tham do -> src/api-health.mjs. Admin khoe ma ban luu vua het han: tra ngay -> src/api-early.mjs.
import { ADMIN, junkAlias } from './util.mjs';
import { guarded, renew, healthy, checkStatus } from './api-health.mjs';
import { missing, works, doubted, hollow, listed } from './api-gone.mjs';
import { keepCopy, dropCopy, hasCopy, readCopy, sameCopy, copyTime } from './disk-copy.mjs';
import { earlyRule, noteEarly } from './api-early.mjs';
import { forgetNoindex } from './project-robots.mjs';

// Cache LRU (12/12/2026): truoc day Map khong gioi han - moi URL/bo loc la 1 muc, khong bao gio xoa -> bot quet dia chi rac lam
// bo nho tang toi khi sap. Gioi han ca SO MUC (PP_CACHE_MAX, mac dinh 3000) lan DUNG LUONG (PP_CACHE_MB, mac dinh 128 MB tinh theo
// do dai JSON): 1 chi tiet can ho ~125 KB nen 3000 muc that co the toi ~375 MB. Muc moi / vua dung dua len cuoi, vuot -> xoa muc dau.
const cache = new Map();      // key -> { t, v, n (kich thuoc uoc tinh) }
const CACHE_MAX = Math.max(100, Number(process.env.PP_CACHE_MAX) || 3000);
const CACHE_BYTES = Math.max(16, Number(process.env.PP_CACHE_MB) || 128) * 1048576;
let cacheBytes = 0;
function cacheGet(key) {
  const e = cache.get(key);
  if (e) { cache.delete(key); cache.set(key, e); }
  return e;
}
function cachePut(key, t, v, n) {
  const old = cache.get(key);
  if (old) { cacheBytes -= old.n; cache.delete(key); }
  if (n > CACHE_BYTES / 8) return; // 1 phan hoi qua lon: van tra ve, khong luu
  cache.set(key, { t, v, n });
  cacheBytes += n;
  while (cache.size > CACHE_MAX || cacheBytes > CACHE_BYTES) {
    const k = cache.keys().next().value;
    cacheBytes -= cache.get(k).n;
    cache.delete(k);
  }
}
function cacheDrop(key) {
  const e = cache.get(key);
  if (e) { cacheBytes -= e.n; cache.delete(key); }
}
/** Tra lai ban luu bi ghi null trong luc Admin loi hang loat; bo ca ghi chu "trang 404" cua toa nha (sitemap dang loai URL do). */
function undoMissing(list) {
  for (const [k, old] of list) {
    if (old) cachePut(k, old.t, old.v, old.n); else cacheDrop(k);
    const m = /\/(vi|en|ja)\/Project\/Detail\?id=(\d+)$/.exec(k);
    if (m) forgetNoindex(m[1], m[2]);
  }
}
/** Cho /healthz. */
export const cacheStats = () => ({ entries: cache.size, max: CACHE_MAX, mb: Math.round(cacheBytes / 104857.6) / 10, maxMb: CACHE_BYTES / 1048576 });
// Icon base64 Admin nhung trong JSON (dia diem quanh toa nha "icon", ghim "markers[].icon", dich vu "iconOn/iconOff") chiem ~85%
// chi tiet can ho (707/832 KB). Web khong dung (co icon rieng) -> bo truoc khi parse/luu. Base64 khong chua dau nhay nen regex an toan.
const ICON_B64 = /"(icon|iconOn|iconOff)":"data:[^"]*"/g;
export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 PropertyPlusRedesign';

// 23/12/2026: Admin nem loi (exception) thi tra 301 -> "/Error", con ban ghi khong ton tai -> 302 trang dang nhap. Truoc day ca hai deu bi coi la
// "khong ton tai": sang 23/12 ban backend moi lam GetIndexProvince loi, trang Ha Noi mat tieu de + bai viet; neu loi roi vao trang quan / toa nha /
// blog thi hang loat trang 404. Nay "/Error" = loi tam thoi: giu ban luu cu, khong co ban luu -> undefined (503).
// Ngoai le: Apartment/_GetDetail tra "/Error" ca khi can khong ton tai -> van la null; GetIndexProvince chua co ban luu (ca bo nho lan dia) -> null,
// trang tinh van hien danh sach can (200) voi tieu de mac dinh thay vi 503.
const isError = (r) => /\/Error\/?$/i.test(r.headers.get('location') || '');
const UNIT = /\/Apartment\/_GetDetail\b/i;
const threwError = (url, r, kept) => isError(r) && !UNIT.test(url) && (kept || !/\/GetIndexProvince\b/i.test(url));

// 24/12/2026: 200 nhung khong co ban ghi (projectId 0) = Admin loi, khong phai bi go -> hollow() trong api-gone.mjs.
// Chi xet MA: toa co ma ma thieu ten o mot ngon ngu (chua dich) la du lieu that, van hien.
const RECORD = [
  [/\/Project\/Detail\b/i, (r) => !!r?.projectDetail?.projectId],
  [/\/Project\/_Project\b/i, (r) => !!r?.projectId],
  [UNIT, (r) => !!r?.apartmentDetail?.apartmentId],
];
const isEmpty = (url, v) => { const k = RECORD.find(([re]) => re.test(url)); return !!k && !k[1](v?.result); };

/** wait = khong tra som: noi goi khong co khach doi (sitemap, lam nong) hoac sap ket luan 301 / 410 tu cau tra loi. */
async function call(url, init, ttl, timeout = 15000, wait = false) {
  const key = url + (init?.body || '');
  let hit = cacheGet(key);
  const now = Date.now();
  if (hit && now - hit.t < ttl * 1000) return hit.v;
  const rule = wait || init?.body || (hit && !hit.v) || !healthy() ? null : earlyRule(url); // ban luu "khong ton tai" khong bao gio tra som
  if (hit && !hit.v && listed(url)) hit = undefined; // "khong ton tai" da het han, nay chi muc lai co: Admin loi thi 503, dung dung lai cau tra loi 404 cu
  let onDisk = !hit && !init?.body && hasCopy(url);
  const refuse = (undo, why) => { undoMissing(undo); throw Object.assign(new Error(why), { answered: true }); };
  const load = async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout); // tinh ca luc doc noi dung: Admin treo giua chung cung bi cat
    try {
      const r = await fetch(url, { ...init, redirect: 'manual', signal: ctrl.signal, headers: { Accept: 'application/json', 'User-Agent': UA, ...(init?.headers || {}) } });
      if ((r.status >= 300 && r.status < 400) || r.status === 404 || r.status === 410) {
        r.body?.cancel().catch(() => {});
        if (threwError(url, r, !!hit?.v || onDisk)) throw Object.assign(new Error(`HTTP ${r.status} /Error`), { answered: true });
        if (isError(r) && UNIT.test(url) && listed(url)) refuse(hollow(url), `HTTP ${r.status} /Error`); // can dang co trong chi muc: khong phai bi go
        const undo = missing(key, url, hit, onDisk);
        if (undo) refuse(undo, `HTTP ${r.status} hang loat`);
        cachePut(key, now, null, key.length + 16); return null; // khong ton tai
      }
      checkStatus(r);
      const text = (await r.text()).replace(ICON_B64, '"$1":""');
      const v = JSON.parse(text);
      if (isEmpty(url, v)) {
        if (!hit?.v && !onDisk && listed(url) === false) return null; // ma rac: 404, khong ghi nho
        refuse(hollow(url), 'HTTP 200 rong');
      }
      for (const k of works(url)) dropCopy(k); // da go that -> bo ban tren dia, khong de song lai
      if (!init?.body) keepCopy(url, v, text);
      cachePut(key, now, v, key.length + text.length);
      return v;
    } finally { clearTimeout(timer); }
  };
  if (rule) {
    let c = hit, from = 'memory';
    if (!c && rule.disk && now - copyTime(url) < rule.disk && !doubted().some((k) => sameCopy(k, url))) {
      const t = copyTime(url), d = await readCopy(url, true);
      c = cache.get(key); // luot khac vua lay xong trong luc doc dia
      if (c && now - c.t < ttl * 1000) return c.v;
      if (!c && d) c = { t, v: d.v, n: key.length + d.n };
      from = 'disk';
    }
    if (c && now - c.t < rule[from] && rule.ok(c.v)) {
      if (from === 'disk') cachePut(key, c.t, c.v, c.n);
      hit = c;
      const asked = renew(key, hit, () => load().catch((e) => { noteEarly('failed'); throw e; }), timeout);
      noteEarly(from);
      if (asked !== null) noteEarly(asked ? 'asked' : 'skipped');
      return c.v;
    }
  }
  const ask = () => guarded(key, hit, load, onDisk, timeout);
  // undefined = loi tam thoi (khac null = khong ton tai)
  const v = await ask();
  if (v !== undefined || !onDisk) return v;
  // Admin loi + bo nho khong co -> ban tren dia. Dia chi vua bao "khong ton tai", dang cho xac nhan: khong dung.
  const c = doubted().some((k) => sameCopy(k, url)) ? null : await readCopy(url);
  if (!c) { onDisk = false; return c === null ? v : ask(); } // tep hong: nhu khong co
  if (!cache.has(key)) cachePut(key, 0, c.v, key.length + c.n); // t = 0: het han san, luot sau van hoi Admin
  return c.v;
}

const getUrl = (path, query) => {
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
  return `${ADMIN}/${path.replace(/^\/+/, '')}${qs ? '?' + qs : ''}`;
};
export const apiGet = (path, query = {}, ttl = 600, timeout, wait) => call(getUrl(path, query), { method: 'GET' }, ttl, timeout, wait);
export const apiPost = (path, payload, ttl = 300, timeout) =>
  call(`${ADMIN}/${path.replace(/^\/+/, '')}`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload) }, ttl, timeout);

const res = (x) => (x === undefined ? undefined : x?.result ?? null);

export const getHome = async (lang) => res(await apiGet(`${lang}/Home/GetIndex`, {}, 600));
export const getHeader = async (lang) => {
  const r = res(await apiGet(`${lang}/Home/HeaderInvokeAsync`, {}, 1800));
  if (r) delete r.apartmentVilla; // biet thu da bo khoi site tu 13/9/2026
  return r;
};
export const getFooter = async (lang) => res(await apiGet(`${lang}/Home/FooterInvokeAsync`, {}, 1800));
export const getSuggest = async (lang) => res(await apiGet(`${lang}/Home/_GetIndexSuccess`, {}, 1800)) || [];
export const getAllDistrict = async (lang) => res(await apiGet(`${lang}/Apartment/_GetAllDistrict`, {}, 1800)) || [];
export const getAbout = async (lang) => res(await apiGet(`${lang}/About/GetIndex`, {}, 1800));
export const getAboutSub = async (lang, id, alias) => res(await apiGet(`${lang}/About/TinTucHoatDong`, { id, alias }, 1800));
export const getBlogs = async (lang, catalogid = '', page = 1) => res(await apiGet(`${lang}/Blogs/GetIndex`, { catalogid, page }, 600));
export const getBlog = async (lang, id, alias, wait) => {
  const r = await apiGet(`${lang}/Blogs/GetDetail`, { id, alias }, 900, 25000, wait);
  return r === undefined ? undefined : r; // giu ca isRedirect/redirectUrl o cap ngoai
};
export const getAuthor = async (lang, alias) => res(await apiGet(`${lang}/Blogs/GetDetailTacGia`, { alias }, 1800));
export const getEasyLiving = async (lang, id) => res(await apiGet(`${lang}/EasyLiving/_Detail`, { id }, 1800));

/** Chi tiet can ho. Tham so project co the la alias EN (ban JA cung tra dung theo id). */
export const getApartment = async (lang, id, province, district, project) =>
  res(await apiGet(`${lang}/Apartment/_GetDetail`, { id, province, district, project }, 900, 20000));
/** Chi tiet du an (toa nha). Ban EN ~2MB -> timeout dai. */
export const getProject = async (lang, id, wait) => res(await apiGet(`${lang}/Project/Detail`, { id }, 900, 25000, wait));
/** Dia chi du an theo ngon ngu (nhe). */
export const getProjectLite = async (lang, id) => res(await apiGet(`${lang}/Project/_Project`, { id }, 43200, 8000));
/** Trang khu vuc: tinh (alias rong) hoac quan / vung / so phong ngu. */
export const getReference = async (lang, province, alias, wait) => alias
  ? res(await apiGet(`${lang}/Reference/GetIndex`, { province, alias }, 1800, undefined, wait))
  : res(await apiGet(`${lang}/Reference/GetIndexProvince`, { alias: province }, 1800));
/** Ban ghi trang khu vuc vua doc co phai Admin moi tra loi (con trong han), khong phai ban luu cu dung tam luc Admin loi / cham (viec 87). */
export function referenceFresh(lang, province, alias) {
  const e = cache.get(getUrl(`${lang}/Reference/GetIndex`, { province, alias }));
  return !!e && Date.now() - e.t < 1800 * 1000;
}

/** Khoa bang chuyen huong: giai ma %XX, chuan hoa Unicode NFC, chu thuong, bo "/" cuoi (giong pplus_legacy_redirect_key cua theme).
 *  23/12/2026 - NFC: Admin luu alias tieng Nhat o dang TACH dau (NFD: パ = ハ + U+309A) va sitemap cua Admin cung vay, con dong chuyen huong
 *  go tay thuong o dang GOP (NFC). Hai dang la hai chuoi khac nhau nen truoc day URL dang NFD khong khop dong NFC (van 200, van nam trong
 *  sitemap). Khoa dung o CA HAI phia (alias trong bang va duong dan yeu cau) nen chuan hoa o day la du; URL dich giu nguyen. */
export function redirectKey(p) {
  let s = String(p || '').trim();
  try { s = decodeURIComponent(s); } catch { /* giu nguyen */ }
  s = s.normalize('NFC').toLowerCase();
  return s.length > 1 ? s.replace(/\/+$/, '') : s;
}

/** Redirect 301 do Admin quan ly (Home/GetLogUrlSite): khop duong dan da chuan hoa (redirectKey). Ket qua dung chung: chi doc, khong sua Map. */
let redirectRows = null, redirectMap = null, redirectsLost = false;
export async function getRedirectMap() {
  const data = await apiGet('Home/GetLogUrlSite', {}, 1800);
  redirectsLost = data === undefined && !redirectMap;
  if (data === undefined && redirectMap) return redirectMap; // API loi: dung ban tai duoc gan nhat
  if (data && data === redirectRows) return redirectMap; // cung ban trong cache -> khong dung lai Map
  const map = new Map();
  for (const row of data?.result || []) {
    if (row.isActive === false) continue;
    const from = redirectKey(row.alias);
    const to = String(row.aliasRedirect || '').trim();
    if (from.startsWith('/') && to) map.set(from, to);
  }
  if (Array.isArray(data?.result)) { redirectRows = data; redirectMap = map; }
  return map;
}
/** Bang tai duoc gan nhat, KHONG cho API; null = chua tai duoc lan nao. server.mjs goi getRedirectMap() o dau moi luot mo trang. */
export const redirectsNow = () => redirectMap;
/** true = Admin loi va chua tung tai duoc bang: chua biet URL la co phai URL cu hay khong -> server.mjs tra 503, khong 404 (23/12/2026). */
export const redirectsUnknown = () => redirectsLost;

/** zone_stringify (4 goc, ten goc khong tin duoc) -> { ne_lat, ne_lng, sw_lat, sw_lng }. */
export function zoneBounds(raw) {
  if (!raw) return null;
  try {
    const z = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const lats = [z.BlLocationLat, z.BrLocationLat, z.TlLocationLat, z.TrLocationLat].map(Number).filter(Number.isFinite);
    const lngs = [z.BlLocationLng, z.BrLocationLng, z.TlLocationLng, z.TrLocationLng].map(Number).filter(Number.isFinite);
    if (lats.length < 2 || lngs.length < 2) return null;
    return { ne_lat: Math.max(...lats), ne_lng: Math.max(...lngs), sw_lat: Math.min(...lats), sw_lng: Math.min(...lngs) };
  } catch { return null; }
}

/** Ha Noi: tam + hop gioi han rong (dung khi ve ban do / tim theo khu vuc). */
export const HANOI = { alias: 'ha-noi', vi: 'Hà Nội', en: 'Hanoi', ja: 'ハノイ', center: [21.045, 105.82], zoom: 13 };

/**
 * 1 lan goi Apartment/_GetApartments (12 can). f: bo loc API da chuan hoa.
 * Luon ep apartmentTypeList "1,2" (bo biet thu).
 */
// 11/12/2026: _GetApartments KHONG co ne/sw tu loc theo 1 khung toa do ngam quanh trung tam Ha Noi (giong Office/_GetOffices, xem
// inc/api-client.php PPLUS_WIDE_BOUNDS cua web Office) -> bo sot can o toa xa trung tam (Long Bien, Gia Lam...): Ha Noi 2590 dong
// -> 2633 dong khi gui khung rong (+~40 can, vd 3 can The Authentic Haseko). Luon gui khung ca nuoc khi khong co khung rieng.
export const WIDE_BOX = { ne_lat: 23.5, ne_lng: 110, sw_lat: 8, sw_lng: 102 };
export const withBox = (b) => (b && b.ne_lat != null ? b : { ...b, ...WIDE_BOX });
export const getApartmentsRaw = (lang, f) => apiPost(`${lang}/Apartment/_GetApartments`, { ...withBox(f), apartmentTypeList: '1,2' }, 300, 20000);

/** Ban JA: alias du an trong urlHerf hay bi rac ("--"). Lay alias EN cung can (theo id) tu 1 lan goi EN song song. */
export function jaPathFixer(enItems) {
  const byId = new Map((enItems || []).map((x) => [Number(x.apartmentId), String(x.urlHerf || '').trim().replace(/^\/+|\/+$/g, '')]));
  return (href, o) => {
    const segs = href.split('/');
    if (segs.length >= 5 && !junkAlias(segs[4])) return href;
    const en = byId.get(Number(o.apartmentId));
    return en || href;
  };
}

/** Goi y ten du an (o tim kiem). */
export async function suggestProjects(lang, q) {
  const text = String(q || '').trim();
  if (text.length < 2) return [];
  const r = await apiGet(`${lang}/Apartment/_GetFilterGroupList`, { FilterText: text }, 1800);
  const list = r?.result?.data?.projectNameList || r?.result?.projectNameList || [];
  const seen = new Set();
  return list.map((x) => ({ id: Number(x.projectId), name: String(x.projectName || '').trim() }))
    .filter((x) => x.id > 0 && x.name && !seen.has(x.id) && seen.add(x.id)).slice(0, 8);
}
