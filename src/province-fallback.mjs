// Ban du phong cho trang tinh (/vi/cho-thue-can-ho/ha-noi + ban EN, JA), di theo goi web: data/province-fallback.json (tinh > ngon ngu > cung ten truong
// voi API). 23/12/2026: GetIndexProvince loi tu sang, ban luu tren dia chua kip co -> ba trang mat bai viet, chi con tieu de chung chung.
// Chi dung khi Admin KHONG tra ban ghi va cung khong co ban luu; khong tron voi du lieu Admin, khong ghi vao kho ban luu (src/disk-copy.mjs).
// /healthz (provinceTitle) va tools/golive-check.mjs van bao Admin thieu du lieu trong luc trang hien ban nay.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'province-fallback.json');
let data = null;

/** Ban ghi Admin dung duoc: co tieu de hoac bai viet, hoac Admin co y tat index (ton trong, khong thay bang ban du phong). */
export const adminProvince = (ds) => !!ds && (ds.isIndex === false || ['metaTitle', 'title', 'content'].some((k) => String(ds[k] || '').trim()));

/** -> { subTitle, description, metaTitle, metaDescription, content } hoac null (tinh / ngon ngu khong co ban du phong). */
export function provinceFallback(province, lang) {
  if (!data) { try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { console.warn('[province-fallback]', e.message); data = {}; } }
  const x = Object.hasOwn(data, province) ? data[province]?.[lang] : null;
  return x?.metaTitle && x.content ? { ...x } : null;
}
