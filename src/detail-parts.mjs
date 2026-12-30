// Phan dung chung cua trang toa nha va trang can ho: thu vien anh, bang thong so, dich vu, tien ich quanh nha (ban do + danh sach
// so phut di bo), the gia (cot phai), khoi dat lich xem. Moi chuoi da escape; ham tra HTML.
import { esc, usd, usdRange, isStudio, roomsUnknown, youtubeId } from './util.mjs';
import { tFor, paths } from './i18n.mjs';
import { icon, num, walkText, viewingForm, perMonth, noFeeText } from './page-parts.mjs';
import { safeJson } from './seo.mjs';
import { viSlugOf, districtCore } from './apt-index.mjs';
import { getFooter } from './api.mjs';
import { teamHtml } from './concierge.mjs';
import { vndHtml } from './fx.mjs';
import { unitAlt, unitPhotoAlts } from './image-alt.mjs';
import { VET, MALL, NEAREST, PLACE_TYPES, OLD_LABEL, isMall, nearestShop, nearestCare } from './place-types.mjs';
import { isResting } from './resting.mjs';
import { saysNo } from './service-split.mjs';
import { svcHref } from './svc-data.mjs';

/**
 * Van ban tieng Viet hien nham tren trang EN/JA (Admin chua dich, API tra ban VI) -> an CA MUC chua no.
 * 12/12: ban cu chi dem 1 phan dau tieng Viet va doi > 3 ky tu -> cau ngan "Có tòa Đông ( East) và tòa Tây ( West)" (can 5942) lot qua.
 * Dau hieu:
 *  - U: ky tu RIENG tieng Viet (ă â đ ê ô ơ ư, moi nguyen am dau nang/hoi/nga, chu co dau tren ă â ê ô ơ ư); é/è/à... dung chung voi
 *    tieng Phap nen KHONG tinh -> "café", "résumé" khong bi bat.
 *  - W: tu tieng Viet thong dung (và, của, có, tòa...); E: tu chuc nang tieng Anh (the, and, of...).
 *  EN: sai khi W >= 2 va W > E (tu vung Viet ap dao), hoac U >= 2 ma khong co tu tieng Anh nao (cau Viet khong chua tu trong danh sach).
 *      Tieng Anh co ten duong/quan co dau ("54 Liễu Giai, Ba Đình") van hien: co tu tieng Anh, khong co tu tieng Viet.
 *  JA: khong co chu Nhat (kana/kanji) ma co dau/tu tieng Viet -> sai; co chu Nhat -> chi sai khi co >= 3 tu tieng Viet thong dung va chu Latin
 *      nhieu hon chu Nhat (ten quan an/duong pho tieng Viet trong bai tieng Nhat - khong co tu chuc nang - van giu).
 * Thu nhanh: node tools/wronglang-test.mjs
 */
const VI_UNIQUE = /[ăâđêôơưạảãẹẻẽịỉĩọỏõụủũỵỷỹấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữự]/giu;
const VI_WORDS = new Set(['và', 'của', 'có', 'tòa', 'toà', 'căn', 'hộ', 'được', 'không', 'thuê', 'tầng', 'với', 'các', 'những', 'một', 'là', 'này', 'người',
  'phòng', 'nhà', 'gần', 'tiện', 'ích', 'dịch', 'vụ', 'giá', 'tháng', 'năm', 'đầy', 'đủ', 'trên', 'dưới', 'tại', 'từ', 'đến', 'rất', 'nhiều', 'cũng', 'đã',
  'sẽ', 'để', 'hơn', 'tiếng', 'khách', 'quận', 'đường', 'ngủ', 'tắm', 'bếp', 'diện', 'tích', 'khu', 'vực', 'trường', 'học', 'siêu', 'thị', 'bể', 'bơi']);
const EN_WORDS = new Set(['the', 'and', 'of', 'with', 'is', 'are', 'to', 'in', 'for', 'a', 'an', 'on', 'at', 'from', 'this', 'that', 'it', 'its', 'by', 'or',
  'be', 'has', 'have', 'you', 'your', 'our', 'we', 'as', 'all', 'apartment', 'apartments', 'building', 'located', 'rooms', 'room', 'floor', 'area']);
const JA_RE = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/gu;
const plain = (html) => String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&#?\w+;/g, ' ');
export function langSignals(html) {
  const text = plain(html);
  const words = text.toLowerCase().match(/\p{L}+/gu) || [];
  return {
    U: (text.match(VI_UNIQUE) || []).length,
    W: words.filter((w) => VI_WORDS.has(w)).length,
    E: words.filter((w) => EN_WORDS.has(w)).length,
    J: (text.match(JA_RE) || []).length,
    L: (text.match(/[a-zà-ỹ]/giu) || []).length,
  };
}
export function wrongLang(lang, html) {
  if (lang === 'vi' || !html) return false;
  const { U, W, E, J, L } = langSignals(html);
  if (lang === 'ja') return J === 0 ? U >= 1 || W >= 1 : W >= 3 && L > J;
  return (W >= 2 && W > E) || (U >= 2 && E === 0);
}

/** "So 2 Tay Ho, Tay Ho, Hanoi" + quan "Tay Ho" -> khong lap lai quan neu dia chi da co. */
export const placeLine = (address, district) => [address, district && !String(address || '').toLowerCase().includes(String(district).toLowerCase()) ? district : ''].filter(Boolean).join(' · ');

export const LINE_URL = 'https://line.me/ti/p/TAkfiXNubz';

/** Link trang khu vuc cua quan (trang trong menu), quan khong co trong menu -> trang tim can loc quan. */
// Slug quan trong du lieu can ho khong dong nhat voi alias menu ("hoang-mai" / "nam-tu-liem" vs "hoang-mai-district" / "quan-hoang-mai")
// -> so theo phan loi (bo "quan-"/"huyen-"/"-district"). Truoc day lech -> link roi xuong "?district=" (trang noindex).
export function districtHref(lang, nav, dslug) {
  if (!dslug) return paths(lang).province('ha-noi');
  const key = (lang === 'vi' ? viSlugOf(dslug) || dslug : dslug).toLowerCase();
  const all = nav.districtsAll || nav.districts;
  const hit = all.find((d) => d.alias.toLowerCase() === key) || all.find((d) => districtCore(d.alias) === districtCore(key));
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

/** Toa chua co anh rieng (viec 71, 28/12/2026): lay anh dai dien cua cac can dang hien tren trang, moi can mot anh, bo anh trung dia chi. Cung dang voi m.photos;
 *  soft: ten tep khong co ban 800x600 -> gan nhu luon la anh nho 400x300 (do 28/12: 30/32), khong keo rong ca trang tren may tinh. */
export function unitPhotos(lang, units, max = 8) {
  const seen = new Set();
  const list = units.filter((u) => u.photo && !seen.has(u.photo) && seen.add(u.photo)).slice(0, max);
  const texts = unitPhotoAlts(lang, list, (u) => (u.area ? num(u.area, lang) : ''));
  return list.map((u, i) => ({ big: u.photo, small: u.photoSmall || u.photo, alt: texts[i], caption: texts[i], soft: !u.photoSmall || u.photoSmall === u.photo }));
}

/**
 * Thu vien anh: 1 anh lon + 4 anh nho (may tinh) / dai cuon ngang (dien thoai), nut mo hop xem day du (public/js/detail.js).
 * video (link YouTube cua du an / can, Admin "Video Link"): co thi O DAU TIEN la video (anh bia YouTube + nut phat;
 * bam moi nap trinh phat youtube-nocookie, khong lam cham trang), 4 o con lai la anh. Hop xem anh van chi co anh.
 * videoMobile (06/12, Loi): link rieng cho dien thoai (man <= 1024px). Trong thi dung chung link may tinh va nguoc lai.
 * Dien thoai bam phat => mo trinh phat toan man hinh (video doc / ngang deu vua), xem public/js/detail.js.
 * labels: { play, tag } - nhan rieng cho o video (trang "Du an cua chung toi": phim gioi thieu Property Plus); cls: lop them cho ca khung.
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
  // 12/12: o video den 1-2 s truoc khi anh bia YouTube (i.ytimg.com) tai xong, va do la phan tu LCP -> hien NGAY anh that dau tien
  // cua can/toa (cung mien anh dang dung) lam nen; anh bia YouTube (marketing thiet ke rieng) tai sau, hien de len khi tai xong (detail.js: .is-yt).
  // Khong co anh -> nen toi + nut phat nhu cu.
  // Dien thoai: ban 400x300 (~15 KB, cung file voi o anh nho dau tien, ngang anh bia YouTube hqdefault) -> LCP khong cham hon truoc.
  const base = vid ? photos[0] : null;
  const mSource = vidM !== vid ? `<source media="(max-width: 1024px)" srcset="${yt(vidM, 'hqdefault')}">` : '';
  const videoTile = vid ? `<li class="gal__i gal__i--video"><button type="button" class="gal__v${base ? ' has-base' : ''}" data-yt="${esc(vid)}" data-yt-m="${esc(vidM)}" data-title="${esc(vLabel)}"><span class="sr">${esc(vLabel)}: </span>${base ? `<picture class="gal__vbase" aria-hidden="true"><source media="(max-width: 1024px)" srcset="${esc(base.small)}"><img src="${esc(base.big)}" alt="${esc(base.alt)}" width="800" height="600" fetchpriority="high" decoding="async"></picture>` : ''}<picture>${mSource}<img class="gal__vyt" src="${yt(vid, 'maxresdefault')}" data-fallback="${yt(vid, 'hqdefault')}" alt="" width="800" height="450" fetchpriority="${base ? 'low' : 'high'}" decoding="async"></picture><span class="gal__play">${icon.play}</span><span class="gal__vtag">${vTag}</span></button></li>` : '';
  const big = (i) => i === 0 && !vid;
  return `<section class="gal${labels.cls ? ` ${labels.cls}` : ''}" aria-label="${t('Ảnh', 'Photos', '写真')}" data-gallery>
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
/** H1 trang can: cac doan ngan sau dau " - " va "(ID: n)" nam trong <span> khong xuong dong, de dien thoai khong cat doi "C6 ビル", "12A 階" (viec 65, 28/12/2026).
 *  Doan rong hon KEEP (chu Nhat tinh 2) van cho xuong dong de khong tran ngang, chi giu chu Nhat o cuoi doan ("... Residence ビル"). Chu trong the y nguyen. */
const KEEP = 16;
export const unitH1Html = (h1) => String(h1 ?? '').split(/(\s+-\s+|\s+(?=\(ID:))/).map((s, i) => {
  if (!i || i % 2 || !s) return esc(s);
  if (factWidth(s) <= KEEP) return `<span class="keep">${esc(s)}</span>`;
  const m = /^(.*\s)([\u3040-\u30ff\u4e00-\u9fff]{1,6})$/s.exec(s);
  return m ? `${esc(m[1])}<span class="keep">${esc(m[2])}</span>` : esc(s);
}).join('');
/** Viec 85: H1 "can ho ... cho thue" tu cac doan cua unitRentParts. Cum ngan khong xuong dong giua chung (nhu viec 65); "(ID: n)" mang lop rieng de
 *  dien thoai dua xuong dong nho khi cau dai (lop dhead__h1--long, css/detail.css). */
export const rentH1Html = (parts) => parts.map(([s, kind]) => (kind === 'id' ? `<span class="keep dhead__id">${esc(s)}</span>` : kind === 'keep' && factWidth(s) <= KEEP ? `<span class="keep">${esc(s)}</span>` : esc(s))).join('');
/** Do rong 95 ky tu ASCII (32..126) cua chu tieu de, phan nghin co chu; do bang Chrome (viec 85, 30/12/2026): vi/en la Prata, ja la Shippori Mincho 600. */
const H1_ADV = {
  vi: [239,262,276,585,653,829,821,166,346,346,456,529,232,349,219,440,696,345,613,620,585,606,649,500,648,649,249,274,491,611,491,526,887,719,745,745,854,721,672,813,865,374,448,738,675,1012,814,862,684,862,727,666,700,809,681,1081,760,657,685,315,440,315,580,459,224,567,641,547,642,561,340,535,629,289,278,565,286,946,635,604,642,642,442,476,347,632,530,822,577,535,517,315,219,315,535],
  ja: [254,314,423,679,599,978,892,222,383,383,449,611,236,300,268,472,587,543,580,584,575,564,586,611,614,586,247,248,756,634,757,481,915,785,745,730,796,745,708,765,885,424,471,830,732,993,811,790,691,809,782,659,770,821,778,1054,775,761,625,434,472,433,652,625,600,563,604,521,608,551,385,610,641,333,271,613,336,957,641,582,621,592,457,505,361,627,562,811,590,568,495,381,277,380,704],
};
// Khung H1 o dien thoai 375px: 335px, chu 28px = 11,96 co chu; chua le 2% (ja 4%) de khong sot can nao phai tach "(ID)".
const H1_MAX = { vi: 11720, ja: 11480 };
/** So dong H1 (moi doan cua unitRentParts) o 375px: xep tung tu nhu trinh duyet. Chu co dau tinh nhu chu goc. */
export function h1Lines(parts, lang) {
  const font = lang === 'ja' ? 'ja' : 'vi', adv = H1_ADV[font];
  const wide = (s) => [...s].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 1000 : adv[(c === 'đ' ? 'd' : c === 'Đ' ? 'D' : c.normalize('NFD')[0]).charCodeAt(0) - 32] ?? 600), 0);
  let lines = 1, used = 0, space = false;
  const put = (s) => { const w = wide(s), gap = used && space ? adv[0] : 0; if (used && used + gap + w > H1_MAX[font]) { lines++; used = w; } else used += gap + w; space = false; };
  for (const [s, kind] of parts) {
    if (kind === 'id' || (kind === 'keep' && factWidth(s) <= KEEP)) { put(s); continue; } // cum khong xuong dong giua chung
    // cat duoc o: dau cach, sau gach noi, giua hai chu Nhat (dau cau, kana nho di theo chu truoc)
    for (const [w, sp] of s.matchAll(/( +)|[\u2e80-\uffff][、。ー々ァィゥェォッャュョぁぃぅぇぉっゃゅょ）]*|[^ \u2e80-\uffff-]*-|[^ \u2e80-\uffff-]+/g)) { if (sp) space = true; else put(w); }
  }
  return lines;
}
export const rentH1Long = (parts, lang) => h1Lines(parts, lang) > 3;
export const factList = (rows, cls = '') => {
  const r = rows.filter((x) => x && x[1]).map(([k, v]) => [k, String(v).trim().replace(/\r\n?/g, '\n').replace(/\n{2,}/g, '\n')]);
  if (!r.length) return '';
  const isLong = ([, v]) => v.includes('\n') || factWidth(v) > FACT_WIDE;
  const short = r.filter((x) => !isLong(x)), long = r.filter(isLong);
  const item = ([k, v], mod) => `<div class="facts__i${mod}"><dt>${esc(k)}</dt><dd>${v.replace(/\n/g, '<br>')}</dd></div>`;
  return `<dl class="facts${cls ? ' ' + cls : ''}">${short.map((x, i) => item(x, short.length % 2 && i === short.length - 1 ? ' facts__i--full' : '')).join('')}${long.map((x) => item(x, ' facts__i--full facts__i--long')).join('')}</dl>`;
};

/** Dich vu gom / chua gom trong gia + tien ich toa nha. Gia tri "Yes" khong in lai.
 *  12/12: ten / gia tri Admin chua dich (tieng Viet tren trang EN/JA, xem wrongLang) -> bo dong / bo gia tri;
 *  sua loi chinh ta nam san trong du lieu Admin ("PropertyPus", "Speak english & japanese" viet thuong);
 *  Gia tri la so (vd. han muc dien nuoc 131) -> them don vi lay tu Admin (cot "Don vi" o Dich vu cua Du an, API tra "unit" theo ngon ngu:
 *  "USD / thang", "usd / month", "米ドル/月"). Admin de trong / chua dich don vi -> han muc dien nuoc (serviceId 8) dung chu co dinh.
 *  Gia tri da co chu ("VND 25.000 Sq m") giu nguyen. */
const SVC_ALLOWANCE = 8;
/** 24/12/2026 (Loi chot, viec 43): han muc dien nuoc ghi dung so 0 = khach tu tra, gia thue doi tuy khach co chon kem han muc hay khong. Truoc day so 0 bi
 *  bo nhu gia tri co / khong nen trang ghi "Da gom trong gia thue: Han muc dien nuoc". So khac 0, chu ("Free", "USD 50") va o trong: giu nguyen. */
const flexPower = (s) => s.id === SVC_ALLOWANCE && /^0+(?:[.,]0+)?$/.test(String(s.value || '').trim());
// Don vi qua ngan de wrongLang doan ngon ngu: EN chi nhan chu khong dau, JA chi nhan chu Nhat hoac chu khong dau ("USD / thang" tren trang EN = chua dich).
const unitOk = (lang, u) => !!u && (lang === 'vi' || /^[\x20-\x7E]+$/.test(u) || (lang === 'ja' && /[\u3040-\u30ff\u4e00-\u9fff]/.test(u) && !/[^\x20-\x7E\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/.test(u)));
const svcText = (lang, s) => {
  const x = String(s || '').replace(/PropertyPus\b/g, 'Property Plus');
  return lang === 'en' ? x.replace(/\b(english|japanese|vietnamese|korean|chinese)\b/g, (w) => w[0].toUpperCase() + w.slice(1)) : x;
};
/** Dich vu da lam sach theo ngon ngu (bo ten chua dich, bo han muc dien nuoc ghi 0, them don vi cho gia tri so) - dung cho muc Dich vu va FAQ tu sinh (src/faq.mjs). */
// Ten dich vu la nhan ngan: wrongLang (dem tu) lot ten tieng Viet ngan tren trang EN ("Dọn phòng hàng ngày", "Truyền hình cáp", "Phí quản lý").
// Nhan tieng Anh khong bao gio co chu cai rieng cua tieng Viet -> co la chua dich (12/12/2026).
const VI_ONLY = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
export function serviceItems(lang, arr) {
  const t = tFor(lang);
  return (arr || []).filter((s) => !flexPower(s) && !wrongLang(lang, s.name) && !(lang === 'en' && VI_ONLY.test(s.name))).map((s) => {
    let value = wrongLang(lang, s.value) ? '' : svcText(lang, s.value);
    if (/^\d{1,5}(?:[.,]\d+)?$/.test(value) && Number(value.replace(',', '.')) > 0) {
      const unit = unitOk(lang, s.unit) ? s.unit.replace(/\busd\b/gi, 'USD') : s.id === SVC_ALLOWANCE ? t('USD/tháng', 'USD/month', 'USD/月') : '';
      if (unit) value = `${value} ${unit}`;
    }
    return { ...s, name: svcText(lang, s.name), value };
  });
}
/** Gia tri chi la co/khong (khong dang hien canh ten dich vu). */
export const svcFlag = (v) => /^(yes|có|co|はい|あり|有り|true|1|0|no)$/i.test(String(v || '').trim());
/** Viec 66 (Loi duyet 28/12/2026): dich vu khach dat them duoc, theo ma dich vu cua Admin: 3 internet, 4 don phong, 5 giat la, 6 hoa chat giat, 9 nuoc uong,
 *  12 dich vu quan ly cua Property Plus.
 *  Viec 75 (Loi duyet 28/12/2026, cau 74): phan chua gom tach hai muc. Nhom nay o muc tren "Chua gom trong gia, dat them duoc"; moi dong khac (dien nuoc,
 *  phi quan ly toa nha, an sang, truyen hinh, gui xe, dong la...) o muc duoi "Chua gom trong gia". Muc khong co dong thi khong hien.
 *  9 toa doi chung giu mot muc, ten cu toi het ngay trong src/resting.mjs. */
const SVC_EXTRA = new Set([3, 4, 5, 6, 9, 12]);
/** Viec 78 (28/12/2026): ten dich vu quan ly cua Property Plus (ma 12), o cot nao cung vay, dan toi trang giai thich cung thu tieng (SERVICES n = 1).
 *  Chi bang dich vu; hoi dap va JSON-LD khong doi. 9 toa doi chung khong co link toi het ngay trong src/resting.mjs. */
const SVC_MANAGE = 12;
/** pid: ma toa nha (trang can: toa cua can do). */
export function servicesHtml(lang, { included: inc = [], excluded: exc = [], amenities: amen = [] }, pid = 0) {
  const t = tFor(lang);
  const fix = (arr) => serviceItems(lang, arr);
  const included = fix(inc), excluded = fix(exc), amenities = fix(amen);
  // Han muc dien nuoc ghi 0 (o cot nao cung vay): mot dong cuoi cot "Chua gom trong gia", chu co dinh cua web.
  if ([...inc, ...exc].some(flexPower)) excluded.push({ name: t('Điện nước', 'Electricity and water', '電気・水道'), value: t('Linh hoạt, tùy mức giá thuê bạn chọn', 'Flexible, depending on the rent you choose', 'お選びいただく家賃の内容により異なります') });
  // Chu "Khong" chi bo o hai muc "chua gom" (viec 75): "Hoa chat giat la: Khong" ngay duoi "dat them duoc" bi doc nguoc. O cot "Da gom" thi giu: bo di
  // thanh ra noi la co (dong nhu vay da chuyen cot o src/service-split.mjs, tru phi quan ly va 9 toa doi chung).
  const val = (s, out) => (s.value && !svcFlag(s.value) && !(out && saysNo(s.value)) ? `<span class="svcl__v">${esc(s.value)}</span>` : '');
  const label = (s, cls) => (s.id === SVC_MANAGE && cls !== 'is-amen' && !isResting(pid) ? `<a class="svcl__a" href="${esc(svcHref(lang, 'service', 1))}">${esc(s.name)}</a>` : esc(s.name));
  const list = (arr, ic, cls) => `<ul class="svcl ${cls}">${arr.map((s) => `<li>${ic}<span>${label(s, cls)}${val(s, cls === 'is-out')}</span></li>`).join('')}</ul>`;
  const isExtra = (s) => SVC_EXTRA.has(s.id) && !isResting(pid);
  const outs = [
    [t('Chưa gồm trong giá, đặt thêm được', 'Not included, available as extras', '賃料に含まれないもの<span class="keep">（別途お申し込みいただけます）</span>'), excluded.filter(isExtra)],
    [t('Chưa gồm trong giá', 'Not included', '賃料に含まれないもの'), excluded.filter((s) => !isExtra(s))],
  ].filter(([, arr]) => arr.length);
  let out = '';
  if (included.length || excluded.length) {
    out += `<div class="svcg">
      ${included.length ? `<div><h3 class="dsec__h3">${t('Đã gồm trong giá thuê', 'Included in the rent', '賃料に含まれるもの')}</h3>${list(included, icon.check, 'is-in')}</div>` : ''}
      ${outs.length ? `<div>${outs.map(([h, arr]) => `<h3 class="dsec__h3">${h}</h3>${list(arr, icon.minus, 'is-out')}`).join('')}</div>` : ''}
    </div>`;
  }
  if (amenities.length) out += `<h3 class="dsec__h3">${t('Tiện ích tòa nhà', 'Building facilities', '建物の設備')}</h3>${list(amenities, icon.check, 'is-amen')}`;
  return out;
}

/**
 * Quanh toa nha: 3 diem gan nhat noi bat (sieu thi, y te, nha hang) + danh sach theo nhom + ban do.
 * near: tu models.nearby() (da sap uu tien). Khoang cach la duong chim bay, phut di bo uoc tinh (ghi ro).
 * nearAll: danh sach da chon o models.mjs (nearPlaces, src/place-types.mjs: toi da 10 noi + 3 y te + 3 truong, viec 80).
 * 12/12: ban do chi ve DUNG cac diem trong danh sach (NEAR_PER diem gan nhat moi nhom, nay chi con tac dung o toa doi chung; truoc day ve tat ca, mot rung cham den giong nhau,
 * khong chu giai). Moi loai mot mau (NEAR_CAT) + chu giai duoi ban do + cham mau o tung dong danh sach; toa nha la ghim noi bat nhat.
 */
const NEAR_PER = 6;
const NEAR_CAT = [ // [khoa mau, loai FACILITY (src/place-types.mjs), nhan chu giai, nhan cu (toa doi chung con hien khach san, dich vu khac)]
  ['shop', [12, 13], ['Siêu thị, chợ', 'Supermarkets & markets', 'スーパー・市場']],
  ['med', [1, 2, 7], ['Y tế', 'Medical', '医療機関']],
  ['food', [3, 4, 6, 8], ['Ăn uống', 'Food & drink', '飲食店']],
  ['edu', [16], ['Trường học', 'Schools', '学校']],
  ['stay', [14, 15, 18, 19], ['Giải trí, thư giãn', 'Leisure & wellness', 'レジャー・リラクゼーション'], ['Khách sạn, thể thao', 'Hotels & fitness', 'ホテル・フィットネス']],
  ['svc', [5, 9, 10, 11, VET], ['Tóc, móng', 'Hair & nails', 'ヘア・ネイル'], ['Dịch vụ khác', 'Other services', 'その他のサービス']],
];
const catOf = (type) => (NEAR_CAT.find(([, types]) => types.includes(type)) || NEAR_CAT[5])[0];
export function nearbyHtml(lang, nearAll, me) {
  const t = tFor(lang);
  if (!nearAll.length || !me.lat) return '';
  const cnt = new Map();
  const keep = new Set(nearAll.slice().sort((a, b) => a.km - b.km).filter((n) => { const k = cnt.get(n.label) || 0; cnt.set(n.label, k + 1); return k < NEAR_PER; }));
  const rest = isResting(me.id), li = lang === 'vi' ? 0 : lang === 'ja' ? 2 : 1; // rest: toa doi chung, giu chu cu
  const near = nearAll.filter((n) => keep.has(n)).map((n) => (rest && OLD_LABEL[n.type] ? { ...n, label: OLD_LABEL[n.type][li] } : n)); // giu thu tu uu tien cua nearby()
  const kind = (n) => (!rest && n.type === 12 ? PLACE_TYPES[isMall(n) ? MALL : 12][li] : n.label); // the tren ban do noi ve MOT noi: "Sieu thi", khong phai ten nhom
  const food = near.filter((n) => [3, 6, 8, 4].includes(n.type)).sort((a, b) => a.km - b.km)[0];
  const keys = [nearestShop(near, rest), nearestCare(near)].filter(Boolean).map(({ place, type }) => [place, t(...NEAREST[type])]); // chon va dat nhan: src/place-types.mjs (viec 57)
  if (food) keys.push([food, t('Ăn uống gần nhất', 'Nearest place to eat', '最寄りの飲食店')]);
  const groups = new Map();
  near.forEach((n, i) => { if (!groups.has(n.label)) groups.set(n.label, []); groups.get(n.label).push({ ...n, i }); });
  const used = new Set(near.map((n) => catOf(n.type)));
  const legend = NEAR_CAT.filter(([c]) => used.has(c)).map(([c, , now, old]) => [c, (rest && old) || now]).map(([c, lab]) => `<li><span class="near__dot near__dot--${c}"></span>${esc(lab[li])}</li>`).join('');
  const data = { me: { lat: me.lat, lng: me.lng, name: me.name }, near: near.map((n) => ({ n: n.name, l: kind(n), c: catOf(n.type), w: walkText(n.km, lang), a: n.address, lat: n.lat, lng: n.lng, ...(n.type === 16 && n.km > 1.6 ? { far: 1 } : {}) })) }; // far: truong xa qua di bo, ban do khong thu nho lai vi no (detail.js)
  return `<div class="near">
  ${keys.length ? `<ul class="near__keys">${keys.map(([n, label]) => `<li><span class="near__k">${esc(label)}</span><button type="button" class="near__kn" data-near="${near.indexOf(n)}">${esc(n.name)}</button><span class="near__w">${icon.walk}${esc(walkText(n.km, lang))}</span></li>`).join('')}</ul>` : ''}
  <div class="near__body">
    <div class="near__mapcol">
      <div class="near__map"><div id="nmap" class="nmap" role="region" aria-label="${t('Bản đồ quanh tòa nhà', 'Map around the building', '建物周辺の地図')}"></div></div>
      <ul class="near__leg" aria-label="${t('Chú giải bản đồ', 'Map key', '地図の凡例')}"><li><span class="near__dot near__dot--me"></span>${esc(me.name)}</li>${legend}</ul>
    </div>
    <div class="near__list">${[...groups].map(([label, arr]) => `<div class="near__g"><h3><span class="near__dot near__dot--${catOf(arr[0].type)}"></span>${esc(label)}</h3><ul>${arr.sort((a, b) => a.km - b.km).map((n) => `<li><button type="button" data-near="${n.i}"><span>${esc(n.name)}</span><span class="near__d num">${esc(walkText(n.km, lang))}</span></button></li>`).join('')}</ul></div>`).join('')}</div>
  </div>
  <p class="near__note">${t('Thời gian đi bộ ước tính theo đường chim bay.', 'Walking times are estimates from straight-line distance.', '徒歩時間は直線距離からの目安です。')}</p>
  <script type="application/json" id="near-data">${safeJson(data)}</script>
</div>`;
}

/**
 * The gia (cot phai, dinh khi cuon): gia, dong tom tat, nut dat lich, luu, goi, LINE.
 * team (12/12, cot phai may tinh trang toa nha / can ho): ket qua consultants(lang) -> thay dong goi + LINE bang khoi lien he day du
 * (2 giam doc sales + email, so dien thoai theo ngon ngu, LINE / Zalo / Messenger) - concierge.teamHtml.
 */
export function priceCard(lang, { price, priceMax = 0, meta = '', saveId = 0, phone, note = '', team = null, vnd = false, fee = false }) {
  const t = tFor(lang);
  const p = price && priceMax && priceMax !== price ? `${usd(price)} – ${usd(priceMax)}` : price ? usd(price) : '';
  return `<div class="dcard">
  ${p ? `<p class="dcard__p num">${p}<small>${perMonth(lang)}</small></p>${vnd ? vndHtml(price, priceMax, lang, { place: 'detail', cls: 'dcard__vnd num', tag: 'p' }) : ''}` : `<p class="dcard__p dcard__p--ask">${t('Liên hệ báo giá', 'Price on request', '賃料はお問い合わせください')}</p>`}
  ${meta ? `<p class="dcard__m">${meta}</p>` : ''}
  ${note ? `<p class="dcard__note">${esc(note)}</p>` : ''}
  <a class="btn btn--gold btn--block" href="#viewing">${t('Đặt lịch xem nhà', 'Request a viewing', '内見を予約する')}</a>
  ${fee ? `<p class="dcard__fee">${icon.check}<span>${noFeeText(lang)}</span></p>` : ''}
  ${saveId ? `<button type="button" class="btn btn--line btn--block dcard__save" data-save="${saveId}" aria-pressed="false">${icon.heart}<span data-save-label>${t('Lưu căn này', 'Save', '保存する')}</span></button>` : ''}
  ${team?.people?.length ? `<div class="dcard__team"><p class="dcard__th">${t('Chuyên viên tư vấn', 'Your consultants', '担当コンサルタント')}</p>${teamHtml(lang, team, { size: 48 })}</div>` : `<div class="dcard__contact">
    <a href="tel:${esc(phone.tel)}">${icon.phone}<span><span class="dcard__k">${esc(phone.label || t('Điện thoại', 'Phone', 'お電話'))}</span>${esc(phone.num)}</span></a>
    <a href="${LINE_URL}" target="_blank" rel="noopener">${icon.external}<span><span class="dcard__k">LINE</span>${t('Nhắn qua LINE', 'Message us on LINE', 'LINEでお問い合わせ')}</span></a>
  </div>`}
</div>`;
}

/**
 * 12/12: thanh nut co dinh day man hinh, chi dien thoai / may tinh bang (<= 1024px, CSS). Truoc day the gia + "Dat lich xem" nam giua
 * trang, cuon qua la khong con nut lien he nao. Hien khi the gia trong trang da cuon khoi man hinh, an khi the gia hoac form dat lich
 * dang hien (public/js/detail.js). Nut phu: trang JA = LINE, VI/EN = goi dien (cung so / link LINE voi the gia).
 */
const CHAT_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5h16v10.5H10l-6 4.5v-15Z"/><path d="M8.5 10.5h7"/></svg>';
export function mobileBar(lang, { price, priceMax = 0, phone, fee = false }) {
  const t = tFor(lang);
  const from = priceMax && priceMax !== price;
  // "Tu / From" la nhan nho tren gia (375px: gia + 2 nut van vua, khong cat chu); JA: "$3,275〜/月".
  const p = price ? `${from && lang !== 'ja' ? `<span class="mbar__k">${t('Từ', 'From', '')}</span>` : ''}${usd(price)}${from && lang === 'ja' ? '〜' : ''}<small>${t('/tháng', '/mo', '/月')}</small>` : '';
  const alt = lang === 'ja'
    ? `<a class="mbar__alt" href="${LINE_URL}" target="_blank" rel="noopener" aria-label="LINEでお問い合わせ">${CHAT_IC}<span>LINE</span></a>`
    : `<a class="mbar__alt" href="tel:${esc(phone.tel)}" aria-label="${esc(t('Gọi ', 'Call ', '') + phone.num)}">${icon.phone}<span>${t('Gọi', 'Call', '電話')}</span></a>`;
  // fee: dong nho "Mien phi moi gioi" duoi gia; khi do nhan "Tu" nam cung dong voi gia (CSS .mbar__p--fee) de thanh nut khong cao them.
  const feeLine = fee ? `<span class="mbar__fee">${noFeeText(lang, true)}</span>` : '';
  return `<div class="mbar" data-mbar inert>
  ${p ? `<p class="mbar__p num${fee ? ' mbar__p--fee' : ''}">${p}${feeLine}</p>` : `<p class="mbar__p mbar__p--ask${fee ? ' mbar__p--fee' : ''}">${t('Liên hệ báo giá', 'Price on request', '賃料はお問い合わせ')}${feeLine}</p>`}
  <a class="btn btn--gold mbar__go" href="#viewing">${t('Đặt lịch xem', 'Request a viewing', '内見を予約')}</a>
  ${alt}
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
    ${u.photoSmall || u.photo ? `<span class="urow__ph" aria-hidden="true"><img src="${esc(u.photoSmall || u.photo)}" alt="${esc(unitAlt(lang, u, null, isResting(u.pid) ? {} : { m2: u.area ? num(u.area, lang) : '', floor: u.floor }))}" width="120" height="90" loading="lazy" decoding="async"></span>` : '<span class="urow__ph"></span>'}
    <span class="urow__b">
      <span class="urow__t">${u.pp ? '<span class="u__pp">PP</span>' : ''}${u.beds ? t(`${u.beds} phòng ngủ`, `${u.beds} bedroom${u.beds > 1 ? 's' : ''}`, `${u.beds}LDK`) : isStudio(u) ? t('Studio', 'Studio', 'スタジオ') : ''}${u.area ? `${roomsUnknown(u) ? '' : ' · '}${num(u.area, lang)} m²` : ''}</span>
      <span class="urow__m">${[showBuilding ? u.project : '', u.floor ? t(`Tầng ${u.floor}`, `Floor ${u.floor}`, `${u.floor}階`) : '', u.baths ? t(`${u.baths} phòng tắm`, `${u.baths} bath`, `バス${u.baths}`) : ''].filter(Boolean).map(esc).join(' · ')}</span>
    </span>
    <span class="urow__p num">${u.price ? `${usdRange(u.price, u.priceTo)}<small>${perMonth(lang)}</small>${vndHtml(u.price, u.priceTo, lang, { short: true, cls: 'urow__vnd' })}` : t('Liên hệ', 'On request', 'お問い合わせ')}</span>
    <span class="urow__go" aria-hidden="true">${icon.arrow}</span>
  </a></li>`).join('')}</ul>`;
}
