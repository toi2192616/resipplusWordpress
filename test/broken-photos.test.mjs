// Viec 86 (30/12/2026): anh tai loi khong duoc de o trang / chu alt. Chay dung web (server.mjs, public/js) voi Admin gia trong Chrome headless
// rieng (CDP), moi ten mien ngoai bi chan; anh "mat-..." tra 404. May khong co Chrome thi bo qua (PP_CHROME = duong dan khac).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { testSite } from '../tools/test-site.mjs';

const CHROME = [process.env.PP_CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p));
const skip = !CHROME && 'khong co Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DIR = 'rental-apartment/ha-noi/ba-dinh-district';
// bo anh cua can: x = mat tep
const SETS = { 5001: 'x o x o o o x o', 5002: 'x x x', 5003: 'x o o o o o' }; // 5003 co video
const GOOD = ['ok-5001-2', 'ok-5001-4', 'ok-5001-5', 'ok-5001-6', 'ok-5001-8'];

let site, B, proc, ws, profile, session, held = null;
const admin = (q, s) => {
  const f = /^\/Files\/(ok|mat)-/.exec(q.url);
  if (f) {
    if (f[1] === 'mat') { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': 'image/svg+xml' }); return s.end('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#999"/></svg>');
  }
  const x = new URL(q.url, 'http://x'), id = Number(x.searchParams.get('id')), J = (o) => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify({ result: o })); };
  if (/GetLogUrlSite/.test(q.url)) return J([]);
  if (/_GetDetail/.test(q.url)) {
    const photoList = (SETS[id] || '').split(' ').map((k, i) => ({ url: `${B}/Files/${k === 'o' ? 'ok' : 'mat'}-${id}-${i + 1}.svg`, alt: `Photo ${i + 1}` }));
    return J({ apartmentDetail: { apartmentId: id, projectId: 9, projectName: 'Thu Anh Apartment', floorNo: '3', price: 800, area: 55, bedRoomQty: 1, bathRoomQty: 1, apartmentType: 1, districtName: 'Ba Dinh District', provinceName: 'Hanoi', videoUrl: id === 5003 ? 'https://www.youtube.com/watch?v=abcdefghijk' : '', photoList } });
  }
  return J({});
};

let nextId = 0; const pending = new Map();
const send = (method, params = {}, sessionId = session) => new Promise((res, rej) => { const i = ++nextId; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const js = async (e) => {
  const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
/** Doi toi khi bieu thuc dung; het gio thi bao gia tri cuoi. */
const until = async (e, what) => { // theo dong ho, khong theo so lan: ca bo kiem chay song song thi Chrome cham
  for (const end = Date.now() + 30_000; Date.now() < end;) { const v = await js(e).catch(() => false); if (v) return v; await sleep(80); }
  assert.fail(`qua gio: ${what}`);
};
const size = (width, height, mobile) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
const open = async (p) => { await send('Page.navigate', { url: site.url + p }); await until(`location.pathname===${JSON.stringify(p)} && document.readyState==='complete'`, `mo ${p}`); };
const GREY = 'rgb(231, 236, 240)'; // --paper-2
const GAL = `(()=>{const g=document.querySelector('[data-gallery]');return{o:[...g.querySelectorAll('.gal__i')].map(li=>{const i=li.querySelector('img');return i?i.getAttribute('src').split('/').pop().replace('.svg',''):'-'}),lop:g.querySelector('.gal__grid').className.split(' ').pop(),nut:g.querySelector('[data-gal-open]')?.textContent.trim()||''}})()`;
const CARDS = `(()=>{const im=[...document.querySelectorAll('.plate__ph img')];const box=i=>{const r=i.parentNode.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)};
  return{tong:im.length,an:im.filter(i=>i.style.visibility==='hidden').length,conHien:im.filter(i=>i.complete&&!i.naturalWidth&&!i.hasAttribute('data-pp-src')&&i.style.visibility!=='hidden').length,
  anNham:im.filter(i=>i.style.visibility==='hidden'&&i.getAttribute('src').includes('/ok-')).length,co:[...new Set(im.map(box))].length,nen:[...new Set(im.filter(i=>i.style.visibility==='hidden').map(i=>getComputedStyle(i.parentNode).backgroundColor))]}})()`;

before(async () => {
  if (skip) return;
  site = await testSite(admin, { PP_INDEX: '', PP_COPY_MB: '0' });
  B = `http://127.0.0.1:${site.api.address().port}`;
  const items = Array.from({ length: 9 }, (_, n) => { const photo = n === 4 ? '' : `${B}/Files/${n % 3 ? 'ok' : 'mat'}-${n}.svg`; // 0, 3, 6 mat tep; 4 chua co anh
    return { id: 6000 + n, pid: 100 + n, order: 100 - n, project: `Toa ${n} Apartment`, building: '', floor: '3', dslug: 'ba-dinh-district', dname: 'Ba Dinh District', price: 900 + n, priceTo: 0, area: 50, beds: 1, baths: 1, type: 1, lat: 21.03, lng: 105.81, photo, photoSmall: photo, href: `${DIR}/toa-${100 + n}/${6000 + n}` }; });
  fs.writeFileSync(path.join(site.data, 'apt-index.json'), JSON.stringify({ built: Date.now(), total: items.length, items, viFallback: {}, jaPath: {}, smPath: { vi: {}, en: {}, ja: {} } }));
  await site.start();
  const port = 9300 + Math.floor(Math.random() * 600);
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-anh-'));
  proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let v; for (let i = 0; i < 150; i++) { try { v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); } }
  ws = new WebSocket(v.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); }
    else if (d.method === 'Fetch.requestPaused') held?.push(d.params.requestId);
  };
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, undefined);
  ({ sessionId: session } = await send('Target.attachToTarget', { targetId, flatten: true }, undefined));
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
});
after(async () => {
  if (skip) return;
  try { ws?.close(); } catch {}
  proc?.kill();
  await sleep(500);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  await site?.close();
});

test('bo anh: anh loi bi bo, so "All n photos", thu tu khi mo to theo anh con lai; o lon lay anh ke tiep', { skip }, async () => {
  await size(1366, 850, false);
  await open(`/en/${DIR}/toa-9/5001`);
  await until(`document.querySelector('[data-gal-open]').textContent.trim()==='All 5 photos' && !document.querySelector('.gal__a img[src*="/mat-"]')`, 'bo anh loi');
  assert.deepEqual(await js(GAL), { o: GOOD, lop: 'gal__grid--5', nut: 'All 5 photos' });
  const seen = await js(`(async()=>{const o=[];document.querySelector('[data-gal-open]').click();for(let i=0;i<6;i++){const im=document.querySelector('.lbx img');
    for(let k=0;k<50&&!(im.complete&&im.naturalWidth);k++)await new Promise(r=>setTimeout(r,60));
    o.push(im.getAttribute('src').split('/').pop().replace('.svg','')+' '+document.querySelector('.lbx__n').textContent);document.querySelector('.lbx__next').click()}return o})()`);
  assert.deepEqual(seen, [...GOOD, GOOD[0]].map((n, i) => `${n} ${(i % 5) + 1} / 5`));
});

test('dien thoai: anh ngoai man hinh chi biet loi khi khach vuot toi, luc do moi bo va sua so dem', { skip }, async () => {
  await size(375, 812, true);
  await open(`/en/${DIR}/toa-9/5001`);
  await js(`(async()=>{const g=document.querySelector('.gal__grid');for(let x=0;x<=g.scrollWidth;x+=150){g.scrollLeft=x;await new Promise(r=>setTimeout(r,120))}})()`);
  await until(`!document.querySelector('.gal__a img[src*="/mat-"]') && document.querySelector('[data-gal-open]').textContent.trim()==='All 5 photos'`, 'bo anh loi o dai anh');
  assert.deepEqual((await js(GAL)).o, GOOD);
});

test('bo anh mat het: con mot o nen khong anh, khong con nut xem anh', { skip }, async () => {
  await size(1366, 850, false);
  await open(`/en/${DIR}/toa-9/5002`);
  await until(`!document.querySelector('.gal__grid img')`, 'don het anh');
  assert.deepEqual(await js(GAL), { o: ['-'], lop: 'gal__grid--1', nut: '' });
  assert.equal(await js(`getComputedStyle(document.querySelector('.gal__i')).backgroundColor`), GREY, 'o nen xam, khong trang');
});

test('trang co video: anh nen duoi o video bi hong thi lay anh ke tiep, o video con nguyen', { skip }, async () => {
  await size(1366, 850, false);
  await open(`/en/${DIR}/toa-9/5003`);
  await until(`document.querySelector('[data-gal-open]').textContent.trim()==='All 5 photos' && document.querySelector('.gal__vbase img').getAttribute('src').includes('/ok-5003-2')`, 'anh nen o video');
  assert.deepEqual(await js(`[!!document.querySelector('.gal__vbase source'), !!document.querySelector('.gal__v[data-yt] .gal__vyt'), document.querySelectorAll('.gal__i:not(.gal__i--video)').length, document.querySelector('.gal__grid').className.split(' ').pop()]`), [false, true, 4, 'gal__grid--5']);
});

test('the can: anh loi an di, khung nen giu nguyen co; anh tot khong bi dung toi', { skip }, async () => {
  await size(1366, 850, false);
  await open('/en/rental-apartment/ha-noi');
  await until(`!document.querySelector('img[data-pp-src]')`, 'nap anh hoan'); // site.js nap 1 giay sau load
  // danh sach may tinh cuon trong khung rieng -> dua tung the vao man hinh
  await js(`(async()=>{for(const i of document.querySelectorAll('.plate__ph img')){i.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,80))}})()`);
  await until(`[...document.querySelectorAll('.plate__ph img')].every(i=>i.complete)`, 'tai het anh the');
  await until(`document.querySelectorAll('.plate__ph img[style*="hidden"]').length>=4`, 'an anh the');
  const s = await js(CARDS);
  assert.deepEqual([s.an, s.conHien, s.anNham, s.co, s.nen], [4, 0, 0, 1, [GREY]], JSON.stringify(s));
});

test('anh da loi truoc khi ma chay (complete ma khong co be rong): van bat duoc, o the va o bo anh', { skip }, async () => {
  await size(1366, 850, false);
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/js/site.js*' }, { urlPattern: '*/assets/js/detail.js*' }] });
  try {
    for (const [p, scripts, sel, done] of [
      [`/en/${DIR}/toa-9/5001`, 2, '.gal__a img', `document.querySelector('[data-gal-open]').textContent.trim()==='All 5 photos' && !document.querySelector('.gal__a img[src*="/mat-"]')`],
      ['/en/rental-apartment/ha-noi', 1, '.plate__ph img', `document.querySelectorAll('.plate__ph img[style*="hidden"]').length>=1`],
    ]) {
      held = [];
      await send('Page.navigate', { url: site.url + p });
      // ma con bi giu: anh da tai xong va loi (truoc khi co ai nghe su kien error)
      await until(`location.pathname===${JSON.stringify(p)} && [...document.querySelectorAll(${JSON.stringify(sel)})].some(i=>i.complete&&!i.naturalWidth&&i.getAttribute('src').includes('/mat-'))`, `anh loi truoc: ${p}`);
      for (const end = Date.now() + 30_000; held.length < scripts && Date.now() < end;) await sleep(80);
      assert.equal(held.length, scripts, `giu dung tep ma: ${p}`);
      for (const requestId of held) await send('Fetch.continueRequest', { requestId });
      await until(done, `ma chay xong: ${p}`);
    }
  } finally { held = null; await send('Fetch.disable'); }
});
