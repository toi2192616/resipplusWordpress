// Chu cua anh (alt, chu thich) tieng Viet / Nhat do bot anh viet san cho tung tam - viec 48, 25/12/2026 (Loi chon). Admin chi luu mot ban tieng Anh nen
// truoc do trang VI / JA hien chu thich tieng Anh. Ban EN khong dung tep nay: giu chu cua Admin.
//  - Tep: data/photo-text.vi.br, data/photo-text.ja.br, tao bang tools/photo-text.mjs (chay lai khi bot xuat ban moi, khong sua tay).
//  - Moi dong = mot can ("u4846") hoac mot toa ("p80"): "<nhom>\t{ten tep anh: [dau chu Anh, alt, chu thich]}". Bo nho giu nguyen khoi UTF-8 + vi tri tung dong,
//    chi doc JSON cua dong can dung -> 27.000 anh khong thanh 100.000 chuoi nam trong bo nho JS.
//  - Anh toa phai kem ma du an: hai toa Grand Spring Suites (328, 552) trung ten tep.
//  - Dau chu Anh (checkOf) khac alt dang co o Admin = anh da doi sau khi bot viet -> bo, trang dung cau tu ghep (image-alt.mjs). Thieu tep / tep hong: cung vay.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { latinName } from './seo-auto.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const flat = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

/** Khoa cua anh: ten tep bo thu muc, bo duoi, bo "_800x600", chu thuong. */
export const photoKey = (p) => String(p?.name || p?.url || p || '').split(/[\\/]/).pop().normalize('NFC').toLowerCase().replace(/\.[a-z0-9]{2,5}$/, '').replace(/_800x600$/, '');
/** 4 ky tu (24 bit) thay cho ca cau tieng Anh: du de biet cau da doi, khoi luu them mot thu tieng. */
export const checkOf = (alt) => crypto.createHash('sha1').update(flat(alt)).digest('base64url').slice(0, 4);
/** Nhom (dong) chua anh: toa -> ma du an; can -> ma can cuoi ten tep. '' = ten kieu cu, bot khong co chu. */
export const groupOf = (key, pid) => { if (pid) return `p${pid}`; const id = /-id(\d+)$/.exec(key)?.[1]; return id ? `u${id}` : ''; };

function load(lang) {
  try {
    const buf = zlib.brotliDecompressSync(fs.readFileSync(path.join(DATA, `photo-text.${lang}.br`))), at = new Map();
    for (let i = 0; i < buf.length;) {
      const end = buf.indexOf(10, i) < 0 ? buf.length : buf.indexOf(10, i), tab = buf.indexOf(9, i);
      if (tab > i && tab < end) at.set(buf.toString('latin1', i, tab), [tab + 1, end]);
      i = end + 1;
    }
    const read = (g) => { const r = at.get(g); return r ? JSON.parse(buf.toString('utf8', r[0], r[1])) : null; };
    return { read, info: read('info') || {} };
  } catch (e) { console.warn(`[photo-text] ${lang}: khong doc duoc (${e.message}) -> dung cau tu ghep`); return null; }
}
// Doc mot lan: server.mjs goi photoTextStats() luc bat
const files = {};
const fileFor = (lang) => (lang === 'vi' || lang === 'ja' ? (files[lang] === undefined ? (files[lang] = load(lang)) : files[lang]) : null);
/** Cho /healthz: so anh co chu viet san, null = thieu tep. */
export const photoTextStats = () => { const [vi, ja] = ['vi', 'ja'].map((l) => fileFor(l)?.info); return { vi: vi?.photos ?? null, ja: ja?.photos ?? null, built: vi?.built ?? null }; };

/** Chu viet san cho ca khung anh -> [[alt, chu thich] | null], cung thu tu voi list. pid: ma du an khi la khung anh trang toa, 0 = trang can. */
export function photoTexts(lang, pid, list) {
  const file = fileFor(lang), open = new Map();
  return (list || []).map((p) => {
    if (!file || !p?.alt) return null;
    const key = photoKey(p), g = groupOf(key, pid);
    if (!open.has(g)) { let v = null; try { v = file.read(g); } catch (e) { console.warn(`[photo-text] ${lang} ${g}: ${e.message}`); } open.set(g, v); }
    const r = open.get(g)?.[key];
    return r && r[0] === checkOf(p.alt) ? [latinName(r[1], lang), latinName(r[2], lang)] : null;
  });
}
