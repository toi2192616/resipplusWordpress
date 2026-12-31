// Viec 74 (28/12/2026): trang khu vuc dang noindex (Admin tat o Index, bai tin noi bo, trang quan chua gan quan va chua co bai) khong nam trong sitemap_quan /
// sitemap_type. Chua biet thi chi giu trang chac la quan / loai can / khu vuc (viec 87); Admin loi hoac tra thieu thi khong ghi nham trang that. Web that ben canh Admin gia. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', V = '/vi/cho-thue-can-ho/ha-noi/', E = '/en/rental-apartment/ha-noi/', J = '/ja/rental-apartment/ha-noi/';
const TEXT = `<p>${'Bai viet dai cua trang nay. '.repeat(20)}</p>`, LB = { loai: '1', content: TEXT, f: { district: 'Long Biên' } };
const RIVER = `${E}Vinhomes-Riverside--luxury-villas-and-apartments-in-Long-Bien`;
// duong dan -> ban ghi Admin; null = 302 (khong ton tai), 'loi' = 500
const P = {
  [`${V}quan-long-bien`]: LB, [`${E}long-bien-district`]: LB, [`${J}long-bien-district`]: LB,
  [RIVER]: { id: 102, loai: '4', idApi: 77, isIndex: false, content: TEXT, f: { project_id: 77 } },
  [`${V}tin-noi-bo`]: { loai: '91', content: '<p>ngan</p>', f: {} },
  [`${V}quan-ha-dong`]: { loai: '1', content: '', f: { district: null } },
  [`${V}quan-co-bai`]: { loai: '1', content: TEXT, f: {} },
  [`${V}quan-rong`]: { id: 0, loai: null, isIndex: false, content: null, f: null }, // Admin tra ban ghi mac dinh
  [`${V}quan-thieu`]: { loai: '1', content: '', f: null },                          // co ma nhung thieu ca bo loc lan bai
  [`${V}quan-loi`]: 'loi',
  [`${V}da-go`]: null,
};
const HIDDEN = [RIVER, `${V}tin-noi-bo`, `${V}quan-ha-dong`], ALL = Object.keys(P), SHOWN = ALL.filter((p) => !HIDDEN.includes(p));
// Lan dau chua biet gi: chi nhung dia chi dang trang quan.
const FIRST = ALL.filter((p) => ![RIVER, `${V}tin-noi-bo`, `${V}da-go`].includes(p));
let asked = [], broken = '', site;
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), O = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (/sitemap_(quan|type)/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); return s.end(`<urlset>${ALL.map((p) => `<url><loc>${H}${p}</loc></url>`).join('')}</urlset>`); }
  if (/Reference\/GetIndex$/.test(u.pathname)) {
    const l = u.pathname.split('/')[1], a = u.searchParams.get('alias'), key = `${{ vi: V, en: E, ja: J }[l]}${a}`, p = P[key];
    asked.push(key);
    if (broken === '500' || p === 'loi') { s.writeHead(500); return s.end('loi'); }
    if (broken === 'rong') return O({ result: { dataSelected: { id: 0, isIndex: false }, filter: null } });
    if (broken === 'khong') return O({ result: { dataSelected: null, filter: null } });
    if (!p) { s.writeHead(302, { Location: '/admin/Login/Index' }); return s.end(); }
    const { f, ...d } = p;
    return O({ result: { dataSelected: { id: 5, title: 'Tieu de', metaTitle: 'Tieu de', subTitle: 'Khu vuc', isIndex: true, alias: a, aliasVi: a, aliasEn: a, aliasJa: a, ...d }, filter: f } });
  }
  return O({ result: /GetLogUrlSite/.test(u.pathname) ? [{ alias: '/vi/cu', aliasRedirect: '/vi/moi' }] : {} });
};
const seed = () => {
  const items = [{ id: 7701, pid: 77, order: 1, project: 'Vinhomes Riverside', building: '', floor: '3', dslug: 'long-bien-district', dname: 'Long Biên District', price: 900, priceTo: 0, area: 55, beds: 1, baths: 1, type: 1, lat: 21.04, lng: 105.9, photo: '', photoSmall: '',
    addr: '', href: 'rental-apartment/ha-noi/long-bien-district/vinhomes-riverside/7701' }];
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 1, items, viFallback: {}, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
};
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' }); seed(); await site.start(); });
after(() => site?.close());
const inMap = async (n) => { const r = await site.get(`/sitemaps/sitemap_${n}.xml`); assert.equal(r.status, 200); return [...r.body.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => decodeURIComponent(m[1].slice(H.length))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async (n, want) => { let got; for (let i = 0; i < 60; i++) { got = await inMap(n); if (got.join() === want.join()) break; await wait(50); } return got; };
const robots = async (p) => { const r = await site.get(p); return r.status === 200 ? /name="robots" content="([^",]*)/.exec(r.body)[1] : r.status; };

test('lan dau chua biet gi: chi trang dang quan; hoi xong thi chi bo cac trang noindex, ca hai tep; khong hoi Admin them lan nao', async () => {
  assert.deepEqual(await inMap('quan'), FIRST);
  assert.deepEqual(await settle('quan', SHOWN), SHOWN);
  assert.deepEqual(await inMap('type'), SHOWN);
  await wait(200); await inMap('quan'); await wait(200);
  const times = (p) => asked.filter((x) => x === p).length;
  for (const p of ALL.filter((x) => P[x] !== 'loi')) assert.equal(times(p), 1, p); // moi trang mot lan nhu truoc viec 74
});
test('trang nao bo khoi sitemap thi dung la noindex, trang con lai la index', async () => {
  for (const p of HIDDEN) assert.equal(await robots(p), 'noindex', p);
  for (const p of [`${V}quan-long-bien`, `${E}long-bien-district`, `${J}long-bien-district`, `${V}quan-co-bai`]) assert.equal(await robots(p), 'index', p);
});
test('Admin loi, tra ban ghi rong, khong co ban ghi: khach mo trang luc do cung khong lam doi sitemap', async () => {
  for (const b of ['500', 'rong', 'khong']) {
    broken = b; await site.jump(31 * 60_000);
    for (const p of [`${V}quan-long-bien`, `${E}long-bien-district`, RIVER]) { await site.get(p); await wait(100); await site.get(p); }
    assert.deepEqual(await inMap('quan'), SHOWN, b); assert.deepEqual(await inMap('type'), SHOWN, b);
  }
  broken = '';
});
test('Admin bat lai o Index: khach mo trang thi dia chi vao lai sitemap; tat them trang khac thi trang do ra', async () => {
  P[RIVER].isIndex = true; P[RIVER].f = {}; P[RIVER].idApi = 0; P[`${V}quan-co-bai`] = { ...P[`${V}quan-co-bai`], isIndex: false };
  await site.jump(31 * 60_000);
  for (let i = 0; i < 2; i++) { for (const p of [RIVER, `${V}quan-co-bai`]) await site.get(p); await wait(150); }
  const want = ALL.filter((p) => ![`${V}tin-noi-bo`, `${V}quan-ha-dong`, `${V}quan-co-bai`].includes(p));
  assert.deepEqual(await inMap('quan'), want); assert.deepEqual(await inMap('type'), want);
});
