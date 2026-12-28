// Lam sach HTML tu CKEditor (mo ta toa nha, bai viet SEO): bo script/style/iframe/form, thuoc tinh on*, url javascript:, chuan hoa anh.
import { ADMIN, esc, youtubeId } from './util.mjs';
import { extractInlineImages } from './inline-img.mjs';
import { knownImgSize } from './img-size.mjs';

const SITE = /^https?:\/\/(?:www\.)?propertyplus\.com\.vn(?=\/|$)/i;

// 11/12/2026 (site-audit A001: 28 trang, co trang 50 anh khong co alt): anh trong bai Admin thieu thuoc tinh alt -> lay chu tu ten file
// neu co nghia ("vinhomes-skylake-ho-boi.jpg" -> "vinhomes skylake ho boi"), con lai alt="" (anh trang tri, hop le cho trinh doc man hinh).
function altFromSrc(attrs) {
  const src = (/\ssrc\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs) || [])[2] || '';
  let n = src.split(/[?#]/)[0].split('/').pop() || '';
  try { n = decodeURIComponent(n); } catch { /* giu nguyen */ }
  n = n.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_+.]+/g, ' ').replace(/\b(img|image|anh|photo|screenshot|untitled|copy|final|edit(ed)?|resize[d]?|\d+x\d+)\b/gi, ' ')
    .replace(/\b[0-9a-f]{12,}\b/gi, ' ').replace(/\b\d+\b/g, ' ').replace(/\s+/g, ' ').trim();
  const words = n.split(' ').filter((w) => /\p{L}{2,}/u.test(w));
  return words.length >= 2 ? n.replace(/["<>&]/g, '').slice(0, 120) : '';
}

export function cleanHtml(html) {
  let s = String(html || '');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<(script|style|iframe|object|embed|form|link|meta)\b[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<(script|style|iframe|object|embed|form|link|meta|input|button)\b[^>]*>/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/\s(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, ' $1="#"');
  s = s.replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '');
  // Anh duong dan tuong doi cua Admin ("Files/..." hoac "/Files/...") -> URL day du
  s = s.replace(/(<img\b[^>]*?\ssrc\s*=\s*)("|')(?!https?:|data:|\/\/)\/?([^"']+)\2/gi, (m, pre, q, u) => `${pre}${q}${ADMIN}/${u}${q}`);
  // Anh Admin ghi nham ten mien web ("https://propertyplus.com.vn/Files/...", vd. trang Chinh sach) -> 404 ca tren web chinh; file nam o Admin.
  s = s.replace(/(<img\b[^>]*?\ssrc\s*=\s*)("|')https?:\/\/(?:www\.)?propertyplus\.com\.vn\/(Files\/[^"']+)\2/gi, (m, pre, q, u) => `${pre}${q}${ADMIN}/${u}${q}`);
  // (bo ca dau "/" tu dong cua <img ... />, neu khong thanh <img ... / loading=...>)
  // 22/12/2026 (site-audit A002): anh Admin da do duoc kich thuoc that (src/img-size.mjs) -> them width/height, het nhay bo cuc.
  s = s.replace(/<img\b([^>]*)>/gi, (m, attrs) => {
    const a = attrs.replace(/\s(width|height|loading|decoding)\s*=\s*("[^"]*"|'[^']*'|\d+|[a-z]+)/gi, '').replace(/\s*\/\s*$/, '');
    const wh = knownImgSize((/\ssrc\s*=\s*("([^"]*)"|'([^']*)')/i.exec(a) || [])[2] || '');
    return `<img${a}${/\salt\s*=/i.test(attrs) ? '' : ` alt="${altFromSrc(attrs)}"`}${wh ? ` width="${wh[0]}" height="${wh[1]}"` : ''} loading="lazy" decoding="async">`;
  });
  // Anh base64 dan thang trong bai -> file rieng /media/i/... (HTML nhe, anh tai luoi), xem src/inline-img.mjs.
  s = extractInlineImages(s);
  // Lien ket noi bo (propertyplus.vn) -> duong dan tuong doi, mo cung tab (giu suc manh lien ket noi bo);
  // lien ket ra ngoai -> tab moi + noopener.
  s = s.replace(/<a\b([^>]*?)href\s*=\s*("|')(https?:[^"']*)\2([^>]*)>/gi, (m, a, q, url, b) => {
    if (SITE.test(url)) {
      const rel = url.replace(SITE, '') || '/';
      return `<a${a}href=${q}${rel.length > 1 ? rel.replace(/\/+(?=$|[?#])/, '') : rel}${q}${b.replace(/\s(target|rel)\s*=\s*("[^"]*"|'[^']*')/gi, '')}>`;
    }
    return `<a${a}href=${q}${url}${q}${b.replace(/\s(target|rel)\s*=\s*("[^"]*"|'[^']*')/gi, '')} rel="noopener" target="_blank">`;
  });
  // id trung trong noi dung Admin (vd. 2 lan id="my_content") -> giu lan dau, bo cac lan sau (HTML hop le, muc luc van tro dung).
  const seen = new Set();
  s = s.replace(/\sid\s*=\s*("([^"]*)"|'([^']*)')/gi, (m, q, a, b) => { const id = a ?? b; if (seen.has(id)) return ''; seen.add(id); return m; });
  return s;
}

const VIDEO = /^(https?:)?\/\/(www\.)?(youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/)/i;

/** So cot cua bang bat dau o vi tri at (tinh ca colspan). Co bang long ben trong -> 9: coi nhu bang rong. */
function tableCols(s, at) {
  const end = s.toLowerCase().indexOf('</table', at), t = s.slice(at + 6, end < 0 ? undefined : end);
  if (/<table\b/i.test(t)) return 9;
  return Math.max(0, ...t.split(/<tr\b/i).slice(1).map((row) => (row.match(/<t[dh]\b[^>]*>/gi) || []).reduce((n, c) => n + (Number((/\scolspan\s*=\s*["']?(\d+)/i.exec(c) || [])[1]) || 1), 0)));
}

/** Dong chu tro "Link: https://www.youtube.com/watch?v=..." ngay duoi video cung ma (khong bam duoc) -> an. Dong co the <a>, video khac, video chua nhung o tren -> giu. */
function dropVideoLines(s, vids) {
  const ids = vids.map(youtubeId);
  return s.replace(/<p\b[^>]*>((?:(?!<\/?p\b)[\s\S])*)<\/p>/gi, (m, inner, at) => {
    if (/<(?:a|img)\b|%%VIDEO/i.test(inner)) return m;
    const id = youtubeId((/^(?:(?:link|video)[^:：]{0,12}[:：]\s*)?(https?:\/\/\S+)$/i.exec(plainText(inner).trim()) || [])[1]);
    const i = id ? ids.indexOf(id) : -1, up = i < 0 ? -1 : s.indexOf(`%%VIDEO${i}%%`);
    return up >= 0 && up < at ? '' : m;
  });
}

/** Bai blog: nhu cleanHtml nhung giu video YouTube/Vimeo (khung 16:9), bang cuon ngang trong khung, bo doan rong cua CKEditor.
 *  title: ten bai -> ten khung video (viec 69, truoc do moi khung deu la "Video"); tu video thu hai them so thu tu. */
export function cleanArticle(html, { title = '' } = {}) {
  const vids = [];
  let s = String(html || '').replace(/<iframe\b([^>]*)>(?:\s*<\/iframe>)?/gi, (m, attrs) => {
    const src = (attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    if (!VIDEO.test(src)) return '';
    vids.push(src.startsWith('//') ? 'https:' + src : src);
    return `%%VIDEO${vids.length - 1}%%`;
  });
  s = cleanHtml(s);
  if (vids.length) s = dropVideoLines(s, vids);
  s = s.replace(/<p[^>]*>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '');
  // Bang tu 2 cot tro xuong vua man hinh dien thoai -> khong ep rong toi thieu 520px (viec 39).
  s = s.replace(/<table\b/gi, (m, at, all) => `<div class="table-scroll${tableCols(all, at) <= 2 ? ' table-scroll--fit' : ''}"><table`).replace(/<\/table>/gi, '</table></div>');
  return s.replace(/%%VIDEO(\d+)%%/g, (m, i) => `<div class="video-embed"><iframe src="${vids[Number(i)].replace(/"/g, '&quot;')}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="${esc(title || 'Video')}${Number(i) ? ` (${Number(i) + 1})` : ''}"></iframe></div>`);
}

// ---------- Cau truc bai viet chuan SEO (8/12/2026): muc luc + neo tieu de + phan cap tieu de dung ----------
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/;
const ACC = { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303', uml: '\u0308' };
const plainText = (h) => String(h).replace(/<[^>]+>/g, '')
  .replace(/&([a-z])(acute|grave|circ|tilde|uml);/gi, (m, c, k) => (c + ACC[k.toLowerCase()]).normalize('NFC'))
  .replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&[a-z]+;|&#\d+;/gi, ' ');
const deaccent = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

/** Neo doc duoc cho tieu de: "1. Can ho cho thue tai Vinhomes" -> "can-ho-cho-thue-tai-vinhomes"; tieng Nhat -> "muc-3". */
function headingId(text, n, used) {
  const plain = plainText(String(text).replace(/&(?:rsquo|lsquo|#0?39|#8217);|['’‘]/gi, '')).trim(); // "Children's" -> "childrens"
  let base = CJK.test(plain) ? '' : deaccent(plain).toLowerCase()
    .replace(/^\s*\d+(?:\.\d+)*(?:[.)]|\s*[-–:])\s*/, '') // bo so thu tu dau dong "1." / "4.1." (giu "2025 ...")
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (base.length > 60) base = base.slice(0, 60).replace(/-[^-]*$/, '');
  if (base.length < 3) base = `muc-${n}`;
  let id = base, k = 2;
  while (used.has(id)) id = `${base}-${k++}`;
  used.add(id);
  return id;
}

/**
 * Bai viet Admin (da qua cleanHtml) -> { html, toc }:
 * - bo <span> rong do CKEditor de lai (sau khi da bo style);
 * - tieu de chuan hoa cap: cap nho nhat trong bai -> `base` (vd. 3 khi bai nam duoi mot H2 cua trang), khong nhay cap, khong H1 thu hai;
 * - bo <strong>/<b> va &nbsp; trong tieu de, bo tieu de rong, gan id doc duoc (giu id co san);
 * - chuoi doan "• ..." -> danh sach <ul> that; anh + chu thich nghieng ngay duoi -> <figure>/<figcaption>;
 * - muc luc (2 cap, lui dau dong cap 2) khi co tu 2 tieu de chinh va bai chua tu co muc luc (lien ket "#...").
 */
// 23/12/2026 - tuy chon cho BAI BLOG (mac dinh = hanh vi cu cua trang toa nha / trang khu vuc):
//   base: null  -> khong doi cap tieu de;  tidy: false -> khong go <span>, khong doi gach dau dong / chu thich anh (bai blog giu nguyen trinh bay);
//   tocMin: so tieu de cap cao nhat toi thieu de co muc luc (mac dinh 2);  tocDepth: 1 = chi cap cao nhat, 2 = them cap ke (mac dinh);
//   fold: so -> muc luc dang <details> gon: mo san khi so muc <= fold, nhieu hon thi thu lai con 1 dong (khong day bai xuong qua xa tren dien thoai).
export function structureArticle(html, { lang = 'en', base = 2, reserve = [], tidy = true, tocMin = 2, tocDepth = 2, fold = 0 } = {}) {
  let s = String(html || '');
  if (!s.trim()) return { html: '', toc: '' };
  let prev;
  if (tidy) do { prev = s; s = s.replace(/<span\b(?![^>]*\bid\s*=)[^>]*>((?:(?!<\/?span\b)[\s\S])*)<\/span>/gi, '$1'); } while (s !== prev);

  const levels = [...s.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  const off = levels.length && base ? base - Math.min(...levels) : 0;
  if (off) s = s.replace(/<(\/?)h([1-6])\b/gi, (m, c, n) => `<${c}h${Math.min(6, Number(n) + off)}`);

  // reserve (22/12/2026): id cua cac khoi khac tren trang (vd bang gia #gia-thue). Tieu de bai "Giá thuê" truoc day cung ra id="gia-thue"
  // -> trung id, link #gia-thue nhay sai cho. Tieu de trung se thanh "gia-thue-2"; id Admin tu dat ma trung cung bi doi.
  const held = new Set(reserve);
  const used = new Set([...held, ...[...s.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1])]);
  const items = [];
  let n = 0;
  s = s.replace(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (m, lv, attrs, inner) => {
    const x = inner.replace(/&nbsp;|\u00a0/gi, ' ').replace(/<\/?(?:strong|b)\b[^>]*>/gi, '').replace(/<br\s*\/?>/gi, ' ').replace(/\s+/g, ' ').trim();
    const text = x.replace(/<[^>]+>/g, '').trim();
    if (!plainText(text).trim()) return '';
    n++;
    let id = (attrs.match(/\sid\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (id && held.has(id)) { attrs = attrs.replace(/\sid\s*=\s*["'][^"']*["']/i, ''); id = ''; }
    if (!id) { id = headingId(text, n, used); attrs += ` id="${id}"`; }
    items.push({ lv: Number(lv), id, text });
    return `<h${lv}${attrs}>${x}</h${lv}>`;
  });

  const BUL = /<p[^>]*>\s*(?:&bull;|•|&#8226;)(?:&nbsp;|\s)*((?:(?!<\/p>)[\s\S])*)<\/p>/.source;
  if (tidy) s = s.replace(new RegExp(`(?:${BUL}\\s*){2,}`, 'gi'), (block) => `<ul>${[...block.matchAll(new RegExp(BUL, 'gi'))].map((m) => `<li>${m[1].trim()}</li>`).join('')}</ul>\n`);
  // (anh co the nam trong <em>/<strong> thua cua CKEditor, hoac trong mot lien ket - giu lien ket)
  if (tidy) s = s.replace(/<p[^>]*>\s*(?:<(?:em|i|strong|b)>\s*)*((?:<a\b[^>]*>\s*)?<img\b[^>]*>(?:\s*<\/a>)?)\s*(?:<\/(?:em|i|strong|b)>\s*)*<\/p>\s*<p[^>]*>\s*<(em|i)>((?:(?!<\/?(?:p|em|i|img)\b)[\s\S]){1,240})<\/\2>\s*<\/p>/gi, (m, img, tag, cap) => `<figure>${img}<figcaption>${cap.trim()}</figcaption></figure>`);

  let toc = '';
  const top = items.length ? Math.min(...items.map((i) => i.lv)) : 0;
  const tops = items.filter((i) => i.lv === top).length;
  if (tops >= Math.max(2, tocMin) && !/<a\b[^>]*href\s*=\s*["']#/i.test(s)) {
    const tree = [];
    for (const it of items.filter((i) => i.lv <= top + (tocDepth > 1 ? 1 : 0))) {
      if (it.lv === top || !tree.length) tree.push({ ...it, kids: [] });
      else tree[tree.length - 1].kids.push(it);
    }
    const li = (it) => `<li><a href="#${it.id}">${it.text}</a>${it.kids && it.kids.length ? `<ol class="toc__l">${it.kids.map(li).join('')}</ol>` : ''}</li>`;
    const label = lang === 'vi' ? 'Mục lục' : lang === 'ja' ? '目次' : 'Contents';
    toc = fold > 0
      ? `<nav class="toc toc--fold" aria-label="${label}" data-toc><details${tree.length <= fold ? ' open' : ''}><summary class="toc__h">${label}<span class="toc__n">${tree.length}</span></summary><ol class="toc__l">${tree.map(li).join('')}</ol></details></nav>`
      : `<nav class="toc" aria-labelledby="toc-h" data-toc><p class="toc__h" id="toc-h">${label}</p><ol class="toc__l">${tree.map(li).join('')}</ol></nav>`;
  }
  return { html: s, toc };
}
