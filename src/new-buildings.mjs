// Khoi "Newest buildings" dau trang /en/buildings (viec 81 phan B, Loi chon cach A ngay 29/12/2026): toi da 5 toa moi nhat theo ngay hoan thanh, con can trong va co gia.
// Man hep hon 1000px chi hien 3 toa (public/css/pages.css). Chi ghi NAM: ngay trong back4resi nhieu cho nhap uoc chung, chi dung de xep thu tu. Chi ban Anh.
// Khong hien va khong dan toi: toa dang noindex, 9 toa doi chung (toi het 20/01/2027), toa ghi ngay hoan thanh o tuong lai.
//
// Ngay hoan thanh va anh toa nha khong co trong chi muc can, chi co trong du lieu tung toa. Khong hoi Admin them de lay:
//  - data/building-years.json (commit): 60 toa moi nhat, dung tu ban luu tren may (tools/building-years.mjs).
//  - data/building-years.local.json (khong commit): server tu ghi khi du lieu mot toa vua duoc doc (khach mo trang toa, hoac sitemap hoi o Index moi 7 ngay)
//    va khac so di kem. Toa moi, ngay vua sua trong back4resi tu vao khoi theo duong nay; ban nay duoc dung truoc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, usd, img, imgSmall } from './util.mjs';
import { num } from './page-parts.mjs';
import { projectNoindex } from './project-robots.mjs';
import { isResting, hanoiDay } from './resting.mjs';
import { unitAlt, buildingAlts } from './image-alt.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DATA, 'building-years.json'), FILE_LOCAL = path.join(DATA, 'building-years.local.json');
const MIN = 3, MAX = 5;

const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')).b || {}; } catch (e) { if (f === FILE) console.warn('[new-buildings]', e.message); return {}; } };
let known = null, timer = null;
const load = () => known || (known = { base: read(FILE), own: read(FILE_LOCAL) });
function save() {
  if (!timer) timer = setTimeout(() => { timer = null; try { fs.writeFileSync(FILE_LOCAL, JSON.stringify({ b: load().own })); } catch (e) { console.warn('[new-buildings]', e.message); } }, 5000);
}

/** Du lieu toa (projectDetail) -> [ngay hoan thanh 'YYYY-MM-DD', anh toa dau tien], ['', ''] khi chua ghi ngay. */
export function yearRow(pd) {
  const day = /^(?:19|20)\d\d-\d\d-\d\d/.exec(String(pd?.releaseDate || ''))?.[0] || '';
  return day ? [day, imgSmall(img(pd.photoList?.[0]))] : ['', ''];
}
/** Vua doc du lieu cua mot toa: nho lai neu khac so dang co. */
export function noteBuilding(pid, pd) {
  const { base, own } = load(), old = own[pid] || base[pid] || ['', ''], row = yearRow(pd);
  if (!Number(pid) || (old[0] === row[0] && old[1] === row[1])) return;
  own[pid] = row;
  save();
}

/** list: [{ pid, n, min, path }] cac toa dang co can trong. rows: { ma toa: [ngay, anh] }. -> toi da 5 toa moi nhat, moi toa them { year, photo }; [] khi khong du 3. */
export function newestOf(list, rows, { now = Date.now(), hidden = () => false } = {}) {
  const today = hanoiDay(now);
  const out = list.map((b) => ({ ...b, day: rows[b.pid]?.[0] || '', pic: rows[b.pid]?.[1] || '' }))
    .filter((b) => b.day && b.day <= today && b.n && b.min && b.path && !isResting(b.pid, now) && !hidden(b.pid))
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.pid - a.pid)).slice(0, MAX);
  return out.length < MIN ? [] : out.map(({ day, ...b }) => ({ ...b, year: day.slice(0, 4) }));
}

/** groups: cac quan cua trang danh sach (src/pages/buildings.mjs), moi toa co pid, unit = can dau tien co anh. Toa chua co anh rieng thi dung anh can. */
export function newestHtml(lang, groups) {
  if (lang !== 'en') return '';
  const { base, own } = load();
  const list = newestOf(groups.flatMap((g) => g.list.map((b) => ({ ...b, district: g.name }))), { ...base, ...own }, { hidden: (pid) => projectNoindex(lang, pid) === true });
  if (!list.length) return '';
  return `<section class="newb" aria-labelledby="newb-h">
      <h2 class="newb__h" id="newb-h">Newest buildings</h2>
      <p class="newb__s">By year completed. All have homes available now.</p>
      <ul class="newb__l">${list.map((b) => {
        const src = b.pic || b.unit.photoSmall || b.unit.photo;
        const alt = b.pic ? buildingAlts(lang, { name: b.name, district: b.district }, [{ url: b.pic }])[0] : unitAlt(lang, { beds: b.unit.beds, area: b.unit.area, project: b.name, district: b.district });
        return `<li><a href="${esc(b.path)}"><span class="newb__ph" aria-hidden="true">${src ? `<img src="${esc(src)}" alt="${esc(alt)}" width="400" height="300" loading="lazy" decoding="async">` : ''}</span><span class="newb__b"><span class="newb__n">${esc(b.name)}</span> <span class="newb__m">${esc(b.district)} · Built ${b.year}</span> <span class="newb__p">from <b>${usd(b.min)}</b><small>/month</small></span> <span class="newb__c">${num(b.n, lang)} ${b.n === 1 ? 'home' : 'homes'} available</span></span></a></li>`;
      }).join('')}</ul>
    </section>`;
}
