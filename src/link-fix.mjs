// Sua link noi bo trong bai viet Admin KHI HIEN THI (11/12/2026). tools/site-audit.mjs dem 850 link co van de o 193 trang:
// 522 link qua trang chuyen huong, 195 link sang ngon ngu khac, 131 link hong do duong dan kieu cu - vd "/en/cho-thue-can-ho/...",
// "/vi/rental-apartment/...", quan "quan-tay-ho" duoi /en, "/du-an/{ten}-{id}", "/Project/Detail/{id}", "/en" va "/vn" (trang chu).
// -> doi ve URL chuan, DUNG NGON NGU CUA TRANG: toa nha (id), can ho (id), quan, trang chu, danh sach, gioi thieu, lien he,
// Du an cua chung toi, danh ba toa nha, dich vu; URL co trong bang chuyen huong (Admin LogUrlSite + data/legacy-redirects.json)
// -> dich cuoi. Trang biet thu da bo (410) -> bo the a, giu chu. Link khong biet chac -> giu nguyen.
// Noi dung Admin KHONG doi (web WP dang chay van dung ban goc).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paths, ABOUT } from './i18n.mjs';
import { unitsOfProject, unitById, projectPath, aptPath, sitemapProjectPath, enSlugOf, allDistricts, index } from './apt-index.mjs';
import { getRedirectMap, redirectKey, getReference, getBlog } from './api.mjs';
import { svcHref } from './svc-data.mjs';

const LANGS = ['vi', 'en', 'ja'];
const APT_ROOTS = new Set(['cho-thue-can-ho', 'rental-apartment', 'biet-thu-cho-thue', 'villa-for-rent']);
const GONE = /^(villa|biet-thu)-/i; // trang biet thu (loai 8) da bo -> 410

let legacy = null;
function legacyMap() {
  if (legacy) return legacy;
  legacy = new Map();
  try {
    const f = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'legacy-redirects.json');
    for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) legacy.set(redirectKey(k), v);
  } catch { /* khong co file */ }
  return legacy;
}

// Link kieu web cu "/can-hos/{ten}-{id}", "/apartments/...", "/du-ans/...", "/projects/..." (id = ban ghi cu, dung chung moi ngon ngu):
// bang chuyen huong chi co vai bien the ten -> hoc dich theo ID tu chinh bang do (35 Tay Ho, 36 Ba Dinh, 37/38 trang tong, 91 Royal City).
const OLD_ID = /^\/(?:(?:vi|en|ja)\/)?(?:apartments|can-hos?|du-ans|projects)\/[^/]*-(\d+)$/i;
const idCache = new WeakMap();
function oldIdMap(redirects) {
  const key = redirects || legacyMap();
  if (idCache.has(key)) return idCache.get(key);
  const out = new Map();
  for (const src of [legacyMap(), redirects || new Map()]) for (const [k, v] of src) { const m = OLD_ID.exec(k); if (m && v && !out.has(m[1])) out.set(m[1], v); }
  idCache.set(key, out);
  return out;
}

const bpath = (pid, lang) => { const it = unitsOfProject(pid)[0]; return (it && projectPath(it, lang)) || sitemapProjectPath(pid, lang) || ''; };

// Trang quan kieu cu "/can-hos/can-ho-cho-thue-o-cau-giay-112" khong co trong bang chuyen huong -> nhan quan theo ten trong alias
// (chi khi khop DUNG 1 quan; "nam-tu-liem" uu tien hon "tu-liem").
// Alias TRANG KHU VUC cua quan (khac slug quan trong URL toa nha: "nam-tu-liem"/"hoang-mai" -> trang "quan-nam-tu-liem",
// "hoang-mai-district"). Da do 11/11 quan x 3 ngon ngu = 200: vi "quan-{loi}", en/ja "{loi}-district".
const districtCore = (s) => String(s || '').toLowerCase().replace(/^(quan|huyen|thi-xa)-/, '').replace(/-(district|town)$/, '');
const landingOf = (core, lang) => `${paths(lang).province('ha-noi')}/${lang === 'vi' ? `quan-${core}` : `${core}-district`}`;
function districtFromSlug(slug, lang) {
  const t = `-${String(slug).toLowerCase().replace(/-\d+$/, '')}-`;
  const hits = allDistricts().map((d) => districtCore(d.slug)).filter((k) => t.includes(`-${k}-`));
  const best = hits.filter((x) => !hits.some((y) => y !== x && y.length > x.length && y.endsWith(x)));
  return best.length === 1 ? landingOf(best[0], lang) : null;
}

// Can da go khoi web ("/can-ho/Royal-City--Toa-R2--Tang-24-126"): ten toa nam truoc "--" -> trang toa (khi khop DUNG 1 toa).
const slugify = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let byName = null, byNameAt = 0;
function buildingByName(slug, lang) {
  const name = slugify(String(slug).split('--')[0]);
  if (!name || !String(slug).includes('--')) return null;
  const st = index();
  if (!byName || byNameAt !== st.items.length) {
    byName = new Map(); byNameAt = st.items.length;
    for (const it of st.items) { const k = slugify(it.project); const v = byName.get(k); byName.set(k, v === undefined || v === it.pid ? it.pid : 0); }
  }
  const pid = byName.get(name);
  return pid ? bpath(pid, lang) || null : null;
}
const unitPath = (seg, lang) => { const m = /-(\d+)$/.exec(seg || ''); if (!m) return null; const it = unitById(Number(m[1])); return it ? aptPath(it, lang) : buildingByName(seg, lang); };

/** Duong dan (khong query/hash) -> URL chuan o ngon ngu `lang`; '' = bo link; null = khong doi. */
function mapPath(p, lang) {
  const P = paths(lang);
  let s = p.split('/').filter(Boolean);
  if (!s.length) return P.home;
  if (s.length === 1 && /^(vn|vi|en|ja)$/i.test(s[0])) return P.home;
  if (!LANGS.includes(s[0].toLowerCase())) {
    if (/^project$/i.test(s[0]) && /^detail$/i.test(s[1] || '') && /^\d+$/.test(s[2] || '')) return bpath(Number(s[2]), lang) || null;
    s = ['-', ...s]; // khong co tien to ngon ngu: xu ly nhu goc cua ngon ngu khac
  } else s[0] = s[0].toLowerCase();
  const root = (s[1] || '').toLowerCase();
  let m;
  if ((root === 'du-an' || root === 'project' || root === 'projects') && /-\d+$/.test(s[2] || '')) {
    // "/en/project/{toa cha}-{id}/{toa con}-{id}" (link thoi Angular): uu tien toa o doan cuoi.
    for (const seg of [...s.slice(2)].reverse()) { if ((m = /-(\d+)$/.exec(seg))) { const b = bpath(Number(m[1]), lang); if (b) return b; } }
    return null;
  }
  // Link thoi web Angular: "/can-ho/{ten}-{id can}" (can ho), "/can-ho?filter=..." (trang tim), "/can-hos/{ten quan}-{id}", "/dich-vu/{ten}".
  if (root === 'can-ho' || root === 'apartment') {
    if (s.length === 2) return P.list;
    return s.length === 3 ? unitPath(s[2], lang) : null;
  }
  if ((root === 'can-hos' || root === 'apartments') && s.length === 3) return districtFromSlug(s[2], lang);
  if (root === 'dich-vu' && s.length <= 3) {
    const k = String(s[2] || '').toLowerCase();
    return svcHref(lang, 'service', /don-phong|housekeep|cleaning/.test(k) ? 2 : /ky-thuat|bao-duong|maintenance|technical/.test(k) ? 3 : 1);
  }
  if (APT_ROOTS.has(root)) {
    if (s.length === 2) return P.list;
    if (s[2] !== 'ha-noi') return null;
    if (s.length === 3) return P.province('ha-noi');
    if (s.length === 5 && (m = /-(\d+)$/.exec(s[4]))) return bpath(Number(m[1]), lang) || null;
    if (s.length === 6 && /^\d+$/.test(s[5])) { const it = unitById(Number(s[5])); return it ? aptPath(it, lang) : null; }
    if (s.length === 4) {
      if (GONE.test(s[3])) return '';
      const core = districtCore(enSlugOf(s[3]));
      if (allDistricts().some((d) => districtCore(d.slug) === core)) return landingOf(core, lang);
      return s[0] === lang ? `${P.province('ha-noi')}/${s[3]}` : null; // trang khu vuc: alias rieng tung ngon ngu -> chi sua goc
    }
    return null;
  }
  if (root === 've-chung-toi' || root === 'about-us') return s.length === 2 ? P.about : s[0] === lang ? `/${lang}/${ABOUT[lang]}/${s.slice(2).join('/')}` : null;
  if (root === 'lien-he' || root === 'contact') return s.length === 2 ? P.contact : null;
  if (root === 'du-an-cua-chung-toi' || root === 'our-residences') return P.ours;
  if (root === 'buildings') return P.buildings;
  if (root === 'blog' && s.length === 2) return P.blogs; // "/en/blog" (khong co bai) -> danh sach
  if (root === 'blogs') return s.length === 2 ? P.blogs : /-\d+$/.test(s[2]) ? `/${lang}/blog/${s[2]}` : null;
  if (root === 'service' && (m = /-([1-4])$/.exec(s[2] || ''))) return svcHref(lang, 'service', Number(m[1]));
  return null;
}

/** 1 href noi bo -> href moi ('' = bo link, null = giu nguyen). */
export function fixHref(href, lang, redirects) {
  // Link co ten mien: "https://propertyplus.com.vn/..." (dung -> chi doi khi can sua) hoac thieu "https://" ("propertyplus.com.vn/en/...",
  // trinh duyet hieu la duong dan tuong doi -> 404) -> xu ly nhu duong dan.
  // (Admin luu ca dang "/en/propertyplus.com.vn/en/project/..." - da bi ghep san tien to ngon ngu.)
  const dm = /^(?:\/(?:vi|en|ja)\/)?(https?:)?(\/\/)?(?:www\.)?propertyplus\.com\.vn(\/[^\s]*)?$/i.exec(href);
  if (dm) {
    const r = fixHref(dm[3] || '/', lang, redirects);
    return r !== null ? r : dm[1] || dm[2] ? null : dm[3] || '/';
  }
  const m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(href);
  if (!m || !m[1].startsWith('/') || m[1].startsWith('//')) return null;
  let p = m[1].replace(/(?<=.)https?:\/\/.*$/i, ''), q = m[2] || ''; // Admin dan 2 URL lien nhau ("...-36https://...-36") -> lay URL dau
  const h = m[3] || '';
  const key = redirectKey(p);
  let to = redirects?.get(key) || legacyMap().get(key);
  if (!to) { const om = OLD_ID.exec(key); if (om) to = oldIdMap(redirects).get(om[1]); }
  if (to) p = to.replace(/^https?:\/\/(www\.)?propertyplus\.com\.vn/i, '') || '/';
  if (/^\/project\/detail\//i.test(p) || /^\/(?:(?:vi|en|ja)\/)?can-ho\/?$/i.test(p)) q = ''; // query tim kieu cu (?filter=...) khong con dung
  const out = mapPath(p, lang);
  if (out === '') return '';
  const fin = (out ?? p) + q + h;
  return fin === href ? null : fin;
}

const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const enc = (s) => encodeURIComponent(s).replace(/%2F/gi, '/');
const aliasIn = (d, l) => String((l === 'vi' ? d?.aliasVi : l === 'en' ? d?.aliasEn : d?.aliasJa) || '').trim();

/** Buoc 2 (co goi API, co cache): trang khu vuc / bai blog o ngon ngu khac -> alias cung ban ghi o ngon ngu trang; blog alias cu -> alias hien tai. */
async function crossLang(href, lang) {
  const m = /^([^?#]*)((?:\?[^#]*)?(?:#.*)?)$/.exec(href);
  const s = (m?.[1] || '').split('/').filter(Boolean);
  if (!LANGS.includes(s[0])) return null;
  const L = s[0], P = paths(lang);
  if (s.length === 4 && APT_ROOTS.has(s[1]) && s[2] === 'ha-noi' && L !== lang) {
    const ds = (await getReference(L, 'ha-noi', dec(s[3])))?.dataSelected;
    if (!ds) return null;
    if (String(ds.loai) === '8') return '';
    const a = aliasIn(ds, lang);
    return a ? P.landing('ha-noi', enc(a)) + m[2] : null;
  }
  let b;
  if (s.length === 3 && s[1] === 'blog' && (b = /^(.*)-(\d+)$/.exec(dec(s[2])))) {
    const raw = await getBlog(L, Number(b[2]), b[1]);
    if (raw === undefined) return null; // API loi -> giu nguyen
    const d = raw?.result?.data;
    if (!d?.id || !d.title) return ''; // bai khong ton tai (trang blog cung tra 404) -> bo the a, giu chu
    const a = aliasIn(d, lang) || (L === lang ? aliasIn(d, L) || String(d.alias || '') : '');
    const want = a ? P.blog(enc(a), b[2]) + m[2] : null;
    return want && want !== href ? want : null;
  }
  return null;
}

/** Sua moi <a href> noi bo trong 1 doan HTML (bai viet / mo ta / cau tra loi). */
export async function fixLinks(html, lang) {
  if (!html || !/<a\b/i.test(html)) return html;
  let redirects = null;
  try { redirects = await getRedirectMap(); } catch { /* API loi: chi dung bang file */ }
  const RE = /<a\b([^>]*?)\shref\s*=\s*("|')([^"']*)\2([^>]*)>([\s\S]*?)<\/a>/gi;
  const done = new Map();
  for (const [, , , href] of String(html).matchAll(RE)) {
    const raw = href.replace(/&amp;/g, '&');
    if (done.has(raw)) continue;
    let nf = fixHref(raw, lang, redirects);
    if (nf !== '') {
      try { const c = await crossLang(nf ?? raw, lang); if (c !== null) nf = c; } catch { /* API loi: giu ket qua buoc 1 */ }
    }
    done.set(raw, nf === raw ? null : nf);
  }
  return String(html).replace(RE, (all, a, qt, href, b, inner) => {
    const nf = done.get(href.replace(/&amp;/g, '&'));
    if (nf == null) return all;
    if (nf === '') return inner;
    return `<a${a} href=${qt}${nf.replace(/&/g, '&amp;')}${qt}${b}>${inner}</a>`;
  });
}
