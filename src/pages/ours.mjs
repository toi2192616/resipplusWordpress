// "Du an cua chung toi" (/vi/du-an-cua-chung-toi, /en|ja/our-residences) - 8/12/2026, PHUONG AN A (Loi chon):
// bo cuc nhu trang du an. Tren cung: khung anh (phim gioi thieu + anh dich vu, nguon src/ours-media.mjs); duoi: bai gioi thieu,
// the gia "tu - den" (cot phai), "Mot lua chon o giua", "Da gom trong gia thue" (icon + video dich vu), roi danh sach du an kieu
// trang tim can + ban do lon dinh khi cuon (ghim ten + khoang gia), con so, cau hoi, form xem nha.
// Gia: chi khoang gia niem yet cua can (nhu moi trang), KHONG bang gia / chi phi tung khoan (Loi).
// Du lieu: src/our-projects.mjs - theo nut tich Admin (10/12/2026): du an tich -> moi can; chi can tich -> du an + dung cac can do.
// Ten du an trong mo ta / gioi thieu lay theo cac du an dang hien.
import { esc } from '../util.mjs';
import { usdRange } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ldBreadcrumb, crumbsHtml, safeJson, abs } from '../seo.mjs';
import { icon, num, perMonth } from '../page-parts.mjs';
import { gallery, priceCard, viewingBlock, contactPhone } from '../detail-parts.mjs';
import { plate } from '../finder-view.mjs';
import { ourData, ourNames } from '../our-projects.mjs';
import { oursMedia } from '../ours-media.mjs';
import { clientsList } from './home.mjs';

const sv = (d) => `<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ic = {
  clean: sv('<path d="M12 4v15M12 19h-6a2 2 0 0 0-2 2v2h12v-2a2 2 0 0 0-2-2"/><circle cx="22" cy="23" r="5"/><path d="M12 6l10 12"/>'),
  laundry: sv('<rect x="6" y="4" width="20" height="24" rx="3"/><circle cx="16" cy="17" r="6"/><path d="M10 8h2M15 8h2"/>'),
  wifi: sv('<path d="M4 12a17 17 0 0 1 24 0M8 16.5a11 11 0 0 1 16 0M12 21a5 5 0 0 1 8 0"/><circle cx="16" cy="25" r="1.2"/>'),
  tv: sv('<rect x="4" y="7" width="24" height="16" rx="2"/><path d="M11 27h10M12 3l4 4 4-4"/>'),
  butler: sv('<circle cx="16" cy="9" r="4.5"/><path d="M7 28c0-5.5 4-9.5 9-9.5s9 4 9 9.5"/><path d="m13 19 3 4 3-4"/>'),
  power: sv('<path d="M18 3 8 18h7l-1 11 10-15h-7z"/>'),
  building: sv('<path d="M6 28V6l10-3v25M16 10h10v18M4 28h24"/><path d="M10 10h2M10 15h2M10 20h2M20 15h2M20 20h2"/>'),
  phone: sv('<path d="M7 5h5l2 6-3 2a15 15 0 0 0 8 8l2-3 6 2v5a2 2 0 0 1-2 2A21 21 0 0 1 5 7a2 2 0 0 1 2-2"/>'),
};

const COPY = {
  title: ['Dự Án Của Chúng Tôi – Chung Cư Cao Cấp Kèm Dịch Vụ | Property Plus', 'Our Residences – Serviced Condominiums in Hanoi | Property Plus', '自社運営物件｜ハノイの高級コンドミニアム（清掃・サポート付き）｜Property Plus'],
  menu: ['Dự án của chúng tôi', 'Our residences', '自社運営物件'],
  h1: ['Căn hộ chung cư cao cấp, vận hành bằng dịch vụ của Property Plus', 'Hanoi’s finest condominiums, run with Property Plus service', 'ハノイ屈指のコンドミニアムを、プロパティプラスのサービスとともに'],
  intro: [
    ['Chúng tôi chọn những căn hộ đẹp nhất tại các khu chung cư cao cấp bậc nhất Hà Nội và vận hành chúng bằng dịch vụ của chính Property Plus. Bạn có không gian rộng rãi, vị trí đắc địa của chung cư cao cấp, cùng sự chăm sóc chu đáo của một căn hộ dịch vụ.',
      'We choose the best homes in Hanoi’s most sought-after condominiums and run them with our own service. You get the space and address of a premium condominium, with the care of a serviced apartment.',
      'ハノイで最も人気の高いコンドミニアムから選りすぐりのお部屋をご用意し、プロパティプラスが自らサービスを運営しております。高級コンドミニアムならではの広さと立地に、サービスアパートと同じきめ細やかなサポートを添えてお届けいたします。'],
  ],
};

// "A, B và C" / "A, B and C" / "A、B、C"
const joinNames = (n, lang) => (n.length < 2 ? n[0] || '' : lang === 'ja' ? n.join('、') : `${n.slice(0, -1).join(', ')} ${lang === 'vi' ? 'và' : 'and'} ${n[n.length - 1]}`);
/** Mo ta trang + doan gioi thieu thu 2 theo cac du an dang hien (nut tich Admin), khong viet cung ten du an. */
function namedCopy(t, lang, names) {
  const L = joinNames(names.slice(0, 5), lang), one = names.length === 1;
  const desc = names.length
    ? t(`Căn hộ tại ${L} do Property Plus vận hành: buồng phòng, internet, truyền hình, hotline 24/7.`, `Apartments in ${L}, run by Property Plus with housekeeping, internet, TV and a 24/7 hotline.`, `${L}の物件を、清掃・インターネット・テレビ・24時間サポート付きでご提供しております。`)
    : t('Căn hộ chung cư cao cấp tại Hà Nội do Property Plus vận hành: buồng phòng, internet, truyền hình, hotline 24/7.', 'Premium condominium apartments in Hanoi, run by Property Plus with housekeeping, internet, TV and a 24/7 hotline.', 'ハノイの高級コンドミニアムを、清掃・インターネット・テレビ・24時間サポート付きでご提供しております。');
  const where = names.length
    ? t(`Các căn nằm tại ${joinNames(names, lang)} – ${one ? 'khu chung cư' : 'những khu'} có hạ tầng, an ninh và tiện ích tốt nhất thành phố.`, `The homes are in ${joinNames(names, lang)}, ${one ? 'a complex' : 'the complexes'} with the city’s best facilities, security and amenities.`, `お部屋は、${joinNames(names, lang)}${one ? 'という' : 'といった'}、設備・セキュリティ・周辺環境ともに市内屈指のコンドミニアムにございます。`)
    : t('Các căn nằm tại những khu chung cư có hạ tầng, an ninh và tiện ích tốt nhất thành phố.', 'The homes are in complexes with the city’s best facilities, security and amenities.', 'お部屋は、設備・セキュリティ・周辺環境ともに市内屈指のコンドミニアムにございます。');
  const care = t(' Property Plus lo buồng phòng, giặt là, internet, truyền hình, bảo trì và hỗ trợ 24/7 bằng tiếng Nhật, tiếng Anh, tiếng Việt, để bạn chỉ việc dọn đến ở.', ' Property Plus takes care of housekeeping, laundry, internet, TV, repairs and 24/7 support in Japanese, English and Vietnamese, so all you need to do is move in.', '清掃・洗濯・インターネット・テレビ・メンテナンス、そして日本語・英語・ベトナム語による24時間サポートはプロパティプラスが担当いたしますので、お客様は安心してご入居いただけます。');
  return { desc, intro2: where + care };
}

// "Da gom trong gia thue": goi dich vu chuan cua dong san pham, cung ten nhom voi muc Include cua Admin
// (id dich vu 4 Don phong, 5 Giat la, 3 Internet, 7 Truyen hinh, 12 Quan ly boi PP, 8 Han muc dien nuoc, 11 Phi quan ly toa nha, 13 Hotline).
const INCLUDED = [
  ['clean', ['Dọn phòng', 'Housekeeping', 'ハウスキーピング'], ['Dọn dẹp căn hộ theo lịch cố định mỗi tuần.', 'Your home cleaned on a fixed weekly schedule.', '毎週決まった日にお部屋を清掃いたします。']],
  ['laundry', ['Giặt là', 'Laundry', '洗濯・アイロンがけ'], ['Giặt, là quần áo theo lịch, có sẵn hóa chất giặt.', 'Washing and ironing on schedule, detergent included.', '洗濯とアイロンがけを定期的に承ります。洗剤もご用意しております。']],
  ['wifi', ['Internet và wifi tốc độ cao', 'High-speed internet and wifi', '高速インターネット・Wi-Fi'], ['Dùng được ngay từ ngày nhận nhà.', 'Ready the day you move in.', 'ご入居初日からご利用いただけます。']],
  ['tv', ['Truyền hình', 'Cable TV', 'テレビ'], ['Có các kênh Nhật Bản và Hàn Quốc.', 'Including Japanese and Korean channels.', '日本・韓国のチャンネルもご覧いただけます。']],
  ['butler', ['Quản lý bởi Property Plus', 'Managed by Property Plus', 'プロパティプラスによる管理'], ['Chuyên viên riêng lo thủ tục, hóa đơn và mọi yêu cầu của bạn.', 'A dedicated coordinator handles paperwork, bills and every request.', '専任スタッフが各種手続きやお支払い、ご要望に対応いたします。']],
  ['power', ['Hạn mức điện nước', 'Electricity and water allowance', '電気・水道（上限内）'], ['Một mức điện, nước mỗi tháng đã gồm trong giá.', 'A monthly allowance is part of the rent.', '毎月一定量までの電気・水道料金が賃料に含まれます。']],
  ['building', ['Phí quản lý tòa nhà', 'Building management fee', '建物管理費'], ['Không phải trả riêng cho ban quản lý tòa nhà.', 'Nothing extra to pay the building.', '建物への管理費を別途お支払いいただく必要はございません。']],
  ['phone', ['Hotline 24/7', '24/7 hotline', '24時間ホットライン'], ['Tiếng Nhật, tiếng Anh và tiếng Việt.', 'In Japanese, English and Vietnamese.', '日本語・英語・ベトナム語で承ります。']],
];

export default async function ours({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const T = (a) => t(a[0], a[1], a[2]);
  const d = ourData(lang);
  const [media, phone] = await Promise.all([oursMedia(lang), contactPhone(lang)]);
  const shown = d.projects.filter((x) => x.n && x.path);
  const named = namedCopy(t, lang, ourNames(shown, lang));
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: T(COPY.menu), url: p.ours }];

  const nProj = shown.length || d.projects.length;
  const districts = [...new Set(shown.map((x) => x.district).filter(Boolean))];
  const homesT = d.total ? t(`${num(d.total, lang)} căn đang trống tại ${nProj} dự án`, `${num(d.total, lang)} ${d.total === 1 ? 'home' : 'homes'} available in ${nProj} ${nProj === 1 ? 'residence' : 'residences'}`, `${nProj}プロジェクト・空室${num(d.total, lang)}件`) : '';
  const range = d.min ? usdRange(d.min, d.max) : '';
  const card = priceCard(lang, { price: d.min, priceMax: d.max, meta: esc(homesT), phone });

  const head = `<header class="dhead">
    ${crumbsHtml(lang, crumbs)}
    <p class="svc__eyebrow ours__eyebrow">${esc(T(COPY.menu))}</p>
    <h1 class="dhead__h1">${esc(T(COPY.h1))}</h1>
    ${districts.length ? `<p class="dhead__sub">${icon.pin}<span>${esc(t(`${nProj} dự án tại ${districts.join(', ')}, Hà Nội`, `${nProj} ${nProj === 1 ? 'residence' : 'residences'} in ${districts.join(', ')}, Hanoi`, `ハノイ・${districts.join('、')}の${nProj}プロジェクト`))}</span></p>` : ''}
    ${homesT ? `<ul class="dstrip"><li>${icon.bed}<span>${esc(homesT)}</span></li>${range ? `<li class="dstrip__p num">${range}<small>${perMonth(lang)}</small></li>` : ''}</ul>` : ''}
    <div class="ours__intro">${COPY.intro.map((x) => `<p>${esc(T(x))}</p>`).join('')}<p>${esc(named.intro2)}</p></div>
    <p class="ours__jump"><a class="btn btn--gold" href="#ours-prj">${icon.pin}<span>${t('Xem các dự án trên bản đồ', 'See the residences on the map', '地図でプロジェクトを見る')}</span>${icon.arrow}</a></p>
  </header>`;

  const middle = `<section class="dsec" aria-labelledby="ours-mid">
    <h2 id="ours-mid" class="dsec__h">${t('Một lựa chọn ở giữa', 'The choice in between', 'もうひとつの選択肢')}</h2>
    <p class="ours__lead">${t('Giữa căn hộ dịch vụ khách sạn và căn chung cư tự thuê, chúng tôi mang đến lựa chọn kết hợp ưu điểm của cả hai.', 'Between a hotel-run serviced apartment and a condominium you look after yourself, we offer a home with the best of both.', 'ホテル系サービスアパートと、ご自身で管理する一般のコンドミニアム。その両方の良さを兼ね備えたお住まいをご提案いたします。')}</p>
    <ul class="ours__mid">
      <li><h3>${t('Căn hộ dịch vụ khách sạn', 'Hotel serviced apartment', 'ホテル系サービスアパート')}</h3><p>${t('Dịch vụ đầy đủ, nhưng diện tích thường nhỏ hơn và chi phí ở mức cao nhất.', 'Full service, but usually less space, at the top of the price range.', 'サービスは充実しておりますが、お部屋は比較的コンパクトで、費用は最も高い水準です。')}</p></li>
      <li class="is-ours"><p class="ours__tag">Property Plus</p><h3>${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')}</h3><p>${t('Căn chung cư cao cấp rộng rãi tại những địa chỉ tốt nhất, dịch vụ do Property Plus vận hành, chi phí hợp lý hơn.', 'A spacious home in a premium condominium at the best addresses, with service run by Property Plus, at a more reasonable cost.', '一等地の高級コンドミニアムの広いお部屋に、プロパティプラスが運営するサービスを。費用も無理のない水準です。')}</p></li>
      <li><h3>${t('Chung cư tự thuê', 'A condominium on your own', '一般のコンドミニアム')}</h3><p>${t('Không gian rộng, nhưng bạn tự lo dọn dẹp, internet, truyền hình và mọi sự cố.', 'Plenty of space, but cleaning, internet, TV and every repair are yours to arrange.', '広さは十分ですが、清掃やインターネット、テレビの手配、修理の対応はご自身で行う必要がございます。')}</p></li>
    </ul>
  </section>`;

  const vids = media.videos.length ? `<h3 class="dsec__h3 ours__vh">${t('Xem đội ngũ làm việc', 'See the team at work', 'スタッフの仕事ぶりをご覧ください')}</h3>
    <ul class="vids ours__vids">${media.videos.map((v) => `<li><button class="vid" type="button" data-yt="${esc(v.id)}" aria-label="${esc(t('Phát video: ', 'Play video: ', '動画を再生：') + v.title)}">
      <span class="vid__ph"><img src="${esc(v.img)}" alt="" width="480" height="360" loading="lazy" decoding="async"><span class="vid__play">${icon.play}</span></span>
      <span class="vid__t">${esc(v.title)}</span></button></li>`).join('')}</ul>` : '';
  const included = `<section class="dsec" id="included" aria-labelledby="ours-inc">
    <h2 id="ours-inc" class="dsec__h">${t('Đã gồm trong giá thuê', 'Included in the rent', '賃料に含まれるもの')}</h2>
    <p class="ours__lead">${t('Một mức giá, đủ dịch vụ để bạn ở ngay từ ngày đầu.', 'One rent, with everything you need from the first day.', 'ひとつの賃料で、ご入居初日から必要なサービスがそろいます。')}</p>
    <ul class="ours__inc">${INCLUDED.map(([k, n, note]) => `<li><span class="ours__inc-ic">${ic[k]}</span><span class="ours__inc-b"><span class="ours__inc-n">${icon.check}${esc(T(n))}</span><span class="ours__inc-v">${esc(T(note))}</span></span></li>`).join('')}</ul>
    <p class="ours__note">${t('Dịch vụ cụ thể của từng căn được ghi ở trang chi tiết căn hộ.', 'Each home’s page lists exactly what its rent includes.', '各お部屋に含まれるサービスは、お部屋のページに明記しております。')}</p>
    ${vids}
  </section>`;

  const pins = shown.filter((x) => x.lat && x.lng).map((x) => ({ id: x.pid, lat: x.lat, lng: x.lng, p: x.min, max: x.max, n: x.n, name: x.name, url: x.path, ph: x.photoSmall, b: x.b, a: x.a }));
  const anyPP = shown.some((x) => x.pp);
  const where = shown.length ? `<section class="ours__where" id="ours-prj" aria-labelledby="ours-prj-h">
    <div class="wrap">
      <h2 id="ours-prj-h" class="dsec__h">${t('Các dự án của chúng tôi', 'Where our residences are', '運営中のプロジェクト')}</h2>
      <p class="ours__lead">${t('Khoảng giá từ căn nhỏ nhất đến căn lớn nhất của mỗi dự án. Rê chuột vào dự án để thấy vị trí trên bản đồ.', 'Rents from the smallest to the largest home in each residence. Point at a residence to find it on the map.', '各プロジェクトの、最も小さなお部屋から最も大きなお部屋までの賃料です。プロジェクトにカーソルを合わせると、地図上の位置をご確認いただけます。')}${anyPP ? ` <span class="ours__ppkey"><span class="u__pp">PP</span>${t('căn do Property Plus vận hành, giá đã gồm dịch vụ', 'run by Property Plus, service included', 'プロパティプラス運営、サービス込み')}</span>` : ''}</p>
      <div class="ours__split">
        <ol class="plates ours__plates" data-ours-list>${shown.map((g, i) => plate(lang, g, i, { h: 'h3', lazy: true })).join('')}</ol>
        ${pins.length ? `<div class="ours__map"><div id="ours-map" class="omap" role="region" aria-label="${t('Bản đồ các dự án', 'Map of our residences', 'プロジェクトの地図')}"></div></div>` : ''}
      </div>
    </div>
    <script type="application/json" id="ours-data">${safeJson({ pins })}</script>
  </section>` : `<section class="ours__where" id="ours-prj" aria-labelledby="ours-prj-h">
    <div class="wrap">
      <h2 id="ours-prj-h" class="dsec__h">${t('Các dự án của chúng tôi', 'Where our residences are', '運営中のプロジェクト')}</h2>
      <p class="ours__lead">${t('Danh sách căn đang được cập nhật. Bạn để lại yêu cầu ở cuối trang, chuyên viên sẽ gửi các căn phù hợp đang trống.', 'Our list of homes is being updated. Leave a request at the bottom of the page and a consultant will send you the homes available now.', '現在、物件情報を更新しております。ページ下部のフォームからお問い合わせいただければ、担当者よりご案内可能なお部屋をお送りいたします。')}</p>
    </div>
  </section>`;

  const stats = `<section class="dsec" aria-labelledby="ours-num">
    <h2 id="ours-num" class="sr">${t('Property Plus qua những con số', 'Property Plus in numbers', '数字で見るプロパティプラス')}</h2>
    <dl class="ours__stats">
      <div><dt>${t('Thành lập', 'Founded', '設立')}</dt><dd class="num">2011</dd></div>
      <div><dt>${t('Dự án', 'Projects', 'プロジェクト')}</dt><dd class="num">60</dd></div>
      <div><dt>${t('Căn hộ đang quản lý', 'Homes managed', '管理物件')}</dt><dd class="num">${num(750, lang)}</dd></div>
      <div><dt>${t('Khách thuê', 'Residents', 'ご入居者様')}</dt><dd class="num">${num(1050, lang)}</dd></div>
    </dl>
  </section>`;

  // 11/12: khach nuoc ngoai (nhat la khach Nhat) xem ky "ai da thue qua cong ty nay" -> dai logo khach hang ngay truoc FAQ/form.
  // Tieu de noi "qua Property Plus" (moi dong san pham), khong ngu y cac cong ty nay o trong cac can tu van hanh.
  const clientsSec = `<section class="dsec ours__cli" aria-labelledby="ours-cli">
    <h2 id="ours-cli" class="dsec__h">${t('Doanh nghiệp đã thuê nhà qua Property Plus', 'Companies whose people rent through Property Plus', 'プロパティプラスをご利用いただいている企業様')}</h2>
    <p class="ours__lead">${t('Từ năm 2011, hơn 1.000 khách thuê từ các tập đoàn Nhật Bản và quốc tế đã chọn Property Plus.', 'Since 2011, more than 1,000 residents from Japanese and international companies have chosen Property Plus.', '2011年の創業以来、日系企業をはじめ各国企業の1,000名以上のお客様にご利用いただいております。')}</p>
    ${clientsList()}
  </section>`;

  const faq = [
    [t('Dự án của Property Plus khác căn hộ dịch vụ thế nào?', 'How is this different from a serviced apartment?', 'サービスアパートとはどう違うのですか？'),
      t('Căn hộ nằm trong các khu chung cư cao cấp nên rộng rãi hơn và có đủ tiện ích của cả khu. Dịch vụ buồng phòng, internet, truyền hình, bảo trì và hỗ trợ 24/7 do Property Plus vận hành như một căn hộ dịch vụ.', 'The homes are in premium condominiums, so they are larger and share the whole complex’s facilities. Housekeeping, internet, TV, repairs and 24/7 support are run by Property Plus, as in a serviced apartment.', '高級コンドミニアム内のお部屋のため広く、敷地内の施設もご利用いただけます。清掃・インターネット・テレビ・メンテナンス・24時間サポートは、サービスアパートと同様にプロパティプラスが運営いたします。')],
    [t('Giá thuê đã gồm những gì?', 'What does the rent include?', '賃料には何が含まれますか？'),
      t('Các dịch vụ trong mục "Đã gồm trong giá thuê" ở trên. Mỗi căn ghi rõ dịch vụ của căn đó ở trang chi tiết; khi bạn quan tâm một căn, chuyên viên sẽ gửi thông tin đầy đủ.', 'The services listed under "Included in the rent" above. Each home’s page shows exactly what its rent covers, and a consultant will send full details for any home you like.', '上記「賃料に含まれるもの」のサービスです。各お部屋の内容はお部屋のページに明記しており、気になるお部屋がございましたら担当者が詳しいご案内をお送りいたします。')],
    [t('Có hỗ trợ tiếng Nhật không?', 'Is there support in Japanese?', '日本語でのサポートはありますか？'),
      t('Có. Đội ngũ chăm sóc khách hàng hỗ trợ tiếng Nhật, tiếng Anh và tiếng Việt 24/7.', 'Yes. Our customer care team helps in Japanese, English and Vietnamese, 24/7.', 'はい。カスタマーサービスが日本語・英語・ベトナム語で24時間対応いたします。')],
    [t('Làm sao để xem căn hộ?', 'How do I arrange a viewing?', '内見はどのように申し込めますか？'),
      t('Gửi yêu cầu ở cuối trang hoặc gọi hotline. Chuyên viên sẽ xác nhận lịch và đi cùng bạn đến xem.', 'Send a request at the bottom of this page or call us. A consultant will confirm the time and come with you.', 'ページ下部のフォームまたはお電話でお申し込みください。担当者が日時を確認し、内見にご同行いたします。')],
  ];
  const faqHtml = `<section class="dsec" aria-labelledby="ours-faq">
    <h2 id="ours-faq" class="dsec__h">${t('Câu hỏi thường gặp', 'Questions', 'よくあるご質問')}</h2>
    <div class="faq">${faq.map(([q, a]) => `<details class="faq__i"><summary>${esc(q)}</summary><div class="prose"><p>${esc(a)}</p></div></details>`).join('')}</div>
  </section>`;

  const film = { play: t('Xem phim giới thiệu Property Plus', 'Play the Property Plus film', 'プロパティプラスの紹介動画を再生'), tag: t('Phim giới thiệu', 'Our film', '紹介動画') };
  const body = `${gallery(lang, media.photos, media.video ? `https://www.youtube.com/watch?v=${media.video}` : '', '', false, film)}
<div class="paper dpage ours">
  <div class="wrap dpage__in">
    <div class="dmain">
      ${head}
      <div class="dside dside--mobile">${card}</div>
      ${middle}
      ${included}
    </div>
    <aside class="dside dside--desk" aria-label="${t('Giá và đặt lịch', 'Price and viewing', '賃料とご予約')}">${card}</aside>
  </div>
  ${where}
  <div class="wrap ours__tail">
    ${stats}
    ${clientsSec}
    ${faqHtml}
    ${viewingBlock(lang, { subject: T(COPY.menu), source: p.ours })}
  </div>
</div>`;

  const ld = [ldBreadcrumb(crumbs),
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  if (shown.length) ld.push({ '@context': 'https://schema.org', '@type': 'ItemList', name: T(COPY.menu), itemListElement: shown.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: abs(x.path) })) });

  const html = await layout({
    lang, title: T(COPY.title), desc: named.desc,
    canonical: p.ours, alts: { vi: paths('vi').ours, en: paths('en').ours, ja: paths('ja').ours }, robots: ROBOTS_INDEX,
    image: media.video ? `https://i.ytimg.com/vi/${media.video}/maxresdefault.jpg` : media.photos[0]?.big || shown.find((x) => x.photo)?.photo,
    nav: 'ours', map: pins.length > 0 ? 'lazy' : false, body,
    css: ['detail.css', 'map.css', 'service.css', 'pages.css', 'clients.css'], js: ['detail.js', 'pages.js'], bodyClass: 'pg-ours pg-detail', jsonld: ld,
  });
  return { html };
}

export { COPY };
