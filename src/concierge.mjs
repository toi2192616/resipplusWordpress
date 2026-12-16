// Chuyen vien tu van (giong khoi lien he cua web chinh: anh Giam doc Sales & Marketing + Giam doc Kinh doanh nguoi Nhat).
// Nguon: Home/FooterInvokeAsync -> listUser (ten, chuc danh, anh), phone/email (duong day Viet-Anh / tieng Nhat).
// Anh nho cat san trong public/img/staff (anh goc Admin PNG 150-175 KB, qua nang de nap tren moi trang) - khong co thi dung anh Admin.
import { esc, img } from './util.mjs';
import { tFor, paths } from './i18n.mjs';
import { getFooter } from './api.mjs';
import { icon } from './page-parts.mjs';

export const LINE_URL = 'https://line.me/ti/p/TAkfiXNubz';
export const ZALO_URL = 'https://zalo.me/0865364866';
export const MESSENGER_URL = 'https://m.me/100076484342575';
// 14/12: anh moi (Admin nhan-vien 4/38 doi sang anh net hon) -> ten file moi v2 de khong dinh cache 1 ngay cua anh cu.
const LOCAL_PHOTO = { 4: 'hoa-v2', 38: 'megumi-v2' };
// 16/12 (Loi): email rieng tung nguoi - Admin nhan-vien khong co o email, cau hinh chi co email theo duong day (Viet-Anh = enquiry@).
// Chi doi email tren the nguoi; dong email chung o chan trang / trang Lien he van theo Admin.
const STAFF_EMAIL = { 4: 'hoa.tran@propertyplus.com.vn' };

const digits = (s) => String(s || '').replace(/\D/g, '');
export const telHref = (s) => 'tel:+84' + digits(s).replace(/^0/, '');
export const fmtTel = (s) => { const d = digits(s); return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : String(s || ''); };
const isJa = (label) => /japan|nhật|日本/i.test(label);

// Bieu tuong kenh chat (net manh, cung kieu bo icon cua site).
const sv = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const chatIcon = {
  line: sv('<path d="M12 4C7 4 3 7.2 3 11.2c0 3.6 3.2 6.6 7.5 7.1l-.4 2.2c-.1.5.4.8.8.5l3.4-2.8C18.3 17.6 21 14.7 21 11.2 21 7.2 17 4 12 4Z"/>'),
  zalo: sv('<rect x="3.5" y="4" width="17" height="15" rx="4.5"/><path d="M8 9.5h4l-4 4.5h4M14.5 9.5v4.5"/>'),
  messenger: sv('<path d="M12 3.5c-4.8 0-8.5 3.5-8.5 8 0 2.5 1.2 4.7 3.1 6.1V21l2.9-1.6c.8.2 1.6.3 2.5.3 4.8 0 8.5-3.5 8.5-8s-3.7-8.2-8.5-8.2Z"/><path d="m7.5 13.8 3-3.2 2 2 3-3.2"/>'),
};

/** { people[], phones[], emails[], care } - people da ghep duong day dien thoai + email cung thu tu (Admin: Viet-Anh truoc, tieng Nhat sau). */
export async function consultants(lang) {
  const f = (await getFooter(lang)) || {};
  const pair = (arr) => (arr || []).map((x) => ({ label: String(x.value || '').trim(), v: String(x.stringExtension1 || '').trim() })).filter((x) => x.v);
  const phones = pair(f.phone), emails = pair(f.email);
  const people = (f.listUser || []).filter((u) => u.title).map((u, i) => {
    const local = LOCAL_PHOTO[u.id];
    return {
      id: u.id, name: String(u.title).trim(), role: String(u.content || '').trim(),
      photo: local ? `/assets/img/staff/${local}-160.webp` : img(u.img || u.imgSize),
      portrait: local ? `/assets/img/staff/${local}-300.webp` : img(u.img || u.imgSize),
      phone: phones[i] || null,
      // 12/12: email gan voi nguoi (Admin khong co email rieng tung nguoi -> ghep theo thu tu nhu so dien thoai); STAFF_EMAIL uu tien
      email: STAFF_EMAIL[u.id] ? { label: emails[i]?.label || '', v: STAFF_EMAIL[u.id] } : emails[i] || null,
    };
  });
  // Trang tieng Nhat: nguoi/duong day tieng Nhat len dau.
  if (lang === 'ja') {
    people.sort((a, b) => Number(isJa(b.phone?.label || '')) - Number(isJa(a.phone?.label || '')));
    phones.sort((a, b) => Number(isJa(b.label)) - Number(isJa(a.label)));
    emails.sort((a, b) => Number(isJa(b.label)) - Number(isJa(a.label)));
  }
  // Phong cham soc khach hang: phan sau dau "|" cua company.phone / company.email ("0866 923 923 & 0888 666 470").
  const after = (s) => String(s || '').split('|')[1] || '';
  const care = {
    phones: after(f.company?.phone).split(/[&,;]/).map((s) => s.trim()).filter((s) => digits(s).length >= 9),
    email: after(f.company?.email).trim(),
  };
  return { people, phones, emails, care };
}

/**
 * Khoi lien he dung chung (12/12, theo yeu cau): NGUOI + EMAIL (anh, ten, chuc danh, email), SO DIEN THOAI de ben duoi kem nhan
 * ngon ngu (chi so dien thoai moi phan biet nguoi nghe noi tieng Viet-Anh hay tieng Nhat; email thi khong), roi nut chat.
 * Dung o bang "Tu van truc tiep" (conciergeHtml) va the gia cot phai trang toa nha / can ho (detail-parts priceCard).
 */
export function teamHtml(lang, { people = [], phones = [] }, { size = 60 } = {}) {
  const t = tFor(lang);
  if (!people.length) return '';
  return `<ul class="cc__people">
      ${people.map((x) => `<li class="cc__p">
        <img class="cc__ph" src="${esc(x.photo)}" alt="${esc(x.name)}" width="${size}" height="${size}" loading="lazy" decoding="async">
        <div class="cc__who"><p class="cc__n">${esc(x.name)}</p><p class="cc__r">${esc(x.role)}</p>${x.email ? `<a class="cc__mail" href="mailto:${esc(x.email.v)}">${icon.mail}<span>${esc(x.email.v)}</span></a>` : ''}</div>
      </li>`).join('')}
    </ul>
    ${phones.length ? `<div class="cc__tels" role="group" aria-label="${t('Điện thoại', 'Phone', 'お電話')}">${phones.map((x) => `<a class="cc__call" href="${telHref(x.v)}">${icon.phone}<span><small>${esc(x.label)}</small><span class="num">${esc(fmtTel(x.v))}</span></span></a>`).join('')}</div>` : ''}
    <div class="cc__chat" role="group" aria-label="${t('Nhắn tin', 'Chat', 'チャット')}">
      <a href="${LINE_URL}" target="_blank" rel="noopener">${chatIcon.line}<span>LINE</span></a>
      <a href="${ZALO_URL}" target="_blank" rel="noopener">${chatIcon.zalo}<span>Zalo</span></a>
      <a href="${MESSENGER_URL}" target="_blank" rel="noopener">${chatIcon.messenger}<span>Messenger</span></a>
    </div>`;
}

/** Nut noi goc phai + bang lien he (mo bang JS trong site.js). In o cuoi moi trang. */
export async function conciergeHtml(lang) {
  const t = tFor(lang), p = paths(lang);
  const cc = await consultants(lang);
  const { people } = cc;
  if (!people.length) return '';
  const faces = people.slice(0, 2);
  return `<div class="cc" data-cc>
  <button class="cc__btn" type="button" aria-expanded="false" aria-controls="cc-panel">
    <span class="cc__faces" aria-hidden="true">${faces.map((x) => `<img class="cc__face" src="${esc(x.photo)}" alt="" width="44" height="44" loading="lazy" decoding="async">`).join('')}<i class="cc__live"></i></span>
    <span class="cc__label">${t('Tư vấn trực tiếp', 'Talk to a consultant', '担当者に相談する')}</span>
  </button>
  <div class="cc__panel paper" id="cc-panel" role="dialog" aria-labelledby="cc-h" hidden>
    <div class="cc__head">
      <p class="cc__h" id="cc-h">${t('Chúng tôi luôn sẵn lòng hỗ trợ', 'We are here to help', 'お気軽にご相談ください')}</p>
      <p class="cc__sub"><span class="cc__dot" aria-hidden="true"></span><span data-cc-status>${t('Thứ Hai – Thứ Sáu, 8:30–17:30', 'Monday to Friday, 8:30–17:30', '月曜日〜金曜日 8:30〜17:30')}</span></p>
      <button class="cc__x" type="button" aria-label="${t('Đóng', 'Close', '閉じる')}">${icon.close}</button>
    </div>
    ${teamHtml(lang, cc)}
    <a class="cc__more" href="${p.contact}">${t('Gửi yêu cầu tư vấn', 'Send us your request', 'ご相談フォームへ')} ${icon.arrow}</a>
  </div>
</div>`;
}
