// Khoi "Toa nha gan day" cuoi trang toa (viec 70A, 28/12/2026, Loi duyet ban ve): toi da 6 toa dang co can trong trong 1,5 km, gan nhat truoc; it hon 2 toa thi noi toi 3 km,
// van khong du 2 toa thi khong co khoi. So lieu lay tu chi muc can, khong goi API them. Link co san trong HTML (moi ngon ngu dan sang trang cung ngon ngu), chi anh la tai cham.
// Khong hien va khong dan toi: chinh toa dang xem, toa dang noindex, 9 toa doi chung (toi het 20/01/2027); trang cua 9 toa do cung khong co khoi.
// Anh hong thi con o nen tron (public/js/detail.js).
import { esc, usd, fmtDist } from './util.mjs';
import { tFor } from './i18n.mjs';
import { num } from './page-parts.mjs';
import { index, projectPath, districtName } from './apt-index.mjs';
import { projectNoindex } from './project-robots.mjs';
import { isResting } from './resting.mjs';
import { buildingsNear } from './place-parts.mjs';
import { latinName } from './seo-auto.mjs';
import { unitAlt } from './image-alt.mjs';

const RINGS = [1.5, 3], MIN = 2, MAX = 6;

/** -> { km, list } (list: xem buildingsNear), null = khong du toa de hien khoi. */
export function nearbyBuildings(lang, { id, lat, lng }, items = index()?.items) {
  if (isResting(id)) return null;
  const href = (u) => (u.pid === Number(id) || isResting(u.pid) || projectNoindex(lang, u.pid) === true ? '' : projectPath(u, lang));
  for (const km of RINGS) { const list = buildingsNear(items, lat, lng, href, { km, max: MAX }); if (list.length >= MIN) return { km, list }; }
  return null;
}

export function nearbyBuildingsHtml(lang, m) {
  const r = nearbyBuildings(lang, m);
  if (!r) return '';
  const t = tFor(lang), km = r.km.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US');
  return `<section class="dsec nearb" aria-labelledby="s-nearb"><h2 id="s-nearb" class="dsec__h">${t('Tòa nhà gần đây còn căn trống', 'Nearby buildings with homes available', '空室のある近隣の建物')}</h2>
        <ul class="nearb__l">${r.list.map((b) => {
          const from = b.max > b.min, p = b.min ? `${from && lang !== 'ja' ? t('từ ', 'from ', '') : ''}${usd(b.min)}${from && lang === 'ja' ? '〜' : ''}<small>${t('/tháng', '/month', '/月')}</small>` : t('Liên hệ báo giá', 'Price on request', '賃料はお問い合わせください');
          const alt = unitAlt(lang, { beds: b.beds, area: b.area, project: b.project, district: districtName(b.dslug, lang, b.dname) });
          return `<li><span class="nearb__ph" aria-hidden="true">${b.photo ? `<img src="${esc(b.photo)}" alt="${esc(alt)}" width="96" height="72" loading="lazy" decoding="async">` : ''}</span>
          <div class="nearb__x"><a class="nearb__t" href="${esc(b.href)}">${esc(latinName(b.project, lang))}</a>
          <span class="nearb__s num">${fmtDist(Math.max(b.km, 0.01), lang)} · ${t(`${num(b.n, lang)} căn trống`, `${num(b.n, lang)} ${b.n === 1 ? 'home' : 'homes'} available`, `空室${num(b.n, lang)}件`)}</span>
          <span class="nearb__p num">${p}</span></div></li>`;
        }).join('')}</ul>
        <p class="near__note">${t(`Các tòa trong vòng ${km} km, tính theo đường chim bay.`, `Buildings within ${km} km, measured in a straight line.`, `${km}km以内の建物です。距離は直線距離で表示しております。`)}</p></section>`;
}
