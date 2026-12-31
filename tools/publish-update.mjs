// Dong goi ban CAP NHAT cho server dang chay (yeu cau Dev A 22/12/2026: "chi lay phan code thay doi, dung copy full project").
//   node tools/publish-update.mjs                 -> so HEAD voi ban WEB THAT dang chay (doc /healthz)
//   node tools/publish-update.mjs --from=78f52e2  -> chi ro ban dang chay (khi khong hoi duoc web that)
//   node tools/publish-update.mjs --to=<commit>   -> dong goi den 1 commit khac HEAD
// Ra: publish/resi-update-<from>-<to>.zip va deploy/iis/resi-update.zip (ten co dinh, commit + push file nay).
// Trong zip: dung cac file code khac ban dang chay (dat san dung thu muc, giai nen de len thu muc web) + PHIEN-BAN.txt + DOC-TRUOC.txt.
// KHONG BAO GIO co web.config, node.exe, du lieu server tu ghi (data/apt-index.json...). Goi tinh tu ban DANG CHAY nen bo qua 1-2 goi
// van du. Noi dung lay tu commit (git), khong lay file dang sua do. Goi day du (server moi, doi node.exe): tools/publish.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'publish');
const KEEP = /^(server\.mjs|package\.json|src\/|public\/|data\/|seo\/)/;
const SERVER_OWN = /^data\/((api-copy|inline-img)\/|indexnow\.json|landing-canon\.json)/; // server tu ghi: khong bao gio dong goi (va khong bao xoa), ke ca khi lo commit
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=')[1] || '';
const gitBuf = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 });
const git = (...a) => gitBuf(...a).toString('utf8').trim();
const stop = (m) => { console.error('DUNG: ' + m); process.exit(1); };

let from = arg('from');
if (!from) {
  try {
    const j = await (await fetch('https://propertyplus.com.vn/healthz', { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'pp-publish' } })).json();
    from = (/commit ([0-9a-f]{7,40})/.exec(j.version || '') || [])[1] || '';
  } catch (e) { stop(`khong doc duoc /healthz (${e.message}); chay lai voi --from=<commit dang chay>`); }
  if (!from) stop('web that khong ghi commit trong /healthz; chay lai voi --from=<commit>');
}
const to = git('rev-parse', '--short', arg('to') || 'HEAD');
try { from = git('rev-parse', '--short', from); } catch { stop(`khong co commit ${from} trong repo, git fetch truoc`); }
try { git('merge-base', '--is-ancestor', from, to); } catch { stop(`${from} khong nam truoc ${to}: ban dang chay moi hon hoac khac nhanh`); }

const changed = [], removed = [];
for (const l of git('-c', 'core.quotepath=off', 'diff', '--no-renames', '--name-status', from, to).split('\n').filter(Boolean)) {
  const [st, f] = [l[0], l.slice(l.indexOf('\t') + 1)];
  if (KEEP.test(f) && !SERVER_OWN.test(f)) (st === 'D' ? removed : changed).push(f);
}
if (!changed.length && !removed.length) stop(`khong co file web nao thay doi tu ${from} den ${to}`);
const cfg = git('diff', '--name-only', from, to, '--', 'deploy/iis/web.config');

const name = `resi-update-${from}-${to}`, dir = path.join(OUT, name), zip = path.join(OUT, `${name}.zip`);
fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(zip, { force: true });
for (const f of changed) { const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, gitBuf('show', `${to}:${f}`)); }
const bom = (s) => '\uFEFF' + s.replace(/\r?\n/g, '\r\n');
const now = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
fs.writeFileSync(path.join(dir, 'PHIEN-BAN.txt'), bom(`Nhanh Resi-new, commit ${to} (${git('log', '-1', '--format=%s', to)})\nDong goi cap nhat: ${now}\nCap nhat tu ban ${from}\n`));
fs.writeFileSync(path.join(dir, 'DOC-TRUOC.txt'), bom([
  `GÓI CẬP NHẬT WEB RESI: ${from} -> ${to} (${now})`, '',
  `Chỉ dùng cho server đang chạy bản ${from} (xem propertyplus.com.vn/healthz). Gói KHÔNG có web.config và node.exe.`, '',
  '1. Giải nén, chép đè tất cả vào thư mục web đang chạy (cùng cấp với server.mjs).',
  removed.length ? '2. Xóa các file ở mục "FILE CẦN XÓA" bên dưới.\n3. Recycle app pool.' : '2. Recycle app pool.',
  `${removed.length ? 4 : 3}. Mở /healthz: "version" phải ghi commit ${to}. Báo Web Resi kiểm.`, '',
  cfg ? '*** web.config mẫu có thay đổi trong bản này: hỏi Web Resi trước khi sửa web.config trên server. ***\n' : '',
  `FILE THAY ĐỔI (${changed.length}):`, ...changed.map((f) => '  ' + f), '',
  removed.length ? `FILE CẦN XÓA (${removed.length}):\n${removed.map((f) => '  ' + f).join('\n')}\n` : 'Không có file cần xóa.', '',
  'NỘI DUNG:', ...git('log', '--no-merges', '--format=%h %s', `${from}..${to}`, '--', 'server.mjs', 'package.json', 'src', 'public', 'data', 'seo').split('\n').map((s) => '  ' + s), '',
].join('\n')));
execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', `../${name}.zip`, ...fs.readdirSync(dir)], { cwd: dir });
fs.copyFileSync(zip, path.join(ROOT, 'deploy', 'iis', 'resi-update.zip'));
console.log(`OK: ${from} -> ${to}: ${changed.length} file, xoa ${removed.length}${cfg ? ', CHU Y web.config mau co doi' : ''}`);
console.log(`ZIP: publish/${name}.zip (${(fs.statSync(zip).size / 1024).toFixed(0)} KB) = deploy/iis/resi-update.zip`);
