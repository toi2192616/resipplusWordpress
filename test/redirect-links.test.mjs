// Trang khong in URL nam trong bang chuyen huong (23/12/2026). Chay: node --test   (API thay bang du lieu gia, khong goi mang)
// Dong 462 cua Admin: /en/rental-apartment/ha-noi/west-lake-area -> /en/rental-apartment/ha-noi/tay-ho-district.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const EN = '/en/rental-apartment/ha-noi', VI = '/vi/cho-thue-can-ho/ha-noi', JA = '/ja/rental-apartment/ha-noi';
const OLD = `${EN}/west-lake-area`, NEW = `${EN}/tay-ho-district`;
const li = (alias, subTitle) => ({ alias, subTitle, title: subTitle });
const MENU = {
  vi: { dataLists: [li('quan-tay-ho', 'Quận Tây Hồ')], apartmentLuxury: [li('ho-tay', 'Khu vực Hồ Tây')] },
  en: { dataLists: [li('tay-ho-district', 'Tay Ho District'), li('ba-dinh-district', 'Ba Dinh District'), li('old-district', 'Old District')],
    apartmentLuxury: [li('west-lake-area', 'West Lake Area'), li('luxury-apartment', 'Luxury Apartment'), li('luxury-old', 'Luxury (old page)')] },
  ja: { dataLists: [li('tay-ho-district', 'タイホー区')], apartmentLuxury: [li('west-lake-area', '西湖エリア')] },
};
const ROWS = [
  { alias: OLD, aliasRedirect: NEW, isActive: true },
  { alias: `${EN}/luxury-old`, aliasRedirect: `https://propertyplus.com.vn${EN}/luxury-apartment/`, isActive: true },
  { alias: `${EN}/old-district`, aliasRedirect: `${EN}/ba-dinh-district`, isActive: true },
  { alias: `${VI}/ho-tay`, aliasRedirect: `${VI}/quan-tay-ho`, isActive: false }, // dong dang tat: khong duoc dung
];
let rows = null; // null = API chuyen huong dang loi
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.includes('/Home/GetLogUrlSite')) {
    if (!rows) return new Response('', { status: 500 });
    return new Response(JSON.stringify({ result: rows }), { status: 200 });
  }
  const h = /\/(vi|en|ja)\/Home\/HeaderInvokeAsync/.exec(u);
  const one = [{ alias: 'x', subTitle: 'X', loai: '0' }];
  const result = h ? { ...MENU[h[1]], apartmentType: one, projectList: one, projectListLuxury: one } : null;
  return new Response(JSON.stringify({ result }), { status: 200 });
};
console.warn = () => {};

const { getRedirectMap, redirectsNow, redirectKey } = await import('../src/api.mjs');
const { finalPath, finalHref, finalItems, relink, liveAlts, legacyMap } = await import('../src/redirects.mjs');
const { getNav } = await import('../src/menu.mjs');
const { districtHref } = await import('../src/detail-parts.mjs');
const { layout } = await import('../src/layout.mjs');
const { tidy } = await import('../src/sitemap.mjs');

const table = (o) => new Map(Object.entries(o).map(([k, v]) => [redirectKey(k), v]));
const T = table({ [OLD]: NEW });
const alternates = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="https:\/\/propertyplus\.com\.vn([^"]*)"/g)].map((m) => [m[1], m[2]]));
const switches = (html) => [...new Set([...html.matchAll(/<a href="([^"]+)" hreflang="(\w+)"/g)].map((m) => `${m[2]} ${m[1]}`))].sort();
const page = (lang, canonical, alts, body = '') => layout({ lang, title: 'T', desc: 'D', canonical, alts, body });
const HO_TAY = { vi: `${VI}/ho-tay`, en: OLD, ja: `${JA}/west-lake-area` };
const TAY_HO = { vi: `${VI}/quan-tay-ho`, en: NEW, ja: `${JA}/tay-ho-district` };

// ---- Bang chua tai duoc (phai chay TRUOC cac phep thu nap bang ben duoi)
test('bang chua tai duoc: menu, link trong bai, hreflang giu nguyen nhu cu', async () => {
  await getRedirectMap();
  assert.equal(redirectsNow(), null);
  const html = await page('ja', HO_TAY.ja, HO_TAY, `<a href="${OLD}">x</a>`);
  assert.deepEqual(alternates(html), { vi: HO_TAY.vi, en: OLD, ja: HO_TAY.ja, 'x-default': OLD });
  assert.ok(html.includes(`<a href="${OLD}">x</a>`));
  assert.ok(html.includes(`href="${JA}/west-lake-area"`)); // muc menu tieng Nhat
});

test('bang rong: khong doi gi', () => {
  const items = [{ label: 'a', href: OLD }, { label: 'b', href: NEW }];
  for (const m of [null, new Map()]) {
    assert.equal(finalHref(OLD, m), OLD);
    assert.equal(finalItems(items, m), items);
    assert.equal(relink(`<a href="${OLD}">x</a>`, m), `<a href="${OLD}">x</a>`);
    assert.deepEqual(liveAlts(HO_TAY, 'vi', m), { alts: HO_TAY, links: HO_TAY });
  }
});

// ---- Nap bang
test('bang tai duoc: redirectsNow co du lieu, bo dong dang tat, khong dung lai Map khi du lieu khong doi', async () => {
  rows = ROWS;
  const a = await getRedirectMap();
  assert.equal(redirectsNow(), a);
  assert.equal(a.size, 3);
  assert.equal(await getRedirectMap(), a);
});

test('menu EN: khong con west-lake-area, muc West Lake Area dan thang ve trang quan Tay Ho', async () => {
  const nav = await getNav('en');
  assert.ok(!JSON.stringify(Object.values(nav).flat().map((x) => x.href)).includes('west-lake-area'));
  assert.equal(nav.kinds.find((x) => x.label === 'West Lake Area').href, NEW);
});

test('menu EN: hai muc cung nhom ve mot trang -> giu muc von dung URL do; link quan van tim duoc', async () => {
  const nav = await getNav('en');
  assert.deepEqual(nav.kinds.map((x) => x.label), ['West Lake Area', 'Luxury Apartment']); // "Luxury (old page)" bi bo
  assert.deepEqual(nav.districts.map((x) => x.label), ['Tay Ho District', 'Ba Dinh District']);
  assert.equal(districtHref('en', nav, 'old-district'), `${EN}/ba-dinh-district`); // khong roi xuong "?district="
  assert.equal(districtHref('en', nav, 'tay-ho-district'), NEW);
});

test('menu VI: dong dang tat khong duoc dung', async () => {
  assert.equal((await getNav('vi')).kinds[0].href, `${VI}/ho-tay`);
});

test('trang Ho Tay (VI): khong con alternate en / x-default, con vi va ja; nut EN dan thang trang quan', async () => {
  const html = await page('vi', HO_TAY.vi, HO_TAY);
  assert.deepEqual(alternates(html), { vi: HO_TAY.vi, ja: HO_TAY.ja });
  assert.deepEqual(switches(html), [`en ${NEW}`, `ja ${HO_TAY.ja}`]);
  assert.ok(!html.includes(OLD));
});

test('trang Ho Tay /page/2: hreflang xet theo trang goc', async () => {
  const p2 = Object.fromEntries(Object.entries(HO_TAY).map(([l, v]) => [l, `${v}/page/2`]));
  const html = await page('vi', p2.vi, p2);
  assert.deepEqual(alternates(html), { vi: p2.vi, ja: p2.ja });
  assert.ok(!html.includes('west-lake-area/page/2" hreflang="en"'));
});

test('trang quan Tay Ho: du ba ngon ngu + x-default o ca ba ban', async () => {
  for (const l of ['vi', 'en', 'ja']) {
    const html = await page(l, TAY_HO[l], TAY_HO);
    assert.deepEqual(alternates(html), { ...TAY_HO, 'x-default': NEW }, l);
  }
});

test('chi con mot ngon ngu -> nhu trang mot ngon ngu (hreflang tro ve chinh no)', async () => {
  const html = await page('vi', HO_TAY.vi, { vi: HO_TAY.vi, en: OLD });
  assert.deepEqual(alternates(html), { vi: HO_TAY.vi });
});

test('link trong than trang -> URL cuoi, giu query va neo; link khac, link ngoai, chu trong script giu nguyen', async () => {
  const body = `<a class="k" href="${OLD}?bedroom_qty=2&amp;page=1#ds">a</a><a href="${EN}/ba-dinh-district">b</a><a href="https://example.com${OLD}">c</a><script type="application/json">{"u":"${OLD}"}</script>`;
  const html = await page('en', `${EN}/ba-dinh-district`, {}, body);
  assert.ok(html.includes(`<a class="k" href="${NEW}?bedroom_qty=2&amp;page=1#ds">a</a><a href="${EN}/ba-dinh-district">b</a><a href="https://example.com${OLD}">c</a>`));
  assert.ok(html.includes(`{"u":"${OLD}"}`));
});

// ---- Bo tra cuu
test('chuoi A -> B -> C di toi cuoi; vong lap va dich ngoai site giu nguyen', () => {
  const m = table({ '/en/a': '/en/b', '/en/b': 'https://www.propertyplus.com.vn/en/c/', '/en/x': '/en/y', '/en/y': '/en/x', '/en/out': 'https://example.com/z', '/en/self': '/en/Self/' });
  assert.equal(finalHref('/en/a', m), '/en/c');
  assert.equal(finalHref('/en/x', m), '/en/x');
  assert.equal(finalHref('/en/out', m), '/en/out');
  assert.equal(finalHref('/en/self', m), '/en/self');
  assert.equal(finalPath('/en/khong-co', m), null);
});

test('khop ca NFC lan NFD, ca dang %XX', () => {
  const ja = `${JA}/ハノイの高級アパート`;
  for (const [k, q] of [['NFC', 'NFD'], ['NFD', 'NFC']]) {
    const m = table({ [ja.normalize(k)]: `${JA}/luxury-apartment` });
    assert.equal(finalHref(ja.normalize(q), m), `${JA}/luxury-apartment`);
    assert.equal(finalHref(encodeURI(ja.normalize(q)), m), `${JA}/luxury-apartment`);
  }
});

test('data/legacy-redirects.json doc duoc (server, bai viet va menu dung chung)', () => {
  assert.ok(legacyMap().size > 100);
});

// ---- Sitemap: cung ham redirectOf voi server.mjs
test('sitemap type / quan: URL chuyen huong thay bang URL cuoi, khong lap lai, khong con buoc giua', async () => {
  const m = table({ [OLD]: NEW, [`${EN}/lux-37`]: `${EN}/lux-mid`, [`${EN}/lux-mid`]: `${EN}/luxury-apartment` });
  const sm = (l) => `<urlset>${l.map((x) => `<url><loc>https://propertyplus.com.vn${x}</loc></url>`).join('')}</urlset>`;
  for (const name of ['type', 'quan']) {
    const out = await tidy(name, sm([NEW, OLD, `${EN}/lux-37`, `${VI}/ho-tay`, HO_TAY.ja]), async (p) => finalPath(p, m));
    const locs = [...out.matchAll(/<loc>https:\/\/propertyplus\.com\.vn([^<]*)/g)].map((x) => x[1]);
    assert.deepEqual(locs, [NEW, `${EN}/luxury-apartment`, `${VI}/ho-tay`, HO_TAY.ja], name);
  }
});
