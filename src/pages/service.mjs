// Dich vu (/{lang}/service/{alias}-{1..4}) va Chu nha (/{lang}/owner/{alias}) - cung URL, tieu de, mo ta nhu web chinh.
// Noi dung = chu tinh cua theme WP Resi (parts/service-*.php, parts/owner-*.php) qua tu dien L(); cot video = Service/ServiceType
// (video that cua cong ty); trang Dang ky dich vu lay bang tuy chon Service/RegistService. Form gui /api/svc-register, /api/owner-register
// (mac dinh chay thu, chi gui that khi PP_LIVE_FORMS=1).
import { esc, img } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ldBreadcrumb, crumbsHtml, ldService } from '../seo.mjs';
import { apiGet } from '../api.mjs';
import { icon } from '../page-parts.mjs';
import { L as Lf, join, SERVICES, OWNERS, svcHref, resolveSvc, svcDesc, svcHead } from '../svc-data.mjs';
import { consultants, telHref, fmtTel } from '../concierge.mjs';

// Chuoi IN HOA cua ban goc -> viet thuong dau cau (tieng Nhat khong doi).
const sc = (s) => (s && s === s.toUpperCase() && /[A-ZÀ-Ỹ]/.test(s) ? s.charAt(0) + s.slice(1).toLocaleLowerCase() : s);
const strip = (s) => String(s || '').replace(/[:：]\s*$/, '');

// Bieu tuong net manh cho tung hang muc (thay hinh minh hoa phang cua ban goc).
const sv = (d) => `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ic = {
  care: sv('<path d="M7 17v-3a9 9 0 0 1 18 0v3"/><rect x="5" y="16" width="5" height="8" rx="2"/><rect x="22" y="16" width="5" height="8" rx="2"/><path d="M25 24c0 3-3 4-7 4"/>'),
  doc: sv('<path d="M9 4h10l6 6v18H9z"/><path d="M19 4v6h6M13 16h8M13 20h8M13 24h5"/>'),
  card: sv('<rect x="4" y="8" width="24" height="16" rx="3"/><path d="M4 13h24M9 19h5"/>'),
  laundry: sv('<rect x="6" y="4" width="20" height="24" rx="3"/><circle cx="16" cy="17" r="6"/><path d="M10 8h2M15 8h2"/>'),
  bin: sv('<path d="M7 9h18M13 9V6h6v3M9 9l1.5 18h11L23 9"/><path d="M14 14v9M18 14v9"/>'),
  bed: sv('<path d="M4 24V9M4 18h24v6M28 18v-3a4 4 0 0 0-4-4H14v7"/><circle cx="9" cy="14" r="2.5"/>'),
  bath: sv('<path d="M5 16h22v3a6 6 0 0 1-6 6h-10a6 6 0 0 1-6-6v-3zM8 16V7a3 3 0 0 1 6 0"/><path d="M9 25l-1 3M23 25l1 3"/>'),
  kitchen: sv('<path d="M8 4v10a3 3 0 0 0 6 0V4M11 4v24M22 28V4c-3 2-4 6-4 10h4"/>'),
  vacuum: sv('<path d="M12 4v15M12 19h-6a2 2 0 0 0-2 2v2h12v-2a2 2 0 0 0-2-2"/><circle cx="22" cy="23" r="5"/><path d="M12 6l10 12"/>'),
  phone: sv('<rect x="10" y="3" width="12" height="26" rx="3"/><path d="M14 25h4"/>'),
  people: sv('<circle cx="12" cy="11" r="4"/><circle cx="22" cy="12" r="3"/><path d="M4 26c0-4.4 3.6-7 8-7s8 2.6 8 7M20 19.5c3.5 0 8 1.5 8 6"/>'),
  clock: sv('<circle cx="16" cy="16" r="11"/><path d="M16 10v6l4 3"/>'),
  chat: sv('<path d="M5 7h22v14H14l-6 5v-5H5z"/><path d="M10 12h12M10 16h8"/>'),
  star: sv('<path d="m16 4 3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L16 22.6l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.2z"/>'),
  shield: sv('<path d="M16 3 6 7v8c0 6.5 4.3 11.5 10 14 5.7-2.5 10-7.5 10-14V7z"/><path d="m11.5 16 3.2 3.2 6-6.4"/>'),
};

function videoItems(raw) {
  return (raw?.result || []).map((x) => {
    const m = String(x.content || '').match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
    return m && x.img ? { id: m[1], title: String(x.title || '').trim(), img: img(x.img) } : null;
  }).filter(Boolean);
}

function videosHtml(lang, list) {
  const t = tFor(lang);
  if (!list.length) return '';
  return `<section class="svc__sec" aria-labelledby="svc-vid">
    <h2 id="svc-vid" class="svc__h2">${t('Xem chúng tôi làm việc', 'See us at work', '実際のサービスをご覧ください')}</h2>
    <ul class="vids">${list.map((v) => `<li><button class="vid" type="button" data-yt="${esc(v.id)}" aria-label="${esc(t('Phát video: ', 'Play video: ', '動画を再生：') + v.title)}">
      <span class="vid__ph"><img src="${esc(v.img)}" alt="" width="480" height="360" loading="lazy" decoding="async"><span class="vid__play">${icon.play}</span></span>
      <span class="vid__t">${esc(v.title)}</span></button></li>`).join('')}</ul>
  </section>`;
}

// Bang chuyen vien (anh chan dung) cuoi moi trang - cung nguon voi nut noi goc phai.
function peopleBand(lang, cc, p) {
  const t = tFor(lang);
  if (!cc.people.length) return '';
  return `<section class="svc__people" aria-labelledby="svc-ppl">
    <div class="svc__people-t">
      <p class="svc__eyebrow">${t('Người đồng hành cùng bạn', 'The people who look after you', '担当者のご紹介')}</p>
      <h2 id="svc-ppl" class="svc__h2">${t('Một cuộc gọi là đủ – chúng tôi lo phần còn lại', 'One call, and we take care of the rest', 'お電話一本で、あとはお任せください')}</h2>
      <p class="svc__lead">${t('Đội ngũ nói tiếng Nhật, tiếng Anh và tiếng Việt trực tiếp tiếp nhận yêu cầu và theo dõi đến khi hoàn tất.', 'Our Japanese, English and Vietnamese speaking team takes your request in person and follows it through to the end.', '日本語・英語・ベトナム語に対応するスタッフが直接ご要望を承り、完了まで責任をもって対応いたします。')}</p>
      <div class="svc__people-cta"><a class="btn btn--gold" href="${p.contact}">${t('Gửi yêu cầu', 'Send a request', 'お問い合わせ')}</a>${cc.phones[0] ? `<a class="btn btn--line" href="${telHref(cc.phones[0].v)}">${icon.phone}<span class="num">${esc(fmtTel(cc.phones[0].v))}</span></a>` : ''}</div>
    </div>
    <ul class="svc__faces">${cc.people.slice(0, 2).map((x) => `<li class="pcard">
      <span class="pcard__ph"><img src="${esc(x.portrait)}" alt="${esc(x.name)}" width="300" height="375" loading="lazy" decoding="async"></span>
      <span class="pcard__n">${esc(x.name)}</span><span class="pcard__r">${esc(x.role)}</span>
      ${x.phone ? `<a class="pcard__tel" href="${telHref(x.phone.v)}">${esc(x.phone.label)} · <span class="num">${esc(fmtTel(x.phone.v))}</span></a>` : ''}
    </li>`).join('')}</ul>
  </section>`;
}

// lvl: muc tieu de cua tung buoc. Khoi dau trang (chua co h2 nao phia tren) dung h2 de khong nhay h1 -> h3 (Lighthouse heading-order).
const steps = (items, cls = '', lvl = 3) => `<ol class="steps${cls}">${items.map(([ico, h, d], i) => `<li class="steps__i"><span class="steps__n num">${String(i + 1).padStart(2, '0')}</span>${ico ? `<span class="steps__ic">${ic[ico]}</span>` : ''}<h${lvl} class="steps__h">${esc(h)}</h${lvl}><p>${esc(d)}</p></li>`).join('')}</ol>`;

function body1(L) {
  return `<section class="svc__sec">${steps([
    ['care', L('Chăm sóc khách hàng'), L('Xử lý tất cả các vấn đề khách hàng gặp phải trong suốt quá trình sử dụng dịch vụ của Property Plus')],
    ['doc', L('Giải quyết thủ tục hành chính'), L('Đại diện khách hàng làm việc với chính quyền sở tại về việc lưu trú và các thủ tục hành chính')],
    ['card', L('Hỗ trợ quản lý tài chính căn hộ'), L('Đảm bảo các loại hóa đơn dịch vụ được thanh toán đúng hạn')],
  ], ' steps--3', 2)}</section>
  <section class="svc__sec svc__sec--band" aria-labelledby="svc-flow">
    <h2 id="svc-flow" class="svc__h2">${esc(sc(L('QUY TRÌNH CHĂM SÓC KHÁCH HÀNG')))}</h2>
    ${steps([
      ['clock', L('Sẵn sàng 24/7'), L('Hệ thống hotline Anh - Nhật - Việt sẵn sàng 24/07')],
      ['phone', L('Dùng được ở mọi tòa nhà'), L('Khách đang ở tòa nhà không do Property Plus vận hành cũng dùng được dịch vụ quản lý.')],
      ['people', L('Điều phối'), L('Linh hoạt giữa các bộ phận chuyên môn để xử lý vấn đề của khách hàng')],
      ['chat', L('Phản hồi'), L('Đưa giải pháp và phương án xử lý trong 2 giờ, tính trong giờ làm việc')],
      ['star', L('Nhận đánh giá'), L('Thường xuyên xin đánh giá để liên tục cải thiện dịch vụ')],
    ], ' steps--line')}
  </section>`;
}

function body2(lang, L) {
  return `<section class="svc__sec"><p class="svc__lead">${esc(L('Bạn có thể đặt riêng dịch vụ dọn phòng, không cần dùng kèm dịch vụ khác.'))}</p>${steps([
    ['laundry', L('Giặt là'), L('Kiểm tra, phân loại chất liệu trước khi giặt là quần áo (sử dụng máy giặt)')],
    ['bin', L('Dọn rác'), L('Xử lý rác và các vật dụng không sử dụng trong căn hộ')],
    ['bed', L('Dọn dẹp phòng ngủ'), L('Dọn dẹp, thay ga trải giường')],
    ['bath', L('Dọn dẹp phòng tắm'), L('Dọn dẹp phòng tắm, diệt khuẩn, cọ rửa sạch sẽ')],
    ['kitchen', L('Dọn dẹp khu vực bếp'), L('Rửa bát, lau chùi khu vực bếp')],
    ['vacuum', L('Hút bụi'), L('Hút bụi sàn và lau sạch các bề mặt trong nhà, ban công và lô gia')],
  ], ' steps--3', 2)}</section>
  <section class="svc__sec svc__sec--band" aria-labelledby="svc-q">
    <h2 id="svc-q" class="svc__h2">${esc(sc(join(lang, L('CAM KẾT'), L('CHẤT LƯỢNG'))))}</h2>
    <p class="svc__lead">${esc(L('Đảm bảo sau khi dọn phòng'))}</p>
    ${steps([
      [null, L('Vệ sinh'), L('Luôn đảm bảo vệ sinh căn hộ sạch sẽ, các thiết bị hoạt động tốt')],
      [null, L('Đảm bảo'), L('Bảo mật mọi thông tin cá nhân và đảm bảo đồ đạc trong căn hộ')],
      [null, L('Giám sát'), L('Mọi phát sinh bất thường trong căn hộ đều được báo cáo kịp thời tới khách hàng')],
    ], ' steps--3 steps--plain')}
  </section>`;
}

function body3(L) {
  const rows = [
    [L('03 tháng 01 lần'), L('Hệ thống nước, máy giặt, quạt, quạt thông gió, ti vi, và internet')],
    [L('04 tháng 01 lần'), L('Hệ thống điều hoà')],
    [L('06 tháng 01 lần'), L('Vệ sinh thảm và sofa, ghế ăn, silicon khu vực bếp và nhà tắm')],
    [L('12 tháng 01 lần'), L('Tường, rèm, cửa, két, đồng hồ, điều khiển')],
  ];
  return `<div class="svc__two">
    <section class="svc__sec" aria-labelledby="svc-p1">
      <h2 id="svc-p1" class="svc__h3"><span class="num">01</span>${esc(L('Quy trình bảo dưỡng định kỳ các danh mục sau'))}</h2>
      <dl class="sched">${rows.map(([k, v]) => `<div class="sched__r"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </section>
    <section class="svc__sec" aria-labelledby="svc-p2">
      <h2 id="svc-p2" class="svc__h3"><span class="num">02</span>${esc(L('Quy trình xử lý sự cố phát sinh'))}</h2>
      ${steps([
        ['phone', L('Tiếp nhận thông tin'), L('Tiếp nhận các vấn đề phát sinh tại căn hộ qua hotline.')],
        ['clock', L('Kiểm tra và đưa phương án xử lý'), L('Nhân viên kỹ thuật đến căn hộ kiểm tra và đưa ra phương án xử lý trong vòng 2 giờ, tính trong giờ làm việc.')],
        ['people', L('Sự cố khẩn cấp ban đêm'), L('Hotline nghe máy 24/7. Việc không thể đợi đến sáng, như vỡ ống nước trên trần hay nước ngập vào nhà, chúng tôi sắp xếp nhân viên đến trong đêm. Các việc sửa chữa khác làm trong giờ làm việc.')],
      ], ' steps--stack')}
    </section>
  </div>
  <section class="svc__sec svc__promise" aria-labelledby="svc-safe">
    <h2 id="svc-safe" class="svc__h2">${esc(L('Đảm bảo an toàn - an ninh trong căn hộ'))}</h2>
    <p>${esc(L('Property Plus cam kết an toàn an ninh tuyệt đối trong căn hộ. Chúng tôi sẽ chịu trách nhiệm hoàn toàn về thiệt hại tài sản do nhân viên của Property Plus tạo ra trong căn hộ khách hàng sử dụng dịch vụ của chúng tôi.'))}</p>
  </section>`;
}

// Truong nhap dung chung 2 form (ten field = ten that cua API).
const fld = (id, name, label, attrs = '', unit = '') => `<div class="field${unit ? ' field--unit' : ''}"><label for="${id}">${esc(label)}</label><input id="${id}" name="${name}" ${attrs}>${unit ? `<span class="field__u">${unit}</span>` : ''}</div>`;

function contactFields(lang, L, pre, termsHref) {
  const t = tFor(lang);
  return `<fieldset class="sform__set">
      <legend class="sform__lg">${esc(L('Nhập thông tin liên hệ của bạn'))}</legend>
      <p class="sform__hint">${esc(L('Trong giờ làm việc, chuyên viên thường gọi lại trong vòng 2 giờ.'))}</p>
      <div class="sform__grid">
        ${fld(`${pre}-name`, 'OwnerName', L('Họ và tên'), 'type="text" maxlength="100" autocomplete="name"')}
        ${fld(`${pre}-email`, 'OwnerEmail', L('Địa chỉ email') + ' *', 'type="email" maxlength="100" autocomplete="email" required')}
        ${fld(`${pre}-phone`, 'OwnerMobile', L('Số điện thoại') + ' *', 'type="tel" inputmode="tel" maxlength="30" autocomplete="tel" required')}
      </div>
      <label class="tick"><input type="checkbox" name="DongYDieuKhoan" value="1" required><span>${esc(L('Tôi đồng ý với điều khoản và dịch vụ của Property Plus'))}${termsHref ? ` (<a href="${esc(termsHref)}" target="_blank" rel="noopener">${t('xem', 'read', '詳細')}</a>)` : ''}</span></label>
    </fieldset>`;
}

function body4(lang, L, list, termsHref) {
  const t = tFor(lang);
  const ctrl = (x, i) => {
    const id = `sv-${i}`, name = String(x.name || '').split('|')[0].trim();
    const type = Number(x.type) || 0;
    let c = '';
    if (type === 3) {
      let opts = [];
      try { opts = JSON.parse(String(x.value || '[]')); } catch { opts = []; }
      c = `<select id="${id}" data-svc-name="${esc(name)}" data-svc-type="3">${opts.map((o) => String(o).split('|')[0].trim()).filter(Boolean).map((o) => `<option>${esc(o)}</option>`).join('')}</select>`;
    } else if (type === 2) c = `<select id="${id}" data-svc-name="${esc(name)}" data-svc-type="2"><option value="1">${esc(L('Có'))}</option><option value="0">${esc(L('Không'))}</option></select>`;
    else if (type === 1) c = `<input id="${id}" type="number" min="0" inputmode="numeric" value="${esc(String(x.default || '0').split('|')[0] || '0')}" data-svc-name="${esc(name)}" data-svc-type="1">`;
    else c = `<input id="${id}" type="text" value="${esc(String(x.default ?? ''))}" data-svc-name="${esc(name)}" data-svc-type="${type}">`;
    return `<div class="field sopt"><label for="${id}">${esc(name)}</label>${c}</div>`;
  };
  return `<form class="sform" data-sform="svc" novalidate>
    ${list.length ? `<fieldset class="sform__set">
      <legend class="sform__lg">${esc(L('Tiện ích'))}</legend>
      <div class="sform__grid sform__grid--opts">${list.map(ctrl).join('')}</div>
      <p class="sform__hint">${esc(L('Khách hàng có thể tăng hoặc giảm các dịch vụ theo yêu cầu, công cụ chỉ mang tính chất tham khảo xin vui lòng liên hệ chúng tôi để biết thêm chi tiết.'))}</p>
    </fieldset>` : `<p class="sform__hint">${esc(L('Vui lòng liên hệ nhân viên PropertyPlus để được tư vấn'))}</p>`}
    <fieldset class="sform__set">
      <legend class="sform__lg">${esc(L('Hãy cho chúng tôi biết thông tin căn hộ của bạn'))}</legend>
      <div class="sform__grid">
        ${fld('sv-project', 'ProjectName', L('Tên dự án'), 'type="text" maxlength="150"')}
        ${fld('sv-building', 'BuildingName', L('Tên tòa nhà'), 'type="text" maxlength="150"')}
        ${fld('sv-area', 'Area', L('Diện tích'), 'type="number" min="0" inputmode="decimal"', 'm²')}
        ${fld('sv-floor', 'FloorNo', L('Tầng'), 'type="text" maxlength="20"')}
        ${fld('sv-room', 'RoomNo', L('Số phòng'), 'type="text" maxlength="20"')}
        ${fld('sv-bed', 'BedroomQty', L('Số phòng ngủ'), 'type="number" min="0" max="10" inputmode="numeric" value="1"')}
        ${fld('sv-ppl', 'PersonQty', L('Số người ở'), 'type="number" min="1" max="20" inputmode="numeric" value="1"')}
      </div>
    </fieldset>
    ${contactFields(lang, L, 'sv', termsHref)}
    <div class="vform__hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    <button class="btn btn--gold sform__go" type="submit">${esc(sc(L('HOÀN TẤT ĐĂNG KÝ SỬ DỤNG DỊCH VỤ')))}</button>
    <div class="vform__msg" role="status" aria-live="polite" hidden></div>
    <p class="vform__note">${t('Miễn phí, không ràng buộc. Chuyên viên sẽ gọi lại để xác nhận trước khi bắt đầu dịch vụ.', 'Free and without obligation. A consultant will call you to confirm before any service starts.', '無料・ご契約義務はございません。サービス開始前に担当者よりご確認のお電話を差し上げます。')}</p>
  </form>`;
}

function owner1(lang, L, p) {
  // 23/12/2026: link ngu canh toi bai #286 (alias tung ngon ngu theo API, bai Nhat dung chung alias voi bai Anh).
  const guide = lang === 'vi'
    ? `Khai báo tạm trú cho khách, thuế cho thuê nhà năm 2026 và các điều khoản nên có trong hợp đồng được trình bày trong bài <a href="${p.blog('cho-nguoi-nuoc-ngoai-thue-can-ho-tai-ha-noi-chu-nha-can-lam-gi', 286)}">Cho người nước ngoài thuê căn hộ tại Hà Nội: chủ nhà cần làm gì?</a>`
    : lang === 'en'
      ? `If you are a foreign owner, our guide to <a href="${p.blog('renting-out-your-apartment-in-hanoi-as-a-foreign-owner', 286)}">renting out your apartment in Hanoi</a> covers the ward notice, the 2026 tax rules and sending the rent home.`
      : `人民委員会への届出、2026年の税金、日本への送金につきましては、<a href="${p.blog('renting-out-your-apartment-in-hanoi-as-a-foreign-owner', 286)}">外国人オーナー様の手続きと税金</a>の記事で詳しくご案内しております。`;
  const qa = [
    [L('Làm sao để đảm bảo chất lượng căn hộ sau thời gian thuê?'), `<p>${esc(L('Ngay khi nhận bàn giao căn hộ, Property Plus tiến hành xử lý căn hộ chuẩn kỹ thuật đầu vào từ hệ thống điện, nước, điều hòa, máy móc trang thiết bị đến tường sàn... Hơn nữa, lịch bảo dưỡng định kì giúp duy trì chất lượng căn hộ, tránh tình trạng xuống cấp, hỏng hóc sau thời gian thuê.'))}</p><p>${esc(L('Cùng với đó, căn hộ của bạn sẽ luôn được vệ sinh hàng tuần bởi đội ngũ dọn phòng tiêu chuẩn 05 sao.'))}</p><p>${esc(L('Sử dụng dịch vụ của Property Plus, bạn sẽ hoàn toàn yên tâm rằng căn hộ của mình luôn ở trình trạng tốt nhất.'))}</p>`],
    [L('Giá cho thuê bao nhiêu là hợp lý?'), `<p>${esc(L('Dựa trên việc phân tích vị trí dự án, nội thất và loại hình căn hộ, Property Plus sẽ tư vấn cho chủ nhà mức giá thuê tốt nhất phù hợp với ngân sách khách hàng.'))}</p>`],
    [L('Các thủ tục hành chính, thuế khi cho thuê?'), `<p>${esc(L('Các vấn đề hành chính sẽ không còn là mối bận tâm, vì Property Plus sẽ hỗ trợ'))}${lang === 'ja' ? '：' : ':'}</p><ul class="ticks">${[L('Đăng ký thủ tục làm đăng ký kinh doanh, kê khai và nộp thuế'), L('Thanh toán đúng hạn tiền thuê nhà và mọi chi phí phát sinh với ban quản lý tòa nhà và nhà cung cấp'), L('Làm việc với cơ quan chức năng để hoàn thiện các thủ tục nhập cảnh, đăng kí tạm trú')].map((s) => `<li>${icon.check}<span>${esc(s)}</span></li>`).join('')}</ul><p>${guide}</p>`],
    [L('Làm sao để khách gia hạn hợp đồng?'), `<p>${esc(L('Với việc cung cấp giải pháp toàn diện phục vụ nhu cầu khách hàng, chúng tôi tự tin khả năng gia hạn hợp đồng của khách hàng là cao nhất, giúp ổn định thời gian thuê với chủ nhà.'))}</p>`],
  ];
  const t = tFor(lang);
  return `<section class="svc__sec"><ol class="qa">${qa.map(([q, a], i) => `<li class="qa__i"><span class="qa__n num">${String(i + 1).padStart(2, '0')}</span><div><h2 class="qa__q">${esc(q)}</h2><div class="qa__a">${a}</div></div></li>`).join('')}</ol></section>
  <section class="svc__sec svc__promise"><h2 class="svc__h2">${t('Sẵn sàng cho thuê căn hộ của bạn?', 'Ready to let your apartment?', 'お部屋の賃貸をご検討中ですか？')}</h2><p>${t('Gửi thông tin ngắn gọn, chuyên viên sẽ liên hệ để khảo sát và tư vấn giá thuê.', 'Send a few details and a consultant will contact you to view the apartment and advise on rent.', '簡単な情報をお送りいただければ、担当者よりご連絡し、物件の確認と賃料のご提案をいたします。')}</p><a class="btn btn--gold" href="${esc(svcHref(lang, 'owner', 2))}">${esc(L('Đăng ký cho thuê nhà'))} ${icon.arrow}</a></section>`;
}

function owner2(lang, L, termsHref) {
  const t = tFor(lang);
  return `<form class="sform" data-sform="owner" novalidate>
    <fieldset class="sform__set">
      <legend class="sform__lg">${esc(L('Thông tin căn hộ'))}</legend>
      <div class="sform__grid">
        ${fld('ow-project', 'NameProject', L('Tên dự án'), 'type="text" maxlength="150"')}
        ${fld('ow-building', 'NameBuilding', L('Tên tòa nhà'), 'type="text" maxlength="150"')}
        ${fld('ow-floor', 'NumberFloor', L('Tầng'), 'type="text" maxlength="20"')}
        ${fld('ow-room', 'NumberApartment', L('Số phòng'), 'type="text" maxlength="20"')}
      </div>
    </fieldset>
    <fieldset class="sform__set">
      <legend class="sform__lg">${esc(L('Căn hộ của bạn thế nào?'))}</legend>
      <div class="sform__grid">
        ${fld('ow-bed', 'Bedroom', L('Số phòng ngủ'), 'type="number" min="0" max="10" inputmode="numeric" value="1"')}
        ${fld('ow-wc', 'WCroom', L('Số phòng tắm'), 'type="number" min="0" max="10" inputmode="numeric" value="1"')}
        ${fld('ow-area', 'Area', L('Diện tích'), 'type="number" min="0" inputmode="decimal"', 'm²')}
        <div class="field"><span class="field__l">${esc(L('Nội thất'))}</span><div class="segs"><label><input type="radio" name="NTT" value="${esc(L('Cơ bản'))}" checked><span>${esc(L('Cơ bản'))}</span></label><label><input type="radio" name="NTT" value="${esc(L('Đầy đủ'))}"><span>${esc(L('Đầy đủ'))}</span></label></div></div>
      </div>
    </fieldset>
    <fieldset class="sform__set">
      <legend class="sform__lg">${esc(L('Giá mong muốn cho thuê'))}</legend>
      <p class="sform__hint">${esc(L('Giá không bao gồm phí QL và thuế (nếu có)'))}</p>
      <div class="sform__grid">
        <div class="field field--price"><label for="ow-price">${esc(L('Giá thuê'))}</label><div class="pricein"><input id="ow-price" name="TotalPrice" type="text" inputmode="numeric" maxlength="20"><select name="TotalPriceUnit" aria-label="${t('Đơn vị tiền', 'Currency', '通貨')}"><option>VND</option><option>USD</option><option>JPY</option></select></div></div>
        <label class="tick tick--inline"><input type="checkbox" name="IsNegotiatePrice" value="1"><span>${esc(L('Thương lượng giá'))}</span></label>
      </div>
    </fieldset>
    <fieldset class="sform__set">
      <legend class="sform__lg">${esc(L('Cung cấp hình ảnh căn hộ'))}</legend>
      <p class="sform__hint">${esc(L('Chụp ảnh bằng điện thoại, máy ảnh. Tải lên ít nhất một ảnh để đăng nhà/phòng cho thuê của bạn - bạn luôn có thể thêm hoặc chỉnh sửa sau'))}</p>
      <label class="drop-in" data-drop>
        <input type="file" accept="image/*" multiple data-photos>
        <span class="drop-in__ic">${icon.expand}</span>
        <span><strong>${esc(L('Tải ảnh lên'))}</strong> ${esc(L('Hoặc kéo vào'))}</span>
      </label>
      <ul class="thumbs" data-thumbs></ul>
      <div class="field"><label for="ow-note">${esc(L('Ghi chú'))}</label><textarea id="ow-note" name="Remarks" rows="4" maxlength="1500" placeholder="${esc(L('Mô tả qua không gian căn hộ của bạn ...'))}"></textarea></div>
    </fieldset>
    ${contactFields(lang, L, 'ow', termsHref)}
    <div class="vform__hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    <button class="btn btn--gold sform__go" type="submit">${esc(sc(L('Hoàn tất đăng ký cho thuê căn hộ')))}</button>
    <div class="vform__msg" role="status" aria-live="polite" hidden></div>
  </form>`;
}

export default async function service({ lang, params }) {
  const kind = params.kind; // 'service' | 'owner'
  const n = resolveSvc(lang, kind, params.seg);
  if (!n) return (await import('./notfound.mjs')).default({ lang });
  const t = tFor(lang), p = paths(lang), L = Lf(lang);
  const list = kind === 'service' ? SERVICES : OWNERS;
  const page = list[n - 1];
  const title = L(page.title), head = svcHead(lang, kind, n); // title = ten ngan (duong dan, tab, JSON-LD)
  const canonical = svcHref(lang, kind, n);
  const alts = Object.fromEntries(['vi', 'en', 'ja'].map((l) => [l, svcHref(l, kind, n)]));
  const crumbs = [{ name: t('Trang chủ', 'Home', 'ホーム'), url: p.home }, { name: L(kind === 'service' ? 'Dịch vụ' : 'Chủ nhà'), url: svcHref(lang, kind, 1) }, { name: title, url: canonical }];
  if (n === 1) crumbs.splice(1, 1);

  const [vids, reg, cc] = await Promise.all([
    kind === 'service' ? apiGet(`${lang}/Service/ServiceType`, { ListIdSiteBase: n }, 1800).catch(() => null) : null,
    kind === 'service' && n === 4 ? apiGet(`${lang}/Service/RegistService`, {}, 1800).catch(() => null) : null,
    consultants(lang).catch(() => ({ people: [], phones: [], emails: [], care: { phones: [] } })),
  ]);
  const termsHref = p.aboutSub('dieu-khoan-su-dung', 44);

  let lead = '', content = '';
  if (kind === 'service') {
    if (n === 1) { lead = strip(L('Property Plus tối ưu hóa quy trình quản lý nhằm mang đến những trải nghiệm tốt nhất:')); content = body1(L); }
    if (n === 2) { lead = L('Quy trình theo tiêu chuẩn 05 sao'); content = body2(lang, L); }
    if (n === 3) { lead = L('Bộ phận kỹ thuật sẽ tiến hành kiểm tra và bảo dưỡng tổng thể căn hộ trước khi khách check-in, đảm bảo các trang thiết bị trong căn hộ hoạt động trong tình trang tốt nhất').replace('tình trang', 'tình trạng'); content = body3(L); }
    if (n === 4) { lead = join(lang, L('Bạn muốn sử dụng dịch vụ của Property Plus cho căn hộ hiện tại của mình?'), L('Chúng tôi rất vui khi được phục vụ bạn đến từng chi tiết!')); content = body4(lang, L, reg?.result?.servicePrice || [], termsHref); }
  } else {
    if (n === 1) {
      const q = L('Bạn đang băn khoăn'), q2 = L('Property Plus sẽ làm được gì cho bạn?');
      lead = (lang === 'ja' ? q + q2 : `${q}? ${q2}`) + ' ' + L('Với chính sách thuê và quản lý đa đạng nhằm tối ưu hóa thời gian cho thuê và lợi nhuận đem đến cho chủ nhà, Property Plus tự tin giải quyết mọi trở ngại của các chủ nhà cá nhân bận rộn.');
      content = owner1(lang, L, p);
    }
    if (n === 2) { lead = L('Đăng cho thuê nhanh với với những thông tin ngắn gọn tại đây.').replace('với với', 'với'); content = owner2(lang, L, termsHref); }
  }

  const tabs = `<nav class="svc__tabs" aria-label="${esc(L(kind === 'service' ? 'Dịch vụ' : 'Chủ nhà'))}"><ul>${list.map((x) => `<li><a href="${esc(svcHref(lang, kind, x.n))}"${x.n === n ? ' aria-current="page"' : ''}>${esc(L(x.title))}</a></li>`).join('')}</ul></nav>`;
  const isForm = (kind === 'service' && n === 4) || (kind === 'owner' && n === 2);

  const body = `<div class="paper ppage svc${isForm ? ' svc--form' : ''}">
  <div class="wrap">
    <header class="phead">
      ${crumbsHtml(lang, crumbs)}
      <p class="svc__eyebrow">${esc(L(kind === 'service' ? 'Dịch vụ' : 'Chủ nhà'))}</p>
      <h1 class="phead__h1${head.h1[1] ? ' phead__h1--cum' : ''}">${head.h1.map(esc).join('<wbr>')}</h1>
      ${lead ? `<p class="phead__lead">${esc(lead)}</p>` : ''}
    </header>
    ${tabs}
    <div class="svc__body">${content}</div>
    ${kind === 'service' && n <= 3 ? `<p class="svc__ours"><span>${t('Muốn dọn vào căn đã có sẵn các dịch vụ này? Ở các căn do Property Plus vận hành, dịch vụ được gộp vào giá thuê mỗi tháng.', 'Looking for a home with these services already in place? In the homes we run, they go into one monthly rent.', 'これらのサービスが整ったお部屋をお探しですか？当社運営のお部屋では、サービスを毎月の賃料にまとめてご提供しております。')}</span><a class="link" href="${esc(p.ours)}">${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')} ${icon.arrow}</a></p>` : ''}
    ${videosHtml(lang, videoItems(vids))}
    ${peopleBand(lang, cc, p)}
  </div>
</div>`;

  const desc = svcDesc(lang, kind, n);
  const svcLd = ldService({ url: canonical, name: title, desc, lang, serviceType: kind === 'service' ? 'Apartment services for tenants' : n === 1 ? 'Property management' : 'Apartment leasing and management for owners' });
  const html = await layout({
    lang, title: head.title, desc,
    canonical, alts, robots: ROBOTS_INDEX, nav: kind, body, css: ['pages.css', 'service.css'], js: ['service.js'],
    bodyClass: `pg-${kind}`, jsonld: [ldBreadcrumb(crumbs), svcLd],
  });
  return { html };
}
