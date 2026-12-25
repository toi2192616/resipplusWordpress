// Admin bao "khong ton tai": dia chi le = da go, hang loat = Admin loi (src/api-gone.mjs + api.mjs, 23/12/2026).
// Chay: node --test   (khong goi mang: fetch gia lap theo tung dia chi)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
process.env.PP_EARLY_HOURS = '0'; process.env.PP_EARLY_UNIT_HOURS = '0'; // luat doi Admin (nhu ban f067ece); tra ban luu ngay: api-early.test.mjs
const { getReference, getProject, getBlog, getApartment, getHeader, getFooter, getRedirectMap, redirectsUnknown } = await import('../src/api.mjs');
const { apiState } = await import('../src/api-health.mjs');
const { noteHubTitle, hubTitles } = await import('../src/hub-title.mjs');

const real = Date.now.bind(Date);
let skew = 0;
Date.now = () => real() + skew;
const expire = () => { skew += 3600_000; };
const warn = console.warn; console.warn = () => {};
process.on('exit', () => { console.warn = warn; });

const redirect = (to, s) => () => new Response(null, { status: s, headers: { location: 'https://admin.propertyplus.com.vn' + to } });
const LOGIN = redirect('/admin/Login/Index', 302), ERR = redirect('/Error', 301);
const code = (s) => () => new Response('<html>loi</html>', { status: s });
const rec = (v) => ({ v, projectDetail: { projectId: 1, projectName: 'Toa' }, apartmentDetail: { apartmentId: 1 } }); // ban ghi that luon co ma + ten
const ok = (v) => (url) => new Response(JSON.stringify({ result: /GetLogUrlSite/.test(url) ? [] : rec(v) }));
let all = null; const gone = new Map(); // all: tra loi chung; gone: dia chi rieng (khop chuoi) -> tra loi
globalThis.fetch = async (url) => { for (const [k, f] of gone) if (String(url).includes(k)) return f(url); return all(url); };
const P = (id) => getProject('vi', id), B = (id) => getBlog('vi', id, 'x'), R = (a) => getReference('vi', 'ha-noi', a);
const V1 = rec(1);
let base = 1000;
beforeEach(async () => { // Admin khoe lai, moi loai API tra 200; moi phep thu dung id rieng
  gone.clear(); all = ok(1); expire(); base += 100;
  await P(base); await B(base); await R(`q${base}`); await getHeader('vi'); await getFooter('vi'); await getRedirectMap(); await getApartment('vi', base);
  assert.equal(apiState().state, 'ok'); assert.equal(apiState().refused, null);
});

test('API tra 404 / 410: khong ton tai -> null (truoc day bi coi la loi tam thoi -> 503)', async () => {
  for (const [i, s] of [404, 410].entries()) {
    gone.set(`Project/Detail?id=${base + 1 + i}`, code(s));
    assert.equal(await P(base + 1 + i), null, String(s));
    await P(base + 10 + i);
  }
  gone.set(`Blogs/GetDetail?id=${base + 1}&`, code(404)); assert.equal(await B(base + 1), null);
  gone.set('alias=khong-co', code(404)); assert.equal(await R('khong-co'), null);
});

test('API tra 500 / 502 / 503 / 504 / /Error: loi tam thoi -> giu ban luu cu, chua co -> undefined (503)', async () => {
  await P(base + 1); expire();
  for (const f of [code(500), code(502), code(503), code(504), ERR]) {
    gone.set('Project/Detail', f);
    assert.deepEqual(await P(base + 1), V1); assert.equal(await P(base + 2), undefined);
    gone.clear(); await B(base + 50); expire(); await B(base + 50); // Admin tra loi lai -> khong roi vao che do nghi
  }
});

for (const [name, reply] of [['302 dang nhap', LOGIN], ['404', code(404)]]) {
  test(`${name}: go le tung dia chi -> null, ke ca nhieu dia chi khi van co dia chi cung loai tra 200`, async () => {
    for (let i = 1; i <= 6; i++) await P(base + i);
    expire();
    for (let i = 1; i <= 5; i++) {
      gone.set(`Project/Detail?id=${base + i}`, reply);
      assert.equal(await P(base + i), null);
      assert.deepEqual(await P(base + 20 + i), V1); // toa khac van tra 200
    }
    assert.equal(apiState().refused, null);
    assert.equal(await P(base + 1), null);
  });

  test(`${name}: 3 dia chi truoc do co du lieu lien tiep -> Admin loi: tra lai ban cu cho ca hai dia chi dau, dia chi moi -> undefined`, async () => {
    for (const i of [1, 2, 3, 4]) await P(base + i);
    await B(base + 1); expire(); all = reply;
    assert.equal(await P(base + 1), null); assert.equal(await P(base + 2), null); // chua du 3: tin la da go
    assert.deepEqual(await P(base + 3), V1);
    assert.equal(apiState().state, 'refused'); assert.deepEqual(apiState().refused.kinds, ['Project/Detail']);
    for (const i of [1, 2, 3, 4]) assert.deepEqual(await P(base + i), V1, `toa ${i}`);
    assert.deepEqual(await B(base + 1), { result: V1 }); // loai API khac cung dang loi
    assert.equal(await P(base + 5), undefined); assert.equal(await B(base + 5), undefined);
    all = ok(2); // het loi -> du lieu moi ngay, khong phai cho het han
    assert.deepEqual(await P(base + 1), rec(2)); assert.deepEqual(await P(base + 5), rec(2)); assert.deepEqual(await B(base + 5), { result: rec(2) });
    assert.deepEqual(await B(base + 1), { result: rec(2) });
    assert.equal(apiState().state, 'ok');
  });
}

test('het loi roi: dia chi bi go that trong luc do -> null', async () => {
  for (const i of [1, 2, 3, 4]) await P(base + i);
  expire(); all = LOGIN; for (const i of [1, 2, 3]) await P(base + i);
  all = ok(1); gone.set(`id=${base + 2}`, LOGIN);
  assert.deepEqual(await P(base + 2), V1, 'chua co toa nao tra 200: con giu');
  await P(base + 4); assert.equal(await P(base + 2), null); assert.equal(apiState().state, 'ok');
});

test('chi mot loai API hong: loai khac chay binh thuong, go le o loai khac van la null', async () => {
  for (const i of [1, 2, 3]) await P(base + i);
  await B(base + 1); await B(base + 2); expire(); gone.set('Project/Detail', LOGIN);
  for (const i of [1, 2, 3]) { await P(base + i); assert.ok(await B(base + 30 + i)); }
  assert.deepEqual(await P(base + 1), V1); assert.deepEqual(apiState().refused.kinds, ['Project/Detail']);
  assert.ok(await B(base + 2)); gone.set(`Blogs/GetDetail?id=${base + 1}&`, LOGIN);
  assert.equal(await B(base + 1), null); assert.equal(await B(base + 9000), await B(base + 9000));
  assert.deepEqual(await P(base + 3), V1);
});

test('dia chi rac (chua tung co du lieu) nhieu den may cung khong bi coi la Admin loi', async () => {
  gone.set('Project/Detail?id=77', LOGIN);
  for (let i = 0; i < 20; i++) assert.equal(await P(7700000 + i), null);
  assert.equal(apiState().refused, null);
});

test('null ghi trong luc loi (chua tung co du lieu) cung duoc bo: hoi lai thay vi 404 den het han', async () => {
  for (const i of [1, 2, 3]) await P(base + i);
  expire(); all = LOGIN;
  assert.equal(await P(base + 6), null); for (const i of [1, 2, 3]) await P(base + i);
  assert.equal(await P(base + 6), undefined);
  all = ok(3); assert.deepEqual(await P(base + 6), rec(3));
});

test('loai API it nguoi mo khong giu co loi mai: Admin da tra 200 va 10 phut khong gap them loi -> binh thuong', async () => {
  for (const i of [1, 2, 3]) await P(base + i);
  await B(base + 1); expire(); all = LOGIN; for (const i of [1, 2, 3]) await P(base + i); await B(base + 1);
  skew += 11 * 60_000; assert.equal(apiState().state, 'refused', 'Admin chua tra 200 lan nao: van la dang loi');
  all = ok(1); await P(base + 1); // Blogs/GetDetail chua ai mo lai
  assert.deepEqual(apiState().refused?.kinds ?? [], []);
});

test('web vua bat luc Admin dang loi (chua co ban luu): cac dia chi luon ton tai du de nhan ra', async () => {
  // ban EN, JA chua duoc goi lan nao trong tep nay = chua co ban luu
  all = LOGIN; await getHeader('en'); await getFooter('en'); await getHeader('ja');
  assert.equal(apiState().state, 'refused');
  assert.equal(await P(base + 7), undefined); assert.equal(await getHeader('en'), undefined);
  all = ok(1); assert.deepEqual(await getHeader('en'), V1); assert.deepEqual(await getFooter('en'), V1);
});

test('bang chuyen huong khong bi thay bang bang rong khi Admin loi hang loat', async () => {
  all = () => new Response(JSON.stringify({ result: [{ alias: '/vi/a', aliasRedirect: '/vi/b' }] })); expire(); await getRedirectMap();
  expire(); all = LOGIN; await getHeader('vi'); await getFooter('vi');
  assert.equal((await getRedirectMap()).get('/vi/a'), '/vi/b'); assert.equal(redirectsUnknown(), false);
});

test('can ho: /Error = khong ton tai, nhung hang loat can dang co du lieu cung /Error -> giu ban cu', async () => {
  for (const i of [1, 2, 3]) await getApartment('vi', base + i);
  expire(); gone.set('_GetDetail', ERR);
  assert.equal(await getApartment('vi', base + 1), null); await getApartment('vi', base + 2);
  assert.deepEqual(await getApartment('vi', base + 3), V1); assert.deepEqual(await getApartment('vi', base + 1), V1);
  assert.equal(await getApartment('vi', base + 4), undefined);
});

test('co tieu de trang tinh', () => {
  assert.deepEqual(hubTitles(), { default: [], fallback: [], unseen: ['vi', 'en', 'ja'] });
  noteHubTitle('vi', ''); noteHubTitle('en', 'default'); noteHubTitle('xx', 'default');
  assert.deepEqual(hubTitles(), { default: ['en'], fallback: [], unseen: ['ja'] });
  noteHubTitle('en', 'fallback'); assert.deepEqual(hubTitles(), { default: ['en'], fallback: ['en'], unseen: ['ja'] }); // trang dep nho ban du phong: van bao thieu
  noteHubTitle('en', ''); assert.deepEqual(hubTitles(), { default: [], fallback: [], unseen: ['ja'] });
});
