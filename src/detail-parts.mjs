// Phan dung chung cua trang toa nha va trang can ho: thu vien anh, bang thong so, dich vu, tien ich quanh nha (ban do + danh sach
// so phut di bo), the gia (cot phai), khoi dat lich xem. Moi chuoi da escape; ham tra HTML.
import { esc, usd, usdRange } from './util.mjs';
import { tFor, paths } from './i18n.mjs';
import { icon, num, walkText, viewingForm, perMonth } from './page-parts.mjs';
import { safeJson } from './seo.mjs';
import { viSlugOf } from './apt-index.mjs';
import { getFooter } from './api.mjs';

/** Van ban tieng Viet hien nham tren trang EN/JA (API tra mo ta du an chi co ban VI) -> an. */
export const wrongLang = (lang, html) => lang !== 'vi' && (String(html || '').match(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi) || []).length > 3;

/** "So 2 Tay Ho, Tay Ho, Hanoi" + quan "Tay Ho" -> khong lap lai quan neu dia chi da co. */
export const placeLine = (address, district) => [address, district && !String(address || '').toLowerCase().includes(String(district).toLowerCase()) ? district : ''].filter(Boolean).join(' · ');

export const LINE_URL = 'https://line.me/ti/p/TAkfiXNubz';

/** Link trang khu vuc cua quan (trang trong menu), quan khong co trong menu -> trang tim can loc quan. */
// Slug quan trong du lieu can ho khong dong nhat voi alias menu ("hoang-mai" / "nam-tu-liem" vs "hoang-mai-district" / "quan-hoang-mai")
// -> so theo phan loi (bo "quan-"/"huyen-"/"-district"). Truoc day lech -> link roi xuong "?district=" (trang noindex).
const districtCore = (s) => String(s || '').toLowerCase().replace(/^(quan|huyen|thi-xa)-/, '').replace(/-(district|town)$/, '');
export function districtHref(lang, nav, dslug) {
  if (!dslug) return paths(lang).province('ha-noi');
  const key = (lang === 'vi' ? viSlugOf(dslug) || dslug : dslug).toLowerCase();
  const hit = nav.districts.find((d) => d.alias.toLowerCase() === key) || nav.districts.find((d) => districtCore(d.alias) === districtCore(key));
  return hit ? hit.href : `${paths(lang).list}?district=${dslug}`;
}

/** So dien thoai uu tien theo ngon ngu (footer Admin: value = nhan, stringExtension1 = so). */
export async function contactPhone(lang) {
  const f = await getFooter(lang).catch(() => null);
  const list = (f?.phone || []).map((x) => ({ label: String(x.value || ''), num: String(x.stringExtension1 || '').trim() })).filter((x) => x.num);
  const want = lang === 'ja' ? /japan|nhật|日本/i : lang === 'vi' ? /việt|viet/i : /english|anh|英/i;
  const p = list.find((x) => want.test(x.label)) || list[0];
  return p ? { label: p.label, num: p.num, tel: '+84' + p.num.replace(/\D/g, '').replace(/^0/, '') } : { label: '', num: '085 666 2566', tel: '+84856662566' };
}

/** Ma video YouTube 11 ky tu tu link (embed/, watch?v=, youtu.be/, shorts/, live/). Link khac (vd toa do nhap nham vao o video) => ''. */
export const youtubeId = (url) =>
  (/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:[^#]*&)?v=|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(String(url || '')) || [])[1] || '';

/**
 * Thu vien anh: 1 anh lon + 4 anh nho (may tinh) / dai cuon ngang (dien thoai), nut mo hop xem day du (public/js/detail.js).
 * video (link YouTube cua du an / can, Admin "Video Link"): co thi O DAU TIEN la video (anh bia YouTube + nut phat;
 * bam moi nap trinh phat youtube-nocookie, khong lam cham trang), 4 o con lai la anh. Hop xem anh van chi co anh.
 * videoMobile (06/12, Loi): link rieng cho dien thoai (man <= 1024px). Trong thi dung chung link may tinh va nguoc lai.
 * Dien thoai bam phat => mo trinh phat toan man hinh (video doc / ngang deu vua), xem public/js/detail.js.
 * labels: { play, tag } - nhan rieng cho o video (trang "Du an cua chung toi": phim gioi thieu Property Plus).
 */
export function gallery(lang, photos, video = '', videoMobile = '', isUnit = false, labels = {}) {
  const vid = youtubeId(video) || youtubeId(videoMobile);
  const vidM = youtubeId(videoMobile) || vid;
  if (!photos.length && !vid) return '';
  const t = tFor(lang);
  const shown = photos.slice(0, vid ? 4 : 5);
  const tiles = shown.length + (vid ? 1 : 0);
  const yt = (id, f) => `https://i.ytimg.com/vi/${esc(id)}/${f}.jpg`;
  const vLabel = labels.play || (isUnit ? t('Xem video căn hộ', 'Play the apartment video', 'お部屋の動画を再生') : t('Xem video dự án', 'Play the building video', '物件動画を再生'));
  const vTag = labels.tag || (isUnit ? t('Video căn hộ', 'Apartment video', 'お部屋の動画') : t('Video dự án', 'Building video', '物件動画'));
  const mSource = vidM !== vid ? `<source media="(max-width: 1024px)" srcset="${yt(vidM, 'hqdefault')}">` : '';
  const videoTile = vid ? `<li class="gal__i gal__i--video"><button type="button" class="gal__v" data-yt="${esc(vid)}" data-yt-m="${esc(vidM)}" data-title="${esc(vLabel)}"><span class="sr">${esc(vLabel)}: </span><picture>${mSource}<img src="${yt(vid, 'maxresdefault')}" data-fallback="${yt(vid, 'hqdefault')}" alt="" width="800" height="450" fetchpriority="high" decoding="async"></picture><span class="gal__play">${icon.play}</span><span class="gal__vtag">${vTag}</span></button></li>` : '';
  const big = (i) => i === 0 && !vid;
  return `<section class="gal" aria-label="${t('Ảnh', 'Photos', '写真')}" data-gallery>
  <ul class="gal__grid gal__grid--${tiles}">${videoTile}${shown.map((p, i) => `<li class="gal__i"><a class="gal__a" href="${esc(p.big)}" data-i="${i}" aria-label="${esc(t(`Mở ảnh ${i + 1}`, `Open photo ${i + 1}`, `写真${i + 1}を開く`))}"><img src="${esc(big(i) ? p.big : p.small)}" alt="${esc(p.alt)}" width="${big(i) ? 800 : 400}" height="${big(i) ? 600 : 300}"${big(i) ? ' fetchpriority="high"' : ' loading="lazy" data-keep'} decoding="async"></a></li>`).join('')}</ul>
  ${photos.length > 1 ? `<button type="button" class="gal__all" data-gal-open>${icon.expand}<span>${t(`Xem ${photos.length} ảnh`, `All ${photos.length} photos`, `写真${photos.length}枚`)}</span></button>` : ''}
  <script type="application/json" data-gal-data>${safeJson(photos.map((p) => ({ s: p.big, a: p.alt, c: p.caption })))}</script>
</section>`;
}

/** Bang thong so: [[nhan, gia tri HTML da escape]], bo dong rong.
 *  Bo cuc can doi (6/12): muc NGAN xep cap 2 cot o tren; muc DAI (nhieu dong / > ~2 dong o cot hep, vd "Quy mo", "Tieu chuan")
 *  chiem tron 1 hang ngang o duoi (facts__i--full facts__i--long), xuong dong cua Admin giu nguyen (<br>).
 *  So muc ngan le -> muc ngan cuoi cung cung chiem ca hang de khong hong nua o. Chu Nhat/Han tinh 2 don vi do rong. */
const FACT_WIDE = 48;
const factWidth = (v) => [...String(v).replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/gi, 'x').trim()]
  .reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
export const factList = (rows, cls = '') => {
  const r = rows.filter((x) => x && x[1]).map(([k, v]) => [k, String(v).trim().replace(/\r\n?/g, '\n').replace(/\n{2,}/g, '\n')]);
  if (!r.length) return '';
  const isLong = ([, v]) => v.includes('\n') || factWidth(v) > FACT_WIDE;
  const short = r.filter((x) => !isLong(x)), long = r.filter(isLong);
  const item = ([k, v], mod) => `<div class="facts__i${mod}"><dt>${esc(k)}</dt><dd>${v.replace(/\n/g, '<br>')}</dd></div>`;
  return `<dl class="facts${cls ? ' ' + cls : ''}">${short.map((x, i) => item(x, short.length % 2 && i === short.length - 1 ? ' facts__i--full' : '')).join('')}${long.map((x) => item(x, ' facts__i--full facts__i--long')).join('')}</dl>`;
};

/** Dich vu gom / chua gom trong gia + tien ich toa nha. Gia tri "Yes" khong in lai. */
export function servicesHtml(lang, { included = [], excluded = [], amenities = [] }) {
  const t = tFor(lang);
  const val = (s) => (s.value && !/^(yes|có|co|はい|true|1|0|no)$/i.test(s.value) ? `<span class="svcl__v">${esc(s.value)}</span>` : '');
  const list = (arr, ic, cls) => `<ul class="svcl ${cls}">${arr.map((s) => `<li>${ic}<span>${esc(s.name)}${val(s)}</span></li>`).join('')}</ul>`;
  let out = '';
  if (included.length || excluded.length) {
    out += `<div class="svcg">
      ${included.length ? `<div><h3 class="dsec__h3">${t('Đã gồm trong giá thuê', 'Included in the rent', '賃料に含まれるもの')}</h3>${list(included, icon.check, 'is-in')}</div>` : ''}
      ${excluded.length ? `<div><h3 class="dsec__h3">${t('Chưa gồm trong giá', 'Not included', '賃料に含まれないもの')}</h3>${list(excluded, icon.minus, 'is-out')}</div>` : ''}
    </div>`;
  }
  if (amenities.length) out += `<h3 class="dsec__h3">${t('Tiện ích tòa nhà', 'Building facilities', '建物の設備')}</h3>${list(amenities, icon.check, 'is-amen')}`;
  return out;
}

/**
 * Quanh toa nha: 3 diem gan nhat noi bat (sieu thi, y te, nha hang) + danh sach theo nhom (toi da 4 moi nhom) + ban do.
 * near: tu models.nearby() (da sap uu tien). Khoang cach la duong chim bay, phut di bo uoc tinh (ghi ro).
 */
export function nearbyHtml(lang, near, me) {
  const t = tFor(lang);
  if (!near.length || !me.lat) return '';
  const first = (types) => near.filter((n) => types.includes(n.type)).sort((a, b) => a.km - b.km)[0];
  const keys = [
    [[12, 13], t('Siêu thị gần nhất', 'Nearest supermarket', '最寄りのスーパー')],
    [[1, 2, 7], t('Cơ sở y tế gần nhất', 'Nearest clinic or hospital', '最寄りの医療機関')],
    [[3, 6, 8, 4], t('Ăn uống gần nhất', 'Nearest place to eat', '最寄りの飲食店')],
  ].map(([types, label]) => [first(types), label]).filter(([n]) => n);
  const groups = new Map();
  near.forEach((n, i) => { if (!groups.has(n.label)) groups.set(n.label, []); groups.get(n.label).push({ ...n, i }); });
  const data = { me: { lat: me.lat, lng: me.lng, name: me.name }, near: near.map((n) => ({ n: n.name, l: n.label, w: walkText(n.km, lang), a: n.address, lat: n.lat, lng: n.lng })) };
  return `<div class="near">
  ${keys.length ? `<ul class="near__keys">${keys.map(([n, label]) => `<li><span class="near__k">${esc(label)}</span><button type="button" class="near__kn" data-near="${near.indexOf(n)}">${esc(n.name)}</button><span class="near__w">${icon.walk}${esc(walkText(n.km, lang))}</span></li>`).join('')}</ul>` : ''}
  <div class="near__body">
    <div class="near__map"><div id="nmap" class="nmap" role="region" aria-label="${t('Bản đồ quanh tòa nhà', 'Map around the building', '建物周辺の地図')}"></div></div>
    <div class="near__list">${[...groups].map(([label, arr]) => `<div class="near__g"><h3>${esc(label)}</h3><ul>${arr.sort((a, b) => a.km - b.km).slice(0, 4).map((n) => `<li><button type="button" data-near="${n.i}"><span>${esc(n.name)}</span><span class="near__d num">${esc(walkText(n.km, lang))}</span></button></li>`).join('')}</ul></div>`).join('')}</div>
  </div>
  <p class="near__note">${t('Thời gian đi bộ ước tính theo đường chim bay.', 'Walking times are estimates from straight-line distance.', '徒歩時間は直線距離からの目安です。')}</p>
  <script type="application/json" id="near-data">${safeJson(data)}</script>
</div>`;
}

/** The gia (cot phai, dinh khi cuon): gia, dong tom tat, nut dat lich, luu, goi, LINE. */
export function priceCard(lang, { price, priceMax = 0, meta = '', saveId = 0, phone, note = '' }) {
  const t = tFor(lang);
  const p = price && priceMax && priceMax !== price ? `${usd(price)} – ${usd(priceMax)}` : price ? usd(price) : '';
  return `<div class="dcard">
  ${p ? `<p class="dcard__p num">${p}<small>${perMonth(lang)}</small></p>` : `<p class="dcard__p dcard__p--ask">${t('Liên hệ báo giá', 'Price on request', '賃料はお問い合わせください')}</p>`}
  ${meta ? `<p class="dcard__m">${meta}</p>` : ''}
  ${note ? `<p class="dcard__note">${esc(note)}</p>` : ''}
  <a class="btn btn--gold btn--block" href="#viewing">${t('Đặt lịch xem nhà', 'Request a viewing', '内見を予約する')}</a>
  ${saveId ? `<button type="button" class="btn btn--line btn--block dcard__save" data-save="${saveId}" aria-pressed="false">${icon.heart}<span data-save-label>${t('Lưu căn này', 'Save', '保存する')}</span></button>` : ''}
  <div class="dcard__contact">
    <a href="tel:${esc(phone.tel)}">${icon.phone}<span><span class="dcard__k">${esc(phone.label || t('Điện thoại', 'Phone', 'お電話'))}</span>${esc(phone.num)}</span></a>
    <a href="${LINE_URL}" target="_blank" rel="noopener">${icon.external}<span><span class="dcard__k">LINE</span>${t('Nhắn qua LINE', 'Message us on LINE', 'LINEでお問い合わせ')}</span></a>
  </div>
</div>`;
}

/** Khoi dat lich xem (cuoi cot chinh): tieu de, nguoi tu van, form. */
export function viewingBlock(lang, { subject, source, consultants = [] }) {
  const t = tFor(lang);
  return `<section class="dsec dsec--view" id="viewing" aria-labelledby="viewing-h">
  <h2 id="viewing-h" class="dsec__h">${t('Đặt lịch xem nhà', 'Request a viewing', '内見のご予約')}</h2>
  <div class="view">
    <div class="view__who">
      <p>${t('Chuyên viên tư vấn sẽ xác nhận lịch và đi cùng bạn đến xem căn hộ.', 'A consultant will confirm the time and take you to see the apartment.', '担当コンサルタントが日時を確認し、内見にご同行いたします。')}</p>
      ${consultants.length ? `<ul class="who">${consultants.slice(0, 3).map((c) => `<li>${c.photo ? `<img src="${esc(c.photo)}" alt="" width="56" height="56" loading="lazy" decoding="async">` : ''}<span><strong>${esc(c.name)}</strong><span>${esc(c.role)}</span></span></li>`).join('')}</ul>` : ''}
    </div>
    ${viewingForm(lang, { id: 'viewing-f', source, subject })}
  </div>
</section>`;
}

/** Dong can (trong toa nha): tang, phong ngu, dien tich, gia -> trang can. */
export function unitRows(lang, units, { showBuilding = false } = {}) {
  const t = tFor(lang);
  return `<ul class="urows">${units.map((u) => `<li><a class="urow" href="${esc(u.path)}">
    ${u.photoSmall || u.photo ? `<span class="urow__ph"><img src="${esc(u.photoSmall || u.photo)}" alt="" width="120" height="90" loading="lazy" decoding="async"></span>` : '<span class="urow__ph"></span>'}
    <span class="urow__b">
      <span class="urow__t">${u.pp ? '<span class="u__pp">PP</span>' : ''}${u.beds ? t(`${u.beds} phòng ngủ`, `${u.beds} bedroom${u.beds > 1 ? 's' : ''}`, `${u.beds}LDK`) : t('Studio', 'Studio', 'スタジオ')}${u.area ? ` · ${num(u.area, lang)} m²` : ''}</span>
      <span class="urow__m">${[showBuilding ? u.project : '', u.floor ? t(`Tầng ${u.floor}`, `Floor ${u.floor}`, `${u.floor}階`) : '', u.baths ? t(`${u.baths} phòng tắm`, `${u.baths} bath`, `バス${u.baths}`) : ''].filter(Boolean).map(esc).join(' · ')}</span>
    </span>
    <span class="urow__p num">${u.price ? `${usdRange(u.price, u.priceTo)}<small>${perMonth(lang)}</small>` : t('Liên hệ', 'On request', 'お問い合わせ')}</span>
    <span class="urow__go" aria-hidden="true">${icon.arrow}</span>
  </a></li>`).join('')}</ul>`;
}
