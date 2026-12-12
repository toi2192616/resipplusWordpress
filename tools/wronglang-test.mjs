// Ca thu nhanh cho wrongLang() (src/detail-parts.mjs): chu tieng Viet hien nham tren trang EN/JA thi an ca muc.
// Chay: node tools/wronglang-test.mjs   (thoat ma 1 neu co ca sai)
import { wrongLang, langSignals } from '../src/detail-parts.mjs';

const cases = [
  // [ngon ngu trang, doan van, mong doi (true = an)]
  ['en', 'Có  tòa Đông ( East) và tòa Tây ( West)', true], // can 5942, loi goc
  ['ja', 'Có  tòa Đông ( East) và tòa Tây ( West)', true],
  ['vi', 'Có  tòa Đông ( East) và tòa Tây ( West)', false],
  ['en', 'Tiếng Anh & Tiếng Nhật', true],
  ['en', 'Tòa nhà căn hộ dịch vụ', true],
  ['en', '02 tòa tháp, 30 tầng', true],
  ['en', '<p>Căn hộ dịch vụ cao cấp nằm ở trung tâm quận Ba Đình, gần hồ Tây.</p>', true],
  ['en', 'A cosy café on the ground floor, and a résumé of the services below.', false],
  ['en', 'Located at 54 Liễu Giai street in Ba Đình district, the building is close to Lotte Center.', false],
  ['en', 'Near Hồ Tây and Văn Miếu', false],
  ['en', 'Speak English & Japanese', false],
  ['en', 'Nguyễn Chí Thanh', false],
  ['en', '6 times/week', false],
  ['ja', 'ハノイ中心部のサービスアパートです。周辺にはPhố Ngon 37などのベトナム料理店がございます。', false],
  ['ja', 'ロッテセンターの近くにあり、Xèo xọ、Phố Ngon、Quán mỳ Nhật Bản Marugame Seimenなどのお店がございます。', false],
  ['ja', 'Căn hộ dịch vụ cao cấp', true],
  ['ja', 'Tiếng Anh & Tiếng Nhật', true],
  ['ja', 'Serviced apartment in Ba Dinh', false], // tieng Anh khong dau tren trang JA: khong thuoc quy tac nay
  ['ja', '英語＆日本語', false],
  ['en', '', false],
];

let bad = 0;
for (const [lang, text, want] of cases) {
  const got = wrongLang(lang, text);
  const ok = got === want;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'SAI'} [${lang}] ${want ? 'an ' : 'hien'} ${JSON.stringify(langSignals(text))} ${text.slice(0, 70)}`);
}
console.log(bad ? `${bad} ca sai` : `tat ca ${cases.length} ca dung`);
process.exit(bad ? 1 : 0);
