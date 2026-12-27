// Tai lieu cho AI / tac nhan (port inc/ai-discovery.php cua theme WP Resi, 16/11/2026; noi vao server + cap nhat 11/12/2026):
//   /llms.txt                     Markdown theo llmstxt.org (1 H1, 1 doan tom tat, cac muc H2 la danh sach link) - tom tat site + link trang chinh.
//   /.well-known/ard.json         Ban ke Agentic Resource Discovery (Lighthouse 13 doc ten nay).
//   /.well-known/ai-catalog.json  Cung noi dung, ten cu.
// ARD chi liet ke thu that su chay: chua co MCP server / agent nao nen "entries" rong (hop le).
// Duong dan lay tu paths() / svcHref() (khong go tay) -> doi alias trang nao thi llms.txt tu theo, khong de link hong.
// Chi ghi su that co tren site (2011, hon 1.000 khach, mien phi moi gioi, 3 ngon ngu, 3 dong san pham trang Du an cua chung toi).
import { ORIGIN } from './seo.mjs';
import { paths } from './i18n.mjs';
import { svcHref } from './svc-data.mjs';

const DISTRICTS = [
  ['Ba Dinh', 'ba-dinh-district'], ['Bac Tu Liem', 'bac-tu-liem-district'], ['Cau Giay', 'cau-giay-district'], ['Dong Da', 'dong-da-district'],
  ['Hai Ba Trung', 'hai-ba-trung-district'], ['Hoan Kiem', 'hoan-kiem-district'], ['Hoang Mai', 'hoang-mai-district'], ['Long Bien', 'long-bien-district'],
  ['Nam Tu Liem', 'nam-tu-liem-district'], ['Tay Ho', 'tay-ho-district'], ['Thanh Xuan', 'thanh-xuan-district'],
];

export function llmsTxt() {
  const u = (p) => ORIGIN + p;
  const vi = paths('vi'), en = paths('en'), ja = paths('ja');
  return [
    '# Property Plus',
    '',
    '> Property Plus (propertyplus.com.vn) is a Hanoi apartment rental agency and management company, founded in 2011, for foreign residents - many of them staff of Japanese and international companies. It finds rental homes at every level: five-star serviced apartments (such as Lotte, Fraser Suites, Somerset, Pan Pacific and Oakwood), premium condominiums, and homes it runs itself with housekeeping, internet, TV and a 24/7 hotline in one monthly rent. Tenants pay no brokerage fee, and consultants speak Japanese, English and Vietnamese. The site is in Vietnamese (/vi), English (/en) and Japanese (/ja).',
    '',
    'Operator: CÔNG TY CỔ PHẦN THƯƠNG MẠI VÀ TƯ VẤN BẤT ĐỘNG SẢN ĐẠI LỢI (Dai Loi Estate Consultant and Trading JSC), Floor 4, Kinh Do building, 292 Tay Son, Dong Da, Hanoi, Vietnam.',
    '',
    'Key facts:',
    '- Founded in 2011; more than 1,000 residents from Japanese and international companies have rented their Hanoi home through Property Plus.',
    '- Three ways to rent through one team: five-star serviced apartments, premium condominiums rented from the owner, and homes run by Property Plus ("Our residences").',
    '- The team finds the home, accompanies viewings and supports the tenant through to the lease and after moving in. No brokerage fee for tenants.',
    '- Rents are shown in US dollars per month. Homes run by Property Plus show a range because the all-in rent depends on the services the tenant chooses; the consultant confirms the all-in price before signing.',
    '',
    'Notes for agents:',
    '- Listings and prices change often. Read the listing or building page for the current rent and availability instead of relying on a cached summary.',
    '- Every page exists in three languages with the same structure; each page links its other-language versions (hreflang alternates).',
    '- To ask about an apartment or arrange a viewing, use the contact page or the request form on the listing, building and Our residences pages.',
    '',
    '## Apartments for rent in Hanoi',
    `- [Apartments for rent in Hanoi (English)](${u(en.province('ha-noi'))}): all current listings with filters for district, bedrooms and price, plus a map`,
    `- [Serviced apartments in Hanoi](${u(en.list + '?apartment_type=1')}): serviced apartments, including five-star hotel-branded residences`,
    `- [Condominiums in Hanoi](${u(en.list + '?apartment_type=2')}): apartments in premium condominium complexes`,
    `- [All buildings](${u(en.buildings)}): every building with apartments currently for rent, grouped by district`,
    `- [Căn hộ cho thuê tại Hà Nội (Tiếng Việt)](${u(vi.province('ha-noi'))}): the same listings in Vietnamese`,
    '',
    '## Homes run by Property Plus',
    `- [Our residences](${u(en.ours)}): premium condominium homes run by Property Plus, with the services chosen by the tenant in one monthly rent, on a map with current rents`,
    `- [Dự án của chúng tôi (Tiếng Việt)](${u(vi.ours)})`,
    '',
    '## Districts (English pages)',
    ...DISTRICTS.map(([name, slug]) => `- [Apartments for rent in ${name} District](${u(en.province('ha-noi') + '/' + slug)})`),
    '',
    '## Services',
    `- [Tenant support](${u(svcHref('en', 'service', 1))}): customer care, residence paperwork and bill payment for tenants, with a 24/7 hotline`,
    `- [Housekeeping](${u(svcHref('en', 'service', 2))}): cleaning and housekeeping for rented apartments`,
    `- [Technical maintenance](${u(svcHref('en', 'service', 3))}): checks before move-in, maintenance and repair handling`,
    `- [Apartment management for owners](${u(svcHref('en', 'owner', 1))}): how Property Plus lets and manages an owner's apartment`,
    '',
    '## Japanese pages (日本語)',
    `- [ハノイの賃貸アパート](${u(ja.province('ha-noi'))}): 物件一覧と地図`,
    `- [自社運営物件](${u(ja.ours)}): プロパティプラスが運営するお部屋`,
    `- [建物一覧](${u(ja.buildings)})`,
    `- [企業情報](${u(ja.about)})`,
    `- [お問い合わせ](${u(ja.contact)})`,
    `- [ブログ](${u(ja.blogs)}): ハノイでの暮らしとお部屋探しのガイド`,
    '',
    '## Company and help',
    `- [About us](${u(en.about)}): who Property Plus is, its team and the companies whose people rent through it`,
    `- [Contact](${u(en.contact)}): phone, email, office address and an enquiry form`,
    `- [Blog](${u(en.blogs)}): guides to renting and living in Hanoi and its neighbourhoods`,
    '',
    '## Optional',
    `- [Sitemap index](${u('/sitemap.xml')}): every building, district, page and blog URL`,
    `- [Giới thiệu (Tiếng Việt)](${u(vi.about)})`,
    `- [Liên hệ (Tiếng Việt)](${u(vi.contact)})`,
    `- [Blog (Tiếng Việt)](${u(vi.blogs)})`,
    '',
  ].join('\n');
}

export const ardManifest = () => JSON.stringify({ specVersion: '1.0', host: { displayName: 'Property Plus', identifier: ORIGIN }, entries: [] }, null, 2) + '\n';
