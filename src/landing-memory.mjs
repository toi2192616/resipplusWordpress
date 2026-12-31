// So ghi trang khu vuc nao KHONG dua vao sitemap_quan / sitemap_type (viec 87, 31/12/2026): trang tong quan toa nha da canonical sang trang du an, trang noindex.
// Truoc do chi nam trong bo nho (src/models.mjs): lan doc dau tien sau moi lan web khoi dong lai phat ca ~1.100 dong le ra phai bo
// (do 19:21 ngay 31/12: 438 va 335 dong, so dung 66 va 72).
// - Luu data/landing-canon.json (server tu ghi, khong vao goi). Muc qua 7 ngay VAN DUNG, sitemap hoi lai o nen (khac project-robots: o do muc cu bo qua).
//   Tep hong hay thieu = chua biet gi.
// - Trang chua biet: chi giu neu nhan ra chac la trang quan / loai can / khu vuc (realLanding), con lai tam chua dua vao, biet roi moi dua.
//   Khong nhan toa theo ten: thu tren sitemap Admin that 31/12 van sot hon 80 trang tong quan co ten dai ("overview-of-...").
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DATA, 'landing-canon.json');
const MAX_AGE = 7 * 24 * 3600 * 1000;
// Sitemap Admin that co ~1.200 dia chi khu vuc. Dia chi Admin khong co ban ghi chi duoc ghi khi chinh sitemap hoi (models.mjs) nen bot go bua khong lam day duoc.
const MAX_ENTRIES = 6000;
let map = null; // "lang|tinh|alias" -> { n: 1 = khong dua vao sitemap, 0 = dua vao, t }
let timer = null;

const keyOf = (lang, province, alias) => `${lang}|${String(province || '').toLowerCase()}|${String(alias || '').toLowerCase()}`;
function load() {
  if (map) return map;
  map = new Map();
  try {
    for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(FILE, 'utf8')))) if (v && (v.n === 0 || v.n === 1) && Number.isFinite(v.t)) map.set(k, v);
  } catch { /* chua co tep, hoac tep hong */ }
  return map;
}
function save(m) {
  if (!timer) timer = setTimeout(() => {
    timer = null;
    try { fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(m))); } catch (e) { console.warn('[landing-canon]', e.message); }
  }, 5000);
}

export function noteLandingCanon(lang, province, alias, out) {
  if (!alias) return;
  const m = load(), k = keyOf(lang, province, alias), n = out ? 1 : 0, old = m.get(k);
  if (old && old.n === n && Date.now() - old.t < 3600 * 1000) return;
  m.delete(k); // dua len cuoi (moi nhat)
  m.set(k, { n, t: Date.now() });
  while (m.size > MAX_ENTRIES) m.delete(m.keys().next().value);
  save(m);
}
/** true = khong dua vao sitemap, false = dua vao, null = chua biet. */
export function landingCanonKnown(lang, province, alias) { const v = load().get(keyOf(lang, province, alias)); return v ? v.n === 1 : null; }
/** Da biet nhung ghi qua 7 ngay: nen hoi lai o nen. */
export function landingCanonStale(lang, province, alias) { const v = load().get(keyOf(lang, province, alias)); return !!v && Date.now() - v.t > MAX_AGE; }

// Trang loai can, so phong ngu, khu vuc di theo goi web: data/area-pages.json + hai nhom trong menu du phong. Trang quan nhan theo dang dia chi.
let fixed = null;
function fixedPages() {
  if (fixed) return fixed;
  fixed = new Set();
  const add = (lang, alias) => { const a = String(alias || '').trim().toLowerCase(); if (a) fixed.add(`${lang}|${a}`); };
  const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch (e) { console.warn('[landing-canon]', f, e.message); return {}; } };
  for (const x of read('area-pages.json').pages || []) for (const [lang, alias] of Object.entries(x.alias || {})) add(lang, alias);
  const menu = read('menu-fallback.json');
  for (const lang of ['vi', 'en', 'ja']) for (const x of [...(menu[lang]?.apartmentLuxury || []), ...(menu[lang]?.apartmentType || [])]) add(lang, x.alias);
  return fixed;
}
/** Chac chan la trang quan / loai can / khu vuc (khong phai trang tong quan toa nha). */
export function realLanding(lang, alias) {
  const a = String(alias || '').toLowerCase();
  return (lang === 'vi' ? /^(quan|huyen|thi-xa)-/ : /-(district|town)$/).test(a) || fixedPages().has(`${lang}|${a}`);
}
