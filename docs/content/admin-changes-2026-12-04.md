# Thay đổi trong Admin Resi - 04/12/2026 (Dev B)

## Đổi đường dẫn tiếng Nhật rác của 2 trang tòa nhà (bước 2 của quy trình "chuyển hướng trước")

Bước 1 đã làm 1-2/12: dòng chuyển hướng #423, #424 trong LogUrlSite + commit 608e86f (gói 02a, đã lên server 3/12).
Chỉ đổi ô "Đường dẫn Url" (#Alias) của dòng ngôn ngữ ja; nội dung gửi lại đúng nguyên bản (ghi đè `getData` của CKEditor
bằng nội dung thô từ API, so sha256 với bản sao lưu trước khi lưu).

| Bản ghi | Dòng ja | Alias cũ | Alias mới | Nội dung (độ dài / sha256 16 ký tự đầu) |
|---|---|---|---|---|
| #1228 Vinhomes Skylake | 1230 | `-` | `apartment-for-rent-in-vinhomes-skylake-pham-hung-nam-tu-liem` | 1.412.390 / 86bb291e8730cff7 (không đổi) |
| #1264 The Authentic Haseko | 1266 | `--` | `apartment-for-rent-in-the-authentic-haseko-lane-17-co-linh-long-bien` | 23.136 / 3249bc3e04169f75 (không đổi) |

Kiểm tra sau khi lưu (4/12):
- API `ja/Reference/GetIndex?province=ha-noi&alias=<mới>` trả đúng bản ghi, tiêu đề, mô tả, nội dung byte-identical.
- `/ja/rental-apartment/ha-noi/-` và `/--` → 301 → URL mới; URL mới 200, `index, follow`, canonical tự trỏ.
- hreflang ja trên trang EN đã trỏ URL mới.
- Sitemap Admin (quan/type) vẫn liệt kê URL cũ → theme thay bằng URL đích (commit e92e312, gói 04a).

Sao lưu đầy đủ JSON API trước khi đổi: repo Office `deliverables/admin-backup-2026-12-02/landing-ja-alias-dash{1_skylake,2_haseko}.json`.

Quay lại: đặt lại alias cũ trong dòng ja (cần xóa luôn dòng chuyển hướng #423/#424 và 2 dòng trong `inc/legacy-redirects-data.php`, nếu không sẽ vòng lặp).

## Không đổi

- JA Fraser Suites (#53): alias có dấu cách tiếng Nhật (U+3000) nhưng trang 200, đã index, canonical khớp → giữ alias; chỉ sửa cách ghi trong sitemap (commit 6f0d089).

## Bài blog: trang ở vị trí 4–20 trên Google (chiều 4/12)

Chọn theo Search Console 6/11–3/12 (trang ở vị trí 4–20, nhiều lượt hiển thị, CTR thấp). URL giữ nguyên.
Nội dung mới/giá trị mới: `docs/content/blog-guides-2026-12-04/` (commit afb9a30); bản gốc đầy đủ (JSON API) ở repo Office
`deliverables/admin-backup-2026-12-04/`. Mỗi lần lưu đều so sha1 nội dung API với bản sao lưu trước, rồi đọc lại API sau khi lưu.

| Bài | Ngôn ngữ (dòng) | Đổi gì | Lý do (GSC 28 ngày) |
|---|---|---|---|
| #131 căn hộ dịch vụ chuẩn Nhật | ja (142) | Viết lại toàn bài + Tiêu đề, Tóm tắt, Meta description | 「ハノイ サービス アパート 日本人」 52 lượt hiển thị, vị trí 8,2; bài cũ dịch máy, ghi nhầm "Ocean Park Haseko" |
| #131 | en (150) | Meta title | cùng cụm |
| #230 nhà hàng Hàn | en (265) | Meta title + Meta description (thêm "Korean BBQ") | "korean bbq hanoi" 31 / vị trí 8,3; "hanoi korean bbq" 18 / 7,4; trang 492 lượt hiển thị, CTR 0,6% |
| #230 | ja (266) | Tiêu đề, Tóm tắt, Meta description | tiêu đề cũ sai ngữ pháp 「…魅了しているのトップ10」 |
| #229 nhà hàng Nhật | en (263) | Meta title + Meta description | 391 lượt hiển thị, vị trí 17 |
| #229 | ja (264) | Tiêu đề, Tóm tắt, Meta description | tiêu đề cũ 「最も先客万来の…トップ10」 |

Kết quả kiểm API: 6/6 đúng trường đã đổi; 5 bài chỉ đổi tiêu đề/mô tả có nội dung giữ nguyên từng byte; JA #131 nội dung khớp
bản nháp (form chỉ đổi xuống dòng LF thành CRLF).

Số liệu trong JA #131 lấy từ dữ liệu dự án trên web (`Project/Detail` 285 Roygent Parks, 280 The Authentic Haseko: địa chỉ, năm hoàn
thành, số tầng/căn, chủ đầu tư, diện tích, khoảng giá, dịch vụ bao gồm) và danh sách căn đang đăng ngày 4/12 (Roygent 4 căn
1.400–3.100 USD; Authentic 0 căn). Dữ liệu dịch vụ của Roygent bản vi và ja không khớp nhau (số buổi dọn phòng, hạn mức điện nước)
nên bài ghi "tùy phòng/hợp đồng" thay vì đưa con số. Bỏ "Big C Thăng Long" (tên cũ, đã đổi thương hiệu).

Quay lại: dán lại các trường `orig` trong `admin-input.json` và nội dung trong file sao lưu tương ứng.
