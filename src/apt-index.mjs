// Chi muc toan bo can ho dang cho thue (Ha Noi) de ban do hien DU moi toa nha va loc tuc thi.
// Ly do: Apartment/_GetApartments chi tra 12 can/lan (take/page_count bi bo qua) va "markers" chi la 12 can cua trang do,
// nen ban do theo tung trang chi co 24 ghim. Chi muc duoc dung 1 lan (~180 lan goi EN, 3 luong song song, khong qua cache
// cua api.mjs de khong giu ~23 MB JSON tho), luu ra data/apt-index.json, lam moi moi PP_INDEX_TTL phut (mac dinh 60).
// Tat bang PP_INDEX=0 -> cac trang tu dung API tung trang (it ghim hon, van dung).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN, img, imgSmall, districtShort, priceTop } from './util.mjs';
import { WIDE_BOX } from './api.mjs';
import { setListed } from './api-gone.mjs';
import { setUnitOf } from './api-early.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DATA, 'apt-index.json');
const TTL = Number(process.env.PP_INDEX_TTL || 60) * 60_000;
const ENABLED = process.env.PP_INDEX !== '0';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 PropertyPlusRedesign';

let state = null;      // { built, items[] }
let building = null;   // Promise dang dung
let retryAt = 0, buildFails = 0; // dung chi muc loi -> cho 2, 4, 8... toi da 60 phut moi dung lai (khong quet lien tuc vao Admin dang yeu)

// ---------- Danh ba toa nha (data/building-directory.json cua theme WP): ten quan + duong dan VI theo projectId ----------
let dir = null;
function directory() {
  if (dir) return dir;
  dir = { viPath: new Map(), district: new Map(), viSlug: new Map(), enSlug: new Map() };
  try {
    const j = JSON.parse(fs.readFileSync(path.join(DATA, 'building-directory.json'), 'utf8'));
    const by = (lang) => new Map((j[lang] || []).map((r) => [Number(r[0]), r]));
    const vi = by('vi'), en = by('en'), ja = by('ja');
    for (const [id, r] of en) {
      const enSlug = String(r[3]).split('/')[2];
      const v = vi.get(id), jr = ja.get(id);
      if (v) dir.viPath.set(id, String(v[3]));
      if (!enSlug) continue;
      const viSlug = v ? String(v[3]).split('/')[2] : '';
      if (!dir.district.has(enSlug)) dir.district.set(enSlug, { en: String(r[2]), vi: v ? String(v[2]) : '', ja: jr ? String(jr[2]) : '', viSlug });
      if (viSlug) { dir.viSlug.set(viSlug, enSlug); dir.enSlug.set(enSlug, viSlug); }
    }
  } catch (e) { console.warn('[index] building-directory.json:', e.message); }
  return dir;
}
/** Ten quan theo ngon ngu tu slug EN (vd "tay-ho-district"). */
export function districtName(enSlug, lang, fallback = '') {
  const d = directory().district.get(enSlug);
  // Quan chua co trong danh ba (vd Gia Lam - toa moi hien sau khi bo khung toa do ngam 11/12/2026): API EN tra "Gia Lâm District"
  // (con dau) -> bo dau cho EN/JA, bo chu "District" cho VI.
  const fb = String(fallback || '').replace(/\s+district$/i, '').trim();
  const plain = fb.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const v = d?.[lang] || d?.en || (lang === 'vi' ? fb : plain) || fallback;
  return lang === 'vi' ? v : districtShort(v) || v;
}
/** Slug quan cua ngon ngu kia: "quan-tay-ho" <-> "tay-ho-district". */
export const enSlugOf = (slug) => directory().viSlug.get(slug) || slug;
export const viSlugOf = (enSlug) => directory().enSlug.get(enSlug) || '';
/** Phan loi cua slug quan, chung cho moi cach viet: "quan-hoang-mai", "hoang-mai-district", "hoang-mai" -> "hoang-mai". */
export const districtCore = (s) => String(s || '').trim().toLowerCase().replace(/^(quan|huyen|thi-xa)-/, '').replace(/-(district|town)$/, '');
let slugsOf = { built: 0, list: [] };
/** Cac slug quan THAT trong chi muc, quan nhieu can truoc. */
function indexDistricts() {
  const s = index();
  if (s && slugsOf.built !== s.built) {
    const m = new Map();
    for (const x of s.items) if (x.dslug) m.set(x.dslug, (m.get(x.dslug) || 0) + 1);
    slugsOf = { built: s.built, list: [...m].sort((a, b) => b[1] - a[1]).map(([k]) => k) };
  }
  return slugsOf.list;
}
/** Slug quan cua trang / link -> cac slug that trong chi muc cung phan loi. 23/12/2026: Admin dat alias trang la "hoang-mai-district" nhung duong dan
 *  can la "hoang-mai" -> trang Hoang Mai bao khong co can nao. Khong khop slug nao -> giu nguyen slug vao. */
export function matchDistricts(slug, list = indexDistricts()) {
  const k = districtCore(slug), hit = list.filter((x) => districtCore(x) === k);
  return hit.length ? hit : [slug];
}
export const allDistricts = () => [...directory().district.entries()].map(([slug, d]) => ({ slug, ...d }));

// ---------- Duong dan theo ngon ngu ----------
const viFallback = new Map(); // projectId -> duong dan VI cua 1 can bat ky (du an moi chua co trong danh ba)
/** Duong dan can ho. en/ja dung alias EN (ban JA cua API tra alias rac; JA _GetDetail chap nhan alias EN). */
// Ten du an trong Admin co the dinh TAB/xuong dong ("Granda Trung Hoa Apartment\t" -> urlHerf ".../granda-trung-hoa-apartment<TAB>-782"):
// bo cac ky tu do khoi duong dan (giong theme WP sua sitemap 1/12/2026), ca voi chi muc cu da luu tren dia.
const cleanHref = (h) => String(h || '').replace(/[\t\r\n]+/g, '');
export function aptPath(it, lang) {
  if (lang !== 'vi') return `/${lang}/${cleanHref(it.href)}`;
  const p = directory().viPath.get(it.pid);
  if (p) return `/vi/${p.replace(/-\d+$/, '')}/${it.id}`;
  const f = viFallback.get(it.pid);
  return f ? `/vi/${f.split('/').slice(0, 4).join('/')}/${it.id}` : `/en/${cleanHref(it.href)}`;
}
/** Duong dan toa nha (du an). */
export function projectPath(it, lang) {
  if (lang === 'vi') {
    const p = directory().viPath.get(it.pid);
    if (p) return `/vi/${p}`;
    const f = viFallback.get(it.pid);
    if (f) return `/vi/${f.split('/').slice(0, 4).join('/')}-${it.pid}`;
    return '';
  }
  if (lang === 'ja' && state?.jaPath?.[it.pid]) return `/ja/${state.jaPath[it.pid]}`;
  const s = cleanHref(it.href).split('/');
  return s.length >= 5 ? `/${lang}/${s.slice(0, 4).join('/')}-${it.pid}` : '';
}

// URL du an tieng Nhat: web chinh + Admin dung slug theo TEN TIENG NHAT (vd ".../-199", ".../mirr-apartment-931"), khac slug EN
// o ~10% du an (59/564, kiem 10/12/2026). Lay tu sitemap_products cua Admin (cung nguon voi web chinh) moi lan dung chi muc.
// 11/12/2026: lay ca 3 ngon ngu (smPath) - du an CHUA CO CAN trong chi muc truoc day nhan moi alias, alias nao cung tu canonical
// (vd The Authentic: "the-authentic-280" va "the-authentic-haseko-280" deu 200) -> nay canonical + hreflang theo sitemap Admin.
async function sitemapProjectPaths() {
  const r = await fetch(`${ADMIN}/sitemaps/sitemap_products.xml`, { headers: { Accept: 'application/xml, text/xml', 'User-Agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(25000) });
  if (r.status !== 200) throw new Error('HTTP ' + r.status);
  const out = { vi: {}, en: {}, ja: {} };
  for (const m of (await r.text()).matchAll(/<loc>\s*https?:\/\/[^/<]+\/(vi|en|ja)\/([^<]+?)\s*<\/loc>/g)) {
    let p = cleanHref(m[2].replace(/&amp;/g, '&')).replace(/\/+$/, '');
    try { p = decodeURIComponent(p); } catch { /* giu nguyen */ }
    const id = /-(\d+)$/.exec(p);
    if (id && p.split('/').length === 4) out[m[1]][id[1]] = p;
  }
  return out;
}
/** Dia chi ban Viet co dinh cua toa trong danh ba, '' neu toa chua co trong danh ba. */
export const viBuildingPath = (pid) => { const p = directory().viPath.get(Number(pid)); return p ? `/vi/${p}` : ''; };
/** Duong dan du an trong sitemap Admin (cung URL web chinh dang dung), '' neu khong co. 28/12/2026 (viec 69): ban Viet cua toa co trong danh ba thi theo
 *  danh ba nhu projectPath, de toa vua het can khong doi dia chi khi ten trong Admin da khac. */
export function sitemapProjectPath(pid, lang) {
  if (!state) state = load();
  const p = state?.smPath?.[lang]?.[pid] || (lang === 'ja' ? state?.jaPath?.[pid] : '');
  return p ? (lang === 'vi' && viBuildingPath(pid)) || `/${lang}/${p}` : '';
}

// ---------- Dung chi muc ----------
async function post(lang, body, timeout = 25000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(`${ADMIN}/${lang}/Apartment/_GetApartments`, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json; charset=utf-8', Accept: 'application/json', 'User-Agent': UA }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json())?.result;
  } finally { clearTimeout(timer); }
}

/** 1 dong API (listApartments) -> ban gon. ourP: du an duoc tich "Du an cua chung toi" (Admin, 10/12/2026). */
export const compact = (o, order) => {
  const href = cleanHref(String(o.urlHerf || '').trim()).replace(/^\/+|\/+$/g, '');
  const photo = img((o.photoList || [])[0]);
  return {
    id: Number(o.apartmentId), pid: Number(o.projectId) || 0, order,
    project: String(o.projectName || '').trim(), building: String(o.buildingName || '').trim(), floor: String(o.floorNo || '').trim(),
    dslug: href.split('/')[2] || '', dname: String(o.districtNameEn || o.districtName || '').trim(),
    price: Number(o.price) || 0, priceTo: priceTop(o.priceTo ?? o.offerPriceTo, o.price),
    area: Number(o.area) || 0, beds: Number(o.bedRoomQty) || 0, baths: Number(o.bathRoomQty) || 0,
    tub: !!o.hasBathtub, type: Number(o.apartmentType) || 0,
    lat: Number(o.lat) || 0, lng: Number(o.lng) || 0,
    photo, photoSmall: imgSmall(photo), addr: String(o.address || '').trim(), href,
    ...(o.isOurProject ? { ourP: 1 } : {}),
  };
};

async function build() {
  const t0 = Date.now();
  // API phan trang 12 dong/lan, sap xep KHONG co khoa phu duy nhat (ngay dang/gia trung nhau) + 1 can lap nhieu dong (total_count
  // 2590 dong ~ 2160 can) -> moi luot quet lap ~400 dong va BO SOT vai chuc can ngau nhien (do 10/12/2026: 1 luot 2093-2151 can,
  // hop 2 luot bat ky = 2161 = hop 3 luot). Vd. du an 2012 (1 can) bi coi la "vo" -> noindex + roi khoi sitemap.
  // -> quet luot chinh "moi nhat" (giu thu tu hien thi) + 1 luot "gia tang dan" chi de bu can bi sot.
  // 23/12/2026: Admin loi giua luot quet -> bo ca luot, giu chi muc cu. Truoc day trang loi thanh trang rong va van luu: can con cho thue bi coi la
  // "khong co trong chi muc" -> roi khoi danh sach / sitemap, can co status khac 1 bi 301 / 410, toa het can bi noindex.
  // Chi muc cu qua 1 ngay (hoac chua co): chap nhan thieu toi da 2 trang, de 1 trang hong han o backend khong lam chi muc dung mai.
  const recent = !!state?.items?.length && Date.now() - state.built < 24 * 3600_000;
  const maxLost = recent ? 0 : 2;
  // 24/12/2026: Admin tra 200 nhung rong / thieu nhieu (back4resi dung) -> cung giu chi muc cu. It hon 70% so can cu trong 1 ngay la bat thuong.
  const enough = recent ? state.items.length * 0.7 : 0;
  const sweep = async (sortType) => {
    const base = { province: 'Hà Nội', apartmentTypeList: '1,2', price_sort_type: sortType, ...WIDE_BOX }; // khung rong: xem WIDE_BOX (api.mjs)
    const first = await post('en', { ...base, skip: 0 });
    const total = Number(first?.total_count) || 0;
    if (!total) throw new Error('total 0');
    if (total < enough) throw new Error(`chi con ${total} dong, chi muc cu ${state.items.length} can`);
    const pages = [first.listApartments || []];
    const skips = [];
    let lost = 0;
    for (let s = 12; s < total; s += 12) skips.push(s);
    let next = 0;
    const worker = async () => {
      while (next < skips.length && lost <= maxLost) {
        const i = next++;
        let res = null;
        for (let a = 0; a < 3 && !res; a++) {
          try {
            res = await post('en', { ...base, skip: skips[i] });
            // Trang giua ma rong = Admin loi; chi dung khi tong vua giam xuong duoi trang nay (can vua ngung dang)
            if (!res?.listApartments?.length && !(Number(res?.total_count) > 0 && Number(res.total_count) <= skips[i])) throw new Error('trang rong');
          } catch { res = null; await new Promise((r) => setTimeout(r, 800)); }
        }
        if (!res) lost++;
        pages[i + 1] = res?.listApartments || [];
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (lost > maxLost) throw new Error('Admin khong tra loi giua luot quet');
    return { total, pages };
  };
  const main = await sweep(3);
  let extra = [];
  try { extra = (await sweep(1)).pages; } catch (e) {
    if (recent) throw e; // thieu luot bu = sot vai chuc can
    console.warn('[index] luot bu', e.message);
  }
  const total = main.total;
  const pages = [...main.pages, ...extra];
  const seen = new Set(); const items = [];
  let order = 0;
  for (const pg of pages) for (const o of pg || []) {
    const id = Number(o.apartmentId);
    // Can tich "Can cua chung toi" chi hien o trang Du an cua chung toi (Loi 08/12) - API da an, chan them o day cho chac
    if (!id || seen.has(id) || Number(o.apartmentType) === 3 || o.isOurApartment) continue;
    seen.add(id); items.push(compact(o, order++));
  }
  if (items.length < enough) throw new Error(`chi con ${items.length} can, chi muc cu ${state.items.length} can`);
  // Du an moi chua co trong danh ba -> lay duong dan VI that (1 lan goi / du an)
  const missing = [...new Set(items.filter((x) => !directory().viPath.has(x.pid)).map((x) => x.pid))].slice(0, 40);
  for (const pid of missing) {
    try { const r = await post('vi', { apartmentTypeList: '1,2', project_id: pid, skip: 0, ...WIDE_BOX }); const h = String(r?.listApartments?.[0]?.urlHerf || '').replace(/^\/+|\/+$/g, ''); if (h) viFallback.set(pid, h); } catch { /* bo qua */ }
  }
  let jaPath = state?.jaPath || {}, smPath = state?.smPath || null;
  try { const s = await sitemapProjectPaths(); if (Object.keys(s.ja).length > 100 && Object.keys(s.vi).length > 100) { smPath = s; jaPath = s.ja; } } catch (e) { console.warn('[index] URL du an (sitemap Admin):', e.message); }
  const out = { built: Date.now(), total, items, viFallback: Object.fromEntries(viFallback), jaPath, smPath };
  try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(out)); } catch (e) { console.warn('[index] save', e.message); }
  console.log(`[index] ${items.length} can (${total} dong API), ${pages.length} lan goi (${extra.length} luot bu), ${Math.round((Date.now() - t0) / 1000)}s`);
  return out;
}

function load() {
  try {
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    for (const [k, v] of Object.entries(j.viFallback || {})) viFallback.set(Number(k), v);
    // Ban luu truoc 10/12/2026 (1 luot quet, chua co URL du an JA): van dung tam nhung lam moi ngay.
    if (j.items?.length && (!j.jaPath || !j.smPath)) j.stale = true;
    return j.items?.length ? j : null;
  } catch { return null; }
}

/** Chi muc hien co (co the hoi cu) hoac null neu chua tung dung xong. Tu kich hoat lam moi nen khi het han. */
export function index() {
  if (!ENABLED) return null;
  if (!state) state = load();
  if ((!state || state.stale || Date.now() - state.built > TTL) && !building && Date.now() >= retryAt) {
    building = build().then((s) => { state = s; buildFails = 0; }).catch((e) => { retryAt = Date.now() + Math.min(60, 2 ** ++buildFails) * 60_000; console.warn('[index] build fail', e.message); }).finally(() => { building = null; });
  }
  return state;
}
/** Cho chi muc san sang (toi da ms), dung khi khoi dong hoac trang can ban do day du. */
export async function indexReady(ms = 0) {
  const s = index();
  if (s || !building || !ms) return s;
  await Promise.race([building, new Promise((r) => setTimeout(r, ms))]);
  return state;
}

// ---------- Tra cuu nhanh (dung lai Map khi chi muc khong doi) ----------
/** Ten (bo dau, chu thuong, chi chu va so) -> ma cac toa dang co can trong. Chi muc chi co ten tieng Anh, nen lay tu slug cua sitemap Admin (smPath, du ba
 *  ngon ngu, do 28/12/2026: khop ten 1.821/1.838 toa). Slug roi mat chu Nhat ("--35", "tower-") thi bo: khong biet ten that. */
function nameKeys(paths, pids, lang) {
  const out = new Map();
  for (const pid of pids) {
    const slug = String(paths?.[pid] || '').split('/').pop().replace(new RegExp(`-${pid}$`), '');
    if (!slug || /^-|--/.test(slug) || (lang === 'ja' && slug.endsWith('-'))) continue;
    const key = slug.toLowerCase().replace(/-/g, '');
    out.set(key, [...(out.get(key) || []), pid]);
  }
  return out;
}
let lookup = { built: 0, byId: new Map(), byPid: new Map(), names: {} };
function lookups() {
  const s = index();
  if (!s) return null;
  if (lookup.built !== s.built) {
    const byId = new Map(), byPid = new Map();
    for (const x of s.items) {
      byId.set(x.id, x);
      if (!byPid.has(x.pid)) byPid.set(x.pid, []);
      byPid.get(x.pid).push(x);
    }
    lookup = { built: s.built, byId, byPid, names: Object.fromEntries(['vi', 'en', 'ja'].map((l) => [l, nameKeys(s.smPath?.[l], byPid.keys(), l)])) };
  }
  return lookup;
}
/** 1 can theo id (null neu khong co / chi muc chua co). */
export const unitById = (id) => lookups()?.byId.get(Number(id)) || null;
/** Cac can cua 1 du an (mang rong neu khong co). */
export const unitsOfProject = (pid) => lookups()?.byPid.get(Number(pid)) || [];
/** Viec 73: con toa KHAC dang co can trong mang dung ten nay (key: normTitle cua ten theo ngon ngu trang) khong. */
export const nameTaken = (pid, lang, key) => !!key && (lookups()?.names[lang]?.get(key) || []).some((p) => p !== Number(pid));
/** Loai can (1 can ho dich vu, 2 chung cu) theo chi muc: cua chinh can, khong co thi cua can khac cung toa (khong toa nao lan hai loai); 0 = chua biet.
 *  28/12/2026 (viec 64): _GetDetail tra apartmentType = 1 cho ca can chung cu (45 / 45 can mau), _GetApartmentInputDto cung vay (3 / 3 can) -> khong lay loai tu hai API do. */
export const unitType = (id, pid) => unitById(id)?.type || unitsOfProject(pid).find((x) => x.type)?.type || 0;

setUnitOf(unitById); // cho api-early.mjs: ban luu cua can con dung gia khong
// Cho api.mjs phan biet "Admin tra rong" voi ma rac (24/12/2026). Toa chua co can: theo sitemap Admin.
setListed((unit, id) => {
  const l = lookups();
  if (!l?.byId.size) return null;
  if (unit) return l.byId.has(id);
  return l.byPid.has(id) || ['vi', 'en', 'ja'].some((x) => sitemapProjectPath(id, x)) || (state.smPath ? false : null);
});

// ---------- Truy van ----------
/**
 * f: { districts:Set<enSlug>|null, box:{ne_lat,ne_lng,sw_lat,sw_lng}|null, beds, baths, priceFrom, priceTo, areaFrom, areaTo,
 *      type (1|2|0), tub, pids:Set|null }
 * beds: so chinh xac (API cung loc chinh xac); 4 = "4 tro len" chi tren bo loc cua trang tim kiem (bedsPlus).
 */
export function filterItems(items, f) {
  return items.filter((x) => {
    if (f.pids && !f.pids.has(x.pid)) return false;
    if (f.districts && !f.districts.has(x.dslug)) return false;
    if (f.box && !(x.lat <= f.box.ne_lat && x.lat >= f.box.sw_lat && x.lng <= f.box.ne_lng && x.lng >= f.box.sw_lng)) return false;
    if (f.beds) { if (f.bedsPlus ? x.beds < f.beds : x.beds !== f.beds) return false; }
    if (f.baths && x.baths !== f.baths) return false;
    // Can co khoang gia (tu - den): hien neu khoang gia cham vao ngan sach (gia den >= muc duoi, gia tu <= muc tren).
    if (f.priceFrom && (x.priceTo || x.price) < f.priceFrom) return false;
    if (f.priceTo && x.price > f.priceTo) return false;
    if (f.areaFrom && x.area < f.areaFrom) return false;
    if (f.areaTo && f.areaTo < 1000 && x.area > f.areaTo) return false;
    if (f.type && x.type !== f.type) return false;
    if (f.tub && !x.tub) return false;
    return true;
  });
}

/**
 * Can thuoc pham vi cua 1 trang khu vuc / loai can (scopeFromReference). Khac bo loc nguoi dung o cho thieu so lieu: trang co tran gia khong nhan can
 * chua co gia; can chua co dien tich nam o trang "tu 50 m2", khong nam o trang "toi 49 m2" -> hai trang chia het cac can 1 phong ngu, khong trung, khong sot
 * (dien tich lay phan nguyen: 49,5 m2 thuoc trang "toi 49").
 */
export function inScope(items, { priceFrom, priceTo, areaFrom, areaTo, ...rest } = {}) {
  return filterItems(items, rest).filter((x) => {
    if (priceTo && !(x.price > 0 && x.price <= priceTo)) return false;
    if (priceFrom && !((x.priceTo || x.price) >= priceFrom)) return false;
    const m2 = Math.floor(x.area) || 0;
    if (areaTo && !(m2 > 0 && m2 <= areaTo)) return false;
    if (areaFrom && m2 > 0 && m2 < areaFrom) return false;
    return true;
  });
}

/** sort: 1 gia tang, 2 gia giam (mac dinh nhu site goc), 3 moi nhat. */
export function sortItems(items, sort) {
  const a = items.slice();
  if (sort === 1) a.sort((p, q) => p.price - q.price || p.order - q.order);
  else if (sort === 3) a.sort((p, q) => p.order - q.order);
  else a.sort((p, q) => q.price - p.price || p.order - q.order);
  return a;
}

/** Gom theo toa nha (1 ghim / toa). Thu tu toa = thu tu can dau tien cua toa trong danh sach da sap xep. */
export function groupByBuilding(sorted) {
  const map = new Map();
  for (const x of sorted) {
    let g = map.get(x.pid);
    if (!g) { g = { pid: x.pid, project: x.project, dslug: x.dslug, dname: x.dname, lat: x.lat, lng: x.lng, photo: x.photo, photoSmall: x.photoSmall, units: [], min: Infinity, max: 0 }; map.set(x.pid, g); }
    g.units.push(x);
    if (x.price) { g.min = Math.min(g.min, x.price); g.max = Math.max(g.max, x.priceTo || x.price); }
  }
  for (const g of map.values()) if (g.min === Infinity) g.min = 0;
  return [...map.values()];
}
