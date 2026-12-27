// Dong link chu sang trang khu vuc / so phong ngu / loai hinh (viec 29, 23/12/2026). Truoc do trang toa nha va trang can chi dan ve trang quan;
// ba trang (Dao Tan - Linh Lang - Kim Ma, Ciputra, Times City - Park Hill) khong co link nao tren ca web vi khong nam trong menu Admin.
// Danh sach trang: data/area-pages.json (di theo goi web, cap nhat bang tools/area-pages.mjs). KHONG goi them API: so can dem tu chi muc,
// con pham vi + trang thai index cua tung trang duoc cap nhat khi chinh trang do duoc mo (finder.mjs -> noteAreaPage).
// Chi dan toi trang index, URL cuoi (finalHref), con tu MIN_UNITS can trong; bo trang dang mo va link da co san tren trang.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, isStudio } from './util.mjs';
import { tFor, paths } from './i18n.mjs';
import { redirectKey } from './api.mjs';
import { index, inScope, districtName, districtCore, allDistricts } from './apt-index.mjs';
import { finalHref } from './redirects.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'area-pages.json');
export const MIN_UNITS = 3;
let pages = null;
/** [{ id, kind: 'area' | 'beds' | 'type', alias: {vi,en,ja}, label: {vi,en,ja}, scope }] */
export function areaPages() {
  if (!pages) { try { pages = JSON.parse(fs.readFileSync(FILE, 'utf8')).pages.map((x) => ({ ...x, off: {} })); } catch (e) { console.warn('[area-links]', e.message); pages = []; } }
  return pages;
}
/** Trang khu vuc vua duoc mo: ghi pham vi that va viec no co index khong. index = false ca khi trang 404 / 410 (khi do khong co id, tim theo alias). */
export function noteAreaPage(lang, { id = 0, alias = '', index: on, scope = null }) {
  const k = String(alias).trim().toLowerCase();
  const x = [...areaPages(), ...BY_LIST].find((y) => (id ? y.id === Number(id) : k && String(y.alias[lang] || '').toLowerCase() === k));
  if (!x) return;
  x.off[lang] = !on;
  if (scope) x.scope = scope;
}

const inBox = (b, lat, lng) => lat <= b.ne_lat && lat >= b.sw_lat && lng <= b.ne_lng && lng >= b.sw_lng;
const sizeOf = (b) => (b.ne_lat - b.sw_lat) * (b.ne_lng - b.sw_lng);
const farOf = (a, b) => Math.hypot((a.ne_lat + a.sw_lat - b.ne_lat - b.sw_lat) * 55.5, (a.ne_lng + a.sw_lng - b.ne_lng - b.sw_lng) * 52); // km giua hai tam, gan dung o Ha Noi
const listed = () => (index()?.items || []).filter((x) => x.dslug);
const shared = (items, page) => inScope(items, page.scope).length;
// So can trong cua ca trang: dem 1 lan cho moi ban chi muc / pham vi, khong dem lai theo tung luot xem.
const totals = new Map(); // id -> { built, scope, n }
function total(page) {
  const built = index()?.built, hit = totals.get(page.id);
  if (hit && hit.built === built && hit.scope === page.scope) return hit.n;
  const n = shared(listed(), page);
  totals.set(page.id, { built, scope: page.scope, n });
  return n;
}
const topKeys = (arr) => { const m = new Map(); for (const k of arr) if (k) m.set(k, (m.get(k) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
// Trang "Studio" cua Admin loc 1 phong ngu toi 49 m2; can ghi 0 phong ngu hien la Studio (isStudio) cung thuoc trang do.
const asStudio = (x) => (isStudio(x) ? { ...x, beds: 1, area: 30 } : x);

/** 1 trang trong danh sach -> { href, label }, hoac null neu khong nen dan toi. */
function link(lang, x) {
  const alias = x.alias[lang], label = x.label[lang];
  if (!alias || !label || x.off[lang]) return null;
  const own = paths(lang).landing('ha-noi', encodeURIComponent(alias)), href = finalHref(own);
  // Da chuyen huong ve trang quan (vd west-lake-area ban EN): ten khu khong con dung voi trang dich -> bo.
  if (href !== own && allDistricts().some((d) => districtCore(d.slug) === districtCore(href.split('/').pop()))) return null;
  return { href, label };
}
/** Trang khu vuc theo id cho khoi can trong trong bai blog (src/blog-homes.mjs): { href, label, scope }, hoac null neu khong nen dan toi. */
export function areaPage(lang, id) {
  const x = areaPages().find((y) => y.id === Number(id)), l = x && link(lang, x);
  return l ? { ...l, scope: x.scope } : null;
}
/** Khu vuc (khong tinh trang so phong ngu, loai hinh) cho o tim (src/search.mjs): ten ngan, link, so can trong; names = ten o ca ba ngon ngu de khop. */
const shortLabel = (s) => String(s || '').replace(/^Căn hộ khu /, 'Khu ').replace(/^Căn hộ gần /, 'Gần ').replace(/^Căn hộ /, '').replace(/^Apartments (in|around) /, '').replace(/^Apartments near /, 'Near ').replace(/の賃貸$/, '');
// Trang gom theo danh sach toa cua Admin (khong co khung ban do) nen khong nam trong data/area-pages.json; chi dung cho o tim, khong ghi so can vi khong dem duoc
// ma khong goi API. words: cach khach hay go.
const BY_LIST = [{ id: 1300, off: {}, alias: { vi: 'thuan-tien-di-truong-quoc-te-nhat', en: 'easy-access-to-japanese-school-hanoi', ja: 'Easy-access-to-Japanese-School-Hanoi' },
  label: { vi: 'Gần Trường Nhật', en: 'Near the Japanese School of Hanoi', ja: 'ハノイ日本人学校の周辺' },
  words: ['Trường Nhật', 'Trường Nhật Bản', 'Trường quốc tế Nhật Bản', 'Japanese School', 'Japanese International School', '日本人学校', 'ハノイ日本人学校'] }];
export function areaPlaces(lang) {
  const listed = BY_LIST.map((x) => ({ x, l: link(lang, x) })).filter((o) => o.l).map(({ x, l }) => ({ name: l.label, href: l.href, n: 0, names: x.words }));
  return areaPages().filter((x) => x.kind === 'area').map((x) => ({ x, l: link(lang, x) })).filter((o) => o.l)
    .map(({ x, l }) => ({ id: x.id, name: shortLabel(l.label), href: l.href, n: total(x), names: Object.values(x.label).map(shortLabel) })).filter((o) => o.n >= MIN_UNITS).concat(listed);
}
/** Trang loai nha / so phong ngu / tien ich cho o tim (src/search-words.mjs), theo ma trang; null neu ngon ngu nay khong co. Bon trang chi nam trong menu
 *  (cao cap, gia re, be boi - gym, view ho) khong co pham vi loc san nen khong ghi so can. */
export function kindPlace(lang, id, nav, label) {
  const x = areaPages().find((y) => y.id === id), l = x && link(lang, x);
  if (x) return l ? { name: l.label, href: l.href, n: total(x) } : null;
  const m = [...nav.kinds, ...nav.rooms].find((y) => y.id === id);
  return m ? { name: label?.[{ vi: 0, en: 1, ja: 2 }[lang]] || m.label, href: m.href, n: 0 } : null;
}
const keyOf = (href) => redirectKey(String(href).replace(/&amp;/g, '&').replace(/[?#].*$/, ''));
const hrefsIn = (html) => [...String(html || '').matchAll(/<a\b[^>]*?\shref="([^"]+)"/gi)].map((m) => keyOf(m[1]));
/** Bo trung, bo trang dang mo (self) va link da co trong cac doan HTML khac cua trang (seen). */
function clean(list, { self = '', seen = '', max = 9 } = {}) {
  const had = new Set([keyOf(self), ...hrefsIn(seen)]), out = [];
  for (const x of list) { const k = x && keyOf(x.href); if (!k || had.has(k)) continue; had.add(k); out.push(x); if (out.length >= max) break; }
  return out;
}

/** Trang toa nha (perBeds 2, max 5) va trang can (perBeds 1, max 3): khu trum len toa (nho nhat truoc, toi da 2), trang so phong ngu, trang loai hinh. */
export function homeLinks(lang, { lat, lng, units, perBeds = 2, max = 5, seen = '' }) {
  if (!index()?.items?.length) return { area: false, links: [] };
  const live = areaPages().filter((x) => total(x) >= MIN_UNITS), us = units.map(asStudio), types = new Set(us.map((x) => x.type).filter(Boolean));
  const areas = !lat || !lng ? [] : live.filter((x) => x.kind === 'area' && x.scope.box && inBox(x.scope.box, lat, lng) && (!x.scope.type || !types.size || types.has(x.scope.type)))
    .sort((a, b) => sizeOf(a.scope.box) - sizeOf(b.scope.box)).map((x) => link(lang, x)).filter(Boolean).slice(0, 2);
  const beds = live.filter((x) => x.kind === 'beds').map((x) => ({ x, n: shared(us, x) })).filter((y) => y.n).sort((a, b) => b.n - a.n).slice(0, perBeds).map((y) => link(lang, y.x));
  const type = topKeys(us.map((x) => x.type))[0]?.[0];
  const kind = live.filter((x) => x.kind === 'type' && x.scope.type === type).map((x) => link(lang, x));
  const links = clean([...areas, ...beds, ...kind], { seen, max });
  return { area: links.some((x) => areas.includes(x)), links };
}

/**
 * Trang quan / khu vuc / so phong ngu / chu de. scope = pham vi that cua trang; districtHref(slug) -> URL trang quan.
 *  - quan (district = slug): cac khu co tu 3 can trong thuoc ca hai, nhieu can truoc; them trang so phong ngu nhieu can nhat o quan.
 *  - khu vuc (co box): 2 den 4 khu gan nhat (trong 6 km, thieu thi lay 2 khu gan nhat) va quan chua khu do.
 *  - con lai (so phong ngu, loai hinh, chu de): toi da 4 khu co nhieu can cua trang nhat va quan nhieu can nhat.
 */
export function pageLinks(lang, { scope, district = '', self = '', seen = '', districtHref }) {
  const mine = inScope(listed(), scope);
  if (!mine.length) return [];
  const areas = areaPages().filter((x) => x.kind === 'area' && x.scope.box && total(x) >= MIN_UNITS && link(lang, x) && keyOf(link(lang, x).href) !== keyOf(self));
  const byShared = areas.map((x) => ({ x, n: shared(mine, x) })).filter((y) => y.n >= MIN_UNITS).sort((a, b) => b.n - a.n).map((y) => y.x);
  const districts = (min) => topKeys(mine.map((x) => x.dslug)).filter(([, n], i) => n >= MIN_UNITS && (i === 0 || n >= mine.length * min)).slice(0, 2)
    .map(([slug]) => districtLink(lang, slug, mine.find((x) => x.dslug === slug).dname, districtHref));
  if (district) {
    const bed = areaPages().filter((x) => x.kind === 'beds').map((x) => ({ x, n: shared(mine, x) })).sort((a, b) => b.n - a.n)[0];
    return clean([...byShared.map((x) => link(lang, x)), bed?.n && total(bed.x) >= MIN_UNITS ? link(lang, bed.x) : null], { self, seen });
  }
  if (scope.box) {
    const near = areas.map((x) => ({ x, km: farOf(scope.box, x.scope.box) })).sort((a, b) => a.km - b.km);
    const pick = near.filter((y, i) => i < 2 || y.km <= 6).slice(0, 4).map((y) => link(lang, y.x));
    return clean([...pick, ...districts(0.15)], { self, seen });
  }
  return clean([...byShared.slice(0, 4).map((x) => link(lang, x)), ...districts(2)], { self, seen });
}
function districtLink(lang, slug, dname, hrefOf) {
  const href = hrefOf?.(slug) || '';
  if (!href || href.includes('?')) return null; // quan chua co trang rieng
  const n = districtName(slug, lang, dname);
  return n ? { href, label: tFor(lang)(`Căn hộ ${n.replace(/^(Quận|Huyện|Thị xã)\b/, (x) => x.toLowerCase())}`, `Apartments in ${n}`, `${n}の賃貸`) } : null;
}

/** Mot dong link chu (tu xuong dong tren dien thoai), khong tieu de, khong anh, khong JS. lead: cau dan. */
export function linksHtml(lang, lead, links) {
  if (!links.length) return '';
  return `<nav class="rel" aria-label="${esc(tFor(lang)('Trang khu vực và loại căn liên quan', 'Related areas and apartment types', '関連するエリアと物件タイプ'))}"><p class="rel__lead">${esc(lead)}</p><ul class="rel__l">${links.map((x) => `<li><a href="${esc(x.href)}">${esc(x.label)}</a></li>`).join('')}</ul></nav>`;
}
export const homeLinksHtml = (lang, opts) => {
  const { area, links } = homeLinks(lang, opts), t = tFor(lang);
  return linksHtml(lang, area
    ? t('Tìm thêm căn hộ cùng khu hoặc cùng loại', 'More homes in the same area or of the same type', '同じエリア・同じタイプのお部屋は、こちらからもお探しいただけます')
    : t('Tìm thêm căn hộ cùng loại', 'More homes of the same type', '同じタイプのお部屋は、こちらからもお探しいただけます'), links);
};
export const pageLinksHtml = (lang, opts) => {
  const t = tFor(lang);
  return linksHtml(lang, opts.district ? t('Tìm theo khu và số phòng ngủ', 'Search by area and bedrooms', 'エリアや間取りからもお探しいただけます')
    : opts.scope.box ? t('Các khu khác ở Hà Nội', 'Other areas in Hanoi', 'ハノイのほかのエリアもご覧いただけます') : t('Tìm theo khu vực', 'Search by area', 'エリアからもお探しいただけます'), pageLinks(lang, opts));
};
