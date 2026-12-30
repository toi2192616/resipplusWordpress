// Trang con cua "Ve chung toi" (chinh sach...): /{lang}/{about}/{alias}-{id} - About/TinTucHoatDong -> result.model.
// Khong co model -> 404 that (giong theme 24/10/2026). Title = metaTitle hoac tieu de.
import { esc, stripHtml, clip } from '../util.mjs';
import { tFor, paths, parseAliasId } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, crumbsHtml } from '../seo.mjs';
import { apiGet } from '../api.mjs';
import { cleanArticle } from '../html-clean.mjs';
import { unavailableBody } from '../page-parts.mjs';

export default async function aboutSub({ lang, params }) {
  const t = tFor(lang), p = paths(lang);
  const { alias, id } = parseAliasId(params.seg);
  if (!id) return (await import('./notfound.mjs')).default({ lang });
  const raw = await apiGet(`${lang}/About/TinTucHoatDong`, { id, alias }, 1800);
  if (raw === undefined) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  const m = raw?.result?.model;
  if (!m?.title) return (await import('./notfound.mjs')).default({ lang });
  // hreflang: cung id o 3 ngon ngu (API cache 30'). Ban EN/JA chua co alias -> dung alias VI (giong link footer, layout.mjs).
  const others = Object.fromEntries(await Promise.all(['vi', 'en', 'ja'].map(async (l) => [l, l === lang ? m : (await apiGet(`${l}/About/TinTucHoatDong`, { id, alias }, 1800).catch(() => null))?.result?.model])));
  const viAlias = String(others.vi?.alias || '').trim();
  const aliasFor = (l) => String(others[l]?.alias || '').trim() || viAlias || (l === lang ? alias : '');
  const alts = Object.fromEntries(['vi', 'en', 'ja'].filter((l) => others[l]?.title && aliasFor(l)).map((l) => [l, paths(l).aboutSub(aliasFor(l), id)]));
  const canonical = alts[lang] || p.aboutSub(alias, id);
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Về chúng tôi', 'About us', '企業情報'), url: p.about }, { name: m.title, url: canonical }];
  const content = cleanArticle(m.content || '', { title: m.title });
  const body = `<div class="paper ppage">
  <article class="wrap art art--narrow">
    <header class="art__head">${crumbsHtml(lang, crumbs)}<h1 class="art__h1">${esc(m.title)}</h1></header>
    <div class="prose">${content}</div>
  </article>
</div>`;
  const html = await layout({
    lang, title: String(m.metaTitle || '').trim() || m.title, desc: String(m.metaDescription || '').trim() || clip(stripHtml(content), 160),
    canonical, alts, robots: m.isIndex === false ? ROBOTS_NOINDEX : ROBOTS_INDEX, nav: 'about', body, css: ['pages.css'], bodyClass: 'pg-aboutsub', visit: ['Other', `Về chúng tôi: ${others.vi?.title || m.title}`], jsonld: [ldBreadcrumb(crumbs)],
  });
  return { html };
}
