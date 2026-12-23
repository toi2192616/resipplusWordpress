// Trang tinh (/vi/cho-thue-can-ho/ha-noi + ban EN, JA) khong lay duoc ban ghi Admin thi van 200 voi tieu de mac dinh, khong co bai viet. Sang 23/12/2026
// ca ba trang bi vay ma khong ai thay vi moi phep kiem chi nhin ma 200 -> ghi lai de /healthz bao. Ghi khi trang duoc mo (khong goi Admin rieng).
const seen = { vi: null, en: null, ja: null }; // null = chua ai mo tu luc web khoi dong; true = dang dung tieu de mac dinh

export function noteHubTitle(lang, isDefault) {
  if (!(lang in seen)) return;
  if (isDefault && seen[lang] !== true) console.warn(`[hub] trang tinh ban ${lang} dang dung tieu de mac dinh (Admin khong tra ban ghi)`);
  seen[lang] = !!isDefault;
}
/** Cho /healthz: default = ngon ngu dang dung tieu de mac dinh, unseen = chua biet. */
export const hubTitles = () => ({ default: Object.keys(seen).filter((l) => seen[l] === true), unseen: Object.keys(seen).filter((l) => seen[l] === null) });
