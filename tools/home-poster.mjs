// Tao anh nen ban do tinh cho man hinh dau trang chu (public/img/home-map-{m,d}.webp), 10/12/2026.
// Ly do: phan tu lon nhat man hinh dau (LCP) la 1 manh ban do Esri, chi tai sau khi Leaflet + map-core + home.js chay xong
// -> PageSpeed dien thoai do LCP ~5 s. Anh nen nay nam trong HTML (fetchpriority=high, cung ten mien) nen tai ngay; Leaflet ve
// ban do that len tren, home.js go anh khi lop nen da tai xong. Khong JS -> anh van la ban do tinh.
// Chay lai khi doi kieu nen ban do (map-core.js STYLES/.dusk), doi danh sach toa tren trang chu nhieu, hoac doi bo cuc .hero:
//   node tools/home-poster.mjs [http://localhost:3200/en/] [--day]
// Chup bang Chrome headless rieng (ho so tam), KHONG dong Chrome cua nguoi dung.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// --day (12/12/2026): giao dien sang (src/theme.mjs) -> ghi home-map-{m,d}-day.webp; may chu dang chay phai dang bat giao dien sang.
const DAY = process.argv.includes('--day');
const url = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'http://localhost:3200/en/';
// m: khung dien thoai Lighthouse (Moto G Power 412x823), 1.5x cho man hinh mat do cao; d: khung may tinh Lighthouse 1350x940.
const VARIANTS = [
  { file: `home-map-m${DAY ? '-day' : ''}.webp`, w: 412, h: 823, dpr: 1.5, mobile: true, q: 50 },
  { file: `home-map-d${DAY ? '-day' : ''}.webp`, w: 1350, h: 940, dpr: 1, mobile: false, q: 55 },
];
const HIDE = `.hero > :not(#hmap), body > :not(main), .hero__poster { visibility: hidden !important; }
.hero::before { display: none !important; }
#hmap .leaflet-map-pane > .leaflet-pane:not(.leaflet-tile-pane):not(.leaflet-labels-pane), #hmap .leaflet-control-container { visibility: hidden !important; }`;

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shoot(v) {
  const port = 9300 + Math.floor(Math.random() * 600);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-poster-'));
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
  let ws, id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  try {
    let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (list.length) break; } catch {} await sleep(250); }
    ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: v.w, height: v.h, deviceScaleFactor: v.dpr, mobile: v.mobile });
    if (v.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await send('Page.navigate', { url });
    // Cho ca 2 lop (nen + nhan) tai xong: khong con manh nao dang tai, roi them 1.5 s cho hieu ung hien dan cua Leaflet.
    for (let i = 0; i < 60; i++) {
      await sleep(500);
      const s = await evalJs(`(() => { const t = document.querySelectorAll('#hmap .leaflet-tile'); const ok = document.querySelectorAll('#hmap .leaflet-tile-loaded'); return t.length > 4 && t.length === ok.length; })()`);
      if (s) break;
    }
    await sleep(1500);
    await evalJs(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(HIDE)}; document.head.appendChild(s); })()`);
    await sleep(300);
    const r = await evalJs(`(() => { const b = document.getElementById('hmap').getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height }; })()`);
    const shot = await send('Page.captureScreenshot', { format: 'webp', quality: v.q, clip: { ...r, scale: 1 } });
    const out = path.join(ROOT, 'public', 'img', v.file);
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    console.log(`ok ${v.file} ${Math.round(r.width * v.dpr)}x${Math.round(r.height * v.dpr)} ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
  } finally { try { ws?.close(); } catch {} proc.kill(); await sleep(600); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }
}

for (const v of VARIANTS) await shoot(v);
