// Chup trang http that bang Chrome headless rieng (CDP). KHONG kill chrome cua nguoi dung.
// node tools/shot.mjs <url> <out.png> [w=1440] [h=900] [--wait ms] [--do "js"]... [--mobile] [--full] [--eval "js"]
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const a = process.argv.slice(2);
const [url, out, w = '1440', h = '900'] = a;
const opt = (name) => { const r = []; a.forEach((x, i) => { if (x === name) r.push(a[i + 1]); }); return r; };
const wait = Number(opt('--wait')[0] || 4500), dos = opt('--do'), evals = opt('--eval');
const full = a.includes('--full');
const mobile = a.includes('--mobile') || Number(w) < 700;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9300 + Math.floor(Math.random() * 600);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-shot-'));
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--lang=vi', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
try {
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (list.length) break; } catch {} await sleep(250); }
  ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) logs.push(d.params.type + ': ' + d.params.args.map((x) => x.value ?? x.description).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: Number(w), height: Number(h), deviceScaleFactor: 1, mobile });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url });
  await sleep(wait);
  for (const js of dos) { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log('do-error', r.exceptionDetails.exception?.description); await sleep(1400); }
  for (const js of evals) { const r = await send('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true }); console.log(JSON.stringify(r.result.value ?? r.exceptionDetails?.exception?.description)); }
  if (out && out !== '-') {
    let params = { format: 'png' };
    if (full) { const H = (await send('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })).result.value; params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Number(w), height: H, scale: 1 } }; }
    const shot = await send('Page.captureScreenshot', params);
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    console.log(`ok ${out} ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
  }
  if (logs.length) console.log('--- console ---\n' + [...new Set(logs)].slice(0, 12).join('\n'));
} catch (e) { console.error('ERR', e.message); } finally { try { ws?.close(); } catch {} proc.kill(); await sleep(600); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(0); }
