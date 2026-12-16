// Tieu de + mo ta TU DONG cho trang du an / can ho khi Admin chua nhap (port tu theme WP Resi, inc/seo-listing-meta.php, 20/11/2026).
// Quy tac: gia tri Admin nhap (seoTitle -> metaTitle -> title bai viet) LUON thang; chi khi trong moi dung ham o day.
import { priceTop } from './util.mjs';
const CJK = /[぀-ヿ一-鿿]/;
const NON_ASCII = /[^\x00-\x7F]/;
const deaccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

export const trimValue = (v) => String(v || '').trim().replace(/[\s 　.。,，、;；:：]+$/u, '');

export function districtLabel(row, lang) {
  const name = String(row.districtName || '').trim();
  if (lang === 'vi') return name || String(row.districtNameEn || '').trim();
  if (lang === 'ja' && CJK.test(name)) return name;
  const en = deaccent(String(row.districtNameEn || name).trim()).replace(/\s+district$/i, '').trim();
  return en ? en + ' District' : '';
}
export function provinceLabel(row, lang) {
  const p = String(row.provinceName || '').trim();
  if (lang === 'vi') return p || 'Hà Nội';
  if (lang === 'ja') return CJK.test(p) ? p : 'ハノイ';
  return p && !NON_ASCII.test(p) ? p : 'Hanoi';
}
export function bedLabel(n, lang) {
  if (n <= 0) return lang === 'ja' ? 'スタジオ' : 'Studio';
  if (lang === 'en') return `${n}-Bedroom`;
  if (lang === 'ja') return `${n}ベッドルーム`;
  return `${n} Phòng Ngủ`;
}
export const money = (v, lang) => Math.round(v).toLocaleString(lang === 'vi' ? 'de-DE' : 'en-US');

export function pickTitle(cands, max = 70) {
  const c = cands.map((x) => String(x || '').trim()).filter(Boolean);
  return c.find((x) => [...x].length <= max) || c[c.length - 1] || '';
}
export function fitSentences(sents, max, glue = ' ') {
  let out = '';
  sents.map((s) => String(s || '').trim()).filter(Boolean).forEach((s, i) => {
    const t = out ? out + glue + s : s;
    if ([...t].length <= max) out = t;
    else if (i === 0) out = [...s].slice(0, max - 1).join('').replace(/\s+\S*$/, '') + '…';
  });
  return out;
}
export function romanizeAddress(a) {
  let s = String(a || '').trim().replace(/^S[ốo]\s+/u, 'No. ');
  for (const [f, t] of [['Hà Nội', 'Hanoi'], ['Hồ Chí Minh', 'Ho Chi Minh City'], ['Ngõ ', 'Alley '], ['Ngách ', 'Lane '], ['đường ', ''], ['Đường ', '']]) s = s.split(f).join(t);
  return deaccent(s);
}
/** Dia chi dung ngon ngu: en chi nhan chu Latin khong dau, ja chu Nhat/Latin; con lai -> tieng Viet bo dau. */
export function addressFor(lang, own, other = '') {
  const ok = (s) => s && (lang === 'ja' ? (CJK.test(s) || !NON_ASCII.test(s)) : !NON_ASCII.test(s));
  if (lang === 'vi') return trimValue(own);
  if (ok(own)) return trimValue(own);
  if (ok(other)) return trimValue(other);
  return trimValue(own ? romanizeAddress(own) : '');
}

/** Chuoi loai phong cua du an ("Studio, 1 phòng ngủ", CSDL chi co tieng Viet) -> ngon ngu trang; gap token la -> ''. */
export function bedsList(raw, lang) {
  const r = trimValue(raw);
  if (!r || lang === 'vi') return r;
  const out = [];
  for (const tok of r.split(/\s*,\s*/u).filter(Boolean)) {
    let m;
    if (/^studio$/iu.test(tok)) out.push(lang === 'ja' ? 'スタジオ' : 'Studio');
    else if ((m = tok.match(/^(\d+)\s*(?:phòng ngủ|pn|bedrooms?)$/iu))) { const n = Number(m[1]); out.push(lang === 'ja' ? `${n}ベッドルーム` : `${n} ${n === 1 ? 'bedroom' : 'bedrooms'}`); }
    else return '';
  }
  return out.join(lang === 'ja' ? '、' : ', ');
}

/** "Số 458 Minh Khai, Hai Bà Trưng, Hà Nội" -> "458 Minh Khai"; '' khi khong co so nha hoac ten toa da chua dia chi ("11 Tôn Thất Thiệp"). */
function viStreet(address, name) {
  const s = String(address || '').split(',')[0].trim().replace(/^(số|so)\s+/iu, '').replace(/\s+/g, ' ');
  if (!s || !/\d/.test(s) || [...s].length > 30) return '';
  const n = (x) => deaccent(x).toLowerCase().replace(/[^a-z0-9]+/g, '');
  return n(name).includes(n(s)) ? '' : s;
}

export function projectTitle(pd, lang) {
  let name = String(pd.projectName || '').trim();
  if (!name) return '';
  // 15/12/2026 (= theme WP 0d31e0a): en/ja bo dau tieng Viet trong ten ("1/19 Liễu Giai Apt"); ten da co "Apartment(s)"/"Apt" -> khong ghep them "Apartments".
  if (lang !== 'vi' && /[^\x00-\x7F]/.test(name) && !/[\u3040-\u30ff\u3400-\u9fff]/u.test(name)) name = deaccent(name);
  const dist = districtLabel(pd, lang), prov = provinceLabel(pd, lang), brand = ' | Property Plus';
  let lead, locs;
  if (lang === 'en') { lead = /\b(apartments?|apts?\.?)$/i.test(name) ? `${name} for Rent` : `${name} Apartments for Rent`; locs = [[dist, prov].filter(Boolean).join(', '), dist]; }
  else if (lang === 'ja') { lead = `${name} 賃貸アパート`; locs = [[prov, dist].filter(Boolean).join(' '), prov]; }
  else {
    // 16/12/2026: Search Console 90 ngay - nguoi tim go "cho thue can ho / chung cu {ten}" va dia chi ("chung cu mipec long bien",
    // "11 ton that thiep") -> "Cho Thue Can Ho Chung Cu|Dich Vu {ten} - {so nha duong}, {quan}" (projectResiType 2 = chung cu, 1 = can ho dich vu;
    // cung kieu tieu de Admin da dat cho 9 toa 15/12). Cu: "Can Ho Cho Thue Tai {ten} - Quan X, Ha Noi".
    const t = Number(pd.projectResiType);
    const kind = /^(chung cư|căn hộ|cc\b)/iu.test(name) ? '' : t === 2 ? 'Chung Cư ' : t === 1 ? 'Dịch Vụ ' : '';
    lead = `Cho Thuê Căn Hộ ${kind}${name}`;
    const d = dist.replace(/^(quận|huyện|thị xã)\s+/iu, '');
    const street = viStreet(pd.address, name);
    locs = [street && d ? `${street}, ${d}` : '', street, [d, prov].filter(Boolean).join(', '), d];
  }
  const c = [];
  for (const loc of locs) if (loc) c.push(`${lead} - ${loc}${brand}`, `${lead} - ${loc}`);
  c.push(lead + brand, lead);
  return pickTitle(c, 70);
}

/** facts: { total, min, max } (tu chi muc, day du nen co khoang gia that). */
export function projectDescription(pd, lang, facts = {}, address = '') {
  const name = String(pd.projectName || '').trim();
  if (!name) return '';
  const addr = address;
  const beds = bedsList(pd.beedRoom, lang), areas = trimValue(pd.areas);
  const { total = 0, min = 0, max = 0 } = facts;
  const range = total > 0 && max > 0 ? (min > 0 && min < max ? [money(min, lang), money(max, lang)] : [money(max, lang)]) : null;
  if (lang === 'en') {
    return fitSentences([
      `Apartments for rent at ${name}${addr ? ', ' + addr : ''}.`,
      total > 0 ? `${total} ${total === 1 ? 'apartment' : 'apartments'} available${range ? (range.length === 2 ? `, from $${range[0]} to $${range[1]}/month` : `, $${range[0]}/month`) : ''}.` : '',
      [beds, areas].filter(Boolean).join(', ') ? [beds, areas].filter(Boolean).join(', ') + '.' : '',
      'Real photos, free advice and fast quotes - Property Plus.',
    ], 160);
  }
  if (lang === 'ja') {
    const spec = [beds ? '間取りは' + beds : '', areas ? '面積は' + areas : ''].filter(Boolean);
    return fitSentences([
      `${name}の賃貸アパート情報です。${addr ? '所在地は' + addr + 'です。' : ''}`,
      total > 0 ? `現在${total}件を掲載しております${range ? (range.length === 2 ? `（月額$${range[0]}〜$${range[1]}）` : `（月額$${range[0]}）`) : ''}。` : '',
      spec.length ? spec.join('、') + 'です。' : '',
      '無料のご相談・お見積もりを承っております（Property Plus）。',
    ], 130, '');
  }
  const spec = [beds, areas ? 'diện tích ' + areas : ''].filter(Boolean);
  return fitSentences([
    `Cho thuê căn hộ tại ${name}${addr ? ', ' + addr : ''}.`,
    total > 0 ? `Hiện có ${total} căn đang cho thuê${range ? (range.length === 2 ? `, giá từ $${range[0]} đến $${range[1]}/tháng` : `, giá $${range[0]}/tháng`) : ''}.` : '',
    spec.length ? spec.join(', ') + '.' : '',
    'Ảnh thật, tư vấn miễn phí, báo giá nhanh - Property Plus.',
  ], 160);
}

export function apartmentTitle(d, lang) {
  const name = String(d.projectName || d.buildingName || '').trim();
  const id = Number(d.apartmentId) || 0;
  const idtxt = id ? ` (ID ${id})` : '';
  const bed = bedLabel(Number(d.bedRoomQty) || 0, lang), price = Number(d.price) || 0, dist = districtLabel(d, lang);
  const top = priceTop(d.priceTo ?? d.offerPriceTo, price); // khoang gia (Admin "Giá USD từ – đến")
  const upto = top ? '–' + money(top, lang) : '';
  let lead, m;
  if (lang === 'en') { lead = `${bed} Apartment for Rent at ${name}`; m = price ? `$${money(price, lang)}${upto}/month` : ''; }
  else if (lang === 'ja') { lead = `${name} ${bed} 賃貸アパート`; m = price ? `月額$${money(price, lang)}${top ? '〜$' + money(top, lang) : ''}` : ''; }
  else { lead = `Cho Thuê Căn Hộ ${bed} Tại ${name}`; m = price ? `$${money(price, lang)}${upto}/Tháng` : ''; }
  const c = [];
  if (dist && m) c.push(`${lead} - ${dist} - ${m}${idtxt}`);
  if (m) c.push(`${lead} - ${m}${idtxt}`);
  c.push(lead + idtxt);
  return pickTitle(c, 72);
}

export function apartmentDescription(d, lang, address = '') {
  const name = String(d.projectName || '').trim();
  const beds = Number(d.bedRoomQty) || 0, baths = Number(d.bathRoomQty) || 0, area = Number(d.area) || 0, price = Number(d.price) || 0;
  const top = priceTop(d.priceTo ?? d.offerPriceTo, price);
  const dist = districtLabel(d, lang);
  if (lang === 'en') {
    return fitSentences([
      `${bedLabel(beds, lang)} apartment for rent at ${name}${dist ? ', ' + dist : ''}${price ? `, $${money(price, lang)}${top ? '–$' + money(top, lang) : ''}/month` : ''}.`,
      [area ? `${area} m²` : '', baths ? `${baths} ${baths === 1 ? 'bathroom' : 'bathrooms'}` : ''].filter(Boolean).join(', ') ? [area ? `${area} m²` : '', baths ? `${baths} ${baths === 1 ? 'bathroom' : 'bathrooms'}` : ''].filter(Boolean).join(', ') + '.' : '',
      address ? `Address: ${address}.` : '',
      'Real photos and free viewings with Property Plus.',
    ], 160);
  }
  if (lang === 'ja') {
    return fitSentences([
      `${name}の${bedLabel(beds, lang)}賃貸アパートです${price ? `（月額$${money(price, lang)}${top ? '〜$' + money(top, lang) : ''}）` : ''}。`,
      [area ? `面積${area}m²` : '', baths ? `バスルーム${baths}室` : ''].filter(Boolean).length ? [area ? `面積${area}m²` : '', baths ? `バスルーム${baths}室` : ''].filter(Boolean).join('、') + 'です。' : '',
      dist ? `所在地は${dist}です。` : '',
      '実際の写真をご覧いただけます。内見のご予約は無料です（Property Plus）。',
    ], 130, '');
  }
  return fitSentences([
    `Cho thuê căn hộ ${bedLabel(beds, lang).toLowerCase()} tại ${name}${dist ? ', ' + dist : ''}${price ? (top ? `, giá từ $${money(price, lang)} đến $${money(top, lang)}/tháng` : `, giá $${money(price, lang)}/tháng`) : ''}.`,
    [area ? `Diện tích ${area} m²` : '', baths ? `${baths} phòng tắm` : ''].filter(Boolean).join(', ') ? [area ? `Diện tích ${area} m²` : '', baths ? `${baths} phòng tắm` : ''].filter(Boolean).join(', ') + '.' : '',
    address ? `Địa chỉ: ${address}.` : '',
    'Ảnh thật, xem nhà miễn phí cùng Property Plus.',
  ], 160);
}
