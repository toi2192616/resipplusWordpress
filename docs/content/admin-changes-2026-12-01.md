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

## 3. Còn lại

- Bản tiếng Việt #106/#109: MetaDescription còn trống, chữ vẫn là bài cũ (Hai Bà Trưng trong top 3 người Nhật; mục Đại sứ quán Hàn ở Bắc Từ Liêm). Nên viết lại theo bản JA/EN mới.
- Ảnh của #106 (cả 3 ngôn ngữ) vẫn nằm trên máy chủ Google (lh*.googleusercontent.com) → nên chuyển về `Files/` của Admin.
- Dữ liệu Admin cần sửa riêng (chưa làm): đường dẫn trang đích tiếng Nhật `-` và `--`; alias tiếng Anh của Granda có ký tự TAB (`granda-trung-hoa-apartment\t-782`); các dự án tiếng Nhật có URL `--{id}` (làm từng trang, tạo chuyển hướng trước).
