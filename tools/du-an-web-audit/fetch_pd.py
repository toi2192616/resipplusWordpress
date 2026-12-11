import sys, json, time, urllib.request, os, glob
sys.stdout.reconfigure(encoding='utf-8')
ids=[]
for f in sorted(glob.glob(os.path.join(sys.argv[1],'batch*.json'))):
    ids += [x['id'] for x in json.load(open(f,encoding='utf-8'))]
out=sys.argv[2]
for pid in ids:
    fn=os.path.join(out,f'{pid}_vi.json')
    if os.path.exists(fn): continue
    req=urllib.request.Request(f'https://admin.propertyplus.com.vn/vi/Project/Detail?id={pid}', headers={'User-Agent':'pp-check'})
    try:
        d=json.load(urllib.request.urlopen(req, timeout=30))['result']
        keep={'pd':{k:d['projectDetail'].get(k) for k in ('projectName','address','releaseDate','ownerInfo','priceInfo','projectSize','ownership','areas','beedRoom','lat','lng','districtName','wardName')},
              'ds':{k:(d.get('dataSelected') or {}).get(k) for k in ('id','title','subTitle','description','content','alias','metaTitle','metaDescription')}}
        json.dump(keep, open(fn,'w',encoding='utf-8'), ensure_ascii=False)
        print(pid, 'ok', len(keep['ds'].get('content') or ''))
    except Exception as e:
        print(pid, 'ERR', e)
    time.sleep(1.1)
