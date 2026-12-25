// Phan hien thi cua trang tim can: thanh loc, ket qua theo toa nha (moi toa toi da 3 can khop loc), tom tat.
// Dung chung cho SSR (src/pages/finder.mjs) va /api/finder (JS thay noi dung khong tai lai trang).
import { esc, usd, usdRange } from './util.mjs';
import { tFor, paths } from './i18n.mjs';
import { BUDGETS, budgetKey, filterQs, PER_PAGE } from './finder-query.mjs';
import { allDistricts, districtName } from './apt-index.mjs';
import { icon, num, bedsShort, floorText, perMonth, pagination, typeText } from './page-parts.mjs';
import { vndHtml } from './fx.mjs';
import { searchBox } from './search.mjs';
import { unitAlt } from './image-alt.mjs';

export const budgetLabel = (key, lang) => {
  const t = tFor(lang);
  if (!key) return t('Mọi ngân sách', 'Any budget', 'ご予算指定なし');
  const [a, b] = key.split('-').map(Number);
  if (!a) return t(`Dưới ${usd(b)}`, `Under ${usd(b)}`, `${usd(b)}未満`);
  if (!b) return t(`Từ ${usd(a)}`, `${usd(a)} and up`, `${usd(a)}以上`);
  return `${usd(a)} – ${usd(b)}`;
};

/** Thanh loc (form GET: chay duoc khi tat JS). scope: { lockDistrict } khi trang khu vuc da gioi han quan. */
export function filtersHtml(lang, f, { action, districtCounts = null, lockDistrict = '', districtHref = null } = {}) {
  const t = tFor(lang);
  const ds = allDistricts().filter((d) => !districtCounts || districtCounts.get(d.slug));
  const bk = budgetKey(f);
  const seg = (name, val, label, cur) => `<label class="seg__o"><input type="radio" name="${name}" value="${val}"${String(cur) === String(val) ? ' checked' : ''}><span>${label}</span></label>`;
  const dOpt = (d) => `<option value="${esc(d.slug)}"${(lockDistrict || f.district) === d.slug ? ' selected' : ''}${districtHref ? ` data-href="${esc(districtHref(d.slug))}"` : ''}>${esc(districtName(d.slug, lang))}${districtCounts ? ` (${num(districtCounts.get(d.slug), lang)})` : ''}</option>`;
  return `<form class="filters" action="${esc(action)}" method="get" data-filters>
  ${searchBox(lang)}
  <div class="filters__row">
    <div class="field field--sel"><label for="f-district">${t('Khu vực', 'Area', 'エリア')}</label>
      <select id="f-district" name="district"${districtHref ? ' data-nav' : ''}>
        <option value=""${districtHref ? ` data-href="${esc(districtHref(''))}"` : ''}>${t('Toàn Hà Nội', 'All of Hanoi', 'ハノイ全域')}</option>
        ${ds.map(dOpt).join('')}
      </select></div>
    <div class="field field--sel"><label for="f-budget">${t('Ngân sách / tháng', 'Budget / month', 'ご予算（月額）')}</label>
      <select id="f-budget" name="budget">${BUDGETS.map(([k]) => `<option value="${k}"${k === bk ? ' selected' : ''}>${esc(budgetLabel(k, lang))}</option>`).join('')}</select></div>
  </div>
  <div class="filters__row filters__row--end">
  <fieldset class="seg"><legend>${t('Phòng ngủ', 'Bedrooms', '寝室数')}</legend>
    ${seg('bedroom_qty', '', t('Tất cả', 'Any', '指定なし'), f.beds || '')}${[1, 2, 3].map((n) => seg('bedroom_qty', n, String(n), f.beds)).join('')}${seg('bedroom_qty', 4, '4+', f.beds)}
  </fieldset>
    <div class="field field--sel"><label for="f-type">${t('Loại', 'Type', 'タイプ')}</label>
      <select id="f-type" name="apartment_type">
        <option value="">${t('Tất cả', 'All types', 'すべて')}</option>
        <option value="1"${f.type === 1 ? ' selected' : ''}>${t('Căn hộ dịch vụ', 'Serviced apartment', 'サービスアパート')}</option>
        <option value="2"${f.type === 2 ? ' selected' : ''}>${t('Chung cư', 'Condominium', 'コンドミニアム')}</option>
      </select></div>
    <!-- 4/12: o Sap xep da bo (luon gia cao -> thap, xem parseQuery). Phong ngu + Loai len chung hang 2. -->
    <button class="btn btn--gold filters__go" type="submit">${t('Xem kết quả', 'Show results', '検索する')}</button>
  </div>
</form>`;
}

/** "689 can · 123 toa" */
export function summaryText(lang, f, r) {
  const t = tFor(lang);
  if (!r.total) return t('Không có căn nào khớp bộ lọc', 'No residences match these filters', '条件に合う物件はございません');
  const res = `${num(r.total, lang)} residence${r.total === 1 ? '' : 's'}`; // "1 residence", khong phai "1 residences"
  if (r.source === 'api') return t(`${num(r.total, lang)} căn hộ`, res, `${num(r.total, lang)}件の物件`);
  return t(`${num(r.total, lang)} căn trong ${num(r.buildings, lang)} tòa nhà`, `${res} in ${num(r.buildings, lang)} building${r.buildings === 1 ? '' : 's'}`, `${num(r.buildings, lang)}棟・${num(r.total, lang)}件の物件`);
}

// Cac loai phong dang trong cua toa (so phong ngu x so can), nam sat day anh - lap khoang trong duoi danh sach can.
function roomsHtml(lang, g) {
  const t = tFor(lang);
  if (!g.rooms || !g.rooms.length) return '';
  const k = (g.type ? typeText(g.type, lang) + ' · ' : '') + t('Loại phòng còn trống', 'Layouts available', '空室の間取り');
  const chip = (r) => {
    const full = bedsShort(r.beds, lang) + ': ' + t(`${r.n} căn`, r.n === 1 ? '1 home' : `${r.n} homes`, `${r.n}件`);
    return `<span class="room" title="${esc(full)}">${bedsShort(r.beds, lang)}<small>×${r.n}</small></span>`;
  };
  return `<p class="plate__rooms"><span class="plate__rooms-k">${esc(k)}</span>${g.rooms.map(chip).join('')}</p>`;
}

// o.h: cap tieu de ten toa (trang "Du an cua chung toi" dung h3 duoi mot H2); o.lazy: anh tai cham (the nam duoi man hinh dau).
// u.pp: can do Property Plus van hanh (dich vu Include du) -> nhan "PP".
// Anh the = anh cua mot can: can dau tien cua toa, hoac can co so phong ngu g.photoBeds (viec 47).
export function plate(lang, g, i, o = {}) {
  const h = o.h || 'h2';
  const t = tFor(lang);
  const more = g.n - g.units.length;
  const range = g.min && g.max && g.max !== g.min ? `${usd(g.min)} – ${usd(g.max)}` : usd(g.min || g.max);
  return `<li class="plate" data-pid="${g.pid}" id="b-${g.pid}">
  <a class="plate__ph" href="${esc(g.path)}" tabindex="-1" aria-hidden="true"><img src="${esc(g.photoSmall || g.photo)}" alt="${esc(unitAlt(lang, { beds: g.photoBeds ?? g.units[0]?.beds, project: g.project, district: g.district }))}" width="400" height="300" ${i < 2 && !o.lazy ? 'fetchpriority="high"' : `loading="lazy"${i < 4 && !o.lazy ? ' data-keep' : ''}`} decoding="async"></a>
  <div class="plate__body">
    <${h} class="plate__name"><a href="${esc(g.path)}">${esc(g.project)}</a></${h}>
    <p class="plate__meta">${esc(g.district)} · <span class="plate__range">${range}<small>${perMonth(lang)}</small></span>${vndHtml(g.min || g.max, g.max, lang, { cls: 'plate__vnd' })}</p>
    <ul class="plate__units">${g.units.map((u) => `<li><a href="${esc(u.path)}"><span class="u__spec">${u.pp ? '<span class="u__pp">PP</span>' : ''}${bedsShort(u.beds, lang)} · ${num(u.area, lang)} m²${u.floor ? ' · ' + floorText(u.floor, lang) : ''}</span><span class="u__price">${usdRange(u.price, u.priceTo)}${vndHtml(u.price, u.priceTo, lang, { short: true, cls: 'u__vnd' })}</span></a></li>`).join('')}</ul>
    ${more > 0 ? `<a class="plate__more" href="${esc(g.path)}">${t(`Thêm ${more} căn trong tòa này`, `${more} more in this building`, `この建物の他の物件 ${more}件`)} ${icon.arrow}</a>` : ''}
    ${roomsHtml(lang, g)}
  </div>
</li>`;
}

/**
 * Mo ta meta cua trang phan trang /page/N (23/12/2026, site-audit D010). Truoc day la "Trang N: " + mo ta trang 1; trang khong co mo ta rieng
 * roi ve cau chung cua ca Ha Noi nen trung nhau giua cac trang khu vuc. Nay lay TEN cua chinh trang do + so trang + so can / so toa.
 */
export function pageDescription(lang, { name, page, pages, total, buildings }) {
  return tFor(lang)(
    `${name}, trang ${page}/${pages}: ${num(total, lang)} căn đang cho thuê trong ${num(buildings, lang)} tòa nhà, có giá, ảnh thật và bản đồ.`,
    `${name}, page ${page} of ${pages}: ${num(total, lang)} homes for rent in ${num(buildings, lang)} buildings, with real prices, photos and a map.`,
    `${name}（${page}/${pages}ページ目）：${num(buildings, lang)}棟・${num(total, lang)}件の賃貸物件を、実際の賃料・写真・地図とあわせてご覧いただけます。`);
}

/** Ket qua + phan trang. base: duong dan trang (de tao link trang N). scoped: trang khu vuc / loai can (danh sach da gioi han san). */
export function resultsHtml(lang, f, r, base, scoped = false) {
  const t = tFor(lang);
  if (!r.groups.length) {
    // Bo loc cua khach chi thu hep pham vi trang -> khong khop thi moi tim tiep voi dung bo loc do tren ca Ha Noi.
    const wide = scoped ? filterQs(f) : '';
    return `<div class="empty"><p>${t('Không có căn nào khớp. Thử nới ngân sách hoặc bỏ bớt bộ lọc.', 'Nothing matches yet. Try a wider budget or fewer filters.', '条件に合う物件がございません。ご予算や条件を広げてお試しください。')}</p><a class="btn btn--line" href="${esc(base)}">${t('Xóa bộ lọc', 'Clear filters', '条件をクリア')}</a>${wide ? ` <a class="btn btn--line" href="${esc(paths(lang).list + wide)}" rel="nofollow">${t('Tìm trên toàn Hà Nội', 'Search all of Hanoi', 'ハノイ全域で探す')}</a>` : ''}</div>`;
  }
  const qs = filterQs(f);
  const hrefFor = (n) => esc(n === 1 ? base + qs : `${base}/page/${n}${qs}`);
  return `<ol class="plates" start="${(r.page - 1) * PER_PAGE + 1}">${r.groups.map((g, i) => plate(lang, g, i)).join('')}</ol>
${pagination({ lang, page: r.page, pages: r.pages, hrefFor })}`;
}

/** So can theo quan (cho nhan trong o chon quan) - tinh tren chi muc voi bo loc hien tai tru quan. */
export function districtCountsOf(items) {
  const m = new Map();
  for (const x of items) m.set(x.dslug, (m.get(x.dslug) || 0) + 1);
  return m;
}

export { paths };
