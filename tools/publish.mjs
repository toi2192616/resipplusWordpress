// Dong goi ban "copy la chay" cho Windows Server + IIS (Dev A: copy thu muc, tao site IIS tro vao, chay).
//   node tools/publish.mjs            -> publish/resi-new/  +  publish/resi-new-YYYYMMDD-<commit>.zip
// Goi gom: file DA COMMIT can de chay (server.mjs, src/, public/, data/, seo/) + node.exe dang dung + web.config (ASP.NET Core
// Module V2 bat node) + huong dan. Khong lay ban nhap chua commit, cong cu, tai lieu thiet ke. Thu muc publish/ nam trong .gitignore.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'publish');
const APP = path.join(OUT, 'resi-new');
const KEEP = /^(server\.mjs|package\.json|src\/|public\/|data\/|seo\/)/;
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });

// 1) Chi dong goi dung ban da commit: file can chay ma con sua do -> dung lai (tranh goi nham code dang lam).
const dirty = git('status', '--porcelain', '-z').split('\0').filter(Boolean)
  .filter((l) => !l.startsWith('??')).map((l) => l.slice(3)).filter((f) => KEEP.test(f));
if (dirty.length && !process.argv.includes('--force')) {
  console.error('Con file chua commit, commit truoc roi publish (hoac them --force):\n  ' + dirty.join('\n  '));
  process.exit(1);
}
const files = git('ls-files', '-z').split('\0').filter((f) => f && KEEP.test(f));
const sha = git('rev-parse', '--short', 'HEAD').trim();
const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');

// 2) Chep vao publish/resi-new (xoa ban dong goi cu - thu muc nay chi chua san pham dong goi).
fs.rmSync(APP, { recursive: true, force: true });
for (const f of files) {
  const to = path.join(APP, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, f), to);
}
// Chi muc can ho dung san (khong commit) -> lan chay dau ban do du toa ngay; server tu lam moi sau do.
const idx = path.join(ROOT, 'data', 'apt-index.json');
if (fs.existsSync(idx)) fs.copyFileSync(idx, path.join(APP, 'data', 'apt-index.json'));
fs.copyFileSync(process.execPath, path.join(APP, 'node.exe'));
fs.copyFileSync(path.join(ROOT, 'deploy', 'iis', 'web.config'), path.join(APP, 'web.config'));
// Huong dan: UTF-8 co BOM de Notepad tren Windows Server cu doc dung tieng Viet.
const bom = (s) => '\uFEFF' + s.replace(/\r?\n/g, '\r\n');
fs.writeFileSync(path.join(APP, 'HUONG-DAN-IIS.txt'), bom(fs.readFileSync(path.join(ROOT, 'deploy', 'iis', 'HUONG-DAN-IIS.txt'), 'utf8')));
fs.writeFileSync(path.join(APP, 'CHAY-THU.bat'), [
  '@echo off', 'cd /d "%~dp0"', 'echo PropertyPlus Resi - chay thu khong qua IIS: http://localhost:3200',
  'set PP_NOINDEX=1', 'set NODE_ENV=production', 'node.exe server.mjs', 'pause', '',
].join('\r\n'));
fs.mkdirSync(path.join(APP, 'logs'), { recursive: true });
fs.writeFileSync(path.join(APP, 'logs', 'README.txt'), 'Log cua node khi bat stdoutLogEnabled="true" trong web.config.\r\n');
fs.writeFileSync(path.join(APP, 'PHIEN-BAN.txt'), bom([
  `Nhanh Resi-new, commit ${sha} (${git('log', '-1', '--format=%s').trim()})`,
  `Dong goi: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`,
  `Node ${process.version} (node.exe kem theo)`, '',
].join('\n')));

// 3) Nen zip (tar.exe co san tu Windows 10 / Server 2019).
const zip = path.join(OUT, `resi-new-${day}-${sha}.zip`);
fs.rmSync(zip, { force: true });
// Duong dan tuong doi (cwd = publish/): tar.exe doc tham so kieu ANSI -> hong voi thu muc co dau ("Thiết kế lại web Resi").
execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', path.basename(zip), 'resi-new'], { cwd: OUT });
// Ban de Dev A tai tu GitHub (yeu cau 6/12): ten CO DINH deploy/iis/resi-new.zip, moi lan publish ghi de -> commit + push file nay.
// Phien ban nam trong PHIEN-BAN.txt ben trong zip. Repo CONG KHAI: goi chi co code da cong khai + node.exe + du lieu API cong khai.
const PUB = path.join(ROOT, 'deploy', 'iis', 'resi-new.zip');
fs.copyFileSync(zip, PUB);
const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
console.log(`OK: ${files.length} file + node.exe -> ${APP}`);
console.log(`ZIP: ${zip} (${mb(fs.statSync(zip).size)})`);
console.log(`Ban cho GitHub: deploy/iis/resi-new.zip -> git add deploy/iis/resi-new.zip, commit, push`);
