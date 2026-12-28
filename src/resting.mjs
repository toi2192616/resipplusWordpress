// 9 toa doi chung (muc "rest" trong data/blog-homes.json, CLAUDE.md cua du an): het ngay `until` (gio Ha Noi) thi khong doi chu, khong them link toi cac toa nay.
// Qua ngay do moi noi tu ap dung, khong phai sua ma. Dung cho: khoi can trong bai blog (viec 49), so tang (viec 63 phan B).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'blog-homes.json');
export const hanoiDay = (ms) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

/** Ma cac toa dang giu nguyen hom nay (het ngay until gio Ha Noi thi thoi). */
export const restingTowers = (rest, now = Date.now()) => (rest?.until && hanoiDay(now) <= rest.until ? rest.pids || [] : []);

let table;
const conf = () => { if (table === undefined) { try { table = JSON.parse(fs.readFileSync(FILE, 'utf8')).rest || null; } catch (e) { console.warn('[resting]', e.message); table = null; } } return table; };
/** Toa nay co dang giu nguyen khong. */
export const isResting = (pid, now = Date.now()) => restingTowers(conf(), now).includes(Number(pid));

// Trang da sua 23/12/2026 dang cho do ngay 21-22/01/2027 (Web Resi 28/12): giu nguyen H1, het ngay `until` tu ap dung viec 73.
export const HOLD = { until: '2027-01-22', pids: ['vi:328'] };
export const h1OnHold = (lang, pid, now = Date.now()) => restingTowers(HOLD, now).includes(`${lang}:${Number(pid)}`);
