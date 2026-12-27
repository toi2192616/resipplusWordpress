// Bo loc trang tim can (ban do + danh sach theo toa nha). Doc query string (cung ten tham so voi theme WP: bedroom_qty, price_from,
// price_to, area_from, area_to, apartment_type, project_id, sort, paged) + pham vi an cua trang khu vuc (Reference.filter).
// Chay tren chi muc (src/apt-index.mjs); chi muc chua san sang -> goi thang API (24 can, it ghim hon).
import { index, filterItems, inScope, sortItems, groupByBuilding, aptPath, projectPath, districtName, enSlugOf, matchDistricts } from './apt-index.mjs';
import { getApartmentsRaw, zoneBounds } from './api.mjs';
import { img, imgSmall, rangeArea, floorNo, isStudio, roomsUnknown } from './util.mjs';
import { isResting } from './resting.mjs';
import { latinName } from './seo-auto.mjs';

export const PER_PAGE = 24; // 4/12: 1 trang = 24 toa, gia cao -> thap (yeu cau cua chu web)
/** Anh nho cua ghim: bo tien to chung (JS ghep lai = PHOTO_BASE) de goi ghim nhe hon. */
export const PHOTO_BASE = 'https://app.propertyplus.com.vn/back4resi/Photos/';
const shortPhoto = (u) => (String(u || '').startsWith(PHOTO_BASE) ? String(u).slice(PHOTO_BASE.length) : String(u || '')); // toa nha / trang
// Ngan sach USD/thang (theo phan bo gia that 12/2026: trung vi ~$970, 90% < $2,100, cao nhat $5,100)
export const BUDGETS = [['', 0, 0], ['0-1000', 0, 1000], ['1000-1500', 1000, 1500], ['1500-2500', 1500, 2500], ['2500-4000', 2500, 4000], ['4000-', 4000, 0]];
export const BEDS = [0, 1, 2, 3, 4]; // 4 = 4+
export const SORTS = [2, 1, 3]; // gia giam (mac dinh site goc), gia tang, moi nhat

const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : 0; };

/** Query string -> bo loc nguoi dung. */
export function parseQuery(q) {
  let priceFrom = num(q.price_from), priceTo = num(q.price_to);
  if (q.budget) { const [a, b] = String(q.budget).split('-'); priceFrom = num(a); priceTo = num(b); }
  if (priceTo >= 15000) priceTo = 0;
  const beds = Math.min(4, Math.round(num(q.bedroom_qty)));
  // 4/12: bo o Sap xep theo yeu cau - luon gia cao -> thap. Link cu co ?sort=1|3 van mo duoc, chi bo qua tham so.
  // Muon bat lai: const sort = [1, 2, 3].includes(Number(q.sort)) ? Number(q.sort) : 2; + tra lai o f-sort trong finder-view.mjs.
  const sort = 2;
  const district = String(q.district || '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
  return {
    beds, bedsPlus: beds === 4,
    baths: Math.round(num(q.bathroom_qty)),
    priceFrom, priceTo,
    areaFrom: num(q.area_from), areaTo: num(q.area_to),
    type: ['1', '2'].includes(String(q.apartment_type)) ? Number(q.apartment_type) : 0,
    district: district ? enSlugOf(district) : '',
    pid: Math.max(0, parseInt(q.project_id, 10) || 0),
    sort,
    page: Math.max(1, parseInt(q.paged || q.page, 10) || 1),
  };
}

/** Gia tri ngan sach hien tai (khop 1 muc BUDGETS hoac ''). */
export const budgetKey = (f) => (BUDGETS.find(([, a, b]) => a === f.priceFrom && b === f.priceTo) || [''])[0];

/**
 * Pham vi an tu Reference/GetIndex(.Province).filter cua trang khu vuc:
 * quan (loai 1) -> theo quan; vung tu ve (loai 3) -> hop zone; so phong ngu (loai 9) -> bedroom_qty; du an (loai 4) -> project ids; muc gia, dien tich.
 * 23/12/2026: truoc day hop zone chi dung khi co rf.province, ma moi trang vung tu ve deu de trong tinh -> trang Truc Bach, pho nguoi Nhat, ho Tay...
 * liet ke ca Ha Noi; price_from / price_to / area_from / area_to bi bo qua -> "can ho gia re" mo dau bang can 7.500 USD, Studio trung trang 1 phong ngu.
 */
export function scopeFromReference(rf, districtEnSlug = '') {
  const s = {};
  if (!rf) return s;
  if (rf.district && districtEnSlug) { s.districts = new Set(matchDistricts(districtEnSlug)); s.districtVi = String(rf.district).trim(); }
  else if (rf.zone_stringify && !rf.district) { const b = zoneBounds(rf.zone_stringify); if (b) s.box = b; }
  const pids = String(rf.project_ids || rf.project_id || '').split(',').map((x) => parseInt(x, 10)).filter((x) => x > 0);
  if (pids.length) { s.pids = new Set(pids); delete s.box; }
  if (Number(rf.bedroom_qty) > 0) s.beds = Number(rf.bedroom_qty);
  if (Number(rf.apartment_type) > 0) s.type = Number(rf.apartment_type);
  // 21/12/2026: trang chu de (can ho dich vu / cao cap) dat loai trong Admin la "apartmentTypeList" ("1" = dich vu, "2" = chung cu),
  // API khong tra "apartment_type" -> truoc day liet ke ca chung cu. Chi thu hep khi danh sach co dung 1 loai ("1,2" = tat ca).
  const types = String(rf.apartmentTypeList || '').split(',').map((x) => x.trim()).filter((x) => x === '1' || x === '2');
  if (!s.type && types.length === 1) s.type = Number(types[0]);
  if (num(rf.price_from)) s.priceFrom = num(rf.price_from);
  if (num(rf.price_to) && num(rf.price_to) < PRICE_OPEN) s.priceTo = num(rf.price_to);
  if (s.priceTo && s.priceTo <= LOW_PRICE) s.sort = 1;
  if (num(rf.area_from)) s.areaFrom = num(rf.area_from);
  if (num(rf.area_to) && num(rf.area_to) < 1000) s.areaTo = num(rf.area_to);
  return s;
}
const PRICE_OPEN = 12000; // Admin de price_to 12000 hoac 15000 o trang khong gioi han gia
const LOW_PRICE = 1000; // trang co tran gia toi muc nay: xep gia thap truoc

/** Pham vi cua trang tu phan hoi Reference/GetIndex: dung chung cho trang (src/pages/finder.mjs) va /api/finder. */
export function landingScope(ref, alias) {
  const rf = ref?.filter;
  return scopeFromReference(rf, rf?.district ? enSlugOf(String(ref?.dataSelected?.aliasEn || alias).trim().toLowerCase()) : '');
}
/** Trang chi gioi han theo quan (khong kem dieu kien nao khac) -> slug quan, khong thi ''. */
export const onlyDistrict = (s) => (s.districts && !['pids', 'box', 'beds', 'type', 'priceFrom', 'priceTo', 'areaFrom', 'areaTo'].some((k) => s[k]) ? [...s.districts][0] : '');

/** Bo loc nguoi dung -> bo loc chi muc. Chay SAU inScope nen chi thu hep, khong noi rong pham vi trang (truoc 23/12/2026: chon 2 phong ngu o trang
 *  1 phong ngu thi ra can 2 phong ngu cua ca Ha Noi). */
function userFilter(f, scope = {}) {
  const out = {};
  if (f.district && !scope.districts && !scope.pids) out.districts = new Set(matchDistricts(f.district));
  if (f.pid) out.pids = new Set([f.pid]);
  if (f.beds) { out.beds = f.beds; out.bedsPlus = f.bedsPlus; }
  if (f.baths) out.baths = f.baths;
  if (f.priceFrom) out.priceFrom = f.priceFrom;
  if (f.priceTo) out.priceTo = f.priceTo;
  if (f.areaFrom) out.areaFrom = f.areaFrom;
  if (f.areaTo) out.areaTo = f.areaTo;
  if (f.type) out.type = f.type;
  return out;
}

/** So can theo quan voi bo loc nguoi dung hien tai (tru quan) - nhan trong o chon quan. null neu chua co chi muc. */
export function districtCounts(f) {
  const s = index();
  if (!s) return null;
  const m = new Map();
  for (const x of filterItems(s.items, userFilter({ ...f, district: '', pid: 0 }))) if (x.dslug) m.set(x.dslug, (m.get(x.dslug) || 0) + 1);
  return m;
}

/** Ban ghi hien thi cua 1 can (theo ngon ngu). 25/12/2026 (viec 46): chi muc luu ten toa tieng Viet co dau -> moi ban ghi HIEN THI (can, the toa, ghim)
 *  di qua latinName: trang EN / JA khong dau, trang VI giu nguyen. Chi muc va duong dan khong doi. */
export function unitView(x, lang) {
  return {
    id: x.id, pid: x.pid, project: latinName(x.project, lang), building: latinName(x.building, lang), floor: floorNo(x.floor, isResting(x.pid)),
    price: x.price, priceTo: x.priceTo || 0, area: x.area, beds: x.beds, baths: x.baths, type: x.type,
    lat: x.lat, lng: x.lng, photo: x.photo, photoSmall: x.photoSmall,
    district: districtName(x.dslug, lang, x.dname), dslug: x.dslug,
    path: aptPath(x, lang), projectPath: projectPath(x, lang),
  };
}

// Khoang phong ngu (b) va dien tich m2 (a) cua cac can trong 1 toa - hien tren the noi cua ban do.
const span = (arr) => { const v = arr.filter((x) => x > 0); return v.length ? [Math.min(...v), Math.max(...v)] : null; };
// Dong loai phong tren the: moi so phong ngu + so can (can chua ro so phong thi khong ke); loai can pho bien nhat (1 dich vu, 2 chung cu, 0 khong ro).
const roomsOf = (units) => { const m = new Map(); units.filter((x) => !roomsUnknown(x)).forEach((x) => m.set(x.beds || 0, (m.get(x.beds || 0) || 0) + 1)); return [...m].sort((a, b) => a[0] - b[0]).map(([beds, n]) => ({ beds, n })); };
const typeOf = (units) => { const c = {}; units.forEach((x) => { if (x.type) c[x.type] = (c[x.type] || 0) + 1; }); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k ? Number(k) : 0; };
const ranges = (units) => ({ b: span(units.map((x) => x.beds)) || (units.some((x) => x.beds === 0 && isStudio(x)) ? [0, 0] : null), a: span(units.map((x) => rangeArea(x.area))) });

/**
 * Chay tim kiem. Tra ve { ok, total (so can), buildings (so toa), groups[] (trang hien tai), pins[] (moi toa khop), source }.
 * groups[i] = { pid, project, district, path, lat, lng, min, max, n, photo, units[] (toi da 3 can dau theo thu tu sap xep) }.
 */
export async function runFinder(lang, f, scope = {}) {
  const s = index();
  if (s) {
    const items = sortItems(filterItems(inScope(s.items.filter((x) => x.dslug), scope), userFilter(f, scope)), scope.sort || f.sort);
    const all = groupByBuilding(items);
    const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
    const page = Math.min(f.page, pages);
    const slice = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const pinOf = (g) => ({ id: g.pid, lat: g.lat, lng: g.lng, p: g.min, max: g.max, n: g.units.length, name: latinName(g.project, lang), url: projectPath(g.units[0], lang), ph: shortPhoto(g.photoSmall), ...ranges(g.units) });
    const view = (g) => {
      const u0 = g.units[0];
      return {
        pid: g.pid, project: latinName(g.project, lang), district: districtName(g.dslug, lang, g.dname), dslug: g.dslug,
        path: projectPath(u0, lang), lat: g.lat, lng: g.lng, min: g.min, max: g.max, n: g.units.length,
        photo: g.photo, photoSmall: g.photoSmall, rooms: roomsOf(g.units), type: typeOf(g.units),
        units: g.units.slice(0, 3).map((x) => unitView(x, lang)),
      };
    };
    return {
      ok: true, source: 'index', total: items.length, buildings: all.length, page, pages,
      groups: slice.map(view),
      pins: all.map(pinOf),
      // Ban do trang tim can chi hien cac toa cua trang dang xem (khop 1-1 voi danh sach); trang chu van dung pins (moi toa).
      pagePins: all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(pinOf),
    };
  }
  return runFallback(lang, f, scope);
}

/** Khong co chi muc: 2 lan goi API (24 can) theo bo loc tuong duong. */
async function runFallback(lang, f, scope) {
  // Bo loc nguoi dung trai voi pham vi trang -> khong co can nao (giong khi co chi muc).
  const clash = (a, b) => a && b && a !== b;
  const from = Math.max(f.priceFrom, scope.priceFrom || 0), to = Math.min(f.priceTo || Infinity, scope.priceTo || Infinity);
  const aFrom = Math.max(f.areaFrom, scope.areaFrom || 0), aTo = Math.min(f.areaTo || Infinity, scope.areaTo || Infinity);
  if ((clash(f.beds, scope.beds) && !(f.bedsPlus && scope.beds > 4)) || clash(f.type, scope.type) || (f.pid && scope.pids && !scope.pids.has(f.pid)) || from > to || aFrom > aTo) {
    return { ok: true, source: 'api', total: 0, buildings: 0, page: 1, pages: 1, groups: [], pins: [], pagePins: [] };
  }
  const body = { province: 'Hà Nội', price_sort_type: scope.sort || f.sort, skip: (f.page - 1) * 24 };
  if (scope.districtVi) body.district = scope.districtVi;
  if (scope.box) Object.assign(body, scope.box);
  if (scope.pids) body.project_ids = [...scope.pids].join(',');
  if (f.pid) body.project_id = f.pid;
  const beds = scope.beds || f.beds; if (beds) body.bedroom_qty = beds;
  if (from) body.price_from = from;
  if (to < Infinity) body.price_to = to;
  if (aFrom) body.area_from = aFrom;
  if (aTo < Infinity) body.area_to = aTo;
  const type = f.type || scope.type; if (type) body.apartment_type = type;
  const fetchLang = lang === 'ja' ? 'en' : lang; // JA: alias du an rac -> dung ban EN (ten toa la chu Latin)
  const [a, b] = await Promise.all([getApartmentsRaw(fetchLang, body), getApartmentsRaw(fetchLang, { ...body, skip: body.skip + 12 })]);
  if (a === undefined && b === undefined) return { ok: false, total: 0, buildings: 0, page: 1, pages: 1, groups: [], pins: [], source: 'api' };
  const raw = [...(a?.result?.listApartments || []), ...(b?.result?.listApartments || [])];
  const total = Number(a?.result?.total_count) || raw.length;
  const map = new Map();
  for (const o of raw) {
    const href = String(o.urlHerf || '').replace(/^\/+|\/+$/g, '');
    const segs = href.split('/');
    const x = { id: Number(o.apartmentId), pid: Number(o.projectId), project: String(o.projectName || '').trim(), building: String(o.buildingName || ''), floor: String(o.floorNo || ''), price: Number(o.price) || 0, area: Number(o.area) || 0, beds: Number(o.bedRoomQty) || 0, baths: Number(o.bathRoomQty) || 0, type: Number(o.apartmentType) || 0, lat: Number(o.lat) || 0, lng: Number(o.lng) || 0, photo: img((o.photoList || [])[0]), dslug: segs[2] || '', dname: String(o.districtName || ''), href, order: 0 };
    x.photoSmall = imgSmall(x.photo);
    let g = map.get(x.pid);
    if (!g) { g = { pid: x.pid, project: x.project, dslug: x.dslug, dname: x.dname, lat: x.lat, lng: x.lng, photo: x.photo, photoSmall: x.photoSmall, units: [], min: x.price, max: x.price }; map.set(x.pid, g); }
    g.units.push(x); g.min = Math.min(g.min, x.price); g.max = Math.max(g.max, x.price);
  }
  const groups = [...map.values()].map((g) => ({
    pid: g.pid, project: latinName(g.project, lang), district: districtName(g.dslug, lang, g.dname), dslug: g.dslug, path: projectPath(g.units[0], lang),
    lat: g.lat, lng: g.lng, min: g.min, max: g.max, n: g.units.length, photo: g.photo, photoSmall: g.photoSmall, rooms: roomsOf(g.units), type: typeOf(g.units), units: g.units.slice(0, 3).map((x) => unitView(x, lang)),
  }));
  return { ok: true, source: 'api', total, buildings: groups.length, page: f.page, pages: Math.max(1, Math.ceil(total / 24)), groups, pins: groups.map((g) => ({ id: g.pid, lat: g.lat, lng: g.lng, p: g.min, max: g.max, n: g.n, name: g.project, url: g.path, ph: shortPhoto(g.photoSmall) })), get pagePins() { return this.pins; } };
}

/** Query string cua bo loc (de tao link phan trang / doi sap xep), bo cac gia tri mac dinh. */
export function filterQs(f, over = {}) {
  const v = { ...f, ...over };
  const q = new URLSearchParams();
  if (v.district) q.set('district', v.district);
  if (v.beds) q.set('bedroom_qty', String(v.beds));
  if (v.priceFrom) q.set('price_from', String(v.priceFrom));
  if (v.priceTo) q.set('price_to', String(v.priceTo));
  if (v.areaFrom) q.set('area_from', String(v.areaFrom));
  if (v.areaTo) q.set('area_to', String(v.areaTo));
  if (v.type) q.set('apartment_type', String(v.type));
  if (v.pid) q.set('project_id', String(v.pid));
  if (v.sort && v.sort !== 2) q.set('sort', String(v.sort));
  const s = q.toString();
  return s ? '?' + s : '';
}

/** Bo loc co dang bat (khac mac dinh) khong - trang co bo loc -> noindex, canonical ve trang goc. */
export const hasUserFilter = (f) => !!(f.district || f.beds || f.baths || f.priceFrom || f.priceTo || f.areaFrom || f.areaTo || f.type || f.pid || f.sort !== 2);
