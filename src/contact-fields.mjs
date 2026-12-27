// Lam sach va kiem hai o lien he (email, dien thoai), dung chung cho 3 form: tu van (advise.mjs), dich vu va cho thue nha (svc-forms.mjs).
// 27/12/2026 (viec 52): truoc chi nhan 9-11 chu so va bo dau +, nen so Nhat, Han, Trung Quoc, Anh, Duc deu bi tu choi, khach khong gui duoc.
// Admin chep nguyen so vao noi dung su viec, khong gioi han gi -> so nuoc ngoai GIU dau + de tu van vien biet la so nuoc nao.
const DASH = /[\u2010-\u2015\u2212\u30fc-]/g; // ‐ ‑ ‒ – — ― − ー -
const HIDDEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g; // ky tu khong nhin thay, hay dinh theo khi dan so tu danh ba (chua lai xuong dong, tab: email co no thi phai bi tu choi, khong duoc noi lien)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?\d{8,15}$/;

// NFKC: chu so, dau va chu rong cua ban phim Nhat (０９０－１２３４, ＋８１, ａ＠ｂ) thanh ky tu thuong. Khong cat bot chuoi dai: cat se ra so sai ma van hop le.
const plain = (v) => String(v ?? '').slice(0, 300).normalize('NFKC').replace(HIDDEN, '').trim();

/** So da lam sach: "0912345678" (Viet Nam, ke ca go +84 / 0084) hoac "+819012345678" (nuoc khac, ke ca go 0081). Con ky tu la thi de nguyen cho PHONE_RE tu choi. */
export function cleanPhone(v) {
  let s = plain(v).replace(/[\s.]/g, '').replace(DASH, '');
  const abroad = /^\(?(?:\+|00)/.test(s);
  if (abroad) s = s.replace('(0)', ''); // "+44 (0)7911..." : so 0 trong ngoac chi quay khi goi trong nuoc
  s = s.replace(/[()[\]]/g, '');
  if (!abroad) return s;
  s = s.replace(/^(?:\+|00)+/, '');
  if (s.startsWith('84')) return '0' + s.slice(2).replace(/^0/, ''); // ca "+84 0912..." cung ra 0912...
  return (s.startsWith('0') ? '' : '+') + s; // khong ma nuoc nao bat dau bang 0 -> dau + go thua
}

/** Viec 56 (27/12/2026, Loi duyet): form HOI THUE ban Anh va Nhat khong bat buoc so dien thoai (nhieu khach hoi truoc khi sang, chua co so Viet Nam).
 *  Ban Viet, form dich vu va form cho thue nha van bat buoc. Nhan o (page-parts.mjs) va phia nhan (advise.mjs) cung hoi ham nay. */
export const phoneOptional = (lang) => lang === 'en' || lang === 'ja';

/** { email, phone, error }: error = { field, message } cua o dau tien chua dat, null neu ca hai o dung.
 *  optionalPhone: o dien thoai de trong duoc (phone = ''); da go ma sai thi van bao loi. */
export function contactFields(d, t, { optionalPhone = false } = {}) {
  const email = plain(d.OwnerEmail).slice(0, 100), phone = cleanPhone(d.OwnerMobile);
  const fail = (field, message) => ({ email, phone, error: { field, message } });
  if (!email) return fail('OwnerEmail', t('Vui lòng nhập email.', 'Please enter your email.', 'メールアドレスをご入力ください。'));
  if (!EMAIL_RE.test(email)) return fail('OwnerEmail', t('Email không đúng định dạng.', 'That email address does not look right.', 'メールアドレスの形式をご確認ください。'));
  if (!phone && optionalPhone) return { email, phone, error: null };
  if (!phone) return fail('OwnerMobile', t('Vui lòng nhập số điện thoại.', 'Please enter your phone number.', 'お電話番号をご入力ください。'));
  if (!PHONE_RE.test(phone)) return fail('OwnerMobile', t('Số điện thoại cần 8–15 chữ số.', 'Phone numbers need 8–15 digits. Please include the country code if it is not a Vietnamese number.', 'お電話番号は8〜15桁の数字でご入力ください。ベトナム国外の番号は、国番号からご入力ください。'));
  return { email, phone, error: null };
}
