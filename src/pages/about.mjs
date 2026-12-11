// Ve chung toi: /vi/ve-chung-toi, /en|ja/about-us. Noi dung tinh lay theo page-about.php cua theme WP Resi (ban JA viet kinh ngu),
// phan dong tu About/GetIndex (listUser = doi ngu, listDataAboutUs = hoat dong). Title/description/H1 nhu site goc.
import { esc, img } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ldBreadcrumb, crumbsHtml, ldOrganization } from '../seo.mjs';
import { getAbout } from '../api.mjs';
import { icon, num } from '../page-parts.mjs';
import { clientsList } from './home.mjs';
import { svcHref } from '../svc-data.mjs';

export default async function about({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const a = (await getAbout(lang)) || {};
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Về chúng tôi', 'About us', '企業情報'), url: p.about }];

  const diff = [
    [t('Mạng lưới căn hộ đa dạng', 'A wide network of homes', '幅広い物件ネットワーク'), t('Chúng tôi quản lý mạng lưới căn hộ rộng khắp Hà Nội, đa dạng loại hình và mức ngân sách, đáp ứng nhu cầu của nhiều nhóm khách hàng.', 'We manage homes across Hanoi, in many types and at many budgets, for every kind of household.', 'ハノイ全域で、さまざまなタイプ・ご予算の物件を管理しており、幅広いご要望にお応えいたします。')],
    [t('Dịch vụ cá nhân hóa tiêu chuẩn 5 sao', 'Personal, five-star service', '一人ひとりに合わせた五つ星のサービス'), t('Am hiểu văn hóa từng quốc gia, chúng tôi cá nhân hóa dịch vụ tới từng khách hàng.', 'We understand the culture each client comes from and shape the service around them.', 'お客様それぞれの国の文化を理解し、お一人おひとりに合わせたサービスをご提供いたします。')],
    [t('Ứng dụng công nghệ', 'Technology behind every listing', 'テクノロジーの活用'), t('Nền tảng công nghệ riêng giúp quản lý số lượng lớn căn hộ với tốc độ và độ chính xác cao.', 'Our own platform manages a large inventory of homes quickly and accurately.', '自社開発のシステムで、多数の物件を迅速かつ正確に管理しております。')],
    [t('Văn hóa phục vụ tận tâm', 'Care in every detail', '心のこもったおもてなし'), t('Ở Property Plus, chúng tôi luôn dành trọn sự tận tâm đến từng khách hàng.', 'At Property Plus, every client receives our full attention.', 'プロパティプラスでは、すべてのお客様に誠心誠意お応えいたします。')],
  ];
  const vmm = [
    [t('Tầm nhìn', 'Vision', 'ビジョン'), t('Trở thành công ty số 1 Việt Nam về giải pháp nhà ở trọn gói cho người nước ngoài, với dịch vụ quản gia chuyên nghiệp tiêu chuẩn 5 sao.', 'To be Vietnam’s leading provider of complete housing for foreigners, with professional five-star housekeeping.', '外国人の方向けの総合的な住まいのソリューションで、五つ星水準のプロフェッショナルな管理サービスを備えたベトナムNo.1の企業を目指しております。')],
    [t('Phương châm', 'Motto', 'モットー'), t('Mang đến cho những người bạn quốc tế không gian sống đầy đủ tiện nghi, thoải mái và cảm giác được chào đón ngay từ khi bước qua cánh cửa.', 'To give our international friends a comfortable, well-equipped home that feels welcoming from the moment they open the door.', '海外からお越しの皆様に、快適で設備の整った、扉を開けた瞬間から歓迎を感じられる住まいをお届けいたします。')],
    [t('Sứ mệnh', 'Mission', 'ミッション'), t('Mang lại lợi ích cho cả chủ nhà và khách thuê, nâng cao thu nhập cho người lao động, góp phần phát triển kinh tế Việt Nam.', 'To benefit owners and tenants alike, raise our people’s income and contribute to Vietnam’s economy.', 'オーナー様と入居者様の双方に価値をお届けし、社員の収入を高め、ベトナム経済の発展に貢献いたします。')],
  ];
  const leaders = [
    [t('Ông Phạm Văn Lợi', 'Mr. Pham Van Loi', 'ファム・ヴァン・ロイ'), t('Nhà sáng lập & Chủ tịch HĐQT', 'Founder & Chairman', '創業者・会長'), [t('4 năm kinh nghiệm tại Savills và Cushman & Wakefield', '4 years at Savills and Cushman & Wakefield', 'サヴィルズ、クッシュマン・アンド・ウェイクフィールドで4年の経験'), t('Hơn 10 năm sáng lập và điều hành Property Plus', 'More than 10 years founding and running Property Plus', 'プロパティプラスを創業し、10年以上経営')]],
    [t('Bà Trần Thị Hoa', 'Ms. Tran Thi Hoa', 'チャン・ティ・ホア'), t('Giám đốc kinh doanh', 'Sales Director', '営業部長'), [t('4 năm tại khách sạn Janadeco, 2 năm tại khách sạn Daewoo', '4 years at the Janadeco hotel and 2 at the Daewoo hotel', 'ジャナデコホテルで4年、大宇ホテルで2年の経験'), t('13 năm kinh doanh tại Sofitel Plaza Hanoi (nay là Pan Pacific)', '13 years in sales at Sofitel Plaza Hanoi (now Pan Pacific)', 'ソフィテル・プラザ・ハノイ（現パンパシフィック）で13年の営業経験'), t('Hơn 7 năm điều hành Property Plus', 'More than 7 years running Property Plus', 'プロパティプラスで7年以上の経営')]],
  ];
  // So lieu = khoi "stats" cua trang Gioi thieu dang chay (theme WP Resi page-about.php: 60 du an, 110 doi tac, 1150 khach hang, 750 chu so huu).
  // Viet thanh cau, khong lam hang so to (mau "hero metric").
  const facts = t(`Đến nay, chúng tôi đã làm việc với ${num(60, lang)} dự án, hơn ${num(110, lang)} đối tác, hơn ${num(1150, lang)} khách hàng và ${num(750, lang)} chủ nhà.`,
    `So far we have worked with ${num(60, lang)} projects, more than ${num(110, lang)} partners, more than ${num(1150, lang)} clients and ${num(750, lang)} owners.`,
    `これまでに${num(60, lang)}件のプロジェクト、${num(110, lang)}社以上のパートナー、${num(1150, lang)}名以上のお客様、${num(750, lang)}名のオーナー様とお取引いただいております。`);
  const team = (a.listUser || []).filter((m) => m.title && (m.img || m.imgSize)).slice(0, 12);
  const acts = (a.listDataAboutUs || []).filter((x) => x.title && x.img).slice(0, 6);

  const body = `<section class="ahero">
  <div class="wrap ahero__in">
    ${crumbsHtml(lang, crumbs)}
    <h1 class="ahero__h1">${t('Về chúng tôi', 'About us', '企業情報')}</h1>
    <p class="ahero__lead">${t('Thành lập năm 2011, Property Plus tư vấn, quản lý và cho thuê căn hộ chung cư, căn hộ dịch vụ cao cấp cho người nước ngoài tại Hà Nội.', 'Founded in 2011, Property Plus advises on, manages and leases apartments and premium serviced apartments for foreigners in Hanoi.', '2011年に設立したプロパティプラスは、ハノイで外国人の方向けのアパート・高級サービスアパートのご紹介、管理、賃貸を行っております。')}</p>
    <p class="ahero__facts">${esc(facts)}</p>
  </div>
</section>
<div class="paper ppage">
  <div class="wrap">
    <section class="asec asec--split" aria-labelledby="a-diff">
      <h2 id="a-diff" class="asec__h">${t('Property Plus có gì khác biệt?', 'What makes Property Plus different', 'プロパティプラスの強み')}</h2>
      <ul class="nlist">${diff.map(([h, d]) => `<li><h3>${esc(h)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
      <p class="asec__links"><a class="link" href="${esc(p.list)}">${t('Tìm căn hộ cho thuê', 'Find an apartment', '賃貸物件を探す')} ${icon.arrow}</a><a class="link" href="${esc(p.ours)}">${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')} ${icon.arrow}</a><a class="link" href="${esc(svcHref(lang, 'service', 1))}">${t('Dịch vụ quản lý', 'Our management service', '管理サービス')} ${icon.arrow}</a></p>
    </section>
    <section class="asec" aria-labelledby="a-vmm">
      <h2 id="a-vmm" class="asec__h">${t('Tầm nhìn, phương châm, sứ mệnh', 'Vision, motto and mission', 'ビジョン・モットー・ミッション')}</h2>
      <div class="vmm">${vmm.map(([h, d]) => `<div class="vmm__i"><h3>${esc(h)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
    </section>
    <section class="asec" aria-labelledby="a-lead">
      <h2 id="a-lead" class="asec__h">${t('Ban lãnh đạo', 'Leadership', '経営陣')}</h2>
      <div class="leaders">${leaders.map(([n, r, xs]) => `<div class="leader"><h3 class="leader__n">${esc(n)}</h3><p class="leader__r">${esc(r)}</p><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
    </section>
    ${team.length ? `<section class="asec" aria-labelledby="a-team">
      <div class="asec__row"><h2 id="a-team" class="asec__h">${t('Đội ngũ', 'Our team', 'スタッフ紹介')}</h2><a class="link" href="${esc(p.contact)}">${t('Liên hệ với chúng tôi', 'Get in touch', 'お問い合わせ')} ${icon.arrow}</a></div>
      <ul class="team">${team.map((m) => `<li class="team__i"><span class="team__ph"><img src="${esc(img(m.img || m.imgSize))}" alt="" width="300" height="400" loading="lazy" decoding="async"></span><span class="team__n">${esc(m.title)}</span><span class="team__r">${esc(m.content || '')}</span></li>`).join('')}</ul>
    </section>` : ''}
    <section class="asec" aria-labelledby="a-cli">
      <h2 id="a-cli" class="asec__h">${t('Khách hàng của chúng tôi', 'Residents from these companies', 'ご利用いただいている企業様')}</h2>
      <p class="asec__p">${t('Khách hàng đến từ các tập đoàn và nhiều quốc gia; hơn 1.000 khách hàng đã tin dùng dịch vụ của Property Plus.', 'Our clients come from corporations and countries around the world; more than 1,000 have trusted Property Plus with their home.', '世界各国の企業・国籍のお客様に、これまで1,000名以上ご利用いただいております。')}</p>
      ${clientsList()}
    </section>
    ${acts.length ? `<section class="asec" aria-labelledby="a-act">
      <h2 id="a-act" class="asec__h">${t('Hoạt động của Property Plus', 'Life at Property Plus', 'プロパティプラスの活動')}</h2>
      <ul class="acts">${acts.map((x) => `<li><span class="acts__ph"><img src="${esc(img(x.img))}" alt="" width="480" height="320" loading="lazy" decoding="async"></span><span class="acts__t">${esc(x.title)}</span></li>`).join('')}</ul>
    </section>` : ''}
  </div>
</div>`;

  const html = await layout({
    lang,
    title: t('Công ty bất động sản ở Hà Nội | Property Plus', 'Real estate agency in Hanoi | PROPERTY PLUS', 'ハノイの不動産会社｜Property Plus'),
    desc: t('Property Plus (thành lập năm 2011) tư vấn, quản lý và cho thuê căn hộ, căn hộ dịch vụ cao cấp cho người nước ngoài tại Hà Nội. Xem tầm nhìn và đội ngũ.', 'Founded in 2011, Property Plus advises on, manages and leases apartments and premium serviced apartments for foreigners in Hanoi. Meet our team.', '2011年設立のプロパティプラスは、ハノイで外国人の方向けのアパート・高級サービスアパートのご紹介と管理を行っております。弊社の強みや理念、スタッフをご紹介いたします。'),
    canonical: p.about, alts: { vi: paths('vi').about, en: paths('en').about, ja: paths('ja').about }, robots: ROBOTS_INDEX,
    nav: 'about', body, css: ['home.css', 'pages.css', 'clients.css'], bodyClass: 'pg-about', jsonld: [ldBreadcrumb(crumbs), ldOrganization(lang)],
  });
  return { html };
}
