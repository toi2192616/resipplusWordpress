// Lien ket noi bo toi toa nha uu tien (22/12/2026): trang QUAN hien khoi "Toa nha duoc tim nhieu", moi muc tro thang trang DU AN
// (URL chinh tac, cung ngon ngu) cua toa thuoc quan do. Danh sach id du an: data/priority-buildings.json (sua file roi khoi dong lai web).
// Toa nao chua xac dinh duoc quan / URL, hoac trang du an dang noindex -> bo qua (khong tro link toi trang khong len chi muc).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc } from './util.mjs';
import { tFor } from './i18n.mjs';
import { num } from './page-parts.mjs';
import { unitsOfProject, projectPath, sitemapProjectPath } from './apt-index.mjs';
import { projectNoindex } from './project-robots.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'priority-buildings.json');

/** Doc + lam sach danh sach: [{ id, name }], id nguyen duong, khong lap, giu thu tu. */
export function parsePriority(json) {
  const seen = new Set(), out = [];
  for (const b of Array.isArray(json?.buildings) ? json.buildings : []) {
    const id = Number(typeof b === 'object' && b ? b.id : b);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name: String((typeof b === 'object' && b && b.name) || '').trim() });
  }
  return out;
}
let cache = null;
export function priorityList() {
  if (!cache) { try { cache = parsePriority(JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch (e) { console.warn('[priority-buildings]', e.message); cache = []; } }
  return cache;
}

/** Ten rieng tieng Viet tren trang EN/JA viet khong dau (quy tac 22/12, giong /buildings). */
const plainName = (s, lang) => (lang === 'vi' ? s : String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'));

/** Thong tin 1 toa tu chi muc can (co can dang trong) hoac sitemap Admin (chua co can). null = khong biet toa nay. */
function lookup(b, lang) {
  const units = unitsOfProject(b.id), u0 = units[0];
  const href = u0 ? projectPath(u0, lang) : sitemapProjectPath(b.id, lang);
  // Quan: slug EN ("tay-ho-district") - tu can dau tien, khong co thi tu doan quan trong URL EN cua sitemap.
  const dslug = u0 ? u0.dslug : (sitemapProjectPath(b.id, 'en').split('/')[4] || '');
  return { id: b.id, name: plainName(u0?.project || b.name, lang), dslug, href, n: units.length, noindex: projectNoindex(lang, b.id) === true };
}

/** Ham THUAN (test duoc): chon cac toa uu tien thuoc quan `dslug`, giu thu tu file. look(b) -> { name, dslug, href, n, noindex } | null. */
export function pickPriority(list, dslug, look) {
  if (!dslug) return [];
  return list.map(look).filter((x) => x && x.dslug === dslug && x.name && /^\/(vi|en|ja)\/[^/]+\/[^/]+\/[^/]+\/[^/]*-\d+$/.test(x.href) && !x.noindex);
}
export const priorityIn = (dslug, lang) => pickPriority(priorityList(), dslug, (b) => lookup(b, lang));

/** Khoi HTML cho trang quan. area = ten quan theo ngon ngu ("Quận Tây Hồ" / "Tay Ho" / "タイホー区"). Khong co toa nao -> ''. */
export function priorityHtml(lang, items, area) {
  if (!items.length) return '';
  const t = tFor(lang);
  const a = lang === 'vi' ? String(area || '').replace(/^(Quận|Huyện|Thị xã)\b/, (m) => m.toLowerCase()) : area;
  const h = a ? t(`Tòa nhà được tìm nhiều ở ${a}`, `Most-searched buildings in ${a}`, `${a}でよく検索される建物`) : t('Tòa nhà được tìm nhiều', 'Most-searched buildings', 'よく検索される建物');
  return `<section class="tops" aria-labelledby="tops-h">
  <h2 id="tops-h" class="tops__h">${esc(h)}</h2>
  <ul class="tops__l">${items.map((x) => `<li><a href="${esc(x.href)}">${esc(x.name)}${x.n ? `<small>${t(`${num(x.n, lang)} căn`, `${num(x.n, lang)} ${x.n === 1 ? 'home' : 'homes'}`, `${num(x.n, lang)}件`)}</small>` : ''}</a></li>`).join('')}</ul>
</section>`;
}
