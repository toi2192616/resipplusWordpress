// Ghi nho trang du an nao dang noindex (du an "vo": chua co can + bai < 200 ky tu, hoac Admin tat index, hoac 404) - theo tung ngon ngu.
// Muc dich: sitemap_products bo cac URL ma chinh trang do dang noindex (10/12/2026: Admin bat dau liet ke ca 287 du an chua co can).
// Ghi khi trang du an duoc mo (Googlebot/khach) va khi sitemap hoi truoc cac du an chua co can (models.mjs warmProjectRobots).
// Chua biet -> tam giu trong sitemap.
// 27/12/2026 (viec 60): o Index cua bai toa nha trong Admin ghi rieng theo toa (khoa "off:ma"), xet ca toa dang co can.
// Luu ra data/project-robots.json de khong mat khi khoi dong lai; muc cu hon 7 ngay bo qua (trang co the da co can/bai moi).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'project-robots.json');
const MAX_AGE = 7 * 24 * 3600 * 1000;
// 12/12/2026: trang du an voi ma rac (404) cung duoc ghi -> bot quet ma la lam Map + file lon mai. Du lieu that toi da ~1.400 du an
// x (3 ngon ngu + 1 dong o Index); vuot MAX_ENTRIES thi bo muc cu nhat (muc bi bo chi thanh "chua biet" -> tam giu trong sitemap, warm lai sau).
const MAX_ENTRIES = 6000;
let map = null; // "lang:pid" -> { n: 0|1, t }; "off:pid" -> { n: 1 = o Index cua bai toa nha dang tat, t } (viec 60)
let timer = null;

function load() {
  if (map) return map;
  map = new Map();
  try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(FILE, 'utf8')))) map.set(k, v); } catch { /* chua co file */ }
  return map;
}

function save(m) {
  if (!timer) timer = setTimeout(() => {
    timer = null;
    const old = Date.now() - MAX_AGE;
    for (const [key, v] of m) if (!v || v.t < old) m.delete(key);
    try { fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(m))); } catch (e) { console.warn('[project-robots]', e.message); }
  }, 5000);
}

export function noteProjectRobots(lang, pid, noindex) {
  if (pid && ['vi', 'en', 'ja'].includes(lang)) note(`${lang}:${Number(pid)}`, noindex);
}

/** O Index trong Admin (dataSelected.isIndex). Admin lay tu dong goc nen ba ngon ngu chung mot gia tri: ghi theo toa, hoi mot ngon ngu la du. */
export function noteIndexOff(pid, off) { if (pid) note(`off:${Number(pid)}`, off); }

function note(k, yes) {
  const m = load(), n = yes ? 1 : 0, old = m.get(k);
  if (old && old.n === n && Date.now() - old.t < 3600 * 1000) return;
  m.delete(k); // dua len cuoi (moi nhat)
  m.set(k, { n, t: Date.now() });
  while (m.size > MAX_ENTRIES) m.delete(m.keys().next().value);
  save(m);
}

/** Admin loi hang loat lam trang bi ghi nham la 404 -> quen di (chua biet = giu trong sitemap; lan mo sau ghi lai). */
export function forgetNoindex(lang, pid) {
  const m = load(), k = `${lang}:${Number(pid)}`;
  if (m.get(k)?.n === 1) { m.delete(k); save(m); }
}

/** true = trang dang noindex (da thay trong 7 ngay), false = index, null = chua biet. */
export const projectNoindex = (lang, pid) => (indexOff(pid) === true ? true : seen(`${lang}:${Number(pid)}`));
/** true = Admin dang tat o Index cua toa nay, false = khong tat, null = chua hoi (hoac qua 7 ngay). */
export const indexOff = (pid) => seen(`off:${Number(pid)}`);
function seen(k) {
  const v = load().get(k);
  if (!v || Date.now() - v.t > MAX_AGE) return null;
  return v.n === 1;
}
