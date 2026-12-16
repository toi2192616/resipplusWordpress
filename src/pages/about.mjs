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
import { diffItems, vmmItems } from '../brand-copy.mjs';

export default async function about({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const a = (await getAbout(lang)) || {};
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: t('Về chúng tôi', 'About us', '企業情報'), url: p.about }];

  const diff = diffItems(t);
  const vmm = vmmItems(t);
  // 16/12/2026 (Loi): ong Loi hon 15 nam (cong ty lap 2011); ba Hoa = Director of Sales & Marketing (trung chuc danh trong Admin
  // nhan-vien id 4), Daewoo 3 nam, hon 9 nam van hanh Property Plus. Dong Janadeco / Sofitel giu nguyen.
  const leaders = [
    [t('Ông Phạm Văn Lợi', 'Mr. Pham Van Loi', 'ファム・ヴァン・ロイ'), t('Nhà sáng lập & Chủ tịch HĐQT', 'Founder & Chairman', '創業者・会長'), [t('4 năm kinh nghiệm tại Savills và Cushman & Wakefield', '4 years at Savills and Cushman & Wakefield', 'サヴィルズ、クッシュマン・アンド・ウェイクフィールドで4年の経験'), t('Hơn 15 năm thành lập và vận hành Property Plus', 'More than 15 years founding and running Property Plus', 'プロパティプラスを創業し、15年以上にわたり経営')]],
    [t('Bà Trần Thị Hoa', 'Ms. Tran Thi Hoa', 'チャン・ティ・ホア'), t('Giám đốc Sales & Marketing', 'Director of Sales & Marketing', '営業・マーケティング部長'), [t('4 năm tại khách sạn Janadeco, 3 năm tại khách sạn Daewoo', '4 years at the Janadeco hotel and 3 at the Daewoo hotel', 'ジャナデコホテルで4年、大宇ホテルで3年の経験'), t('13 năm kinh doanh tại Sofitel Plaza Hanoi (nay là Pan Pacific)', '13 years in sales at Sofitel Plaza Hanoi (now Pan Pacific)', 'ソフィテル・プラザ・ハノイ（現パンパシフィック）で13年の営業経験'), t('Hơn 9 năm vận hành Property Plus', 'More than 9 years running Property Plus', 'プロパティプラスの運営に9年以上従事')]],
  ];
  // 13/12/2026 (theo yeu cau "toan chu qua nham chan"): giu nguyen noi dung, title, mo ta, JSON-LD; them hinh that cua Property Plus
  // (anh tap the, chan dung ban lanh dao, so do to chuc - lay tu theme WP Resi dang chay, public/img/about/NGUON.txt; anh dich vu
  // public/img/svc-*.webp), so lieu thanh hang so (giong khoi "Thanh tuu" cua web chinh: 60 / 110 / 1150 / 750), bieu tuong cho
  // 4 diem khac biet, dai toi cho Tam nhin - Phuong cham - Su menh, anh hoat dong dang luoi lon nho.
  const stats = [
    [num(60, lang), t('Dự án', 'Projects', 'プロジェクト')],
    [num(110, lang) + '+', t('Đối tác', 'Partners', 'パートナー企業')],
    [num(1150, lang) + '+', t('Khách hàng', 'Clients', 'お客様')],
    [num(750, lang), t('Chủ sở hữu', 'Owners', 'オーナー様')],
  ];
  const ic = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const diffIcons = [
    ic('<path d="M12 21s6-4.9 6-10a6 6 0 1 0-12 0c0 5.1 6 10 6 10Z"/><circle cx="12" cy="11" r="2.2"/><path d="M4 21h16"/>'),
    ic('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"/>'),
    ic('<rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M8 20h8M12 16v4"/><path d="m8.5 10.5 2 2 4-4"/>'),
    ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>'),
  ];
  // Co cau to chuc = so do anh cocautochuc.png cua web chinh (4 khoi, 13 phong), dung lai bang HTML: anh goc nen trong suot, chu mo, khong doc duoc.
  const org = [
    [t('Khối Văn phòng', 'Office group', '管理グループ'), [t('Tài chính - Kế toán', 'Finance & Accounting', '財務・経理部'), t('Nhân sự - Hành chính', 'HR & Administration', '人事・総務部')]],
    [t('Khối Dịch vụ', 'Service group', 'サービスグループ'), [t('Kỹ thuật bảo trì', 'Technical Maintenance', '技術メンテナンス部'), t('Buồng phòng', 'Housekeeping', 'ハウスキーピング部'), t('Chăm sóc khách hàng', 'Customer Service', 'カスタマーサービス部')]],
    [t('Khối Kinh doanh', 'Sales group', '営業グループ'), [t('Cho thuê văn phòng', 'Office Leasing', 'オフィス賃貸部'), t('Cho thuê căn hộ', 'Residence Leasing', '住宅賃貸部'), t('Phát triển bất động sản', 'Property Development', '不動産開発部')]],
    [t('Khối Chiến lược', 'Strategy group', '戦略グループ'), [t('Công nghệ', 'Technology', 'テクノロジー部'), t('Marketing', 'Marketing', 'マーケティング部'), t('Đầu tư nội thất', 'Interior Investment', 'インテリア投資部')]],
  ];
  const leaderImg = ['loi', 'hoa'];
  const team = (a.listUser || []).filter((m) => m.title && (m.img || m.imgSize)).slice(0, 12);
  const acts = (a.listDataAboutUs || []).filter((x) => x.title && x.img).slice(0, 6);
  const teamAlt = t('Đội ngũ Property Plus', 'The Property Plus team', 'プロパティプラスのスタッフ');

  const body = `<section class="ahero abh">
  <div class="wrap abh__in">
    <div class="abh__txt">
      ${crumbsHtml(lang, crumbs)}
      <p class="abh__kick">${t('Thành lập năm 2011 · Hà Nội', 'Since 2011 · Hanoi', '2011年創業・ハノイ')}</p>
      <h1 class="ahero__h1 abh__h1">${t('Về chúng tôi', 'About us', '企業情報')}</h1>
      <p class="ahero__lead">${t('Thành lập năm 2011, Property Plus tư vấn, quản lý và cho thuê căn hộ chung cư, căn hộ dịch vụ cao cấp cho người nước ngoài tại Hà Nội.', 'Founded in 2011, Property Plus advises on, manages and leases apartments and premium serviced apartments for foreigners in Hanoi.', '2011年に設立したプロパティプラスは、ハノイで外国人の方向けのアパート・高級サービスアパートのご紹介、管理、賃貸を行っております。')}</p>
      <div class="abh__cta"><a class="btn btn--gold" href="${esc(p.list)}">${t('Tìm căn hộ cho thuê', 'Find an apartment', '賃貸物件を探す')}</a><a class="btn btn--line" href="${esc(p.contact)}">${t('Liên hệ với chúng tôi', 'Get in touch', 'お問い合わせ')}</a></div>
    </div>
    <figure class="abh__fig"><img src="/assets/img/about/team-1280.webp" srcset="/assets/img/about/team-800.webp 800w, /assets/img/about/team-1280.webp 1280w, /assets/img/about/team-1920.webp 1920w" sizes="(max-width: 1024px) 100vw, 56vw" alt="${esc(teamAlt)}" width="1280" height="853" fetchpriority="high" decoding="async"></figure>
  </div>
  <div class="wrap"><ul class="abh__stats" aria-label="${t('Thành tựu', 'Achievements', '実績')}">${stats.map(([n, l]) => `<li><span class="abh__n num">${esc(n)}</span><span class="abh__l">${esc(l)}</span></li>`).join('')}</ul></div>
</section>
<div class="paper ab">
  <section class="wrap abd" aria-labelledby="a-diff">
    <div class="abd__media" aria-hidden="true">
      <img class="abd__m1" src="/assets/img/svc-quan-ly.webp" alt="" width="744" height="480" loading="lazy" decoding="async">
      <img class="abd__m2" src="/assets/img/svc-don-phong.webp" alt="" width="744" height="480" loading="lazy" decoding="async">
      <img class="abd__m3" src="/assets/img/svc-ky-thuat.webp" alt="" width="744" height="480" loading="lazy" decoding="async">
    </div>
    <div class="abd__body">
      <h2 id="a-diff" class="asec__h">${t('Property Plus có gì khác biệt?', 'What makes Property Plus different', 'プロパティプラスの強み')}</h2>
      <ul class="abd__list">${diff.map(([h, d], i) => `<li><span class="abd__ic">${diffIcons[i] || diffIcons[0]}</span><div><h3>${esc(h)}</h3><p>${esc(d)}</p></div></li>`).join('')}</ul>
      <p class="asec__links"><a class="link" href="${esc(p.ours)}">${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')} ${icon.arrow}</a><a class="link" href="${esc(svcHref(lang, 'service', 1))}">${t('Dịch vụ quản lý', 'Our management service', '管理サービス')} ${icon.arrow}</a></p>
    </div>
  </section>
  <section class="hsec--dark abv" aria-labelledby="a-vmm">
    <div class="wrap">
      <h2 id="a-vmm" class="asec__h abv__h">${t('Tầm nhìn, phương châm, sứ mệnh', 'Vision, motto and mission', 'ビジョン・モットー・ミッション')}</h2>
      <div class="abv__grid">${vmm.map(([h, d], i) => `<div class="abv__i"><span class="abv__n">0${i + 1}</span><h3>${esc(h)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
    </div>
  </section>
  <div class="wrap">
    <section class="asec abl" aria-labelledby="a-lead">
      <h2 id="a-lead" class="asec__h">${t('Ban lãnh đạo', 'Leadership', '経営陣')}</h2>
      <div class="abl__grid">${leaders.map(([n, r, xs], i) => `<article class="abl__card">
        ${leaderImg[i] ? `<span class="abl__ph"><img src="/assets/img/about/leader-${leaderImg[i]}-960.webp" srcset="/assets/img/about/leader-${leaderImg[i]}-480.webp 480w, /assets/img/about/leader-${leaderImg[i]}-960.webp 960w" sizes="(max-width: 760px) 100vw, 560px" alt="${esc(n)}" width="960" height="768" loading="lazy" decoding="async"></span>` : ''}
        <div class="abl__txt"><h3 class="leader__n">${esc(n)}</h3><p class="leader__r">${esc(r)}</p><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </article>`).join('')}</div>
    </section>
    <section class="asec abo" aria-labelledby="a-org">
      <h2 id="a-org" class="asec__h">${t('Cơ cấu tổ chức', 'Organisational structure', '組織図')}</h2>
      <div class="org">
        <div class="org__top"><span class="org__node">${t('Hội đồng quản trị', 'Board of Directors', '取締役会')}</span><span class="org__node">${t('Ban điều hành', 'Board of Management', '経営陣')}</span></div>
        <ul class="org__groups">${org.map(([g, deps]) => `<li class="org__g"><h3 class="org__gh">${esc(g)}</h3><ul class="org__deps">${deps.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></li>`).join('')}</ul>
      </div>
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
      <ul class="aba aba--${acts.length}">${acts.map((x) => `<li><img src="${esc(img(x.img))}" alt="" width="480" height="320" loading="lazy" decoding="async"><span class="aba__t">${esc(x.title)}</span></li>`).join('')}</ul>
    </section>` : ''}
  </div>
</div>`;

  const html = await layout({
    lang,
    title: t('Công ty bất động sản ở Hà Nội | Property Plus', 'Real estate agency in Hanoi | PROPERTY PLUS', 'ハノイの不動産会社｜Property Plus'),
    desc: t('Property Plus (thành lập năm 2011) tư vấn, quản lý và cho thuê căn hộ, căn hộ dịch vụ cao cấp cho người nước ngoài tại Hà Nội. Xem tầm nhìn và đội ngũ.', 'Founded in 2011, Property Plus advises on, manages and leases apartments and premium serviced apartments for foreigners in Hanoi. Meet our team.', '2011年設立のプロパティプラスは、ハノイで外国人の方向けのアパート・高級サービスアパートのご紹介と管理を行っております。弊社の強みや理念、スタッフをご紹介いたします。'),
    canonical: p.about, alts: { vi: paths('vi').about, en: paths('en').about, ja: paths('ja').about }, robots: ROBOTS_INDEX,
    nav: 'about', body, css: ['home.css', 'pages.css', 'clients.css', 'about.css'], bodyClass: 'pg-about', jsonld: [ldBreadcrumb(crumbs), ldOrganization(lang)],
  });
  return { html };
}
