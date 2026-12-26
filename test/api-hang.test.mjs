// Admin cham / treo (src/api-health.mjs + api.mjs, 23/12/2026). Chay: node --test   (khong goi mang: fetch gia lap, moc cho rut ngan)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
process.env.PP_API_WAIT_MS = '60';
process.env.PP_API_REST_MS = '300';
const { apiGet, getRedirectMap, redirectsUnknown, getReference, getProject, getBlog, getApartment } = await import('../src/api.mjs');
const { apiState } = await import('../src/api-health.mjs');

const real = Date.now.bind(Date);
let skew = 0;
Date.now = () => real() + skew;
const expire = () => { skew += 3600_000; }; // moi ban luu het han
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let calls = [], reply = null;
const json = (o, status = 200) => async () => new Response(status === 302 ? null : JSON.stringify(o), { status });
const dead = (status = 504) => async () => new Response('x', { status });
// Treo: khong bao gio tra loi, chi ket thuc khi bi huy (giong fetch that). held = cac luot dang treo, de tra loi muon.
let held = [];
const hang = (url, init) => new Promise((res, rej) => { held.push(res); init?.signal?.addEventListener('abort', () => rej(init.signal.reason)); });
globalThis.fetch = (url, init) => { calls.push(String(url).replace(/^https?:\/\/[^/]+\//, '')); return reply(url, init); };
const warn = console.warn; console.warn = () => {};
process.on('exit', () => { console.warn = warn; });
const lost = [];
process.on('unhandledRejection', (e) => lost.push(e));
const timed = async (f) => { const t = performance.now(); const v = await f(); return [v, performance.now() - t]; };
let n = 0;
const key = () => `x/${++n}`; // moi phep thu dung dia chi rieng

beforeEach(async () => { // Admin khoe lai truoc moi phep thu
  for (const r of held) r(new Response('{"late":1}'));
  held = []; skew += 1000; reply = json({ ok: 1 });
  await sleep(5); await apiGet(key()); calls = [];
  assert.equal(apiState().state, 'ok');
});

test('co ban luu + Admin treo: cho mot chut roi tra ban luu; Admin tra loi muon thi bo nho van duoc cap nhat', async () => {
  const k = key(); reply = json({ v: 1 }); await apiGet(k); expire(); reply = hang;
  const [v, ms] = await timed(() => apiGet(k));
  assert.deepEqual(v, { v: 1 });
  assert.ok(ms >= 50 && ms < 250, `${ms} ms`);
  assert.equal(apiState().state, 'slow');
  held.pop()(new Response('{"v":2}')); await sleep(10);
  assert.deepEqual(await apiGet(k), { v: 2 }); // khong goi lai: luot chay nen da luu
  assert.equal(calls.filter((c) => c === k).length, 2);
  assert.equal(apiState().state, 'ok');
});

test('Admin nhanh -> luon lay du lieu moi, khong tra ban cu', async () => {
  const k = key(); reply = json({ v: 1 }); await apiGet(k); expire();
  reply = async () => { await sleep(15); return new Response('{"v":2}'); };
  assert.deepEqual(await apiGet(k), { v: 2 });
});

test('trang goi nhieu API noi tiep: chi cho mot lan, khong cong don; toi da 4 luot goi cung luc', async () => {
  const ks = Array.from({ length: 8 }, key); reply = json({ v: 1 }); for (const k of ks) await apiGet(k);
  expire(); reply = hang; calls = [];
  const [, ms] = await timed(async () => { for (const k of ks) assert.deepEqual(await apiGet(k), { v: 1 }); });
  assert.ok(ms < 250, `${ms} ms`);
  assert.equal(calls.length, 4);
});

test('ban luu la null (khong ton tai) cung duoc tra ngay, van la null', async () => {
  const k = key(); reply = json({}, 302); assert.equal(await apiGet(k), null);
  expire(); reply = hang;
  const [v, ms] = await timed(() => apiGet(k));
  assert.equal(v, null); assert.ok(ms < 250, `${ms} ms`);
});

test('hai khach cung mo mot trang: dung chung mot luot goi, ca hai deu chi cho ngan', async () => {
  const k = key(); reply = json({ v: 1 }); await apiGet(k); expire(); reply = hang; calls = [];
  const [vs, ms] = await timed(() => Promise.all([apiGet(k), apiGet(k), apiGet(k)]));
  assert.deepEqual(vs, [{ v: 1 }, { v: 1 }, { v: 1 }]);
  assert.ok(ms < 250, `${ms} ms`); assert.equal(calls.length, 1);
});

test('khong co ban luu: loi -> undefined (khong phai null); qua gio -> cung undefined', async () => {
  reply = dead(); assert.equal(await apiGet(key()), undefined);
  reply = hang; const [v, ms] = await timed(() => apiGet(key(), {}, 600, 120));
  assert.equal(v, undefined); assert.ok(ms >= 100, `van cho het gio cua luot goi: ${ms} ms`);
});

test('noi dung bi treo giua chung cung bi cat', async () => {
  reply = async (url, init) => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"v":')); init.signal.addEventListener('abort', () => c.error(init.signal.reason)); } }));
  const [v, ms] = await timed(() => apiGet(key(), {}, 600, 80));
  assert.equal(v, undefined); assert.ok(ms < 400, `${ms} ms`);
});

test('3 dia chi khac nhau lien tiep khong tra loi -> nghi: tra ngay, khong goi; het nghi chi 1 luot tham do; song lai -> du lieu moi', async () => {
  const k = key(), k2 = key(); reply = json({ v: 1 }); await apiGet(k); await apiGet(k2); expire();
  reply = dead(); for (let i = 0; i < 3; i++) assert.equal(await apiGet(key()), undefined);
  assert.equal(apiState().state, 'down'); assert.equal(apiState().lastError, 'HTTP 504');
  calls = [];
  for (let i = 0; i < 5; i++) { assert.deepEqual(await apiGet(k), { v: 1 }); assert.equal(await apiGet(key()), undefined); }
  assert.equal(calls.length, 0, 'dang nghi: khong goi Admin');
  skew += 400; reply = hang; // het nghi, Admin van treo
  const [r, ms] = await timed(() => Promise.all([apiGet(k), apiGet(k2), apiGet(key()), apiGet(key())]));
  assert.deepEqual(r, [{ v: 1 }, { v: 1 }, undefined, undefined]);
  assert.equal(calls.length, 1, 'chi 1 luot tham do'); assert.ok(ms < 250, `${ms} ms`);
  held.pop()(new Response('{"v":2}')); await sleep(10);
  assert.equal(apiState().state, 'ok'); assert.equal(apiState().downSince, null);
  assert.deepEqual(await apiGet(k), { v: 2 });
  reply = json({ v: 3 }); assert.deepEqual(await apiGet(k2), { v: 3 });
});

test('tham do ma khong co ban luu: cho ngan, tra loi kip thi dung luon; van loi thi nghi tiep', async () => {
  reply = dead(); for (let i = 0; i < 3; i++) await apiGet(key());
  skew += 400; calls = []; await apiGet(key()); assert.equal(calls.length, 1);
  await apiGet(key()); assert.equal(calls.length, 1, 'tham do loi -> nghi tiep');
  skew += 400; reply = json({ v: 9 }); assert.deepEqual(await apiGet(key()), { v: 9 });
  assert.equal(apiState().state, 'ok');
});

// 26/12/2026: luc khoi dong, 3 luot goi dau het gio lech nhau 3 - 17 ms (lenh fetch dau tien phai nap thu vien). Khach vao dung khe do phai cho them
// mot luot day du (15 giay) vi moi dem duoc 1 dia chi.
test('3 luot goi het gio lech nhau it ms: khach vao ngay sau luot dau tien duoc tra ngay, khong goi them', async () => {
  reply = hang; const first = apiGet(key(), {}, 600, 150); await sleep(40);
  const rest = [apiGet(key(), {}, 600, 150), apiGet(key(), {}, 600, 150)];
  assert.equal(await first, undefined); calls = [];
  const [v, ms] = await timed(() => apiGet(key(), {}, 600, 1500));
  assert.equal(v, undefined); assert.ok(ms < 30, `${ms} ms`); assert.equal(calls.length, 0); assert.equal(apiState().state, 'down');
  assert.deepEqual(await Promise.all(rest), [undefined, undefined]); assert.equal(apiState().state, 'down');
  skew += 400; reply = json({ v: 9 }); assert.deepEqual(await apiGet(key()), { v: 9 }); assert.equal(apiState().state, 'ok'); // het nghi, song lai nhu cu
});

test('luot goi con lau moi het gio thi chua tinh la khong tra loi; luot sap het gio ma tra loi kip thi Admin van khoe', async () => {
  reply = hang; const long = [apiGet(key(), {}, 600, 5000), apiGet(key(), {}, 600, 5000)];
  assert.equal(await apiGet(key(), {}, 600, 60), undefined);
  assert.notEqual(apiState().state, 'down'); // toa nha duoc cho 25 giay, dia chi nhe 8 giay: luot nhe het gio khong keo theo luot dang cho hop le
  calls = []; const k = key(), asked = apiGet(k, {}, 600, 5000); assert.deepEqual(calls, [k]);
  for (const r of held) r(new Response('{"v":4}')); assert.deepEqual(await Promise.all([...long, asked]), [{ v: 4 }, { v: 4 }, { v: 4 }]);
  held = []; const near = [apiGet(key(), {}, 600, 400), apiGet(key(), {}, 600, 400)];
  await apiGet(key(), {}, 600, 60); assert.equal(apiState().state, 'down');
  held[0](new Response('{"v":5}')); assert.deepEqual(await near[0], { v: 5 }); assert.equal(apiState().state, 'ok');
  held[1](new Response('{"v":6}')); assert.deepEqual(await near[1], { v: 6 });
  held = []; reply = hang; const wait = [apiGet(key(), {}, 600, 5000), apiGet(key(), {}, 600, 5000)];
  skew += 260_000; await apiGet(key(), {}, 600, 60); // dong ho may chu bi chinh nhay: luot dang cho hop le khong bi tinh oan
  assert.notEqual(apiState().state, 'down');
  for (const r of held) r(new Response('{"v":7}')); await Promise.all(wait);
});

test('mot URL hong (goi lai nhieu lan) hoac HTTP 500 khong lam ca site ngung goi API', async () => {
  const bad = key(); reply = dead(); for (let i = 0; i < 6; i++) await apiGet(bad);
  assert.notEqual(apiState().state, 'down');
  reply = dead(500); for (let i = 0; i < 6; i++) assert.equal(await apiGet(key()), undefined);
  assert.equal(apiState().state, 'ok');
});

test('bang chuyen huong: chua tung tai duoc -> biet la chua biet; da tai -> loi van dung bang cu', async () => {
  reply = dead(); assert.equal((await getRedirectMap()).size, 0); assert.equal(redirectsUnknown(), true);
  reply = json({ result: [{ isActive: true, alias: '/vi/a', aliasRedirect: '/vi/b' }] });
  assert.equal((await getRedirectMap()).get('/vi/a'), '/vi/b'); assert.equal(redirectsUnknown(), false);
  expire(); reply = dead(); assert.equal((await getRedirectMap()).get('/vi/a'), '/vi/b'); assert.equal(redirectsUnknown(), false);
});

// Backend loi (301 -> /Error) khac voi ban ghi khong ton tai (302 -> trang dang nhap)
const to = (location, status) => async () => new Response(null, { status, headers: { location } });
const ERR = to('https://admin.propertyplus.com.vn/Error', 301), LOGIN = to('https://admin.propertyplus.com.vn/admin/Login/Index', 302);

test('backend nem loi (/Error): chua co ban luu -> undefined (503), khong phai null (404); khong ton tai -> van null', async () => {
  reply = ERR;
  assert.equal(await getReference('vi', 'ha-noi', 'quan-a'), undefined);
  assert.equal(await getProject('vi', 9001), undefined);
  assert.equal(await getBlog('vi', 9001, 'x'), undefined);
  assert.equal(apiState().state, 'ok'); // Admin van tra loi: khong ngung goi API
  reply = LOGIN;
  assert.equal(await getReference('vi', 'ha-noi', 'quan-b'), null);
  assert.equal(await getProject('vi', 9002), null);
  assert.equal(await getBlog('vi', 9002, 'x'), null);
});

test('backend nem loi: giu ban luu cu; het loi -> du lieu moi', async () => {
  reply = json({ result: { a: 1 } }); await getReference('vi', 'ha-noi'); await getReference('vi', 'ha-noi', 'quan-c'); expire(); reply = ERR;
  assert.deepEqual(await getReference('vi', 'ha-noi'), { a: 1 }); // trang tinh
  assert.deepEqual(await getReference('vi', 'ha-noi', 'quan-c'), { a: 1 });
  reply = json({ result: { a: 2 } });
  assert.deepEqual(await getReference('vi', 'ha-noi'), { a: 2 });
  expire(); reply = LOGIN; assert.equal(await getReference('vi', 'ha-noi', 'quan-c'), null); // bi xoa that -> khong giu ban cu
});

test('ngoai le: can khong ton tai cung tra /Error -> van null; trang tinh chua co ban luu -> null (200 voi tieu de mac dinh)', async () => {
  reply = ERR;
  assert.equal(await getApartment('vi', 99999999, 'ha-noi', 'x', 'y'), null);
  assert.equal(await getReference('en', 'ha-noi'), null);
});

test('khong co loi nao cua luot chay nen bi bo sot (Node se sap)', async () => {
  const k = key(); reply = json({ v: 1 }); await apiGet(k, {}, 600, 100); expire(); reply = hang;
  assert.deepEqual(await apiGet(k, {}, 600, 100), { v: 1 }); // tra ban luu o moc 60 ms, luot nen bi cat o moc 100 ms
  await sleep(120);
  assert.deepEqual(lost, []); assert.equal(apiState().lastError, 'timeout');
});
