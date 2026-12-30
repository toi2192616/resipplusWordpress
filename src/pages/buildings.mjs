// Danh sach toa nha: /{lang}/buildings. Moi toa dang co can trong (chi muc can), nhom theo quan, so can + gia tu.
// Chua co chi muc -> data/building-directory.json (anh chup tu theme WP). Title/description/H1 nhu site goc, so toa lay that; rieng title/description ban Anh doi 29/12/2026 (viec 81).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, usd } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, crumbsHtml } from '../seo.mjs';
import { index, districtName, projectPath } from '../apt-index.mjs';
import { icon, num } from '../page-parts.mjs';
import { latinName } from '../seo-auto.mjs';
import { postsReady, postById } from '../post-list.mjs';
import { newestHtml } from '../new-buildings.mjs';
import { searchBox, cleanQuery, lookup, rowHtml, areaHtml, noneHtml, matchText } from '../search.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'building-directory.json');
let dirCache = null;
const directory = () => { if (!dirCache) { try { dirCache = JSON.parse(fs.readFileSync(DIR, 'utf8')); } catch { dirCache = {}; } } return dirCache; };

// 22/12/2026 (site-audit G001/G002: /en|ja/buildings con ~130 ky tu tieng Viet): chi muc can luu ten toa tieng Viet ("11A /88 Từ Hoa Apt").
// Quy tac ten rieng (Loi 22/12): trang EN/JA viet ten Viet KHONG DAU ("Tu Hoa"), giong title trang toa EN va H1 trang JA. O tim kiem
// (pages.js) bo dau khi so nen go co dau hay khong dau deu tim duoc.
// 25/12/2026 (viec 46): dung chung latinName - ham rieng truoc day tach dau cua chu Nhat (ガ -> カ + dau) khi chua co chi muc.

function groups(lang) {
  const s = index();
  if (s) {
    const by = new Map();
    for (const x of s.items) {
      if (!x.dslug) continue;
      let b = by.get(x.pid);
      if (!b) by.set(x.pid, (b = { pid: x.pid, unit: x, name: latinName(x.project, lang), dslug: x.dslug, dname: x.dname, n: 0, min: 0, path: projectPath(x, lang) }));
      if (!b.unit.photo && x.photo) b.unit = x;
      b.n++; if (x.price && (!b.min || x.price < b.min)) b.min = x.price;
    }
    const d = new Map();
    for (const b of by.values()) { if (!d.has(b.dslug)) d.set(b.dslug, { name: districtName(b.dslug, lang, b.dname), slug: b.dslug, list: [] }); d.get(b.dslug).list.push(b); }
    return [...d.values()].map((g) => ({ ...g, list: g.list.sort((a, b) => a.name.localeCompare(b.name, 'en')) })).sort((a, b) => b.list.length - a.list.length);
  }
  const rows = directory()[lang] || [];
  const d = new Map();
  for (const [, name, dist, p] of rows) { if (!d.has(dist)) d.set(dist, { name: dist, slug: dist, list: [] }); d.get(dist).list.push({ name: latinName(name, lang), n: 0, min: 0, path: `/${lang}/${String(p).replace(/^\/+/, '')}` }); }
  return [...d.values()].sort((a, b) => b.list.length - a.list.length);
}

/** Dong dan sang bai ve can ho moi ban giao (viec 34, 24/12/2026). Bai khong mo duoc hoac chua doc duoc danh sach bai -> ''. */
const NEW_POST = 236;
function newLine(lang) {
  const x = postById(lang, NEW_POST);
  if (!x) return '';
  const [a, b, c] = { vi: ['Bạn tìm nhà mới xây? Xem ', 'căn hộ mới bàn giao ở Hà Nội', ', xếp theo năm hoàn thành.'], en: ['Looking for a new building? See ', 'new apartments for rent in Hanoi', ', sorted by completion date.'],
    ja: ['新しい建物をお探しの方は、完成年順の', 'ハノイの新しい賃貸物件', 'をご覧ください。'] }[lang];
  return `<p class="phead__more">${a}<a href="${esc(x.href)}">${b}</a>${c}</p>`;
}

/** Trang ket qua /buildings?q= (viec 36, 24/12/2026): moi toa khop ten hoac dia chi. noindex, follow; canonical ve trang danh sach khong co q. */
async function results({ lang, q, total, crumbs }) {
  const t = tFor(lang), p = paths(lang);
  const { rows, toks, kinds, areas, top } = await lookup(lang, q);
  const areaRows = areas.map((a) => `<li>${areaHtml(lang, a)}</li>`).join(''), list = rows.map((r) => `<li>${rowHtml(lang, r, toks)}</li>`).join('');
  const quoted = lang === 'ja' ? `「${q}」` : `“${q}”`;
  const head = rows.length ? (lang === 'ja' ? `${quoted}に${matchText(lang, rows.length)}` : `${matchText(lang, rows.length)} ${quoted}`)
    : areas.length && !kinds.length ? t(`Khu vực khớp ${quoted}`, `Areas matching ${quoted}`, `${quoted}に該当するエリア`) : t(`Kết quả cho ${quoted}`, `Results for ${quoted}`, `${quoted}の検索結果`);
  const body = `<div class="paper ppage">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <h1 class="phead__h1">${t('Danh sách tòa nhà, chung cư cho thuê tại Hà Nội', 'Apartment Buildings for Rent in Hanoi', 'ハノイの賃貸アパート・マンション建物一覧')}</h1>
    </header>
    <form class="bdir__tools" action="${esc(p.buildings)}" method="get">${searchBox(lang, { q, cls: 'bdir__q' })}</form>
    <section class="rs" aria-labelledby="rs-h">
      <h2 class="rs__h" id="rs-h">${esc(head)}</h2>
      ${list || areaRows ? `<ul class="rs__l">${top ? areaRows + list : list + areaRows}</ul>` : noneHtml(lang, q)}
      <p class="rs__m"><a href="${esc(p.buildings)}">${t(`Xem tất cả ${num(total, lang)} tòa nhà theo quận`, `See all ${num(total, lang)} buildings by district`, `エリア別に全${num(total, lang)}棟を見る`)}</a></p>
    </section>
  </div>
</div>`;
  const qs = `?q=${encodeURIComponent(q)}`;
  return { html: await layout({
    lang, title: `${head} | Property Plus`,
    desc: t('Kết quả tìm tòa nhà theo tên hoặc địa chỉ.', 'Buildings found by name or address.', '建物名・住所での検索結果です。'),
    canonical: p.buildings, robots: ROBOTS_NOINDEX, hreflang: false, alts: { vi: paths('vi').buildings + qs, en: paths('en').buildings + qs, ja: paths('ja').buildings + qs }, // doi ngon ngu giu chu da go
    nav: 'buildings', body, css: ['pages.css', 'search.css'], js: ['pages.js'], bodyClass: 'pg-bdir', visit: ['List', 'Tìm tòa nhà theo tên'], jsonld: [ldBreadcrumb(crumbs)],
  }) };
}

export default async function buildings({ lang, query = {} }) {
  const t = tFor(lang), p = paths(lang);
  const gs = groups(lang);
  const total = gs.reduce((a, g) => a + g.list.length, 0);
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Tòa nhà', 'Buildings', '建物一覧'), url: p.buildings }];
  const q = cleanQuery(query.q);
  if (q && index()) return results({ lang, q, total, crumbs });
  if (!q) await postsReady(lang);
  const anchor = (g) => 'd-' + String(g.slug).replace(/[^a-z0-9-]/gi, '').toLowerCase();
  const body = `<div class="paper ppage">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <h1 class="phead__h1">${t('Danh sách tòa nhà, chung cư cho thuê tại Hà Nội', 'Apartment Buildings for Rent in Hanoi', 'ハノイの賃貸アパート・マンション建物一覧')}</h1>
      <p class="phead__lead">${esc(t(`${num(total, lang)} tòa nhà đang có căn trống, xếp theo quận. Bấm vào tên tòa nhà để xem giá và các căn.`, `${num(total, lang)} buildings with homes available now, by district. Choose one to see its rents and every free apartment.`, `空室のある${num(total, lang)}棟を区ごとにご紹介しております。建物名を選ぶと、賃料と空室をご覧いただけます。`))}</p>
      ${q ? '' : newLine(lang)}
    </header>
    ${!q && index() ? newestHtml(lang, gs) : ''}
    <div class="bdir__tools">
      ${'' /* 24/12/2026 (viec 36): o loc theo ten (pages.js data-bdir-q) thay bang o tim ten hoac dia chi dung chung (src/search.mjs). */}
      <form action="${esc(p.buildings)}" method="get">${searchBox(lang, { cls: 'bdir__q' })}</form>
      <nav class="chips" aria-label="${t('Quận', 'Districts', 'エリア')}">${gs.map((g) => `<a href="#${anchor(g)}">${esc(g.name)} <span class="num">${g.list.length}</span></a>`).join('')}</nav>
    </div>
    <p class="bdir__none" data-bdir-none hidden>${t('Không có tòa nhà nào khớp.', 'No building matches that name.', '該当する建物はございません。')}</p>
    ${gs.map((g) => `<section class="bdir" id="${anchor(g)}" data-bdir-g aria-labelledby="${anchor(g)}-h">
      <h2 id="${anchor(g)}-h" class="bdir__h">${esc(g.name)} <span class="num">${g.list.length}</span></h2>
      <ul class="bdir__list">${g.list.map((b) => `<li data-name="${esc(b.name.toLowerCase())}"><a href="${esc(b.path)}"><span class="bdir__n">${esc(b.name)}</span>${b.n ? `<span class="bdir__m num">${num(b.n, lang)} ${t('căn', b.n === 1 ? 'home' : 'homes', '件')}${b.min ? ` · ${t('từ ', 'from ', '')}${usd(b.min)}${lang === 'ja' ? '〜' : ''}` : ''}</span>` : ''}</a></li>`).join('')}</ul>
    </section>`).join('')}
  </div>
</div>`;
  const html = await layout({
    lang,
    title: t('Danh Sách Tòa Nhà Cho Thuê Căn Hộ Tại Hà Nội | Property Plus', 'Apartment Buildings for Rent in Hanoi, New and Established', 'ハノイの賃貸アパート・マンション建物一覧｜Property Plus'),
    desc: t(`Danh sách ${total} tòa nhà, dự án căn hộ đang có căn cho thuê tại Hà Nội, xếp theo quận. Bấm vào tên tòa nhà để xem giá thuê và các căn hộ đang trống.`,
      `Compare ${total} apartment buildings with homes for rent in Hanoi, from new builds to long-established ones. See rents by district and every free apartment.`,
      `${total}棟の賃貸アパート・マンションを区ごとにご紹介しております。建物名を選ぶと、家賃や空室のお部屋をご覧いただけます。`),
    canonical: p.buildings, alts: { vi: paths('vi').buildings, en: paths('en').buildings, ja: paths('ja').buildings }, robots: query.q ? ROBOTS_NOINDEX : ROBOTS_INDEX,
    nav: 'buildings', body, css: ['pages.css'], js: ['pages.js'], bodyClass: 'pg-bdir', visit: ['List', 'Danh sách tòa nhà'], jsonld: [ldBreadcrumb(crumbs)],
  });
  return { html };
}

export { icon };
