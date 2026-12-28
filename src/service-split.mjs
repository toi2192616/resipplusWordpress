// Dich vu nam o cot "Da gom" cua Admin ma gia tri chi co nghia "khong" ("An sang: Khong") = chua gom (viec 75, 28/12/2026). Truoc day ban Anh an chu
// "No" nen trang va phan hoi dap thanh "Included in the rent: ... Breakfast". Tach ngay khi doc du lieu (src/models.mjs) de bang dich vu, hoi dap va
// JSON-LD cua trang toa va trang can cung dung.
import { isResting } from './resting.mjs';

const NO = /^(không|không có|no|none|なし|無し|無)$/i;
/** Gia tri chi co nghia "khong". */
export const saysNo = (v) => NO.test(String(v || '').normalize('NFC').trim());
/** Giu nguyen cot: 8 han muc dien nuoc (co cach ghi rieng, src/detail-parts.mjs), 11 phi quan ly toa nha ("Khong" co the la khong thu phi, dang hoi cong ty). */
const KEEP = new Set([8, 11]);

/** 9 toa doi chung khong doi toi het ngay trong src/resting.mjs. */
export function splitServices(included, excluded, pid) {
  const moved = isResting(pid) ? [] : included.filter((s) => saysNo(s.value) && !KEEP.has(s.id));
  if (!moved.length) return { included, excluded };
  return { included: included.filter((s) => !moved.includes(s)), excluded: [...excluded, ...moved.filter((s) => !excluded.some((x) => x.id === s.id))] };
}
