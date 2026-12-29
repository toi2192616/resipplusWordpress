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

// Chu rieng cua trang chu nha (owner-1): tieu de, H1 (dau / = cho duoc xuong dong), mo ta, doan mo, hoi dap, khoi cuoi trang, ba thu tieng.
// Doi chu trang do thi sua tep nay, khong sua ma (viec 79, 29/12/2026).
const OWNER_FILE = path.join(path.dirname(FILE), 'owner-page.json');
let owner = null;
export const ownerPage = (lang) => { owner ??= JSON.parse(fs.readFileSync(OWNER_FILE, 'utf8')); return owner[lang]; };

// Mo ta (meta description) giong web chinh (chep tu trang dang chay 5/12/2026); owner-1 nam o data/owner-page.json.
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
    vi: 'Bảo dưỡng căn hộ: kiểm tra trước khi nhận phòng, bảo dưỡng định kỳ 3–12 tháng, hotline 24/7. Vỡ ống nước, ngập nước: có người đến cả ban đêm.',
    en: 'Apartment maintenance in Hanoi: a full check before move-in, servicing every 3 to 12 months and a 24/7 hotline. Burst pipe or flooding? We come at night too.',
    ja: 'ご入居前の設備確認、3～12ヶ月ごとの定期メンテナンス、24時間ホットラインをご用意しております。水漏れや浸水などの緊急時は、夜間でもスタッフがお伺いいたします。',
  },
  'service-4': {
    vi: 'Đăng ký dịch vụ cho căn hộ đang ở: chọn số buổi dọn phòng mỗi tuần, internet, truyền hình (có kênh Nhật, Hàn), nước uống và ngôn ngữ hỗ trợ.',
    en: 'Register services for your apartment: weekly housekeeping, internet, TV (including Japanese and Korean channels), drinking water and support language.',
    ja: 'お住まいのお部屋向けサービスのお申込みフォームです。ハウスキーピングの回数、インターネット、テレビ番組（日本・韓国の番組を含む）、飲料水、サポート言語をお選びいただけます。',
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
  { n: 1, base: 'loi-ich-chu-nha', title: 'Quản lý căn hộ cho chủ nhà' },
  { n: 2, base: 'dang-ky-chu-nha', title: 'Đăng ký cho thuê nhà' },
];

// The <title> va H1 rieng (23/12/2026): nguoi tim "property management hanoi" la chu nha, nen trang chu nha noi ro viec quan ly can ho cho thue,
// con trang dich vu 1 noi ro la ho tro khach thue. Menu, duong dan, thanh tab, JSON-LD van dung ten ngan (title o tren); URL khong doi.
// Dau / trong H1 tieng Nhat = cho duoc xuong dong (tieng Nhat khong co dau cach, trinh duyet hay ngat giua chu).
const HEAD = {
  'service-1': {
    vi: ['Hỗ trợ khách thuê: hotline 24/7, thủ tục, hóa đơn | Property Plus', 'Chăm sóc khách thuê, từ thủ tục đến hóa đơn'],
    en: ['Tenant Support: 24/7 Hotline, Paperwork and Bills | Property Plus', 'Support for tenants, from paperwork to bills'],
    ja: ['ご入居者様サポート｜24時間ホットライン・手続き・お支払い | Property Plus', 'ご入居者様への/サポート'],
  },
};
/** { title, h1: [cum tu] } rieng cua trang; trang khong co muc rieng -> ca hai la ten ngan. */
export const svcHead = (lang, kind, n) => {
  const o = kind === 'owner' && n === 1 ? ownerPage(lang) : null;
  const h = o ? [o.title, o.h1] : HEAD[`${kind}-${n}`]?.[lang], name = L(lang)((kind === 'service' ? SERVICES : OWNERS)[n - 1].title);
  return h ? { title: h[0], h1: lang === 'ja' ? h[1].split('/') : [h[1]] } : { title: /property/i.test(name) ? name : `${name} | Property Plus`, h1: [name] };
};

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

export const svcDesc = (lang, kind, n) => (kind === 'owner' && n === 1 ? ownerPage(lang).description : DESC[`${kind}-${n}`]?.[lang] || '');
