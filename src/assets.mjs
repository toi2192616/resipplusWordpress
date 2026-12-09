// Tai nguyen tinh trong public/ (9/12/2026, toi uu tai trang):
// - URL co ?v=<ma noi dung> -> trinh duyet/Cloudflare giu 1 nam (immutable); sua file = ma doi = URL moi, khong lo ban cu.
// - CSS cua 1 trang gop thanh 1 file (/assets/css/b.css?f=fonts,site,map&v=..): 1 yeu cau chan hien thi thay vi 3-6.
// - Noi dung + ban nen (br/gzip) giu trong bo nho, chi doc/nen lai khi file doi (kich thuoc hoac gio sua).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const CSS_NAME = /^[a-z0-9-]+$/;
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex').slice(0, 10);

function stamp(abs) {
  try { const s = fs.statSync(abs); return s.isFile() ? `${s.size}:${Math.round(s.mtimeMs)}` : ''; } catch { return ''; }
}

const memo = new Map(); // key -> { st, body, ver, etag, gz, br }
function entry(key, st, build) {
  let e = memo.get(key);
  if (!e || e.st !== st) {
    const body = build();
    const ver = md5(body);
    e = { st, body, ver, etag: `W/"${ver}"`, gz: null, br: null };
    memo.set(key, e);
    if (memo.size > 400) memo.delete(memo.keys().next().value);
  }
  return e;
}

function fileEntry(abs) {
  const st = stamp(abs);
  return st ? entry(abs, st, () => fs.readFileSync(abs)) : null;
}

// Ten CSS khong nam trong public/css (thu vien ngoai giu nguyen file goc).
const CSS_ALIAS = { leaflet: 'vendor/leaflet-1.9.4/leaflet.min.css' };

function bundleEntry(names) {
  if (!names.length || names.length > 12 || !names.every((n) => CSS_NAME.test(n))) return null;
  const files = names.map((n) => path.join(PUBLIC, CSS_ALIAS[n] || path.join('css', `${n}.css`)));
  const st = files.map(stamp);
  if (st.some((x) => !x)) return null;
  return entry(`css:${names.join(',')}`, st.join('|'), () => Buffer.from(files.map((f) => fs.readFileSync(f, 'utf8')).join('\n')));
}

/** URL co phien ban cho 1 file trong public/, vd asset('js/site.js') -> /assets/js/site.js?v=1a2b3c4d5e */
export function asset(rel) {
  const e = fileEntry(path.join(PUBLIC, rel));
  return `/assets/${rel}${e ? `?v=${e.ver}` : ''}`;
}

/** URL 1 file CSS gop tu public/css/<ten>.css theo dung thu tu; ten trung bi bo. */
export function cssBundle(names) {
  const list = [...new Set(names.map((n) => String(n).replace(/\.css$/, '')))];
  const e = bundleEntry(list);
  return `/assets/css/b.css?f=${list.join(',')}${e ? `&v=${e.ver}` : ''}`;
}

/** File tinh cho 1 yeu cau /assets/...: { ext, e } hoac null (khong co / ten khong hop le). */
export function staticEntry(pathname, query) {
  if (pathname === '/assets/css/b.css') {
    const e = bundleEntry(String(query.get('f') || '').split(',').filter(Boolean));
    return e ? { ext: '.css', e } : null;
  }
  let rel;
  try { rel = decodeURIComponent(pathname.replace(/^\/assets\//, '')); } catch { return null; }
  const abs = path.normalize(path.join(PUBLIC, rel));
  if (!abs.startsWith(PUBLIC + path.sep)) return null;
  const e = fileEntry(abs);
  return e ? { ext: path.extname(abs).toLowerCase(), e } : null;
}

/** Ban nen (nho lai sau lan dau). kind: 'br' | 'gzip'. */
export function compressed(e, kind) {
  if (kind === 'br') return e.br || (e.br = zlib.brotliCompressSync(e.body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: e.body.length } }));
  return e.gz || (e.gz = zlib.gzipSync(e.body, { level: 9 }));
}
