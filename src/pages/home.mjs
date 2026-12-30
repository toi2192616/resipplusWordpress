// Trang chu "Ho Tay luc len den": man hinh dau = ban do toi toan khung (ghim gia vang quanh Ho Tay, tai sau qua /api/pins),
// cot trai la tieu de + o tim 3 truong (khu vuc, phong ngu, ngan sach). Ben duoi: bang quan (so lieu that tu chi muc can),
// toa nha tieu bieu (danh sach Admin chon trong menu), dich vu, doi tu van, khach hang, bao chi, blog.
// Du lieu: {lang}/Home/GetIndex (nhan vien, bao chi, blog) + chi muc can (src/apt-index.mjs) + menu (src/menu.mjs).
import { searchBox } from '../search.mjs';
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
import { LIGHT } from '../theme.mjs';
import { svcHref } from '../svc-data.mjs';
import { diffItems, vmmItems } from '../brand-copy.mjs';
import { vndHtml, vndOn, fxNoteText } from '../fx.mjs';
import { latinName } from '../seo-auto.mjs';
import { unitAlt } from '../image-alt.mjs';
import { cleanTitle, newestOf, newestPosts } from '../post-list.mjs';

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
  for (const x of inv.items) { const k = latinName(x.project, lang).toLowerCase(); if (!names.has(k)) names.set(k, x.pid); }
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
      district: districtName(lead.dslug, lang, lead.dname), photo: lead.photo, photoSmall: lead.photoSmall, beds: lead.beds, area: lead.area,
    });
  }
  return out.slice(0, 5);
}

/**
 * Ung vien cho ban do trang chu (4/12): toi da HOME_PINS (18) toa cao cap, THEO THU TU UU TIEN (trinh duyet chon vai toa dat ten
 * khong de len nhau / xoay vong kieu "Tam diem"). 1) danh sach luxury Admin chon trong menu, giu thu tu menu, danh dau lux:1;
 * 2) bu bang toa gia cao nhat co >= 3 can (loai can le trong ngo). Moi muc nhu /api/pins (id, lat, lng, p, max, n, name, url, ph, b, a).
 */
// Anh nen ban do tinh man hinh dau (tools/home-poster.mjs): ban nen sang '-day' khi bat giao dien sang.
const POSTER = LIGHT ? '-day' : '';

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

// ---- "Chon khu vuc" (12/12/2026): bang 12 dong "co dien, dai, it ai doc" -> khoi o (treemap) cung kieu web Office (da chon 11/12):
// dien tich o ~ so can dang cho thue, mau cang dam ~ gia pho bien cang cao. Bang cu (ledger) giu nguyen: DISTRICT_VIEW = 'ledger'.
const DISTRICT_VIEW = 'blocks';
// 2 bo cuc: may tinh/may tinh bang khung ngang 1000x470 (du 12 quan, san 3,5%); dien thoai <=600px khung doc 1000x1150 chi 5 quan
// lon nhat (san 9%) - quan nho thanh hang nut gon ben duoi (.tm-more), vi o nho tren man 340px bi cat chu. CSS .tm aspect-ratio giong.
const TM_W = 1000, TM_H = 470, TM_MH = 1150, TM_MAJOR = 5;

/** Treemap "squarified" (Bruls 2000): chia khung W x H thanh o co dien tich ti le v, giu thu tu (o lon truoc), o gan vuong. */
function squarify(items, W0, H0) {
  const total = items.reduce((q, x) => q + x.v, 0);
  if (!total) return [];
  const k = (W0 * H0) / total, nodes = items.map((x) => ({ ...x, a: x.v * k })), out = [];
  let x0 = 0, y0 = 0, W = W0, H = H0, row = [];
  const worst = (r, side) => {
    const sm = r.reduce((q, n) => q + n.a, 0), mx = Math.max(...r.map((n) => n.a)), mn = Math.min(...r.map((n) => n.a));
    return Math.max((side * side * mx) / (sm * sm), (sm * sm) / (side * side * mn));
  };
  const lay = (r) => {
    const sm = r.reduce((q, n) => q + n.a, 0);
    if (W >= H) { const cw = sm / H; let y = y0; for (const n of r) { const hh = n.a / cw; out.push({ ...n, x: x0, y, w: cw, h: hh }); y += hh; } x0 += cw; W -= cw; }
    else { const ch = sm / W; let x = x0; for (const n of r) { const ww = n.a / ch; out.push({ ...n, x, y: y0, w: ww, h: ch }); x += ww; } y0 += ch; H -= ch; }
  };
  for (let i = 0; i < nodes.length;) {
    const side = Math.min(W, H), n = nodes[i];
    if (!row.length || worst([...row, n], side) <= worst(row, side)) { row.push(n); i++; } else { lay(row); row = []; }
  }
  if (row.length) lay(row);
  return out;
}

/** Khoi o quan. ds: inventory().districts (da xep nhieu can truoc). Thang mau lay tu quan >= 20 can (quan 9 can gia le khong keo lech). */
function districtBlocks(ds, total, href, lang) {
  const t = tFor(lang);
  const pct = (v, of) => ((v / of) * 100).toFixed(2);
  const tiles = squarify(ds.map((d) => ({ d, v: Math.max(d.n, total * 0.035) })), TM_W, TM_H); // san: quan it can van du cho ten
  const top = ds.slice(0, TM_MAJOR), topTotal = top.reduce((q, d) => q + d.n, 0);
  const mob = new Map(squarify(top.map((d) => ({ d, v: Math.max(d.n, topTotal * 0.09) })), TM_W, TM_MH).map((q) => [q.d.slug, q]));
  const meds = ds.filter((d) => d.n >= 20 && d.med).map((d) => d.med);
  const lo = Math.min(...meds), hi = Math.max(...meds);
  const heat = (v) => (!v || !meds.length ? 0 : hi <= lo ? 2 : Math.max(0, Math.min(4, Math.round(((v - lo) / (hi - lo)) * 4))));
  const short = (s) => (lang === 'vi' ? s.replace(/^(Quận|Huyện|Thị xã)\s+/u, '') : s);
  const li = tiles.map((q) => {
    const d = q.d, m = mob.get(d.slug), share = (q.w * q.h) / (TM_W * TM_H), sz = share >= 0.12 ? 'l' : share >= 0.05 ? 'm' : 's';
    const pos = `--x:${pct(q.x, TM_W)}%;--y:${pct(q.y, TM_H)}%;--w:${pct(q.w, TM_W)}%;--h:${pct(q.h, TM_H)}%`
      + (m ? `;--mx:${pct(m.x, TM_W)}%;--my:${pct(m.y, TM_MH)}%;--mw:${pct(m.w, TM_W)}%;--mh:${pct(m.h, TM_MH)}%` : '');
    return `<li class="tm__t tm__t--${sz} h${heat(d.med)}${m ? '' : ' is-minor'}" style="${pos}"><a href="${esc(href(d.slug))}">
      <span class="tm__nm">${esc(short(d.name))}</span>
      <span class="tm__b"><strong class="num">${num(d.n, lang)}</strong><em>${t('căn', d.n === 1 ? 'home' : 'homes', '件')}</em><em class="tm__bb">· ${num(d.b, lang)} ${t('tòa nhà', d.b === 1 ? 'building' : 'buildings', '棟')}</em></span>
      ${d.med ? `<span class="tm__p"><b class="num">${usd(d.med)}</b> <small>${t('phổ biến', 'typical', '中央値')}</small>${vndHtml(d.med, 0, lang, { short: true, cls: 'tm__v num' })}</span>` : ''}
      ${d.min ? `<span class="tm__r">${t('Từ', 'From', '最低')} <span class="num">${usd(d.min)}</span></span>` : ''}
    </a></li>`;
  }).join('');
  const more = ds.slice(TM_MAJOR).map((d) => `<li class="h${heat(d.med)}"><a class="tm-more__a" href="${esc(href(d.slug))}"><span class="tm-more__n">${esc(short(d.name))}</span><span class="tm-more__c"><span class="num">${num(d.n, lang)}</span> ${t('căn', d.n === 1 ? 'home' : 'homes', '件')}</span></a></li>`).join('');
  return `<ul class="tm" aria-label="${t('Các quận', 'Districts', 'エリア一覧')}">${li}</ul>
    ${more ? `<ul class="tm-more" aria-label="${t('Các quận khác', 'Other districts', 'その他のエリア')}">${more}</ul>` : ''}
    <div class="tm__leg" aria-hidden="true"><span>${t('Ô càng lớn, càng nhiều căn', 'Bigger tile = more homes', 'マスが大きいほど物件が多いエリアです')}</span><i class="tm__sw"><s class="h0"></s><s class="h1"></s><s class="h2"></s><s class="h3"></s><s class="h4"></s></i><span>${t('Màu càng đậm, giá phổ biến càng cao', 'Darker = higher typical rent', '色が濃いほど賃料の中央値が高いエリアです')}</span></div>`;
}

// ---- Khoi dich vu trang chu (12/12). 'blocks' = ban moi (khac biet + 5 sao), 'list' = ban 3 dong chu cu.
const SVC_VIEW = 'blocks';
const svgI = (d, s = 26) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const WHY_ICONS = [
  svgI('<path d="M3 21h18M5 21V9.5l5-2.5v14M10 21V4l9 4v13"/><path d="M13 10.5h3M13 13.5h3M13 16.5h3M7 12.5v.01M7 15.5v.01"/>'), // mang luoi can ho
  svgI('<path d="m12 3.6 2.55 5.2 5.7.83-4.13 4.02.98 5.68L12 16.65l-5.1 2.68.98-5.68L3.75 9.63l5.7-.83L12 3.6Z"/>'), // 5 sao
  svgI('<rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M10.5 18.5h3"/><path d="m9.5 10.5 1.8 1.8 3.4-3.6"/>'), // cong nghe
  svgI('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/><path d="M9.2 10.6h5.6"/>'), // tan tam
];
const CARE_ICONS = {
  key: svgI('<circle cx="8" cy="15" r="4.2"/><path d="m11 12 8.5-8.5M16 7l2.2 2.2M13.8 9.2l1.8 1.8"/>', 22),
  tool: svgI('<path d="M14.7 6.3a4 4 0 0 0 5 5l-9.6 9.6a2.1 2.1 0 0 1-3-3l9.6-9.6a4 4 0 0 0-5-5l2.4 2.4-.6 2-2 .6-2.4-2.4"/>', 22),
  spark: svgI('<path d="M12 3.5 13.7 9 19 10.7 13.7 12.4 12 18l-1.7-5.6L5 10.7 10.3 9 12 3.5Z"/><path d="M18.5 16.5v4M16.5 18.5h4"/>', 22),
};
const STAR = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="m12 3.6 2.55 5.2 5.7.83-4.13 4.02.98 5.68L12 16.65l-5.1 2.68.98-5.68L3.75 9.63l5.7-.83L12 3.6Z"/></svg>';

function careBlocks(lang, t, p) {
  const diff = diffItems(t), vmm = vmmItems(t);
  const nn = (i) => String(i + 1).padStart(2, '0');
  // So lieu theo trang Gioi thieu dang chay (page-about.php): 1.150 khach hang, 750 chu nha, 110 doi tac; thanh lap 2011.
  const facts = [['2011', t('năm thành lập', 'founded', '設立')], [`${num(1150, lang)}+`, t('khách hàng', 'clients', 'お客様')], [num(750, lang), t('chủ nhà', 'owners', 'オーナー様')], [`${num(110, lang)}+`, t('đối tác', 'partners', 'パートナー企業')]];
  const why = `<section class="hsec hsec--lift hsec--svc" aria-labelledby="h-svc">
  <div class="wrap hsec__in paper panel why">
    <div class="why__top">
      <div class="why__intro">
        <p class="why__eye">${t('Property Plus có gì khác biệt?', 'What makes Property Plus different', 'プロパティプラスの強み')}</p>
        <h2 id="h-svc" class="hsec__h">${t('Chăm sóc nơi bạn ở, không chỉ tìm căn', 'Looked after, not just let', 'お部屋探しから、ご入居後まで')}</h2>
        <p class="hsec__p">${t('Như một quản gia riêng của bạn: mọi căn hộ chúng tôi phục vụ, dù ở đâu, đều được chăm sóc theo tiêu chuẩn 5 sao, để bạn sống ở Hà Nội thoải mái như người bản địa.', 'Like a butler of your own: every home we look after, wherever it is, is kept to a five-star standard, so you can live in Hanoi as easily as a local.', '専属の執事のように、私どもがお世話する住まいはどこであっても五つ星の水準で管理いたします。ハノイで、地元の方のように快適にお過ごしいただけます。')}</p>
        <ul class="why__facts">${facts.map(([v, l]) => `<li><b class="num">${v}</b><span>${l}</span></li>`).join('')}</ul>
        <p class="svc__ctas"><a class="btn btn--line svc__cta" href="${esc(p.ours)}">${t('Dự án của chúng tôi', 'Our residences', '自社運営物件')}</a><a class="btn btn--line svc__cta" href="${esc(p.about)}">${t('Về chúng tôi', 'About us', '会社概要')}</a></p>
      </div>
      <ul class="why__grid">${diff.map(([h, d], i) => `<li class="why__i"><span class="why__ic">${WHY_ICONS[i]}</span><span class="why__no num">${nn(i)}</span><h3 class="why__h">${esc(h)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
    </div>
    <ul class="vmmh" aria-label="${t('Tầm nhìn, phương châm, sứ mệnh', 'Vision, motto and mission', 'ビジョン・モットー・ミッション')}">${vmm.map(([h, d], i) => `<li class="vmmh__i"><span class="vmmh__n num">${i + 1}</span><div><h3 class="vmmh__h">${esc(h)}</h3><p>${esc(d)}</p></div></li>`).join('')}</ul>
  </div>
</section>`;
  const cards = [
    [1, 'quan-ly', CARE_ICONS.key, t('Dịch vụ quản lý', 'Management service', '管理サービス'),
      t('Quy trình quản lý được tối ưu, một đầu mối chăm sóc bạn suốt thời gian ở, bằng tiếng Nhật, tiếng Anh hoặc tiếng Việt.', 'A streamlined management process and one point of contact for your whole stay, in Japanese, English or Vietnamese.', '最適化した管理体制のもと、ご入居中は専任の担当者が日本語・英語・ベトナム語でお世話いたします。')],
    [3, 'ky-thuat', CARE_ICONS.tool, t('Kỹ thuật – bảo dưỡng', 'Maintenance', 'メンテナンスサービス'),
      t('Kiểm tra, bảo dưỡng toàn bộ căn hộ trước ngày bạn nhận nhà. Khi bạn đang ở, hotline nghe máy 24/7, việc khẩn cấp có người đến cả ban đêm.', 'A full inspection and service of the apartment before you move in. During your stay the hotline is open 24/7, and in an emergency we send someone even at night.', 'ご入居前に室内設備を念入りに点検・整備いたします。ご入居後は24時間ホットラインで承り、緊急時は夜間でもスタッフがお伺いいたします。')],
    [2, 'don-phong', CARE_ICONS.spark, t('Dọn phòng', 'Housekeeping', 'ハウスキーピング'),
      t('Dọn phòng theo quy trình tiêu chuẩn 5 sao, đến cả cách bấm chuông cửa cũng có quy tắc riêng.', 'Housekeeping to a five-star routine, down to how our staff ring your doorbell.', '五つ星基準の手順で清掃いたします。ドアベルの鳴らし方にまで決まりがございます。')],
  ];
  const notes = [
    t('Miễn phí môi giới cho người thuê', 'No brokerage fee for tenants', '借主様の仲介手数料は無料です'),
    t('Tư vấn bằng tiếng Nhật, tiếng Anh, tiếng Việt', 'Advice in Japanese, English and Vietnamese', '日本語・英語・ベトナム語でご案内いたします'),
    t('Hiểu văn hóa từng quốc gia', 'We know the culture you come from', 'お客様の国の文化を理解しております'),
  ];
  const care = `<section class="hsec hsec--dark hsec--care" aria-labelledby="h-care">
  <div class="wrap hsec__in">
    <div class="hsec__head care__head">
      <div>
        <p class="care__stars" aria-hidden="true">${STAR.repeat(5)}</p>
        <h2 id="h-care" class="hsec__h">${t('Dịch vụ chất lượng 5 sao', 'Five-star service', '五つ星のサービス')}</h2>
        <p class="care__p">${t('Đội quản lý, kỹ thuật và dọn phòng của Property Plus giữ căn hộ luôn như ngày bạn dọn vào, để bạn cân bằng trọn vẹn giữa công việc và cuộc sống.', 'Our management, maintenance and housekeeping teams keep your home as it was the day you moved in, so work and life stay in balance.', 'プロパティプラスの管理・メンテナンス・清掃チームが、ご入居時のお部屋の状態を保ち、仕事と暮らしの両立をお手伝いいたします。')}</p>
      </div>
      <a class="hsec__all" href="${esc(svcHref(lang, 'service', 4))}">${t('Đăng ký dịch vụ', 'Request a service', 'サービスのお申し込み')} ${icon.arrow}</a>
    </div>
    <ul class="care">${cards.map(([n, ph, ic, h, d]) => `<li class="care__i"><a class="care__a" href="${esc(svcHref(lang, 'service', n))}">
      <span class="care__ph"><img src="${esc(asset('img/svc-' + ph + '.webp'))}" alt="" width="744" height="480" loading="lazy" decoding="async"></span>
      <span class="care__ic">${ic}</span>
      <div class="care__b"><h3 class="care__h">${esc(h)}</h3><p class="care__t">${esc(d)}</p><span class="care__go">${t('Xem dịch vụ', 'See the service', '詳しく見る')} ${icon.arrow}</span></div>
    </a></li>`).join('')}</ul>
    <ul class="care__notes">${notes.map((x) => `<li>${icon.check}<span>${esc(x)}</span></li>`).join('')}</ul>
  </div>
</section>`;
  return why + care;
}

export default async function home({ lang }) {
  const t = tFor(lang), p = paths(lang);
  const latest = newestPosts(lang); // chay song song, lay ket qua o khoi blog cuoi trang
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
  <div id="hmap" class="hero__map" role="region" aria-label="${t('Bản đồ căn hộ Hà Nội', 'Map of residences in Hanoi', 'ハノイの物件マップ')}"><picture class="hero__poster"><source media="(max-width: 1024px)" srcset="${asset(`img/home-map-m${POSTER}.webp`)}" width="618" height="1148"><img src="${asset(`img/home-map-d${POSTER}.webp`)}" alt="" width="1350" height="876" fetchpriority="high" decoding="async"></picture></div>
  ${pins.length ? `<script type="application/json" id="hmap-pins">${safeJson({ pins, districts: (inv?.districts || []).filter((d) => d.lat && d.lng).map((d) => ({ slug: d.slug, name: d.name, n: d.n, b: d.b, min: d.min, lat: d.lat, lng: d.lng, href: districtHref(d.slug) })) })}</script>
  ${LIGHT ? '' : `<div class="herosw" role="group" aria-label="${t('Thử kiểu bản đồ trang chủ', 'Preview a map style', '地図スタイルの比較')}"><span class="herosw__k">${t('Thử kiểu', 'Style', 'スタイル')}</span><button type="button" data-hero-set="lantern">${t('Đèn Hồ Tây', 'Lights', '灯り')}</button><button type="button" data-hero-set="district">${t('Khu vực', 'Districts', 'エリア')}</button><button type="button" data-hero-set="spotlight">${t('Tâm điểm', 'Spotlight', '注目の建物')}</button></div>`}` : ''}
  <div class="hero__panel">
    <h1 id="hero-h1" class="hero__h1">${t('Căn hộ cao cấp cho thuê tại Hà Nội', 'Luxury apartments for rent in Hanoi', 'ハノイの高級賃貸アパート')}</h1>
    <p class="hero__lead">${esc(lead)}</p>
    <form class="hsearch" action="${esc(p.list)}" method="get" data-hsearch>
      ${searchBox(lang)}
      <div class="hsearch__f"><label for="h-district">${t('Khu vực', 'Area', 'エリア')}</label>
        <select id="h-district" name="district">
          <option value="">${t('Toàn Hà Nội', 'All of Hanoi', 'ハノイ全域')}</option>
          ${(inv?.districts || []).map((d) => `<option value="${esc(d.slug)}" data-href="${esc(districtHref(d.slug))}">${esc(d.name)} (${num(d.n, lang)})</option>`).join('')}
        </select></div>
      <div class="hsearch__f hsearch__f--more"><label for="h-beds">${t('Phòng ngủ', 'Bedrooms', '寝室数')}</label>
        <select id="h-beds" name="bedroom_qty">${bedOpt('', t('Tất cả', 'Any', '指定なし'))}${bedOpt(1, '1')}${bedOpt(2, '2')}${bedOpt(3, '3')}${bedOpt(4, '4+')}</select></div>
      <div class="hsearch__f hsearch__f--more"><label for="h-budget">${t('Ngân sách / tháng', 'Budget / month', 'ご予算（月額）')}</label>
        <select id="h-budget" name="budget">${BUDGETS.map(([k]) => `<option value="${k}">${esc(budgetLabel(k, lang))}</option>`).join('')}</select></div>
      ${'' /* Da go chu vao o tim thi nut doi thanh "Tim" (CSS :has trong home.css), bam thi mo trang ket qua. */}<button class="btn btn--gold hsearch__go" type="submit"><span class="hsearch__map">${icon.map}${t('Xem trên bản đồ', 'See on the map', '地図で見る')}</span><span class="hsearch__find">${icon.search}${t('Tìm', 'Search', '検索')}</span></button>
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
    districtsHtml = `<section class="hsec hsec--lift${DISTRICT_VIEW === 'blocks' ? ' hsec--areas' : ''}" aria-labelledby="h-districts">
  <div class="wrap hsec__in paper panel">
    <div class="hsec__head">
      <h2 id="h-districts" class="hsec__h">${t('Chọn khu vực', 'Choose a district', 'エリアから探す')}</h2>
      <p class="hsec__p">${esc(t(
        `${top2.map((d) => d.name).join(' và ')} chiếm ${share}% số căn chúng tôi đang cho thuê. Giá phổ biến là mức giữa của giá thuê theo tháng trong quận.`,
        `${top2.map((d) => d.name).join(' and ')} hold ${share}% of the homes we let. Typical rent is the middle monthly rent in each district.`,
        `当社がご案内している物件の${share}%は${top2.map((d) => d.name).join('と')}にございます。中央値は各エリアの月額賃料の真ん中の値です。`))}</p>
    </div>
    ${DISTRICT_VIEW === 'blocks' ? districtBlocks(inv.districts, inv.total, districtHref, lang) : `<div class="ledger" role="group" aria-label="${t('Các quận', 'Districts', 'エリア一覧')}">
      <div class="ledger__hd" aria-hidden="true"><span>${t('Quận', 'District', 'エリア')}</span><span>${t('Căn', 'Homes', '物件')}</span><span>${t('Tòa nhà', 'Buildings', '建物')}</span><span>${t('Giá phổ biến', 'Typical rent', '中央値')}</span><span>${t('Từ', 'From', '最低')}</span><span></span></div>
      <ul>${inv.districts.map(row).join('')}</ul>
    </div>`}
    ${'' /* "moi gio": chi muc can lam moi moi PP_INDEX_TTL phut, mac dinh 60 (src/apt-index.mjs). */}
    ${'' /* "moi gio": chi muc can ho lam moi moi PP_INDEX_TTL phut, mac dinh 60 (src/apt-index.mjs). Doi TTL thi sua cau nay. */}
    <p class="hsec__foot muted--paper">${t(`Giá thuê theo tháng, USD, cập nhật mỗi giờ.${vndOn(lang) ? ' ' + fxNoteText(lang).replace(/^Giá niêm yết bằng USD\. /, '') : ''}`, 'Monthly rents in US dollars, refreshed every hour.', '月額賃料（米ドル）、1時間ごとに更新しております。')}</p>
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
        <span class="sig__ph" aria-hidden="true"><img src="${esc(i === 0 ? b.photo : b.photoSmall || b.photo)}" alt="${esc(unitAlt(lang, { beds: b.beds, area: b.area, project: b.name, district: b.district }))}" width="${i === 0 ? 800 : 400}" height="${i === 0 ? 600 : 300}" loading="lazy" decoding="async"></span>
        <span class="sig__b">
          <span class="sig__n">${esc(b.name)}</span>
          <span class="sig__m">${esc(b.district)} · ${num(b.n, lang)} ${t('căn', b.n === 1 ? 'home' : 'homes', '件')}</span>
          <span class="sig__p num">${b.min && b.max && b.min !== b.max ? `${usd(b.min)} – ${usd(b.max)}` : usd(b.min || b.max)}<small>${perMonth(lang)}</small></span>
          ${vndHtml(b.min || b.max, b.max, lang, { cls: 'sig__vnd num' })}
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
  const svcHtmlOld = `<section class="hsec hsec--lift hsec--svc" aria-labelledby="h-svc">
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

  // 12/12: khoi dich vu lam lai (nguoi dung: "don dieu", trang goc co nhieu noi dung ma trang chu moi bo qua) -> 2 khoi:
  // (1) "Property Plus co gi khac biet?" 4 o bieu tuong + dai Tam nhin/Phuong cham/Su menh; (2) dai xanh dam "Dich vu chat luong 5 sao"
  // 3 the anh that (quan ly, ky thuat - bao duong, don phong) dan sang trang dich vu. Ban cu (3 dong chu) giu o svcHtmlOld: SVC_VIEW = 'list'.
  const svcHtml = SVC_VIEW === 'list' ? svcHtmlOld : careBlocks(lang, t, p);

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

  // ---- Blog: sau bai moi nhat cua moi chuyen muc (viec 82); Admin loi, tra rong hoac cham -> danh sach chuyen muc 14 trong Home/GetIndex nhu truoc
  const fresh = await latest();
  const posts = (fresh.length ? fresh : newestOf(lang, h?.khamPhaVietNamList))
    .map((x) => ({ ...x, title: cleanTitle(x.title), subTitle: cleanTitle(x.subTitle) === cleanTitle(x.title) ? '' : x.subTitle }));
  const blogHtml = posts.length ? `<section class="hsec paper hsec--blog" aria-labelledby="h-blog">
  <div class="wrap hsec__in">
    <div class="hsec__head">
      <h2 id="h-blog" class="hsec__h">${t('Sống ở Hà Nội', 'Living in Hanoi', 'ハノイの暮らし')}</h2>
      <a class="hsec__all" href="${esc(p.blogs)}">${t('Tất cả bài viết', 'All articles', 'すべての記事')} ${icon.arrow}</a>
    </div>
    <ul class="posts">${posts.map((x, i) => `<li class="posts__i${i < 3 ? ' has-ph' : ''}"><a href="${esc(p.blog(x.alias, x.id))}">
      ${i < 3 ? `<span class="posts__ph" aria-hidden="true">${x.img ? `<img src="${esc(img(x.img))}" alt="${esc(x.title)}" width="480" height="320" loading="lazy" decoding="async">` : ''}</span>` : ''}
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
    // Title 24/12/2026 (viec 33): theo cum tu khach go that. Tieu de cu, de tra lai neu luot bam tut sau 4 tuan: "Căn Hộ Cho Thuê Cao Cấp Cho Người Nước Ngoài
    // Ở Hà Nội", "Luxury Apartment For Rent For Foreigners In Hanoi", "ハノイの外国人向け高級賃貸アパート" (deu kem " | PROPERTY PLUS"). Mo ta lam moi thang/nam va bo biet thu (da ngung tu 13/09/2026).
    title: t('Cho thuê căn hộ Hà Nội: chung cư, căn hộ dịch vụ | PROPERTY PLUS', 'Luxury & Serviced Apartments for Rent in Hanoi | PROPERTY PLUS', 'ハノイの賃貸アパート・サービスアパート｜PROPERTY PLUS'),
    desc: t(`Căn hộ chung cư, căn hộ dịch vụ cho thuê ở Tây Hồ, Ba Đình, Hoàn Kiếm, Hai Bà Trưng, cập nhật T${mm}/${yy}. Miễn phí môi giới, tư vấn tiếng Nhật, tiếng Anh.`,
      `Condominiums and serviced apartments for rent in Tay Ho, Ba Dinh, Hoan Kiem and Hai Ba Trung, updated ${mm}/${yy}. No brokerage fee; Japanese and English spoken.`,
      `タイホー、バーディン、ホアンキエム、ハイバーチュンの賃貸コンドミニアム・サービスアパートを${yy}年${Number(mm)}月に更新いたしました。仲介手数料無料、日本語でご案内いたします。`),
    canonical: p.home, alts: { vi: paths('vi').home, en: paths('en').home, ja: paths('ja').home }, robots: ROBOTS_INDEX,
    nav: 'home', map: true, body, css: ['map.css', 'home.css', 'clients.css'], js: ['home.js'], bodyClass: 'pg-home', visit: ['Other', 'Trang chủ'],
    jsonld: [ldOrganization(lang)],
  });
  return { html };
}
