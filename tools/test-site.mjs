// Dung cho test/*-server.test.mjs: chay server.mjs that tren mot ban chep o thu muc tam, ben canh Admin gia (chi 127.0.0.1). Tat / bat lai duoc,
// nhay dong ho duoc (ban luu het han). Khong dung vao data/ va public/ that.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fork } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OWN = /^(apt-index|our-units|project-robots|img-size|sitemap-lastmod|indexnow|building-years\.local|landing-canon)/; // server tu ghi: khong chep
// fs.cpSync cua Node 22 lam sap tien trinh tren Windows khi duong dan co dau tieng Viet -> chep tay.
const copy = (from, to) => {
  if (!fs.statSync(from).isDirectory()) { fs.writeFileSync(to, fs.readFileSync(from)); return; }
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) copy(path.join(from, f), path.join(to, f));
};
const listen = (srv) => new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));
// Cong cho web: 20000 - 44999, khac nhau theo tien trinh, nam ngoai vung he dieu hanh tu cap (49152+). Truoc 25/12/2026 xin cong tu cap roi tra lai:
// Admin gia cua tep thu khac chay song song co the nhan dung cong do (web nghe "::", Admin gia nghe 127.0.0.1 nen khong bao loi) -> bai thu luc dat luc hong.
let turn = 0;
const canListen = (port, host) => new Promise((r) => { const x = http.createServer(); x.once('error', () => r(false)); x.listen(port, host, () => x.close(() => r(true))); });
async function freePort() {
  for (let i = 0; i < 500; i++) { const p = 20000 + ((process.pid * 7 + turn++) % 25000); if (await canListen(p, '127.0.0.1') && await canListen(p)) return p; }
  throw new Error('khong con cong trong');
}

/** admin(req, res): Admin gia. env: bien moi truong them cho web. */
export async function testSite(admin, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'resi-hang-')), data = path.join(dir, 'data');
  for (const f of ['server.mjs', 'package.json', 'src']) copy(path.join(ROOT, f), path.join(dir, f));
  fs.mkdirSync(data);
  for (const f of fs.readdirSync(path.join(ROOT, 'data'))) if (/\.(json|br)$/.test(f) && !OWN.test(f)) copy(path.join(ROOT, 'data', f), path.join(data, f));
  fs.symlinkSync(path.join(ROOT, 'public'), path.join(dir, 'public'), 'junction');
  const clock = path.join(dir, 'clock.mjs');
  fs.writeFileSync(clock, "const n = Date.now.bind(Date); let o = 0; Date.now = () => n() + o; process.on('message', (m) => { o += m.jump; process.send('ok'); }); process.channel?.unref?.();");
  const api = http.createServer(admin), apiPort = await listen(api);
  const port = await freePort();
  let kid = null;
  const site = {
    dir, data, api,
    get kid() { return kid; },
    async get(p) {
      const t = performance.now();
      const r = await fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
      const body = await r.text();
      return { status: r.status, s: (performance.now() - t) / 1000, body, h: r.headers };
    },
    /** Goi tu do (POST, dau yeu cau rieng): site.call('/api/visit', { method: 'POST', body }). Tra Response. */
    call: (p, init = {}) => fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...init }),
    get url() { return `http://127.0.0.1:${port}`; },
    health: async () => JSON.parse((await site.get('/healthz')).body),
    jump: (ms) => new Promise((r) => { kid.once('message', r); kid.send({ jump: ms }); }),
    async start(more = {}) {
      kid = fork(path.join(dir, 'server.mjs'), [], {
        cwd: dir, stdio: ['ignore', 'ignore', 'ignore', 'ipc'], execArgv: ['--import', pathToFileURL(clock).href],
        env: { ...process.env, PORT: String(port), ASPNETCORE_PORT: '', HTTP_PLATFORM_PORT: '', PP_API: `http://127.0.0.1:${apiPort}`, PP_LIVE_FORMS: '', PP_API_WAIT_MS: '', PP_API_REST_MS: '', PP_COPY_DIR: path.join(data, 'api-copy'), ...env, ...more },
      });
      for (let i = 0; i < 200; i++) { try { if ((await site.get('/healthz')).status === 200) return; } catch { /* chua len */ } await new Promise((r) => setTimeout(r, 50)); }
      throw new Error('web khong khoi dong duoc');
    },
    async stop() {
      if (kid && kid.exitCode === null && kid.signalCode === null) { const gone = new Promise((r) => kid.once('exit', r)); kid.kill(); await gone; }
    },
    async close() {
      await site.stop(); api.closeAllConnections(); api.close();
      fs.rmSync(path.join(dir, 'public'), { force: true, recursive: false }); // chi go lien ket, khong dung vao public that
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
  return site;
}
