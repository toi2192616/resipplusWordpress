# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Plain Node.js server (Node 22, zero npm dependencies), server-rendered HTML + hand-written CSS/JS, same architecture as the Office redesign the user approved on 03/12/2026. It calls the same .NET back-office API as the current Resi site (`https://admin.propertyplus.com.vn`), so no PHP/WordPress is needed. Three languages, all first-class: English (default, home at `/`, inner pages `/en/...`), Vietnamese (`/vi/...`), Japanese (`/ja/...`). Runs locally only for this phase.

## Users

Stated by the user (04/12/2026): "five-star clients renting very luxurious five-star apartments". In practice: senior expatriate executives, diplomats and their families relocating to Hanoi (a large Japanese community, plus Korean, European, American), and the HR / relocation coordinators of the multinationals that house them. They rent serviced apartments and condominiums in buildings such as Lotte The Residence, Fraser Suites, Somerset, Pan Pacific, Oakwood, The Galleria, mostly in Tay Ho (West Lake), Ba Dinh, Hoan Kiem and Cau Giay, at roughly 1,500 to 6,000+ USD per month. They judge a home by the rooms in the photos, the view, what the rent includes (housekeeping, internet, gym, pool, breakfast), the commute, and what is nearby: Japanese and international schools, Japanese restaurants and supermarkets, hospitals, the lake. Many decide together with a spouse or an assistant, so a shortlist is shared.

## Product Purpose

PropertyPlus (company "Dai Loi Real Estate Trade & Investment JSC", Hanoi) is a tenant-side rental consultancy with a live inventory of apartments for rent. The website lets a visitor browse that inventory, understand each building and each unit, see the neighbourhood, and ask a consultant to arrange viewings. Success: a qualified tenant shortlists real units and sends a request (name, email, phone, need) that the sales team can act on, in the visitor's own language (there is a dedicated Japanese contact line and email).

## Positioning

What this site has that a generic listing portal does not: unit-level inventory with real interior photography and per-photo captions, what each building includes in the rent, a curated map of everyday places around each building (the "Easy Living" facilities: restaurants, bars, supermarkets, schools, hospitals, each with address, hours and phone), and named consultants who speak Vietnamese, English and Japanese. Claims are kept as the back office states them; nothing is inflated.

## Operating Context

- Content comes from the back office: `{lang}/Home/GetIndex`, `Home/HeaderInvokeAsync`, `Home/FooterInvokeAsync`, `Home/_GetIndexSuccess`, `Apartment/_GetAllDistrict`, `Apartment/_GetApartments` (POST, 12 per call), `Apartment/_GetDetail`, `Project/Detail`, `Project/_Project`, `Reference/GetIndex`, `Reference/GetIndexProvince`, Blogs/About/Service endpoints. Editors keep working there.
- Rent is USD per month as returned (`price`, `priceString`); area m²; bedrooms, bathrooms, bathtub, furniture. Display as given, never recompute.
- Villas (apartment type 3, reference loai 8) were removed from the site in September 2026 and stay removed (410).
- Photos come from `app.propertyplus.com.vn/back4resi/Photos\...` with backslashes to normalise; most are 4:3 and carry a PropertyPlus watermark in the top-right corner, so frames are 4:3 and never crop portrait shots badly.
- URLs must stay identical to production propertyplus.com.vn (SEO): `/vi/cho-thue-can-ho/...`, `/en|ja/rental-apartment/...`, project `/{province}/{district}/{alias}-{id}`, apartment `/{province}/{district}/{project}/{id}`, no trailing slash, `/` = English home.
- Consultation requests reach real sales staff; local testing must never send real leads unless explicitly switched on.

## Capabilities and Constraints

- In scope this phase: Home, apartment finder (list + map), area/district/bedroom landing pages (Reference), building (project) page, apartment page, blog list and article, About, Contact, favourites, 404, sitemap/robots.
- Later: Service, Owner, Easy Living pages, compare.
- Japanese copy in polite keigo (です・ます). Vietnamese in formal register. English plain and warm, hospitality register, never salesy.

## Brand Commitments

- Name PropertyPlus / Property Plus; the gold map-pin-with-plus logo is kept. Nothing else of the current look is binding; the user asked for a modern style fitting five-star clients.

## Evidence on Hand

Real live data: ~1,500+ apartments (2,175 listings including villas), ~560 buildings with units, interior photo sets with alt/caption per photo, building facts (sizes, bedroom mix, power backup, hot water, parking, handover year, ownership, owner), services included / not included per building with icons, utilities, FAQ per building, SEO articles per area and building, 95+ curated nearby places, 8 named consultants with photos, press items (VTV2 interview with the chairman). Absent and never to be fabricated: guest testimonials, ratings, awards, occupancy or "only 2 left" pressure, prices the API does not return.

## Product Principles

1. The home is the hero: real interiors lead, interface recedes.
2. Facts a tenant compares, in the same order everywhere: rent per month, bedrooms, bathrooms, area, what is included.
3. Location is life, not a pin: show what is around each building.
4. A person is one step away, in the visitor's language.
5. Quiet confidence: no urgency tricks, no superlatives the data cannot back.

## Accessibility & Inclusion

WCAG 2.2 AA: visible focus, 44px targets, 4.5:1 text contrast (also on dark grounds and over photos), reduced-motion support, keyboard-operable filters, gallery and map list, meaningful alt text from the API captions, Japanese line-breaking that does not split words awkwardly.
