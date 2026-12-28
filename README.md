# Property Plus Resi - ban thiet ke lai (Node thuan, khong npm)

Chay: `node server.mjs` (hoac `start.bat`) roi mo http://localhost:3200.
Du lieu: goi truc tiep API .NET `https://admin.propertyplus.com.vn` nhu theme WordPress Resi (can co mang). Khong co CSDL rieng.

Phong cach "Ho Tay luc len den": ban do Ha Noi toi la trang chu, moi can ho la 1 gia vang tren ban do; phan doc la mat giay suong.
Quy tac thiet ke: `DESIGN.md`. Doi tuong va giong van: `PRODUCT.md`. Huong da chon: `.impeccable/surfaces/src-pages-home-mjs.md`.

## Trang (GIU NGUYEN URL cua propertyplus.com.vn, 3 ngon ngu /vi /en /ja)
| URL (EN; VI dung goc `cho-thue-can-ho`, `ve-chung-toi`, `lien-he`) | Noi dung |
|---|---|
| `/`, `/ja`, `/vi` | Trang chu: ban do toi quanh Ho Tay + o tim (khu vuc, phong ngu, ngan sach), bang quan, toa tieu bieu, dich vu, chuyen vien, khach hang + bao chi, cam nang |
| `/en/rental-apartment` | Tim tren ban do: ghim gia moi toa + danh sach, loc tuc thi |
| `/en/rental-apartment/ha-noi/{quan}` | Trang quan (title/H1/bai SEO tu Admin) dung chung giao dien ban do; FAQ tu sinh (gia thap-cao nhat, so toa, so can, loai can) |
| `/en/rental-apartment/ha-noi/{quan}/{toa}-{id}` | Toa nha: anh, cac can dang trong theo so phong ngu, thong so, dich vu, xung quanh (sieu thi Nhat, phong kham... kem phut di bo), FAQ (cau Admin truoc, roi cau tu sinh tu du lieu cua toa: gia + so can, dien tich + phong ngu, dich vu da gom, sieu thi / phong kham gan nhat - thieu du lieu thi bo cau; `src/faq.mjs`) |
| `/en/rental-apartment/ha-noi/{quan}/{toa}/{id}` | Can ho: anh, gia, thong so, xung quanh, can cung toa, dat lich xem |
| `/en/blogs`, `/en/blog/{alias}-{id}` | Cam nang (loc chuyen muc `?catalogid=`, trang `?page=`) va bai viet; alias sai -> 301 |
| `/en/about-us`, `/en/about-us/{alias}-{id}` | Gioi thieu (13/12: anh tap the + so lieu, 4 diem khac biet kem anh dich vu, dai Tam nhin, chan dung lanh dao, so do to chuc HTML, luoi anh hoat dong; anh o public/img/about, nguon NGUON.txt); trang chinh sach (About/TinTucHoatDong) |
| `/en/contact` | Lien he: so/email theo ngon ngu (khach Nhat thay so tieng Nhat truoc), LINE, ban do van phong, form |
| `/en/buildings` | Danh sach 564 toa dang co can, theo quan, o loc ten |
| `/en/easy-living/{id}` (chung moi ngon ngu) | Dia diem tien ich (nha hang, khach san, sieu thi...) tu API `EasyLiving/_Detail`: anh, mo ta, thong tin, ban do Google (nap khi cuon toi), "Moi nguoi cung tim". Khong co trong sitemap (giong web chinh); id sai -> 404 |
| `/en/danh-sach-yeu-thich` | Can da luu (luu tren trinh duyet), gui danh sach cho chuyen vien (noindex) |
| `/sitemap.xml`, `/sitemaps/sitemap_{products,posts,pages,quan,type,villa}.xml` | Proxy sitemap cua Admin (giong theme WP 5/11/2026) |
| `/sitemaps/sitemap_units_{vi,en,ja}.xml` | Trang tung can ho, web tu sinh tu chi muc can (24/12/2026); chi muc chua san sang -> 503 |
| `/robots.txt` | Giu cac dong chan cua theme + chan `/api/` |
Redirect: bang LogUrlSite cua Admin + `data/legacy-redirects.json` (1 buoc 301), "/" cuoi, `/en` -> `/`, thieu tien to ngon ngu.

## Bien moi truong
- `PORT` (3200), `PP_API` (doi domain API), `PP_LOG=1` (log tung request). Chay sau IIS thi cong lay tu `ASPNETCORE_PORT` / `HTTP_PLATFORM_PORT` (chi nghe 127.0.0.1).
- Dong goi cho Windows Server + IIS (copy thu muc la chay, kem node.exe + web.config): `node tools/publish.mjs` -> `publish/resi-new/` + zip. Xem `HUONG-DAN-TRIEN-KHAI.md`.
- `PP_ORIGIN` (mac dinh `https://propertyplus.com.vn`): ten mien cho canonical, hreflang, og:url. Khac domain chinh thi sitemap cung doi domain theo.
- `PP_LIVE_FORMS=1`: form dat lich / tu van GUI THAT len Admin. Mac dinh chi chay thu (tra "da nhan" nhung khong gui lead) - dung de test tren may.
- `PP_NOINDEX=1`: dung cho server TEST - moi trang noindex (meta + header X-Robots-Tag), robots.txt `Disallow: /`. Huong dan dua len server: `HUONG-DAN-TRIEN-KHAI.md`.
- `PP_GTM_ID` (mac dinh `GTM-WRVHCF8Q`), `PP_GTM_DELAY=0` (nap GTM ngay, mac dinh nap tre), `PP_GSC_VERIFY` (ma the xac minh Search Console, mac dinh co san; rong = bo): xem `src/tracking.mjs`. GTM CHI bat khi `NODE_ENV=production` va KHONG co `PP_NOINDEX`; the xac minh Search Console luon co. Form gui THAT thanh cong (PP_LIVE_FORMS=1, khong dryRun) -> iframe an `/Apartment/IssueLeaseApartmentSuccses` (trigger chuyen doi GTM cu, `src/pages/form-success.mjs`).
- `PP_CACHE_MAX` (3000 muc) / `PP_CACHE_MB` (128): gioi han bo nho dem API (LRU). `/healthz`: uptime, cache, tuoi chi muc can, bo nho.
- `PP_EARLY_HOURS` (24) / `PP_EARLY_UNIT_HOURS` (6): ban luu qua TTL nhung chua qua so gio nay thi tra khach ngay, hoi Admin o nen (toa nha, quan, bai viet / tung can). `0` = tat, khach doi Admin nhu truoc. So luot: `/healthz` muc `early`. Xem `src/api-early.mjs`.
- `PP_INDEXNOW=1` + `PP_INDEXNOW_KEY` (32 ky tu hex): tu bao Bing trang them / sua / go, mac dinh TAT, chi chay tren propertyplus.com.vn. Xem `src/indexnow.mjs`, cach bat: `HUONG-DAN-TRIEN-KHAI.md`.
- `PP_INDEX=0`: tat chi muc can ho. Mac dinh server dung 1 chi muc moi can dang cho thue (~2.160 can / 565 toa, `data/apt-index.json`), lam moi moi `PP_INDEX_TTL` phut (60), vi API danh sach chi tra 12 can/lan.

## Ky thuat
- Khong thu vien npm. Server `server.mjs`; trang o `src/pages/*.mjs` (HTML dung san tren server); CSS/JS viet tay o `public/` (phuc vu tai `/assets/`).
- Ban do: Leaflet 1.9.4 (cdnjs) + nen Esri World Dark Gray (bat buoc ghi nguon Esri). Khi len san xuat nen dung nha cung cap tile co giay phep thuong mai (Esri/ArcGIS, Mapbox, MapTiler...).
- Font tu luu o `public/fonts` (`node tools/fetch-fonts.mjs`): Prata (tieu de), Be Vietnam Pro (chu). Shippori Mincho (tieu de tieng Nhat) nap tu Google chi tren trang /ja.
- Anh: logo va logo khach hang lay tu web Angular cu (PPlusAngularResi); nguon ghi trong tung file (`impeccable embed-prompt --read <anh>`). Anh can ho/toa nha lay tu API.
- Mobile: 1 diem chuyen, <=1024px la giao dien dien thoai/may tinh bang.
- `tools/shot.mjs`: chup trang bang Chrome headless rieng (khong dong Chrome cua ban). `tools/import-legacy-redirects.mjs`: chuyen bang redirect cua theme WP sang JSON.
- Test: `npm test` (= `node --test`, khong can cai gi): `test/faq.test.mjs` (FAQ tu sinh, toa co / khong co du lieu), `tools/wronglang-test.mjs`.
- `_office-legacy/`: ma cua ban thiet ke lai web Office ma du an nay duoc tach ra; khong file nao con dung toi.
