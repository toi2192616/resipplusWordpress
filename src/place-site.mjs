// Website / Facebook cua dia diem tien ich, lay tu Admin (viec 38, 24/12/2026). Mot so ten mien da bi chiem (remondhair.com thanh trang co bac),
// het han hoac khong con -> coi nhu khong co website. Danh sach: data/place-site-block.json, them ten mien vao nhom nao cung duoc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'place-site-block.json');
/** Tep -> tap ten mien; thieu tep hoac hong thi danh sach rong, web van chay. */
export function readBlock(file = FILE) {
  try {
    const rows = Object.values(JSON.parse(fs.readFileSync(file, 'utf8'))).filter(Array.isArray).flat();
    return new Set(rows.filter((x) => typeof x === 'string').map((x) => x.trim().toLowerCase().replace(/^www\./, '')).filter(Boolean));
  } catch (e) { console.warn('[place-site]', e.message); return new Set(); }
}
const BLOCK = readBlock();
const parse = (s) => { try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };
/** Ten mien nam trong danh sach, ke ca ten mien con: a.b.com bi chan khi co "b.com"; "xb.com" thi khong. */
const blocked = (host, block) => { const p = host.toLowerCase().replace(/\.+$/, '').split('.'); return p.some((_, i) => block.has(p.slice(i).join('.'))); };

/** Dia chi Admin -> dia chi dung de hien va dan, '' = khong dung duoc. l.facebook.com/l.php?u=... -> dia chi that; bo fbclid. */
export function placeSite(raw, block = BLOCK) {
  let s = String(raw || '').trim(), u = parse(s);
  for (let i = 0; u && /^lm?\.facebook\.com$/i.test(u.hostname); i++) { s = i < 3 ? String(u.searchParams.get('u') || '').trim() : ''; u = parse(s); }
  if (!u || blocked(u.hostname, block)) return '';
  if (!u.searchParams.has('fbclid')) return s; // khong co gi phai sua: giu nguyen chu Admin go
  u.searchParams.delete('fbclid');
  return u.href;
}
