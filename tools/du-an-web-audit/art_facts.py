import sys, json, glob, os, re, html
sys.stdout.reconfigure(encoding='utf-8')
rows={}
for fn in sorted(glob.glob(os.path.join(sys.argv[1],'*_vi.json')), key=lambda s:int(os.path.basename(s).split('_')[0])):
    pid=int(os.path.basename(fn).split('_')[0]); d=json.load(open(fn,encoding='utf-8'))
    c=d['ds'].get('content') or ''
    nb64=len(re.findall(r'data:image/[a-z]+;base64', c))
    t=re.sub(r'<img[^>]*>',' ',c); t=re.sub(r'<[^>]+>',' ',t); t=html.unescape(t); t=re.sub(r'\s+',' ',t)
    sents=[s.strip() for s in re.split(r'(?<=[\.\!\?])\s+', t) if re.search(r'\d+\s*(tầng|căn|tòa|toà|block|phòng|m2|m²|ha\b|năm)|chủ đầu tư|hoàn thành|bàn giao|khởi công|phát triển bởi|thiết kế bởi', s, re.I)]
    rows[pid]={'year':(d['pd'].get('releaseDate') or '')[:4],'owner':d['pd'].get('ownerInfo'),'meta':d['ds'].get('metaDescription'),'b64':nb64,'len':len(c),'facts':sents[:14]}
    print(f"{pid} | năm {rows[pid]['year']} | CĐT {rows[pid]['owner']} | base64 {nb64} | {len(c)} ký tự")
json.dump(rows, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
