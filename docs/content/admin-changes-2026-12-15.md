# Admin change log 15/12/2026 (Dev B)

## Hanoi list page, Japanese (Menu tỉnh thành → record 1 → language row id 3, `ja`)
URL: https://propertyplus.com.vn/ja/rental-apartment/ha-noi (API `ja/Reference/GetIndexProvince?alias=ha-noi`)

Why: Search Console (16/11–13/12) shows 815 impressions but only 5 clicks, at positions 12–27, for the main Japanese
queries (ハノイ不動産 203 impressions at position 11.9, ハノイ 賃貸, ハノイ サービスアパート variants, ハノイ マンスリー マンション).
The old article was machine-translated, used 2023 market data, contained errors (「ホーチミン市地区」), and showed outdated
phone and email details. It was not written in keigo.

| Field | Before | After |
|---|---|---|
| Tiêu đề (H1) | ハノイで高級賃貸アパートを探す | ハノイの賃貸アパート・サービスアパートを探す |
| Giới thiệu ngắn (intro under H1 on the new site) | 手頃から高級までの価格のハノイ賃貸アパートメント…✅… | keigo summary (see API) |
| Meta Description | ハノイの賃貸アパート・サービスアパートを、手頃な価格から… | …約2,200件を掲載しております。日本人街・タイホー・ミーディンなどエリア別の家賃相場… |
| Meta Title | unchanged | ハノイの賃貸アパート・サービスアパート｜家賃相場と最新の物件一覧 |
| Nội dung | 8 sections, ~8K chars, machine translation | `hub-2026-12-15/menuitems-1_ja.html` |

The new content covers:
- the two housing types, with example buildings;
- rent by number of bedrooms and by district (medians and interquartile ranges from the 2,200 listed units, apt-index 14/12);
- the Japanese, Korean and Mỹ Đình school areas, linking to blogs #109, #106, #131 and the Japanese-school landing;
- the steps from enquiry to move-in;
- short stays, after-move-in services and a 6-question FAQ;
- current contacts from Admin (4F Kinh Đô, JA hotline 032.9297.979, katsu@).

All 29 links returned 200 on both live and loikaka before saving. After saving, the API text is byte-identical to the
draft (ignoring whitespace), the links are identical, and the EN and VI rows are unchanged.

Rollback: Office repo `deliverables/admin-backup-2026-12-15/menuitems-1-ja.json` (full API payload before the change).
Images reused: hanoi1/4/6.jpeg, with alt text corrected to match what the photos show.

## Hanoi list page, English (same record, language row id 2, `en`)
URL: https://propertyplus.com.vn/en/rental-apartment/ha-noi

Why: Search Console (16/11–13/12) shows 321 impressions, 1 click and average position 33.8. Top queries: "apartment for rent in hanoi"
(43.2), "apartments in hanoi" (36), "hanoi serviced apartment for rent" (14.5). The old article was a poor machine translation
with typos ("dowm", "geoprapcal", "arange") and 2023 data. Tiêu đề rút gọn held pasted junk ("Hanoi 3. Hanoi apartment rental
marketpartment for rent"), which showed in the breadcrumb JSON-LD on live and as the article heading on the new site.

| Field | Before | After |
|---|---|---|
| Tiêu đề (H1) | Apartment For Rent In Hanoi | unchanged (exact match for the top query) |
| Tiêu đề rút gọn | Hanoi 3. Hanoi apartment rental marketpartment for rent | Hanoi apartments for rent |
| Giới thiệu ngắn | Apartments and serviced apartments arange from the normal to high –end… | rewritten (see API) |
| Meta Description | Browse apartments and serviced apartments for rent in Hanoi… | About 2,200 apartments and serviced apartments for rent in Hanoi. Compare rents by district… |
| Meta Title | unchanged | Hanoi Apartment for Rent \| Serviced & Luxury Apartments \| Property Plus |
| Nội dung | 8 sections, machine translation | `hub-2026-12-15/menuitems-1_en.html` (same data and structure as JA, written for all expats; serviced-apartment intent sent to /en/rental-apartment/ha-noi/serviced-apartment to avoid cannibalisation; links to the international-schools blog #66) |

Checks: all 31 links returned 200 on live and loikaka before saving. After saving, the API text equals the draft and the links
are identical; the JA row still equals its draft and the VI row is unchanged.
Rollback: Office repo `deliverables/admin-backup-2026-12-15/menuitems-1-en.json`.
