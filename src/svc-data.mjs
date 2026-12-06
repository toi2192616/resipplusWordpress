// Trang Dich vu (/{lang}/service/{alias}-{1..4}) va Chu nha (/{lang}/owner/{alias}) - GIU NGUYEN URL cua web chinh.
// Alias / tieu de / chu tren trang la chuoi tieng Viet goc cua theme WP Resi (inc/service-route.php, inc/owner-route.php, parts/*);
// ban en/ja lay tu data/i18n-static.json (sinh boi tools/build-static-i18n.mjs tu tu dien Admin GetLangApi + bang bo sung cua theme),
// dung nhu pplus_localize(): khong co ban dich -> giu khoa tieng Viet.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'i18n-static.json');
let dict = null;
const load = () => { if (!dict) { try { dict = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { dict = {}; } } return dict; };

/** L(lang)('chuoi tieng Viet') -> ban dich (giong pplus_localize). */
export const L = (lang) => (vi) => (lang === 'vi' ? vi : (load()[lang]?.[vi] ?? vi));

/** Ghep 2 manh cau tu dien (tieng Nhat viet lien, khong dau cach). */
export const join = (lang, ...parts) => parts.filter(Boolean).join(lang === 'ja' ? '' : ' ');

// Mo ta (meta description) giong web chinh (chep tu trang dang chay 5/12/2026).
const DESC = {
  'service-1': {
    vi: 'Dịch vụ quản lý của Property Plus: chăm sóc khách hàng, giải quyết thủ tục lưu trú, thanh toán hóa đơn đúng hạn. Hotline Anh - Nhật - Việt 24/7.',
    en: 'Property Plus management service: customer care, residence paperwork and on-time bill payment, with a 24/7 hotline in English, Japanese and Vietnamese.',
    ja: 'プロパティプラスの管理サービスです。ご入居中のサポート、在留に関する行政手続きや各種お支払いのお手伝いのほか、英語・日本語・ベトナム語の24時間ホットラインをご用意しております。',
  },
  'service-2': {
    vi: 'Dịch vụ dọn phòng theo quy trình 5 sao: giặt là, đổ rác, dọn phòng ngủ và thay ga, diệt khuẩn phòng tắm, dọn bếp, hút bụi. Bảo mật thông tin.',
    en: '5-star housekeeping: laundry, rubbish removal, bedroom cleaning with fresh bed linen, bathroom disinfection, kitchen cleaning and vacuuming.',
    ja: '5つ星基準のハウスキーピングサービスです。お洗濯、ゴミ処理、寝室の清掃とシーツ交換、浴室・トイレの除菌、食器洗いを含むキッチン清掃、掃除機がけを承ります。',
  },
  'service-3': {
    vi: 'Dịch vụ kỹ thuật - bảo dưỡng căn hộ: kiểm tra trước khi nhận phòng, bảo dưỡng định kỳ 3–12 tháng (nước, điều hòa, thiết bị...), sửa chữa 24/7.',
    en: 'Apartment maintenance: a full check before move-in, scheduled servicing every 3 to 12 months (water, air conditioning and more) and 24/7 repairs.',
    ja: 'メンテナンスサービスをご紹介いたします。ご入居前の設備確認、給水設備やエアコンなどの定期メンテナンス（3～12ヶ月ごと）、24時間365日の修理対応を行っております。',
  },
  'service-4': {
    vi: 'Đăng ký dịch vụ cho căn hộ đang ở: chọn số buổi dọn phòng mỗi tuần, internet, truyền hình (có kênh Nhật, Hàn), nước uống và ngôn ngữ hỗ trợ.',
    en: 'Register services for your apartment: weekly housekeeping, internet, TV (including Japanese and Korean channels), drinking water and support language.',
    ja: 'お住まいのお部屋向けサービスのお申込みフォームです。ハウスキーピングの回数、インターネット、テレビ番組（日本・韓国の番組を含む）、飲料水、サポート言語をお選びいただけます。',
  },
  'owner-1': {
    vi: 'Cho thuê căn hộ cùng Property Plus: bảo dưỡng định kỳ, dọn phòng hàng tuần, tư vấn giá thuê, hỗ trợ thủ tục đăng ký kinh doanh, thuế và tạm trú.',
    en: 'Services for landlords: periodic maintenance, weekly housekeeping, rental price advice and help with business registration, taxes and residence paperwork.',
    ja: 'オーナー様向けのサービスをご紹介いたします。定期メンテナンスや毎週の清掃、適正な家賃のご提案に加え、事業登録・納税・一時滞在登録のお手続きもサポートいたします。',
  },
  'owner-2': {
    vi: 'Đăng ký cho thuê nhà với Property Plus: điền tên dự án, diện tích, số phòng, nội thất, giá mong muốn và tải ảnh căn hộ. Gửi ngay trên web.',
    en: 'List your apartment with Property Plus: enter the project, size, rooms, furniture and asking rent (VND, USD or JPY), add photos and send it online.',
    ja: '賃貸物件のご登録フォームです。プロジェクト名や面積、寝室数、家具の有無、ご希望の家賃（VND・USD・JPY）をご入力のうえ、お写真を添えてお送りいただけます。',
  },
};

// Thu tu = TypeSite. base = alias tieng Viet goc (dich qua tu dien), title = tieu de tieng Viet goc.
export const SERVICES = [
  { n: 1, base: 'dich-vu-quan-ly-cua-property-plus', title: 'Dịch vụ Quản lý của Property Plus' },
  { n: 2, base: 'dich-vu-don-phong', title: 'Dịch vụ dọn phòng' },
  { n: 3, base: 'dich-vu-ky-thuat-bao-duong', title: 'Dịch vụ kỹ thuật - bảo dưỡng' },
  { n: 4, base: 'dang-ky-dich-vu', title: 'Đăng ký dịch vụ' },
];
export const OWNERS = [
  { n: 1, base: 'loi-ich-chu-nha', title: 'Lợi ích của chủ nhà' },
  { n: 2, base: 'dang-ky-chu-nha', title: 'Đăng ký cho thuê nhà' },
];

/** Duong dan 1 trang dich vu / chu nha o 1 ngon ngu (giong parts/header.php cua theme). */
export function svcHref(lang, kind, n) {
  const l = L(lang);
  if (kind === 'service') { const s = SERVICES[n - 1]; return `/${lang}/service/${l(s.base)}-${s.n}`; }
  const o = OWNERS[n - 1]; return `/${lang}/owner/${l(o.base)}`;
}

/** Muc menu: [{ label, href, n }] */
export const svcMenu = (lang, kind) => (kind === 'service' ? SERVICES : OWNERS).map((x) => ({ n: x.n, label: L(lang)(x.title), href: svcHref(lang, kind, x.n) }));

/** Alias tren URL -> so thu tu (0 = khong khop -> 404). So khop dung tung ngon ngu nhu pplus_resolve_service_type(). */
export function resolveSvc(lang, kind, seg) {
  const list = kind === 'service' ? SERVICES : OWNERS;
  for (const x of list) if (svcHref(lang, kind, x.n).split('/').pop() === seg) return x.n;
  return 0;
}

export const svcDesc = (lang, kind, n) => DESC[`${kind}-${n}`]?.[lang] || '';
