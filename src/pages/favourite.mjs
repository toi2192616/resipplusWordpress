// Danh sach da luu: /{lang}/danh-sach-yeu-thich. Id can luu o localStorage (public/js/site.js), trang nay goi /api/units de ve lai
// (public/js/pages.js). noindex nhu site goc. Form gui ca danh sach cho chuyen vien.
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_NOINDEX, crumbsHtml } from '../seo.mjs';
import { icon, viewingForm } from '../page-parts.mjs';
import { fxNoteText, vndOn } from '../fx.mjs';

export default async function favourite({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Căn đã lưu', 'Saved homes', '保存した物件'), url: p.favourite }];
  const body = `<div class="paper ppage">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <h1 class="phead__h1">${t('Căn đã lưu', 'Saved homes', '保存した物件')}</h1>
      <p class="phead__lead">${t('Danh sách lưu trên trình duyệt này. Gửi cho chuyên viên để được sắp xếp lịch xem một lần cho tất cả.', 'Your list is kept in this browser. Send it to a consultant and we will arrange to view them all in one trip.', 'このブラウザに保存されております。担当者にお送りいただければ、まとめて内見できるよう手配いたします。')}</p>
    </header>
    <div class="fav" data-fav>
      <div class="fav__list" data-fav-list aria-live="polite"><p class="muted--paper">${t('Đang tải…', 'Loading…', '読み込み中…')}</p></div>
      ${vndOn(lang) ? `<p class="fxnote" data-fav-note hidden>${fxNoteText(lang)}</p>` : ''}
      <div class="fav__empty" data-fav-empty hidden>
        <p>${t('Bạn chưa lưu căn nào. Bấm “Lưu căn này” trên trang căn hộ để thêm vào đây.', 'You have not saved any homes yet. Press “Save” on an apartment page to add it here.', 'まだ保存された物件はございません。物件ページの「保存する」を押すとこちらに追加されます。')}</p>
        <a class="btn btn--gold" href="${p.list}">${icon.map}${t('Xem trên bản đồ', 'See on the map', '地図で見る')}</a>
      </div>
      <section class="fav__send" data-fav-send hidden aria-labelledby="fav-h">
        <h2 id="fav-h" class="dsec__h">${t('Gửi danh sách cho chuyên viên', 'Send the list to a consultant', '担当者にリストを送る')}</h2>
        ${viewingForm(lang, { id: 'fav', source: p.favourite })}
      </section>
    </div>
  </div>
</div>`;
  const html = await layout({
    lang, title: t('Căn đã lưu | Property Plus', 'Saved homes | Property Plus', '保存した物件 | Property Plus'), canonical: p.favourite,
    desc: t('Các căn hộ bạn đã lưu khi xem trên Property Plus, để so sánh và đặt lịch xem nhà.', 'The apartments you saved while browsing Property Plus, ready to compare and book a viewing.', 'Property Plusで保存したアパートメントの一覧です。比較や内覧のご予約にご利用ください。'),
    robots: ROBOTS_NOINDEX, nav: 'favourite', body, css: ['detail.css', 'pages.css'], js: ['pages.js'], bodyClass: 'pg-fav', visit: ['Other', 'Căn đã lưu'],
  });
  return { html };
}
