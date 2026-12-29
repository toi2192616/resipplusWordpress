// Tieu de, H1, mo ta trang chu nha va trang dich vu 1 (23/12/2026): trang chu nha noi ve quan ly can ho cho thue, trang dich vu 1 noi ve khach thue.
// Ten ngan van dung o duong dan, thanh tab, menu, JSON-LD; URL khong doi. Chay: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.fetch = async (u) => new Response(JSON.stringify({ result: /ServiceType/.test(String(u)) ? [] : {} }), { status: 200, headers: { 'Content-Type': 'application/json' } });
const service = (await import('../src/pages/service.mjs')).default;
const { svcHref, svcDesc, svcMenu, ownerPage, SERVICES, OWNERS } = await import('../src/svc-data.mjs');

const un = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const read = async (lang, kind, n) => {
  const { html } = await service({ lang, params: { kind, seg: svcHref(lang, kind, n).split('/').pop() } });
  const one = (re) => { const m = [...html.matchAll(re)]; assert.equal(m.length, 1, `${lang} ${kind}-${n} ${re}: ${m.length}`); return un(m[0][1]); };
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat()).flatMap((x) => x['@graph'] || [x]);
  return { html, title: one(/<title>([^<]*)<\/title>/g), h1: one(/<h1[^>]*>((?:[^<]|<wbr>)*)<\/h1>/g).replaceAll('<wbr>', '').replaceAll('\u00a0', ' '), desc: one(/<meta name="description" content="([^"]*)"/g), canonical: one(/<link rel="canonical" href="([^"]*)"/g),
    svc: ld.find((x) => x['@type'] === 'Service'), crumbs: ld.find((x) => x['@type'] === 'BreadcrumbList') };
};

const WANT = {
  'owner vi': ['/vi/owner/loi-ich-chu-nha', ownerPage('vi').title, ownerPage('vi').h1.replaceAll('/', ''), 'Quản lý căn hộ cho chủ nhà'],
  'owner en': ['/en/owner/owner-benefit', ownerPage('en').title, ownerPage('en').h1.replaceAll('/', ''), 'Property Management'],
  'owner ja': ['/ja/owner/owner-benefit', ownerPage('ja').title, ownerPage('ja').h1.replaceAll('/', ''), '賃貸管理'],
  'service vi': ['/vi/service/dich-vu-quan-ly-cua-property-plus-1', 'Hỗ trợ khách thuê: hotline 24/7, thủ tục, hóa đơn | Property Plus', 'Chăm sóc khách thuê, từ thủ tục đến hóa đơn', 'Dịch vụ Quản lý của Property Plus'],
  'service en': [null, 'Tenant Support: 24/7 Hotline, Paperwork and Bills | Property Plus', 'Support for tenants, from paperwork to bills', 'The management of Property Plus'],
  'service ja': [null, 'ご入居者様サポート｜24時間ホットライン・手続き・お支払い | Property Plus', 'ご入居者様へのサポート', 'プロパティプラスのマネジメントサービス'],
};
for (const [k, [url, title, h1, short]] of Object.entries(WANT)) {
  const [kind, lang] = k.split(' ');
  test(`${k}: tieu de, H1 moi; ten ngan o duong dan, tab, JSON-LD; URL giu nguyen`, async () => {
    const r = await read(lang, kind, 1);
    assert.equal(r.title, title); assert.equal(r.h1, h1); assert.equal(r.desc, svcDesc(lang, kind, 1));
    if (url) assert.equal(svcHref(lang, kind, 1), url);
    assert.ok(r.canonical.endsWith(svcHref(lang, kind, 1)));
    assert.equal(svcMenu(lang, kind)[0].label, short);
    assert.equal(r.crumbs.itemListElement.at(-1).name, short); assert.equal(r.svc.name, short); assert.equal(r.svc.description, r.desc);
    assert.deepEqual(r.svc.areaServed, { '@type': 'City', name: 'Hà Nội' });
    assert.equal(r.svc.serviceType, kind === 'owner' ? 'Property management' : 'Apartment services for tenants');
  });
}

test('mo ta chu nha: noi ro Ha Noi, khong qua dai', () => {
  for (const [l, re, max] of [['vi', /Hà Nội/, 160], ['en', /Hanoi/, 160], ['ja', /ハノイ/, 90]]) { const d = svcDesc(l, 'owner', 1); assert.match(d, re); assert.ok(d.length <= max, `${l} ${d.length}`); }
});

test('tieng Nhat: H1 chi xuong dong giua cac cum tu, khong ngat giua chu', async () => {
  assert.ok((await read('ja', 'owner', 1)).html.includes(`<h1 class="phead__h1 phead__h1--cum">${ownerPage('ja').h1.replaceAll('/', '<wbr>')}</h1>`)); assert.ok(ownerPage('ja').h1.split('/').every((x) => x && [...x].length <= 10));
  for (const l of ['vi', 'en']) assert.doesNotMatch((await read(l, 'owner', 1)).html, /phead__h1--cum/);
});

test('cac trang con lai: H1 = ten ngan, tieu de = ten ngan + Property Plus', async () => {
  for (const lang of ['vi', 'en', 'ja']) for (const [kind, list] of [['service', SERVICES], ['owner', OWNERS]]) for (const { n } of list.slice(1)) {
    const r = await read(lang, kind, n), short = svcMenu(lang, kind)[n - 1].label;
    assert.equal(r.h1, short); assert.equal(r.title, /property/i.test(short) ? short : `${short} | Property Plus`);
  }
});
