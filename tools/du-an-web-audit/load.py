import sys, openpyxl, json, collections
sys.stdout.reconfigure(encoding='utf-8')
wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
nd = list(wb['NoiDung'].iter_rows(values_only=True))[1:]
dv = list(wb['DichVuTienIch'].iter_rows(values_only=True))
P = collections.OrderedDict()
for r in nd:
    p = P.setdefault(int(r[0]), {'id':int(r[0]),'name':r[1],'f':{},'svc':[]})
    p['f'][r[2]] = {'vi':r[4],'en':r[5],'ja':r[6]}
hdr = dv[0]
for r in dv[1:]:
    P[int(r[0])]['svc'].append(dict(zip(['grp','code','label','has','incl','vi','en','ja','opts','kind'], r[2:])))
json.dump(list(P.values()), open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False)
print(len(P))
