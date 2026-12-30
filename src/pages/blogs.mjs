// Danh sach bai viet /{lang}/blogs?catalogid=&page= (giong theme WP Resi: archive-news.php + inc/blog-routes.php).
// Title/description theo ngon ngu giu nguyen van site goc. Trang 1 khong loc: bai moi nhat in lon.
import { esc, img, fmtDate } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, crumbsHtml, ldPage } from '../seo.mjs';
import { getBlogs } from '../api.mjs';
import { pagination, unavailableBody, icon } from '../page-parts.mjs';
import { isTranslationRow } from '../blog-rows.mjs';
import { cleanTitle } from '../post-list.mjs';

const SEO = {
  vi: ['Tin Tức, Cẩm Nang Thuê Căn Hộ Tại Hà Nội | Property Plus', 'Cẩm nang thuê căn hộ và sinh sống tại Hà Nội: thủ tục nhập cảnh, tạm trú cho người nước ngoài, khu vực nên ở, ăn uống, mua sắm và văn hóa Việt Nam.'],
  en: ['Hanoi Rental and Expat Living Guides | Property Plus', 'Guides to renting and living in Hanoi: entry and residence procedures for foreigners, where to stay, dining, shopping and Vietnamese culture.'],
  ja: ['ハノイの賃貸・生活ガイド（ブログ）｜Property Plus', 'ハノイでのお部屋探しと暮らしに役立つ情報をご紹介しております。入国・在留の手続き、住むエリア、グルメ、ショッピング、ベトナムの文化などをご覧いただけます。'],
};
export { cleanTitle };

export default async function blogs({ lang, query }) {
  const t = tFor(lang), p = paths(lang);
  const catalogid = String(query.catalogid || '').replace(/\D/g, '');
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const r = await getBlogs(lang, catalogid, page);
  if (!r) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  const take = Number(r.take) || 16, total = Number(r.totalItem) || 0;
  const pages = Math.max(1, Math.ceil(total / take));
  const qs = (pg, cat = catalogid) => { const q = new URLSearchParams(); if (cat) q.set('catalogid', cat); if (pg > 1) q.set('page', String(pg)); const s = q.toString(); return `${p.blogs}${s ? '?' + s : ''}`; };
  if (page > pages) return { redirect: qs(pages), status: 302 };

  const cats = (r.listCatalog || []).filter((c) => c.id && c.nameCatalog);
  const curCat = cats.find((c) => String(c.id) === catalogid);
  // 22/12/2026: dong ban dich (idParent > 0) khong duoc hien trong danh sach - hien Admin khong tra dong nao nhu vay, day la chot chan.
  const list = (r.listBlog || []).filter((x) => x.id && x.alias && x.title && !isTranslationRow(x)).map((x) => ({ ...x, title: cleanTitle(x.title), subTitle: cleanTitle(x.subTitle) === cleanTitle(x.title) ? '' : String(x.subTitle || '').trim() }));
  const feature = page === 1 && !catalogid && list.length ? list.shift() : null;
  const card = (x, i) => `<li class="bcard"><a href="${esc(p.blog(x.alias, x.id))}">
    <span class="bcard__ph" aria-hidden="true">${x.img ? `<img src="${esc(img(x.img))}" alt="${esc(x.title)}" width="480" height="320" loading="lazy"${i < 4 ? ' data-keep' : ''} decoding="async">` : ''}</span>
    <h2 class="bcard__t">${esc(x.title)}</h2>
    ${x.subTitle ? `<span class="bcard__s">${esc(x.subTitle)}</span>` : ''}
  </a></li>`;
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Cẩm nang', 'Living in Hanoi', 'ハノイの暮らし'), url: p.blogs }];

  const body = `<div class="paper ppage">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <h1 class="phead__h1">${curCat ? esc(curCat.nameCatalog) : t('Cẩm nang sống ở Hà Nội', 'Living in Hanoi', 'ハノイの暮らしガイド')}</h1>
      <p class="phead__lead">${t('Thủ tục cho người nước ngoài, khu vực nên ở, ăn uống, mua sắm và văn hóa Việt Nam, do đội ngũ Property Plus viết.', 'Residence paperwork, where to live, food, shopping and Vietnamese culture, written by the Property Plus team.', '在留手続き、住むエリア、グルメ、ショッピング、ベトナムの文化まで、プロパティプラスのスタッフがご紹介いたします。')}</p>
    </header>
    ${cats.length ? `<nav class="chips" aria-label="${t('Chuyên mục', 'Topics', 'カテゴリー')}"><a href="${esc(p.blogs)}"${!catalogid ? ' aria-current="page"' : ''}>${t('Tất cả', 'All', 'すべて')}</a>${cats.map((c) => `<a href="${esc(qs(1, String(c.id)))}"${String(c.id) === catalogid ? ' aria-current="page"' : ''}>${esc(c.nameCatalog)}</a>`).join('')}</nav>` : ''}
    ${feature ? `<article class="bfeat"><a href="${esc(p.blog(feature.alias, feature.id))}">
      <span class="bfeat__ph" aria-hidden="true">${feature.img ? `<img src="${esc(img(feature.img))}" alt="${esc(feature.title)}" width="960" height="600" fetchpriority="high" decoding="async">` : ''}</span>
      <span class="bfeat__b"><h2 class="bfeat__t">${esc(feature.title)}</h2>${feature.subTitle ? `<span class="bfeat__s">${esc(feature.subTitle)}</span>` : ''}<span class="link">${t('Đọc bài', 'Read the article', '記事を読む')} ${icon.arrow}</span></span>
    </a></article>` : ''}
    ${list.length ? `<ul class="bgrid">${list.map(card).join('')}</ul>` : feature ? '' : `<p class="empty">${t('Chưa có bài viết nào.', 'No articles yet.', '記事はまだございません。')}</p>`}
    ${pagination({ lang, page, pages, hrefFor: (n) => esc(qs(n)) })}
  </div>
</div>`;

  const canonical = qs(page);
  const altQs = (l) => { const q = new URLSearchParams(); if (catalogid) q.set('catalogid', catalogid); if (page > 1) q.set('page', String(page)); const s = q.toString(); return `${paths(l).blogs}${s ? '?' + s : ''}`; };
  const [title, desc] = SEO[lang];
  const html = await layout({
    lang, title: page > 1 ? `${title} – ${t('Trang', 'Page', 'ページ')} ${page}` : title, desc, canonical,
    alts: { vi: altQs('vi'), en: altQs('en'), ja: altQs('ja') }, robots: ROBOTS_INDEX, nav: 'blogs', body, css: ['pages.css'], bodyClass: 'pg-blogs', visit: ['Blog', 'Blog: danh sách bài viết'],
    jsonld: [ldBreadcrumb(crumbs), ldPage('CollectionPage', { url: canonical, name: page > 1 ? `${title} – ${page}` : title, desc, lang, items: [feature, ...list].filter(Boolean).map((x) => ({ path: p.blog(x.alias, x.id), name: x.title })) })],
  });
  return { html };
}

export { fmtDate };
