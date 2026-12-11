import sys, json, glob, os, collections
import openpyxl
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.utils import get_column_letter
sys.stdout.reconfigure(encoding='utf-8')
S, D, APT = sys.argv[1], sys.argv[2], sys.argv[3]
CH = json.load(open(f'{S}/duanweb/final_changes_files.json', encoding='utf-8'))
P = {p['id']:p for p in json.load(open(f'{S}/duanweb/projects_u.json', encoding='utf-8'))}
A = json.load(open(APT, encoding='utf-8'))['items']
R = {}
for f in sorted(glob.glob(f'{S}/duanweb/ext/result*.json')):
    for p in json.load(open(f, encoding='utf-8')): R[p['id']] = p
src = {}
for pid, p in R.items():
    for c in p['checks']:
        src.setdefault((pid, c['field']), []).extend(c.get('source_urls') or [])
wb = openpyxl.Workbook()
H = Font(bold=True, color='FFFFFF'); HF = PatternFill('solid', fgColor='1F4E78'); W = Alignment(wrap_text=True, vertical='top')
def sheet(title, headers, rows, widths):
    ws = wb.create_sheet(title)
    ws.append(headers)
    for c in ws[1]: c.font = H; c.fill = HF; c.alignment = W
    for r in rows: ws.append(r)
    for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment = W
    ws.freeze_panes = 'A2'; ws.auto_filter.ref = ws.dimensions
    return ws
FN = {'DiaChi':'Địa chỉ','DienTich':'Diện tích căn','PhongNgu':'Loại phòng ngủ','SoHuu':'Hình thức sở hữu','QuyMo':'Quy mô dự án'}
# 1. Thay doi
rows = []
for c in sorted(CH, key=lambda c: (c['file'], c['id'])):
    urls = '\n'.join(dict.fromkeys(src.get((c['id'], c['field']), [])))[:1500]
    rows.append([c['file'], c['id'], c['name'], FN.get(c['field'], c['field']), c['old']['vi'], c['new']['vi'], c['new']['en'], c['new']['ja'], c['reason'], c['conf'], urls])
sheet('Thay doi (da vao file nhap)', ['File nhập số', 'ID', 'Dự án', 'Mục', 'Đang ghi (VI)', 'Sửa thành (VI)', 'EN mới (trống = giữ)', 'JA mới (trống = giữ)', 'Lý do', 'Căn cứ', 'Nguồn'], rows, [8, 7, 26, 14, 40, 45, 40, 40, 45, 16, 45])
# 2. Can nghi sai
U = collections.defaultdict(list)
for a in A: U[a['pid']].append(a)
SUS = [  # (pid, area or None, ly do)
 (1, 8, 'Diện tích 8 m² với giá 1.600 USD – gần như chắc nhập sai.'),
 (509, 501, 'Diện tích 501 m² nhưng 1 phòng ngủ, giá 600 USD – nghi nhập thừa số (50,1?).'),
 (15, 0, 'Diện tích 0 m².'), (2361, 0, 'Diện tích 0 m².'),
 (1745, 200, '200 m² nhưng số phòng ngủ = 0 (studio), giá 2.545 USD – kiểm tra số phòng ngủ.'),
 (3, 46, 'Times City: nhỏ hơn mọi khoảng diện tích công bố (52,5 m² trở lên).'), (3, 46.4, 'Như trên.'),
 (6, 50, 'Park Hill: nhỏ hơn khoảng công bố.'), (8, 198, 'Hoàng Thành: lớn hơn căn lớn nhất công bố (188 m²).'),
 (199, 45, "D'. Le Roi Soleil: căn nhỏ nhất công bố 83 m²."), (199, 50, 'Như trên.'), (199, 60, 'Như trên.'), (199, 70, 'Như trên.'),
 (1760, 65, 'Tràng An: không có căn 1PN 65 m² theo nguồn (căn nhỏ nhất ~75 m², 2PN).'),
 (16, 215, 'Discovery: lớn hơn căn lớn nhất công bố.'), (294, 50, 'Hanoi Club: căn 1PN nhỏ nhất 63 m² (có thể là phòng khách sạn).'), (294, 60, 'Như trên.'),
 (1011, 35, 'HNC Premier: ngoài khoảng 45–160 m².'), (1011, 280, 'Như trên.'), (21, 130, 'Hòa Bình Green: ngoài khoảng 70–124 m².'),
 (1712, 50, 'Ancora: nguồn chỉ có 2–3PN và penthouse, không có 1PN 50 m².'), (283, 37, 'Somerset West Point: căn nhỏ nhất chính thức 38 m².'),
 (742, 45, 'Grandeur: căn 1PN 45 m² nằm ngoài 77,5–153 m² (có thể là căn hộ khách sạn tầng 14–18 – nếu đúng thì giữ).'), (742, 55.6, 'Như trên.'),
 (37, 75, 'Central Point: căn 2PN tiêu chuẩn 64,7–69,9 m² theo nguồn.'),
 (182, 38, 'Novotel Suites: 38 m² là Deluxe Studio theo Accor nhưng đang ghi 1 phòng ngủ.'),
 (285, 38, 'Roygent: 38 m² là studio theo nguồn nhưng đang ghi 1 phòng ngủ.'),
]
rows = []
for pid, area, why in SUS:
    for a in U.get(pid, []):
        if abs((a.get('area') or 0) - area) < 0.05:
            rows.append([a['id'], pid, P[pid]['name'].strip(), a['area'], a['beds'], a['price'], why])
for a in U.get(941, []):
    rows.append([a['id'], 941, P[941]['name'].strip(), a['area'], a['beds'], a['price'], 'Pegasy Suites: căn đang đăng 40–150 m², có 3PN, mâu thuẫn với mục dự án 45–80 m², 1–2PN – cần đội vận hành xác nhận cả dự án.'])
sheet('Can dang nghi sai', ['ID căn', 'ID dự án', 'Dự án', 'Diện tích', 'Phòng ngủ', 'Giá USD', 'Vì sao nghi'], rows, [9, 9, 28, 10, 10, 10, 70])
# 3. Tien ich de xuat (chua nhap)
rows = []
for pid, p in sorted(R.items()):
    for c in p['checks']:
        if c['field'] == 'TienIch' and c['verdict'] in ('lech', 'thieu_o_minh'):
            rows.append([pid, p['name'], c['confidence'], c.get('suggested_vi'), c['external'], '\n'.join(c.get('source_urls') or [])[:1200]])
sheet('Tien ich de xuat', ['ID', 'Dự án', 'Độ tin cậy', 'Đề xuất tích / bỏ tích', 'Nguồn nói gì', 'Nguồn'], rows, [7, 26, 11, 50, 60, 45])
# 4. Sua o man Du an (khong co trong file Excel)
MAN = [
 (37, 'Tên EN', 'Central Point 219 China', 'Central Point 219 Trung Kinh', 'Tên EN bị dịch máy "Trung Kính" thành "China". Đổi tên EN sẽ đổi link EN – cần làm redirect 301 từ link cũ.'),
 (577, 'Tên dự án', 'Somerset West Lake Hanoi', "Wil'que Westlake Hotel & Residences (?)", "Tòa 254D Thụy Khuê nay mang tên Wil'que Westlake Hotel & Residences (do AK Investment and Development vận hành, cải tạo 2025), Ascott không còn trang này. Cần đội kinh doanh xác nhận trước khi đổi tên/link."),
 (6, 'Quận', 'Hoàng Mai', 'Hai Bà Trưng', 'Park Hill thuộc Times City, địa chỉ chính 458 Minh Khai, Hai Bà Trưng (ngõ 13 Lĩnh Nam chỉ là cổng phụ). Đổi quận sẽ đổi link trang – cần redirect.'),
 (294, 'Chủ đầu tư', '21.0523938…, 105.8366946… (toạ độ)', '(xoá hoặc ghi đơn vị vận hành)', 'Ô chủ đầu tư đang chứa toạ độ.'),
 (1761, 'Chủ đầu tư', 'Chủ đầu tưCông ty CP Hóa Dầu Quân Đội', 'Công ty CP Hóa dầu Quân đội (Mipec)', 'Thừa chữ "Chủ đầu tư" dính liền.'),
 (182, 'Chủ đầu tư', 'AccorHotels , có trụ sở tại Paris, Pháp .', '(đơn vị vận hành: Accor)', 'Accor là đơn vị vận hành, không phải chủ đầu tư; dấu cách thừa.'),
 (742, 'Chủ đầu tư', 'CÔNG TY TNHH ĐẦU TƯ BẤT ĐỘNG SẢN HƯNG PHÚ', 'CTCP Đầu tư Văn Phú – Invest (?)', 'Báo chí ghi CĐT là Văn Phú – Invest; mô tả SEO trên web cũng ghi Văn Phú. Cần xác nhận pháp nhân.'),
 (18, 'Năm hoàn thành', '2013', '2012', 'CTBUH + Báo Đầu tư: hoàn thành, bàn giao cuối 2012 (tin cậy cao).'),
 (49, 'Năm hoàn thành', '2001', '1998', 'Khai trương 1998, cải tạo 2016.'),
 (3, 'Năm hoàn thành', '2013', '2014', 'Giai đoạn 1 bàn giao cuối 2014.'),
 (1684, 'Năm hoàn thành', '2015', '2014', 'Bàn giao, đưa vào sử dụng từ 2014.'),
 (1679, 'Năm hoàn thành', '2014', '2015', 'Bàn giao từ khoảng 7/2015.'),
 (928, 'Năm hoàn thành', '2012', '1997', 'Xây năm 1997, 2012 là năm cải tạo.'),
 (35, 'Ghi chú', '', '', 'Bài viết dự án (trang quản trị web) của Skylake 1,4 MB, Metropolis 0,6 MB, Fraser Residence 1,2 MB do ảnh nhúng base64 – làm trang chậm; tôi xử lý ở phần quản trị web.'),
]
sheet('Sua o man Du an', ['ID', 'Mục', 'Đang ghi', 'Đề xuất', 'Ghi chú'], [list(x) for x in MAN], [7, 16, 40, 40, 80])
# 5. Do tin cay thap - chua sua
applied = {(c['id'], c['field']) for c in CH if c.get('src') == 'tay'}
rows = []
for pid, p in sorted(R.items()):
    for c in p['checks']:
        if c['field'] in ('DiaChi', 'QuyMo', 'DienTich', 'PhongNgu', 'SoHuu') and c['verdict'] in ('lech', 'thieu_o_minh') and (pid, c['field']) not in applied:
            rows.append([pid, p['name'], FN.get(c['field']), c['confidence'], str(c['ours'])[:400], str(c['external'])[:600], c.get('suggested_vi'), '\n'.join(c.get('source_urls') or [])[:1000]])
sheet('Chua sua (it nguon)', ['ID', 'Dự án', 'Mục', 'Độ tin cậy', 'Mình đang ghi', 'Nguồn nói', 'Gợi ý', 'Nguồn'], rows, [7, 24, 14, 10, 40, 50, 45, 40])
# 6. Nguon
rows = []
for pid, p in sorted(R.items()):
    for s in p['sources']:
        rows.append([pid, p['name'], s.get('type'), s.get('url'), s.get('note')])
sheet('Nguon da doc', ['ID', 'Dự án', 'Loại', 'Link', 'Ghi chú'], rows, [7, 26, 11, 60, 60])
# 0. Tong quan
ws = wb['Sheet']; ws.title = 'Tong quan'
cnt = collections.Counter(c['field'] for c in CH)
files = collections.Counter(c['file'] for c in CH)
lines = [
 ['ĐỐI CHIẾU THÔNG TIN DỰ ÁN ĐĂNG WEB RESI – 11/12/2026'],
 ['Nguồn dữ liệu: file DuAnWeb_579duan_20261211_0828.xlsx (579 dự án) + 2.161 căn đang đăng trên web (10/12) + 58 dự án lớn đối chiếu với web chủ đầu tư / vận hành, báo chí, CTBUH, Wikipedia và 3 đối thủ (hanoi-living, vietlonghousing, sakurahousing).'],
 [''],
 ['Tổng số ô cần sửa', len(CH)], ['Số dự án', len({c['id'] for c in CH})],
 ['  Quy mô dự án', cnt['QuyMo']], ['  Diện tích căn', cnt['DienTich']], ['  Loại phòng ngủ', cnt['PhongNgu']], ['  Địa chỉ', cnt['DiaChi']], ['  Hình thức sở hữu', cnt['SoHuu']],
 [''],
 ['CÁCH NHẬP'],
 ['1. Màn "Dự án đăng web" > Nhập Excel > chọn file Nhap_DuAnWeb_01… > Xem trước > kiểm tra danh sách cũ → mới > Lưu.'],
 ['2. Nhập lần lượt 01 → 15 (mỗi file ≤ 25 dự án). File 01–03 là các dự án lớn đã đối chiếu nguồn ngoài – nên nhập trước.'],
 ['3. File chỉ có sheet NoiDung; sheet DichVuTienIch để trống nên KHÔNG đụng tới dịch vụ/tiện ích.'],
 ['4. Ô "[XOA]" = xoá câu chờ "Thông tin đang được cập nhật." để web ẩn mục Quy mô (181 dự án).'],
 ['5. Nếu Lưu báo lỗi/timeout: đợi 1 phút, Xem trước lại đúng file – 0 thay đổi nghĩa là đã lưu.'],
 [''],
 ['VÌ SAO QUAN TRỌNG'],
 ['- 181 trang dự án tiếng Việt đang hiện nguyên câu "Quy mô: Thông tin đang được cập nhật."'],
 ['- 43 dự án lớn có Quy mô dài hơn 220 ký tự nên web ẩn mất cả mục (Lotte, Times City, Royal City, Dolphin…). Bản mới đều ≤ 220 ký tự.'],
 ['- 9 dự án đang hiện ghi chú biên tập nội bộ ra web (Skylake, Indochina Plaza, Sunshine Center, The Manor, GreenBay, 5 tòa nhỏ "Số căn hộ đang được xác nhận").'],
 ['- Sai số liệu có nguồn: Lotte (233 căn/300 phòng → 258 căn hộ dịch vụ; khách sạn 318 phòng), Fraser Suites (86 → 280 căn), Grandeur Palace (175 → 142 căn trong tháp), Elegant Suites (diện tích "43–1246 m²"), Smart City (Quy mô chỉ là 1 đường link)…'],
 ['- Sai địa chỉ: Dolphin Plaza và Vinhomes Westpoint ghi Cầu Giấy (đúng: Nam Từ Liêm); Royal City 72 → 72A; D\'.Capitale số 1 → 119 Trần Duy Hưng; Elegant Suites, My Way, Hanoi Central sai số nhà.'],
 ['- 222 dự án: khoảng diện tích không bao được các căn đang đăng; 82 dự án: thiếu loại phòng hoặc ghi sai mẫu (trang EN/JA ẩn cả mục).'],
 [''],
 ['KHÔNG CÓ TRONG FILE NHẬP (xem các sheet sau)'],
 ['- "Tien ich de xuat": gym chỉ được tích ở 12/579 dự án dù nguồn xác nhận có gym ở gần như mọi tòa lớn; nhưng mục Gym nằm trong nhóm "Dịch vụ đi kèm" – cần đội vận hành quyết định có tích hàng loạt không.'],
 ['- "Can dang nghi sai": căn có diện tích/số phòng ngủ nghi nhập sai (vd. căn 8 m² ở Metropolis, căn 501 m² 1PN giá 600 USD).'],
 ['- "Sua o man Du an": tên EN "Central Point 219 China", Somerset West Lake đã đổi thương hiệu, năm hoàn thành sai, ô chủ đầu tư chứa toạ độ.'],
 ['- "Chua sua (it nguon)": phát hiện chỉ có 1 nguồn yếu – chưa sửa.'],
 ['- Điện dự phòng / nước nóng: không nguồn công khai nào nêu – cần đội vận hành xác nhận (283 dự án ghi "không có điện dự phòng", 237 dự án "bình 50 lít").'],
]
for l in lines: ws.append(l)
ws.column_dimensions['A'].width = 120; ws.column_dimensions['B'].width = 12
ws['A1'].font = Font(bold=True, size=14)
for r in (12, 19, 27): ws.cell(row=r, column=1).font = Font(bold=True)
for row in ws.iter_rows():
    for c in row: c.alignment = Alignment(wrap_text=True, vertical='top')
fn = f'{D}/BaoCao_DoiChieu_DuAnWeb_2026-12-11.xlsx'
wb.save(fn); print(fn, {s: wb[s].max_row-1 for s in wb.sheetnames})
