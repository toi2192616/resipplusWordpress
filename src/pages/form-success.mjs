// Trang cam on sau khi gui form: /Apartment/IssueLeaseApartmentSuccses (port page-form-success.php + inc/form-success-route.php
// cua theme WP Resi, goc la send-mail-succes.component cua web Angular). Xem src/tracking.mjs: trang nay chi de GTM dem 1 "chuyen doi"
// (GA4 + Google Ads, trigger Page Path chua "IssueLeaseApartmentSuccses") - JS nap an trong iframe sau khi form gui thanh cong.
// Luon noindex + khong cache, khong co link toi, khong vao sitemap. GTM nap NGAY (khong cho tuong tac) de iframe kip ban su kien.
import { layout } from '../layout.mjs';
import { tFor, paths } from '../i18n.mjs';

export default async function formSuccess({ lang = 'en' }) {
  const t = tFor(lang), p = paths(lang);
  // Tieu de giong route Angular cu (title trang = cau thong bao).
  const msg = t('Gửi hỗ trợ thành công, chúng tôi sẽ liên hệ sớm nhất với bạn!', 'Your request has been sent. We will contact you as soon as possible.', 'お問い合わせを送信いたしました。担当者より早急にご連絡いたします。');
  const body = `<section class="paper wrap state">
  <h1>${t('Thông báo', 'Notice', 'お知らせ')}</h1>
  <p>${msg}</p>
  <p class="state__actions"><a class="btn btn--gold" href="${p.list}">${t('Xem căn hộ trên bản đồ', 'Browse residences on the map', '地図で物件を探す')}</a></p>
</section>`;
  const html = await layout({ lang, title: msg, robots: 'noindex, nofollow', body, css: ['pages.css'], gtmNow: true });
  return { status: 200, html };
}
