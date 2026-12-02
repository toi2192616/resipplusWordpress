# Bộ rà soát SEO / link — `tools/seo-crawl.mjs`

Dev B phụ trách. Chỉ gửi request **đọc** (GET/HEAD), không ghi gì lên site. Không cần cài gì (Node ≥ 18).

## Cách chạy

```bash
# Domain thật: mặc định LẤY MẪU 120 URL từ sitemap (phân tầng theo sitemap con × ngôn ngữ), 2 luồng, nghỉ 300 ms
node tools/seo-crawl.mjs https://propertyplus.com.vn
node tools/seo-crawl.mjs https://propertyplus.com.vn --limit=60 --links --max-links=60 --delay=400

# Danh sách URL ưu tiên (đang có lượt hiển thị trên Google) thay cho sitemap
node tools/seo-crawl.mjs https://propertyplus.com.vn --urls=tools/priority-urls.txt --links

# Bản chạy ở máy (http://localhost:8081): không giới hạn tốc độ, tự đổi tên miền trong sitemap về localhost
node tools/seo-crawl.mjs http://localhost:8081 --limit=0 --links

# Server test (noindex là ĐÚNG)
node tools/seo-crawl.mjs https://loikaka.propertyplus.com.vn --staging
```

Quét **tất cả** trên domain thật phải thêm `--yes-full` (tránh vô tình quét toàn site; server thật chậm, ~4 s/request PHP). Cùng `--seed` thì ra cùng một mẫu, so sánh được giữa các lần chạy. Công cụ **tự dừng** nếu 25 request đầu có > 25 % lỗi 5xx/timeout, và có trần `--max-requests` (900).

Kết quả nằm ở `crawl-reports/<host>-<ngày-giờ>/` (thư mục này đã ignore trong git): `report.md` (tóm tắt + ví dụ), `issues.csv`, `pages.csv`. Thoát mã 1 nếu có lỗi mức `error` (dùng được trong kiểm tra sau deploy).

## Bảng quy tắc

| Mã | Mức | Ý nghĩa | Thường sửa ở đâu |
|---|---|---|---|
| H001 / H002 | error | HTTP ≥ 400 / 5xx hoặc timeout | code (Dev A) hoặc dữ liệu Admin |
| H003 / H005 | warn | chuyển hướng ≥ 2 lần / URL trong sitemap bị chuyển hướng | sitemap, bảng chuyển hướng |
| I001 | error | URL trong sitemap nhưng `noindex` (dự án "vỏ") | sitemap ở Backend / theme |
| I003 / I004 / I006 | error / warn | thiếu canonical / canonical không tự trỏ / canonical sai host (localhost) | theme |
| P001 / P003 | error | thiếu `<title>` / title là tên mặc định của theme | Admin hoặc theme |
| P002 | warn | title quá ngắn/dài (chữ Nhật tính 2 đơn vị, ngưỡng 24–72) | Admin |
| P004 / P005 / P006 | warn | thiếu / quá ngắn-dài / lặp lại y hệt title của meta description | Admin |
| P007 / P008 | warn | title / description trùng nhau giữa các trang | Admin |
| P009 | error / warn | số thẻ H1 ≠ 1 | theme |
| P011 | warn | nội dung chữ quá ít theo loại trang (dự án 900, trang đích 700, blog 800…) | Admin (viết bài) |
| P012 | error | lộ chữ `null` / `undefined` / `NaN` ra nội dung hoặc meta | theme / dữ liệu |
| P013 / P014 | warn | `<html lang>` khác tiền tố; title sai ngôn ngữ (vd /ja không có chữ Nhật) | Admin / theme |
| O001 | warn | thiếu thẻ chia sẻ mạng xã hội `og:title` / `og:image` | theme |
| V001 | error | thiếu meta viewport (không thân thiện di động) | theme |
| A001 | warn | từ 3 ảnh trở lên thiếu `alt` | Admin / theme |
| X001 | error | mixed content (tài nguyên `http://` trên trang https) | theme / Admin |
| X002 | error | ảnh/link trỏ địa chỉ mạng nội bộ (`192.168.x`, `10.x`, `172.16–31.x`), vd `http://192.168.20.100:8064/Files/...` trong bài Admin: khách không mở được | Admin (đổi sang `https://admin.propertyplus.com.vn/...`) |
| H010 | warn | HTML > 20 KB không được nén gzip/br (domain thật) | hạ tầng (Cloudflare/IIS) |
| S001 / S002 | error / warn | JSON-LD hỏng / thiếu BreadcrumbList | theme |
| L001 / L004 / L005 | warn | thiếu hreflang / thiếu x-default / hreflang không trỏ về chính trang | theme |
| U001 | warn / info | đuôi URL vô nghĩa (`-`, `--`) / gạch kép, gạch cuối (URL cũ đã index thì KHÔNG đổi) | Admin (quy trình chuyển hướng trước) |
| U002 | warn | trộn alias quận (`-district` ở /vi, `quan-` ở /en /ja) | Backend/theme |
| U003 | warn | cùng một dự án (id) có nhiều dạng URL trong cùng ngôn ngữ (trùng nội dung) | theme (canonical) |
| U005 / U006 / U007 | error / warn | URL có `//` / URL quá dài / tỉnh `ha-noi` nhưng quận lạ (dự án tỉnh khác) | dữ liệu Backend |
| F001 / F002 | warn | TTFB > 1,5 s (domain thật) / HTML > 700 KB | hạ tầng / theme |
| K001 / K002 / K003 / K005 | error / warn | link nội bộ hỏng / bị chuyển hướng / trỏ trang noindex / trỏ localhost (cần `--links`) | theme / Admin |
| M001 / M002 | error / warn | sitemap con không tải được / lặp `<loc>` | Backend |
| M003 | error | `<loc>` chứa ký tự trắng/điều khiển giữa URL (vd TAB cuối tên dự án tiếng Anh → `…apartment\t-782`, server trả 400) | dữ liệu Backend (theme đã tự bỏ khi phục vụ sitemap) |

Thêm quy tắc: sửa `checkPage()` (theo trang), `checkSet()` (theo tập trang), `checkLinks()` (link nội bộ) trong `tools/seo-crawl.mjs`.

## Rà soát ảnh blog — `tools/blog-image-audit.mjs` (1/12/2026)

Quét ẢNH của **mọi** bài blog ở cả 3 ngôn ngữ một lượt (API Admin `Blogs/GetIndex` + `Blogs/GetDetail`, chỉ đọc; tải tối đa 256 KB đầu mỗi file ảnh để đo định dạng/kích thước). Thay cho việc phát hiện và sửa ảnh từng bài.

```bash
node tools/blog-image-audit.mjs                        # 63 bài x vi/en/ja, ~1 request/giây
node tools/blog-image-audit.mjs --lang=ja --ids=106,109
node tools/blog-image-audit.mjs --site=office --sample=80   # web Văn phòng propertyplus.vn: 80 bài rải đều (+ 4 bài en)
node tools/blog-image-audit.mjs --site=office               # web Văn phòng: mọi bài (~1.300 bài vi, chạy nền vài giờ)
```

Tuỳ chọn: `--sample=N` (N bài rải đều / ngôn ngữ), `--max=N` (N bài mới nhất), `--delay=ms` (giữa 2 lần gọi API, mặc định 800), `--probe-delay=ms` (giữa 2 lần tải thử ảnh, mặc định 250; ảnh trùng URL chỉ tải 1 lần).

Kết quả `crawl-reports/blog-images-[office-]<giờ>/`: `report.md`, `images.csv` (mỗi ảnh 1 dòng), `posts.csv` (có cột `url` trên web), `data.json` (đầu vào cho bước sửa hàng loạt).

**Web Văn phòng (`--site=office`, từ 2/12/2026):** API `admin.propertyplus.vn`, chỉ vi/en (API `ja` trả lại danh sách vi). Theme Office in nội dung bài bằng `wp_kses_post()` thô (`single-news.php`), nên ở Office: ảnh base64 bị cắt `data:` → **không hiện**; `/Files/...` tương đối trỏ về `propertyplus.vn/Files/...` → **404**. Hai trường hợp này được tính thêm mã B001. File mất trên `admin.propertyplus.vn` trả **302** (về trang đăng nhập).

| Mã | Ý nghĩa | Sửa ở đâu |
|---|---|---|
| B001 | ảnh không tải được (file mất trên server Admin trả **200 + trang HTML "Manager"**, nên kiểm theo chữ ký file, không theo mã HTTP) | Admin (thay ảnh) |
| B002 | địa chỉ mạng nội bộ `192.168.x` | theme tự đổi sang `https://admin…/Files/` (từ 1/12); vẫn nên sửa dữ liệu |
| B003 | ảnh base64 nhúng trong bài (API nặng, trang chậm khi hết cache) | Admin: đổi sang file |
| B004 | `http://` | theme tự đổi với admin.propertyplus.com.vn |
| B005 | ảnh ở host ngoài (Google `lh*.googleusercontent.com`, web khác) | Admin: đưa ảnh về Files |
| B006 / B007 / B008 | thiếu alt / alt sai ngôn ngữ / alt là tên file | theme điền alt dự phòng = tiêu đề mục gần nhất (từ 1/12); alt mô tả thật viết trong Admin |
| B009 | ảnh > 300 KB | theme đổi WebP 800px; file gốc vẫn nặng |
| B010 | không có width/height | theme tự thêm cho ảnh đã cache (trang blog) |
| B011 | cùng 1 alt cho nhiều ảnh trong bài (thường nhồi từ khóa) | Admin: viết alt mô tả riêng từng ảnh |
| B014 | đường dẫn tương đối | Admin |
| T0xx | cùng các mã trên cho **ảnh đại diện** bài (danh sách blog, og:image); T010 = không có ảnh đại diện | Admin |

## Lưu ý đã rút ra khi viết

- `sitemap.xml` gốc liệt kê các sitemap con ngay trong khối `<urlset>` (không dùng `<sitemapindex>`); công cụ nhận cả hai dạng.
- Trên localhost, sitemap (lấy từ Admin) vẫn ghi tên miền thật: công cụ tự đổi về địa chỉ đang chạy.
- Trang 404 của theme có title mặc định `propertyplus-resi` (đã noindex): không tính là lỗi riêng, chỉ ghi H001.
- Mẫu nhỏ chỉ để **ước tính**; số "ước tính ~N URL noindex trong sitemap" ngoại suy từ mẫu.
