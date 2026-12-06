// Lam sach HTML tu CKEditor (mo ta toa nha, bai viet SEO): bo script/style/iframe/form, thuoc tinh on*, url javascript:, chuan hoa anh.
import { ADMIN } from './util.mjs';

const SITE = /^https?:\/\/(?:www\.)?propertyplus\.com\.vn(?=\/|$)/i;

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
  s = s.replace(/<img\b([^>]*)>/gi, (m, attrs) => `<img${attrs.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|\d+)/gi, '')} loading="lazy" decoding="async">`);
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

/** Bai blog: nhu cleanHtml nhung giu video YouTube/Vimeo (khung 16:9), bang cuon ngang trong khung, bo doan rong cua CKEditor. */
export function cleanArticle(html) {
  const vids = [];
  let s = String(html || '').replace(/<iframe\b([^>]*)>(?:\s*<\/iframe>)?/gi, (m, attrs) => {
    const src = (attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    if (!VIDEO.test(src)) return '';
    vids.push(src.startsWith('//') ? 'https:' + src : src);
    return `%%VIDEO${vids.length - 1}%%`;
  });
  s = cleanHtml(s);
  s = s.replace(/<p[^>]*>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '');
  s = s.replace(/<table\b/gi, '<div class="table-scroll"><table').replace(/<\/table>/gi, '</table></div>');
  return s.replace(/%%VIDEO(\d+)%%/g, (m, i) => `<div class="video-embed"><iframe src="${vids[Number(i)].replace(/"/g, '&quot;')}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="Video"></iframe></div>`);
}
