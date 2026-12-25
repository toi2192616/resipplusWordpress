// Ban luu tren dia (src/disk-copy.mjs + api.mjs, 23/12/2026). Chay: node --test   (fetch gia lap, thu muc tam rieng)
import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'resi-copy-'));
Object.assign(process.env, { PP_COPY_DIR: DIR, PP_COPY_WAIT_MS: '0', PP_API_WAIT_MS: '40', PP_API_REST_MS: '200', PP_API_DISK_MS: '150' });
process.env.PP_EARLY_HOURS = '0'; process.env.PP_EARLY_UNIT_HOURS = '0'; // luat doi Admin (nhu ban f067ece); tra ban luu ngay: api-early.test.mjs
const { copyStats, hasCopy } = await import('../src/disk-copy.mjs');
const { apiState } = await import('../src/api-health.mjs');
after(() => fs.rmSync(DIR, { recursive: true, force: true }));
const warn = console.warn; console.warn = () => {}; process.on('exit', () => { console.warn = warn; });
const lost = []; process.on('unhandledRejection', (e) => lost.push(e));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const files = () => { try { return fs.readdirSync(DIR).filter((f) => f.endsWith('.gz')); } catch { return []; } };
const texts = () => files().map((f) => zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))).toString());
const idle = async (m) => { do await sleep(4); while (m.copyStats()?.pending); }; // ghi / xoa tren dia da xong
const settle = () => idle({ copyStats });

// Moi ban api.mjs?n = mot bo nho trong (nhu web vua khoi dong lai); thu muc tren dia va bo kiem loi Admin dung chung.
let nth = 0; const restart = () => import(`../src/api.mjs?${++nth}`);
const real = Date.now.bind(Date); let skew = 0; Date.now = () => real() + skew;
let gen = 1, all = null; const only = new Map(); let calls = [];
const J = (o) => new Response(JSON.stringify(o));
const good = (url) => { // tra loi dung dang API that
  const u = new URL(url), id = Number(u.searchParams.get('id')), k = u.pathname.replace(/^\/(vi|en|ja)\//, ''), ds = { title: `doi ${gen}`, content: 'x' };
  if (k === 'Project/Detail') return J({ result: { projectDetail: { projectId: id, projectName: `Toa ${id}` }, dataSelected: ds } });
  if (k === 'Project/_Project') return J({ result: { projectId: id, address: `doi ${gen}` } });
  if (k === 'Blogs/GetDetail') return J({ result: { data: { id, title: `doi ${gen}` } } });
  if (k.startsWith('Reference/')) return J({ result: { dataSelected: ds } });
  if (k === 'Home/HeaderInvokeAsync') return J({ result: { dataLists: [{ alias: `doi-${gen}` }], user: { fullName: 'Nguoi Dung Rieng', email: 'rieng@example.com' } } });
  if (k.startsWith('Home/')) return J({ result: k.includes('GetLogUrlSite') || u.pathname.includes('GetLogUrlSite') ? [{ alias: '/vi/a', aliasRedirect: `/vi/doi-${gen}` }] : { dataLists: [{ v: gen }] } });
  if (u.pathname.endsWith('GetLogUrlSite')) return J({ result: [{ alias: '/vi/a', aliasRedirect: `/vi/doi-${gen}` }] });
  if (k === 'Apartment/_GetDetail') return J({ result: { apartmentDetail: { apartmentId: id, title: 'chi tiet can' } } });
  if (k === 'Blogs/GetIndex') return J({ result: { listBlog: [{ id: 1 }], ...(u.searchParams.get('page') === '1' && !u.searchParams.get('catalogid') ? {} : { khac: 'khong luu' }) } });
  return J({ result: { listBlog: [{ id: 1 }], khac: 'khong luu' } });
};
const st = (s, location) => () => new Response(null, { status: s, headers: location ? { location } : {} });
const LOGIN = st(302, 'https://admin.propertyplus.com.vn/admin/Login/Index'), ERR = st(301, 'https://admin.propertyplus.com.vn/Error');
let held = []; const hang = (url, init) => new Promise((_, rej) => { held.push(rej); init.signal.addEventListener('abort', () => rej(init.signal.reason)); });
globalThis.fetch = async (url, init) => { calls.push(String(url)); for (const [k, f] of only) if (String(url).includes(k)) return f(url, init); return all(url, init); };
let base = 100;
beforeEach(async () => { // Admin khoe; moi loai API da tra 200 -> khong con dia chi nao dang nghi ngo
  only.clear(); all = good; base += 100; skew += 1000; const a = await restart();
  await a.getProject('vi', base); await a.getBlog('vi', base, 'x'); await a.getReference('vi', 'ha-noi', `q${base}`); await a.getHeader('vi'); await a.getFooter('vi'); await a.getRedirectMap(); await settle();
  assert.equal(apiState().state, 'ok'); calls = []; gen = 1;
});

test('luu dung cac loai trang quan trong, du ba ngon ngu; khong luu chi tiet can, danh sach, POST, dia chi rac', async () => {
  const a = await restart(), n0 = files().length;
  for (const l of ['vi', 'en', 'ja']) {
    await a.getHome(l); await a.getHeader(l); await a.getFooter(l); await a.getReference(l, 'ha-noi'); await a.getReference(l, 'ha-noi', 'can-ho-cao-cap');
    await a.getProject(l, base + 1); await a.getProjectLite(l, base + 1); await a.getBlog(l, base + 1, 'bai'); await a.getBlogs(l);
  }
  await settle(); assert.equal(files().length - n0, 27 - 2); // menu + chan trang ban vi da co tu truoc
  const n1 = files().length;
  await a.getApartment('vi', base + 1, 'ha-noi', 'x', 'y'); await a.getBlogs('vi', '', 2); await a.getBlogs('vi', '3'); await a.getAllDistrict('vi'); await a.apiPost('vi/Project/Detail?id=5', { id: 5 });
  await a.getReference('vi', 'tinh-khac'); await a.getReference('vi', 'tinh-khac', 'quan-a');
  await a.getBlog('vi', base + 1, 'alias-rac'); await a.getReference('vi', 'ha-noi', 'Can-Ho-Cao-Cap'); // cung trang: chung mot tep
  await settle(); assert.equal(files().length, n1);
  assert.ok(!texts().some((t) => /chi tiet can|khong luu/.test(t)));
});

test('khong ghi thong tin nguoi dung ra dia; trang van nhan du', async () => {
  const a = await restart(), h = await a.getHeader('en'); await settle();
  assert.equal(h.user.fullName, 'Nguoi Dung Rieng');
  assert.ok(texts().some((t) => t.includes('dataLists'))); assert.ok(!texts().some((t) => /Nguoi Dung Rieng|rieng@example/.test(t)));
});

test('Admin khoe: luon lay du lieu moi, khong bao gio dung ban tren dia (ke ca Admin hoi cham)', async () => {
  const used = copyStats().used; await (await restart()).getProject('vi', base + 1); await settle(); gen = 2;
  assert.equal((await (await restart()).getProject('vi', base + 1)).dataSelected.title, 'doi 2');
  gen = 3; all = async (u) => { await sleep(90); return good(u); }; // qua moc 40 ms cua ban luu trong bo nho, chua toi moc 150 ms cua ban tren dia
  assert.equal((await (await restart()).getProject('vi', base + 1)).dataSelected.title, 'doi 3');
  assert.equal(copyStats().used, used);
});

for (const [name, f] of [['HTTP 500', st(500)], ['HTTP 503', st(503)], ['/Error', ERR], ['dut ket noi', () => Promise.reject(new TypeError('fetch failed'))], ['treo', hang]]) {
  test(`web vua khoi dong lai, Admin loi (${name}): lay ban tren dia; chua co ban -> undefined; het loi -> du lieu moi ngay`, async () => {
    let a = await restart(); await a.getProject('en', base + 1); await a.getReference('en', 'ha-noi'); await a.getBlog('en', base + 1, 'bai'); await settle();
    const used = copyStats().used; gen = 2; all = f; a = await restart();
    const t = performance.now();
    assert.equal((await a.getProject('en', base + 1)).dataSelected.title, 'doi 1');
    assert.equal((await a.getReference('en', 'ha-noi')).dataSelected.title, 'doi 1'); // trang tinh: khong con 200 voi tieu de mac dinh
    assert.equal((await a.getBlog('en', base + 1, 'bai')).result.data.title, 'doi 1');
    assert.ok(performance.now() - t < 1500); assert.equal(copyStats().used, used + 3);
    if (name !== 'treo') assert.equal(await a.getProject('en', base + 2), undefined);
    all = good; for (const r of held) r(new TypeError('dut')); held = []; skew += 60_000; await sleep(30);
    let v; for (let i = 0; i < 20 && v !== 'doi 2'; i++) { v = (await a.getProject('en', base + 1)).dataSelected.title; await sleep(20); }
    assert.equal(v, 'doi 2'); skew += 60_000; await a.getHeader('ja');
  });
}

test('trang tinh /Error ma khong co ban tren dia: van null (200 voi tieu de mac dinh)', async () => {
  for (const f of files()) fs.unlinkSync(path.join(DIR, f));
  only.set('GetIndexProvince', ERR); assert.equal(await (await restart()).getReference('ja', 'ha-noi'), null);
});

test('mot trang bi go: 404 ngay tu lan dau, khong lay ban tren dia trong luc cho xac nhan; xac nhan xong thi xoa tep, khong song lai', async () => {
  let a = await restart(); await a.getProject('vi', base + 1); await settle(); const n = files().length, used = copyStats().used;
  const url = `https://admin.propertyplus.com.vn/vi/Project/Detail?id=${base + 1}`;
  only.set(`id=${base + 1}`, LOGIN); a = await restart();
  assert.equal(await a.getProject('vi', base + 1), null, 'lan dau'); assert.ok(hasCopy(url), 'chua xoa: chua biet la go hay loi hang loat');
  only.set(`id=${base + 1}`, st(500)); assert.equal(await (await restart()).getProject('vi', base + 1), undefined, 'dang cho xac nhan: khong dung ban tren dia');
  only.set(`id=${base + 1}`, LOGIN);
  await a.getProject('vi', base + 2); await settle(); // toa khac tra 200 -> la bi go that
  assert.equal(hasCopy(url), false); assert.equal(files().length, n); // -1 toa bi go, +1 toa vua mo
  all = st(500); only.clear(); assert.equal(await (await restart()).getProject('vi', base + 1), undefined);
  assert.equal(copyStats().used, used);
});

test('API tra 404, hoac 200 nhung khong co ban ghi: cung xoa ban tren dia', async () => {
  const a = await restart(); await a.getProject('vi', base + 1); await a.getBlog('vi', base + 1, 'x'); await settle();
  only.set(`Project/Detail?id=${base + 1}`, st(404)); only.set(`Blogs/GetDetail?id=${base + 1}`, () => J({ result: { data: null } }));
  const b = await restart(); assert.equal(await b.getProject('vi', base + 1), null); await b.getBlog('vi', base + 1, 'x'); await b.getProject('vi', base + 3); await settle();
  assert.equal(hasCopy(`https://admin.propertyplus.com.vn/vi/Project/Detail?id=${base + 1}`), false);
  assert.equal(hasCopy(`https://admin.propertyplus.com.vn/vi/Blogs/GetDetail?id=${base + 1}`), false);
});

test('tu choi hang loat ngay sau khi khoi dong lai: khong mat ban nao tren dia, ca hai dia chi dau cung duoc tra lai', async () => {
  let a = await restart(); for (const i of [1, 2, 3, 4]) await a.getProject('vi', base + i); await settle(); const n = files().length;
  all = LOGIN; a = await restart();
  assert.equal(await a.getProject('vi', base + 1), null); assert.equal(await a.getProject('vi', base + 2), null);
  for (const i of [3, 4, 1, 2]) assert.equal((await a.getProject('vi', base + i))?.dataSelected.title, 'doi 1', `toa ${i}`);
  assert.equal(apiState().state, 'refused'); await settle(); assert.equal(files().length, n);
  assert.equal(await a.getProject('vi', base + 9), undefined);
  all = good; gen = 2; assert.equal((await a.getProject('vi', base + 1)).dataSelected.title, 'doi 2'); await settle(); assert.ok(files().length >= n);
});

test('menu / trang chu tra 200 rong (Admin loi nua chung): giu ban tot tren dia', async () => {
  const a = await restart(); await a.getHome('vi'); await a.getReference('vi', 'ha-noi'); await settle(); const n = files().length;
  all = (u) => (/Home\/GetIndex|GetIndexProvince/.test(u) ? J({ result: { dataLists: [], dataSelected: null } }) : good(u));
  const b = await restart(); await b.getHome('vi'); await b.getReference('vi', 'ha-noi'); await settle(); assert.equal(files().length, n);
  all = st(500); assert.equal((await (await restart()).getReference('vi', 'ha-noi')).dataSelected.title, 'doi 1');
});

test('tep hong (khong phai gzip, cut giua chung, rong, khong phai JSON): coi nhu khong co, khong nem loi, tep bi bo, ghi lai duoc', async () => {
  const bads = [Buffer.from('rac'), null, Buffer.alloc(0), zlib.gzipSync('{"result":'), zlib.gzipSync('{"result":{}}')];
  for (const [i, bad] of bads.entries()) {
    const id = base + 10 + i, before = new Set(files()); all = good; await (await restart()).getProject('vi', id); await settle();
    const f = path.join(DIR, files().find((x) => !before.has(x))); fs.writeFileSync(f, bad || fs.readFileSync(f).subarray(0, 25));
    all = st(500); const a = await restart(); assert.equal(await a.getProject('vi', id), undefined, String(i)); await settle(); assert.ok(!fs.existsSync(f), String(i));
    all = good; await a.getProject('vi', id); await settle(); assert.ok(fs.existsSync(f));
  }
});

// Cac phep thu duoi dung ban disk-copy.mjs?x rieng: doc lai thu muc tu dau, dat gioi han khac
const url = (i) => `https://admin.propertyplus.com.vn/vi/Project/Detail?id=${i}`;
const project = (i, size = 10) => { const v = { result: { projectDetail: { projectId: i }, x: Array.from({ length: size }, () => Math.random().toString(36)).join('') } }; return [url(i), v, JSON.stringify(v)]; };
const store = async (name, env) => { const old = { ...process.env }; Object.assign(process.env, env); const m = await import(`../src/disk-copy.mjs?${name}`); Object.assign(process.env, old); if (!('PP_COPY_MB' in old)) delete process.env.PP_COPY_MB; return m; };

test('bo ban cu hon 14 ngay va tep ghi do dang; ban con han van doc duoc sau khi khoi dong lai', async () => {
  const d = path.join(DIR, 'tuoi'), a = await store('a', { PP_COPY_DIR: d }); a.keepCopy(...project(1)); a.keepCopy(...project(2)); await idle(a);
  const [f1] = fs.readdirSync(d), days = (n) => new Date(real() - n * 86400_000); fs.utimesSync(path.join(d, f1), days(15), days(15));
  for (const f of fs.readdirSync(d).slice(1)) fs.utimesSync(path.join(d, f), days(13), days(13));
  fs.writeFileSync(path.join(d, 'dang-ghi.tmp'), 'x'); fs.utimesSync(path.join(d, 'dang-ghi.tmp'), days(1), days(1));
  const b = await store('b', { PP_COPY_DIR: d }); assert.equal([1, 2].filter((i) => b.hasCopy(url(i))).length, 1); await idle(b);
  assert.equal(fs.readdirSync(d).length, 1);
  const left = [1, 2].find((i) => b.hasCopy(url(i))); assert.equal((await b.readCopy(url(left))).v.result.projectDetail.projectId, left);
});

test('vuot dung luong: bo ban cu nhat, giu ban moi', async () => {
  const d = path.join(DIR, 'day'), a = await store('c', { PP_COPY_DIR: d, PP_COPY_MB: '0.1' }); // ~100 KB, moi ban ~7 KB
  for (let i = 1; i <= 30; i++) { a.keepCopy(...project(i, 1000)); await sleep(4); }
  await idle(a); const size = fs.readdirSync(d).reduce((s, f) => s + fs.statSync(path.join(d, f)).size, 0);
  assert.ok(size <= 0.1 * 1048576 && size > 50_000, `${size}`); assert.ok(a.hasCopy(url(30))); assert.ok(!a.hasCopy(url(1))); assert.ok(a.copyStats().mb <= 0.1);
});

test('xoa thu muc luc web dang chay: lan lam moi sau ghi lai', async () => {
  const d = path.join(DIR, 'xoa'), a = await store('g', { PP_COPY_DIR: d }), p = project(1); a.keepCopy(...p); await idle(a);
  fs.rmSync(d, { recursive: true }); a.keepCopy(...p); await idle(a); assert.equal(fs.readdirSync(d).length, 1); assert.ok(await a.readCopy(url(1)));
});

test('noi dung khong doi thi khong ghi lai; bi go trong luc cho ghi thi khong con tep', async () => {
  const d = path.join(DIR, 'lap'), a = await store('d', { PP_COPY_DIR: d }), p = project(1); a.keepCopy(...p); await idle(a);
  const f = path.join(d, fs.readdirSync(d)[0]), t = new Date(real() - 3600_000); fs.utimesSync(f, t, t);
  a.keepCopy(...p); await idle(a); assert.equal(Math.round(fs.statSync(f).mtimeMs / 1000), Math.round(t / 1000));
  a.keepCopy(...project(2)); a.dropCopy(url(2)); a.keepCopy(...project(1)); a.dropCopy(url(1)); await idle(a);
  assert.deepEqual(fs.readdirSync(d), []); assert.equal(a.hasCopy(url(1)), false);
});

test('khong ghi duoc ra dia: khong nem loi, chi bao trong /healthz; PP_COPY_MB=0 tat han', async () => {
  const blocked = path.join(DIR, 'la-tep'); fs.writeFileSync(blocked, 'x');
  const a = await store('e', { PP_COPY_DIR: path.join(blocked, 'con') }); a.keepCopy(...project(1)); await idle(a);
  assert.ok(a.copyStats().error); assert.equal(a.hasCopy(url(1)), false); assert.equal(await a.readCopy(url(1)), undefined);
  const b = await store('f', { PP_COPY_DIR: path.join(DIR, 'tat'), PP_COPY_MB: '0' }); b.keepCopy(...project(1)); await sleep(60);
  assert.equal(b.copyStats(), null); assert.ok(!fs.existsSync(path.join(DIR, 'tat')));
});

test('thu muc ban luu nam ngoai git va ca hai cong cu dong goi', () => {
  execFileSync('git', ['check-ignore', '-q', 'data/api-copy/a.gz'], { cwd: ROOT });
  assert.equal(execFileSync('git', ['ls-files', 'data/api-copy'], { cwd: ROOT }).toString(), '');
  for (const f of ['publish.mjs', 'publish-update.mjs']) {
    const src = fs.readFileSync(path.join(ROOT, 'tools', f), 'utf8'), re = new RegExp(/const SERVER_OWN = \/(.+)\/;/.exec(src)[1]);
    assert.ok(re.test('data/api-copy/a.gz') && !re.test('data/menu-fallback.json')); assert.match(src, /KEEP\.test\(f\) && !SERVER_OWN\.test\(f\)/);
  }
});

test('khong co loi nao o nen bi bo sot (Node se sap)', async () => { await sleep(50); assert.deepEqual(lost, []); });
