// Loai dia diem (SpecialLocationType o backend): MOT bang cho trang dia diem (place-parts.mjs) va khoi "Quanh toa nha" (models.mjs, detail-parts.mjs, faq.mjs).
// 27/12/2026 (viec 54): truoc do hai noi hai bang, khoi "Quanh toa nha" ghi loai 5 (shop nho) la truong hoc, loai 10 (tiem mong) la ngan hang va bo loai 16.
// [vi, en, ja]. Them loai moi o backend thi them o day.
export const PLACE_TYPES = {
  1: ['Bệnh viện', 'Hospital', '病院'], 2: ['Phòng khám', 'Clinic', 'クリニック'], 3: ['Nhà hàng', 'Restaurant', 'レストラン'], 4: ['Nhà hàng & bar', 'Restaurant & bar', 'レストラン・バー'],
  5: ['Cửa hàng nhỏ', 'Small shop', '小さなお店'], 6: ['Quán mì', 'Noodle shop', '麺料理店'], 7: ['Nha khoa', 'Dental clinic', '歯科クリニック'], 8: ['Cà phê', 'Café', 'カフェ'],
  9: ['Cắt tóc', 'Hair salon', 'ヘアサロン'], 10: ['Tiệm móng', 'Nail salon', 'ネイルサロン'], 11: ['Giặt là', 'Laundry', 'ランドリー'], 12: ['Siêu thị', 'Supermarket', 'スーパーマーケット'],
  13: ['Chợ', 'Market', '市場'], 14: ['Khách sạn', 'Hotel', 'ホテル'], 15: ['Phòng gym', 'Gym', 'フィットネスジム'], 16: ['Trường học', 'School', '学校'],
  17: ['Cơm trưa văn phòng', 'Office lunch', 'ランチ・定食'], 18: ['Karaoke', 'Karaoke', 'カラオケ'], 19: ['Massage & xông hơi', 'Massage & sauna', 'マッサージ・サウナ'],
  50: ['Khu vực nổi tiếng', 'Popular area', '人気エリア'], 51: ['Khu vực gợi ý', 'Suggested area', 'おすすめエリア'],
};
/** Nhan trong khoi "Quanh toa nha": bon loai viet ngan hon trang dia diem (giu chu dang hien). Loai khong co o day (17, 18, 50, 51) thi khoi nay khong hien. */
export const FACILITY = {
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19].map((k) => [k, PLACE_TYPES[k]])),
  4: ['Nhà hàng & bar', 'Bar', 'バー'], 9: ['Cắt tóc', 'Barber', '理容室'], 15: ['Phòng gym', 'Gym', 'ジム'], 19: ['Massage & xông hơi', 'Massage & sauna', 'マッサージ＆サウナ'],
};
