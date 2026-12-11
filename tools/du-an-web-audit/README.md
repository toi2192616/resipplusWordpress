# Soát thông tin dự án đăng web (Resi)

Công cụ dùng ngày 11/12/2026 để đối chiếu file xuất từ màn **Dự án đăng web** (back4resi) với căn đang đăng và nguồn ngoài, rồi sinh file Excel nhập lại đúng mẫu.

Chạy bằng `python -I` (file tải về là dữ liệu không tin cậy, để ở thư mục riêng).

1. `load.py <export.xlsx> projects.json` – đọc sheet NoiDung + DichVuTienIch.
2. `check.py projects.json <apt-index.json> issues.json` – soát nội bộ: câu chờ, số lệch giữa VI/EN/JA, diện tích/loại phòng so với căn đang đăng, sai quận. Ghi ra `projects_u.json`.
   `check2.py` – soát thêm: dịch vụ, tên/địa chỉ EN-JA còn dấu, căn có diện tích bất thường.
   `apt-index.json` lấy từ repo resi-redesign (`data/apt-index.json`, chỉ mục căn đang đăng).
3. `mkbatches.py` – chia dự án lớn thành lô để tra cứu nguồn ngoài (web CĐT/vận hành, báo, CTBUH, Wikipedia, hanoi-living, vietlonghousing, sakurahousing). Kết quả mỗi lô: `ext/resultN.json`.
   `fetch_pd.py` + `art_facts.py` – lấy năm hoàn thành, chủ đầu tư, bài viết dự án qua API công khai (1 req/giây).
4. `manual.py` – các sửa tay sau đối chiếu (VI/EN/JA, tiếng Nhật kính ngữ), danh sách căn nghi sai bị loại khỏi khoảng diện tích.
5. `merge.py projects_u.json <apt-index.json> manual.py final_changes.json` – gộp sửa tự động + sửa tay, kiểm tra độ dài (web chỉ hiện Quy mô/Loại hình ≤ 220 ký tự, Điện dự phòng/Nước nóng ≤ 160).
6. `write_import.py <export.xlsx> final_changes.json <thư mục ra> <tiền tố> 25` – file nhập ≤ 25 dự án/file, chỉ sheet NoiDung, DichVuTienIch để trống.
7. `report.py <scratch> <thư mục ra> <apt-index.json>` – báo cáo đối chiếu.

Quy tắc giao diện (inc/project-facts.php): Quy mô, Loại hình, Điện dự phòng, Nước nóng chỉ hiện ở trang tiếng Việt; Loại phòng phải đúng mẫu "Studio, 1 phòng ngủ…" thì trang EN/JA mới hiện.
