// 24/12/2026: sitemap du trang khu vuc ban Viet (viec 32), mo ta trang toa nha lay o Description (viec 31), tieu de trang chu (viec 33).
// Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';
import { ownDescription } from '../src/seo-auto.mjs';

const H = 'https://propertyplus.com.vn', VI = '/vi/cho-thue-can-ho/ha-noi/', TEXT = 'Noi dung bai viet. '.repeat(30);
const EN = 'Twelve large serviced homes at 114 Xuan Dieu, Tay Ho. Compare the two- and three-bedroom rents.';
const JA = 'トゥイークエ通りのGolden WestLakeをご案内します。3ベッドルームの家賃と、内見の要点をまとめました。';
const VN = 'Thuê chung cư tại Times City không chỉ là việc thuê một căn nhà để ở, mà là trải nghiệm cuộc sống tiện nghi và đẳng cấp.';
// ma toa -> [ban ghi bai viet, them vao projectDetail]
const TOA = {
  11: { ja: [{ description: `<p>${JA}</p>\n` }], en: [{ description: EN }], vi: [{ description: VN }] },
  12: { ja: [{ description: VN }], en: [{ description: VN }] },
  13: { ja: [{ description: JA, metaDescription: '専用欄の説明文です。' }], en: [{ description: EN }, { seoDescription: 'Typed in the SEO box.' }] },
  14: {},
};
const seen = [];
let listed = [], slow = 0, site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1];
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const sm = (/sitemap_(\w+)\.xml/.exec(u.pathname) || [])[1];
  if (sm) {
    const rows = sm === 'pages' ? ['/', '/vi/ve-chung-toi'] : sm === 'quan' ? [`${VI}quan-tay-ho`, ...listed] : sm === 'type' ? [`${VI}studio`] : [];
    s.writeHead(200, { 'Content-Type': 'text/xml' });
    return s.end(`<urlset>${rows.map((p) => `<url><loc>${H}${p}</loc><lastmod>2026-11-27T17:36:38+00:00</lastmod></url>`).join('')}</urlset>`);
  }
  if (/Reference\/GetIndex/.test(u.pathname)) {
    const alias = u.searchParams.get('alias'), date = { ciputra: '2026-12-22T09:30:00.437', 'ho-tay': '2026-09-17T11:19:01.797' }[alias];
    seen.push(alias);
    return setTimeout(() => J({ result: { dataSelected: alias ? { id: 5, loai: '3', aliasVi: alias, title: alias, isIndex: true, dateUpdate: date } : null } }), slow);
  }
  if (/Project\/Detail/.test(u.pathname) && TOA[id]) {
    const [ds = {}, pd = {}] = TOA[id][l] || [];
    return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}`, lat: 21, lng: 105, ...pd }, dataSelected: { id: 1, title: `Toa ${id}`, content: `<p>${TEXT}</p>`, ...ds } } });
  }
  return J({ result: /GetLogUrlSite/.test(u.pathname) ? [] : {} });
};
before(async () => { site = await testSite(admin); await site.start(); });
after(() => site?.close());

const locs = (xml) => [...xml.matchAll(/<url>[\s\S]*?<\/url>/g)].map(([b]) => ({ p: /<loc>https?:\/\/[^/]+([^<]*)</.exec(b)[1], mod: (/<lastmod>([^<]*)</.exec(b) || [])[1] }));
const meta = (html, k) => (new RegExp(`<meta (?:name|property)="${k}" content="([^"]*)"`).exec(html) || [])[1];
const toa = (l, i) => `/${l}/${l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district'}/toa-${i}-${i}`;

test('sitemap_pages co du trang khu vuc ban Viet, gom Dao Tan, Ciputra, Times City; khong trang nao lap', async () => {
  const all = locs((await site.get('/sitemaps/sitemap_pages.xml')).body), vi = all.filter((x) => x.p.startsWith(VI)).map((x) => x.p.slice(VI.length));
  assert.equal(vi.length, 15);
  for (const a of ['dao-tan-linh-lang-kim-ma', 'ciputra', 'cho-thue-can-ho-times-city-park-hill', 'ho-tay', 'can-ho-dich-vu', 'view-ho']) assert.ok(vi.includes(a), a);
  assert.ok(!vi.includes('studio')); // so phong ngu: Admin da liet ke trong sitemap_type
  assert.equal(new Set(all.map((x) => x.p)).size, all.length);
});

test('moi trang khu vuc trong data/area-pages.json deu nam trong dung mot tep sitemap', async () => {
  const area = JSON.parse(fs.readFileSync(path.join(site.data, 'area-pages.json'), 'utf8')).pages.filter((x) => x.kind !== 'beds' && x.alias.vi);
  assert.ok(area.length >= 8);
  listed = [`${VI}ciputra`]; await site.stop(); await site.start(); // Admin bat "Hien thi" cho Ciputra -> tu ra khoi sitemap_pages
  const [pages, quan] = await Promise.all(['pages', 'quan'].map(async (n) => locs((await site.get(`/sitemaps/sitemap_${n}.xml`)).body).map((x) => x.p)));
  for (const x of area) assert.equal([...pages, ...quan].filter((p) => p === VI + x.alias.vi).length, 1, x.alias.vi);
  assert.ok(quan.includes(`${VI}ciputra`));
});

test('lastmod trang khu vuc = ngay sua trong Admin, cu hon ngay len web moi thi bang moc, khong co ngay thi khong ghi', async () => {
  listed = []; await site.stop(); await site.start();
  const m = Object.fromEntries(locs((await site.get('/sitemaps/sitemap_pages.xml')).body).map((x) => [x.p, x.mod]));
  assert.equal(m[`${VI}ciputra`], '2026-12-22T09:30:00+07:00');
  assert.equal(m[`${VI}ho-tay`], '2026-12-16T17:00:00+00:00');
  assert.equal(m[`${VI}truc-bach`], undefined);
  assert.equal(m['/vi/lien-he'], undefined);
  assert.ok(!seen.includes('') && !seen.includes(null));
});

test('Admin tra ngay cham: sitemap van ra du URL sau khoang 3 giay', async () => {
  slow = 6000; await site.stop(); await site.start();
  const r = await site.get('/sitemaps/sitemap_pages.xml'); slow = 0;
  assert.equal(r.status, 200);
  assert.ok(r.s < 5, `${r.s} giay`);
  assert.equal(locs(r.body).filter((x) => x.p.startsWith(VI)).length, 15);
});

test('trang toa nha ban Nhat, Anh: mo ta = o Description cua bai, bo the HTML, og:description cung chuoi', async () => {
  for (const [l, want] of [['ja', JA], ['en', EN]]) {
    const { body } = await site.get(toa(l, 11));
    assert.equal(meta(body, 'description'), want);
    assert.equal(meta(body, 'og:description'), want);
  }
});

test('Description chua dich (tieng Viet) hoac trong -> cau tu ghep; ban Viet giu cau tu ghep', async () => {
  for (const p of [toa('ja', 12), toa('en', 12), toa('ja', 14), toa('en', 14), toa('vi', 11)]) {
    const d = meta((await site.get(p)).body, 'description');
    assert.ok(d && /Toa 1\d/.test(d), `${p}: ${d}`);
    assert.ok(!/trải nghiệm|trai nghiem/.test(d), `${p}: ${d}`);
  }
});

test('seoDescription va metaDescription van dung truoc Description', async () => {
  assert.equal(meta((await site.get(toa('en', 13))).body, 'description'), 'Typed in the SEO box.');
  assert.equal(meta((await site.get(toa('ja', 13))).body, 'description'), '専用欄の説明文です。');
});

test('ownDescription: ngan thi bo, ten rieng co dau thi nhan va bo dau, con chu Nhat trong ban Anh thi bo', () => {
  assert.equal(ownDescription('Nice flats in Tay Ho.', 'en'), '');
  assert.equal(ownDescription('ご案内します。', 'ja'), '');
  assert.equal(ownDescription(null, 'en'), '');
  assert.equal(ownDescription('Serviced homes at 23 Ngõ 52 Tô Ngọc Vân, Tây Hồ, with cleaning three times a week.', 'en'), 'Serviced homes at 23 Ngo 52 To Ngoc Van, Tay Ho, with cleaning three times a week.');
  assert.equal(ownDescription(JA, 'en'), '');
  assert.equal(ownDescription(EN, 'ja'), '');
  assert.equal(ownDescription('A&nbsp;quiet block &amp; garden near West Lake, Hanoi, for families.', 'en'), 'A quiet block & garden near West Lake, Hanoi, for families.');
});

test('tieu de trang chu ba ngon ngu, og:title di theo, dau & duoc ma hoa; H1 giu nguyen', async () => {
  const want = { vi: ['Cho thuê căn hộ Hà Nội: chung cư, căn hộ dịch vụ | PROPERTY PLUS', 'Căn hộ cao cấp cho thuê tại Hà Nội'], en: ['Luxury &amp; Serviced Apartments for Rent in Hanoi | PROPERTY PLUS', 'Luxury apartments for rent in Hanoi'],
    ja: ['ハノイの賃貸アパート・サービスアパート｜PROPERTY PLUS', 'ハノイの高級賃貸アパート'] };
  for (const [p, l] of [['/vi', 'vi'], ['/', 'en'], ['/ja', 'ja']]) {
    const { body } = await site.get(p);
    assert.equal((/<title>([^<]*)<\/title>/.exec(body) || [])[1], want[l][0]);
    assert.equal(meta(body, 'og:title'), want[l][0]);
    assert.ok(body.includes(`class="hero__h1">${want[l][1]}</h1>`), l);
  }
});
