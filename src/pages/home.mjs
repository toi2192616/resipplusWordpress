// Trang chu "Ho Tay luc len den": man hinh dau = ban do toi toan khung (ghim gia vang quanh Ho Tay, tai sau qua /api/pins),
// cot trai la tieu de + o tim 3 truong (khu vuc, phong ngu, ngan sach). Ben duoi: bang quan (so lieu that tu chi muc can),
// toa nha tieu bieu (danh sach Admin chon trong menu), dich vu, doi tu van, khach hang, bao chi, blog.
// Du lieu: {lang}/Home/GetIndex (nhan vien, bao chi, blog) + chi muc can (src/apt-index.mjs) + menu (src/menu.mjs).
import { esc, img, usd } from '../util.mjs';
import { tFor, paths } from '../i18n.mjs';
import { layout } from '../layout.mjs';
import { ROBOTS_INDEX, ldOrganization, safeJson } from '../seo.mjs';
import { getHome } from '../api.mjs';
import { index, districtName, viSlugOf, unitsOfProject } from '../apt-index.mjs';
import { BUDGETS, runFinder, parseQuery } from '../finder-query.mjs';
import { budgetLabel } from '../finder-view.mjs';
import { getNav } from '../menu.mjs';
import { districtHref as distHref } from '../detail-parts.mjs';
import { icon, num, perMonth } from '../page-parts.mjs';
import { asset } from '../assets.mjs';

// Logo khach hang (anh tinh copy tu theme WP Resi, assets/Content/ImgHome/ImgKhachHang).
// 11/12: anh da cat sat vien trang; [file, ten cong ty (alt), rong, cao hien thi] - kich thuoc chia theo cung "dien tich thi giac"
// (logo dai -> rong hon, logo vuong -> cao hon) de logo nao cung de doc; luon hien mau (bo hieu ung xam -> re chuot moi len mau).
export const CLIENTS = [
  ['17.jpg', 'Toyota', 73, 63], ['22.jpg', 'Panasonic', 115, 40], ['7.jpg', 'Canon', 129, 36], ['18.jpg', 'Mitsubishi Electric', 70, 66],
  ['2.jpg', 'Nissan', 73, 63], ['10.jpg', 'Daikin', 131, 35], ['11.png', 'Denso', 103, 45], ['19.jpg', 'Mizuho', 64, 51],
  ['13.png', 'EY', 56, 59], ['3.jpg', 'JICA', 79, 58], ['1.jpg', 'Brother', 103, 45], ['14.jpg', 'HOYA', 122, 38],
  ['15.jpg', 'Idemitsu', 119, 39], ['12.png', 'ENEOS', 58, 57], ['16.png', 'J-POWER', 107, 43], ['5.jpg', 'Nikkiso', 108, 43],
  ['4.jpg', 'Mitsubishi Aircraft Corporation', 72, 64], ['9.jpg', 'Hyundai TC Motor', 77, 60], ['8.png', 'Cathay Life', 81, 56],
  ['23.jpg', 'Fubon Bank', 108, 42], ['21.jpg', 'Nittan', 137, 34], ['20.png', 'Nissan Automotive Technology Vietnam', 94, 49],
  ['6.jpg', 'British Vietnamese International School Hanoi', 106, 72],
];
/** Dai logo khach hang (trang chu, Gioi thieu, Du an cua chung toi) - CSS o clients.css. */
export const clientsList = () => `<ul class="clients">${CLIENTS.map(([f, n, w, h]) => `<li><img src="/assets/img/clients/${f}" alt="${n}" width="${w}" height="${h}" loading="lazy" decoding="async"></li>`).join('')}</ul>`;

const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
const round50 = (n) => Math.round(n / 50) * 50;

/** So lieu tu chi muc: tong can, tong toa, tung quan (so can, so toa, gia thap nhat, gia giua). */
function inventory(lang) {
  const s = index();
  if (!s) return null;
  const items = s.items.filter((x) => x.dslug);
  const by = new Map();
  for (const x of items) {
    let d = by.get(x.dslug);
    if (!d) by.set(x.dslug, (d = { slug: x.dslug, dname: x.dname, n: 0, pids: new Set(), prices: [], pts: new Map() }));
    d.n++; d.pids.add(x.pid); if (x.price) d.prices.push(x.price);
    if (x.lat && x.lng && !d.pts.has(x.pid)) d.pts.set(x.pid, [x.lat, x.lng]);
  }
  const districts = [...by.values()]
    .map((d) => ({ slug: d.slug, name: districtName(d.slug, lang, d.dname), n: d.n, b: d.pids.size, min: d.prices.length ? Math.min(...d.prices) : 0, med: round50(median(d.prices)),
      lat: median([...d.pts.values()].map((q) => q[0])), lng: median([...d.pts.values()].map((q) => q[1])) }))
    .sort((a, b) => b.n - a.n);
  return { total: items.length, buildings: new Set(items.map((x) => x.pid)).size, districts, items };
}

/** Toa nha tieu bieu = danh sach "luxury" Admin chon trong menu; so can/gia/anh lay tu chi muc (bo toa hien khong con can trong). */
function signature(nav, inv, lang) {
  if (!inv) return [];
  const names = new Map();
  for (const x of inv.items) { const k = x.project.toLowerCase(); if (!names.has(k)) names.set(k, x.pid); }
  const pidOf = (it) => {
    if (it.pid) return it.pid;
    const l = it.label.toLowerCase();
    if (names.has(l)) return names.get(l);
    for (const [k, pid] of names) if (k.startsWith(l) || l.startsWith(k)) return pid;
    return 0;
  };
  const out = [];
  for (const it of nav.luxury) {
    const units = unitsOfProject(pidOf(it));
    if (!units.length) continue;
    const prices = units.map((u) => u.price).filter(Boolean);
    const tops = units.filter((u) => u.price).map((u) => u.priceTo || u.price); // tinh ca "gia den"
    const lead = units.filter((u) => u.photo).sort((a, b) => b.price - a.price)[0] || units[0];
    out.push({
      pid: units[0].pid, name: it.label, href: it.href, n: units.length, min: prices.length ? Math.min(...prices) : 0, max: tops.length ? Math.max(...tops) : 0,
      district: districtName(lead.dslug, lang, lead.dname), photo: lead.photo, photoSmall: lead.photoSmall,
    });
  }
  return out.slice(0, 5);
}

/**
 * Ung vien cho ban do trang chu (4/12): toi da HOME_PINS (18) toa cao cap, THEO THU TU UU TIEN (trinh duyet chon vai toa dat ten
 * khong de len nhau / xoay vong kieu "Tam diem"). 1) danh sach luxury Admin chon trong menu, giu thu tu menu, danh dau lux:1;
 * 2) bu bang toa gia cao nhat co >= 3 can (loai can le trong ngo). Moi muc nhu /api/pins (id, lat, lng, p, max, n, name, url, ph, b, a).
 */
export const HOME_PINS = 18;
// Chon theo ban tieng Anh (menu luxury tieng Nhat/Viet co the ghi ten khac -> khong khop ten toa), roi lay ghim cua ngon ngu dang xem theo id.
async function homePins(lang) {
  const [r, nav] = await Promise.all([runFinder('en', parseQuery({}), {}).catch(() => null), getNav('en').catch(() => ({}))]);
  const mine = lang === 'en' ? r : await runFinder(lang, parseQuery({}), {}).catch(() => null);
  const local = new Map(((mine?.ok && mine.pins) || []).map((q) => [q.id, q]));
  const all = (r?.ok && r.pins) || [];
  const byName = new Map(all.map((q) => [q.name.toLowerCase(), q]));
  const find = (it) => {
    if (it.pid) { const q = all.find((x) => x.id === it.pid); if (q) return q; }
    const l = String(it.label || '').toLowerCase();
    if (byName.has(l)) return byName.get(l);
    for (const [k, v] of byName) if (k.startsWith(l) || l.startsWith(k)) return v;
    return null;
  };
  const pick = new Map();
  for (const it of nav.luxury || []) { const q = find(it); if (q && q.lat && q.lng && !pick.has(q.id)) pick.set(q.id, { ...q, lux: 1 }); }
  for (const q of all) { if (pick.size >= HOME_PINS) break; if (q.n >= 3 && q.lat && q.lng && !pick.has(q.id)) pick.set(q.id, q); }
  return [...pick.values()].slice(0, HOME_PINS).map((q) => (local.has(q.id) ? { ...local.get(q.id), lux: q.lux } : q));
}

export default async function home({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const [h, nav] = await Promise.all([getHome(lang), getNav(lang)]);
  const inv = inventory(lang);
  const total = inv?.total || 0;
  const pins = await homePins(lang);

  // ---- Link quan: trang khu vuc trong menu (giong trang tim can), quan khong co trong menu -> ?district=
  const districtHref = (slug) => distHref(lang, nav, slug);

  // ---- Man hinh dau
  const bedOpt = (v, l) => `<option value="${v}">${l}</option>`;
  const lead = total
    ? t(`Hiện có ${num(total, lang)} căn hộ dịch vụ và chung cư cho thuê trong ${num(inv.buildings, lang)} tòa nhà khắp Hà Nội, giá thật và ảnh thật.`,
      `${num(total, lang)} serviced apartments and condominiums are available now in ${num(inv.buildings, lang)} buildings across Hanoi, with real prices and real photos.`,
      `現在、ハノイ市内${num(inv.buildings, lang)}棟で${num(total, lang)}件のサービスアパート・コンドミニアムをご案内しております。賃料も写真もすべて実際のものです。`)
    : t('Căn hộ dịch vụ và chung cư cho thuê tại Hà Nội, giá thật và ảnh thật trên bản đồ.', 'Serviced apartments and condominiums for rent in Hanoi, with real prices and photos on a map.', 'ハノイのサービスアパート・コンドミニアムを、実際の賃料と写真とともに地図でご覧いただけます。');
  const hero = `<section class="hero" aria-labelledby="hero-h1">
  <div id="hmap" class="hero__map" role="region" aria-label="${t('Bản đồ căn hộ Hà Nội', 'Map of residences in Hanoi', 'ハノイの物件マップ')}"><picture class="hero__poster"><source media="(max-width: 1024px)" srcset="${asset('img/home-map-m.webp')}" width="618" height="1148"><img src="${asset('img/home-map-d.webp')}" alt="" width="1350" height="876" fetchpriority="high" decoding="async"></picture></div>
  ${pins.length ? `<script type="application/json" id="hmap-pins">${safeJson({ pins, districts: (inv?.districts || []).filter((d) => d.lat && d.lng).map((d) => ({ slug: d.slug, name: d.name, n: d.n, b: d.b, min: d.min, lat: d.lat, lng: d.lng, href: districtHref(d.slug) })) })}</script>
  <div class="herosw" role="group" aria-label="${t('Thử kiểu bản đồ trang chủ', 'Preview a map style', '地図スタイルの比較')}"><span class="herosw__k">${t('Thử kiểu', 'Style', 'スタイル')}</span><button type="button" data-hero-set="lantern">${t('Đèn Hồ Tây', 'Lights', '灯り')}</button><button type="button" data-hero-set="district">${t('Khu vực', 'Districts', 'エリア')}</button><button type="button" data-hero-set="spotlight">${t('Tâm điểm', 'Spotlight', '注目の建物')}</button></div>` : ''}
  <div class="hero__panel">
    <h1 id="hero-h1" class="hero__h1">${t('Căn hộ cao cấp cho thuê tại Hà Nội', 'Luxury apartments for rent in Hanoi', 'ハノイの高級賃貸アパート')}</h1>
    <p class="hero__lead">${esc(lead)}</p>
    <form class="hsearch" action="${esc(p.list)}" method="get" data-hsearch>
      <div class="hsearch__f"><label for="h-district">${t('Khu vực', 'Area', 'エリア')}</label>
        <select id="h-district" name="district">
          <option value="">${t('Toàn Hà Nội', 'All of Hanoi', 'ハノイ全域')}</option>
          ${(inv?.districts || []).map((d) => `<option value="${esc(d.slug)}" data-href="${esc(districtHref(d.slug))}">${esc(d.name)} (${num(d.n, lang)})</option>`).join('')}
        </select></div>
      <div class="hsearch__f hsearch__f--more"><label for="h-beds">${t('Phòng ngủ', 'Bedrooms', '寝室数')}</label>
        <select id="h-beds" name="bedroom_qty">${bedOpt('', t('Tất cả', 'Any', '指定なし'))}${bedOpt(1, '1')}${bedOpt(2, '2')}${bedOpt(3, '3')}${bedOpt(4, '4+')}</select></div>
      <div class="hsearch__f hsearch__f--more"><label for="h-budget">${t('Ngân sách / tháng', 'Budget / month', 'ご予算（月額）')}</label>
        <select id="h-budget" name="budget">${BUDGETS.map(([k]) => `<option value="${k}">${esc(budgetLabel(k, lang))}</option>`).join('')}</select></div>
      <button class="btn btn--gold hsearch__go" type="submit">${icon.map}${t('Xem trên bản đồ', 'See on the map', '地図で見る')}</button>
    </form>
    <p class="hero__note">${t('Miễn phí môi giới cho người thuê · Tư vấn bằng tiếng Nhật, tiếng Anh, tiếng Việt', 'No brokerage fee for tenants · Consultants speak Japanese, English and Vietnamese', '借主様の仲介手数料は無料です · 日本語・英語・ベトナム語でご案内いたします')}</p>
  </div>
</section>`;

  // ---- Bang quan
  let districtsHtml = '';
  if (inv?.districts.length) {
    const top2 = inv.districts.slice(0, 2);
    const share = Math.round((top2.reduce((a, d) => a + d.n, 0) / inv.total) * 100);
    const row = (d, i) => `<li class="ledger__row${i < 4 ? ' is-major' : ''}">
      <a class="ledger__name" href="${esc(districtHref(d.slug))}">${esc(d.name)}</a>
      <span class="ledger__c num"><span class="ledger__k">${t('Căn', 'Homes', '物件')}</span>${num(d.n, lang)}</span>
      <span class="ledger__c num"><span class="ledger__k">${t('Tòa nhà', 'Buildings', '建物')}</span>${num(d.b, lang)}</span>
      <span class="ledger__c num"><span class="ledger__k">${t('Giá phổ biến', 'Typical rent', '中央値')}</span>${d.med ? usd(d.med) : '—'}</span>
      <span class="ledger__c num"><span class="ledger__k">${t('Từ', 'From', '最低')}</span>${d.min ? usd(d.min) : '—'}</span>
      <span class="ledger__go" aria-hidden="true">${icon.arrow}</span>
    </li>`;
    districtsHtml = `<section class="hsec hsec--lift" aria-labelledby="h-districts">
  <div class="wrap hsec__in paper panel">
    <div class="hsec__head">
      <h2 id="h-districts" class="hsec__h">${t('Chọn khu vực', 'Choose a district', 'エリアから探す')}</h2>
      <p class="hsec__p">${esc(t(
        `${top2.map((d) => d.name).join(' và ')} chiếm ${share}% số căn chúng tôi đang cho thuê. Giá phổ biến là mức giữa của giá thuê theo tháng trong quận.`,
        `${top2.map((d) => d.name).join(' and ')} hold ${share}% of the homes we let. Typical rent is the middle monthly rent in each district.`,
        `弊社がご案内している物件の${share}%は${top2.map((d) => d.name).join('と')}にございます。中央値は各エリアの月額賃料の真ん中の値です。`))}</p>
    </div>
    <div class="ledger" role="group" aria-label="${t('Các quận', 'Districts', 'エリア一覧')}">
      <div class="ledger__hd" aria-hidden="true"><span>${t('Quận', 'District', 'エリア')}</span><span>${t('Căn', 'Homes', '物件')}</span><span>${t('Tòa nhà', 'Buildings', '建物')}</span><span>${t('Giá phổ biến', 'Typical rent', '中央値')}</span><span>${t('Từ', 'From', '最低')}</span><span></span></div>
      <ul>${inv.districts.map(row).join('')}</ul>
    </div>
    ${'' /* "moi gio": chi muc can lam moi moi PP_INDEX_TTL phut, mac dinh 60 (src/apt-index.mjs). */}
    ${'' /* "moi gio": chi muc can ho lam moi moi PP_INDEX_TTL phut, mac dinh 60 (src/apt-index.mjs). Doi TTL thi sua cau nay. */}
    <p class="hsec__foot muted--paper">${t(`Giá thuê theo tháng, USD, cập nhật mỗi giờ.`, 'Monthly rents in US dollars, refreshed every hour.', '月額賃料（米ドル）、1時間ごとに更新しております。')}</p>
  </div>
</section>`;
  }

  // ---- Toa nha tieu bieu
  const sig = signature(nav, inv, lang);
  const sigHtml = sig.length ? `<section class="hsec hsec--dark" aria-labelledby="h-sig">
  <div class="wrap hsec__in">
    <div class="hsec__head">
      <h2 id="h-sig" class="hsec__h">${t('Tòa nhà tiêu biểu', 'Signature buildings', '代表的な建物')}</h2>
      <a class="hsec__all" href="${esc(p.buildings)}">${t('Tất cả tòa nhà', 'All buildings', 'すべての建物')} ${icon.arrow}</a>
    </div>
    <ul class="sig">${sig.map((b, i) => `<li class="sig__i${i === 0 ? ' sig__i--lead' : ''}" data-sig-pid="${b.pid}">
      <a class="sig__a" href="${esc(b.href)}">
        <span class="sig__ph"><img src="${esc(i === 0 ? b.photo : b.photoSmall || b.photo)}" alt="" width="${i === 0 ? 800 : 400}" height="${i === 0 ? 600 : 300}" loading="lazy" decoding="async"></span>
        <span class="sig__b">
          <span class="sig__n">${esc(b.name)}</span>
          <span class="sig__m">${esc(b.district)} · ${num(b.n, lang)} ${t('căn', b.n === 1 ? 'home' : 'homes', '件')}</span>
          <span class="sig__p num">${b.min && b.max && b.min !== b.max ? `${usd(b.min)} – ${usd(b.max)}` : usd(b.min || b.max)}<small>${perMonth(lang)}</small></span>
        </span>
      </a></li>`).join('')}</ul>
  </div>
</section>` : '';

  // ---- Dich vu (noi dung theo trang chu goc: quan ly, ky thuat - bao duong, don phong; mien phi moi gioi; hieu van hoa tung nuoc)
  const svc = [
    [t('Người tư vấn nói ngôn ngữ của bạn', 'Consultants who speak your language', 'ご希望の言語でご案内いたします'),
      t('Đội ngũ làm việc bằng tiếng Nhật, tiếng Anh và tiếng Việt, hiểu điều mỗi gia đình mong đợi ở một nơi ở.', 'Our team works in Japanese, English and Vietnamese, and understands what each family expects of a home.', '日本語・英語・ベトナム語に対応し、ご家族それぞれが住まいに求めることを理解したうえでご提案いたします。')],
    [t('Quản lý, kỹ thuật và dọn phòng', 'Management, maintenance and housekeeping', '管理・メンテナンス・清掃'),
      t('Dịch vụ quản lý, bảo dưỡng kỹ thuật và dọn phòng của Property Plus giữ căn hộ đúng như ngày bạn dọn vào.', 'Property Plus management, technical maintenance and housekeeping keep the apartment as it was the day you moved in.', 'プロパティプラスの管理・技術メンテナンス・清掃サービスで、ご入居時のお部屋の状態を保ちます。')],
    [t('Miễn phí môi giới cho người thuê', 'No brokerage fee for tenants', '借主様の仲介手数料は無料です'),
      t('Tìm căn, đi xem và thương lượng hợp đồng với chủ nhà đều không mất phí.', 'Searching, viewings and negotiating the lease with the owner cost you nothing.', 'お部屋探し、内見、オーナー様との契約交渉まで、費用はいただきません。')],
  ];
  const svcHtml = `<section class="hsec hsec--lift hsec--svc" aria-labelledby="h-svc">
  <div class="wrap hsec__in paper panel svc">
    <div class="svc__intro">
      <h2 id="h-svc" class="hsec__h">${t('Chăm sóc nơi bạn ở, không chỉ tìm căn', 'Looked after, not just let', 'お部屋探しから、ご入居後まで')}</h2>
      ${'' /* "1.000+": trang Gioi thieu dang chay ghi 1150 khach hang (theme WP page-about.php); thanh lap 2011. */}
      <p class="hsec__p">${t('Từ năm 2011, hơn 1.000 khách hàng từ các tập đoàn trên khắp thế giới đã thuê nhà qua Property Plus.', 'Since 2011, more than 1,000 residents from companies around the world have rented their Hanoi home through Property Plus.', '2011年の設立以来、世界各国の企業にお勤めの1,000名以上のお客様にプロパティプラスをご利用いただいております。')}</p>
      <p class="svc__ctas"><a class="btn btn--line svc__cta" href="${esc(p.ours)}">${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')}</a><a class="btn btn--line svc__cta" href="${esc(p.about)}">${t('Về chúng tôi', 'About us', '会社概要')}</a></p>
    </div>
    <ul class="svc__list">${svc.map(([a, b]) => `<li class="svc__i"><h3 class="svc__h">${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ul>
  </div>
</section>`;

  // ---- Doi tu van
  const team = (h?.danhSachNhanVien || []).filter((m) => m.title && m.img).slice(0, 8);
  const teamHtml = team.length ? `<section class="hsec hsec--lift hsec--team" aria-labelledby="h-team">
  <div class="wrap hsec__in paper panel">
    <div class="hsec__head">
      <h2 id="h-team" class="hsec__h">${t('Đội ngũ tư vấn', 'Your consultants', '担当コンサルタント')}</h2>
      <a class="hsec__all" href="${esc(p.contact)}">${t('Hẹn lịch xem nhà', 'Book a viewing', '内見のご予約')} ${icon.arrow}</a>
    </div>
    <ul class="team">${team.map((m) => `<li class="team__i"><span class="team__ph"><img src="${esc(img(m.img))}" alt="" width="300" height="400" loading="lazy" decoding="async"></span><span class="team__n">${esc(m.title)}</span><span class="team__r">${esc(m.content || '')}</span></li>`).join('')}</ul>
  </div>
</section>` : '';

  // ---- Khach hang + bao chi
  const press = (h?.listBaoChis || []).filter((x) => x.title).slice(0, 4);
  const proofHtml = `<section class="hsec paper hsec--proof" aria-labelledby="h-clients">
  <div class="wrap hsec__in">
    <div class="hsec__head">
      <h2 id="h-clients" class="hsec__h">${t('Khách hàng của chúng tôi', 'Residents from these companies', 'ご利用いただいている企業様')}</h2>
    </div>
    ${clientsList()}
    ${press.length ? `<h3 class="hsec__h3">${t('Báo chí nói về Property Plus', 'Property Plus in the press', 'メディア掲載')}</h3>
    <ul class="press">${press.map((x) => `<li class="press__i"><span class="press__ph"><img src="${esc(img(x.img))}" alt="" width="400" height="250" loading="lazy" decoding="async"></span><p>${esc(x.title)}</p></li>`).join('')}</ul>` : ''}
  </div>
</section>`;

  // ---- Blog
  const cleanT = (s) => String(s || '').replace(/s*[|｜]s*(propertys*plus|プロパティプラス)s*$/i, '').trim();
  const posts = (h?.khamPhaVietNamList || []).filter((x) => x.alias && x.id && x.title).slice(0, 6)
    .map((x) => ({ ...x, title: cleanT(x.title), subTitle: cleanT(x.subTitle) === cleanT(x.title) ? '' : x.subTitle }));
  const blogHtml = posts.length ? `<section class="hsec paper hsec--blog" aria-labelledby="h-blog">
  <div class="wrap hsec__in">
    <div class="hsec__head">
      <h2 id="h-blog" class="hsec__h">${t('Sống ở Hà Nội', 'Living in Hanoi', 'ハノイの暮らし')}</h2>
      <a class="hsec__all" href="${esc(p.blogs)}">${t('Tất cả bài viết', 'All articles', 'すべての記事')} ${icon.arrow}</a>
    </div>
    <ul class="posts">${posts.map((x, i) => `<li class="posts__i${i < 3 ? ' has-ph' : ''}"><a href="${esc(p.blog(x.alias, x.id))}">
      ${i < 3 ? `<span class="posts__ph"><img src="${esc(img(x.img))}" alt="" width="480" height="320" loading="lazy" decoding="async"></span>` : ''}
      <span class="posts__t">${esc(x.title)}</span>
      ${i < 3 && x.subTitle ? `<span class="posts__s">${esc(x.subTitle)}</span>` : ''}
    </a></li>`).join('')}</ul>
  </div>
</section>` : '';

  const body = `${hero}${districtsHtml}${sigHtml}${svcHtml}${teamHtml}${proofHtml}${blogHtml}`;
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0'), yy = now.getFullYear();
  const html = await layout({
    lang,
    // Title giu nguyen van site goc (doi SEO); mo ta lam moi thang/nam va bo biet thu (da ngung tu 13/09/2026).
    title: t('Căn Hộ Cho Thuê Cao Cấp Cho Người Nước Ngoài Ở Hà Nội | PROPERTY PLUS', 'Luxury Apartment For Rent For Foreigners In Hanoi | PROPERTY PLUS', 'ハノイの外国人向け高級賃貸アパート | PROPERTY PLUS'),
    desc: t(`Căn hộ chung cư, căn hộ dịch vụ cho thuê ở Tây Hồ, Ba Đình, Hoàn Kiếm, Hai Bà Trưng, cập nhật T${mm}/${yy}. Miễn phí môi giới, tư vấn tiếng Nhật, tiếng Anh.`,
      `Condominiums and serviced apartments for rent in Tay Ho, Ba Dinh, Hoan Kiem and Hai Ba Trung, updated ${mm}/${yy}. No brokerage fee, Japanese and English-speaking consultants.`,
      `タイホー、バーディン、ホアンキエム、ハイバチュンの賃貸コンドミニアム・サービスアパートを${yy}年${Number(mm)}月に更新いたしました。仲介手数料無料、日本語でご案内いたします。`),
    canonical: p.home, alts: { vi: paths('vi').home, en: paths('en').home, ja: paths('ja').home }, robots: ROBOTS_INDEX,
    nav: 'home', map: true, body, css: ['map.css', 'home.css', 'clients.css'], js: ['home.js'], bodyClass: 'pg-home',
    jsonld: [ldOrganization(lang)],
  });
  return { html };
}
