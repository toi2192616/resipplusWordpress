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

fs.mkdirSync(OUT, { recursive: true });
let css = '/* Tao boi tools/fetch-fonts.mjs - khong sua tay. */\n';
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
    css += `/* ${subset} */\n` + face.replace(url, `/assets/fonts/${file}`).trim() + '\n';
    console.log(file, buf.length);
  }
}
fs.writeFileSync(path.join(ROOT, 'public', 'css', 'fonts.css'), css);
console.log('-> public/css/fonts.css');
