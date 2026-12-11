# Ghi file nhap Excel dung mau "Du an dang web": chi cac dong thay doi, toi da N du an / file
# args: template.xlsx changes.json outdir prefix [per_file]
import sys, json, copy, os, collections
import openpyxl
sys.stdout.reconfigure(encoding='utf-8')
tpl, chf, outdir, prefix = sys.argv[1:5]
per = int(sys.argv[5]) if len(sys.argv)>5 else 25
CH = json.load(open(chf,encoding='utf-8'))
FIELD_NAME = {}
wb0 = openpyxl.load_workbook(tpl, read_only=True)
for r in wb0['NoiDung'].iter_rows(min_row=2, values_only=True):
    FIELD_NAME.setdefault(r[2], (r[3], r[7]))
order = ['TenDuAn','DiaChi','DienTich','PhongNgu','SoHuu','QuyMo','DienDuPhong','NuocNong']
prio = {c['id'] for c in CH if c.get('src')=='tay'}
by = collections.OrderedDict()
for c in sorted(CH, key=lambda c:(0 if c['id'] in prio else 1, c['id'], order.index(c['field']))):
    by.setdefault(c['id'], []).append(c)
for c in CH: c['file']=None
ids = list(by)
os.makedirs(outdir, exist_ok=True)
files=[]
for i in range(0, len(ids), per):
    chunk = ids[i:i+per]
    wb = openpyxl.load_workbook(tpl)
    ws = wb['NoiDung']
    style_row = [copy.copy(ws.cell(row=2, column=c)._style) for c in range(1, 9)]
    ws.delete_rows(2, ws.max_row)
    ws2 = wb['DichVuTienIch']; ws2.delete_rows(2, ws2.max_row)
    r = 2
    for pid in chunk:
        for c in by[pid]:
            name, note = FIELD_NAME[c['field']]
            vals = [str(pid), c['name'], c['field'], name, c['new']['vi'], c['new']['en'], c['new']['ja'], note]
            for col, v in enumerate(vals, 1):
                cell = ws.cell(row=r, column=col, value=v); cell._style = copy.copy(style_row[col-1])
            c['file'] = i//per+1
            r += 1
    hd = wb['HuongDan']
    hd.cell(row=2, column=1, value=f'File gồm {len(chunk)} dự án (chỉ các dòng cần sửa). Sửa xong vào màn "Dự án đăng web" > Nhập Excel > Xem trước > Lưu.')
    fn = os.path.join(outdir, f'{prefix}_{i//per+1:02d}_{len(chunk)}duan.xlsx')
    wb.save(fn); files.append((fn, len(chunk), r-2))
for f in files: print(f)
json.dump(CH, open(chf.replace('.json','_files.json'),'w',encoding='utf-8'), ensure_ascii=False, indent=1)
