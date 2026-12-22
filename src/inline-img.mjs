// Anh nhung base64 trong noi dung Admin (9/12/2026). CKEditor dan anh thang vao bai -> <img src="data:image/jpeg;base64,...">
// nam ngay trong HTML: bai du an Vinhomes Metropolis co 5 anh nhu vay = ~420 KB, HTML 677 KB -> dien thoai hien chu sau ~4 s.
// Tach moi anh ra file data/inline-img/<md5>.<duoi> (ghi 1 lan, ten = ma noi dung), HTML chi con <img src="/media/i/...">
// + width/height that (khong nhay bo cuc) + loading="lazy" (da co tu cleanHtml) -> chi tai khi cuon toi.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const INLINE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'inline-img');
export const INLINE_NAME = /^[a-f0-9]{32}\.(jpg|png|gif|webp)$/;
const EXT = { jpeg: 'jpg', jpg: 'jpg', png: 'png', gif: 'gif', webp: 'webp' };
const MIN_CHARS = 2048; // anh rat nho (icon, dau cham) -> giu nguyen trong HTML

/** [rong, cao] doc tu dau file JPEG/PNG/GIF/WebP; khong doc duoc -> null. */
export function imageSize(b) {
  try {
    if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (b.toString('ascii', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
    // WebP (22/12/2026, anh Admin moi co the la .webp - src/img-size.mjs): RIFF....WEBP + khoi VP8 / VP8L / VP8X
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const k = b.toString('ascii', 12, 16);
      if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (k === 'VP8L') return [1 + (((b[22] & 0x3F) << 8) | b[21]), 1 + (((b[24] & 0x0F) << 10) | (b[23] << 2) | ((b[22] & 0xC0) >> 6))];
      if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3FFF, b.readUInt16LE(28) & 0x3FFF];
    }
    if (b[0] === 0xFF && b[1] === 0xD8) {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xFF) { i++; continue; }
        const m = b[i + 1];
        if (m === 0xFF) { i++; continue; }
        if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
        if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { /* file hong -> khong ghi kich thuoc */ }
  return null;
}

/** Thay moi src="data:image/...;base64,..." (du lon) bang /media/i/<md5>.<duoi>; loi ghi dia -> giu nguyen anh cu. */
export function extractInlineImages(html) {
  if (!html.includes('data:image/')) return html;
  return html.replace(/(<img\b[^>]*?\ssrc\s*=\s*)("|')data:image\/(jpeg|jpg|png|gif|webp);base64,([A-Za-z0-9+/=\s]+)\2/gi, (m, pre, q, type, b64) => {
    if (b64.length < MIN_CHARS) return m;
    const buf = Buffer.from(b64.replace(/\s+/g, ''), 'base64');
    const name = `${crypto.createHash('md5').update(buf).digest('hex')}.${EXT[type.toLowerCase()]}`;
    const file = path.join(INLINE_DIR, name);
    try {
      if (!fs.existsSync(file)) { fs.mkdirSync(INLINE_DIR, { recursive: true }); fs.writeFileSync(file, buf); }
    } catch { return m; }
    const wh = imageSize(buf);
    return `${pre}${q}/media/i/${name}${q}${wh && wh[0] && wh[1] ? ` width="${wh[0]}" height="${wh[1]}"` : ''}`;
  });
}
