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
