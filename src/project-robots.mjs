// Ghi nho trang du an nao dang noindex (du an "vo": chua co can + bai < 200 ky tu, hoac Admin tat index, hoac 404) - theo tung ngon ngu.
// Muc dich: sitemap_products bo cac URL ma chinh trang do dang noindex (10/12/2026: Admin bat dau liet ke ca 287 du an chua co can).
// Ghi khi trang du an duoc mo (Googlebot/khach) va khi sitemap hoi truoc cac du an chua co can (models.mjs warmProjectRobots).
// Chua biet -> tam giu trong sitemap.
// Luu ra data/project-robots.json de khong mat khi khoi dong lai; muc cu hon 7 ngay bo qua (trang co the da co can/bai moi).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'project-robots.json');
const MAX_AGE = 7 * 24 * 3600 * 1000;
let map = null; // "lang:pid" -> { n: 0|1, t }
let timer = null;

function load() {
  if (map) return map;
  map = new Map();
  try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(FILE, 'utf8')))) map.set(k, v); } catch { /* chua co file */ }
  return map;
}

export function noteProjectRobots(lang, pid, noindex) {
  if (!pid || !['vi', 'en', 'ja'].includes(lang)) return;
  const m = load(), k = `${lang}:${Number(pid)}`, n = noindex ? 1 : 0, old = m.get(k);
  if (old && old.n === n && Date.now() - old.t < 3600 * 1000) return;
  m.set(k, { n, t: Date.now() });
  if (!timer) timer = setTimeout(() => { timer = null; try { fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(m))); } catch (e) { console.warn('[project-robots]', e.message); } }, 5000);
}

/** true = trang dang noindex (da thay trong 7 ngay), false = index, null = chua biet. */
export function projectNoindex(lang, pid) {
  const v = load().get(`${lang}:${Number(pid)}`);
  if (!v || Date.now() - v.t > MAX_AGE) return null;
  return v.n === 1;
}
