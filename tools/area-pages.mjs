#!/usr/bin/env node
// Cap nhat data/area-pages.json (dong link chu, src/area-links.mjs) khi Admin them / doi trang khu vuc, so phong ngu, loai hinh.
//   node tools/area-pages.mjs            chi so sanh, in khac biet (khong ghi)
//   node tools/area-pages.mjs --write    ghi pham vi + alias moi; NHAN (label) giu nguyen, trang moi chua co nhan thi in ra de nguoi viet
// Nguon: sitemap_type cua web chinh (co du ca trang khong nam trong menu) -> Reference/GetIndex tung trang. Khoang 45 lan GET, chay tuan tu.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
process.env.PP_INDEX = '0'; process.env.PP_COPY_MB = '0'; // khong quet chi muc, khong ghi ban luu
const { getReference, getRedirectMap } = await import('../src/api.mjs');
const { landingScope } = await import('../src/finder-query.mjs');
const { finalPath } = await import('../src/redirects.mjs');
const { paths } = await import('../src/i18n.mjs');
const FILE = fileURLToPath(new URL('../data/area-pages.json', import.meta.url)), LANGS = ['vi', 'en', 'ja'];
const old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { pages: [] };
const xml = await (await fetch('https://propertyplus.com.vn/sitemaps/sitemap_type.xml', { headers: { 'User-Agent': 'Mozilla/5.0' } })).text();
const aliases = [...new Set([...xml.matchAll(/<loc>https:\/\/propertyplus\.com\.vn\/en\/rental-apartment\/ha-noi\/([^<]+)<|<loc>https:\/\/propertyplus\.com\.vn\/ja\/rental-apartment\/ha-noi\/([^<]+)</g)]
  .map((m) => (m[1] ? 'en|' : 'ja|') + decodeURIComponent(m[1] || m[2])))].filter((x) => !/-district$/.test(x));
const redirects = await getRedirectMap(), found = new Map();
for (const k of aliases) {
  const [lang, a] = k.split('|'), r = await getReference(lang, 'ha-noi', a), d = r?.dataSelected;
  if (!d) { console.log('khong co ban ghi:', k); continue; }
  if (found.has(d.id)) continue;
  const scope = landingScope(r, a); delete scope.sort;
  const kind = String(d.loai) === '9' ? 'beds' : scope.box ? 'area' : Object.keys(scope).join() === 'type' ? 'type' : '';
  if (!kind) continue; // trang theo nhu cau (view ho, khu cong nghiep, gia re...): vung qua rong, khong dung lam dich
  const alias = {};
  for (const l of LANGS) {
    const v = String((l === 'vi' ? d.aliasVi : l === 'en' ? d.aliasEn : d.aliasJa) || '').trim();
    const own = l === lang ? d : v && (await getReference(l, 'ha-noi', v))?.dataSelected;
    if (v && own && own.isIndex !== false && !finalPath(paths(l).landing('ha-noi', encodeURIComponent(v)), redirects)) alias[l] = v;
  }
  found.set(d.id, { id: d.id, kind, alias, label: old.pages.find((x) => x.id === d.id)?.label || {}, scope });
}
const next = [...found.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id);
for (const x of next) {
  const o = old.pages.find((y) => y.id === x.id);
  if (!o) console.log('MOI  ', x.id, x.kind, JSON.stringify(x.alias));
  else if (JSON.stringify([o.alias, o.scope]) !== JSON.stringify([x.alias, x.scope])) console.log('DOI  ', x.id, JSON.stringify([o.alias, o.scope]), '->', JSON.stringify([x.alias, x.scope]));
  for (const l of LANGS) if (x.alias[l] && !x.label[l]) console.log(`       thieu nhan ${l} cho ${x.id} (${x.alias[l]}): trang nay chua duoc dan link`);
}
for (const o of old.pages) if (!found.has(o.id)) console.log('MAT  ', o.id, JSON.stringify(o.alias));
console.log(`${next.length} trang, truoc ${old.pages.length}`);
if (process.argv.includes('--write') && next.length) { fs.writeFileSync(FILE, `{ "pages": [\n${next.map((x) => '  ' + JSON.stringify(x)).join(',\n')}\n] }\n`); console.log('da ghi', FILE); }
process.exit(0);
