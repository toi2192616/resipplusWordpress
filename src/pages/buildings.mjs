// Danh sach toa nha: /{lang}/buildings. Moi toa dang co can trong (chi muc can), nhom theo quan, so can + gia tu.
// Chua co chi muc -> data/building-directory.json (anh chup tu theme WP). Title/description/H1 nhu site goc, so toa lay that.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, usd } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ldBreadcrumb, crumbsHtml } from '../seo.mjs';
import { index, districtName, projectPath } from '../apt-index.mjs';
import { icon, num } from '../page-parts.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'building-directory.json');
let dirCache = null;
const directory = () => { if (!dirCache) { try { dirCache = JSON.parse(fs.readFileSync(DIR, 'utf8')); } catch { dirCache = {}; } } return dirCache; };

// 22/12/2026 (site-audit G001/G002: /en|ja/buildings con ~130 ky tu tieng Viet): chi muc can luu ten toa tieng Viet ("11A /88 Từ Hoa Apt").
// Quy tac ten rieng (Loi 22/12): trang EN/JA viet ten Viet KHONG DAU ("Tu Hoa"), giong title trang toa EN va H1 trang JA. O tim kiem
// (pages.js) bo dau khi so nen go co dau hay khong dau deu tim duoc.
const plainName = (s, lang) => (lang === 'vi' ? s : String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'));

function groups(lang) {
  const s = index();
  if (s) {
    const by = new Map();
    for (const x of s.items) {
      if (!x.dslug) continue;
      let b = by.get(x.pid);
      if (!b) by.set(x.pid, (b = { name: plainName(x.project, lang), dslug: x.dslug, dname: x.dname, n: 0, min: 0, path: projectPath(x, lang) }));
      b.n++; if (x.price && (!b.min || x.price < b.min)) b.min = x.price;
    }
    const d = new Map();
    for (const b of by.values()) { if (!d.has(b.dslug)) d.set(b.dslug, { name: districtName(b.dslug, lang, b.dname), slug: b.dslug, list: [] }); d.get(b.dslug).list.push(b); }
    return [...d.values()].map((g) => ({ ...g, list: g.list.sort((a, b) => a.name.localeCompare(b.name, 'en')) })).sort((a, b) => b.list.length - a.list.length);
  }
  const rows = directory()[lang] || [];
  const d = new Map();
  for (const [, name, dist, p] of rows) { if (!d.has(dist)) d.set(dist, { name: dist, slug: dist, list: [] }); d.get(dist).list.push({ name: plainName(name, lang), n: 0, min: 0, path: `/${lang}/${String(p).replace(/^\/+/, '')}` }); }
  return [...d.values()].sort((a, b) => b.list.length - a.list.length);
}

export default async function buildings({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const gs = groups(lang);
  const total = gs.reduce((a, g) => a + g.list.length, 0);
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Tòa nhà', 'Buildings', '建物一覧'), url: p.buildings }];
  const anchor = (g) => 'd-' + String(g.slug).replace(/[^a-z0-9-]/gi, '').toLowerCase();
  const body = `<div class="paper ppage">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <h1 class="phead__h1">${t('Danh sách tòa nhà, chung cư cho thuê tại Hà Nội', 'Apartment Buildings for Rent in Hanoi', 'ハノイの賃貸アパート・マンション建物一覧')}</h1>
      <p class="phead__lead">${esc(t(`${num(total, lang)} tòa nhà đang có căn trống, xếp theo quận. Bấm vào tên tòa nhà để xem giá và các căn.`, `${num(total, lang)} buildings with homes available now, by district. Choose one to see its rents and every free apartment.`, `空室のある${num(total, lang)}棟を区ごとにご紹介しております。建物名を選ぶと、賃料と空室をご覧いただけます。`))}</p>
    </header>
    <div class="bdir__tools">
      <div class="field bdir__q"><label for="bdir-q">${t('Tìm theo tên tòa nhà', 'Find a building by name', '建物名で探す')}</label><input id="bdir-q" type="search" autocomplete="off" data-bdir-q placeholder="${t('Ví dụ: Lotte, Somerset…', 'For example: Lotte, Somerset…', '例：Lotte、Somerset…')}"></div>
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
    title: t('Danh Sách Tòa Nhà Cho Thuê Căn Hộ Tại Hà Nội | Property Plus', 'All Apartment Buildings for Rent in Hanoi | Property Plus', 'ハノイの賃貸アパート・マンション建物一覧｜Property Plus'),
    desc: t(`Danh sách ${total} tòa nhà, dự án căn hộ đang có căn cho thuê tại Hà Nội, xếp theo quận. Bấm vào tên tòa nhà để xem giá thuê và các căn hộ đang trống.`,
      `Browse ${total} apartment buildings and projects with apartments for rent in Hanoi, grouped by district. Select a building to see rental prices and available apartments.`,
      `${total}棟の賃貸アパート・マンションを区ごとにご紹介しております。建物名を選ぶと、家賃や空室のお部屋をご覧いただけます。`),
    canonical: p.buildings, alts: { vi: paths('vi').buildings, en: paths('en').buildings, ja: paths('ja').buildings }, robots: ROBOTS_INDEX,
    nav: 'buildings', body, css: ['pages.css'], js: ['pages.js'], bodyClass: 'pg-bdir', jsonld: [ldBreadcrumb(crumbs)],
  });
  return { html };
}

export { icon };
