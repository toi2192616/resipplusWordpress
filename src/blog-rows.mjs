// Bai viet: id cua DONG BAN DICH (22/12/2026).
// Admin luu moi ban dich cua 1 bai thanh 1 dong rieng (idParent = id bai goc, lang = 'en' | 'ja'). API Blogs/GetDetail nhan ca id dong con
// -> truoc day /vi/blog/...-117 tra 200, <html lang="vi">, tu canonical, nhung ruot la ban tieng Nhat cua bai #109 (85 id, ~150 URL Google da thay).
// Nay: goi bang id dong con -> 301 MOT buoc ve bai goc o dung ngon ngu cua dong do: /{lang dong}/blog/{alias ngon ngu do cua bai goc}-{idParent}.
// Ngon ngu la, bai goc khong co / dang an / lai la dong con -> 404. Bai goc (idParent = 0 hoac null) khong dung toi.
// Ham thuan (khong goi API truc tiep) -> test/blog-rows.test.mjs.
import { paths, LANGS } from './i18n.mjs';

/** Muc trong danh sach bai viet (Blogs/GetIndex.listBlog, GetDetail.listLQ) la DONG BAN DICH cua bai khac -> khong hien (link toi no chi 301). */
export const isTranslationRow = (x) => { const p = Number(x?.idParent) || 0; return p > 0 && p !== Number(x.id); };

// id dong con da gap (trong bo nho): src/sitemap.mjs bo URL co id nay khoi sitemap_posts neu Admin lo liet ke.
const childIds = new Set();
export const noteChildPost = (id) => { const n = Number(id); if (n > 0) childIds.add(n); };
export const isChildPost = (id) => childIds.has(Number(id));

/**
 * d: result.data cua dong vua goi; id: id tren URL.
 * getParent(lang, idParent) -> data bai goc | null (khong co) | undefined (API loi).
 * Tra: null (khong phai dong con) | { redirect } | { notFound: true } | { unavailable: true }.
 */
export async function translationTarget(d, id, getParent) {
  const parent = Number(d?.idParent) || 0;
  if (parent <= 0 || parent === Number(id)) return null;
  noteChildPost(id);
  const lang = String(d.lang || '').trim().toLowerCase();
  if (!LANGS.includes(lang)) return { notFound: true };
  const p = await getParent(lang, parent);
  if (p === undefined) return { unavailable: true }; // API loi: khong ket luan (khong 404 nham, khong 301 nham)
  if (!p?.id || !p.title || Number(p.id) !== parent || Number(p.idParent) > 0 || p.isHienThi === false) return { notFound: true };
  const alias = String((lang === 'vi' ? p.aliasVi : lang === 'en' ? p.aliasEn : p.aliasJa) || '').trim();
  if (!alias) return { notFound: true };
  return { redirect: paths(lang).blog(alias, parent) };
}

// ---------- Khoi "Can ho cho thue theo khu" cuoi bai blog (23/12/2026)
// Nhieu bai blog khong co link nao sang trang cho thue -> cuoi MOI bai co 4 link trang quan cung ngon ngu (quan co nhieu can / nhieu nguoi tim).
// Chi link toi trang quan that (URL chinh tac trong menu); link roi ve trang loc "?district=" (noindex) thi bo.
export const BLOG_AREAS = ['ba-dinh-district', 'tay-ho-district', 'cau-giay-district', 'nam-tu-liem-district'];
const escHtml = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 27/12/2026 (viec 51): dau hang co them nut ca Ha Noi (all: true, vien vang dong). Khong con quan nao hop le thi khong co khoi, du con nut nay.
/** areas: [{ name, href, n (so can dang cho thue, 0 = khong ghi), all }] -> HTML; khong con quan nao hop le -> ''. */
export function blogAreasHtml(lang, areas) {
  const list = (areas || []).filter((a) => a && a.name && /^\/(vi|en|ja)\/[^?#]+$/.test(a.href || ''));
  if (!list.some((a) => !a.all)) return '';
  const t = (vi, en, ja) => (lang === 'vi' ? vi : lang === 'ja' ? ja : en);
  const count = (n) => (n > 0 ? `<small>${t(`${n.toLocaleString('vi-VN')} căn`, `${n.toLocaleString('en-US')} ${n === 1 ? 'home' : 'homes'}`, `${n.toLocaleString('en-US')}件`)}</small>` : '');
  return `<section class="art__areas" aria-labelledby="areas-h">
      <h2 id="areas-h" class="art__areas-h">${t('Căn hộ cho thuê theo khu', 'Apartments for rent by district', 'エリア別の賃貸アパート')}</h2>
      <ul class="art__areas-l">${list.map((a) => `<li${a.all ? ' class="is-all"' : ''}><a href="${escHtml(a.href)}">${escHtml(a.name)}${count(Number(a.n) || 0)}</a></li>`).join('')}</ul>
    </section>`;
}
