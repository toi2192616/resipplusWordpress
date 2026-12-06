// Chuyen bang chuyen huong URL cu cua theme WP Resi (inc/legacy-redirects-data.php) -> data/legacy-redirects.json.
// Chay: node tools/import-legacy-redirects.mjs [duong-dan-file-php]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2] || 'D:/SoureceCode/PropertyResiWorPress/wp-content/themes/propertyplus-resi/inc/legacy-redirects-data.php';
const php = fs.readFileSync(src, 'utf8');
const out = {};
for (const line of php.split(/\r?\n/)) {
  const m = line.match(/^\s*'([^']*)'\s*=>\s*'([^']*)',?\s*$/);
  if (m) out[m[1]] = m[2];
}
fs.writeFileSync(path.join(ROOT, 'data', 'legacy-redirects.json'), JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, 'dong');
