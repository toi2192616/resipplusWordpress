# Thay đổi dữ liệu trong Admin — 1/12/2026 (Dev B)

Bản gốc đầy đủ (JSON từ API, trước khi sửa, cả 3 ngôn ngữ) lưu ngoài kho mã: `D:/SoureceCode/PropertyOfficeWordPree/deliverables/admin-backup-2026-12-01/` (không đưa lên GitHub). Cách lưu như 29/11: hộp thoại ngôn ngữ của bài blog. Chỉ lưu khi tiêu đề, mô tả và SHA-1 nội dung đang có trùng bản đã sao lưu (đã kiểm cả 4: trùng). Sau khi lưu, đọc lại API: Title, SubTitle, MetaDescription và nội dung trùng từng ký tự với bản nháp (khác duy nhất xuống dòng `\r\n`). Không sửa Alias, MetaTitle, HtmlHeader (theme Resi không dùng HtmlHeader). Lúc lưu 4 bản JA/EN, bản tiếng Việt không bị ảnh hưởng (đã đối chiếu lại API với bản sao lưu). Bản tiếng Việt được sửa riêng ở mục 2.

## 1. Viết lại #109 (khu người Nhật) và #106 (khu người Hàn), bản tiếng Nhật và tiếng Anh

Nội dung mới: `docs/content/blog-guides-2026-12-01/109_ja.html`, `109_en.html`, `106_ja.html`, `106_en.html` (commit faeeb84). Đường dẫn bài không đổi.

Lý do: đây là 2 bài blog mạnh nhất trên Search Console (3 tháng: #106 khoảng 105 nhấp / 5.200 lượt hiển thị, vị trí 5,6; #109 khoảng 96 nhấp / 5.300 lượt hiển thị, vị trí 7,1). Bản tiếng Nhật cũ là bản dịch máy. Bài mới nhắm các truy vấn thật: ハノイ 日本人街, ハノイ 韓国人街, korean town hanoi, japanese quarter hanoi, hanoi japanese street.

- **#109:** khu phố Nhật = quanh Đại sứ quán Nhật (Kim Mã – Linh Lang – Đào Tấn). Có thêm Tây Hồ (gia đình), Mỹ Đình (Trường Nhật Bản Hà Nội, xe buýt trường tới 9 quận), và mục ngắn về Hoàn Kiếm / Hai Bà Trưng. Có số căn và giá thuê từ dữ liệu web ngày 1/12. Bài cũ xếp Hai Bà Trưng vào top 3; nguồn hiện nay không còn ghi như vậy.
- **#106:** 2 khu người Hàn theo TTXVN 2022 và VIR 2019: Mỹ Đình – Keangnam (phố Trần Văn Lai) và Trung Hòa – Nhân Chính (K-Market). Có nhắc Lotte Center. **Đã bỏ mục Bắc Từ Liêm / Đại sứ quán Hàn Quốc của bài cũ**, vì các nguồn ghi địa chỉ đại sứ quán khác nhau.
- Cả hai bài ghi rõ: từ 1/7/2025 Hà Nội bỏ cấp quận (NQ 1656), bài dùng tên quận cũ. Có bảng tra nhanh, bảng giá thuê (trung vị và khoảng giữa), câu hỏi thường gặp, link nội bộ tới tòa nhà và khu vực, nguồn trích dẫn, khối liên hệ (số hotline lấy từ bài gốc #106).
- Dung lượng nội dung: 109 ja 181.753 → 12.490 byte; 109 en 41.313 → 9.648; 106 ja 53.077 → 10.618; 106 en 39.868 → 8.632.
- Kiểm trên web thật ngày 1/12: cả 4 trang trả 200; `<title>`, H1 và meta description là nội dung mới (1 thẻ description); canonical là chính trang; `index, follow`.
- Đã xin Google lập chỉ mục lại 4 URL (1/12). Đo lại sau 2–4 tuần (giữa đến cuối tháng 12).

| Bài | Ngôn ngữ | Trường | Cũ | Mới |
|---|---|---|---|---|
| 109 | ja | Title | ハノイに住む日本人コミュニティのトップ3エリア | ハノイの日本人街はどこ？リンラン・キンマー周辺と日本人に人気の3エリア |
| 109 | ja | SubTitle | ハノイで日本人の方が多くお住まいのエリアをご紹介いたします。ご希望に合うお住まい探しのご参考になさってください。 | ハノイの日本人街は、日本大使館の周辺にあるキンマー通り・リンラン通りの一帯です。タイホー、ミーディンとあわせて、暮らしの特徴と家賃の目安をご紹介いたします。 |
| 109 | ja | MetaDescription | ハノイの日本人街はどこでしょうか。日本人の方が多く暮らすバーディン区、ハイバーチュン区、タイホー区の3エリアを、日本食レストランや暮らしの便利さとあわせてご紹介いたします。 | ハノイの日本人街は、日本大使館周辺のキンマー通り・リンラン通り一帯です。日系スーパーや日本料理店の情報に加え、ご家族に人気のタイホー（西湖）、日本人学校のあるミーディンの特徴と家賃の目安をご紹介いたします。 |
| 109 | en | Title | Top 3 areas with Japanese community living in Hanoi | Hanoi's Japanese Town: Kim Ma, Linh Lang and Where Japanese Expats Live |
| 109 | en | SubTitle | Here are some areas of Hanoi with Japanese communities. Compare them and choose the place that suits you best. | Hanoi's Japanese town is around Kim Ma and Linh Lang streets, near the Embassy of Japan. Here is how it compares with West Lake and My Dinh, with typical rents. |
| 109 | en | MetaDescription | Where do Japanese expats live in Hanoi? A guide to Ba Dinh, Hai Ba Trung and Tay Ho: Japanese restaurants, daily conveniences and places to rent. | Where is Hanoi's Japanese town? Kim Ma and Linh Lang streets, near the Embassy of Japan. How it compares with West Lake and My Dinh, with typical rents. |
| 106 | ja | Title | ハノイにいる韓国人コミュニティが多いトップ３エリア | ハノイの韓国人街はどこ？ミーディン・京南とチュンホア・ニャンチンの暮らしと家賃 |
| 106 | ja | SubTitle | ハノイにお住まいの韓国人の方は主にどのエリアに暮らし、そこにはどのような便利な施設があるのでしょうか。詳しくご紹介いたします。 | ハノイの韓国人街は、ミーディン・京南（Keangnam）周辺とチュンホア・ニャンチン周辺の2エリアです。それぞれの特徴と家賃の目安をご紹介いたします。 |
| 106 | ja | MetaDescription | ハノイの韓国人街をお探しの方へ。韓国人の方が多く暮らすナムトゥリエム区（メーチー）、カウザイ区（チュンホア・ニャンチン）、バクトゥーリエム区の3エリアをご紹介いたします。 | ハノイの韓国人街は、ミーディン・京南（Keangnam）周辺とチュンホア・ニャンチン周辺です。韓国料理店が集まるチャンヴァンライ通りや韓国系スーパー、当社掲載データによる家賃の目安をご紹介いたします。 |
| 106 | en | Title | Top 3 Areas With A Large Korean Community In Hanoi | Korean Town in Hanoi: My Dinh, Keangnam and Trung Hoa – Nhan Chinh |
| 106 | en | SubTitle | Where do most Koreans in Hanoi live, and what do these areas offer them? Find out here. | Hanoi's Korean town is in two areas: My Dinh around Keangnam, and Trung Hoa – Nhan Chinh. Here is what each is like and what apartments cost. |
| 106 | en | MetaDescription | Where do Koreans live in Hanoi? Three areas with large Korean communities: Nam Tu Liem (Me Tri), Cau Giay (Trung Hoa – Nhan Chinh) and Bac Tu Liem. | Where is the Korean town in Hanoi? My Dinh and Keangnam, and Trung Hoa – Nhan Chinh: Korean restaurants on Tran Van Lai Street and typical rents. |

Ghi chú: Title cũ của 109 en có 2 dấu cách ở đầu.

## 2. #106, #109 bản tiếng Việt: thay ảnh nhúng (base64) bằng file ảnh — không đổi chữ

Lưu qua form chính (tiếng Việt) của bài. Chỉ bấm Ghi khi: SHA-1 nội dung API trùng bản sao lưu; textarea trùng API; ô "Hiển thị" và "Index" đều đã tích; Tiêu đề, Alias, SubTitle, Meta, Ảnh đại diện trùng API. Nội dung gửi lên được tạo bằng cách chỉ thay giá trị `src` của ảnh; phần chữ đã kiểm bằng máy là không đổi. Sau khi lưu, SHA-1 nội dung API trùng đúng bản đã tạo.

- **#106 (khu người Hàn):** 22/22 ảnh. 21 ảnh trùng byte với ảnh bản tiếng Anh cũ, 1 ảnh trùng hình, cùng kích thước, cùng thứ tự. Nội dung 1,81 MB → 52 KB.
- **#109 (khu người Nhật):** bản tiếng Việt là ảnh đã nén lại (rộng 600 px), nên không trùng byte. Đã so bằng mắt từng cặp (ảnh ghép đối chiếu): 20 ảnh là cùng ảnh với file `Files/Service/*.png` mà bản Anh/Nhật đang dùng → thay. Ảnh Nhà hát Lớn không có file ở đâu → giữ base64 (giống bản tiếng Nhật ngày 29/11). Ảnh trên `lh4.googleusercontent.com` → giữ nguyên. Nội dung 3,06 MB → 196 KB. API: khoảng 3 giây → 0,3 giây.
- **Sửa ảnh hỏng ở #109 bản tiếng Việt:** ảnh đầu bài (Đại sứ quán Nhật) trỏ tới `http://192.168.20.100:8064/Files/dai-su-quan-nhat-ban.jpg`, là địa chỉ mạng nội bộ nên mọi khách đều thấy ảnh hỏng. Cùng file có trên máy chủ công khai → đổi thành `https://admin.propertyplus.com.vn/Files/dai-su-quan-nhat-ban.jpg` (cùng ảnh, chỉ đổi máy chủ).
- Theme lưu đệm bài blog 5 phút (`pplus_get_blog_detail`, 300 giây), nên trang thật đổi chậm vài phút sau khi lưu.

## 3. #106, #109 bản tiếng Việt: viết lại chữ + mô tả tìm kiếm (17:40)

Nội dung mới: `docs/content/blog-guides-2026-12-01/109_vi.html`, `106_vi.html` (cùng nguồn, cùng số liệu ngày 1/12 như bản JA/EN). Dữ liệu gửi lên: `admin-input-vi.json` (có SHA-1 cũ/mới). Bản tiếng Việt ngay trước lúc lưu (đã đổi ảnh ở mục 2) sao lưu thêm ở `deliverables/admin-backup-2026-12-01/{109,106}_vi_after-image-swap.json`.

Cách lưu như mục 2 (form chính, chỉ bấm Ghi khi SHA-1 nội dung API trùng bản sáng nay, Id và Tiêu đề cũ đúng, "Hiển thị" và "Index" đã tích). Sau khi lưu: API trả đúng Title, SubTitle, MetaDescription và SHA-1 nội dung; Alias không đổi; bản EN/JA giữ nguyên tiêu đề mới. Trang thật (17:48, sau 5 phút đệm): 200, `<title>` = H1 = tiêu đề mới, đúng 1 thẻ description mới, canonical là chính trang, `index, follow`; ảnh trong trang tải đủ (20/20 mỗi bài). Đã xin Google lập chỉ mục lại 2 URL (1/12).

- Truy vấn nhắm tới (Search Console 3 tháng): phố nhật ở hà nội 263, phố người nhật ở hà nội 236, phố nhật bản ở hà nội 209; khu người hàn ở hà nội 133, khu người hàn ở mỹ đình 104.
- Bỏ thông tin cũ không còn nguồn: Hai Bà Trưng trong "top 3" người Nhật; mục Bắc Từ Liêm / Đại sứ quán Hàn Quốc; danh sách nhà hàng, bệnh viện, trường học không kiểm được (giữ link sang bài "nhà hàng Nhật Bản ở Hà Nội" #229).
- Link nội bộ đã kiểm trên web thật: 200 và canonical là chính trang. Trang quận Nam Từ Liêm tiếng Việt là `/vi/cho-thue-can-ho/ha-noi/quan-nam-tu-liem` (dạng `nam-tu-liem` không có `quan-` là 404, dù trang dự án dùng `nam-tu-liem/`).
- Dung lượng nội dung: 109 vi 199.807 → 10.958 byte; 106 vi 56.314 → 9.747 byte. Ảnh Nhà hát Lớn (base64) và ảnh `lh4` của bài 109 cũ không còn dùng.

| Bài | Trường | Cũ | Mới |
|---|---|---|---|
| 109 | Title | Top 3 Khu vực Có Cộng Đồng Người Nhật Sinh Sống Tại Hà Nội | Phố Nhật ở Hà Nội: Kim Mã – Linh Lang và 3 khu người Nhật sinh sống |
| 109 | SubTitle | Dưới đây là một vài nơi tại Hà Nội có cộng đồng người Nhật sinh sống. Bạn hãy tham khảo và chọn nơi sống phù hợp với nhu cầu của mình nhất nhé! | Phố Nhật ở Hà Nội nằm quanh Đại sứ quán Nhật Bản, trên các phố Kim Mã, Linh Lang và Đào Tấn. Bài viết so sánh thêm Tây Hồ, Mỹ Đình và giá thuê căn hộ từng khu. |
| 109 | MetaDescription | (trống) | Phố Nhật ở Hà Nội nằm quanh Đại sứ quán Nhật Bản (Kim Mã, Linh Lang, Đào Tấn). Nhà hàng, siêu thị Nhật, khu Tây Hồ, Mỹ Đình và giá thuê căn hộ tham khảo. |
| 106 | Title | Top 3 Khu Vực Có Đông Cộng Đồng Người Hàn Tại Hà Nội | Khu người Hàn ở Hà Nội: Mỹ Đình, Keangnam và Trung Hòa – Nhân Chính |
| 106 | SubTitle | Cộng đồng người Hàn tại Hà Nội sinh sống chủ yếu ở khu vực nào? Những khu vực đó có những tiện ích gì dành cho người Hàn? Cùng tìm hiểu nhé! | Khu người Hàn ở Hà Nội tập trung ở Mỹ Đình – quanh tòa Keangnam và ở Trung Hòa – Nhân Chính. Bài viết giới thiệu đặc điểm từng khu và giá thuê căn hộ tham khảo. |
| 106 | MetaDescription | (trống) | Khu người Hàn ở Hà Nội: Mỹ Đình – Keangnam (phố Trần Văn Lai nhiều nhà hàng Hàn) và Trung Hòa – Nhân Chính. Đặc điểm từng khu và giá thuê căn hộ tham khảo. |

## 4. Trang đích tiếng Nhật Vinhomes Skylake (`/ja/rental-apartment/ha-noi/-`): bước 1 — thêm chuyển hướng

Bản ghi #1228 (dòng tiếng Nhật id 1230) có alias tiếng Nhật là `-`, nên URL trang là `/ja/rental-apartment/ha-noi/-`. Theo quy tắc 21/11: alias tiếng Nhật mới = alias tiếng Anh, làm từng trang, tạo chuyển hướng trước.

- 17:43: thêm dòng #423 trong "Danh sách UrlRedirect": `/ja/rental-apartment/ha-noi/-` → `/ja/rental-apartment/ha-noi/apartment-for-rent-in-vinhomes-skylake-pham-hung-nam-tu-liem` (Sử dụng, tiếng Nhật). Đã đọc lại `Home/GetLogUrlSite`: có dòng, đang bật.
- Theme chỉ làm mới bảng chuyển hướng 1 lần/ngày (WP-Cron `pplus_legacy_redirect_refresh`). **Bước 2:** khi URL cũ bắt đầu trả 301, đổi ngay "Đường dẫn Url" của dòng tiếng Nhật 1230 từ `-` sang alias mới (chỉ đổi ô này; nội dung gửi lại đúng bản API). Sau đó kiểm 301 + URL mới 200.
- Authentic Haseko (#1264, alias tiếng Nhật `--`) làm sau khi Skylake xong.
- Phát hiện thêm: nội dung tiếng Nhật của #1228 nặng khoảng 1,4 MB (có ảnh nhúng base64), nên đổi sang file ảnh như các bài blog.

## 5. Granda (dự án 782): URL tiếng Anh trong sitemap có ký tự TAB

Tên tiếng Anh của dự án trong dữ liệu là `Granda Trung Hoa Apartment` + TAB, nên sitemap của Admin xuất `…/granda-trung-hoa-apartment<TAB>-782` (URL không hợp lệ; server trả 400). Trang thật, canonical, hreflang và trang /en/buildings đều đã là URL sạch `…/granda-trung-hoa-apartment-782`.

- Theme: `pplus_sitemap_clean_urls()` (inc/landing-hygiene.php) bỏ TAB/xuống dòng giữa URL khi phục vụ sitemap. Đã thử với sitemap products của Admin: 2.538 URL vào = 2.538 ra, chỉ đúng URL Granda đổi, XML hợp lệ. Có hiệu lực khi Dev A đưa bản theme mới lên.
- Crawler: thêm quy tắc M003 (URL trong sitemap có ký tự trắng/điều khiển).
- Vẫn nên sửa tại nguồn: bỏ ký tự TAB ở cuối tên tiếng Anh của dự án 782 (màn quản lý dự án của backend; tên tiếng Anh chỉ thay đổi phần đuôi trắng, URL sạch không đổi).

## 6. Ảnh blog: sửa HÀNG LOẠT mọi bài (tối 1/12)

Thay cho việc sửa ảnh từng bài. Rà soát bằng `tools/blog-image-audit.mjs` (63 bài × vi/en/ja = 189, 1.099 ảnh):
- **136 ảnh đang hỏng trên web**:
  - 114 là ảnh Google (`lh*.googleusercontent.com`) đã hết hạn, trả 403/404, ở bản EN/JA của #103–113 và #107, cùng ảnh condominium.vn (web đã chết) ở #220.
  - 22 là đường dẫn tương đối `/Files/x.jpg`, trên web thành `propertyplus.com.vn/Files/x.jpg` = 404.
- 509 ảnh base64 (31 MB trong 44,7 MB dữ liệu bài).
- 612 ảnh không có alt.

Phát hiện chính: bản VI vẫn giữ **đúng những ảnh đó** dưới dạng base64, cùng vị trí, cùng tiêu đề mục. Đã kiểm bằng so khớp hình (dHash ≤ 4). Ngoại lệ:
- #113: bản VI lặp ảnh 1.
- #236: bản EN/JA có thêm 1 ảnh ở vị trí 39.
- #220: ảnh condominium.vn mất ở cả 3 ngôn ngữ.

Đã làm:
1. **Tải 148 ảnh lên Admin** (`Files/KhamPha/blog{id}-{số}-{tên mục}.jpg`, 10,8 MB, qua trình quản lý file elFinder của Admin). Từng file được so SHA-256 với bản gốc: 148/148 khớp.
   - Lưu ý: connector bỏ qua thư mục con và luôn ghi vào `Files/KhamPha/`.
   - Thư mục trống `blog-2026-12` tạo nhầm được để nguyên, không dùng lệnh xóa của connector.
2. **Dùng lại file đã có sẵn trên Admin**, không tải trùng:
   - #99: VI/EN lấy file của bản JA.
   - #107: VI/JA lấy file của bản EN.
   - #236: EN/JA lấy file của bản VI.
3. **Sửa 70 bài-ngôn ngữ**, gồm 25 bài: 8, 11, 17, 99, 103–108, 110–113, 130, 131, 139, 217, 218, 220, 221 (EN), 222, 224, 225, 236.
   - Mỗi `<img>` trỏ sang file Admin. Đường dẫn tương đối và `192.168.20.100:8064` được đổi thành `https://admin.propertyplus.com.vn/...`.
   - Ảnh thiếu alt được điền tiêu đề mục gần nhất, đúng ngôn ngữ; không có tiêu đề mục thì lấy tiêu đề bài.
   - #220: bỏ 2–3 thẻ ảnh condominium.vn (không còn nguồn).
   - Cách lưu: kiểm SHA-1 nội dung gốc → lưu bằng form Admin (ghi đè `getData` của CKEditor) → đọc lại API. **70/70 khớp từng byte**; ngoài `content` không trường nào đổi (tiêu đề, mô tả, alias, hiển thị, index giữ nguyên).
4. Dữ liệu bài giảm từ ~44,7 MB xuống ~1,7 MB ở các bài đã sửa. Ví dụ API VI #107 3,4 MB → 46 KB, #131 3,5 MB → 63 KB.
5. Kiểm trên web: JA #110 12/12 ảnh hiện, EN #104 8/8, JA #107 26/26 trỏ Admin, không ảnh lỗi.
6. Rà soát lại toàn bộ lúc 23:33 (trước → sau):

   | Chỉ số | Trước | Sau |
   |---|---:|---:|
   | Ảnh hỏng | 114 | **0** |
   | Đường dẫn tương đối | 22 | **0** |
   | Địa chỉ 192.168 | 1 | **0** |
   | Ảnh base64 | 509 | **0** |
   | Tổng dữ liệu bài | 44,7 MB | **3,3 MB** |
   | Ảnh thiếu alt | 612 | **11** |
   | Alt sai ngôn ngữ | 28 | **1** |
   | Ảnh ở host ngoài | 135 | 9 (đều là #221) |

Bản gốc đầy đủ của mọi bài (JSON API, gồm base64), kế hoạch và 148 file ảnh: `PropertyOfficeWordPree/deliverables/admin-backup-2026-12-01/blog-images-bulk/` (không đưa lên git).

Theme 076d323 (chờ Dev A đưa lên) là lưới an toàn cho bài sau này:
- Tự sửa đường dẫn `/Files/`, `192.168`, `http://admin`.
- Điền alt dự phòng.
- Thêm width/height.

## 7. Còn lại

- #221: 3 ảnh lấy từ báo/web khác (sohanews, baodautu, vietfuntravel), còn chạy nhưng có rủi ro bản quyền → nên thay bằng ảnh của công ty.
- #220: chỗ 2 ảnh condominium.vn đã bỏ → nên bổ sung ảnh của công ty (nội dung: trường mầm non Nhật Bản Hà Đông, lưới an toàn ban công).
- Alt hiện là tiêu đề mục (đúng ngôn ngữ). Alt mô tả riêng từng ảnh sẽ làm dần theo bài ưu tiên.
- 6 bài không có nội dung ở cả 3 ngôn ngữ (81, 84, 89, 92, 96, 226) → kiểm xem có đang được index không.
- Các dự án tiếng Nhật có URL `--{id}` (làm từng trang, tạo chuyển hướng trước).
