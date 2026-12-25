// Web that + Admin gia tra loi cham 800 ms (viec 44, 25/12/2026): luot vao sau khi ban luu qua han khong phai doi Admin. Chay: node --test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const SLOW = 800, FAST = SLOW / 2; // tren may that: 3 - 40 ms; de rong vi ca bo thu chay song song
const base = (l) => (l === 'vi' ? 'cho-thue-can-ho/ha-noi/quan-ba-dinh' : 'rental-apartment/ha-noi/ba-dinh-district');
const unit = (id, pid) => ({ id, pid, order: id, project: `Toa ${pid}`, building: `Toa ${pid}`, floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 1000 + id, priceTo: 0, area: 60, beds: 1, baths: 1, type: 1,
  lat: 21.03, lng: 105.81, photo: 'https://propertyplus.com.vn/a.jpg', photoSmall: '', addr: 'So 1 pho Thu', href: `${base('en')}/toa-${pid}/${id}` });
let gen = 1, lag = 0, off = false, blogAlias = 'bai', items = [unit(101, 11), unit(102, 11), unit(103, 11)], site;
const gone = new Set();
const admin = (q, s) => {
  const u = new URL(q.url, 'http://x'), p = u.pathname, id = Number(u.searchParams.get('id')), v = `doi ${gen}`, content = `<p>${'Bai viet. '.repeat(40)}</p>`;
  const J = (o) => setTimeout(() => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); }, lag);
  if (gone.has(id)) { s.writeHead(302, { Location: '/admin/Login/Index' }); return s.end(); }
  if (/_GetApartments/.test(p)) return J({ result: { total_count: 0, listApartments: [] } }); // dung lai chi muc hong -> giu chi muc gia
  if (/_GetDetail/.test(p)) return J({ result: { apartmentDetail: { apartmentId: id, projectId: 11, projectName: 'Toa 11', title: `Can ${id}`, seoTitle: `Can ${id} ${v}`, apartmentType: 1, status: off ? 9 : 1, price: 1000 + id, bedRoomQty: 1, area: 60, lat: 21, lng: 105, photoList: [] } } });
  if (/Project\/Detail/.test(p)) return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}`, seoTitle: `Toa ${id} ${v}`, lat: 21, lng: 105 }, dataSelected: { id: 1, content } } });
  if (/_Project/.test(p)) return J({ result: { projectId: id, address: 'So 1 pho Thu' } });
  if (/Blogs\/GetDetail/.test(p)) return J({ result: { data: { id, title: `Bai ${v}`, alias: blogAlias, aliasVi: blogAlias, content } } });
  if (/Blogs\/GetIndex/.test(p)) return J({ result: { totalItem: 1, take: 16, listBlog: [{ id: 9, title: 'Bai khac', alias: 'khac' }] } });
  if (/Reference\/GetIndex$/.test(p)) return J({ result: { dataSelected: { title: `Quan ${v}`, metaTitle: `Quan ${v}`, aliasVi: 'quan-ba-dinh', content, loai: 1 }, filter: {} } });
  if (/GetLogUrlSite/.test(p)) return J({ result: [{ alias: '/vi/a', aliasRedirect: '/vi/b' }] });
  return J({ result: { dataLists: [{ alias: 'quan-ba-dinh', subTitle: 'Ba Dinh' }] } });
};
const TOA = `/vi/${base('vi')}/toa-11-11`, TOA_EN = `/en/${base('en')}/toa-11-11`, CAN = `/vi/${base('vi')}/toa-11/101`, QUAN = `/vi/${base('vi')}`, BAI = '/vi/blog/bai-5';
const seed = () => {
  fs.writeFileSync(path.join(site.data, 'building-directory.json'), JSON.stringify({ vi: [], en: [], ja: [] }));
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now() + 90 * 24 * 3600_000, total: items.length, items, jaPath: { 1: 'x' }, smPath: { vi: {}, en: {}, ja: {} }, viFallback: { 11: `${base('vi')}/toa-11/1` } }));
};
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const quiet = async () => { for (let i = 0; i < 200 && (await site.health()).api.inflight; i++) await nap(20); };
const others = async () => { const was = lag; lag = 0; for (const p of ['/vi/lien-he', '/en/contact', '/vi/blog/bai-6']) await site.get(p); await quiet(); lag = was; }; // menu, chan trang, bang chuyen huong, danh sach bai: loai khac, van doi
const fast = async (p, re) => { const r = await site.get(p); assert.equal(r.status, 200, p); assert.ok(r.s * 1000 < FAST, `${p}: ${Math.round(r.s * 1000)} ms`); assert.match(r.body, re, p); await quiet(); };
const boot = async (env) => { await site.stop(); seed(); await site.start(env); await others(); };
before(async () => { site = await testSite(admin, { PP_INDEX: '', PP_COPY_WAIT_MS: '20' }); seed(); await site.start(); for (const p of [TOA, TOA_EN, CAN, QUAN, BAI]) assert.equal((await site.get(p)).status, 200, p); await quiet(); lag = SLOW; });
after(() => site?.close());

test('ban luu qua han: toa nha, can, quan, bai viet ra ngay; luot sau vai giay ra noi dung moi', async () => {
  await site.jump(5 * 3600_000); gen = 2; await others();
  for (const p of [TOA, TOA_EN, CAN, QUAN, BAI]) await fast(p, /doi 1/);
  for (const p of [TOA, TOA_EN, CAN, QUAN, BAI]) await fast(p, /doi 2/);
  const { early, api } = await site.health(); assert.deepEqual(early, { hours: 24, unitHours: 6, memory: 5, disk: 0, asked: 5, failed: 0, skipped: 0 }); assert.equal(api.state, 'ok');
});

test('can ngung dang (khong con trong chi muc): 301 ngay luot dau; toa bi go: luot sau 404', async () => {
  items = items.filter((x) => x.id !== 101); off = true; await boot();
  const r = await site.get(CAN); assert.equal(r.status, 301); assert.ok(r.h.get('location').endsWith(TOA)); off = false;
  await quiet(); await site.get(TOA); await quiet(); await site.jump(3600_000); await others(); gone.add(11);
  await fast(TOA, /doi 2/); assert.equal((await site.get(TOA)).status, 404); gone.clear();
});

test('web khoi dong lai: lay ban tren dia trong 24 gio; bai doi alias thi dia chi moi ra ngay 200, khong 301 nguoc', async () => {
  gen = 3; blogAlias = 'bai-moi'; await boot();
  await fast(QUAN, /doi 2/); await fast(QUAN, /doi 3/);
  assert.equal((await site.get('/vi/blog/bai-moi-5')).status, 200); const r = await site.get(BAI); assert.equal(r.status, 301); assert.ok(r.h.get('location').endsWith('/vi/blog/bai-moi-5'));
  assert.equal((await site.health()).diskCopies.used, 0);
});

test('tat bang bien moi truong (0): khach doi Admin nhu ban f067ece, luot dau da la noi dung moi', async () => {
  gen = 4; await boot({ PP_EARLY_HOURS: '0', PP_EARLY_UNIT_HOURS: '0' });
  for (const [p, re] of [[QUAN, /doi 4/], [`/vi/${base('vi')}/toa-11/102`, /doi 4/]]) { const r = await site.get(p); assert.equal(r.status, 200, p); assert.ok(r.s * 1000 > SLOW - 50, p); assert.match(r.body, re, p); }
  await site.jump(3600_000); gen = 5; await others(); const r = await site.get(QUAN); assert.ok(r.s * 1000 > SLOW - 50); assert.match(r.body, /doi 5/);
  const { early } = await site.health(); assert.deepEqual([early.hours, early.unitHours, early.memory, early.disk], [0, 0, 0, 0]);
});
