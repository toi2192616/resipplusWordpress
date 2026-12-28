// Tat / bat lai web that dung luc Admin hong (23/12/2026): Admin tot -> mo trang -> tat web -> Admin hong -> bat web -> trang van du tieu de, bai
// viet, menu tu ban luu tren dia. Chay: node --test   (server.mjs chay tren ban chep o thu muc tam, chi goi 127.0.0.1)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const H = 'https://propertyplus.com.vn', TEXT = 'Bai viet dai cua trang nay. '.repeat(30);
// Ma toa 39xx: khong co trong data/building-directory.json (ma co trong do thi ban Viet theo dia chi cua danh ba, viec 69).
const toa = (l, i) => (l === 'vi' ? `/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa-${i}` : `/${l}/rental-apartment/ha-noi/ba-dinh-district/toa-${i}`);
let mode = 'ok', gen = 1, site = null; const gone = new Set();
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), id = Number(u.searchParams.get('id')), l = (/^\/(vi|en|ja)\//.exec(u.pathname) || [])[1] || '';
  const J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
  const to = (code, where) => { s.writeHead(code, { Location: where }); s.end(); };
  if (mode === 'treo') return;
  if (mode === '500') { s.writeHead(500); s.end('loi'); return; }
  if (mode === 'login' || gone.has(id)) return to(302, '/admin/Login/Index');
  if (mode === 'error') return to(301, '/Error');
  if (/sitemap/.test(u.pathname)) { s.writeHead(200, { 'Content-Type': 'text/xml' }); s.end(`<urlset>${[3911, 3912, 3913, 3914].flatMap((i) => ['vi', 'en', 'ja'].map((x) => `<url><loc>${H}${toa(x, i)}</loc></url>`)).join('')}</urlset>`); return; }
  const ds = (t, more) => ({ id: 1, title: `${t} ${l} doi ${gen}`, metaTitle: `${t} ${l} doi ${gen}`, subTitle: t, content: `<h2>Muc</h2><p>${TEXT}</p>`, ...more });
  if (/GetLogUrlSite/.test(u.pathname)) return J({ result: [{ id: 1, isActive: true, alias: '/vi/duong-cu', aliasRedirect: '/vi/blogs' }] });
  if (/HeaderInvokeAsync/.test(u.pathname)) return J({ result: { dataLists: [{ id: 1, alias: 'quan-a', subTitle: `Quan menu doi ${gen}`, title: 'Quan A' }], user: { fullName: 'Rieng Tu' } } });
  if (/FooterInvokeAsync/.test(u.pathname)) return J({ result: { company: { phone: '024 0000 0000' }, dataLists: [{ id: 1 }], listUser: [] } });
  if (/Project\/_Project/.test(u.pathname)) return J({ result: { projectId: id, address: 'Ha Noi' } });
  if (/Project\/Detail/.test(u.pathname)) return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}`, lat: 21, lng: 105 }, dataSelected: ds('Toa nha') } });
  if (/Blogs\/GetDetail/.test(u.pathname)) return J({ result: { data: { ...ds('Bai blog'), id, alias: 'bai', aliasVi: 'bai', aliasEn: 'bai', aliasJa: 'bai' } } });
  if (/Reference\/GetIndex$/.test(u.pathname)) return J({ result: { dataSelected: ds('Khu vuc', { loai: '1', aliasVi: 'quan-a', aliasEn: 'quan-a', aliasJa: 'quan-a' }), filter: {} } });
  if (/GetIndexProvince/.test(u.pathname)) return J({ result: { dataSelected: ds('Ha Noi') } });
  if (/Home\/GetIndex/.test(u.pathname)) return J({ result: { dataLists: [{ id: 1 }] } });
  if (/_GetDetail/.test(u.pathname)) return J({ result: { apartmentDetail: { apartmentId: id, projectId: 3911, projectName: 'Toa 3911', apartmentType: 1, status: 1, webStatus: 1, price: 1000, alasUrlBaseVi: `/ha-noi/quan-ba-dinh/toa/${id}` } } });
  return J({ result: {} });
};
const PAGES = ['vi', 'en', 'ja'].flatMap((l) => { const root = l === 'vi' ? '/vi/cho-thue-can-ho' : `/${l}/rental-apartment`; return [[`${root}/ha-noi`, 'Ha Noi', l], [`${root}/ha-noi/quan-a`, 'Khu vuc', l], [toa(l, 3911), 'Toa nha', l], [`/${l}/blog/bai-5`, 'Bai blog', l]]; });
const check = async (g) => {
  for (const [p, t, l] of PAGES) {
    const r = await site.get(p), title = (/<title>([^<]*)/.exec(r.body) || [])[1] || '';
    assert.equal(r.status, 200, p); assert.ok(title.includes(`${t} ${l} doi ${g}`), `${p}: tieu de "${title}"`);
    assert.ok(r.body.includes(TEXT.trim().slice(0, 200)), `${p}: mat bai viet`); assert.ok(r.body.includes(`Quan menu doi ${g}`), `${p}: mat menu`);
  }
};
const copies = () => fs.readdirSync(path.join(site.data, 'api-copy')).filter((f) => f.endsWith('.gz')).length;
const writeIndex = () => {
  const it = { id: 501, pid: 99, order: 0, project: 'Toa 99', dslug: 'ba-dinh-district', price: 1000, beds: 1, type: 1, lat: 21, lng: 105, href: 'rental-apartment/ha-noi/ba-dinh-district/toa-99/501' };
  const sm = (l) => Object.fromEntries([3911, 3912, 3913, 3914].map((i) => [i, toa(l, i).slice(l.length + 2)]));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: 1, items: [it], viFallback: {}, jaPath: { 1: 'x' }, smPath: { vi: sm('vi'), en: sm('en'), ja: sm('ja') } }));
};
// tat web khi moi thu da ghi xong
const flush = async () => { do await new Promise((r) => setTimeout(r, 30)); while ((await site.health()).diskCopies.pending); };

before(async () => { site = await testSite(admin, { PP_COPY_WAIT_MS: '20', PP_API_DISK_MS: '700', PP_EARLY_HOURS: '0', PP_EARLY_UNIT_HOURS: '0' }); writeIndex(); await site.start(); });
after(() => site?.close());

test('Admin tot: mo trang ba ngon ngu -> ghi ban luu, khong dung ban luu, khong co thong tin nguoi dung', async () => {
  await check(1); await site.get('/vi'); await site.get(toa('vi', 3912)); await site.get('/vi/cho-thue-can-ho/ha-noi/quan-ba-dinh/toa/777'); await flush();
  const h = (await site.health()).diskCopies; assert.ok(h.files >= 18, `${h.files}`); assert.equal(h.used, 0); assert.equal(h.error, null);
});

for (const m of ['login', '500', 'error', 'treo']) {
  test(`tat web, Admin hong (${m}), bat web: trang van du tieu de, bai viet, menu; URL cu van 301; trang chua luu -> 503`, async () => {
    await site.stop(); const n = copies(); mode = m; gen = 2; writeIndex(); await site.start();
    try {
      const t = performance.now(); await check(1);
      assert.ok(performance.now() - t < 12_000, `${Math.round(performance.now() - t)} ms`);
      const old = await site.get('/vi/duong-cu'); assert.equal(old.status, 301); assert.match(old.h.get('location'), /\/vi\/blogs$/);
      if (m !== 'treo') { const r = await site.get(toa('vi', 3913)); assert.equal(r.status, 503); assert.ok(r.h.get('retry-after')); } // treo: trang chua luu cho het gio (nhu cu)
      const h = await site.health(); assert.ok(h.diskCopies.used >= 12); assert.deepEqual(h.provinceTitle.default, []); assert.ok(copies() >= n, 'khong mat ban nao');
    } finally { site.api.closeAllConnections(); mode = 'ok'; gen = 1; } // ve nhu cu cho lan sau
  });
}

test('Admin khoe lai: noi dung moi, khong phai khoi dong lai web', async () => {
  gen = 3; await site.jump(3 * 3600_000); for (let i = 0; i < 100 && (await site.health()).api.inflight; i++) await new Promise((r) => setTimeout(r, 20));
  for (let i = 0; ; i++) { // luot dau co the con la ban cu trong luc lay ban moi; menu.mjs giu menu 60 giay
    for (const [p] of PAGES) await site.get(p);
    try { await check(3); break; } catch (e) { if (i === 5) throw e; }
    await site.jump(61_000); await new Promise((r) => setTimeout(r, 50));
  }
});

test('trang bi go luc Admin khoe -> 404 ngay; tat bat lai luc Admin hong van khong song lai', async () => {
  await flush(); gone.add(3912); await site.jump(3 * 3600_000);
  assert.equal((await site.get(toa('vi', 3912))).status, 404); await site.get(toa('vi', 3914)); await flush();
  await site.stop(); mode = 'login'; writeIndex(); await site.start();
  assert.equal((await site.get(toa('vi', 3914))).status, 200); assert.equal((await site.get(toa('vi', 3912))).status, 503);
});
