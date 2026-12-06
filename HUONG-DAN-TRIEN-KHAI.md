# Hướng dẫn đưa bản Resi mới lên server test (cho phòng marketing dùng thử)

Nhánh `Resi-new` chứa **toàn bộ web Resi thiết kế lại**. Đây là một ứng dụng Node riêng, **không liên quan đến theme WordPress** ở nhánh `main`, và hai nhánh không có lịch sử chung. Web không có database riêng: dữ liệu được gọi thẳng từ API Admin `https://admin.propertyplus.com.vn`, giống theme WP Resi.

## 1. Cần có trên server
- **Node.js 20 trở lên** (đã chạy thử với Node 22). Không cần `npm install` vì code không dùng thư viện npm nào.
- Server phải ra được internet (HTTPS) tới:
  - `admin.propertyplus.com.vn`: dữ liệu;
  - `cdnjs.cloudflare.com`: thư viện bản đồ Leaflet;
  - `server.arcgisonline.com`: nền bản đồ;
  - `fonts.googleapis.com`: font tiếng Nhật, chỉ dùng ở trang /ja.

## 2. Lấy code
```
git clone -b Resi-new --single-branch https://github.com/toi2192616/resipplusWordpress.git resi-new
```
Cập nhật bản mới:
```
cd resi-new
git pull
```
Sau khi pull, **khởi động lại** tiến trình Node.

## 3. Chạy
```
cd resi-new
set PORT=3200
set PP_NOINDEX=1
set NODE_ENV=production
node server.mjs
```
Biến môi trường:

| Biến | Server test | Ý nghĩa |
|---|---|---|
| `PORT` | `3200` | Cổng Node lắng nghe. Nên chặn cổng này từ bên ngoài, chỉ cho IIS gọi vào. |
| `PP_NOINDEX` | **`1` (bắt buộc)** | Mọi trang trả `noindex, nofollow` (cả thẻ meta lẫn header `X-Robots-Tag`), còn `robots.txt` chặn toàn bộ. Nhờ vậy Google không index bản test và không tranh chỗ với web chính. |
| `NODE_ENV` | `production` | Tắt trang rà soát nội bộ `/tong-quan-local`. |
| `PP_ORIGIN` | để trống, hoặc tên miền test | Tên miền dùng cho canonical, hreflang và sitemap. Để trống thì mặc định là `https://propertyplus.com.vn`. |
| `PP_LIVE_FORMS` | **KHÔNG đặt** | Không đặt thì form đặt lịch / đăng ký chỉ chạy thử: người dùng vẫn thấy báo "đã gửi" nhưng **không có lead thật** nào gửi về Admin. Chỉ đặt `1` khi chạy chính thức. |
| `PP_INDEX_TTL` | `60` | Số phút giữa hai lần làm mới chỉ mục căn hộ. |

**Lần chạy đầu tiên**, server tự dựng chỉ mục căn hộ vào `data/apt-index.json` (khoảng 2.160 căn, mất 1–2 phút). Trong lúc đó các trang vẫn mở được, nhưng bản đồ có thể thiếu căn. File này không có trên git, là cố ý.

### Chạy như dịch vụ Windows (để tự bật lại khi server khởi động lại)
Ví dụ dùng NSSM (https://nssm.cc):
```
nssm install ResiNew "C:\Program Files\nodejs\node.exe" server.mjs
nssm set ResiNew AppDirectory D:\web\resi-new
nssm set ResiNew AppEnvironmentExtra PORT=3200 PP_NOINDEX=1 NODE_ENV=production
nssm start ResiNew
```
Sau mỗi lần `git pull`: `nssm restart ResiNew`.

## 4. Gắn tên miền test qua IIS (reverse proxy)
Cần cài **URL Rewrite** và **Application Request Routing (ARR)**, rồi bật *ARR → Server Proxy Settings → Enable proxy*. Tạo một site IIS cho tên miền test, với `web.config` như sau:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="resi-new-node" stopProcessing="true">
          <match url=".*" />
          <action type="Rewrite" url="http://127.0.0.1:3200{UNENCODED_URL}" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```
**Phải dùng `{UNENCODED_URL}`** (không dùng `{R:0}`). Đường dẫn tiếng Nhật, ví dụ `/ja/rental-apartment/ha-noi/インドシナプラザハノイの概要`, cần được chuyển nguyên dạng mã hóa sang Node. Nếu IIS giải mã giữa chừng, các trang này sẽ báo 404 hoặc hiện dấu `?`. Đây cũng là lỗi IIS đã gặp với theme WP.

## 5. Kiểm tra sau khi lên
Thay `TEN-MIEN-TEST` bằng tên miền thật:
1. `https://TEN-MIEN-TEST/`, `/vi`, `/ja`: trang chủ có bản đồ.
2. `https://TEN-MIEN-TEST/ja/rental-apartment/ha-noi/インドシナプラザハノイの概要`: trả 200 (kiểm tra đường dẫn tiếng Nhật qua IIS).
3. `https://TEN-MIEN-TEST/vi/service/dich-vu-quan-ly-cua-property-plus-1`: trang dịch vụ.
4. `https://TEN-MIEN-TEST/robots.txt`: phải là `Disallow: /`.
5. Xem header của một trang bất kỳ: phải có `X-Robots-Tag: noindex, nofollow`.

## 6. Ghi chú cho phòng marketing khi test
- Form đặt lịch xem nhà, đăng ký dịch vụ và đăng ký cho thuê **chỉ chạy thử**: có báo thành công nhưng không gửi lead. Cứ thử thoải mái.
- Trang chủ có 3 kiểu bản đồ để so sánh: bấm các nút chọn kiểu ngay trên bản đồ, hoặc thêm `?hero=lantern`, `?hero=district`, `?hero=spotlight` vào cuối địa chỉ.
- Trang tìm căn có 2 kiểu nền bản đồ, sáng và tối: thêm `?style=day` hoặc `?style=dusk`.
- URL, title và menu giống web chính `propertyplus.com.vn`. Muốn so sánh trang nào thì chỉ cần đổi tên miền.
