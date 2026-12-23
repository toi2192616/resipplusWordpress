// Trang tinh (/vi/cho-thue-can-ho/ha-noi + ban EN, JA) khong lay duoc ban ghi Admin thi van 200. Sang 23/12/2026 ca ba trang mat tieu de + bai viet
// ma khong ai thay vi moi phep kiem chi nhin ma 200 -> ghi lai de /healthz bao. Ghi khi trang duoc mo (khong goi Admin rieng).
// Tu viec 28 trang hien ban du phong (src/province-fallback.mjs) nen nhin trang khong thay loi nua -> o day van phai bao.
const seen = { vi: null, en: null, ja: null }; // null = chua ai mo tu luc web khoi dong; '' = co ban ghi Admin; 'default' | 'fallback' = Admin khong tra

/** state: '' (ban ghi Admin) | 'default' (tieu de mac dinh, khong bai viet) | 'fallback' (ban du phong). */
export function noteHubTitle(lang, state) {
  if (!(lang in seen)) return;
  if (state && seen[lang] !== state) console.warn(`[hub] Admin khong tra ban ghi trang tinh ban ${lang}: dang dung ${state === 'fallback' ? 'ban du phong cua goi web' : 'tieu de mac dinh'}`);
  seen[lang] = state || '';
}
/** Cho /healthz: default = moi ngon ngu thieu ban ghi Admin (ke ca khi trang hien ban du phong), fallback = phan dang hien ban du phong, unseen = chua biet. */
export const hubTitles = () => {
  const of = (ok) => Object.keys(seen).filter((l) => ok(seen[l]));
  return { default: of((s) => !!s), fallback: of((s) => s === 'fallback'), unseen: of((s) => s === null) };
};
