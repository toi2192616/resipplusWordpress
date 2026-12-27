// Khoi "can dang trong o khu nay" trong bai blog (viec 49, 26/12/2026): 3 can that + link xem ca khu + dong lien he.
// Bai thuoc khu nao: data/blog-homes.json (ghi san, dung chung ba ngon ngu; doan theo link trong bai thi moi ngon ngu ra mot khu khac nhau).
// 27/12/2026 (viec 50): them hai kieu khu, province = ca Ha Noi va type = trang loai can. Can o rai rac nen dong ten toa ghi them quan.
// Can lay tu chi muc trong bo nho, KHONG goi them API. Khong hien so phong, ma can, tang, ten chu nha.
// HAI VI TRI: 'a' = trong bai, sau muc dau tien co tu 2 link sang trang toa nha (bai khong co muc nhu vay -> cuoi bai); 'b' = cuoi bai.
// LIVE = vi tri tren web that: Loi chon 'a' (26/12/2026); '' = tat ca khoi. Tren may local (khong phai production, dia chi localhost) doi chieu
// bang ?khoi=a / ?khoi=b / ?khoi=0 (khong khoi).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, usdRange } from './util.mjs';
import { tFor, paths } from './i18n.mjs';
import { index, inScope, aptPath, districtName } from './apt-index.mjs';
import { areaPage } from './area-links.mjs';
import { icon, bedsText, bedsShort, num, perMonth } from './page-parts.mjs';
import { chatIcon, fmtTel, LINE_URL } from './concierge.mjs';
import { districtHref } from './detail-parts.mjs';
import { latinName } from './seo-auto.mjs';
import { unitAlt } from './image-alt.mjs';
import { vndHtml, fxDateText } from './fx.mjs';

export const LIVE = 'a';
export const SHOW = 3;

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'blog-homes.json');
let table = null;
export function readTable(file = FILE) {
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); return { posts: j.posts || {}, rest: j.rest || null }; } catch (e) { console.warn('[blog-homes]', e.message); return { posts: {}, rest: null }; }
}
const conf = () => (table ??= readTable());
const lowDistrict = (s) => s.replace(/^(Quận|Huyện|Thị xã)\b/, (x) => x.toLowerCase());
const hanoiDay = (ms) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

/** Vi tri khoi cho luot xem nay: 'a' | 'b' | ''. Tham so ?khoi= chi co tac dung tren may local. */
export function blockPlace(req, url, { prod = process.env.NODE_ENV === 'production', live = LIVE } = {}) {
  const local = !prod && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(String(req?.headers?.host || ''));
  const want = local ? url?.searchParams?.get('khoi') : null;
  return want === 'a' || want === 'b' ? want : want === '0' ? '' : live;
}

const TOWER = /href="\/(?:vi|en|ja)\/[^/"]+\/ha-noi\/[^/"]+\/[^"/]*-(\d+)"/g;
/** Ma cac toa nha bai co dan link toi. */
export const linkedTowers = (html) => new Set([...String(html || '').matchAll(TOWER)].map((m) => Number(m[1])));
/** Cho chen cua cach A: cuoi muc (tieu de cap cao nhat) dau tien co tu 2 link sang trang toa nha. -1 = khong co. */
export function sectionEnd(html) {
  const s = String(html || ''), heads = [...s.matchAll(/<h([1-6])\b/gi)];
  if (!heads.length) return -1;
  const top = Math.min(...heads.map((m) => Number(m[1]))), at = heads.filter((m) => Number(m[1]) === top).map((m) => m.index);
  for (let i = 0; i < at.length; i++) { const end = at[i + 1] ?? s.length; if (linkedTowers(s.slice(at[i], end)).size >= 2) return end; }
  return -1;
}

/**
 * 3 can: mot can 1 phong ngu, mot can 2, mot can 3 (thieu loai nao thi bu can moi nhat con lai), moi toa mot can, co anh va gia.
 * Uu tien toa co link trong bai (linked), roi toi can moi dang (order). skip: toa khong lay. Khong du 3 -> [].
 */
export function pickHomes(items, { linked = new Set(), skip = [] } = {}) {
  const no = new Set(skip), ok = items.filter((x) => x.photo && x.price > 0 && x.area > 0 && !no.has(x.pid)).sort((a, b) => a.order - b.order);
  const out = [], used = new Set(), take = (x) => { if (x) { out.push(x); used.add(x.pid); } };
  for (const n of [1, 2, 3]) { const free = ok.filter((x) => x.beds === n && !used.has(x.pid)); take(free.find((x) => linked.has(x.pid)) || free[0]); }
  while (out.length < SHOW) { const x = ok.find((y) => !used.has(y.pid)); if (!x) return []; take(x); }
  return out.sort((a, b) => a.beds - b.beds);
}
/** Toa tam khong lay can hom nay (het ngay until gio Ha Noi thi thoi). */
export const restingTowers = (rest, now = Date.now()) => (rest?.until && hanoiDay(now) <= rest.until ? rest.pids || [] : []);

/**
 * Khu cua bai -> { scope, href, title, all(so can) } theo ngon ngu, hoac null (bai khong co trong bang, trang khu khong nen dan toi).
 * wide: ca Ha Noi / loai can - dem ca can chua ghi quan, de so khop voi trang duoc dan toi.
 */
function placeOf(lang, id, nav) {
  const t = tFor(lang), row = conf().posts[id];
  if (!row) return null;
  const local = (scope, href, where) => ({ scope, href, title: t(`Căn đang trống ${where}`, `Homes available now ${where}`, `${where}の空室`), all: (n) => t(`Xem cả ${n} căn ${where}`, `See all ${n} homes ${where}`, `このエリアの空室をすべて見る（${n}件）`) });
  if (row.province) return { ...local({}, paths(lang).province(row.province), t('ở Hà Nội', 'in Hanoi', 'ハノイ')), all: (n) => t(`Xem cả ${n} căn ở Hà\u00a0Nội`, `See all ${n} homes in Hanoi`, `ハノイの空室をすべて見る（${n}件）`), wide: true };
  if (row.type) {
    const a = areaPage(lang, row.type);
    if (!a) return null;
    // Nhan san co: "Căn hộ dịch vụ ở Hà Nội"; "Serviced apartments in Hanoi"; "ハノイのサービスアパート" (trang chung cu co "賃貸" o cuoi).
    const vi = a.label.replace(/ ở Hà Nội$/, ''), en = a.label.replace(/ in Hanoi$/, ''), ja = a.label.replace(/賃貸$/, ''), low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
    return { scope: a.scope, href: a.href, wide: true, title: t(`${vi} đang trống ở Hà Nội`, `${en} available now in Hanoi`, `${ja}の空室`), all: (n) => t(`Xem cả ${n} ${low(vi)} ở Hà\u00a0Nội`, `See all ${n} ${low(en)} in Hanoi`, `${ja}の空室をすべて見る（${n}件）`) };
  }
  if (row.area) {
    const a = areaPage(lang, row.area);
    if (!a) return null;
    // Nhan san co: "Căn hộ khu Đào Tấn…" / "Căn hộ gần Phố người Nhật"; "Apartments in / near …"; "…エリアの賃貸".
    const vi = a.label.replace(/^Căn hộ /, ''), en = a.label.replace(/^Apartments /, ''), ja = a.label.replace(/の賃貸$/, '');
    return local(a.scope, a.href, t(/^gần /.test(vi) ? vi : `ở ${vi}`, en, ja));
  }
  const href = districtHref(lang, nav, row.district), name = districtName(row.district, lang);
  if (!name || href.includes('?')) return null;
  return local({ districts: new Set([row.district]) }, href, t(`ở ${lowDistrict(name)}`, `in ${name}`, name));
}

// Chu Nhat khong co dau cach: chia cum de dien thoai xuong dong dung cho.
const cum = (...parts) => parts.map((x) => `<span class="bhome__w">${esc(x)}</span>`).join('');

/** HTML cua khoi, '' khi bai khong co khu, chua co chi muc hoac khu khong du 3 can. end: khoi o cuoi bai (rong het trang). */
export function blogHomesHtml(lang, { id, content, nav, phone, end = false, now = Date.now() }) {
  const ix = index(), place = ix?.items?.length ? placeOf(lang, id, nav) : null;
  if (!place) return '';
  const t = tFor(lang), all = inScope(ix.items, place.scope), mine = all.filter((x) => x.dslug), N = num(place.wide ? all.length : mine.length, lang);
  const homes = pickHomes(mine, { linked: linkedTowers(content), skip: restingTowers(conf().rest, now) });
  if (!homes.length) return '';
  const day = fxDateText(lang, hanoiDay(ix.built));
  const title = lang === 'ja' ? cum(...place.title.split(/(?<=・)/)) : esc(place.title);
  const note = lang === 'ja' ? cum(`掲載中の${N}室より、`, `${SHOW}室をご紹介いたします。`, `（${day}現在）`) : esc(t(`${SHOW} trong ${N} căn đang đăng, tính đến ${day}.`, `${SHOW} of the ${N} homes we have listed as of ${day}.`, ''));
  const ask = lang === 'ja' ? cum('気になるお部屋の内見や', 'ご希望の条件は、', '日本語でご相談いただけます。') : esc(t(place.wide ? 'Bạn muốn xem một trong ba căn này, hay cần căn khác?' : 'Bạn muốn xem một căn ở đây, hay cần căn khác?', 'Want to view one of these, or need something different?', ''));
  // id rieng cua tung nut: thong ke luot bam (GA4 ghi link_id) phan biet voi o lien he ben phai, khong can them JS.
  const main = lang === 'ja' ? `<a class="btn btn--gold" id="bh-line" href="${LINE_URL}" target="_blank" rel="noopener">${chatIcon.line}LINEでお問い合わせ</a>`
    : `<a class="btn btn--gold" id="bh-contact" href="${esc(paths(lang).contact)}">${t('Hỏi về căn hộ', 'Ask about a home', '')}</a>`;
  return `<section class="bhome bhome--${end ? 'end' : 'in'}" aria-labelledby="bh-h">
  <p class="bhome__h" id="bh-h">${title}</p>
  <p class="bhome__s">${note}</p>
  <ul class="bhome__l">${homes.map((x) => { const at = districtName(x.dslug, lang, x.dname), where = !place.wide || !at ? '' : `${lang === 'ja' ? '' : ', '}<span class="bhome__w">${esc(t(lowDistrict(at), at, `（${at}）`))}</span>`, more = vndHtml(x.price, x.priceTo, lang, { short: true, cls: 'bhome__v' });
    return `<li><a href="${esc(aptPath(x, lang))}"><span class="bhome__ph" aria-hidden="true"><img src="${esc(x.photoSmall || x.photo)}" alt="${esc(unitAlt(lang, { beds: x.beds, area: x.area, project: x.project, district: districtName(x.dslug, lang, x.dname) }))}" width="400" height="300" loading="lazy" decoding="async"></span><span class="bhome__b"><span class="bhome__t">${[(lang === 'ja' ? bedsShort : bedsText)(x.beds, lang, x.area), `${num(x.area, lang)} m²`].filter(Boolean).join(' · ')}</span><span class="bhome__p">${usdRange(x.price, x.priceTo)}<small>${perMonth(lang)}</small></span>${more}<span class="bhome__m">${esc(latinName(x.project, lang))}${where}</span></span></a></li>`; }).join('')}</ul>
  <p class="bhome__all"><a href="${esc(place.href)}">${esc(place.all(N))}&nbsp;${icon.arrow}</a></p>
  <div class="bhome__c"><p>${ask}</p><div class="bhome__cb">${main}<a class="bhome__tel" id="bh-tel" href="tel:${esc(phone.tel)}">${icon.phone}<span><small>${esc(phone.label || t('Điện thoại', 'Phone', 'お電話'))}</small>${esc(fmtTel(phone.num))}</span></a></div></div>
</section>`;
}
