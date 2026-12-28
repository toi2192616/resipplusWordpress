// Trang tim can (ban do + danh sach theo toa nha). Phuc vu 3 dang URL cua site goc:
//   /{lang}/{goc}[/page/N]                       tim tren toan Ha Noi (khong co bai viet SEO)
//   /{lang}/{goc}/{tinh}[/page/N]                trang tinh (Reference/GetIndexProvince)
//   /{lang}/{goc}/{tinh}/{alias}[/page/N]        trang quan / vung / so phong ngu / du an (Reference/GetIndex)
import { esc, stripHtml, clip } from '../util.mjs';
import { tFor, paths, ROOT } from '../i18n.mjs';
import { layout, siteFooter } from '../layout.mjs';
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ldBreadcrumb, ldItemList, ldModified, crumbsHtml, safeJson } from '../seo.mjs';
import { parseQuery, runFinder, landingScope, onlyDistrict, hasUserFilter, districtCounts, filterQs } from '../finder-query.mjs';
import { filtersHtml, resultsHtml, summaryText, pageDescription } from '../finder-view.mjs';
import { landingModel, adminAlias } from '../models.mjs';
import { noteHubTitle } from '../hub-title.mjs';
import { districtFaq } from '../faq.mjs';
import { index as aptIndex, districtName as dName } from '../apt-index.mjs';
import { getNav } from '../menu.mjs';
import { districtHref as distHref } from '../detail-parts.mjs';
import { cleanHtml, structureArticle } from '../html-clean.mjs';
import { fixLinks } from '../link-fix.mjs';
import { icon, unavailableBody } from '../page-parts.mjs';
import { HANOI } from '../api.mjs';
import { LIGHT } from '../theme.mjs';
import { vndOn, fxNote } from '../fx.mjs';
import { inScope } from '../apt-index.mjs';
import { bedRows, districtRows, groupStats, priceTableHtml, rentId, PAGE_IDS } from '../price-table.mjs';
import { wrongLang } from '../detail-parts.mjs';
import { priorityIn, priorityHtml } from '../priority-buildings.mjs';
import { noteAreaPage, pageLinksHtml } from '../area-links.mjs';
import { cleanQuery, listHref } from '../search.mjs';

const encAlias = (a) => encodeURIComponent(String(a || '').trim()).replace(/%2F/gi, '/');

export default async function finder({ lang, params, query, url, rawPath }) {
  const t = tFor(lang), p = paths(lang);
  const typed = cleanQuery(query.q); // o tim ten toa nha gui bang form thuong (tat JS) -> trang ket qua (viec 36)
  if (typed) return { redirect: listHref(lang, typed), status: 302 };
  const f = parseQuery({ ...query, page: params.page }); // ?paged= / ?sort= cua web cu: server.mjs da 301 ve trang dau (src/redirects.mjs dropOldListQuery)
  let land = null, scope = {}, base = p.list, ds = null, rf = null;

  if (params.province) {
    const province = params.province.trim().toLowerCase() === HANOI.alias ? HANOI.alias : params.province;
    land = await landingModel(lang, province, params.alias || '');
    if (land.redirect) return { redirect: land.redirect + url.search };
    if (land.status === 503) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
    if (params.alias && (land.status === 404 || land.status === 410)) noteAreaPage(lang, { alias: params.alias, index: false }); // thoi dan link toi trang da go
    if (land.status === 404) return (await import('./notfound.mjs')).default({ lang });
    if (land.status === 410) return (await import('./notfound.mjs')).default({ lang, gone: true });
    ds = land.ds || {};
    rf = land.filter;
    // 23/12/2026: dia chi chi khac alias Admin o chu hoa / thuong, khoang trang (ca "Ha-Noi") -> 1 buoc 301 ve dung dang Admin, giu /page/N va tham so loc.
    // Khong vong voi bang chuyen huong: bang (server.mjs requestTarget) khong phan biet hoa thuong va da duoc tra truoc cho ca hai dang.
    const alias = params.alias ? adminAlias(lang, ds, params.alias) : '';
    if (province !== params.province || alias !== (params.alias || '')) {
      return { redirect: `${alias ? p.landing(province, encAlias(alias)) : p.province(province)}${params.page > 1 ? '/page/' + params.page : ''}${url.search}` };
    }
    base = params.alias ? p.landing(params.province, encAlias(params.alias)) : p.province(params.province);
    if (params.alias) scope = landingScope({ filter: rf, dataSelected: ds }, params.alias);
  }

  const r = await runFinder(lang, f, scope);
  if (!r.ok) return { status: 503, html: await layout({ lang, title: 'Property Plus', robots: ROBOTS_NOINDEX, body: unavailableBody(lang) }) };
  if (params.page && params.page > 1 && r.page !== params.page) return { redirect: `${base}${r.page > 1 ? '/page/' + r.page : ''}${url.search}`, status: 302 };

  // ---- SEO
  const filtered = hasUserFilter(f);
  // 15/12/2026: trang tong quan 1 toa nha (trang 1, khong loc) -> canonical + hreflang = trang du an (src/models.mjs landingProjectCanon).
  const toProject = !filtered && r.page === 1 && land?.projectCanon ? land.projectCanon : null;
  // 28/12/2026 (viec 72): trang goc /{lang}/{goc} liet ke dung nhung can cua trang Ha Noi -> canonical + hreflang = trang Ha Noi cung ngon ngu.
  // Trang goc van mo, van index, follow; co bo loc hoac tu trang 2 thi nhu cu.
  const toHub = !params.province && !filtered && r.page === 1;
  const canonical = toProject?.path || (toHub ? p.province(HANOI.alias) : `${base}${r.page > 1 ? '/page/' + r.page : ''}`);
  const now = new Date();
  const monthYear = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const dsTitle = String(ds?.title || '').trim();
  const h1Main = params.province ? dsTitle || t('Cho thuê căn hộ Hà Nội', 'Apartments for rent in Hanoi', 'ハノイの賃貸アパート') : t('Tìm căn hộ cho thuê tại Hà Nội', 'Find an apartment for rent in Hanoi', 'ハノイで賃貸アパートを探す');
  const h1Tail = params.province ? `${t('Giá Thuê', 'Rental Price', '賃料')} ${monthYear}` : '';
  const h1 = h1Tail ? `${h1Main} | ${h1Tail}` : h1Main;
  // Giong web chinh: metaTitle Admin -> tieu de Admin nguyen van (khong gan them "| Property Plus": title da dai, co ban da co san -> bi lap).
  // 11/12/2026 (site-audit T010/D010/L003): trang /page/N trung title + description voi trang 1, hreflang tro ve trang 1 ngon ngu khac
  // -> them "Trang N" vao title/description, hreflang sang /page/N cung so (cac ngon ngu dung chung chi muc -> cung so trang).
  const pg = r.page > 1 ? r.page : 0;
  const pgT = pg ? t(` – Trang ${pg}`, ` – Page ${pg}`, `（${pg}ページ目）`) : '';
  const title = (String(ds?.metaTitle || '').trim() || dsTitle || `${t('Tìm căn hộ cho thuê', 'Find apartments for rent', '賃貸アパートを探す')} | Property Plus`) + pgT;
  if (params.province === 'ha-noi' && !params.alias) noteHubTitle(lang, land.fallback ? 'fallback' : !String(ds?.metaTitle || '').trim() && !dsTitle ? 'default' : ''); // -> /healthz
  const pgHtml = pg ? `<span class="finder__h1-pg" data-pgno>${esc(pgT)}</span>` : ''; // public/js/finder.js doi so nay khi khach bam sang trang
  const intro = stripHtml(ds?.description || '');
  const desc0 = String(ds?.metaDescription || '').trim() || clip(intro, 160) || t(
    `${r.total} căn hộ dịch vụ và chung cư cho thuê tại Hà Nội, giá thật, ảnh thật, xem trên bản đồ.`,
    `${r.total} serviced apartments and condominiums for rent in Hanoi with real prices and photos, on a map.`,
    `ハノイの賃貸サービスアパート・コンドミニアム${r.total}件を、実際の賃料と写真で地図からお探しいただけます。`);
  const desc = pg ? pageDescription(lang, { name: h1Main, page: pg, pages: r.pages, total: r.total, buildings: r.buildings }) : desc0;
  // Bai tin noi bo/video Admin luu chung bang voi trang dich (loai 90-92: "silent-connection", JA "12345"...) ma chua co bai viet that
  // (< 200 ky tu) -> noindex du Admin de isIndex = true (giong theme WP inc/landing-hygiene.php, 20/11/2026). Viet bai >= 200 ky tu -> tu index lai.
  const noArticle = stripHtml(`${ds?.content || ''} ${ds?.description || ''}`).replace(/\s+/g, ' ').trim().length < 200;
  const newsShell = Number(ds?.loai) >= 90 && noArticle;
  // 23/12/2026: trang quan (loai 1) Admin chua gan quan trong bo loc va chua co bai (vd /quan-ha-dong) -> dang liet ke ca Ha Noi duoi ten quan do
  // -> noindex; Admin gan quan hoac viet bai thi tu index lai.
  const districtShell = !!params.alias && Number(ds?.loai) === 1 && !rf?.district && noArticle;
  const closed = ds?.isIndex === false || newsShell || districtShell;
  // 24/12/2026 (viec 35): trang /page/N chi la danh sach noi tiep (khong bai viet, khong gioi thieu) -> noindex, follow de khong tranh hang voi trang dau.
  const robots = filtered || closed || pg ? ROBOTS_NOINDEX : ROBOTS_INDEX;
  if (params.alias && ds?.id) noteAreaPage(lang, { id: ds.id, index: !closed && !land.projectCanon, scope }); // dong link chu o trang khac theo trang that (src/area-links.mjs)
  const altOf = (l) => {
    if (!params.province) return toHub ? paths(l).province(HANOI.alias) : paths(l).list;
    if (!params.alias) return paths(l).province(params.province);
    const a = l === 'vi' ? ds?.aliasVi : l === 'en' ? ds?.aliasEn : ds?.aliasJa;
    return a ? paths(l).landing(params.province, encAlias(a)) : '';
  };
  const alts = toProject ? toProject.alts : filtered ? {} : Object.fromEntries(['vi', 'en', 'ja'].map((l) => [l, altOf(l)]).filter(([, v]) => v).map(([l, v]) => [l, pg ? `${v}/page/${pg}` : v]));
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Căn hộ cho thuê', 'Apartments for rent', '賃貸アパート'), url: p.list }];
  if (params.province) crumbs.push({ name: t('Hà Nội', 'Hanoi', 'ハノイ'), url: p.province(params.province) });
  if (params.alias) crumbs.push({ name: String(ds?.subTitle || dsTitle).trim() || params.alias, url: base });

  // ---- Bo loc: o "khu vuc" dieu huong sang trang quan tuong ung (giu bo loc), khong loc tai cho tren trang khu vuc.
  const nav = await getNav(lang);
  const districtHref = (slug) => distHref(lang, nav, slug);
  const lockDistrict = scope.districts ? [...scope.districts][0] : '';
  const counts = districtCounts(f);
  // Bai viet Admin: H2 "Ve <khu vuc>" + muc luc (neo toi tung tieu de, cap 2 lui dau dong) luon hien; than bai trong <details>.
  // Tieu de trong bai ha mot cap (H2 -> H3) de nam duoi H2 cua muc nay: H1 trang -> H2 muc -> H3/H4 bai viet.
  const art = structureArticle(cleanHtml(pg ? '' : ds?.content || ''), { lang, base: 3, reserve: PAGE_IDS });
  art.html = await fixLinks(art.html, lang); // link cu / sai ngon ngu trong bai Admin -> URL chuan (src/link-fix.mjs)
  const areaName = String(ds?.subTitle || '').trim();
  const artHead = areaName ? t(`Về ${areaName}`, `About ${areaName}`, `${areaName}について`) : t('Về khu vực này', 'About this area', 'このエリアについて');

  // 12/12: FAQ tu sinh cho trang QUAN (chi pham vi 1 quan, khong kem loc phong ngu / loai / du an; trang 1, khong loc): gia thap nhat -
  // cao nhat, so toa, so can, loai can - tu chi muc can (cung nguon voi danh sach tren trang). src/faq.mjs.
  const oneDistrict = onlyDistrict(scope); // slug quan that trong chi muc
  const dOnly = oneDistrict && !filtered && r.page === 1 && r.source === 'index';
  const fq = dOnly ? districtFaq(lang, { area: areaName || dName(oneDistrict, lang, ''), units: inScope((aptIndex()?.items || []).filter((x) => x.dslug), scope) }) : [];
  const faqHtml = fq.length ? `<section class="finder__faq" aria-labelledby="faq-h"><h2 id="faq-h" class="finder__article-h">${t('Câu hỏi thường gặp', 'Questions about this area', 'よくあるご質問')}</h2><div class="faq">${fq.map((q) => `<details class="faq__i"><summary>${esc(q.q)}</summary><div class="prose">${q.a}</div></details>`).join('')}</div></section>` : '';
  // 22/12: bang gia theo so phong ngu cho trang quan / chu de / Ha Noi (trang 1, khong loc, khong phai trang tong quan 1 toa nha):
  // gia pho bien + khoang giua tu chi muc can trong pham vi cua trang. Trang da co dinh so phong ngu -> chia dong theo quan.
  // Trang chu de ma Admin chua dat pham vi loc (danh sach la toan bo Ha Noi) -> KHONG in bang: so lieu se la cua ca Ha Noi duoi ten chu de.
  let ptRows = [], ptAll = null, byDistrict = false;
  const scoped = !params.alias || Object.keys(scope).length > 0;
  if (params.province && scoped && !filtered && r.page === 1 && r.source === 'index' && !toProject && String(ds?.loai) !== '4') {
    const units = inScope((aptIndex()?.items || []).filter((x) => x.dslug), scope);
    byDistrict = !!scope.beds;
    ptRows = byDistrict ? districtRows(units, { typical: true, nameOf: (slug, u) => dName(slug, lang, u.dname), hrefOf: districtHref }) : bedRows(units, { typical: true });
    if (ptRows.length >= 2) ptAll = groupStats(units, { typical: true }); else ptRows = [];
  }
  // Dong chu thich ty gia: dung 1 dong / trang, khi trang co so tien dong (the toa nha ban VI; cau tra loi FAQ ve gia va bang gia o ca 3 ngon ngu).
  const fxn = (vndOn(lang) && r.groups.length) || fq.some((q) => q.topic === 'price') || ptRows.some((x) => x.lo) ? fxNote(lang) : '';
  let ptab = '';
  if (ptRows.length) {
    const place = !params.alias ? t('Hà Nội', 'Hanoi', 'ハノイ') : oneDistrict ? dName(oneDistrict, lang, areaName) : '';
    const label = areaName && !wrongLang(lang, areaName) ? areaName : '';
    const by = byDistrict ? t('quận', 'district', 'エリア別') : t('số phòng ngủ', 'number of bedrooms', '間取り別');
    // Trang theo so phong ngu: ten lay tu so phong THAT cua bo loc (trang "Studio" cua Admin dang loc 1 phong ngu), khong lay nhan Admin.
    // Trang Studio (toi 49 m2) va trang 1 phong ngu (tu 50 m2) cung loc 1 phong ngu -> ghi ro dien tich de hai bang khong trung ten ma khac so.
    const nb = Number(scope.beds) || 0;
    const sz = scope.areaTo ? t(` (tới ${scope.areaTo} m²)`, ` (up to ${scope.areaTo} m²)`, `（${scope.areaTo}㎡以下）`) : scope.areaFrom ? t(` (từ ${scope.areaFrom} m²)`, ` (${scope.areaFrom} m² and up)`, `（${scope.areaFrom}㎡以上）`) : '';
    const heading = byDistrict
      ? t(`Giá thuê căn hộ ${nb} phòng ngủ${sz} theo quận`, `${nb}-bedroom apartment rents by district${sz}`, `${nb}LDK${sz}のエリア別賃料相場`)
      : place
      ? t(`Giá thuê căn hộ ${place.replace(/^(Quận|Huyện|Thị xã)\b/, (x) => x.toLowerCase())} theo ${by}`, `Apartment rents in ${place} by ${by}`, `${place}の${by}賃料相場`)
      : label ? t(`${label}: giá thuê theo ${by}`, `${label}: rents by ${by}`, `${label}：${by}の賃料相場`) : t(`Giá thuê theo ${by}`, `Rents by ${by}`, `${by}の賃料相場`);
    ptab = priceTableHtml(lang, { id: rentId(lang), cls: 'finder__ptab', hClass: 'finder__article-h', by: byDistrict ? 'district' : 'beds', typical: true, rows: ptRows, total: ptAll, updated: aptIndex()?.built, heading, after: fxn });
  }
  // 22/12: trang QUAN (pham vi dung 1 quan) -> khoi "Toa nha duoc tim nhieu" tro thang trang du an cua toa uu tien trong quan (data/priority-buildings.json).
  const topsHtml = oneDistrict ? priorityHtml(lang, priorityIn(oneDistrict, lang), dName(oneDistrict, lang, areaName)) : '';
  // 23/12 (viec 29): dong link chu sang khu lan can / trang so phong ngu / trang quan. Trang 1, khong loc, co pham vi that, khong phai trang tong quan 1 toa.
  const relHtml = params.alias && scoped && !filtered && r.page === 1 && r.source === 'index' && !toProject && String(ds?.loai) !== '4' && !(Number(ds?.loai) >= 90)
    ? pageLinksHtml(lang, { scope, district: oneDistrict, self: base, seen: art.html + ptab + faqHtml, districtHref }) : '';
  const pinsJson = safeJson({ pins: r.pagePins || r.pins, center: HANOI.center, zoom: HANOI.zoom, fit: true });
  // Script dau trang: dat kieu hien thi truoc khi ve (khong nhay mau). ?style=day|dusk de gui link so sanh; lua chon luu localStorage.
  // Giao dien sang (src/theme.mjs): ban do luon nen sang -> tat script nay va nut "Thu kieu" (giu code de bat lai khi PP_THEME=dark).
  const styleBoot = LIGHT ? '' : `<script>try{var s=new URLSearchParams(location.search).get('style');if(s==='day'||s==='dusk')localStorage.setItem('pp-finder-style',s);else s=localStorage.getItem('pp-finder-style');if(s==='day')document.body.classList.add('style-day')}catch(e){}</script>`;
  const body = `${styleBoot}<div class="finder" data-finder data-base="${esc(base)}" data-scope="${esc(params.alias || '')}">
  <section class="finder__panel" aria-labelledby="finder-h1">
    <div class="finder__head">
      ${crumbsHtml(lang, crumbs)}
      <h1 id="finder-h1" class="finder__h1">${esc(h1Main)}${h1Tail ? `<span class="finder__h1-tail"><span class="sr"> | </span>${esc(h1Tail)}${pgHtml}</span>` : pgHtml}</h1>
      ${pg ? `<p class="finder__first" data-first><a href="${esc(base + filterQs(f))}">${esc(t(`Về trang đầu: ${h1Main}`, `Back to page 1: ${h1Main}`, `1ページ目に戻る：${h1Main}`))}</a></p>` : intro ? `<p class="finder__intro">${esc(clip(intro, 320))}</p>` : ''}
    </div>
    ${filtersHtml(lang, f, { action: base, districtCounts: counts, lockDistrict, districtHref })}
    ${topsHtml}
    <p class="finder__sum" data-sum aria-live="polite">${esc(summaryText(lang, f, r))}</p>
    <div class="finder__results" data-results>${resultsHtml(lang, f, r, base, scoped && !!params.alias)}</div>
    ${ptab || fxn}
    ${relHtml}
    ${art.html ? `<section class="finder__article" aria-labelledby="art-h"><h2 id="art-h" class="finder__article-h">${esc(artHead)}</h2>${art.toc}<details class="finder__more" data-art><summary>${t('Đọc toàn bộ bài viết', 'Read the full article', '記事の全文を読む')}</summary><div class="prose">${art.html}</div></details></section>` : ''}
    ${faqHtml}
    ${await siteFooter(lang)}
  </section>
  <div class="finder__map">
    ${LIGHT ? '' : `<div class="stylesw" role="group" aria-label="${t('Thử kiểu hiển thị', 'Preview a style', '表示スタイルの比較')}"><span class="stylesw__k">${t('Thử kiểu', 'Style', 'スタイル')}</span><button type="button" data-style-set="dusk">${t('Bản đồ tối', 'Dark map', '暗い地図')}</button><button type="button" data-style-set="day">${t('Bản đồ sáng', 'Light map', '明るい地図')}</button></div>`}
    <div id="fmap" class="fmap" role="region" aria-label="${t('Bản đồ căn hộ', 'Map of residences', '物件マップ')}"></div>
    <p class="fmap__hint"><span class="hint-hover">${t('Mỗi nhãn là khoảng giá của một tòa nhà, từ thấp nhất đến cao nhất. Rê chuột vào nhãn, danh sách sẽ chạy tới tòa đó.', 'Each label is one building’s rent range, lowest to highest. Hover a label and the list jumps to that building.', '各ラベルは建物ごとの賃料の幅（最低〜最高）です。ラベルにカーソルを合わせると、リストの該当物件へ移動いたします。')}</span><span class="hint-touch">${t('Mỗi nhãn là giá thấp nhất của một tòa nhà · số căn đang trống. Chạm vào nhãn để xem tên và khoảng giá.', 'Each label is a building’s lowest rent · homes available. Tap a label for its name and full price range.', '各ラベルは建物ごとの最低賃料・空室数です。ラベルをタップすると、建物名と賃料の幅をご覧いただけます。')}</span></p>
  </div>
  <button class="finder__toggle btn btn--gold" type="button" data-view-toggle aria-pressed="false"><span class="v-map">${icon.map}${t('Bản đồ', 'Map', '地図')}</span><span class="v-list">${icon.list}${t('Danh sách', 'List', 'リスト')}</span></button>
</div>
<script type="application/json" id="finder-data">${pinsJson}</script>`;

  // 23/12/2026: ngay sua that cua trang khu vuc / trang dau moi tinh (Admin dataSelected.dateUpdate) -> CollectionPage.dateModified.
  // Chi trang 1 khong loc, tu canonical (noi bai Admin hien); trang canonical sang trang toa nha thi trang toa nha tu mang ngay cua no.
  const wp = params.province && !filtered && r.page === 1 && !toProject
    ? ldModified('CollectionPage', { url: canonical, name: title, lang, modified: ds?.dateUpdate }) : null;
  const html = await layout({
    lang, title, desc, canonical, alts, hreflang: !pg, robots, nav: params.province ? 'areas' : 'finder', app: true, map: true, body,
    css: ['map.css'], js: ['finder.js'], bodyClass: 'pg-finder',
    jsonld: [ldBreadcrumb(crumbs), ldItemList(r.groups.map((g) => ({ path: g.path, name: g.project })), h1), ...(wp ? [wp] : []),
      ...(fq.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: fq.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.text } })) }] : [])],
  });
  return { html };
}

export { ROOT };
