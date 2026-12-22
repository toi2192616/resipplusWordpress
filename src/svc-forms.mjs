// Form "Dang ky dich vu" (/service/...-4) va "Dang ky cho thue nha" (/owner/...). MAC DINH CHAY THU: khong gui lead that.
// Chi khi PP_LIVE_FORMS=1 moi chuyen tiep sang API that:
//   - Dang ky dich vu: gom cac lua chon + thong tin can thanh 1 doan chu, gui nhu form tu van ({vi|en}/Favourite/IssueLeaseApartment,
//     AdviseContent). Ly do (thu that 10/12): Service/IssueLeaseApartmentService doi ten truong khac (NameProject, People, Price...)
//     nen Admin nhan trong du an/tang/dich vu - ca web chinh WP cung mat tu 09/2026. Loi (10/12): "chon cac truong chi la rut gon thanh text".
//   - {lang}/Owner/IssueNewApartment (inc/owner-register-route.php) - kem PhotoList base64.
// Kiem tra giong goc: email hop le + so dien thoai 9-11 chu so + dong y dieu khoan.
import { ADMIN } from './util.mjs';
import { tFor } from './i18n.mjs';
import { postAdmin } from './advise.mjs';
import { leadSourceLine, withSource } from './lead-source.mjs';

const CTRL = new RegExp('[' + String.fromCharCode(0) + '-' + String.fromCharCode(8) + String.fromCharCode(11, 12) + String.fromCharCode(14) + '-' + String.fromCharCode(31) + ']', 'g');
const clean = (s, max = 150) => String(s ?? '').replace(CTRL, '').trim().slice(0, max);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_PHOTOS = 10;

export default async function svcForm({ kind, lang, body }) {
  const t = tFor(lang);
  let d;
  try { d = JSON.parse(body || '{}'); } catch { return { status: 400, json: { ok: false, message: t('Dữ liệu không hợp lệ.', 'Invalid request.', '送信内容を確認できませんでした。') } }; }
  if (clean(d.website, 100)) return { json: { ok: true, message: t('Đã nhận yêu cầu.', 'Request received.', 'ご依頼を承りました。') } };

  const name = clean(d.OwnerName, 100), email = clean(d.OwnerEmail, 100);
  let phone = clean(d.OwnerMobile, 30).replace(/[\s.\-()]/g, '');
  if (phone.startsWith('+84')) phone = '0' + phone.slice(3); else if (phone.startsWith('+')) phone = phone.slice(1);
  const fail = (field, message) => ({ json: { ok: false, field, message } });
  if (!email) return fail('OwnerEmail', t('Vui lòng nhập email.', 'Please enter your email.', 'メールアドレスをご入力ください。'));
  if (!EMAIL_RE.test(email)) return fail('OwnerEmail', t('Email không đúng định dạng.', 'That email address does not look right.', 'メールアドレスの形式をご確認ください。'));
  if (!phone) return fail('OwnerMobile', t('Vui lòng nhập số điện thoại.', 'Please enter your phone number.', 'お電話番号をご入力ください。'));
  if (!/^\d{9,11}$/.test(phone)) return fail('OwnerMobile', t('Số điện thoại cần 9–11 chữ số.', 'Phone numbers need 9–11 digits.', 'お電話番号は9〜11桁の数字でご入力ください。'));
  if (!d.DongYDieuKhoan) return fail('DongYDieuKhoan', t('Vui lòng đồng ý với điều khoản để tiếp tục.', 'Please accept the terms to continue.', '利用規約へのご同意をお願いいたします。'));

  const source = leadSourceLine(d.LeadSource); // 22/12/2026: nguon khach, 1 dong cuoi noi dung (src/lead-source.mjs)
  let url, payload, okMsg, info;
  if (kind === 'service') {
    const price = (Array.isArray(d.InputPrice) ? d.InputPrice : []).slice(0, 30).map((r) => ({ name: clean(r?.name, 120), value: clean(r?.value, 120) })).filter((r) => r.name);
    const apt = [
      [t('Tên dự án', 'Project', 'プロジェクト名'), clean(d.ProjectName)],
      [t('Tòa nhà', 'Building', '建物名'), clean(d.BuildingName)],
      [t('Tầng', 'Floor', '階'), clean(d.FloorNo, 20)],
      [t('Số phòng', 'Unit no.', '部屋番号'), clean(d.RoomNo, 20)],
      [t('Diện tích', 'Area', '面積'), clean(d.Area, 20) && clean(d.Area, 20) + ' m²'],
      [t('Số phòng ngủ', 'Bedrooms', '寝室数'), clean(d.BedroomQty, 5)],
      [t('Số người ở', 'Occupants', '入居人数'), clean(d.PersonQty, 5)],
    ].filter(([, v]) => v);
    const lines = [t('Đăng ký sử dụng dịch vụ Property Plus cho căn hộ của tôi.', 'I would like to register Property Plus services for my apartment.', '所有するお部屋について、プロパティプラスのサービスの利用を申し込みます。')];
    if (apt.length) lines.push('', t('Căn hộ:', 'Apartment:', 'お部屋の情報：'), ...apt.map(([k, v]) => `- ${k}: ${v}`));
    if (price.length) lines.push('', t('Dịch vụ chọn:', 'Services chosen:', 'ご希望のサービス：'), ...price.map((r) => `- ${r.name}: ${r.value || '-'}`));
    const link = clean(d.FavoriteLink, 300);
    payload = { OwnerName: name, OwnerEmail: email, OwnerMobile: phone, AdviseContent: withSource(lines.join('\n').slice(0, 2500), source, 2500), FavoriteLink: /^https?:\/\//.test(link) ? link : '' };
    url = `${ADMIN}/${lang === 'en' ? 'en' : 'vi'}/Favourite/IssueLeaseApartment`;
    okMsg = t('Đăng ký dịch vụ thành công, chúng tôi sẽ liên hệ lại sớm nhất!', 'Your service registration was successful, we will contact you soon!', 'サービスのお申込みを承りました。担当者より追ってご連絡いたします。');
    info = { options: price.length, chars: payload.AdviseContent.length, source };
  } else {
    const photos = (Array.isArray(d.PhotoList) ? d.PhotoList : []).filter((x) => typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(x)).slice(0, MAX_PHOTOS);
    payload = {
      OwnerName: name, OwnerEmail: email, OwnerMobile: phone,
      NameProject: clean(d.NameProject), NameBuilding: clean(d.NameBuilding), NumberFloor: clean(d.NumberFloor, 20), NumberApartment: clean(d.NumberApartment, 20),
      Area: clean(d.Area, 20), Bedroom: clean(d.Bedroom, 5), WCroom: clean(d.WCroom, 5), NTT: clean(d.NTT, 40), Remarks: withSource(clean(d.Remarks, 1500), source, 1500),
      IsNegotiatePrice: !!d.IsNegotiatePrice, TotalPrice: clean(d.TotalPrice, 20), TotalPriceUnit: ['VND', 'USD', 'JPY'].includes(d.TotalPriceUnit) ? d.TotalPriceUnit : 'VND',
      PhotoList: photos, FavoriteLink: clean(d.FavoriteLink, 300),
    };
    url = `${ADMIN}/${lang}/Owner/IssueNewApartment`;
    okMsg = t('Đăng ký cho thuê nhà thành công, chúng tôi sẽ liên hệ lại sớm nhất!', 'Your leasing registration was successful, we will contact you soon!', '物件のご登録を承りました。担当者より追ってご連絡いたします。');
    info = { photos: photos.length, kb: Math.round(photos.reduce((s, x) => s + x.length, 0) / 1024), remarksLen: payload.Remarks.length, source };
  }

  if (process.env.PP_LIVE_FORMS !== '1') {
    console.log(`[${kind}-register] DRY-RUN, khong gui di:`, { lang, emailLen: email.length, phoneLen: phone.length, ...info });
    return { json: { ok: true, dryRun: true, message: okMsg } };
  }
  try {
    await postAdmin(url, payload, kind === 'owner' ? 20000 : 10000);
    return { json: { ok: true, message: okMsg } };
  } catch (e) {
    console.warn(`[${kind}-register] live send failed:`, e.message);
    return { status: 502, json: { ok: false, message: t('Gửi yêu cầu thất bại, vui lòng thử lại sau.', 'Failed to send your request, please try again later.', '送信できませんでした。お手数ですが、時間をおいて再度お試しください。') } };
  }
}
