# Thay đổi dữ liệu trong Admin — 29/11/2026 (Dev B)

Bản gốc đầy đủ (JSON từ API, trước khi sửa) lưu ngoài kho mã: `D:/SoureceCode/PropertyOfficeWordPree/deliverables/admin-backup-2026-11-29/` (không đưa lên GitHub vì có ảnh nhúng vài MB). Cách lưu: hộp thoại ngôn ngữ của bài blog, chỉ lưu khi SHA-1 nội dung đang có = bản đã sao lưu; sau khi lưu đọc lại API, chỉ các trường dự định thay đổi.

## 1. Nâng cấp bài hướng dẫn tiếng Nhật / tiếng Anh (kế hoạch tuần 25–30/11)

Nội dung mới: `docs/content/blog-guides-2026-11-29/216_ja.html`, `216_en.html`, `217_ja.html`, `217_en.html`. Đường dẫn bài không đổi.

- **#216 Chợ đêm Hà Nội** — viết lại theo truy vấn Search Console (ハノイ ナイトマーケット 場所 / 時間 / 平日; bản JA đứng vị trí 13,8). Sửa lỗi bài cũ: "chợ đêm Đồng Xuân" và "chợ đêm phố cổ" là một chợ (chỉ tối thứ 6–CN, Hàng Đào → chợ Đồng Xuân, khoảng 1 km); chợ hoa Quảng Bá họp khoảng 23h–6h (bài cũ 2h–4h); Long Biên không có giờ chính thức. Có bảng tra nhanh, mục "ngày thường", giá tham khảo, nguồn (Vietnam Tourism 14/10/2026, Báo Chính phủ 16/2/2026, Vietnam Airlines), link nội bộ khu vực.
- **#217 Căn hộ dịch vụ** — viết lại: định nghĩa, khác chung cư, dịch vụ thường kèm (mẫu 12 căn đang đăng, 11 có dữ liệu: phí quản lý/internet/truyền hình cáp/dọn phòng/hotline 24/7 = 11/11, hotline Anh-Nhật 8/11, giặt là 8, bữa sáng 5), giá (1.615 căn ngày 29/11: < $800 619, $800–1.199 449, $1.200–1.999 350, $2.000–2.999 140, ≥ $3.000 57; khoảng $400–5.150; 1PN 971, 2PN 488, 3PN 129, ≥4PN 24). Bỏ 2–3 ảnh nhúng base64 (0,8–1,2 MB mỗi bản). Nhắm truy vấn サービスアパートメント とは / 意味, ハノイ サービスアパート 日本人 (234 lần hiển thị/3 tháng, 0 nhấp).
- Địa chỉ văn phòng theo trang Liên hệ: **tầng 4** toà Kinh Đô (bài cũ ghi tầng 6). Nhãn JA trên thẻ căn hộ là 「サービス付きアパート」.
- Đã xin Google lập chỉ mục lại 4 URL (29/11). Đo lại sau 2–4 tuần.

| Bài | Ngôn ngữ | Trường | Cũ | Mới |
|---|---|---|---|---|
| 216 | ja | Title | 訪問すべきハノイの4つの最高のナイトマーケット | ハノイのナイトマーケット｜場所・開催日・時間と楽しみ方 |
| 216 | ja | SubTitle | 訪問すべきハノイの4つの最高のナイトマーケット | 旧市街のナイトマーケットは金・土・日曜日のみの開催です。場所と時間の目安、平日の夜に訪れることができる市場をご紹介いたします。 |
| 216 | ja | MetaDescription | *(trống)* | ハノイのナイトマーケットの場所・開催日・時間をまとめました。旧市街の週末ナイトマーケット（金・土・日）、毎晩開かれるクアンバー花市場とロンビエン市場、お買い物の注意点をご紹介いたします。 |
| 216 | en | Title | 04 Best Night Markets In Hanoi To Visit | Hanoi Night Markets: Locations, Opening Days and Hours |
| 216 | en | SubTitle | 04 best night markets in Hanoi to Visit | The Old Quarter night market runs on Friday, Saturday and Sunday evenings only. Here is where and when to go, and which markets open on weekday nights. |
| 216 | en | MetaDescription | *(trống)* | Where and when to visit Hanoi night markets: the Old Quarter weekend market (Fri–Sun, about 6–11 pm), Quang Ba flower market and Long Bien market, with tips. |
| 217 | ja | Title | サービスアパートを借りる5つの理由 | サービスアパートメントとは？ハノイで借りるメリットと家賃の目安 |
| 217 | ja | SubTitle | 我が家のような快適さ、充実した設備、ホテルのようなサービスなど、サービスアパートがおすすめの5つの理由をご紹介いたします。 | サービスアパートメントの意味と一般の賃貸マンションとの違い、家賃に含まれるサービス、ハノイの家賃相場を当社掲載の1,615件のデータでご説明いたします。 |
| 217 | ja | MetaDescription | *(trống)* | サービスアパートメントとは何か、一般の賃貸マンションとの違い、家賃に含まれるサービスと家賃の目安を、当社に掲載中のハノイの1,615件のデータをもとにご説明いたします。 |
| 217 | en | Title | 5 Reasons for Renting a Serviced Apartments | What Is a Serviced Apartment? Benefits and Rents in Hanoi |
| 217 | en | SubTitle | 5 Reasons for Renting a Serviced Apartments | What a serviced apartment is, how it differs from a condominium, what is included in the rent and what it costs in Hanoi, based on 1,615 listings on our site. |
| 217 | en | MetaDescription | *(trống)* | What is a serviced apartment? How it differs from a condo, which services are included and what rents look like in Hanoi, based on 1,615 listings (Nov 2026). |

## 2. #106, #109 bản tiếng Nhật: thay ảnh nhúng (base64) bằng file ảnh của bản tiếng Anh — không đổi chữ

Lý do: sáng 29/11 trang JA #109 trả 502; API mất 14,7 giây cho 4,9 MB vì 22 ảnh nhúng thẳng vào bài.

- #106 (khu người Hàn): 22/22 ảnh trùng byte / trùng hình với ảnh bản tiếng Anh, cùng thứ tự → nội dung 1,8 MB → 53 KB.
- #109 (khu người Nhật): 21/22 ảnh là cùng ảnh (đã kiểm bằng so khớp hình + ảnh ghép đối chiếu), lệch 1 vị trí; ảnh Nhà hát Lớn (thứ 7) không có ở bản tiếng Anh nên giữ nguyên → 3,0 MB → 182 KB. API sau khi sửa: 0,6 giây.
- Ảnh của #106 (cả bản tiếng Anh) nằm trên máy chủ Google (lh6.googleusercontent.com) — vẫn mở được ngày 29/11 nhưng có thể mất trong tương lai; nên chuyển về `Files/` của Admin khi có thời gian.

## 3. Còn lại

- Bản tiếng Việt #216/#217 chưa sửa (ít lượt hiển thị; #216 VI còn các lỗi thông tin như bản cũ).
- Bảng 4 cột trong blog: CSS `th { width: 50% }` của theme ép cột → mỗi bảng mới phải đặt `style="width:…"` cho từng ô tiêu đề.
