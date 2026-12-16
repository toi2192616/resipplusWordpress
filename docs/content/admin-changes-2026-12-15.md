# Admin change log 15/12/2026 (Dev B)

## Hanoi list page, Japanese (Menu tỉnh thành → record 1 → language row id 3, `ja`)
URL: https://propertyplus.com.vn/ja/rental-apartment/ha-noi (API `ja/Reference/GetIndexProvince?alias=ha-noi`)

Why: Search Console (16/11–13/12) shows 815 impressions but only 5 clicks, at positions 12–27, for the main Japanese
queries (ハノイ不動産 203 impressions at position 11.9, ハノイ 賃貸, ハノイ サービスアパート variants, ハノイ マンスリー マンション).
The old article was machine-translated, used 2023 market data, contained errors (「ホーチミン市地区」), and showed outdated
phone and email details. It was not written in keigo.

| Field | Before | After |
|---|---|---|
| Tiêu đề (H1) | ハノイで高級賃貸アパートを探す | ハノイの賃貸アパート・サービスアパートを探す |
| Giới thiệu ngắn (intro under H1 on the new site) | 手頃から高級までの価格のハノイ賃貸アパートメント…✅… | keigo summary (see API) |
| Meta Description | ハノイの賃貸アパート・サービスアパートを、手頃な価格から… | …約2,200件を掲載しております。日本人街・タイホー・ミーディンなどエリア別の家賃相場… |
| Meta Title | unchanged | ハノイの賃貸アパート・サービスアパート｜家賃相場と最新の物件一覧 |
| Nội dung | 8 sections, ~8K chars, machine translation | `hub-2026-12-15/menuitems-1_ja.html` |

The new content covers:
- the two housing types, with example buildings;
- rent by number of bedrooms and by district (medians and interquartile ranges from the 2,200 listed units, apt-index 14/12);
- the Japanese, Korean and Mỹ Đình school areas, linking to blogs #109, #106, #131 and the Japanese-school landing;
- the steps from enquiry to move-in;
- short stays, after-move-in services and a 6-question FAQ;
- current contacts from Admin (4F Kinh Đô, JA hotline 032.9297.979, katsu@).

All 29 links returned 200 on both live and loikaka before saving. After saving, the API text is byte-identical to the
draft (ignoring whitespace), the links are identical, and the EN and VI rows are unchanged.

Rollback: Office repo `deliverables/admin-backup-2026-12-15/menuitems-1-ja.json` (full API payload before the change).
Images reused: hanoi1/4/6.jpeg, with alt text corrected to match what the photos show.

## Hanoi list page, English (same record, language row id 2, `en`)
URL: https://propertyplus.com.vn/en/rental-apartment/ha-noi

Why: Search Console (16/11–13/12) shows 321 impressions, 1 click and average position 33.8. Top queries: "apartment for rent in hanoi"
(43.2), "apartments in hanoi" (36), "hanoi serviced apartment for rent" (14.5). The old article was a poor machine translation
with typos ("dowm", "geoprapcal", "arange") and 2023 data. Tiêu đề rút gọn held pasted junk ("Hanoi 3. Hanoi apartment rental
marketpartment for rent"), which showed in the breadcrumb JSON-LD on live and as the article heading on the new site.

| Field | Before | After |
|---|---|---|
| Tiêu đề (H1) | Apartment For Rent In Hanoi | unchanged (exact match for the top query) |
| Tiêu đề rút gọn | Hanoi 3. Hanoi apartment rental marketpartment for rent | Hanoi apartments for rent |
| Giới thiệu ngắn | Apartments and serviced apartments arange from the normal to high –end… | rewritten (see API) |
| Meta Description | Browse apartments and serviced apartments for rent in Hanoi… | About 2,200 apartments and serviced apartments for rent in Hanoi. Compare rents by district… |
| Meta Title | unchanged | Hanoi Apartment for Rent \| Serviced & Luxury Apartments \| Property Plus |
| Nội dung | 8 sections, machine translation | `hub-2026-12-15/menuitems-1_en.html` (same data and structure as JA, written for all expats; serviced-apartment intent sent to /en/rental-apartment/ha-noi/serviced-apartment to avoid cannibalisation; links to the international-schools blog #66) |

Checks: all 31 links returned 200 on live and loikaka before saving. After saving, the API text equals the draft and the links
are identical; the JA row still equals its draft and the VI row is unchanged.
Rollback: Office repo `deliverables/admin-backup-2026-12-15/menuitems-1-en.json`.

## Tiêu đề Google các trang tòa nhà (15/12 tối)

**Cách làm**
- Chỉ điền ô **Meta Title** (tab "Hỗ trợ SEO") của bản ghi Bài viết Dự án. Ô này đổi `<title>` của trang dự án và trang tổng quan tòa nhà dùng chung bản ghi.
- Không đổi: Tiêu đề (= H1 trang tổng quan), Giới thiệu ngắn, nội dung, URL.
- Lý do chọn tòa: số liệu Search Console API 90 ngày (15/9–13/12). Khoảng 85% lượt hiển thị trang tòa nhà là tiếng Việt, với cụm "cho thuê căn hộ / thuê chung cư {tên}" hoặc địa chỉ. Chọn các tòa đang ở vị trí 8–25.
- Kiểm tra sau khi lưu: so toàn bộ form trước/sau, API `vi/Project/Detail` có metaTitle mới, content/title/description giữ nguyên. Đạt 9/9.
- Hoàn tác: xóa trắng ô Meta Title. Giá trị cũ của cả 9 tòa là rỗng.

| Bản ghi | Dự án | Meta Title mới (vi) | Mốc GSC 90 ngày (vi: hiển thị / nhấp / vị trí) |
|---|---|---|---|
| 1219 | Times City (3) | Cho Thuê Căn Hộ Times City – Chung Cư 458 Minh Khai, Hai Bà Trưng | 858 / 2 / 21 |
| 85 | Vinhomes Nguyễn Chí Thanh (4) | Cho Thuê Căn Hộ Chung Cư Vinhomes Nguyễn Chí Thanh, Đống Đa | 299 / 0 / 22 |
| 116 | Starlake Tây Hồ Tây (82) | Cho Thuê Căn Hộ Chung Cư Starlake Tây Hồ Tây – Xuân Tảo, Bắc Từ Liêm | 222 / 1 / 17 |
| 118 | Hongkong Tower (17) | Cho Thuê Căn Hộ Chung Cư Hongkong Tower – 243A Đê La Thành, Đống Đa | 245 / 4 / 18 |
| 68 | Lancaster Hanoi (265) | Cho Thuê Căn Hộ Lancaster Hà Nội – Chung Cư 20 Núi Trúc, Ba Đình | 94 / 1 / 21 |
| 103 | Indochina Plaza Hanoi (32) | Cho Thuê Căn Hộ Chung Cư Indochina Plaza Hanoi – 241 Xuân Thủy | 469 / 1 / 8 |
| 1228 | Vinhomes Skylake (35) | Cho Thuê Căn Hộ Chung Cư Vinhomes Skylake – Phạm Hùng, Nam Từ Liêm | 513 / 6 / 10 |
| 64 | Somerset West Point (283) | Cho Thuê Căn Hộ Dịch Vụ Somerset West Point – 2 Tây Hồ, Hà Nội | 311 / 8 / 11 |
| 104 | PentStudio Tây Hồ (203) | Cho Thuê Căn Hộ PentStudio West Lake Hanoi – 699 Lạc Long Quân, Tây Hồ | 1.086 / 7 / 22 |

**EN, bản ghi 104 (dòng ngôn ngữ en, Id 125), ô Tiêu đề**
- Trước: "Apartment For Rent In Pentstudio West Lake Hanoi - 699 Lac Long Quan, Tay Ho"
- Sau: "PentStudio West Lake Hanoi – Serviced Apartments for Rent, Tay Ho"
- Ô này cũng là H1 của trang tổng quan EN.
- Kiểm tra: API en có title mới; content (758 KB), description, subTitle, alias giữ nguyên; vi/ja không đổi.
- Mốc GSC 90 ngày (en): 266 / 0 / 22. Truy vấn chính: "pentstudio westlake hanoi" ở vị trí 26.

**Không sửa trong Admin**
- Các tòa chưa có bản ghi: 11 Tôn Thất Thiệp, 32 Trương Hán Siêu, Mipec Riverside, 68 Xuân Diệu, Sun Grand City, T Place Plaza, Q.Apartment, Amanda Home…
  - Muốn có bản ghi phải mở link EditOrCreateVP, và link này tự tạo bản ghi trống.
  - Tiêu đề tự sinh của các tòa này đã được sửa trong code: theme 0d31e0a, web mới 8356d27.
- Lotte (đã có Meta Title từ 27/11), Five, Fraser, Authentic, Elegant Suites: tiêu đề đã có địa chỉ và vị trí đã tốt (4–14), không đổi.

Đo lại khoảng 05/01–12/01/2027 bằng Search Console API (MCP `gsc`).

**Theo dõi 16/12 (Search Console API, kiểm tra URL)**
- Google đã đọc lại sau khi tiêu đề mới lên web (22:57 15/12): Times City (23:14), Hongkong Tower (00:14 16/12), PentStudio VI (00:44 16/12).
- Đã gửi "Yêu cầu lập chỉ mục" 16/12 cho 5 trang chưa được đọc lại: Somerset West Point (lần đọc trước 14/12), Lancaster (15/11), Starlake (27/11), Vinhomes Nguyễn Chí Thanh (14/12), PentStudio EN (13/12).
- Skylake và Indochina: Google vẫn chọn trang tổng quan làm trang chính (lần đọc 01/12). Web WordPress chưa sửa; web mới đã sửa (canonical trang tổng quan → trang dự án, 46a883b), nên không gửi yêu cầu cho 2 trang này.
- Search Console tổng quan 16/12: 2.096 trang đã lập chỉ mục (01/12: 1.463).

## 16/12 (sáng)

**Tiêu đề JA tòa Indochina Plaza** (bản ghi 103, dòng `ja` Id 124, ô Tiêu đề = `<title>` + H1 trang tổng quan JA)
- Trước: "インドシナプラザハノイ のアパート賃貸"
- Sau: "インドチャイナプラザハノイ（カウザイ区スアントゥイ通り241番地）のアパート賃貸" (cùng kiểu Hongkong Tower, Skylake)
- Lý do: người Nhật tìm "インドチャイナプラザ ハノイ / インドチャイナ ハノイ" (76 lượt hiển thị trong 90 ngày, vị trí ~8). Tên trên Admin (projectName) cũng là インドチャイナプラザ ハノイ; tiêu đề cũ viết インドシナ nên không khớp.
- Kiểm tra: so 11 trường của form trước và sau khi lưu, chỉ Tiêu đề đổi; API `ja/Project/Detail?id=32` có content giống hệt bản trước; alias (URL), tiêu đề rút gọn, mô tả, vi, en không đổi.
- Hoàn tác: đặt lại tiêu đề cũ ở trên.
- Các tòa EN/JA khác: tiêu đề hiện tại đã khớp truy vấn (vd "apartment for rent in ciputra" ↔ "Apartment For Rent In Ciputra Hanoi…"), nên không sửa. Vị trí 15–28 là vấn đề xếp hạng, không phải tiêu đề. Web mới đã gộp trang tổng quan về trang dự án.

**Chuyển hướng #428:** `/vi/tien-ich` → `/vi/cho-thue-can-ho/ha-noi/pho-nguoi-nhat` (vi, đang dùng)
- Link hỏng duy nhất mà công cụ rà tìm thấy (409 trang, bản a021dc1 chạy ở máy): bài blog VI #99, cụm "khu phố ẩm thực Nhật Bản", trỏ tới trang "Tiện ích" của web Angular cũ (404).
- Web mới tự sửa link trong bài sang đích mới (đã kiểm). Web WordPress áp dụng sau lần làm mới bảng chuyển hướng hằng ngày.
