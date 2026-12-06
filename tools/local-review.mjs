// Ra soat MAU cac trang tren may local (khong quet toan site): moi lien ket noi bo o trang chu 3 ngon ngu (header, mega, footer,
// noi dung) + vai trang chi tiet / trang loi. Kiem tra: ma trang thai, title, description, H1, canonical, hreflang, robots, id trung.
// Ket qua: .impeccable/review/local-review.json + TONG-QUAN-LOCAL.html (mo bang trinh duyet de xem tong the site tren local).
// Chay (server dang chay o :3200): node tools/local-review.mjs [--base http://localhost:3200] [--max 400]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--base', 'http://localhost:3200').replace(/\/+$/, '');
const MAX = Number(arg('--max', 400));
const ORIGIN = 'https://propertyplus.com.vn';
const LANGS = ['vi', 'en', 'ja'];

const get = async (u, manual = true) => {
  const t0 = Date.now();
  try {
    const r = await fetch(BASE + u, { redirect: manual ? 'manual' : 'follow', headers: { 'User-Agent': 'pp-local-review' } });
    const html = r.status === 200 ? await r.text() : (await r.text().catch(() => ''), '');
    return { status: r.status, location: r.headers.get('location') || '', html, ms: Date.now() - t0 };
  } catch (e) { return { status: 0, error: e.message, html: '', ms: Date.now() - t0 }; }
};
const dec = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const links = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"#]+)"/g)].map((m) => dec(m[1])).filter((h) => h.startsWith('/') && !h.startsWith('//') && !h.startsWith('/assets/') && !h.startsWith('/api/'));

function typeOf(p) {
  const s = p.split('/').filter(Boolean);
  if (p === '/' || (s.length === 1 && LANGS.includes(s[0]))) return 'Trang chủ';
  const r = s[1] || '';
  if (r === 'cho-thue-can-ho' || r === 'rental-apartment') {
    if (s.length === 2) return 'Bản đồ / danh sách';
    if (s.includes('page')) return 'Bản đồ / danh sách';
    if (s.length === 3) return 'Bản đồ / danh sách';
    if (s.length === 4) return 'Trang quận / loại / tòa nhà tổng quan';
    if (s.length === 5) return 'Trang tòa nhà (dự án)';
    if (s.length === 6) return 'Trang căn hộ';
  }
  if (r === 'blogs') return 'Blog (danh sách)';
  if (r === 'blog') return 'Bài blog';
  if (r === 've-chung-toi' || r === 'about-us') return s.length === 2 ? 'Về chúng tôi' : 'Chính sách';
  if (r === 'lien-he' || r === 'contact') return 'Liên hệ';
  if (r === 'service') return 'Dịch vụ';
  if (r === 'owner') return 'Chủ nhà';
  if (r === 'buildings') return 'Danh bạ tòa nhà';
  if (r === 'danh-sach-yeu-thich') return 'Đã lưu';
  return 'Khác';
}

function inspect(u, html) {
  const g = (re) => dec(((html.match(re) || [])[1] || '').replace(/\s+/g, ' ').trim());
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => dec(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
  const alts = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], dec(m[2]).replace(ORIGIN, '')]));
  const out = {
    title: g(/<title>([^<]*)<\/title>/), desc: g(/<meta name="description" content="([^"]*)"/), h1: h1s, canonical: g(/<link rel="canonical" href="([^"]*)"/).replace(ORIGIN, ''),
    robots: g(/<meta name="robots" content="([^"]*)"/), lang: g(/<html lang="([^"]+)"/), alts, dupIds: dup, cc: html.includes('data-cc'), bytes: html.length,
  };
  const issues = [];
  if (!out.title) issues.push('thiếu title');
  else if (out.title.length > 70) issues.push(`title dài ${out.title.length} ký tự`);
  if (!out.desc) issues.push('thiếu description');
  if (h1s.length !== 1) issues.push(`${h1s.length} thẻ H1`);
  const noindex = /noindex/.test(out.robots);
  const self = decodeURIComponent(u.split('?')[0]);
  if (!noindex) {
    if (!out.canonical) issues.push('thiếu canonical');
    else if (decodeURIComponent(out.canonical) !== self) issues.push(`canonical → ${out.canonical}`);
    for (const l of LANGS) if (!out.alts[l]) issues.push(`thiếu hreflang ${l}`);
  }
  if (dup.length) issues.push('id trùng: ' + dup.slice(0, 4).join(', '));
  if (!out.cc) issues.push('thiếu nút chuyên viên');
  return { ...out, noindex, issues };
}

// ---- Gom URL mau
const seeds = new Set();
const homes = { vi: '/vi', en: '/', ja: '/ja' };
for (const l of LANGS) {
  const r = await get(homes[l]);
  seeds.add(homes[l]);
  for (const h of links(r.html)) seeds.add(h.split('#')[0]);
}
// Trang chi tiet: 1 bai blog + 1 can ho moi ngon ngu (lay tu chinh trang danh sach), trang 2 ban do, trang loi.
for (const l of LANGS) {
  const blogs = await get(`/${l}/blogs`);
  const b = links(blogs.html).find((h) => h.startsWith(`/${l}/blog/`));
  if (b) seeds.add(b);
  const root = l === 'vi' ? 'cho-thue-can-ho' : 'rental-apartment';
  // 2 trang toa nha (.../{quan}/{du-an}-{id}) + 2 trang can ho (.../{quan}/{du-an}/{id}) lay tu trang danh sach.
  const list = links((await get(`/${l}/${root}`)).html);
  const proj = [...new Set(list.filter((h) => new RegExp(`^/${l}/${root}/ha-noi/[^/]+/[^/]+-\\d+$`).test(h)))].slice(0, 2);
  const apts = [...new Set(list.filter((h) => new RegExp(`^/${l}/${root}/ha-noi/[^/]+/[^/]+/\\d+$`).test(h)))].slice(0, 2);
  for (const h of [...proj, ...apts]) seeds.add(h);
  seeds.add(`/${l}/${root}/page/2`);
  seeds.add(`/${l}/khong-ton-tai-trang-nay`);
}
seeds.add('/service/housekeeping-service-2'); // khong tien to -> 301
seeds.add('/en/cho-thue-can-ho'); // goc cheo ngon ngu -> 404

const urls = [...seeds].slice(0, MAX);
console.log(`Kiem tra ${urls.length} URL (mau) tren ${BASE} ...`);
const results = [];
let i = 0;
async function worker() {
  while (i < urls.length) {
    const u = urls[i++];
    const r = await get(u);
    const row = { url: u, type: typeOf(u), status: r.status, ms: r.ms, location: r.location };
    if (r.status === 200) Object.assign(row, inspect(u, r.html));
    else row.issues = r.status === 301 || r.status === 302 ? [] : r.status === 404 && /khong-ton-tai|cho-thue-can-ho$/.test(u) ? [] : [`HTTP ${r.status}${r.error ? ' ' + r.error : ''}`];
    results.push(row);
    if (results.length % 25 === 0) console.log(`  ${results.length}/${urls.length}`);
  }
}
await Promise.all([worker(), worker(), worker()]);
results.sort((a, b) => a.type.localeCompare(b.type) || a.url.localeCompare(b.url));

const dir = path.join(ROOT, '.impeccable', 'review');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'local-review.json'), JSON.stringify({ at: new Date().toISOString(), base: BASE, results }, null, 1));

const bad = results.filter((r) => r.issues?.length);
const by = (k) => results.reduce((m, r) => ((m[r[k]] = (m[r[k]] || 0) + 1), m), {});
console.log('Trang thai:', by('status'));
console.log('Co van de:', bad.length);
for (const r of bad.slice(0, 60)) console.log(`  ${r.status} ${r.url} :: ${r.issues.join('; ')}`);

// ---- Trang tong quan (mo file nay bang trinh duyet; lien ket tro vao server local)
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const groups = {};
for (const r of results) (groups[r.type] ||= []).push(r);
const ORDER = ['Trang chủ', 'Bản đồ / danh sách', 'Trang quận / loại / tòa nhà tổng quan', 'Trang tòa nhà (dự án)', 'Trang căn hộ', 'Danh bạ tòa nhà', 'Dịch vụ', 'Chủ nhà', 'Blog (danh sách)', 'Bài blog', 'Về chúng tôi', 'Chính sách', 'Liên hệ', 'Đã lưu', 'Khác'];
const types = Object.keys(groups).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
const tag = (r) => r.status === 200 ? (r.issues.length ? 'warn' : 'ok') : r.status === 301 || r.status === 302 ? 'redir' : r.status === 404 && !r.issues?.length ? 'redir' : 'err';
const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tổng quan site Resi (local)</title>
<style>
body{margin:0;font:15px/1.55 system-ui,'Segoe UI',sans-serif;background:#F3F5F7;color:#0A1219}
header{background:#0D1C27;color:#DCE4EA;padding:28px 40px}h1{margin:0 0 6px;font:400 28px/1.2 Georgia,serif;color:#fff}header p{margin:0;color:#8FA3B4}
main{padding:24px 40px 60px;max-width:1400px}
.sum{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 24px}.sum span{background:#fff;border:1px solid #CDD6DE;border-radius:10px;padding:8px 14px}
nav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:28px}nav a{background:#fff;border:1px solid #CDD6DE;border-radius:999px;padding:6px 12px;text-decoration:none;color:#0A1219;font-size:13px}
h2{font:400 22px/1.3 Georgia,serif;margin:36px 0 10px;scroll-margin-top:12px}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #CDD6DE;border-radius:12px;overflow:hidden;font-size:13.5px}
td,th{padding:8px 10px;border-bottom:1px solid #E7ECF0;text-align:left;vertical-align:top}th{background:#E7ECF0;font-weight:600;font-size:12px;color:#3E4C59}
td a{color:#7C5A16;word-break:break-all}.st{font-weight:700;font-variant-numeric:tabular-nums}
.ok .st{color:#2E6B4F}.warn .st{color:#9A6B00}.err .st{color:#A93B2A}.redir .st{color:#3E4C59}
.iss{color:#A93B2A;font-size:12.5px}.muted{color:#66737F;font-size:12.5px}
</style></head><body>
<header><h1>Tổng quan site Resi trên máy local</h1><p>${esc(BASE)} · kiểm tra mẫu ${results.length} URL (menu, mega menu, footer của 3 ngôn ngữ + trang chi tiết mẫu) · ${new Date().toLocaleString('vi-VN')}</p></header>
<main>
<div class="sum"><span>200: <b>${by('status')[200] || 0}</b></span><span>301/302: <b>${(by('status')[301] || 0) + (by('status')[302] || 0)}</b></span><span>404: <b>${by('status')[404] || 0}</b></span><span>Có vấn đề cần xem: <b>${bad.length}</b></span></div>
<nav>${types.map((t) => `<a href="#${encodeURIComponent(t)}">${esc(t)} (${groups[t].length})</a>`).join('')}</nav>
${types.map((t) => `<h2 id="${encodeURIComponent(t)}">${esc(t)}</h2><table><tr><th>TT</th><th>Trang (bấm để mở trên local)</th><th>Title / H1</th><th>Ghi chú</th></tr>${groups[t].map((r) => `<tr class="${tag(r)}"><td class="st">${r.status}</td><td><a href="${esc(BASE + r.url)}" target="_blank">${esc(decodeURIComponent(r.url))}</a>${r.location ? `<div class="muted">→ ${esc(decodeURIComponent(r.location))}</div>` : ''}</td><td>${esc(r.title || '')}${r.h1?.length ? `<div class="muted">H1: ${esc(r.h1.join(' | '))}</div>` : ''}</td><td>${r.noindex ? '<span class="muted">noindex</span> ' : ''}${(r.issues || []).length ? `<span class="iss">${esc(r.issues.join('; '))}</span>` : r.status === 200 ? '<span class="muted">OK</span>' : ''}<div class="muted">${r.ms} ms</div></td></tr>`).join('')}</table>`).join('')}
</main></body></html>`;
fs.writeFileSync(path.join(ROOT, 'TONG-QUAN-LOCAL.html'), html);
console.log('-> TONG-QUAN-LOCAL.html, .impeccable/review/local-review.json');
