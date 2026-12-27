// Bang gia theo so phong ngu (22/12/2026) - de khach so nhanh va de cong cu tim kiem / tro ly AI trich so lieu.
// La <table> HTML that do may chu in ra, tinh tu CHI MUC CAN DANG TRONG (cung nguon voi danh sach tren trang), khong goi API.
//  - Trang toa nha (buildingRows): moi dong 1 loai can -> so can, dien tich, khoang gia thap nhat - cao nhat. Tu 2 can moi hien.
//  - Trang quan / chu de / Ha Noi (areaRows): gia pho bien (trung vi, tron 50 USD nhu trang chu) + khoang giua (bo 10% re nhat va
//    10% dat nhat). Dong co duoi 5 can co gia: chi ghi gia thap nhat - cao nhat, khong ghi gia pho bien. Dien tich cung lay khoang giua
//    (nhom tu 5 can): so nhap lech trong Admin (vd 1 phong ngu 501 m²) khong keo dan khoang.
//  - Trang theo so phong ngu (da co dinh so phong): chia dong theo QUAN.
// Dien tich duoi 15 m² (nhap sai) khong tinh vao khoang dien tich (rangeArea, giong FAQ). So tien dong: src/fx.mjs, nam ngay duoi gia USD.
// Cac ham tinh la ham THUAN -> test/price-table.test.mjs.
import { esc, usd, rangeArea, roomsUnknown } from './util.mjs';
import { tFor } from './i18n.mjs';
import { num } from './page-parts.mjs';
import { vndText, fxDateText } from './fx.mjs';

export const MIN_TYPICAL = 5;
// 22/12/2026: id CO DINH cua bang gia theo ngon ngu -> bai viet, trang quan, tin nhan cua chuyen vien link thang toi duoc
// (.../vinhomes-metropolis-1#gia-thue). Khong doi cac id nay: da co link tro toi.
export const RENT_ID = { vi: 'gia-thue', en: 'rent', ja: 'yachin' };
export const rentId = (lang) => RENT_ID[lang] || RENT_ID.en;
/** id cua cac khoi tren trang toa nha / trang khu vuc: tieu de trong bai viet Admin khong duoc lay trung (structureArticle reserve). */
export const PAGE_IDS = [...Object.values(RENT_ID), 'homes', 'viewing'];
const priceOf = (u) => Number(u.price) || 0;
const topOf = (u) => Math.max(Number(u.priceTo) || 0, priceOf(u));
const span = (arr) => { const v = arr.filter((x) => x > 0); return v.length ? [Math.min(...v), Math.max(...v)] : null; };
/** Bo 10% thap nhat va 10% cao nhat cua day so da sap xep tang dan. */
const core = (sorted) => { const cut = Math.floor(sorted.length * 0.1); return sorted.slice(cut, sorted.length - cut); };
/** Trung vi (lay phan tu giua, giong trang chu) va lam tron 50 USD. */
export const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
export const round50 = (n) => Math.round(n / 50) * 50;

/**
 * So lieu cua 1 nhom can -> { n, priced, area:[lo,hi]|null, lo, hi, med, typical }.
 * typical = false (trang toa): lo-hi = gia thap nhat - cao nhat (tinh ca "gia den" cua can co khoang gia).
 * typical = true (trang khu vuc) va co tu MIN_TYPICAL can co gia: med = gia pho bien, lo-hi = khoang giua (bo 10% moi dau).
 */
export function groupStats(units, { typical = false } = {}) {
  const priced = units.filter(priceOf);
  const prices = priced.map(priceOf).sort((a, b) => a - b);
  const out = { n: units.length, priced: prices.length, area: span(units.map((u) => rangeArea(u.area))), lo: 0, hi: 0, med: 0, typical: false };
  if (!prices.length) return out;
  if (typical && prices.length >= MIN_TYPICAL) {
    const mid = core(prices);
    out.lo = mid[0]; out.hi = mid[mid.length - 1];
    out.med = Math.min(out.hi, Math.max(out.lo, round50(median(prices)))); // tron 50 nhung khong ra ngoai khoang giua
    out.typical = true;
    const areas = units.map((u) => rangeArea(u.area)).filter((a) => a > 0).sort((a, b) => a - b);
    if (areas.length >= MIN_TYPICAL) out.area = span(core(areas));
  } else {
    out.lo = prices[0]; out.hi = Math.max(...priced.map(topOf));
  }
  return out;
}
const groupBy = (units, keyOf) => { const m = new Map(); for (const u of units) { const k = keyOf(u); if (!m.has(k)) m.set(k, []); m.get(k).push(u); } return m; };
/** Dong theo so phong ngu (0 = studio), tu it den nhieu. Can chua ro so phong (roomsUnknown) khong co dong rieng; dong tong (groupStats) van tinh. */
export function bedRows(units, opt = {}) {
  return [...groupBy(units.filter((u) => !roomsUnknown(u)), (u) => Math.max(0, Number(u.beds) || 0))].sort((a, b) => a[0] - b[0]).map(([beds, list]) => ({ beds, ...groupStats(list, opt) }));
}
/** Dong theo quan (dslug), quan nhieu can truoc. nameOf(dslug, can dau tien) -> ten hien thi; hrefOf(dslug) -> link trang quan (tuy chon). */
export function districtRows(units, { nameOf, hrefOf = null, ...opt } = {}) {
  return [...groupBy(units.filter((u) => u.dslug), (u) => u.dslug)]
    .map(([dslug, list]) => ({ dslug, name: nameOf(dslug, list[0]), href: hrefOf ? hrefOf(dslug) : '', ...groupStats(list, opt) }))
    .filter((r) => r.name).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
}

/**
 * JSON-LD cho bang gia trang toa nha (22/12/2026): moi loai can co gia -> 1 AggregateOffer (thue theo thang, USD) voi itemOffered la
 * Apartment thuoc toa (containedInPlace -> @id cua ApartmentComplex). CUNG so lieu voi bang dang hien (rows = bedRows(units)):
 * lowPrice / highPrice = gia thap nhat / cao nhat, offerCount = so can co gia. Dong khong co can nao co gia -> bo. Khong co dong nao -> null.
 * Chi dung kieu schema.org thong dung (AggregateOffer, Apartment, UnitPriceSpecification, QuantitativeValue) - khong gan Product de
 * Google khong doi cac truong cua san pham ban le.
 * o: { name (ten toa), lang, url (URL tuyet doi cua trang), placeId (@id cua toa), sellerId (@id to chuc) }.
 */
export function rentOffersLd(rows, o) {
  const t = tFor(o.lang);
  const offers = (rows || []).filter((r) => r.lo > 0 && r.priced > 0).map((r) => {
    const hi = Math.max(r.hi, r.lo);
    const kind = r.beds ? t(`căn ${r.beds} phòng ngủ`, `${r.beds}-bedroom apartments`, `${r.beds}LDK`) : t('căn studio', 'studio apartments', 'スタジオ');
    return {
      '@type': 'AggregateOffer',
      name: t(`Giá thuê ${kind} tại ${o.name}`, `Rent for ${kind} at ${o.name}`, `${o.name} ${kind}の賃料`),
      url: `${o.url}#${rentId(o.lang)}`,
      lowPrice: r.lo, highPrice: hi, priceCurrency: 'USD', offerCount: r.priced,
      priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: r.lo, maxPrice: hi, priceCurrency: 'USD', unitText: 'MONTH' },
      businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut', availability: 'https://schema.org/InStock',
      ...(o.sellerId ? { seller: { '@id': o.sellerId } } : {}),
      itemOffered: {
        '@type': 'Apartment',
        name: t(`${kind[0].toUpperCase()}${kind.slice(1)} tại ${o.name}`, `${kind[0].toUpperCase()}${kind.slice(1)} at ${o.name}`, `${o.name}の${kind}`),
        ...(r.beds ? { numberOfBedrooms: r.beds } : {}),
        ...(r.area ? { floorSize: { '@type': 'QuantitativeValue', ...(r.area[0] === r.area[1] ? { value: r.area[0] } : { minValue: r.area[0], maxValue: r.area[1] }), unitCode: 'MTK' } } : {}),
        ...(o.placeId ? { containedInPlace: { '@id': o.placeId } } : {}),
      },
    };
  });
  return offers.length ? { '@context': 'https://schema.org', '@graph': offers } : null;
}

/** Ngay (gio Ha Noi) cua 1 moc thoi gian -> "22/12/2026" / "22 December 2026" / "2026年12月22日". */
export function dayText(lang, ts) {
  const d = new Date((Number(ts) || Date.now()) + 7 * 3600e3);
  return fxDateText(lang, `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`);
}
const bedName = (b, lang) => (b ? tFor(lang)(`${b} phòng ngủ`, `${b} bedroom${b > 1 ? 's' : ''}`, `${b}LDK`) : tFor(lang)('Studio', 'Studio', 'スタジオ'));
const areaText = (a) => (a ? `${a[0] === a[1] ? a[0] : `${a[0]}–${a[1]}`} m²` : '—');
/** O gia: gia USD (dam) + so tien dong quy doi ngay ben duoi (ca 3 ngon ngu). */
function money(lo, hi, lang) {
  if (!lo && !hi) return `<span class="ptable__na">${tFor(lang)('Liên hệ', 'On request', 'お問い合わせ')}</span>`;
  const u = hi > lo && lo ? `${usd(lo)} – ${usd(hi)}` : usd(lo || hi);
  const v = vndText(lo || hi, hi, lang);
  return `<span class="ptable__usd num">${u}</span>${v ? `<span class="ptable__vnd num">${v}</span>` : ''}`;
}

/**
 * HTML cua bang. o = { id, heading, rows, total (dong tong, tuy chon), by: 'beds' | 'district', typical, updated (ms), bedHref(beds) (tuy chon),
 *                     count (so can ghi o dong cap nhat khi khong co dong tong), hClass (lop cua H2), cls (lop them cua <section>), after (HTML chen cuoi khoi, vd dong chu thich ty gia) }
 */
export function priceTableHtml(lang, o) {
  const t = tFor(lang);
  const { rows, total = null, by = 'beds', typical = false } = o;
  if (!rows || rows.length < (by === 'beds' && !typical ? 1 : 2)) return '';
  const H = {
    key: by === 'district' ? t('Quận', 'District', 'エリア') : t('Loại căn', 'Layout', '間取り'),
    n: t('Số căn', 'Homes', '空室数'),
    area: t('Diện tích', 'Size', '面積'),
    rent: t('Giá thuê / tháng', 'Rent per month', '月額賃料'),
    med: t('Giá phổ biến / tháng', 'Typical rent per month', '月額賃料の中央値'),
    range: t('Khoảng giá', 'Usual range', '主な価格帯'),
  };
  const cell = (label, html, cls = '') => `<td data-l="${esc(label)}"${cls ? ` class="${cls}"` : ''}>${html}</td>`;
  const tr = (r, head, isTotal = false) => `<tr${isTotal ? ' class="ptable__total"' : ''}><th scope="row">${head}</th>${cell(H.n, `<span class="num">${num(r.n, lang)}</span>`)}${cell(H.area, areaText(r.area))}${
    typical
      ? cell(H.med, r.typical ? money(r.med, 0, lang) : '<span class="ptable__na">—</span>', 'ptable__m') + cell(H.range, money(r.lo, r.hi, lang), 'ptable__m')
      : cell(H.rent, money(r.lo, r.hi, lang), 'ptable__m')}</tr>`;
  const head = (r) => {
    if (by === 'district') return r.href ? `<a href="${esc(r.href)}">${esc(r.name)}</a>` : esc(r.name);
    const href = o.bedHref ? o.bedHref(r.beds) : '';
    return href ? `<a href="${esc(href)}">${bedName(r.beds, lang)}</a>` : bedName(r.beds, lang);
  };
  const totalN = total ? total.n : o.count || rows.reduce((s, r) => s + r.n, 0);
  const when = dayText(lang, o.updated);
  const foot = typical
    ? t(`Giá phổ biến là mức giữa của giá thuê theo tháng. Khoảng giá và diện tích đã bỏ 10% thấp nhất và 10% cao nhất; dòng có dưới ${MIN_TYPICAL} căn ghi đủ từ thấp nhất đến cao nhất. Cập nhật ${when} theo ${num(totalN, lang)} căn đang cho thuê.`,
      `Typical rent is the middle monthly rent. The usual range and the sizes leave out the lowest 10% and the highest 10%; rows with fewer than ${MIN_TYPICAL} homes show the full range. Updated ${when}, from ${num(totalN, lang)} homes for rent now.`,
      `中央値は月額賃料の真ん中の値です。主な価格帯と面積は、低い方から10%と高い方から10%を除いた範囲でございます。${MIN_TYPICAL}室未満の行は、最低〜最高をそのまま表示しております。${when}更新（募集中の${num(totalN, lang)}室をもとにしております）。`)
    : t(`Cập nhật ${when} theo ${num(totalN, lang)} căn đang trống.`, `Updated ${when}, from the ${num(totalN, lang)} homes available now.`, `${when}更新（現在募集中の${num(totalN, lang)}室をもとにしております）。`);
  return `<section class="ptab${o.cls ? ' ' + o.cls : ''}" id="${o.id}" aria-labelledby="${o.id}-h">
  <h2 id="${o.id}-h" class="${o.hClass || 'dsec__h'}">${esc(o.heading)}</h2>
  <div class="ptab__box"><table class="ptable${typical ? ' ptable--typical' : ''}">
    <thead><tr><th scope="col">${H.key}</th><th scope="col">${H.n}</th><th scope="col">${H.area}</th>${typical ? `<th scope="col">${H.med}</th><th scope="col">${H.range}</th>` : `<th scope="col">${H.rent}</th>`}</tr></thead>
    <tbody>${rows.map((r) => tr(r, head(r))).join('')}</tbody>
    ${total ? `<tfoot>${tr(total, t('Tất cả', 'All homes', '全体'), true)}</tfoot>` : ''}
  </table></div>
  <p class="ptab__foot">${esc(foot)}</p>
  ${o.after || ''}
</section>`;
}
