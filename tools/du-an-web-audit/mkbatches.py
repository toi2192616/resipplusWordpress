import sys, json, collections
sys.stdout.reconfigure(encoding='utf-8')
P={p['id']:p for p in json.load(open(sys.argv[1],encoding='utf-8'))}
A=json.load(open(sys.argv[2],encoding='utf-8'))['items']
U=collections.defaultdict(list)
for a in A: U[a['pid']].append(a)
groups = [
 [1,80,35,3,2,11,4,88],            # Vinhomes/Lotte
 [15,6,63,1712,199,1650,1704,197],  # Ciputra, Park Hill, Sun Grand, D' Le Roi Soleil...
 [8,265,1967,32,202,269,16,10],     # Hoàng Thành, Lancaster, Indochina, 6th Element, Pacific Place, Discovery, TL No1
 [17,14,1684,1760,18,37,78,742],    # HK Tower, Golden Westlake, Golden Palace, Tràng An, Dolphin, Central Point, Mandarin, Grandeur
 [1679,1680,1707,1761,48,179,21,984], # Watermark, Aqua Central, Sunshine Center, Mipec LB, Ngoc Khanh Plaza, Imperia SG, Hoa Binh Green, Westpoint
 [927,1637,300,283,577,928,85,38],  # Five, Fraser x2, Somerset x4, Oakwood
 [49,308,45,182,203,285,280,294,941,1011,733,951], # Pan Pacific, Diamond WL, Elegant, Novotel, Pentstudio, Roygent, Authentic, Hanoi Club, Pegasy, HNC, My Way, Hanoi Central
]
yesno = {'GYM2':'gym','SWIMINGPOOL1':'bể bơi trong nhà','SWIMINGPOOL2':'bể bơi ngoài trời','TREEM':'khu vui chơi trẻ em','MALL':'siêu thị','TTTM':'TTTM','SHOP':'cửa hàng tiện lợi','CAFE':'cafe','NHAHANG':'nhà hàng','LETAN':'lễ tân','BAOVE':'bảo vệ 24/7'}
for gi,g in enumerate(groups,1):
    out=[]
    for pid in g:
        p=P[pid]; f=p['f']
        units=U.get(pid,[])
        out.append({
          'id':pid,'name_vi':p['name'],'name_en':f['TenDuAn']['en'],'name_ja':f['TenDuAn']['ja'],
          'our_page':f'https://propertyplus.com.vn/vi/ (project id {pid})',
          'DiaChi':f['DiaChi']['vi'],'DienTich':f.get('DienTich',{}).get('vi'),'PhongNgu':f.get('PhongNgu',{}).get('vi'),
          'SoHuu':f.get('SoHuu',{}).get('vi'),'QuyMo':f.get('QuyMo',{}).get('vi'),
          'DienDuPhong':f.get('DienDuPhong',{}).get('vi'),'NuocNong':f.get('NuocNong',{}).get('vi'),
          'tien_ich_dang_tich':[v for k,v in yesno.items() if any(s['code']==k and s['has'] for s in p['svc'])],
          'can_dang_tren_web':{'so_can':len(units),'dien_tich':sorted({u['area'] for u in units}),'phong_ngu':sorted({u['beds'] for u in units})},
        })
    json.dump(out, open(f"{sys.argv[3]}/batch{gi}.json",'w',encoding='utf-8'), ensure_ascii=False, indent=1)
    print(gi, [o['name_vi'] for o in out])
