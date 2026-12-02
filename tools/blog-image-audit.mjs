#!/usr/bin/env node
// Rà soát ẢNH của MỌI bài blog (vi/en/ja) một lượt - thay cho việc sửa ảnh từng bài (1/12/2026).
// Chỉ đọc: API công khai của Admin (Blogs/GetIndex, Blogs/GetDetail) + tải phần đầu file ảnh (đo kích thước/định dạng).
//
//   node tools/blog-image-audit.mjs                       # cả 3 ngôn ngữ, mọi bài
//   node tools/blog-image-audit.mjs --lang=ja --ids=106,109
//   node tools/blog-image-audit.mjs --delay=1000          # nghỉ giữa 2 lần gọi API (mặc định 800 ms)
//   node tools/blog-image-audit.mjs --site=office --sample=80   # web Văn phòng (propertyplus.vn): 80 bài rải đều
//   node tools/blog-image-audit.mjs --site=office          # web Văn phòng: MỌI bài (~1.300 bài vi -> vài giờ, chạy nền)
//
// --sample=N: N bài rải đều trong danh sách (mỗi ngôn ngữ). --max=N: N bài MỚI nhất. --probe-delay=ms: nghỉ giữa 2 lần
// tải thử ảnh (mặc định 250 ms; ảnh trùng URL chỉ tải 1 lần).
// Kết quả: crawl-reports/blog-images-[office-]<ngày-giờ>/ (đã ignore trong git): report.md, images.csv, posts.csv, data.json.
// data.json là đầu vào cho bước sửa hàng loạt (đổi base64 -> file, điền alt...).

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)(?:=(.*))?$/);
  return m ? [m[1], m[2] ?? true] : [a, true];
}));
// Khác nhau giữa 2 web (2/12/2026):
//  - Resi render bài qua pplus_kses_content(): cho phép data:, sửa /Files/ tương đối, đổi base64 -> file (076d323).
//  - Office render bài bằng wp_kses_post() THÔ (single-news.php): src="data:..." bị cắt mất giao thức -> ảnh base64 KHÔNG HIỆN;
//    "/Files/..." trỏ về propertyplus.vn/Files/... = 404. Office không có tiếng Nhật (API ja trả lại danh sách vi).
const SITES = {
  resi: { api: 'https://admin.propertyplus.com.vn', web: 'https://propertyplus.com.vn', langs: 'vi,en,ja', rawKses: false,
    url: (lang, a, id) => `/${lang}/blog/${a}-${id}` },
  office: { api: 'https://admin.propertyplus.vn', web: 'https://propertyplus.vn', langs: 'vi,en', rawKses: true,
    url: (lang, a, id) => `${lang === 'vi' ? '' : '/' + lang}/blogs/${a}-${id}` },
};
const SITE_KEY = String(args.site || 'resi');
const SITE = SITES[SITE_KEY];
if (!SITE) { console.error(`--site phải là: ${Object.keys(SITES).join(', ')}`); process.exit(1); }
const API = SITE.api;
const UA = 'Mozilla/5.0 (compatible; pplus-seocrawl/1.0; +internal-audit)';
const LANGS = String(args.lang || SITE.langs).split(',');
const ONLY = args.ids ? new Set(String(args.ids).split(',').map(Number)) : null;
const DELAY = Number(args.delay ?? 800);
const PROBE_DELAY = Number(args['probe-delay'] ?? 250);
const SAMPLE = Number(args.sample || 0);
const MAX = Number(args.max || 0);
const BIG = 300 * 1024; // ảnh > 300 KB: nặng cho bài viết (theme có đổi sang WebP 800px nếu tạo được, nhưng API vẫn nặng / Google Ảnh vẫn thấy file gốc)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(path) {
  for (let i = 0; i < 3; i++) {
    try {
      const t0 = Date.now();
      // redirect: 'manual' - API trả 302 (về trang đăng nhập) khi id/alias sai -> ghi nhận 302, không parse trang HTML.
      const res = await fetch(API + path, { headers: { 'User-Agent': UA, Accept: 'application/json' }, redirect: 'manual' });
      const text = await res.text();
      let json = null;
      if (res.ok) { try { json = JSON.parse(text); } catch { json = null; } }
      return { status: res.status, ms: Date.now() - t0, bytes: Buffer.byteLength(text), json };
    } catch (e) {
      if (i === 2) return { status: 0, ms: 0, bytes: 0, json: null, error: String(e) };
      await sleep(2000);
    }
  }
}

// Kích thước ảnh từ phần đầu file (PNG/JPEG/GIF/WebP) - không cần thư viện.
function dims(buf) {
  if (!buf || buf.length < 24) return null;
  if (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return { type: 'png', w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf.toString('ascii', 0, 3) === 'GIF') return { type: 'gif', w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const k = buf.toString('ascii', 12, 16);
    if (k === 'VP8X') return { type: 'webp', w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
    if (k === 'VP8L') { const b = buf.readUInt32LE(21); return { type: 'webp', w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) }; }
    if (k === 'VP8 ') return { type: 'webp', w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    return { type: 'webp', w: 0, h: 0 };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const mk = buf[i + 1];
      if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) return { type: 'jpeg', w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      if (mk === 0xd8 || mk === 0x01 || (mk >= 0xd0 && mk <= 0xd7)) { i += 2; continue; }
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return { type: 'jpeg', w: 0, h: 0 };
  }
  if (/^\s*<svg|^\s*<\?xml/i.test(buf.toString('utf8', 0, 200))) return { type: 'svg', w: 0, h: 0 };
  return null;
}

// Tải tối đa 256 KB đầu của 1 URL ảnh: trạng thái, loại nội dung, tổng dung lượng, kích thước điểm ảnh.
// Lưu ý: file mất trên server Admin trả 200 + trang HTML "Manager" (không phải 404) -> phải xem content-type/chữ ký file.
const urlCache = new Map();
async function probe(url) {
  if (urlCache.has(url)) return urlCache.get(url);
  const p = (async () => {
    await sleep(PROBE_DELAY);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Range: 'bytes=0-262143' }, redirect: 'follow', signal: ctl.signal });
      const chunks = []; let got = 0;
      if (res.body) {
        // Dừng ngay khi đọc được kích thước (thường trong vài KB đầu) - đỡ tải cho server khi quét hàng nghìn ảnh.
        for await (const c of res.body) {
          chunks.push(c); got += c.length;
          if (got >= 262144) break;
          if (got >= 2048) { const d0 = dims(Buffer.concat(chunks)); if (d0 && (d0.w > 0 || d0.type === 'svg')) break; }
        }
      }
      ctl.abort();
      const buf = Buffer.concat(chunks);
      const cr = res.headers.get('content-range');
      const total = cr && /\/(\d+)$/.test(cr) ? Number(cr.match(/\/(\d+)$/)[1]) : Number(res.headers.get('content-length') || buf.length);
      const d = dims(buf);
      return { status: res.status, finalUrl: res.url, ctype: res.headers.get('content-type') || '', bytes: total, ...(d || {}), isImage: !!d };
    } catch (e) {
      return { status: 0, error: String(e.name === 'AbortError' ? 'timeout' : e.message), isImage: false };
    } finally { clearTimeout(timer); }
  })();
  urlCache.set(url, p);
  return p;
}

const PRIVATE = /^https?:\/\/(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|127\.|localhost)/i;
const OWN = /^https?:\/\/(?:www\.|admin\.|app\.)?propertyplus\.(?:com\.)?vn\//i; // cả 2 web của công ty
const JA_CHARS = /[぀-ヿ一-鿿]/;
const VI_CHARS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  if (!m) return null;
  return (m[2] ?? m[3] ?? m[4] ?? '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function altProblems(alt, lang) {
  const out = [];
  if (alt === null) out.push(['B006', 'thiếu thuộc tính alt']);
  else if (alt.trim() === '') out.push(['B006', 'alt rỗng']);
  else {
    const a = alt.trim();
    if (/\.(jpe?g|png|webp|gif)$/i.test(a) || /^(img|image|photo|anh|ảnh|untitled)[\s_-]*\d*$/i.test(a) || /^[\w-]+-min$/i.test(a)) out.push(['B008', `alt vô nghĩa: "${a}"`]);
    if (lang === 'ja' && !JA_CHARS.test(a)) out.push(['B007', `alt không phải tiếng Nhật: "${a.slice(0, 60)}"`]);
    if (lang === 'en' && (VI_CHARS.test(a) || JA_CHARS.test(a))) out.push(['B007', `alt không phải tiếng Anh: "${a.slice(0, 60)}"`]);
    if (lang === 'vi' && JA_CHARS.test(a)) out.push(['B007', `alt không phải tiếng Việt: "${a.slice(0, 60)}"`]);
  }
  return out;
}

async function auditImageSrc(src, lang) {
  const issues = [];
  const info = { kind: '', host: '', bytes: 0, w: 0, h: 0, type: '', md5: '' };
  if (/^data:image\//i.test(src)) {
    info.kind = 'base64';
    const m = src.match(/^data:image\/([a-z+]+);base64,(.*)$/is);
    const buf = m ? Buffer.from(m[2].replace(/\s+/g, ''), 'base64') : Buffer.alloc(0);
    info.bytes = buf.length; info.md5 = createHash('md5').update(buf).digest('hex');
    const d = dims(buf); Object.assign(info, d ? { w: d.w, h: d.h, type: d.type } : {});
    issues.push(['B003', `ảnh base64 nhúng trong bài (${Math.round(buf.length / 1024)} KB) -> API nặng, trang tải chậm khi hết cache`]);
    if (!d) issues.push(['B001', 'base64 hỏng (không giải mã được ảnh)']);
    else if (SITE.rawKses) issues.push(['B001', 'web hiển thị bài bằng wp_kses_post -> src data: bị cắt, ảnh KHÔNG hiện']);
    if (buf.length > BIG) issues.push(['B009', `ảnh nặng ${Math.round(buf.length / 1024)} KB`]);
    return { info, issues };
  }
  let url = src.trim();
  if (url.startsWith('//')) url = 'https:' + url;
  if (/^\/(?!\/)/.test(url)) {
    info.kind = 'relative';
    issues.push(['B014', `đường dẫn tương đối "${url.slice(0, 80)}" (trên web sẽ trỏ về ${SITE.web.replace(/^https:\/\//, '')}, không phải admin)`]);
    if (SITE.rawKses && /^\/Files\//i.test(url)) issues.push(['B001', `trên web = ${SITE.web.replace(/^https:\/\//, '')}${url.slice(0, 60)} -> 404, ảnh KHÔNG hiện`]);
    url = API + url;
  }
  else if (!/^https?:\/\//i.test(url)) { info.kind = 'other'; issues.push(['B001', `src không hợp lệ: "${url.slice(0, 80)}"`]); return { info, issues }; }
  info.host = (url.match(/^https?:\/\/([^/]+)/i) || [])[1] || '';
  if (PRIVATE.test(url)) { info.kind = 'private'; issues.push(['B002', `địa chỉ mạng nội bộ ${info.host} - khách không mở được`]); url = url.replace(/^https?:\/\/[^/]+/i, API); }
  else if (!info.kind) info.kind = OWN.test(url) ? 'own' : 'external';
  if (/^http:\/\//i.test(src.trim()) && info.kind !== 'private') issues.push(['B004', 'ảnh http:// (mixed content trên trang https)']);
  if (info.kind === 'external') issues.push(['B005', `ảnh lấy từ host ngoài ${info.host} (có thể mất bất cứ lúc nào / bản quyền)`]);
  const pr = await probe(url);
  Object.assign(info, { status: pr.status, bytes: pr.bytes || 0, w: pr.w || 0, h: pr.h || 0, type: pr.type || '', ctype: pr.ctype || '' });
  if (!pr.isImage || pr.status >= 400 || pr.status === 0) issues.push(['B001', `ảnh không tải được (HTTP ${pr.status || pr.error}, ${pr.ctype || '?'})`]);
  else if (pr.bytes > BIG) issues.push(['B009', `ảnh nặng ${Math.round(pr.bytes / 1024)} KB${pr.w ? ` (${pr.w}x${pr.h})` : ''}`]);
  return { info, issues };
}

async function main() {
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
  const outDir = join('crawl-reports', `blog-images-${SITE_KEY === 'resi' ? '' : SITE_KEY + '-'}${stamp}`);
  mkdirSync(outDir, { recursive: true });
  const posts = []; const images = [];
  const listTotals = {};

  for (const lang of LANGS) {
    let list = [];
    for (let page = 1; page < 500; page++) {
      if (MAX && list.length >= MAX && !SAMPLE) break;
      const r = await getJson(`/${lang}/Blogs/GetIndex?catalogid=&page=${page}`);
      const rows = r.json?.result?.listBlog || [];
      list.push(...rows);
      const total = r.json?.result?.totalItem || 0;
      await sleep(DELAY);
      if (!rows.length || list.length >= total) break;
    }
    listTotals[lang] = list.length;
    if (MAX) list = list.slice(0, MAX);
    if (SAMPLE && list.length > SAMPLE) { const step = list.length / SAMPLE; list = Array.from({ length: SAMPLE }, (_, i) => list[Math.floor(i * step)]); }
    console.log(`${lang}: ${listTotals[lang]} bài, rà ${ONLY ? 'theo --ids' : list.length}`);
    for (const row of list) {
      if (ONLY && !ONLY.has(row.id)) continue;
      const r = await getJson(`/${lang}/Blogs/GetDetail?id=${row.id}&alias=${encodeURIComponent(row.alias || '')}`);
      await sleep(DELAY);
      const d = r.json?.result?.data || r.json?.result?.dataSelected; // Resi: result.data, Office: result.dataSelected
      const post = { lang, id: row.id, alias: row.alias, url: SITE.web + SITE.url(lang, row.alias, row.id), title: d?.title || row.title,
        apiStatus: r.status, apiMs: r.ms, apiBytes: r.bytes, contentBytes: Buffer.byteLength(d?.content || ''), nImg: 0, issues: {} };
      const bump = (code) => { post.issues[code] = (post.issues[code] || 0) + 1; };
      const bumpAll = (issues, map = (c) => c) => [...new Set(issues.map(([c]) => map(c)))].forEach(bump); // mỗi ảnh tính 1 lần / mã
      if (!d) { bump('B000'); posts.push(post); console.log(`  ${lang} #${row.id} API ${r.status}`); continue; }
      // Ảnh đại diện (danh sách blog, og:image, bài liên quan)
      if (row.img) {
        const { info, issues } = await auditImageSrc(row.img.startsWith('http') || row.img.startsWith('data:') ? row.img : `${API}/${row.img.replace(/^\/+/, '')}`, lang);
        images.push({ lang, id: row.id, idx: 'thumb', src: row.img.slice(0, 300), alt: '(ảnh đại diện)', ...info, codes: issues.map((x) => x[0]).join(' '), notes: issues.map((x) => x[1]).join(' | ') });
        bumpAll(issues, (c) => 'T' + c.slice(1));
      } else bump('T010');
      const tags = (d.content || '').match(/<img\b[^>]*>/gi) || [];
      post.nImg = tags.length;
      // B011: cùng 1 alt dùng cho nhiều ảnh trong bài (thường là nhồi từ khóa) -> Google Ảnh không phân biệt được ảnh nào là gì.
      const altCount = {};
      for (const tag of tags) { const a = (attr(tag, 'alt') || '').trim().toLowerCase(); if (a) altCount[a] = (altCount[a] || 0) + 1; }
      let idx = 0;
      for (const tag of tags) {
        idx++;
        const src = attr(tag, 'src') ?? '';
        const alt = attr(tag, 'alt');
        const { info, issues } = await auditImageSrc(src, lang);
        issues.push(...altProblems(alt, lang));
        const altKey = (alt || '').trim().toLowerCase();
        if (altKey && altCount[altKey] > 1) issues.push(['B011', `alt "${alt.trim().slice(0, 50)}" dùng cho ${altCount[altKey]} ảnh trong bài`]);
        if (!attr(tag, 'width') && !/width\s*:/i.test(attr(tag, 'style') || '')) issues.push(['B010', 'không có width/height']);
        bumpAll(issues);
        images.push({ lang, id: row.id, idx, src: src.startsWith('data:') ? src.slice(0, 40) + '…' : src.slice(0, 300), alt: alt ?? '(không có)', ...info,
          codes: issues.map((x) => x[0]).join(' '), notes: issues.map((x) => x[1]).join(' | ') });
      }
      posts.push(post);
      const sum = Object.entries(post.issues).map(([k, v]) => `${k}:${v}`).join(' ');
      console.log(`  ${lang} #${row.id} ${Math.round(post.contentBytes / 1024)} KB ${tags.length} ảnh ${sum}`);
    }
  }

  const csv = (rows, cols) => [cols.join(','), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
  writeFileSync(join(outDir, 'images.csv'), '﻿' + csv(images, ['lang', 'id', 'idx', 'kind', 'host', 'status', 'type', 'w', 'h', 'bytes', 'md5', 'alt', 'codes', 'notes', 'src']));
  const postRows = posts.map((p) => ({ ...p, issues: Object.entries(p.issues).map(([k, v]) => `${k}:${v}`).join(' ') }));
  writeFileSync(join(outDir, 'posts.csv'), '﻿' + csv(postRows, ['lang', 'id', 'alias', 'title', 'apiStatus', 'apiMs', 'apiBytes', 'contentBytes', 'nImg', 'issues', 'url']));
  writeFileSync(join(outDir, 'data.json'), JSON.stringify({ when: new Date().toISOString(), site: SITE_KEY, listTotals, sample: SAMPLE, max: MAX, posts, images }, null, 1));

  // Tóm tắt
  const codes = {
    B001: 'ảnh hỏng / không tải được', B002: 'địa chỉ mạng nội bộ (192.168…)', B003: 'ảnh base64 nhúng trong bài', B004: 'ảnh http://',
    B005: 'ảnh ở host ngoài', B006: 'thiếu alt', B007: 'alt sai ngôn ngữ', B008: 'alt vô nghĩa', B009: 'ảnh > 300 KB', B010: 'không có width/height', B011: 'alt trùng nhau trong bài',
    B014: 'đường dẫn tương đối', T001: 'ảnh đại diện hỏng', T003: 'ảnh đại diện base64', T009: 'ảnh đại diện > 300 KB', T010: 'không có ảnh đại diện', B000: 'API lỗi',
  };
  const tally = {}; const postsWith = {};
  for (const p of posts) for (const [k, v] of Object.entries(p.issues)) { tally[k] = (tally[k] || 0) + v; postsWith[k] = (postsWith[k] || 0) + 1; }
  const b64 = images.filter((i) => i.kind === 'base64');
  const b64Unique = new Set(b64.map((i) => i.md5));
  const lines = [
    `# Rà soát ảnh blog ${SITE.web.replace(/^https:\/\//, '')} - ${new Date().toLocaleString('vi-VN')}`, '',
    `Tổng bài trên API: ${Object.entries(listTotals).map(([l, n]) => `${l} ${n}`).join(', ')}${SAMPLE ? ` · MẪU ${SAMPLE} bài rải đều / ngôn ngữ` : ''}${MAX ? ` · ${MAX} bài mới nhất / ngôn ngữ` : ''}`,
    `Bài (theo ngôn ngữ) đã rà: ${posts.length} · ảnh trong bài: ${images.filter((i) => i.idx !== 'thumb').length} · ảnh đại diện: ${images.filter((i) => i.idx === 'thumb').length}`,
    `Ảnh base64: ${b64.length} (khác nhau: ${b64Unique.size}), tổng ${(b64.reduce((s, i) => s + i.bytes, 0) / 1048576).toFixed(1)} MB nằm trong dữ liệu bài.`,
    `Dữ liệu bài (content) tổng: ${(posts.reduce((s, p) => s + p.contentBytes, 0) / 1048576).toFixed(1)} MB; nặng nhất: ${posts.slice().sort((a, b) => b.contentBytes - a.contentBytes).slice(0, 8).map((p) => `${p.lang} #${p.id} ${(p.contentBytes / 1048576).toFixed(2)} MB`).join(', ')}`, '',
    '| Mã | Ý nghĩa | Số ảnh | Số bài |', '|---|---|---:|---:|',
    ...Object.keys(tally).sort().map((k) => `| ${k} | ${codes[k] || ''} | ${tally[k]} | ${postsWith[k]} |`), '',
    '## Bài nhiều lỗi nhất', '', '| Ngôn ngữ | Id | Tiêu đề | KB | Ảnh | Lỗi |', '|---|---:|---|---:|---:|---|',
    ...posts.slice().sort((a, b) => Object.values(b.issues).reduce((s, v) => s + v, 0) - Object.values(a.issues).reduce((s, v) => s + v, 0)).slice(0, 40)
      .map((p) => `| ${p.lang} | ${p.id} | ${String(p.title || '').slice(0, 60).replace(/\|/g, '/')} | ${Math.round(p.contentBytes / 1024)} | ${p.nImg} | ${Object.entries(p.issues).map(([k, v]) => `${k}:${v}`).join(' ')} |`),
  ];
  writeFileSync(join(outDir, 'report.md'), lines.join('\n') + '\n');
  console.log('\n' + lines.slice(0, 12 + Object.keys(tally).length).join('\n'));
  console.log(`\n-> ${outDir}`);
}

main().catch((e) => { console.error(e); process.exit(2); });
