// Ngon ngu + duong dan. GIU NGUYEN he thong URL cua propertyplus.com.vn (SEO):
//   - Moi trang co tien to /vi | /en | /ja, KHONG co "/" cuoi. "/" = trang chu tieng Anh, "/en" 301 -> "/".
//   - Goc danh sach: vi "cho-thue-can-ho", en/ja "rental-apartment".
//   - Toa nha: /{lang}/{root}/{tinh}/{quan}/{alias}-{id}; can ho: /{lang}/{root}/{tinh}/{quan}/{du-an}/{id}
//   - Ve chung toi: vi "ve-chung-toi", en/ja "about-us"; lien he: vi "lien-he", en/ja "contact".
//   - Du an cua chung toi: vi "du-an-cua-chung-toi", en/ja "our-residences".
//   - Dung chung moi ngon ngu: blogs, blog, buildings, danh-sach-yeu-thich, service, owner, easy-living, author, street.
export const LANGS = ['en', 'vi', 'ja'];
export const DEFAULT_LANG = 'en';

/** t(vi, en, ja): ja thieu -> dung en (giong pplus_t cua theme goc). */
export const tFor = (lang) => (vi, en, ja) => (lang === 'vi' ? vi : lang === 'ja' ? (ja ?? en) : en);

export const ROOT = { vi: 'cho-thue-can-ho', en: 'rental-apartment', ja: 'rental-apartment' };
export const ABOUT = { vi: 've-chung-toi', en: 'about-us', ja: 'about-us' };
export const CONTACT = { vi: 'lien-he', en: 'contact', ja: 'contact' };
// "Du an cua chung toi" (8/12/2026): dong can ho chung cu cao cap van hanh bang dich vu Property Plus.
export const OURS = { vi: 'du-an-cua-chung-toi', en: 'our-residences', ja: 'our-residences' };
export const LOCALE = { vi: 'vi_VN', en: 'en_US', ja: 'ja_JP' };
export const NUM_LOCALE = { vi: 'vi-VN', en: 'en-US', ja: 'ja-JP' };

export function paths(lang) {
  const pre = '/' + lang;
  const root = `${pre}/${ROOT[lang]}`;
  return {
    pre, root,
    home: lang === 'en' ? '/' : pre,
    list: root,
    province: (p) => `${root}/${p}`,
    landing: (p, a) => `${root}/${p}/${a}`,
    blogs: `${pre}/blogs`,
    blog: (alias, id) => `${pre}/blog/${alias}-${id}`,
    about: `${pre}/${ABOUT[lang]}`,
    aboutSub: (alias, id) => `${pre}/${ABOUT[lang]}/${alias}-${id}`,
    contact: `${pre}/${CONTACT[lang]}`,
    ours: `${pre}/${OURS[lang]}`,
    favourite: `${pre}/danh-sach-yeu-thich`,
    buildings: `${pre}/buildings`,
    service: (slug) => `${pre}/service/${slug}`,
    owner: (slug) => `${pre}/owner/${slug}`,
    easyLiving: (id) => `${pre}/easy-living/${id}`,
  };
}

/** Duong dan cua 1 trang o ngon ngu khac (cung cau truc, chi doi goc). Chi dung cho trang khong co alias rieng theo ngon ngu. */
export function swapRoot(path, from, to) {
  const segs = path.split('/');
  // segs[0] = '', segs[1] = lang, segs[2] = root
  if (segs[1] === from) segs[1] = to;
  const map = { [ROOT[from]]: ROOT[to], [ABOUT[from]]: ABOUT[to], [CONTACT[from]]: CONTACT[to], [OURS[from]]: OURS[to] };
  if (segs[2] && map[segs[2]]) segs[2] = map[segs[2]];
  const out = segs.join('/');
  return to === 'en' && out === '/en' ? '/' : out;
}

/** Tach "{alias}-{id}" (id la so sau dau "-" cuoi cung). */
export function parseAliasId(seg) {
  const m = String(seg || '').match(/^(.*)-(\d+)$/);
  return m ? { alias: m[1], id: Number(m[2]) } : { alias: seg, id: 0 };
}

/** "/vi/..." -> { lang:'vi', path:'/...' }. Khong co tien to -> { lang:'en', prefixed:false }. */
export function splitLang(pathname) {
  const m = pathname.match(/^\/(vi|en|ja)(\/.*)?$/);
  if (m) return { lang: m[1], path: m[2] || '/', prefixed: true };
  return { lang: DEFAULT_LANG, path: pathname, prefixed: false };
}
