# Hướng dẫn đưa bản Resi mới lên server test (cho phòng marketing dùng thử)

Nhánh `Resi-new` chứa **toàn bộ web Resi thiết kế lại**. Đây là một ứng dụng Node riêng, **không liên quan đến theme WordPress** ở nhánh `main`, và hai nhánh không có lịch sử chung. Web không có database riêng: dữ liệu được gọi thẳng từ API Admin `https://admin.propertyplus.com.vn`, giống theme WP Resi.

## 1. Cách khuyên dùng: Windows Server + IIS, copy thư mục là chạy

Bên thiết kế đóng gói sẵn thư mục `resi-new` và commit thành file **`deploy/iis/resi-new.zip`** ngay trong nhánh này. Tải thẳng tại:
https://github.com/toi2192616/resipplusWordpress/raw/Resi-new/deploy/iis/resi-new.zip
Mỗi bản mới sẽ ghi đè file này; số phiên bản xem trong `PHIEN-BAN.txt` bên trong zip. Trong gói đã có:
- code web;
- `node.exe` (Node 22), chạy luôn, **không cần cài Node**;
- `web.config`: IIS dùng **ASP.NET Core Module V2** để tự bật `node.exe` và chuyển request sang. Module này đã có sẵn trên server vì backend .NET Core (PPlus.Manager) cũng dùng nó. **Không cần NSSM, ARR hay URL Rewrite.**

Các bước chi tiết nằm trong file `HUONG-DAN-IIS.txt` đi kèm gói. Tóm tắt:
1. Giải nén vào ví dụ `D:\Web\resi-new`.
2. Tạo Application Pool `resi-new`, chọn *.NET CLR version = No Managed Code*. Nên đặt *Start Mode = AlwaysRunning* và *Idle Time-out = 0*.
3. Tạo Website trỏ *Physical path* vào thư mục trên, dùng pool `resi-new`, binding là cổng hoặc tên miền test.
4. Cấp quyền ghi cho thư mục `data` và `logs` (CMD quyền admin):
   ```
   icacls "D:\Web\resi-new\data" /grant "IIS AppPool\resi-new":(OI)(CI)M
   icacls "D:\Web\resi-new\logs" /grant "IIS AppPool\resi-new":(OI)(CI)M
   ```
5. Mở web. Lần đầu mất vài giây để IIS bật Node.

**Cập nhật bản mới:** chép `app_offline.htm` vào thư mục (IIS tự tắt Node để nhả file), chép đè thư mục mới lên, rồi xóa `app_offline.htm`.

**Bên thiết kế đóng gói** (trên máy có repo):
```
node tools/publish.mjs
```
Lệnh này tạo `publish/resi-new/`, file zip, và chép zip vào `deploy/iis/resi-new.zip`. Sau đó commit và push đúng file đó. Script chỉ lấy file đã commit; nếu file chạy web còn sửa dở thì script dừng lại.

Gói đã được chạy thử qua IIS Express với cùng module ASP.NET Core V2. Kết quả: các trang vi/en/ja, đường dẫn tiếng Nhật, CSS/JS/font, trang 404 và `robots.txt` đều đúng. Khi có `app_offline.htm`, web trả 503 và Node tắt; xóa file đi thì web chạy lại.

## 2. Cần có trên server
- IIS có **ASP.NET Core Module V2**. Nếu chưa có thì cài *ASP.NET Core Hosting Bundle*, bản nào từ 2.2 trở lên cũng được, rồi chạy `iisreset`.
- Server phải ra được internet (HTTPS) tới:
  - `admin.propertyplus.com.vn`: dữ liệu;
  - `cdnjs.cloudflare.com`: thư viện bản đồ Leaflet;
  - `server.arcgisonline.com`: nền bản đồ;
  - `fonts.googleapis.com`: font tiếng Nhật, chỉ dùng ở trang /ja.

## 3. Biến môi trường (sửa trong `web.config`, mục `<environmentVariables>`)

| Biến | Server test | Ý nghĩa |
|---|---|---|
| `PP_NOINDEX` | **`1` (đã đặt sẵn)** | Mọi trang trả `noindex, nofollow` (cả thẻ meta lẫn header `X-Robots-Tag`), còn `robots.txt` chặn toàn bộ. Nhờ vậy Google không index bản test và không tranh chỗ với web chính. |
| `NODE_ENV` | `production` (đã đặt sẵn) | Tắt trang rà soát nội bộ `/tong-quan-local`. |
| `PP_ORIGIN` | để trống, hoặc tên miền test | Tên miền dùng cho canonical, hreflang và sitemap. Để trống thì mặc định là `https://propertyplus.com.vn`. |
| `PP_LIVE_FORMS` | **KHÔNG đặt** | Không đặt thì form đặt lịch / đăng ký chỉ chạy thử: người dùng vẫn thấy báo "đã gửi" nhưng **không có lead thật** nào gửi về Admin. Chỉ đặt `1` khi chạy chính thức. |
| `PP_INDEX_TTL` | `60` | Số phút giữa hai lần làm mới chỉ mục căn hộ. |
| `PP_EARLY_HOURS`, `PP_EARLY_UNIT_HOURS` | **KHÔNG đặt** | Mặc định 24 và 6 (giờ): trang tòa nhà, quận, bài viết và trang từng căn trả bản lưu ngay, rồi hỏi Admin ở nền. Muốn tắt thì đặt cả hai bằng `0`: khách đợi Admin trả lời như trước ngày 25/12/2026. |
| `PP_GTM_ID` | **KHÔNG đặt** | Google Tag Manager (GA4 + Google Ads). Mặc định là `GTM-WRVHCF8Q` (container đang dùng cho web chính). GTM **chỉ bật** khi `NODE_ENV=production` **và không có** `PP_NOINDEX`, nên server test (có `PP_NOINDEX=1`) tự tắt GTM và không đổ số liệu giả vào GA4/Ads. Đặt `PP_GTM_ID=` (rỗng) để tắt hẳn, hoặc `GTM-XXXX` để đổi container. |
| `PP_GTM_DELAY` | **KHÔNG đặt** | Mặc định GTM nạp trễ để trang tải nhanh: nạp ngay khi khách bấm, cuộn hoặc gõ phím, nếu không thì khoảng 3,5 giây sau khi trang tải xong. Khách đến từ quảng cáo (có `gclid`, `utm_...`) và trang cảm ơn thì nạp ngay. Đặt `0` để luôn nạp ngay. |
| `PP_GSC_VERIFY` | **KHÔNG đặt** | Mã thẻ `google-site-verification` của Search Console cho propertyplus.com.vn. Thẻ này có ở **mọi trang**, kể cả bản test, vì mất thẻ thì có thể mất quyền Search Console. Đặt `PP_GSC_VERIFY=` (rỗng) để bỏ thẻ. |
| `PP_INDEXNOW`, `PP_INDEXNOW_KEY` | **KHÔNG đặt** | Tự báo Bing khi một trang vừa thêm, vừa sửa hoặc vừa bị gỡ (IndexNow, `src/indexnow.mjs`). Mặc định tắt, và chỉ đặt trên máy chủ propertyplus.com.vn. `PP_INDEXNOW_KEY` là mã xác nhận gồm 32 ký tự hex, tạo bằng lệnh `node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"`. Mã này không phải mật khẩu, web trả nó công khai ở `/{mã}.txt`. Cách bật: đặt mã trước, mở `/{mã}.txt` thấy đúng mã rồi mới đặt `PP_INDEXNOW=1`. Bật xong, 10 phút sau web ghi mốc (lần đầu không gửi gì), rồi mỗi giờ xem một lần. Có `PP_NOINDEX`, có `PP_ORIGIN` khác tên miền chính hoặc thiếu `NODE_ENV=production` thì luôn tắt. Xem `/healthz`, mục `indexNow`: `on` đang chạy, `paused` nghỉ 24 giờ, `stopped` là bên nhận không chấp nhận mã nên web tự tắt; sửa xong thì đổi mã mới, hoặc xóa `data/indexnow.json` rồi recycle. |
| `PP_VISIT_LOG` | **KHÔNG đặt** | Ghi lượt xem trang và lượt liên hệ, gửi sang màn "Đo khách" của Admin Resi (`src/visit-log.mjs`). Tự chạy khi có `PP_LIVE_FORMS=1` và không có `PP_NOINDEX`; đặt `0` để tắt. Cần Admin Resi đã có cổng `/Visit/SaveBatch` và đã chạy file .sql đi kèm. Admin chưa có cổng thì web vẫn chạy bình thường, giữ tối đa 2.000 dòng rồi thử lại thưa dần. Xem `/healthz`, mục `visitLog`: `on` đang chạy, `retrying` Admin chưa nhận, `off` kèm lý do; `waiting` là số dòng đang chờ. |
| `PP_VISIT_KEY` | Tùy chọn | Khóa gửi kèm cho cổng nhận của Admin (đầu yêu cầu `X-Visit-Key`). Đặt ở web trước, điền cùng giá trị vào `VisitLog:Key` của Admin sau. Không ghi khóa vào mã nguồn hay tin nhắn. |

**Đo chuyển đổi form:** form đặt lịch, tư vấn, liên hệ, đăng ký dịch vụ và đăng ký cho thuê, khi gửi **thật và thành công** (đã đặt `PP_LIVE_FORMS=1`; ở chế độ chạy thử thì không đếm), sẽ nạp ẩn trang cảm ơn `/Apartment/IssueLeaseApartmentSuccses` (cùng đường dẫn với web chính) trong một iframe. Nhờ vậy các trigger chuyển đổi đang có trong GTM vẫn chạy, không phải sửa GTM. Iframe chỉ được nạp khi GTM đang bật. Nếu GTM bật mà chưa đặt `PP_LIVE_FORMS=1`, log lúc khởi động sẽ có dòng `[CANH BAO]`. Trang cảm ơn luôn `noindex`, không cache và không có trong sitemap.

Cổng thì không cần đặt: IIS tự cấp cổng nội bộ qua `ASPNETCORE_PORT`, và Node chỉ nghe ở `127.0.0.1`.

Gói đã kèm sẵn chỉ mục căn hộ `data/apt-index.json` (khoảng 2.160 căn), nên bản đồ đủ tòa ngay từ lần mở đầu. Sau đó server tự làm mới chỉ mục mỗi 60 phút; việc này cần quyền ghi ở bước 4.

## 4. Kiểm tra sau khi lên
Thay `TEN-MIEN-TEST` bằng tên miền hoặc `ip:cổng` thật:
1. `https://TEN-MIEN-TEST/`, `/vi`, `/ja`: trang chủ có bản đồ.
2. `https://TEN-MIEN-TEST/ja/rental-apartment/ha-noi/インドシナプラザハノイの概要`: trả 200 (kiểm tra đường dẫn tiếng Nhật qua IIS).
3. `https://TEN-MIEN-TEST/vi/service/dich-vu-quan-ly-cua-property-plus-1`: trang dịch vụ.
4. `https://TEN-MIEN-TEST/robots.txt`: phải là `Disallow: /`.
5. Xem header của một trang bất kỳ: phải có `X-Robots-Tag: noindex, nofollow`.
6. View-source một trang bất kỳ: có thẻ `google-site-verification`. Trên server test thì **không** được có `GTM-WRVHCF8Q`.
   Khi lên chính thức (bỏ `PP_NOINDEX`) thì phải có `GTM-WRVHCF8Q`. Đặt `PP_LIVE_FORMS=1`, rồi gửi thử một form (đây là lead thật, nên báo trước cho chuyên viên) và mở F12 > Network: phải thấy `IssueLeaseApartmentSuccses` được tải.

Nếu gặp lỗi 500.19, 502.5 hoặc 500.30, xem mục "LỖI THƯỜNG GẶP" trong `HUONG-DAN-IIS.txt`.

## 5. Ghi chú cho phòng marketing khi test
- Form đặt lịch xem nhà, đăng ký dịch vụ và đăng ký cho thuê **chỉ chạy thử**: có báo thành công nhưng không gửi lead. Cứ thử thoải mái.
- Trang chủ có 3 kiểu bản đồ để so sánh: bấm các nút chọn kiểu ngay trên bản đồ, hoặc thêm `?hero=lantern`, `?hero=district`, `?hero=spotlight` vào cuối địa chỉ.
- Trang tìm căn có 2 kiểu nền bản đồ, sáng và tối: thêm `?style=day` hoặc `?style=dusk`.
- URL, title và menu giống web chính `propertyplus.com.vn`. Muốn so sánh trang nào thì chỉ cần đổi tên miền.

## Phụ lục: cách khác (chỉ khi không dùng được cách 1)
Cách này cần cài Node.js 20+ trên server và chạy Node thành dịch vụ riêng:
```
git clone -b Resi-new --single-branch https://github.com/toi2192616/resipplusWordpress.git resi-new
cd resi-new
set PORT=3200
set PP_NOINDEX=1
set NODE_ENV=production
node server.mjs
```
Sau đó dùng IIS (URL Rewrite + ARR) proxy về `http://127.0.0.1:3200{UNENCODED_URL}`. **Phải dùng `{UNENCODED_URL}`**, không dùng `{R:0}`, nếu không đường dẫn tiếng Nhật sẽ báo 404.
