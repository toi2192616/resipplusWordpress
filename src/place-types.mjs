// Loai dia diem (SpecialLocationType o backend): MOT bang cho trang dia diem (place-parts.mjs) va khoi "Quanh toa nha" (models.mjs, detail-parts.mjs, faq.mjs).
// 27/12/2026 (viec 54): truoc do hai noi hai bang, khoi "Quanh toa nha" ghi loai 5 (shop nho) la truong hoc, loai 10 (tiem mong) la ngan hang va bo loai 16.
// [vi, en, ja]. Them loai moi o backend thi them o day.
export const VET = 101; // thu y: backend khong co loai nay, web tu tach theo ten (realType)
export const PLACE_TYPES = {
  1: ['Bệnh viện', 'Hospital', '病院'], 2: ['Phòng khám', 'Clinic', 'クリニック'], 3: ['Nhà hàng', 'Restaurant', 'レストラン'], 4: ['Nhà hàng & bar', 'Restaurant & bar', 'レストラン・バー'],
  5: ['Cửa hàng nhỏ', 'Small shop', '小さなお店'], 6: ['Quán mì', 'Noodle shop', '麺料理店'], 7: ['Nha khoa', 'Dental clinic', '歯科クリニック'], 8: ['Cà phê', 'Café', 'カフェ'],
  9: ['Cắt tóc', 'Hair salon', 'ヘアサロン'], 10: ['Tiệm móng', 'Nail salon', 'ネイルサロン'], 11: ['Giặt là', 'Laundry', 'ランドリー'], 12: ['Siêu thị', 'Supermarket', 'スーパーマーケット'],
  13: ['Chợ', 'Market', '市場'], 14: ['Khách sạn', 'Hotel', 'ホテル'], 15: ['Phòng gym', 'Gym', 'フィットネスジム'], 16: ['Trường học', 'School', '学校'],
  17: ['Cơm trưa văn phòng', 'Office lunch', 'ランチ・定食'], 18: ['Karaoke', 'Karaoke', 'カラオケ'], 19: ['Massage & xông hơi', 'Massage & sauna', 'マッサージ・サウナ'],
  50: ['Khu vực nổi tiếng', 'Popular area', '人気エリア'], 51: ['Khu vực gợi ý', 'Suggested area', 'おすすめエリア'],
  [VET]: ['Thú y', 'Veterinary clinic', '動物病院'],
};
/** Nhan trong khoi "Quanh toa nha": ba loai viet ngan hon trang dia diem (giu chu dang hien). Loai khong co o day (17, 50, 51) thi khoi nay khong hien; hien bao nhieu noi: nearPlaces. */
export const FACILITY = {
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, VET].map((k) => [k, PLACE_TYPES[k]])),
  9: ['Cắt tóc', 'Barber', '理容室'], 15: ['Phòng gym', 'Gym', 'ジム'], 19: ['Massage & xông hơi', 'Massage & sauna', 'マッサージ＆サウナ'],
};

// ---------- Loai that va "diem gan nhat" (viec 57, 27/12/2026): MOT quy tac cho khoi "Quanh toa nha", cau hoi thuong gap, the tren ban do, trang dia diem ----------
// Admin xep nham loai (phong kham thu y = benh vien, nha khoa = phong kham) nen phai xet them ten, o ca ba thu tieng.
const MED = [1, 2, 7], has = (re, name) => re.test(String(name || '').normalize('NFC'));
const VET_RE = /veterinar|(?<!\p{L})pet(?:s|care)?(?!\p{L})|thú y|phòng khám thú|動物病院|獣医|ペット/iu;
const FLOWER = /flower market|chợ hoa(?!\p{L})|花市場/iu;
const DENTAL = /dental|dentist|nha khoa|răng|歯科|デンタル/i, GENERAL = /medical|đa khoa|メディカル|総合(?!歯科)/i; // "Sakura Medical & Dental Clinic" la phong kham da khoa
const MAXVALU = /max\s*valu|マックス\s*バリュ/i; // sieu thi AEON MaxValu (ma 453-468) Admin ghi loai 13 (Cho); Admin doi thanh 12 thi quy tac nay khong con viec gi
/** Loai de hien thi: noi kham thu y ghi loai y te -> VET; AEON MaxValu ghi loai cho -> sieu thi; con lai giu loai cua Admin. */
export const realType = (type, name) => (MED.includes(Number(type)) && has(VET_RE, name) ? VET : Number(type) === 13 && has(MAXVALU, name) ? 12 : Number(type));
const nameOf = (x) => x.raw || x.name; // raw: ten Admin con dau tieng Viet (ban EN / JA hien ten bo dau: "Cho Hoa Binh" khong phai cho hoa)
const isDental = (x) => x.type === 7 || ([1, 2].includes(x.type) && has(DENTAL, nameOf(x)) && !has(GENERAL, nameOf(x)));
const closest = (list, ok) => list.filter(ok).sort((a, b) => a.km - b.km)[0];
// list: ket qua models.nearby() (type da qua realType). Tra { place, type }: type = loai de lay nhan; undefined = khong co.
const pick = (type, place) => (place ? { place, type: type || place.type } : undefined);
/** Sieu thi gan nhat; khong co thi cho (khong tinh cho hoa). */
export const nearestShop = (list) => pick(12, closest(list, (x) => x.type === 12)) || pick(13, closest(list, (x) => x.type === 13 && !has(FLOWER, nameOf(x))));
/** Benh vien / phong kham gan nhat; khong co thi nha khoa. */
export const nearestCare = (list) => pick(0, closest(list, (x) => [1, 2].includes(x.type) && !isDental(x))) || pick(7, closest(list, isDental));
// ---------- Khoi "Quanh toa nha": toi da 10 noi (viec 80, Loi 29/12/2026); y te va truong tinh rieng, moi thu toi da 3 ----------
// Lay noi gan nhat trong km; nhom thieu thi de thieu, khong lay noi xa hon cho du. Loai khong co o day (shop nho 5, giat la 11, khach san 14, thu y)
// khong hien trong khoi, trang rieng van chay. each: moi loai mot noi truoc, con cho moi lay them. Thu tu nhom = thu tu trong danh sach.
const NEAR_GROUPS = [
  { types: [12, 13], max: 3, km: 1 },
  { types: [1, 2, 7], max: 3 },
  { types: [16], max: 3 }, // schools.mjs da gioi han 5 km
  { types: [3, 6, 8, 4], max: 3, km: 1 },
  { types: [15, 19, 18], max: 2, km: 1 },
  { types: [9, 10], max: 2, km: 1, each: true },
];
/** list: ket qua models.nearby(). Tra danh sach da chon, DUNG CHUNG cho danh sach, ban do, ba dong "gan nhat" va cau hoi thuong gap.
 *  rest: toa doi chung (resting.mjs) giu danh sach nhu truoc viec 80 (luc do khoi khong co loai 18). */
export function nearPlaces(list, rest = false) {
  if (rest) return list.filter((x) => x.type !== 18);
  return NEAR_GROUPS.flatMap(({ types, max, km = Infinity, each }) => {
    const all = list.filter((x) => types.includes(x.type) && x.km <= km).sort((a, b) => a.km - b.km);
    const first = each ? types.map((t) => all.find((x) => x.type === t)).filter(Boolean) : [];
    return [...new Set([...first, ...all])].slice(0, max).sort((a, b) => types.indexOf(a.type) - types.indexOf(b.type) || a.km - b.km);
  });
}
/** Nhan cua dong noi bat, theo type ma nearestShop / nearestCare tra ve. */
export const NEAREST = {
  12: ['Siêu thị gần nhất', 'Nearest supermarket', '最寄りのスーパー'], 13: ['Chợ gần nhất', 'Nearest market', '最寄りの市場'],
  1: ['Cơ sở y tế gần nhất', 'Nearest clinic or hospital', '最寄りの医療機関'], 2: ['Cơ sở y tế gần nhất', 'Nearest clinic or hospital', '最寄りの医療機関'],
  7: ['Nha khoa gần nhất', 'Nearest dental clinic', '最寄りの歯科クリニック'],
};
