// Nhan form "Yeu cau tu van / dat lich xem can". MAC DINH CHAY THU (dry-run): KHONG gui lead that.
// Chi khi dat PP_LIVE_FORMS=1 moi chuyen tiep sang {apiLang}/Favourite/IssueLeaseApartment voi dung payload cua theme WP Resi
// (inc/advise-form.php): OwnerName, OwnerEmail, OwnerMobile, AdviseContent, FavoriteLink. apiLang: trang EN -> "en", VI/JA -> "vi"
// (giong theme). Email + so dien thoai: src/contact-fields.mjs.
import { ADMIN } from './util.mjs';
import { tFor } from './i18n.mjs';
import { leadSourceLine, withSource } from './lead-source.mjs';
import { contactFields, phoneOptional } from './contact-fields.mjs';

// Ghi vao cho so dien thoai khi khach bo trong (chi ban Anh, Nhat), de tu van vien khong tuong form bi loi. Admin chi chep o nay vao noi dung su viec va email.
export const NO_PHONE = 'Khách không để số, trả lời qua email';

const CTRL = new RegExp('[' + String.fromCharCode(0) + '-' + String.fromCharCode(8) + String.fromCharCode(11, 12) + String.fromCharCode(14) + '-' + String.fromCharCode(31) + ']', 'g');
const clean = (s, max) => String(s ?? '').replace(CTRL, '').trim().slice(0, max);

export default async function advise({ lang, body }) {
  const t = tFor(lang);
  let data;
  try { data = JSON.parse(body || '{}'); } catch { return { status: 400, json: { ok: false, message: t('Dữ liệu không hợp lệ.', 'Invalid request.', '送信内容を確認できませんでした。') } }; }

  // Truong bay (honeypot): nguoi that khong dien.
  if (clean(data.website, 100)) return { json: { ok: true, message: t('Đã nhận yêu cầu.', 'Request received.', 'ご依頼を承りました。') } };

  const name = clean(data.OwnerName, 100);
  const { email, phone, error } = contactFields(data, t, { optionalPhone: phoneOptional(lang) });
  // 22/12/2026: dong nguon khach (tu dau den, vao trang nao truoc) o cuoi noi dung - src/lead-source.mjs. Chu khach viet giu nguyen, tong <= 1500.
  const source = leadSourceLine(data.LeadSource);
  const content = withSource(clean(data.AdviseContent, 1500), source, 1500);
  const link = clean(data.FavoriteLink, 300);

  if (error) return { json: { ok: false, ...error } };

  const payload = { OwnerName: name, OwnerEmail: email, OwnerMobile: phone || NO_PHONE, AdviseContent: content, FavoriteLink: link };
  const okMsg = phone
    ? t('Đã gửi. Chuyên viên sẽ liên hệ bạn trong giờ làm việc.', 'Sent. A consultant will contact you during office hours.', '送信いたしました。営業時間内に担当者よりご連絡いたします。')
    : t('Đã gửi. Chuyên viên sẽ trả lời bạn qua email trong giờ làm việc.', 'Sent. A consultant will email you during office hours.', '送信いたしました。営業時間内に担当者よりメールでご連絡いたします。');

  if (process.env.PP_LIVE_FORMS !== '1') {
    console.log('[advise] DRY-RUN, khong gui di:', { lang, hasName: !!name, emailLen: email.length, phoneLen: phone.length, contentLen: content.length, link: link.slice(0, 80), source });
    return { json: { ok: true, dryRun: true, message: okMsg } };
  }
  try {
    await postAdmin(`${ADMIN}/${lang === 'en' ? 'en' : 'vi'}/Favourite/IssueLeaseApartment`, payload, 10000);
    return { json: { ok: true, message: okMsg } };
  } catch (e) {
    console.warn('[advise] live send failed:', e.message);
    return { status: 502, json: { ok: false, message: t('Chưa gửi được, vui lòng thử lại hoặc gọi cho chúng tôi.', 'We could not send this. Please try again or call us.', '送信できませんでした。お手数ですが、再度お試しいただくかお電話ください。') } };
  }
}

// Gui sang Admin (Web.Public, ABP). Admin LUON tra HTTP 200, ke ca khi luu that bai:
// { success, result: Notify { code: 1 = Success, 0 = Error, message, detail } } -> phai doc result.code, khong chi HTTP
// (thu that 10/12: chi kiem tra HTTP thi web bao "da gui" ca khi Admin khong luu). Loi -> nem Error (khong ghi du lieu ca nhan).
export async function postAdmin(url, payload, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json; charset=utf-8', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const j = await r.json().catch(() => null);
    const res = j && j.result && typeof j.result === 'object' ? j.result : null;
    const code = res ? (res.code ?? res.Code) : undefined;
    const ok = r.ok && !!j && j.success !== false && (code === undefined || Number(code) === 1 || /^success$/i.test(String(code)));
    if (!ok) throw new Error(`HTTP ${r.status}, success=${j && j.success}, code=${code}, ${String((res && (res.message || res.detail)) || (j && j.error && j.error.message) || '').slice(0, 160)}`);
  } finally {
    clearTimeout(timer);
  }
}
