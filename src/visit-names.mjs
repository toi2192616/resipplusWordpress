// Viec 83: loai trang + ten trang hien tren man "Do khach" cua Admin Resi ([loai, ten] cho layout({ visit })). Ten uu tien tieng Viet o ca ba ngon ngu;
// Admin tu them "trang Anh", "trang Nhat". Khong bao gio co so phong, ma can, tang hay chu khach go. Khong goi Admin: chi dung thu da co trong goi hoac bo nho.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { viBuildingName, districtName } from './apt-index.mjs';
import { areaPages } from './area-links.mjs';
import { postById } from './post-list.mjs';
import { isStudio } from './util.mjs';

const building = (pid, name) => viBuildingName(pid) || String(name || '').trim();
export const projectVisit = (id, name) => { const n = building(id, name); return ['Unit', /^(tòa|toà)\s/i.test(n) ? n : `Tòa ${n}`]; };
export const unitVisit = (m) => ['Unit', `${m.beds > 0 ? `Căn ${m.beds} phòng ngủ` : isStudio(m) ? 'Căn studio' : 'Căn hộ'}, tòa ${building(m.pid, m.name).replace(/^(tòa|toà)\s+/i, '')}`];
/** title = ten bai o ngon ngu dang xem, dung khi web chua doc danh sach bai tieng Viet. */
export const blogVisit = (id, title) => ['Blog', `Blog: ${postById('vi', id)?.title || title}`];

let menu = null;
function menuLabel(id) {
  if (!menu) {
    menu = new Map();
    try {
      const vi = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'menu-fallback.json'), 'utf8')).vi;
      for (const x of [...(vi.apartmentLuxury || []), ...(vi.apartmentType || [])]) menu.set(Number(x.id), String(x.subTitle || '').trim());
    } catch (e) { console.warn('[visit]', e.message); }
  }
  return menu.get(Number(id)) || '';
}
/** province, alias = phan dia chi; id = ma trang o Admin; district = slug quan neu trang chi gom mot quan; label = ten o ngon ngu dang xem. */
export function listVisit({ province = '', alias = '', id = 0, district = '', label = '' }) {
  const q = district && alias ? districtName(district, 'vi').replace(/^(quận|huyện)\s+/i, '') : '', area = areaPages().find((x) => x.id === Number(id))?.label.vi || '';
  return ['List', !province ? 'Danh sách căn hộ' : !alias ? 'Danh sách căn hộ Hà Nội' : q ? `Danh sách căn hộ ${q}`
    : area ? `Danh sách ${area.replace(/^C/, 'c')}` : `Danh sách: ${menuLabel(id) || String(label).trim() || alias}`];
}
