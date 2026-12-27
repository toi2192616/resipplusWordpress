// Kich thuoc that cua anh Admin trong bai viet (22/12/2026, site-audit A002: 135 anh trong bai Admin - trang khu vuc, chinh sach,
// bai du an - khong co width/height -> trang nhay bo cuc (CLS) khi anh tai xong; CKEditor khong ghi kich thuoc, cleanHtml con bo
// width/height cu vi hay sai).
// cleanHtml chay dong bo -> chi gan width/height khi DA BIET kich thuoc; chua biet thi do nen (doc ~64 KB dau file, toi da 3 luot
// cung luc) va lan hien sau (het cache trang) moi co. Khong goi URL la nam trong noi dung bai: chi do anh tren may Admin va (27/12/2026,
// viec 62) anh tren https://app.propertyplus.com.vn/back4resi/Photos/ - bai viet tu 23/12 dung anh o do.
// Nho trong data/img-size.json (khong commit, server tu ghi); do loi thi thu lai sau 1 ngay.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN } from './util.mjs';
import { imageSize } from './inline-img.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'img-size.json');
const HOST = (() => { try { return new URL(ADMIN).host.toLowerCase(); } catch { return ''; } })();
const PHOTO_HOST = 'app.propertyplus.com.vn', PHOTO_PATH = '/back4resi/Photos/';
const HEAD_BYTES = 65536;
const RETRY_FAIL = 24 * 3600 * 1000;
const MAX_ENTRIES = 20000;
const MAX_QUEUE = 500;
const MAX_ACTIVE = 3;

let map = null; // url -> { s: [w, h] } | { f: thoi diem do loi }
let timer = null;
const queue = [];
const queued = new Set();
let active = 0;

function load() {
  if (map) return map;
  map = new Map();
  try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(FILE, 'utf8')))) map.set(k, v); } catch { /* chua co file */ }
  return map;
}

function save() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    while (map.size > MAX_ENTRIES) map.delete(map.keys().next().value);
    try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(Object.fromEntries(map))); } catch (e) { console.warn('[img-size]', e.message); }
  }, 5000);
  timer.unref?.();
}

/**
 * "https://admin.../Files/a b.jpg" (thuoc tinh HTML, co the con &amp;) -> URL chuan; khong phai anh cua hai noi duoc phep -> ''.
 * new URL() da gop "..", "%2e%2e" va dau "\"; con "%2f", "%5c" (may chu co the hieu la dau "/") thi bo qua, khong do.
 */
function ownUrl(src) {
  try {
    const u = new URL(String(src || '').replace(/&amp;/g, '&'));
    if (u.protocol !== 'https:' || u.username || u.password) return '';
    if (u.host === HOST) return u.href;
    return u.host === PHOTO_HOST && u.pathname.startsWith(PHOTO_PATH) && !/%(2f|5c)/i.test(u.pathname) ? u.href : '';
  } catch { return ''; }
}

async function probe(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10000);
  try {
    // anh back4resi: khong di theo chuyen huong (co the dan sang may khac)
    const r = await fetch(url, { headers: { Range: `bytes=0-${HEAD_BYTES - 1}` }, signal: ctl.signal, redirect: new URL(url).host === HOST ? 'follow' : 'error' });
    if (!r.ok || !r.body) throw new Error(String(r.status));
    // May chu bo qua Range -> chi doc den HEAD_BYTES roi ngat
    const parts = [];
    let got = 0;
    for await (const c of r.body) { parts.push(Buffer.from(c)); got += c.length; if (got >= HEAD_BYTES) break; }
    ctl.abort();
    const wh = imageSize(Buffer.concat(parts));
    return wh && wh[0] > 0 && wh[1] > 0 && wh[0] < 20000 && wh[1] < 20000 ? wh : null;
  } catch { return null; } finally { clearTimeout(t); }
}

function pump() {
  while (active < MAX_ACTIVE && queue.length) {
    const url = queue.shift();
    active++;
    probe(url).then((wh) => {
      const m = load();
      m.delete(url);
      m.set(url, wh ? { s: wh } : { f: Date.now() });
      save();
    }).finally(() => { active--; queued.delete(url); pump(); });
  }
}

/** [rong, cao] neu da biet; chua biet -> null va xep hang do (chi anh Admin va anh back4resi). */
export function knownImgSize(src) {
  const url = ownUrl(src);
  if (!url) return null;
  const v = load().get(url);
  if (v && v.s) return v.s;
  if (v && v.f && Date.now() - v.f < RETRY_FAIL) return null;
  if (!queued.has(url) && queue.length < MAX_QUEUE) { queued.add(url); queue.push(url); pump(); }
  return null;
}
