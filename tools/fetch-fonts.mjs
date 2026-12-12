// Tai phong chu tu Google Fonts ve public/fonts (tu luu, khong goi Google khi chay) va tao public/css/fonts.css.
// Giu cac nhom ky tu vietnamese + latin-ext + latin (unicode-range) de trinh duyet chi tai nhom can dung.
// Shippori Mincho (tieu de tieng Nhat) khong tai o day: bo chu Nhat ~120 lat/do dam, nap tu Google chi tren trang /ja.
// Chay: node tools/fetch-fonts.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'fonts');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const FAMILIES = [
  ['Prata', 'family=Prata'],
  ['Be Vietnam Pro', 'family=Be+Vietnam+Pro:wght@400;500;600'],
];
const KEEP = new Set(['vietnamese', 'latin-ext', 'latin']);
// unicode-range "U+0100-02BA, U+0304" <-> [[0x100,0x2ba],[0x304,0x304]]
const parseRange = (s) => s.split(',').map((x) => x.trim().replace(/^U\+/i, '')).filter(Boolean)
  .map((x) => { const [a, b] = x.split('-'); return [parseInt(a, 16), parseInt(b || a, 16)]; });
const fmtRange = (rs) => rs.map(([a, b]) => 'U+' + a.toString(16).toUpperCase().padStart(4, '0') + (b > a ? '-' + b.toString(16).toUpperCase().padStart(4, '0') : '')).join(', ');
function minusRange(rs, cut) {
  let out = rs.map((r) => r.slice());
  for (const [ca, cb] of cut) out = out.flatMap(([a, b]) => (cb < a || ca > b ? [[a, b]] : [a < ca ? [a, ca - 1] : null, b > cb ? [cb + 1, b] : null].filter(Boolean)));
  return out;
}

fs.mkdirSync(OUT, { recursive: true });
let css = '/* Tao boi tools/fetch-fonts.mjs - khong sua tay. */\n';
// Khoi vietnamese dat CUOI file (12/12/2026): unicode-range cua latin-ext trung voi vietnamese (d/o'/u'/a(/y~...); khi trung,
// trinh duyet dung khoi khai bao SAU -> thu tu Google (vietnamese, latin-ext, latin) lam trang tieng Viet tai them 3 file latin-ext
// (~40 KB, truoc LCP) du file vietnamese da co du cac chu do.
let tail = '';
for (const [name, q] of FAMILIES) {
  const r = await fetch(`https://fonts.googleapis.com/css2?${q}&display=swap`, { headers: { 'User-Agent': UA } });
  const src = await r.text();
  const blocks = src.split('/* ').slice(1);
  for (const b of blocks) {
    const subset = b.slice(0, b.indexOf(' */')).trim();
    if (!KEEP.has(subset)) continue;
    const face = b.slice(b.indexOf('@font-face'));
    const url = face.match(/url\((https:[^)]+\.woff2)\)/)?.[1];
    const weight = face.match(/font-weight:\s*(\d+)/)?.[1] || '400';
    if (!url) continue;
    const file = `${name.toLowerCase().replace(/\s+/g, '-')}-${weight}-${subset}.woff2`;
    const buf = Buffer.from(await (await fetch(url, { headers: { 'User-Agent': UA } })).arrayBuffer());
    fs.writeFileSync(path.join(OUT, file), buf);
    const out = `/* ${subset} */\n` + face.replace(url, `/assets/fonts/${file}`).trim() + '\n';
    if (subset === 'vietnamese') tail += out; else css += out;
    console.log(file, buf.length);
  }
}
// Cat khoi dai latin-ext moi ky tu da co trong vietnamese/latin cung font + do dam (12/12/2026): Google de latin-ext trung
// d/o'/u'/a(/y~... -> trang tieng Viet van tai them latin-ext neu file vietnamese chua kip ve luc ve chu lan dau.
let out = css + tail;
const blocks = out.split(/(?=\/\* (?:vietnamese|latin-ext|latin) \*\/\n)/);
const faceKey = (b) => [/font-family: '([^']+)'/, /font-weight: (\d+)/, /font-style: (\w+)/].map((re) => (b.match(re) || [])[1]).join('|');
const rangeOf = (b) => (b.match(/unicode-range: ([^;]+);/) || [])[1] || '';
const have = {};
for (const b of blocks) if (/^\/\* (vietnamese|latin) \*\//.test(b)) (have[faceKey(b)] = have[faceKey(b)] || []).push(...parseRange(rangeOf(b)));
out = blocks.map((b) => (b.startsWith('/* latin-ext */') ? b.replace(/unicode-range: [^;]+;/, 'unicode-range: ' + fmtRange(minusRange(parseRange(rangeOf(b)), have[faceKey(b)] || [])) + ';') : b)).join('');
fs.writeFileSync(path.join(ROOT, 'public', 'css', 'fonts.css'), out);
console.log('-> public/css/fonts.css');
