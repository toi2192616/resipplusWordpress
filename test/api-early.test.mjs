// Tra ban luu ngay, hoi Admin o nen (src/api-early.mjs + api.mjs, viec 44, 25/12/2026). Chay: node --test   (fetch gia lap, thu muc tam rieng)
import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'resi-early-'));
Object.assign(process.env, { PP_COPY_DIR: DIR, PP_COPY_WAIT_MS: '0', PP_API_WAIT_MS: '2000', PP_API_REST_MS: '60000', PP_API_DISK_MS: '5000', PP_EARLY_HOURS: '', PP_EARLY_UNIT_HOURS: '' });
const { copyStats, copyTime } = await import('../src/disk-copy.mjs');
const { apiState } = await import('../src/api-health.mjs');
const { earlyStats, setUnitOf } = await import('../src/api-early.mjs');
after(() => fs.rmSync(DIR, { recursive: true, force: true }));
const warn = console.warn; console.warn = () => {}; process.on('exit', () => { console.warn = warn; });
const lost = []; process.on('unhandledRejection', (e) => lost.push(e));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { do await sleep(4); while (copyStats().pending || apiState().inflight); };

let nth = 0; const restart = () => import(`../src/api.mjs?e${++nth}`); // bo nho trong, nhu web vua khoi dong lai
const real = Date.now.bind(Date); let skew = 0; Date.now = () => real() + skew;
const later = (h) => { skew += h * 3600_000; };
// 27/12/2026: khong do mili giay nua (may ban la truot oan). Giu cau tra loi cua Admin gia lai roi xem trang co ra khong.
let gate = null, open = () => {};
const hold = () => { gate = new Promise((r) => { open = () => { gate = null; r(); }; }); };
const until = async (ok, ms = 10_000) => { for (const t = performance.now(); !ok() && performance.now() - t < ms;) await sleep(2); return ok(); };
/** Phai xong trong luc Admin chua tra loi gi. Luot co doi thi chi ra sau moc cho (2 giay), va trang thai doi sang 'slow'. */
const now = async (f, m = '') => {
  hold(); let done = false; const was = apiState().state, p = f().finally(() => { done = true; });
  try { assert.ok(await until(() => done), `${m} phai tra ngay, khong doi Admin`); assert.equal(apiState().state, was, `${m} da doi Admin toi het moc cho`); } finally { open(); }
  return p;
};
/** Admin da duoc hoi ma chua tra loi: chua duoc xong. */
const waits = async (f, m = '') => {
  hold(); let done = false; const n = calls.length, p = f().finally(() => { done = true; });
  try { await until(() => done || calls.length > n); await sleep(15); assert.ok(!done, `${m} phai doi Admin`); } finally { open(); }
  return p;
};

let gen = 1, all = null, calls = [], busy = 0, peak = 0; const only = new Map(), extra = {}; // extra: truong rieng cua tung loai ban ghi
const J = (o) => new Response(JSON.stringify(o));
const good = (url) => {
  const u = new URL(url), id = Number(u.searchParams.get('id')), k = u.pathname.replace(/^\/(vi|en|ja)\//, ''), v = `doi ${gen}`;
  if (k === 'Project/Detail') return J({ result: { projectDetail: { projectId: id, ...extra.project }, dataSelected: { title: v } } });
  if (k === 'Project/_Project') return J({ result: { projectId: id, address: v } });
  if (k === 'Blogs/GetDetail') return J({ result: { data: { id, title: v, aliasVi: 'bai', aliasEn: 'post', ...extra.post } } });
  if (k === 'Apartment/_GetDetail') return J({ result: { apartmentDetail: { apartmentId: id, title: v, price: 1200, priceTo: 1500, ...extra.unit } } });
  if (k.startsWith('Reference/')) return J({ result: { dataSelected: { title: v, loai: 1, ...extra.area } } });
  if (k === 'Blogs/GetIndex') return J({ result: { listBlog: [{ id: 1, title: v }] } });
  return J({ result: { dataLists: [{ v }] } });
};
const st = (s, location) => () => new Response(null, { status: s, headers: location ? { location } : {} });
const LOGIN = st(302, 'https://admin.propertyplus.com.vn/admin/Login/Index');
let held = []; const hang = () => new Promise((_, rej) => { held.push(rej); });
globalThis.fetch = async (url, init) => {
  calls.push(String(url).replace(/^https?:\/\/[^/]+\//, '')); peak = Math.max(peak, ++busy);
  try { await sleep(1); await gate; for (const [k, f] of only) if (String(url).includes(k)) return await f(url, init); return await all(url, init); } finally { busy--; }
};
const title = (r) => (r?.result?.data || r?.apartmentDetail || r?.dataSelected)?.title;
let base = 100, units = new Map(), api, s0;
setUnitOf((id) => units.get(id) || null);
const since = () => { const s = earlyStats(); return Object.fromEntries(['memory', 'disk', 'asked', 'failed', 'skipped'].map((k) => [k, s[k] - s0[k]])); };
beforeEach(async () => {
  for (const rej of held) rej(new TypeError('dut')); held = []; // bai truoc truot giua chung: dung de luot treo lam ket bai sau
  only.clear(); for (const k of Object.keys(extra)) delete extra[k]; all = good; gen = 1; base += 100; later(48);
  api = await restart(); await api.getProject('vi', base); await api.getBlog('vi', base, 'bai'); await api.getReference('vi', 'ha-noi', `q${base}`); await api.getHeader('vi'); await settle();
  assert.equal(apiState().state, 'ok'); calls = []; peak = 0; units = new Map(); s0 = earlyStats();
});
const PAGES = () => [['toa', () => api.getProject('vi', base)], ['bai', () => api.getBlog('vi', base, 'bai')], ['quan', () => api.getReference('vi', 'ha-noi', `q${base}`)]];

test('mac dinh 24 gio va 6 gio', () => { const s = earlyStats(); assert.deepEqual([s.hours, s.unitHours], [24, 6]); });

test('toa nha, bai viet, trang quan: qua han thi tra ban cu ngay, hoi Admin mot lan, luot sau ra ban moi; qua 24 gio thi doi', async () => {
  for (const [name, f] of PAGES()) {
    later(23); gen++; const old = gen - 1; calls = [];
    const v0 = title(await now(f, name)); assert.notEqual(v0, `doi ${gen}`, name); await settle();
    assert.equal(calls.length, 1, name); assert.equal(title(await now(f, name)), `doi ${gen}`, name); assert.equal(calls.length, 1, `${name}: ban moi con han`);
    later(24.1); gen++; assert.equal(title(await waits(f, name)), `doi ${gen}`, `${name} qua 24 gio (doi ${old})`);
    later(-47.1);
  }
  assert.deepEqual(since(), { memory: 3, disk: 0, asked: 3, failed: 0, skipped: 0 });
});

test('can ho: tra ngay khi con trong chi muc va dung gia, toi 6 gio', async () => {
  const id = base + 1, f = () => api.getApartment('vi', id, 'ha-noi', 'q', 't');
  units.set(id, { price: 1200, priceTo: 1500 }); await f();
  later(5.9); gen = 2; assert.equal(title(await now(f)), 'doi 1'); await settle(); assert.equal(title(await now(f)), 'doi 2');
  later(6.1); gen = 3; assert.equal(title(await waits(f, 'qua 6 gio')), 'doi 3');
  for (const [why, x] of [['doi gia', { price: 1300, priceTo: 1500 }], ['doi gia den', { price: 1200, priceTo: 1600 }], ['mat gia den', { price: 1200, priceTo: 0 }], ['khong con trong chi muc', null]]) {
    later(1); gen++; if (x) units.set(id, x); else units.delete(id);
    assert.equal(title(await waits(f, why)), `doi ${gen}`, why);
  }
});

test('can ho: API chi tiet khong tra "gia den" thi so voi chi muc nhu trang can dang hien', async () => {
  extra.unit = { priceTo: undefined }; const id = base + 1, f = () => api.getApartment('vi', id, 'ha-noi', 'q', 't');
  units.set(id, { price: 1200, priceTo: 1500 }); await f(); later(1); await now(f); await settle();
});

test('"khong ton tai" khong bao gio tra som: het han thi doi, trang dang lai hien ngay luot dau', async () => {
  const id = base + 1; only.set(`Detail?id=${id}`, LOGIN);
  assert.equal(await api.getProject('vi', id), null); units.set(id, { price: 1200, priceTo: 1500 }); assert.equal(await api.getApartment('vi', id, 'ha-noi', 'q', 't'), null);
  await api.getProject('vi', base + 2); later(1); only.clear();
  assert.equal(title(await waits(() => api.getProject('vi', id))), 'doi 1'); assert.equal(title(await waits(() => api.getApartment('vi', id, 'ha-noi', 'q', 't'))), 'doi 1');
  assert.equal(since().memory, 0);
});

test('ban luu dan toi 404 / 410 / 301 thi doi, khong tra som', async () => {
  const id = base + 1, U = () => api.getApartment('vi', id, 'ha-noi', 'q', 't'); units.set(id, { price: 1200, priceTo: 1500 });
  for (const [why, kind, x, f] of [
    ['toa la biet thu', 'project', { projectResiType: 3 }, () => api.getProject('vi', id)], ['trang da go (loai 8)', 'area', { loai: '8' }, () => api.getReference('vi', 'ha-noi', `a${id}`)],
    ['alias quan khac chu hoa', 'area', { aliasVi: `C${id}` }, () => api.getReference('vi', 'ha-noi', `c${id}`)], ['chua co ban ghi quan', 'area', null, () => api.getReference('vi', 'ha-noi', `b${id}`)],
    ['can biet thu', 'unit', { apartmentType: 3 }, U], ['bai doi alias', 'post', { aliasVi: 'bai-moi' }, () => api.getBlog('vi', id, 'bai')],
    ['dong ban dich', 'post', { idParent: 7 }, () => api.getBlog('vi', id + 1, 'bai')], ['bai trong', 'post', { title: '' }, () => api.getBlog('vi', id + 2, 'bai')],
  ]) {
    if (x) extra[kind] = x; else only.set('Reference/GetIndex', () => J({ result: { dataSelected: null } }));
    await f(); delete extra[kind]; only.clear(); later(1); gen++;
    assert.equal(title(await waits(f, why)), `doi ${gen}`, why);
  }
  assert.equal(since().memory, 0);
});

test('nhieu khach cung mot trang: mot luot goi. Nhieu trang: toi da 2 luot nen cung luc, thua thi bo va dem', async () => {
  const ids = [1, 2, 3, 4, 5].map((i) => base + i); for (const i of ids) await api.getProject('vi', i);
  later(1); gen = 2; calls = []; peak = 0;
  await now(() => Promise.all([1, 2, 3, 4].map(() => api.getProject('vi', ids[0])))); assert.equal(calls.length, 1); await settle();
  await now(() => Promise.all(ids.slice(1).map((i) => api.getProject('vi', i)))); await settle();
  assert.equal(calls.length, 3); assert.equal(peak, 2); assert.deepEqual(since(), { memory: 8, disk: 0, asked: 3, failed: 0, skipped: 2 });
  for (const i of ids.slice(3)) { assert.equal(title(await now(() => api.getProject('vi', i))), 'doi 1'); await settle(); assert.equal(title(await api.getProject('vi', i)), 'doi 2'); } // bi bo -> luot xem sau hoi lai
});

test('luot nen loi: giu ban cu, tuoi khong duoc gia han', async () => {
  const f = () => api.getProject('vi', base); all = st(500);
  for (const h of [1, 11, 11]) { later(h); assert.equal(title(await now(f)), 'doi 1'); await settle(); }
  assert.equal(since().failed, 3); assert.equal(apiState().state, 'ok');
  later(1.5); assert.equal(title(await waits(f, 'qua 24 gio')), 'doi 1'); // Admin van loi: ban cu nhu truoc nay
  all = good; gen = 2; assert.equal(title(await waits(f)), 'doi 2');
});

test('Admin treo: khach khong doi; qua moc cho thi bao cham va ve luat cu; 3 dia chi khong tra loi -> nghi goi', async () => {
  for (const i of [1, 2, 3, 4]) await api.getProject('vi', base + i);
  later(1); all = hang; calls = [];
  await now(() => api.getProject('vi', base + 1)); assert.equal(apiState().state, 'ok');
  assert.ok(await until(() => apiState().state === 'slow')); const m = since().memory;
  assert.equal(title(await now(() => api.getProject('vi', base + 2))), 'doi 1'); assert.equal(since().memory, m, 'dang cham: luat cu, khong tinh la tra som');
  all = st(503); await api.getProject('vi', base + 3); await api.getProject('vi', base + 4); await api.getProject('vi', base + 5); assert.equal(apiState().state, 'down');
  calls = []; await now(() => api.getProject('vi', base + 1)); assert.equal(calls.length, 0, 'dang nghi: khong goi'); assert.equal(since().memory, m);
  for (const rej of held) rej(new TypeError('dut')); held = []; await sleep(10);
  all = good; skew += 61_000; await api.getProject('vi', base + 9); assert.equal(apiState().state, 'ok');
});

test('toa bi go: luot dau con ban cu, luot sau 404. Bao "khong ton tai" hang loat qua luot nen: tra lai ban cu, khong 404', async () => {
  const id = base + 1, f = () => api.getProject('vi', id); await f(); await settle(); later(1); only.set(`id=${id}`, LOGIN);
  assert.equal(title(await now(f)), 'doi 1'); await settle(); assert.equal(await f(), null);
  await api.getProject('vi', base + 2); await settle(); assert.equal(copyTime(`https://admin.propertyplus.com.vn/vi/Project/Detail?id=${id}`), 0, 'xoa ca ban tren dia');
  only.clear(); const ids = [3, 4, 5, 6].map((i) => base + i); for (const i of ids) await api.getProject('vi', i);
  later(1); all = LOGIN;
  for (const i of ids) { assert.equal(title(await api.getProject('vi', i)), 'doi 1'); await settle(); }
  assert.equal(apiState().state, 'refused'); for (const i of ids) assert.equal(title(await api.getProject('vi', i)), 'doi 1');
  all = good; await api.getProject('vi', ids[0]); assert.equal(apiState().state, 'ok');
});

test('web vua khoi dong lai: lay ban tren dia trong 24 gio ngay, hoi Admin o nen; cu hon thi doi', async () => {
  await api.getProjectLite('vi', base); await settle(); const used = copyStats().used;
  const all4 = () => [...PAGES(), ['dia chi toa', () => api.getProjectLite('vi', base).then((r) => ({ dataSelected: { title: r.address } }))]];
  later(20); gen = 2; api = await restart();
  for (const [name, f] of all4()) { assert.equal(title(await now(f, name)), 'doi 1', name); await settle(); assert.equal(title(await now(f, name)), 'doi 2', name); }
  assert.deepEqual(since(), { memory: 0, disk: 4, asked: 4, failed: 0, skipped: 0 }); assert.equal(copyStats().used, used, 'used chi dem luc Admin loi');
  later(24.1); gen = 3; api = await restart(); for (const [name, f] of all4()) assert.equal(title(await waits(f, name)), 'doi 3', name);
});

test('ban tren dia lay som van giu tuoi that: Admin loi thi qua 24 gio la doi', async () => {
  later(20); all = st(500); api = await restart(); const f = () => api.getProject('vi', base);
  assert.equal(title(await now(f)), 'doi 1'); await settle(); later(3); assert.equal(title(await now(f)), 'doi 1'); await settle(); later(1.5); assert.equal(title(await waits(f)), 'doi 1');
});

test('bai vua doi alias, web khoi dong lai: mo dia chi moi thi doi Admin, khong dung ban cu tren dia de 301 nguoc ve dia chi cu', async () => {
  extra.post = { aliasVi: 'bai-moi' }; gen = 2; later(1); api = await restart();
  const r = await waits(() => api.getBlog('vi', base, 'bai-moi')); assert.equal(r.result.data.aliasVi, 'bai-moi');
});

test('dia chi vua bao "khong ton tai", dang cho xac nhan: khong dung ban tren dia', async () => {
  only.set(`id=${base}`, LOGIN); later(1); await now(() => api.getProject('vi', base)); await settle(); api = await restart();
  assert.equal(await waits(() => api.getProject('vi', base)), null); assert.equal(since().disk, 0);
});

test('noi dung khong doi: tuoi ban tren dia tinh tu lan cuoi Admin tra dung ban do', async () => {
  const url = `https://admin.propertyplus.com.vn/vi/Project/Detail?id=${base}`, t0 = copyTime(url);
  later(20); await api.getProject('vi', base); await settle(); assert.ok(copyTime(url) - t0 > 19 * 3600_000);
  later(20); api = await restart(); await now(() => api.getProject('vi', base)); await settle();
});

test('loai khac va luot POST: van doi Admin. Noi goi khong co khach doi (wait) cung vay', async () => {
  const list = [['menu', () => api.getHeader('vi')], ['danh sach bai', () => api.getBlogs('vi')], ['trang tinh', () => api.getReference('vi', 'ha-noi')], ['dia chi toa', () => api.getProjectLite('vi', base)], ['POST', () => api.apiPost('vi/Project/Detail?id=5', { id: 5 })],
    ['wait', () => api.getProject('vi', base, true)], ['wait quan', () => api.getReference('vi', 'ha-noi', `q${base}`, true)], ['wait bai', () => api.getBlog('vi', base, 'bai', true)]];
  for (const [, f] of list) await f(); later(13); for (const [name, f] of list) await waits(f, name);
  await settle(); api = await restart(); for (const [name, f] of list.filter(([n]) => n !== 'dia chi toa')) await waits(f, `${name}, vua khoi dong lai`);
  assert.deepEqual([since().memory, since().disk], [0, 0]);
});

test('khong co loi nao cua luot nen bi bo sot (Node se sap)', async () => { await sleep(20); assert.deepEqual(lost, []); });
