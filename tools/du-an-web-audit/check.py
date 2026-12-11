import sys, json, re, collections
sys.stdout.reconfigure(encoding='utf-8')
P = json.load(open(sys.argv[1],encoding='utf-8'))
A = json.load(open(sys.argv[2],encoding='utf-8'))['items']
units = collections.defaultdict(list)
for a in A: units[a['pid']].append(a)
out = {}
def nums(s, lang):
    if not s: return []
    s = s.replace('～','-').replace('–','-')
    if lang=='vi':
        s = re.sub(r'(\d)\.(\d{3})(?!\d)', r'\1\2', s)   # 1.576 -> 1576
        s = re.sub(r'(\d),(\d)', r'\1.\2', s)            # 58,4 -> 58.4
    else:
        s = re.sub(r'(\d),(\d{3})(?!\d)', r'\1\2', s)
    s = s.translate(str.maketrans('０１２３４５６７８９','0123456789'))
    return sorted(float(x) for x in re.findall(r'\d+(?:\.\d+)?', s))
PLACE = re.compile(r'đang được cập nhật|being updated|更新しています|cập nhật sau|TBA|N/A', re.I)
issues = collections.defaultdict(list)
textcount = collections.Counter()
for p in P:
    pid=p['id']; f=p['f']
    for k,v in f.items():
        for l in ('vi','en','ja'):
            t=v[l] or ''
            if PLACE.search(t): issues['placeholder'].append((pid,p['name'],k,l,t[:80]))
        if k!='TenDuAn' and v['vi']: textcount[(k,v['vi'].strip())]+=1
        if k in ('DienTich','QuyMo','DiaChi','NuocNong'):
            nv, ne, nj = nums(v['vi'],'vi'), nums(v['en'],'en'), nums(v['ja'],'ja')
            if v['vi'] and (nv!=ne or nv!=nj):
                issues['numbers_differ_'+k].append((pid,p['name'],nv,ne,nj))
        if k!='TenDuAn' and not (v['vi'] or '').strip():
            issues['empty_'+k].append((pid,p['name']))
        if v['vi'] and (not v['en'] or not v['ja']):
            issues['missing_translation_'+k].append((pid,p['name'],bool(v['en']),bool(v['ja'])))
    # bedrooms format
    pn = (f.get('PhongNgu',{}).get('vi') or '').strip()
    if pn:
        parts=[x.strip() for x in pn.split(',')]
        ok = all(re.fullmatch(r'Studio|\d+ phòng ngủ', x) for x in parts)
        if not ok: issues['bedroom_format'].append((pid,p['name'],pn))
    # vs listed units
    U = units.get(pid, [])
    if U:
        areas=[u['area'] for u in U if u.get('area')]
        dt = nums(f.get('DienTich',{}).get('vi'),'vi')
        if areas and dt:
            lo,hi = min(dt), max(dt)
            bad=[a for a in areas if a<lo-0.5 or a>hi+0.5]
            if bad: issues['area_outside_range'].append((pid,p['name'],f['DienTich']['vi'],sorted(set(bad)),len(U)))
        elif areas and not dt:
            issues['area_empty_but_units'].append((pid,p['name'],min(areas),max(areas),len(U)))
        beds = sorted({u['beds'] for u in U if u.get('beds') is not None})
        have=set()
        for x in pn.split(','):
            x=x.strip()
            if x=='Studio': have.add(0)
            m=re.match(r'(\d+) phòng ngủ',x)
            if m: have.add(int(m.group(1)))
        if pn:
            miss=[b for b in beds if b not in have and not (b==1 and 0 in have and 1 in have)]
            if miss: issues['beds_listed_not_in_text'].append((pid,p['name'],pn,beds,len(U)))
        else:
            issues['beds_empty_but_units'].append((pid,p['name'],beds,len(U)))
        # district
        addr=(f.get('DiaChi',{}).get('vi') or '')
        dn = U[0].get('dname','').replace(' district','').strip()
        import unicodedata
        def fold(s): return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn').replace('đ','d')
        if dn and fold(dn) not in fold(addr):
            issues['address_district_mismatch'].append((pid,p['name'],addr,U[0].get('dname')))
    p['n_units']=len(U)
# boilerplate
boiler = [(k,t[:90],n) for (k,t),n in textcount.most_common() if n>=10]
json.dump({'issues':issues,'boiler':boiler}, open(sys.argv[3],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('projects with listed units:', sum(1 for p in P if p['n_units']), 'units', sum(p['n_units'] for p in P))
for k,v in issues.items(): print(f'{k}: {len(v)}')
print('--- boilerplate (>=10 projects share identical VI text)')
for b in boiler: print(b[2], b[0], '|', b[1])
json.dump(P, open(sys.argv[1].replace('.json','_u.json'),'w',encoding='utf-8'), ensure_ascii=False)
