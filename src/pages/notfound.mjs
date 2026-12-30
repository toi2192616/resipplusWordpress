// 404 (va 410 cho trang biet thu da bo; gone: 'unit' = can ho da ngung dang web, 23/12/2026). Khong index; goi y quay lai ban do.
import { layout } from '../layout.mjs';
import { tFor, paths } from '../i18n.mjs';
import { ROBOTS_NOINDEX } from '../seo.mjs';

export default async function notFound({ lang = 'en', gone = false }) {
  const t = tFor(lang), p = paths(lang);
  const unit = gone === 'unit';
  const h = unit ? t('Căn hộ này đã ngừng đăng', 'This apartment is no longer listed', 'このお部屋は掲載を終了いたしました')
    : gone ? t('Trang này đã ngừng', 'This page has been retired', 'このページは掲載を終了いたしました') : t('Không tìm thấy trang', 'Page not found', 'ページが見つかりません');
  const body = `<section class="paper wrap state">
  <h1>${h}</h1>
  <p>${unit ? t('Căn hộ này không còn được đăng cho thuê. Các căn đang trống vẫn có trên bản đồ, hoặc bạn nhờ chuyên viên tìm căn tương tự.', 'This apartment is no longer listed for rent. Homes available now are on the map, or ask a consultant to find a similar one.', 'このお部屋の募集は終了いたしました。現在募集中のお部屋は地図からご覧いただけます。似た条件のお部屋をお探しの場合は、担当者にご相談ください。')
    : gone ? t('Property Plus không còn cho thuê biệt thự. Các căn hộ dịch vụ và chung cư vẫn đang chờ bạn trên bản đồ.', 'Property Plus no longer lists villas. Serviced apartments and condominiums are still on the map.', 'Property Plusではヴィラの掲載を終了いたしました。サービスアパートとコンドミニアムは引き続き地図からご覧いただけます。')
    : t('Đường dẫn này không còn hoặc chưa từng tồn tại. Căn hộ có thể đã được thuê.', 'This link no longer exists. The residence may already be let.', 'このリンクは現在ご利用いただけません。物件はすでに成約済みの可能性がございます。')}</p>
  <p class="state__actions"><a class="btn btn--gold" href="${p.list}">${t('Xem căn hộ trên bản đồ', 'Browse residences on the map', '地図で物件を探す')}</a> <a class="btn btn--line" href="${p.contact}">${t('Hỏi chuyên viên', 'Ask a consultant', '担当者に相談する')}</a></p>
</section>`;
  const html = await layout({ lang, title: `${h} | Property Plus`, robots: ROBOTS_NOINDEX, body, css: ['pages.css'], visit: ['Other', unit ? 'Căn hộ đã ngừng đăng' : gone ? 'Trang đã ngừng' : 'Trang không tìm thấy'] });
  return { status: gone ? 410 : 404, html };
}
