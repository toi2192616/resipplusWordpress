// Bai viet /{lang}/blog/{alias}-{id} (Blogs/GetDetail: result.data, result.catalog, result.listLQ).
// Alias sai / alias ngon ngu khac -> 301 sang alias dung (aliasVi/aliasEn/aliasJa). Title = metaTitle Admin hoac tieu de;
// id cua dong ban dich (idParent > 0) -> 301 ve bai goc dung ngon ngu (src/blog-rows.mjs, 22/12/2026).
// mo ta: metaDescription -> subTitle -> doan mo dau (nhu inc/blog-routes.php). isIndex === false -> noindex.
import { esc, img, fmtDate, stripHtml, clip } from '../util.mjs';
import { tFor, paths, parseAliasId } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { blogVisit } from '../visit-names.mjs';
import { ROBOTS_NOINDEX, ldBreadcrumb, ldDate, ldLatest, crumbsHtml, abs, ORG_REF, ldPublisher } from '../seo.mjs';
import { getBlog } from '../api.mjs';
import { cleanArticle, structureArticle } from '../html-clean.mjs';
import { fixLinks } from '../link-fix.mjs';
import { icon, unavailableBody } from '../page-parts.mjs';
import { LINE_URL, contactPhone } from '../detail-parts.mjs';
import { cleanTitle } from './blogs.mjs';
import { translationTarget, BLOG_AREAS, blogAreasHtml } from '../blog-rows.mjs';
import { postsReady } from '../post-list.mjs';
import { relatedPosts } from '../related-posts.mjs';
import { getNav } from '../menu.mjs';
import { districtHref } from '../detail-parts.mjs';
import { index, districtName } from '../apt-index.mjs';
import { blockPlace, blogHomesHtml, sectionEnd } from '../blog-homes.mjs';

/** Doan <p> dau tien du dai lam mo ta (bo muc luc), cat o cuoi cau. */
function excerpt(html, lang) {
  const ja = lang === 'ja', min = ja ? 30 : 60, max = ja ? 110 : 160;
  const re = /<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi;
  let m, n = 0;
  while ((m = re.exec(html)) && n++ < 40) {
    const s = stripHtml(m[1]).replace(/^[\-–—•●▪・*\s]+/, '');
    if (s.length < min || /^(mục lục|table of contents|目次)/i.test(s)) continue;
    if (s.length <= max) return s;
    const cut = s.slice(0, max);
    const end = ja ? cut.match(/^.*[。！？]/) : cut.match(/^.*[.!?](?=\s|$)/);
    if (end && end[0].length >= (ja ? 40 : 80)) return end[0];
    return clip(s, max);
  }
  return '';
}

export default async function blog({ lang, params, url, req }) {
  const t = tFor(lang), p = paths(lang);
  const { alias, id } = parseAliasId(params.seg);
  const notFound = async () => (await import('./notfound.mjs')).default({ lang });
  if (!id) return notFound();
  const ready = postsReady(lang); // danh sach bai cho khoi "Bai lien quan": doc song song voi bai
  const raw = await getBlog(lang, id, alias);
  if (raw === undefined) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  const r = raw?.result || {};
  const d = r.data;
  if (!d?.id || !d.title) return notFound();
  // 22/12/2026: id tren URL la DONG BAN DICH cua bai khac (idParent > 0) -> 301 mot buoc ve bai goc o ngon ngu cua dong do (src/blog-rows.mjs).
  const tr = await translationTarget(d, id, async (l, pid) => { const x = await getBlog(l, pid, String(d.alias || alias || ''), true); return x === undefined ? undefined : x?.result?.data || null; });
  if (tr?.redirect) return { redirect: tr.redirect + url.search };
  if (tr?.unavailable) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  if (tr?.notFound) return notFound();

  const aliasOf = (l) => String((l === 'vi' ? d.aliasVi : l === 'en' ? d.aliasEn : d.aliasJa) || '').trim();
  const want = aliasOf(lang) || String(d.alias || alias);
  if (want && want !== alias) return { redirect: p.blog(want, id) + url.search };
  const canonical = p.blog(want, id);
  const alts = Object.fromEntries(['vi', 'en', 'ja'].map((l) => [l, aliasOf(l) ? paths(l).blog(aliasOf(l), id) : '']).filter(([, v]) => v));

  // 23/12/2026: bai co tu 4 tieu de cap cao nhat -> muc luc gon dau bai (toi da 6 muc mo san, nhieu hon thi thu lai 1 dong). Chi gan id cho
  // tieu de + sinh muc luc, khong doi trinh bay bai (base: null, tidy: false).
  const st = structureArticle(await fixLinks(cleanArticle(d.content, { title: cleanTitle(d.title) }), lang), { lang, base: null, tidy: false, tocMin: 4, tocDepth: 1, fold: 6, reserve: ['rel-h', 'areas-h', 'bh-h', 'bh-line', 'bh-contact', 'bh-tel'] });
  let content = st.html;
  const title = cleanTitle(d.title);
  const sub = cleanTitle(d.subTitle) === title ? '' : String(d.subTitle || '').trim();
  // 22/12/2026 (site-audit J007): ngay chi hien khi Admin co du lieu (42/64 bai VI khong co ngay - khong bia). Truoc day luon ghi
  // "Cap nhat" ke ca khi chi co ngay dang -> nay: "Dang <ngay tao>", them "Cap nhat <ngay sua>" khi ngay sua la ngay khac.
  const day = (x) => (x && !isNaN(new Date(x)) ? String(x).slice(0, 10) : '');
  const pub = day(d.dateCreate), upd = day(d.dateUpdate);
  const stamp = (label, x) => `<span>${label} <time datetime="${esc(x)}">${fmtDate(x)}</time></span>`;
  const dates = (pub ? stamp(t('Đăng', 'Published', '公開日'), pub) : '') + (upd && upd !== pub && (!pub || upd > pub) ? stamp(t('Cập nhật', 'Updated', '更新日'), upd) : '');
  await ready;
  const related = relatedPosts(lang, id, r.listLQ);
  const cat = r.catalog?.id ? r.catalog : null;
  const author = d.dataModel?.title ? d.dataModel : null;
  const [phone, nav] = await Promise.all([contactPhone(lang), getNav(lang)]);
  // 23/12/2026: cuoi moi bai co link sang trang ca Ha Noi (viec 51) va 4 trang quan cung ngon ngu (src/blog-rows.mjs) - so can lay tu chi muc, chua co chi muc thi khong ghi so.
  const units = index()?.items || [];
  const areasHtml = blogAreasHtml(lang, [{ name: t('Căn hộ cho thuê Hà Nội', 'Apartments for rent in Hanoi', 'ハノイの賃貸物件'), href: p.province('ha-noi'), n: units.length, all: true },
    ...BLOG_AREAS.map((slug) => ({ name: districtName(slug, lang), href: districtHref(lang, nav, slug), n: units.filter((x) => x.dslug === slug).length }))]);

  // 26/12/2026 (viec 49): 3 can dang trong o khu cua bai. Cach A chen trong bai, khong co cho hop thi ve cuoi bai nhu cach B.
  const desc = String(d.metaDescription || '').trim() || sub || excerpt(content, lang); // lay tu bai goc, truoc khi chen khoi
  const place = blockPlace(req, url), at = place === 'a' ? sectionEnd(content) : -1;
  const homes = place ? blogHomesHtml(lang, { id, content, nav, phone, end: at < 0 }) : '';
  if (homes && at >= 0) content = content.slice(0, at) + homes + content.slice(at);

  const crumbs = [
    { name: t('Trang chủ', 'Home', 'ホーム'), url: p.home },
    { name: t('Cẩm nang', 'Living in Hanoi', 'ハノイの暮らし'), url: p.blogs },
    cat ? { name: cat.nameCatalog, url: `${p.blogs}?catalogid=${cat.id}` } : null,
    { name: title, url: canonical },
  ].filter(Boolean);

  const body = `<div class="paper ppage">
  <article class="wrap art">
    <header class="art__head">
      ${crumbsHtml(lang, crumbs)}
      <h1 class="art__h1">${esc(title)}</h1>
      ${sub ? `<p class="art__lead">${esc(sub)}</p>` : ''}
      <p class="art__meta">${author ? `<span>${esc(author.title)}</span>` : ''}${dates}</p>
    </header>
    ${d.img ? `<figure class="art__hero"><img src="${esc(img(d.img))}" alt="${esc(title)}" width="1200" height="675" fetchpriority="high" decoding="async"></figure>` : ''}
    <div class="art__cols">
      <div class="prose art__body">${st.toc}${content}</div>
      <aside class="art__aside" aria-label="${t('Tìm căn hộ', 'Find a home', 'お部屋探し')}">
        <div class="dcard">
          <p class="dcard__h">${t('Đang tìm căn hộ ở Hà Nội?', 'Looking for a home in Hanoi?', 'ハノイでお部屋をお探しですか？')}</p>
          <p class="dcard__note">${t('Xem giá thật của từng căn trên bản đồ, hoặc nhờ chuyên viên chọn giúp.', 'See the real rent of every home on the map, or ask a consultant to shortlist for you.', '地図で各お部屋の実際の賃料をご覧いただくか、担当者にご相談ください。')}</p>
          <a class="btn btn--gold btn--block" href="${esc(p.list)}">${icon.map}${t('Xem trên bản đồ', 'See on the map', '地図で見る')}</a>
          <div class="dcard__contact">
            <a href="tel:${esc(phone.tel)}">${icon.phone}<span><span class="dcard__k">${esc(phone.label || t('Điện thoại', 'Phone', 'お電話'))}</span>${esc(phone.num)}</span></a>
            <a href="${LINE_URL}" target="_blank" rel="noopener">${icon.external}<span><span class="dcard__k">LINE</span>${t('Nhắn qua LINE', 'Message us on LINE', 'LINEでお問い合わせ')}</span></a>
          </div>
        </div>
      </aside>
    </div>
    ${homes && at < 0 ? homes : ''}
    ${areasHtml}
    ${related.length ? `<section class="art__rel" aria-labelledby="rel-h"><h2 id="rel-h" class="dsec__h">${t('Bài liên quan', 'Related articles', '関連記事')}</h2>
      <ul class="bgrid bgrid--4">${related.map((x) => `<li class="bcard"><a href="${esc(x.href)}"><span class="bcard__ph" aria-hidden="true">${x.img ? `<img src="${esc(img(x.img))}" alt="${esc(x.title)}" width="480" height="320" loading="lazy" decoding="async">` : ''}</span><span class="bcard__t">${esc(x.title)}</span></a></li>`).join('')}</ul></section>` : ''}
  </article>
</div>`;

  const ld = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title.slice(0, 110), description: desc || undefined,
    mainEntityOfPage: abs(canonical), url: abs(canonical), image: d.img ? [img(d.img)] : undefined,
    // 23/12/2026: ngay API khong kem mui gio -> noi +07:00 (ldDate); dateModified khong som hon datePublished (ldLatest).
    datePublished: ldDate(d.dateCreate) || undefined, dateModified: ldLatest(d.dateUpdate, d.dateCreate) || undefined, inLanguage: lang,
    author: author ? { '@type': 'Person', name: author.title } : ORG_REF(),
    publisher: ldPublisher(),
  };
  const html = await layout({
    lang, title: String(d.metaTitle || '').trim() || title, desc, canonical, alts,
    robots: d.isIndex === false ? 'noindex, nofollow' : undefined, image: d.img ? img(d.img) : '', ogType: 'article',
    photoBody: homes ? body.replace(homes, () => '') : undefined, // anh can trong khoi khong duoc thanh anh chia se cua bai
    nav: 'blogs', body, css: ['detail.css', 'pages.css'], bodyClass: 'pg-blog', visit: blogVisit(id, title), jsonld: [ldBreadcrumb(crumbs), ld],
  });
  return { html };
}
