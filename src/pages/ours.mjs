// "Du an cua chung toi" (/vi/du-an-cua-chung-toi, /en|ja/our-residences) - 8/12/2026.
// Dong san pham chu dao: can ho trong chung cu cao cap nhat Ha Noi + dich vu do Property Plus van hanh,
// lua chon o giua can ho dich vu khach san va chung cu tu thue. KHONG dua bang gia / chi phi tung khoan len web (Loi):
// gia tung can van hien nhu moi trang; dich vu da gom ghi o trang chi tiet can (muc Include).
// Du lieu: src/our-projects.mjs (5 du an + can co >= MIN_INCLUDED dich vu Include).
import { esc } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ldBreadcrumb, crumbsHtml, safeJson, abs } from '../seo.mjs';
import { icon, num } from '../page-parts.mjs';
import { unitRows, viewingBlock } from '../detail-parts.mjs';
import { ourData } from '../our-projects.mjs';

const sv = (d) => `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ic = {
  laundry: sv('<rect x="6" y="4" width="20" height="24" rx="3"/><circle cx="16" cy="17" r="6"/><path d="M10 8h2M15 8h2"/>'),
  wifi: sv('<path d="M4 12a17 17 0 0 1 24 0M8 16.5a11 11 0 0 1 16 0M12 21a5 5 0 0 1 8 0"/><circle cx="16" cy="25" r="1.2"/><path d="M20 4.5h8v6"/>'),
  tool: sv('<path d="M19 5a6 6 0 0 0-5.6 8.2L5 21.6 8.4 25l8.4-8.4A6 6 0 0 0 25 11l-3.5 3.5-3.5-1-1-3.5z"/>'),
  care: sv('<path d="M7 17v-3a9 9 0 0 1 18 0v3"/><rect x="5" y="16" width="5" height="8" rx="2"/><rect x="22" y="16" width="5" height="8" rx="2"/><path d="M25 24c0 3-3 4-7 4"/>'),
};

const COPY = {
  title: ['Dự Án Của Chúng Tôi – Chung Cư Cao Cấp Kèm Dịch Vụ | Property Plus', 'Our Residences – Serviced Condominiums in Hanoi | Property Plus', '自社運営物件｜ハノイの高級コンドミニアム（清掃・サポート付き）｜Property Plus'],
  desc: ['Căn hộ tại Vinhomes Metropolis, Starlake, Times City, Ciputra, Indochina Plaza do Property Plus vận hành: buồng phòng, internet, truyền hình, hotline 24/7.',
    'Apartments in Vinhomes Metropolis, Starlake, Times City, Ciputra and Indochina Plaza, run by Property Plus with housekeeping, internet, TV and a 24/7 hotline.',
    'ヴィンホームズ・メトロポリス、スターレイク、タイムズシティ、シプトラ、インドシナプラザの物件を、清掃・インターネット・テレビ・24時間サポート付きでご提供しております。'],
  menu: ['Dự án của chúng tôi', 'Our residences', '自社運営物件'],
  h1: ['Căn hộ chung cư cao cấp, vận hành bằng dịch vụ của Property Plus', 'Hanoi’s finest condominiums, run with Property Plus service', 'ハノイ屈指のコンドミニアムを、プロパティプラスのサービスとともに'],
  lead: ['Chúng tôi chọn những căn hộ đẹp nhất tại các khu chung cư cao cấp bậc nhất Hà Nội và vận hành chúng bằng dịch vụ của chính Property Plus. Bạn có không gian rộng rãi, vị trí đắc địa của chung cư cao cấp, cùng sự chăm sóc chu đáo của một căn hộ dịch vụ.',
    'We choose the best homes in Hanoi’s most sought-after condominiums and run them with our own service. You get the space and address of a premium condominium, with the care of a serviced apartment.',
    'ハノイで最も人気の高いコンドミニアムから選りすぐりのお部屋をご用意し、プロパティプラスが自らサービスを運営しております。高級コンドミニアムならではの広さと立地に、サービスアパートと同じきめ細やかなサポートを添えてお届けいたします。'],
};

export default async function ours({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const T = (a) => t(a[0], a[1], a[2]);
  const { projects, units } = ourData(lang);
  const shown = projects.filter((x) => x.n || x.path);
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: T(COPY.menu), url: p.ours }];

  const middle = `<section class="svc__sec" aria-labelledby="ours-mid">
    <h2 id="ours-mid" class="svc__h2">${t('Một lựa chọn ở giữa', 'The choice in between', 'もうひとつの選択肢')}</h2>
    <p class="svc__lead">${t('Giữa căn hộ dịch vụ khách sạn và căn chung cư tự thuê, chúng tôi mang đến lựa chọn kết hợp ưu điểm của cả hai.', 'Between a hotel-run serviced apartment and a condominium you look after yourself, we offer a home with the best of both.', 'ホテル系サービスアパートと、ご自身で管理する一般のコンドミニアム。その両方の良さを兼ね備えたお住まいをご提案いたします。')}</p>
    <ul class="ours__mid">
      <li><h3>${t('Căn hộ dịch vụ khách sạn', 'Hotel serviced apartment', 'ホテル系サービスアパート')}</h3><p>${t('Dịch vụ đầy đủ, nhưng diện tích thường nhỏ hơn và chi phí ở mức cao nhất.', 'Full service, but usually less space, at the top of the price range.', 'サービスは充実しておりますが、お部屋は比較的コンパクトで、費用は最も高い水準です。')}</p></li>
      <li class="is-ours"><p class="ours__tag">Property Plus</p><h3>${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')}</h3><p>${t('Căn chung cư cao cấp rộng rãi tại những địa chỉ tốt nhất, dịch vụ do Property Plus vận hành, chi phí hợp lý hơn.', 'A spacious home in a premium condominium at the best addresses, with service run by Property Plus, at a more reasonable cost.', '一等地の高級コンドミニアムの広いお部屋に、プロパティプラスが運営するサービスを。費用も無理のない水準です。')}</p></li>
      <li><h3>${t('Chung cư tự thuê', 'A condominium on your own', '一般のコンドミニアム')}</h3><p>${t('Không gian rộng, nhưng bạn tự lo dọn dẹp, internet, truyền hình và mọi sự cố.', 'Plenty of space, but cleaning, internet, TV and every repair are yours to arrange.', '広さは十分ですが、清掃やインターネット、テレビの手配、修理の対応はご自身で行う必要がございます。')}</p></li>
    </ul>
  </section>`;

  const svc = `<section class="svc__sec svc__sec--band" aria-labelledby="ours-svc">
    <h2 id="ours-svc" class="svc__h2">${t('Dịch vụ đi kèm căn hộ', 'Service that comes with the home', 'お部屋に付くサービス')}</h2>
    <ol class="steps steps--4">${[
      ['laundry', t('Buồng phòng và giặt là', 'Housekeeping and laundry', '清掃・洗濯'), t('Dọn dẹp, giặt là theo lịch cố định mỗi tuần, theo quy trình chuẩn khách sạn 5 sao.', 'Cleaning and laundry on a fixed weekly schedule, to five-star hotel standards.', '5つ星ホテル基準の手順で、毎週決まった日に清掃・洗濯を行います。')],
      ['wifi', t('Internet và truyền hình', 'Internet and TV', 'インターネット・テレビ'), t('Lắp đặt sẵn khi bạn nhận nhà, không phải tự làm hợp đồng với nhà mạng.', 'Ready when you move in, with no contracts to sign with providers.', 'ご入居時から利用可能で、通信会社とのご契約は不要です。')],
      ['tool', t('Quản gia và bảo trì', 'Property care and repairs', '管理・メンテナンス'), t('Kỹ thuật viên kiểm tra căn hộ trước khi bàn giao và xử lý nhanh mọi sự cố.', 'Technicians check the home before you arrive and fix any problem quickly.', 'ご入居前に技術スタッフが点検し、不具合にも迅速に対応いたします。')],
      ['care', t('Hỗ trợ 24/7', 'Support around the clock', '24時間サポート'), t('Tiếng Nhật, tiếng Anh và tiếng Việt, vào bất kỳ thời điểm nào.', 'In Japanese, English and Vietnamese, at any hour.', '日本語・英語・ベトナム語で、24時間いつでも承ります。')],
    ].map(([k, h, d], i) => `<li class="steps__i"><span class="steps__n num">${String(i + 1).padStart(2, '0')}</span><span class="steps__ic">${ic[k]}</span><h3 class="steps__h">${esc(h)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
    <p class="ours__note">${t('Các dịch vụ đã gồm trong giá thuê được ghi rõ ở trang của từng căn.', 'Each home’s page lists exactly what its rent includes.', '賃料に含まれるサービスは、各お部屋のページに明記しております。')}</p>
  </section>`;

  const pins = shown.filter((x) => x.lat && x.lng).map((x) => ({ id: x.pid, n: x.name, lat: x.lat, lng: x.lng }));
  const cards = `<section class="svc__sec" aria-labelledby="ours-prj">
    <h2 id="ours-prj" class="svc__h2">${t('Các dự án chúng tôi đang vận hành', 'Where we run our residences', '運営中のプロジェクト')}</h2>
    <p class="svc__lead">${t('Những khu chung cư có hạ tầng và vị trí tốt nhất Hà Nội.', 'Condominiums with Hanoi’s best facilities and locations.', 'ハノイでも設備・立地ともに最上級のコンドミニアムです。')}</p>
    <div class="ours__prj">
      ${pins.length ? `<div class="ours__map"><div id="ours-map" class="omap" role="region" aria-label="${t('Bản đồ các dự án', 'Map of our residences', 'プロジェクトの地図')}"></div><script type="application/json" id="ours-data">${safeJson({ pins })}</script></div>` : ''}
      <ul class="ours__cards">${shown.map((x) => `<li class="ours__card" id="p-${x.pid}">
        ${x.photo ? `<span class="ours__ph"><img src="${esc(x.photo)}" alt="" width="400" height="300" loading="lazy" decoding="async"></span>` : ''}
        <div class="ours__b"><h3 class="ours__n">${x.path ? `<a href="${esc(x.path)}">${esc(x.name)}</a>` : esc(x.name)}</h3>
        ${x.district ? `<span class="ours__d">${esc(x.district)}</span>` : ''}
        ${x.path && x.n ? `<a class="link" href="${esc(x.path)}">${t(`Xem ${num(x.n, lang)} căn đang trống`, `See ${num(x.n, lang)} available home${x.n === 1 ? '' : 's'}`, `空室${num(x.n, lang)}件を見る`)} ${icon.arrow}</a>` : ''}</div>
      </li>`).join('')}</ul>
    </div>
  </section>`;

  const list = units.length ? `<section class="svc__sec" id="units" aria-labelledby="ours-units">
    <h2 id="ours-units" class="svc__h2">${t('Căn hộ Property Plus đang trống', 'Property Plus homes available now', '現在ご案内できるお部屋')}</h2>
    <p class="svc__lead">${t('Giá thuê đã gồm dịch vụ Property Plus.', 'Rents include Property Plus service.', '賃料にはプロパティプラスのサービスが含まれております。')}</p>
    ${unitRows(lang, units, { showBuilding: true })}
  </section>` : '';

  const stats = `<section class="svc__sec" aria-labelledby="ours-num">
    <h2 id="ours-num" class="sr">${t('Property Plus qua những con số', 'Property Plus in numbers', '数字で見るプロパティプラス')}</h2>
    <dl class="ours__stats">
      <div><dt>${t('Thành lập', 'Founded', '設立')}</dt><dd class="num">2011</dd></div>
      <div><dt>${t('Dự án', 'Projects', 'プロジェクト')}</dt><dd class="num">60</dd></div>
      <div><dt>${t('Căn hộ đang quản lý', 'Homes managed', '管理物件')}</dt><dd class="num">${num(750, lang)}</dd></div>
      <div><dt>${t('Khách thuê', 'Residents', 'ご入居者様')}</dt><dd class="num">${num(1050, lang)}</dd></div>
    </dl>
  </section>`;

  const faq = [
    [t('Dự án của Property Plus khác căn hộ dịch vụ thế nào?', 'How is this different from a serviced apartment?', 'サービスアパートとはどう違うのですか？'),
      t('Căn hộ nằm trong các khu chung cư cao cấp nên rộng rãi hơn và có đủ tiện ích của cả khu. Dịch vụ buồng phòng, internet, truyền hình, bảo trì và hỗ trợ 24/7 do Property Plus vận hành như một căn hộ dịch vụ.', 'The homes are in premium condominiums, so they are larger and share the whole complex’s facilities. Housekeeping, internet, TV, repairs and 24/7 support are run by Property Plus, as in a serviced apartment.', '高級コンドミニアム内のお部屋のため広く、敷地内の施設もご利用いただけます。清掃・インターネット・テレビ・メンテナンス・24時間サポートは、サービスアパートと同様にプロパティプラスが運営いたします。')],
    [t('Giá thuê đã gồm những gì?', 'What does the rent include?', '賃料には何が含まれますか？'),
      t('Mỗi căn ghi rõ các dịch vụ đã gồm trong giá thuê ở trang chi tiết của căn. Khi bạn quan tâm một căn cụ thể, chuyên viên sẽ gửi thông tin đầy đủ.', 'Each home’s page lists the services included in its rent. When you are interested in a home, a consultant will send you the full details.', '賃料に含まれるサービスは、各お部屋のページに明記しております。気になるお部屋がございましたら、担当者が詳しいご案内をお送りいたします。')],
    [t('Có hỗ trợ tiếng Nhật không?', 'Is there support in Japanese?', '日本語でのサポートはありますか？'),
      t('Có. Đội ngũ chăm sóc khách hàng hỗ trợ tiếng Nhật, tiếng Anh và tiếng Việt 24/7.', 'Yes. Our customer care team helps in Japanese, English and Vietnamese, 24/7.', 'はい。カスタマーサービスが日本語・英語・ベトナム語で24時間対応いたします。')],
    [t('Làm sao để xem căn hộ?', 'How do I arrange a viewing?', '内見はどのように申し込めますか？'),
      t('Gửi yêu cầu ở cuối trang hoặc gọi hotline. Chuyên viên sẽ xác nhận lịch và đi cùng bạn đến xem.', 'Send a request at the bottom of this page or call us. A consultant will confirm the time and come with you.', 'ページ下部のフォームまたはお電話でお申し込みください。担当者が日時を確認し、内見にご同行いたします。')],
  ];
  const faqHtml = `<section class="svc__sec" aria-labelledby="ours-faq">
    <h2 id="ours-faq" class="svc__h2">${t('Câu hỏi thường gặp', 'Questions', 'よくあるご質問')}</h2>
    <div class="faq ours__faq">${faq.map(([q, a]) => `<details class="faq__i"><summary>${esc(q)}</summary><div class="prose"><p>${esc(a)}</p></div></details>`).join('')}</div>
  </section>`;

  const body = `<div class="paper ppage svc ours">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <p class="svc__eyebrow">${esc(T(COPY.menu))}</p>
      <h1 class="phead__h1">${esc(T(COPY.h1))}</h1>
      <p class="phead__lead">${esc(T(COPY.lead))}</p>
      <p class="ours__cta">${units.length ? `<a class="btn btn--gold" href="#units">${t('Xem căn đang trống', 'See available homes', '空室を見る')}</a>` : `<a class="btn btn--gold" href="#ours-prj">${t('Xem các dự án', 'See the residences', 'プロジェクトを見る')}</a>`}<a class="btn btn--line" href="#viewing">${t('Nhận tư vấn', 'Talk to a consultant', 'ご相談はこちら')}</a></p>
    </header>
    ${middle}
    ${svc}
    ${cards}
    ${list}
    ${stats}
    ${faqHtml}
    ${viewingBlock(lang, { subject: T(COPY.menu), source: p.ours })}
  </div>
</div>`;

  const ld = [ldBreadcrumb(crumbs),
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  if (shown.length) ld.push({ '@context': 'https://schema.org', '@type': 'ItemList', name: T(COPY.menu), itemListElement: shown.filter((x) => x.path).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: abs(x.path) })) });

  const html = await layout({
    lang, title: T(COPY.title), desc: T(COPY.desc),
    canonical: p.ours, alts: { vi: paths('vi').ours, en: paths('en').ours, ja: paths('ja').ours }, robots: ROBOTS_INDEX,
    image: shown.find((x) => x.photo)?.photo, nav: 'ours', map: pins.length > 0, body,
    css: ['pages.css', 'service.css', 'detail.css', 'map.css'], js: ['pages.js'], bodyClass: 'pg-ours', jsonld: ld,
  });
  return { html };
}

export { COPY };
