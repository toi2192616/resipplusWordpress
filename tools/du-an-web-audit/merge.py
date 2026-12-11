import sys, json, re, collections, importlib.util, os
sys.stdout.reconfigure(encoding='utf-8')
spec = importlib.util.spec_from_file_location('manual', sys.argv[3]); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
P = {p['id']:p for p in json.load(open(sys.argv[1],encoding='utf-8'))}
A = json.load(open(sys.argv[2],encoding='utf-8'))['items']
U = collections.defaultdict(list)
for a in A: U[a['pid']].append(a)
def fnum(x): return ('%.1f' % x).rstrip('0').rstrip('.')
def area_text(lo,hi):
    if abs(lo-hi)<0.05: return {'vi':f"{fnum(lo).replace('.',',')} m²",'en':f"{fnum(lo)} m²",'ja':f"{fnum(lo)}㎡"}
    return {'vi':f"{fnum(lo).replace('.',',')}–{fnum(hi).replace('.',',')} m²",'en':f"{fnum(lo)}–{fnum(hi)} m²",'ja':f"{fnum(lo)}～{fnum(hi)}㎡"}
def nums_vi(s):
    s=(s or '').replace('～','-').replace('–','-')
    s=re.sub(r'(\d)\.(\d{3})(?!\d)',r'\1\2',s); s=re.sub(r'(\d),(\d)',r'\1.\2',s)
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?',s)]
def beds_text(b):
    vi=[];en=[];ja=[]
    for x in sorted(b):
        if x==0: vi.append('Studio'); en.append('Studio'); ja.append('スタジオ')
        else: vi.append(f'{x} phòng ngủ'); en.append(f'{x} bedroom'+('s' if x>1 else '')); ja.append(f'{x}ベッドルーム')
    return {'vi':', '.join(vi),'en':', '.join(en),'ja':'、'.join(ja)}
def parse_beds(s):
    have=set(); other=[]
    for x in (s or '').split(','):
        x=x.strip()
        if not x: continue
        if x.lower()=='studio': have.add(0)
        elif re.fullmatch(r'\d+ phòng ngủ',x): have.add(int(x.split()[0]))
        else:
            other.append(x)
            for m in re.findall(r'(\d+) phòng ngủ', x): have.add(int(m))
    return have, other
CH=[]
def add(pid, field, new, reason, conf, src='auto'):
    p=P[pid]; old=p['f'].get(field,{'vi':None,'en':None,'ja':None})
    def same(a,b): return (a or '').strip()==(b or '').strip()
    if all(new[l] is None or same(new[l], old[l]) for l in ('vi','en','ja')): return
    CH.append({'id':pid,'name':p['name'].strip(),'field':field,'old':old,'new':new,'reason':reason,'conf':conf,'src':src})
PLACE='Thông tin đang được cập nhật.'
for pid,p in P.items():
    f=p['f']
    err=M.LISTING_ERR.get(pid, [])
    units=[] if err is None else [u for u in U.get(pid,[]) if not any(abs((u.get('area') or 0)-e)<0.05 for e in err) and (u.get('area') or 0)>=15]
    # Dien tich
    areas=[u['area'] for u in units]
    if pid in M.AREA:
        lo,hi,why=M.AREA[pid]; nlo,nhi=min([lo]+areas),max([hi]+areas)
        add(pid,'DienTich',area_text(nlo,nhi),why,'nguồn ngoài','tay')
    elif areas:
        dt=nums_vi(f.get('DienTich',{}).get('vi'))
        if dt:
            lo,hi=min(dt),max(dt); nlo,nhi=min([lo]+areas),max([hi]+areas)
            if nlo<lo-0.5 or nhi>hi+0.5:
                add(pid,'DienTich',area_text(nlo,nhi),f'Căn đang đăng có diện tích {fnum(min(areas))}–{fnum(max(areas))} m², ngoài khoảng cũ.','dữ liệu căn đang đăng')
        else:
            add(pid,'DienTich',area_text(min(areas),max(areas)),'Mục đang trống trong khi dự án có căn đang đăng.','dữ liệu căn đang đăng')
    # Loai phong
    lb={u['beds'] for u in units if u.get('beds') is not None}
    pn=f.get('PhongNgu',{}).get('vi'); have,other=parse_beds(pn)
    if pid in M.BEDS:
        bset,why=M.BEDS[pid]
        if bset is not None:
            nb=set(bset)|{b for b in lb if not (b==1 and 0 in bset)}
            add(pid,'PhongNgu',beds_text(nb),why,'nguồn ngoài','tay')
    else:
        addb={b for b in lb if b not in have and not (b==1 and 0 in have)}
        if other or addb:
            nb=have|addb
            if nb:
                why=[]
                if other: why.append(f'Có chữ ngoài mẫu ({", ".join(other)}) nên trang EN/JA đang ẩn cả mục loại phòng.')
                if addb: why.append(('Mục đang trống' if not have else 'Thiếu loại phòng')+' — căn đang đăng có: '+', '.join('Studio' if b==0 else f'{b} PN' for b in sorted(lb))+'.')
                add(pid,'PhongNgu',beds_text(nb),' '.join(why),'dữ liệu căn đang đăng')
    # Quy mo placeholder
    if (f.get('QuyMo',{}).get('vi') or '').strip()==PLACE and (pid,'QuyMo') not in M.TEXT:
        add(pid,'QuyMo',{'vi':'[XOA]','en':'[XOA]','ja':'[XOA]'},'Câu chờ "Thông tin đang được cập nhật." đang hiện nguyên trên trang tiếng Việt; xoá để ẩn mục cho tới khi có số liệu thật.','dữ liệu nội bộ')
for (pid,field),(vi,en,ja,why,conf) in M.TEXT.items():
    add(pid,field,{'vi':vi,'en':en,'ja':ja},why,conf,'tay')
for pid in M.PENDING_COUNT:
    q=P[pid]['f']['QuyMo']; n=re.search(r'cao (\d+) tầng',q['vi']).group(1)
    add(pid,'QuyMo',{'vi':f'Dự án gồm một tòa nhà cao {n} tầng.','en':f'The development has one {n}-storey building.','ja':f'{n}階建ての建物1棟です。'},'Câu "Số căn hộ đang được xác nhận." là ghi chú nội bộ đang hiện ra web.','dữ liệu nội bộ','tay')
# kiem tra do dai VI cua cac truong web gioi han
LIM={'QuyMo':220,'SoHuu':220,'DienDuPhong':160,'NuocNong':160}
bad=[(c['id'],c['field'],len(c['new']['vi'])) for c in CH if c['field'] in LIM and c['new']['vi'] not in (None,'[XOA]') and len(c['new']['vi'])>LIM[c['field']]]
print('QUA DAI:', bad)
json.dump(CH, open(sys.argv[4],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
c=collections.Counter(x['field'] for x in CH); print(len(CH),'thay đổi /',len({x['id'] for x in CH}),'dự án', dict(c))
print(collections.Counter(x['conf'] for x in CH))
