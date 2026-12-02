# Thay đổi trong Admin và code — 2/12/2026 (Dev B)

## 1. Landing tiếng Nhật có URL rác `-` và `--`

**Vấn đề.** Hai trang landing tiếng Nhật đang được Google lập chỉ mục với URL vô nghĩa, vì tên JA cho ra slug rỗng:

| URL hiện tại | Trang | Bản ghi Admin | URL mới (= alias EN) |
|---|---|---|---|
| `/ja/rental-apartment/ha-noi/-` | Vinhomes Skylake | #1228 (dòng JA 1230) | `/ja/rental-apartment/ha-noi/apartment-for-rent-in-vinhomes-skylake-pham-hung-nam-tu-liem` |
| `/ja/rental-apartment/ha-noi/--` | Authentic Haseko | #1264 | `/ja/rental-apartment/ha-noi/apartment-for-rent-in-the-authentic-haseko-lane-17-co-linh-long-bien` |

Cả hai trang đều tự canonical về URL rác và có `index, follow`.

**Quy trình (chuyển hướng trước, đổi alias sau):**

1. **Thêm dòng chuyển hướng trong Admin** (Danh sách UrlRedirect = bảng LogUrlSite):
   - **#423**: thêm 1/12 17:43, cho `-`.
   - **#424**: thêm 2/12 07:52, cho `--`.
   - Cả hai đã kiểm qua API `Home/GetLogUrlSite`: `isActive = true`, `lang = ja`.
2. **Phát hiện:** 14 tiếng sau khi thêm #423, URL cũ vẫn trả 200.
   - Theme chỉ nạp lại bảng chuyển hướng qua WP-Cron, 1 lần/ngày.
   - Code cũ: khi đã có bảng do cron nạp thì **bỏ qua hoàn toàn** file snapshot trong theme.
   - Hệ quả: thêm dòng vào file cũng không có tác dụng, chuyển hướng phụ thuộc hoàn toàn vào WP-Cron trên prod, vốn không đáng tin.
3. **Sửa code** (`inc/legacy-redirects.php`, `inc/legacy-redirects-data.php`):
   - Bảng chuyển hướng = file snapshot **gộp** với bảng cron. Trùng khóa thì bảng cron thắng.
   - Thêm 2 dòng ở trên vào file, nên chúng có hiệu lực ngay khi deploy.
   - Đã thử bằng PHP CLI cả hai trường hợp: có và chưa có bảng cron. Kết quả: `-` và `--` chuyển đúng, `---` không chuyển, dòng cũ giữ nguyên, bảng cron thắng khi trùng khóa.
4. **Ngay sau deploy, Dev B đổi alias JA trong Admin:**
   - Đổi từng trang một: Skylake trước, kiểm 301 và URL mới trả 200, rồi mới đến Haseko.
   - Từ lúc deploy đến lúc đổi alias, URL cũ sẽ 301 sang URL mới, còn URL mới vẫn 404. Vì vậy cần đổi alias ngay sau deploy.

**Sao lưu trước khi đổi** (JSON đầy đủ từ API, gồm cả nội dung): thư mục `deliverables/admin-backup-2026-12-02/` trong repo Office (không đưa lên repo này).

**Lưu ý cho sau này:** muốn **tắt** một chuyển hướng có trong file snapshot thì phải bỏ dòng đó ở **cả** Admin lẫn `inc/legacy-redirects-data.php`.
