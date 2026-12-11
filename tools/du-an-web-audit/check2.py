import sys, json, re, collections, unicodedata
sys.stdout.reconfigure(encoding='utf-8')
P = json.load(open(sys.argv[1],encoding='utf-8'))
A = json.load(open(sys.argv[2],encoding='utf-8'))['items']
U = collections.defaultdict(list)
for a in A: U[a['pid']].append(a)
def fold(s): return ''.join(c for c in unicodedata.normalize('NFD',(s or '').lower()) if unicodedata.category(c)!='Mn').replace('đ','d')
def big(s, lang):
    if not s: return set()
    s=s.replace('～','-').replace('–','-')
    if lang=='vi': s=re.sub(r'(\d)\.(\d{3})(?!\d)',r'\1\2',s); s=re.sub(r'(\d),(\d)',r'\1.\2',s)
    else: s=re.sub(r'(\d),(\d{3})(?!\d)',r'\1\2',s)
    return {float(x) for x in re.findall(r'\d+(?:\.\d+)?',s) if float(x)>=10}
R = collections.defaultdict(list)
for p in P:
    pid=p['id']; f=p['f']; u=U.get(pid,[])
    # district
    addr=f['DiaChi']['vi'] or ''
    if u:
        dn=re.sub(r'\s*district$','',u[0].get('dname',''),flags=re.I)
        if dn and fold(dn) not in fold(addr): R['quan_lech'].append((pid,p['name'],addr,dn,len(u)))
    # QuyMo numbers (>=10) differ across languages
    q=f.get('QuyMo',{})
    if q.get('vi'):
        a,b,c=big(q['vi'],'vi'),big(q.get('en'),'en'),big(q.get('ja'),'ja')
        if a!=b or a!=c: R['quymo_so_lech_ngon_ngu'].append((pid,p['name'],sorted(a^b),sorted(a^c)))
        # arithmetic: "gồm N căn" vs breakdown? skip
    # QuyMo internal: "cao N tầng, gồm M căn hộ" with M < units listed? skip
    # Hot water/backup contradictions with services
    dp=(f.get('DienDuPhong',{}).get('vi') or '')
    if 'không có nguồn điện dự phòng' in dp:
        bigb = re.search(r'cao (\d+) tầng', q.get('vi') or '')
        if bigb and int(bigb.group(1))>=15: R['khong_dien_du_phong_nhung_cao_tang'].append((pid,p['name'],bigb.group(0)))
    # amenities: gym rarely ticked
    has={s['code'] for s in p['svc'] if s['has']}
    if not has: R['khong_co_dich_vu_nao'].append((pid,p['name'],len(u)))
    txt=fold(' '.join((v.get('vi') or '') for v in f.values()))
    if ('be boi' in txt or 'ho boi' in txt) and not ({'SWIMINGPOOL1','SWIMINGPOOL2'}&has): R['chu_co_be_boi_nhung_khong_tich'].append((pid,p['name']))
    if 'gym' in txt and 'GYM2' not in has: R['chu_co_gym_nhung_khong_tich'].append((pid,p['name']))
    # JA name oddities
    ja=f['TenDuAn']['ja'] or ''
    if re.search(r'[ァ-ヶー]\s+[ァ-ヶー]', ja): R['ten_ja_co_dau_cach_giua_katakana'].append((pid,p['name'],ja))
    if f['TenDuAn']['en'] and re.search(r'[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]', fold(f['TenDuAn']['en'])+f['TenDuAn']['en'].lower()):
        R['ten_en_con_dau_tieng_viet'].append((pid,p['name'],f['TenDuAn']['en']))
    # address JA/EN with Vietnamese diacritics
    for l in ('en','ja'):
        t=f['DiaChi'][l] or ''
        if re.search(r'[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]', t.lower()): R['diachi_'+l+'_con_dau'].append((pid,p['name'],t))
    # SoHuu without period variant / boilerplate meaning
    # services values oddities
    for s in p['svc']:
        if s['has'] and s['kind']=='Chọn trong danh sách' and s['vi'] and s['opts']:
            opts=[o.strip() for o in s['opts'].split(';')]
            if s['vi'].strip() not in opts: R['gia_tri_dv_ngoai_danh_sach'].append((pid,p['name'],s['code'],s['vi']))
        if s['has'] and s['code']=='DIENNUOC' and s['vi'] not in (None,''):
            try:
                v=float(str(s['vi']).replace(',','.'))
                if v<=0 or v>500: R['han_muc_dien_nuoc_la'].append((pid,p['name'],s['vi']))
            except: R['han_muc_dien_nuoc_la'].append((pid,p['name'],s['vi']))
    # area listing tiny/huge
    for x in u:
        if x.get('area') and (x['area']<15 or x['area']>600): R['can_dien_tich_bat_thuong'].append((pid,p['name'],x['id'],x['area']))
json.dump(R, open(sys.argv[3],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
for k,v in R.items():
    print('=====',k,len(v))
    for x in v[:15]: print('   ',x)
