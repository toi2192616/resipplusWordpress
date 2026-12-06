---
name: Property Plus Resi
description: Luxury apartment rentals in Hanoi, shown as lit prices on a dusk map of West Lake, read on mist paper.
colors:
  lantern: "#E4B866"
  lantern-hi: "#EFCB82"
  brass: "#7C5A16"
  water: "#0D1C27"
  land: "#18242E"
  road: "#243543"
  line-dk: "#33475A"
  silver: "#8FA3B4"
  mist: "#DCE4EA"
  paper: "#F3F5F7"
  paper-2: "#E7ECF0"
  white: "#FCFDFD"
  ink: "#0A1219"
  ink-2: "#3E4C59"
  line: "#CDD6DE"
  danger: "#A93B2A"
  ok: "#2E6B4F"
typography:
  display:
    fontFamily: "'Prata', 'Shippori Mincho', Georgia, serif"
    fontSize: "clamp(2.25rem, 1.45rem + 2.6vw, 3.6rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.005em"
  display-ja:
    fontFamily: "'Shippori Mincho', 'Prata', 'Hiragino Mincho ProN', 'Yu Mincho', serif"
    fontSize: "clamp(2rem, 1.3rem + 2.2vw, 3.1rem)"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.02em"
  heading-ja:
    fontFamily: "'Shippori Mincho', 'Prata', 'Hiragino Mincho ProN', 'Yu Mincho', serif"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.02em"
  headline:
    fontFamily: "'Prata', 'Shippori Mincho', Georgia, serif"
    fontSize: "clamp(1.75rem, 1.35rem + 1.3vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: "'Prata', 'Shippori Mincho', Georgia, serif"
    fontSize: "clamp(1.4rem, 1.2rem + .65vw, 1.85rem)"
    fontWeight: 400
    lineHeight: 1.25
  title-sm:
    fontFamily: "'Prata', 'Shippori Mincho', Georgia, serif"
    fontSize: "1.2rem"
    fontWeight: 400
    lineHeight: 1.3
  subhead:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  body-lead:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.7
  small:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: ".875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: ".8125rem"
    fontWeight: 500
    lineHeight: 1.4
  button:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.2
  price:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: "1.9rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  pin-label:
    fontFamily: "'Be Vietnam Pro', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, system-ui, sans-serif"
    fontSize: ".8125rem"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "tnum"
rounded:
  r-sm: "8px"
  control: "10px"
  r: "12px"
  r-lg: "16px"
  pill: "999px"
spacing:
  hdr: "64px"
  hdr-compact: "58px"
  gutter: "20px"
  wrap: "1200px"
  section: "clamp(64px, 8vw, 112px)"
  panel: "clamp(28px, 4.2vw, 60px)"
components:
  button-primary:
    backgroundColor: "{colors.lantern}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.lantern-hi}"
  button-line:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "48px"
  button-line-hover:
    backgroundColor: "rgba(127, 149, 168, 0.14)"
  button-line-on-dark:
    backgroundColor: "transparent"
    textColor: "{colors.mist}"
  button-line-on-dark-hover:
    backgroundColor: "{colors.land}"
  input-field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
    height: "46px"
  select-on-dark:
    backgroundColor: "{colors.water}"
    textColor: "{colors.white}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 38px 10px 14px"
    height: "48px"
  chip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  chip-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  segment-option:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "40px"
  segment-option-checked:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  nav-link:
    textColor: "{colors.mist}"
    padding: "0 12px"
    height: "64px"
  lang-pill:
    backgroundColor: "transparent"
    textColor: "{colors.mist}"
    rounded: "{rounded.pill}"
    padding: "0 11px"
    height: "32px"
  lang-pill-current:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
  price-pin:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.lantern}"
    typography: "{typography.pin-label}"
    rounded: "{rounded.pill}"
    padding: "5px 10px 6px"
  price-pin-active:
    backgroundColor: "{colors.lantern}"
    textColor: "{colors.ink}"
  pin-cluster:
    backgroundColor: "rgba(10, 18, 25, 0.94)"
    textColor: "{colors.lantern}"
    typography: "{typography.pin-label}"
    rounded: "{rounded.pill}"
    padding: "4px 11px 4px 4px"
  lift-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "14px"
    width: "280px"
  price-card:
    backgroundColor: "{colors.water}"
    textColor: "{colors.mist}"
    rounded: "{rounded.r-lg}"
    padding: "24px"
  reading-panel:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r-lg}"
    padding: "{spacing.panel}"
  form-card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r-lg}"
    padding: "28px"
  result-plate:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "18px 12px"
  result-plate-active:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.r}"
  ledger-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "14px"
  ledger-row-hover:
    backgroundColor: "#E9EEF2"
---

# Design System: Property Plus Resi

## Overview

**Creative North Star: "West Lake When the Lamps Come On"**

The map of Hanoi at dusk is the page. A dark navy water ground carries the header, the footer, the first viewport and the price card, and the residences sit on it as small lit prices. Lantern gold is the light in a window: it marks what a tenant compares (the rent), where the homes are (the pins), and the one action that moves them forward. Everything else on the dark ground is mist and silver, stepped up in quiet blue-greys from water to land to road.

Reading happens on paper. Comparison and long-form content (the district ledger, services, consultants, building facts, articles, forms) sits on cool mist paper with near-black ink. On the home page these reading surfaces are cards lifted off the dark ground with one long, soft shadow; on inner pages the paper is the whole page under a dark header and above a dark footer, and the dark price card is the piece of dusk that floats on it. Paper is flat and divided by 1px hairlines rather than boxes. On paper the gold role passes to brass, a darker bronze that holds its contrast.

Type is a quiet, two-script pairing: Prata for Latin headings and building names, Shippori Mincho for Japanese headings, Be Vietnam Pro for everything operational, with tabular figures wherever numbers are compared. Density is moderate: generous section rhythm, tight data rows. The system refuses the classifieds look, a grid of identical listing cards with badges above a search bar; residences appear as pins, list plates and table rows. This world was taken as the default direction while the direction decision stayed open; changing direction means swapping these tokens and the home and finder first viewports.

**Key Characteristics:**
- Dark map as landscape: the first viewport of home and the right half of the finder are a full-bleed, blue-tinted dark map.
- One warm accent: lantern gold for prices, pins and the single primary action; brass carries that role on paper.
- Two grounds: water for navigation, maps and the price card, mist paper for reading.
- Prata 400 headings, Shippori Mincho 600 on Japanese pages, Be Vietnam Pro for UI.
- Flat paper with hairlines; one lift shadow for surfaces that float across grounds.
- One layout switch at 1024px.

## Colors

A dusk palette: a ramp of cool blue-greys from lake water to mist, one warm lantern gold, and its darker brass for paper.

### Primary
- **Lantern Gold** (#E4B866): the rent on the dark ground (pin labels, cluster labels, signature-building rents, the price card), the filled state of the active pin, and the one gold button of a view. It is also the focus ring on dark grounds (9.36:1 on water). Text on gold is always Night Ink (10.19:1).
- **Lantern Glow** (#EFCB82): the hover state of the gold button.

### Secondary
- **Old Brass** (#7C5A16): the gold role on paper, where lantern would fall to 1.69:1. Used for text links and "see all" links with an arrow, arrow glyphs at the end of rows, line icons in fact strips and contact rows, FAQ and article chevrons, the required-field asterisk, the focus ring and text caret inside paper surfaces, and building price ranges in finder plates and the detail fact strip. Holds 5.77:1 on paper and 4.90:1 on mist.

### Neutral
Dark ground, from deepest to lightest:
- **Dusk Water** (#0D1C27): the page ground, header, footer, mega menu, map background, the gallery band, the price card, the dark home section and the About hero. Also the browser theme colour.
- **Lakeshore Land** (#18242E): the first step up on dark. Photo placeholders on dark, the hero search box (at 92% opacity), map zoom buttons, hover ground for header icon buttons and the price card's line button.
- **Night Road** (#243543): 1px dividers on dark (header and footer borders, rules between sections, mobile menu rows), the cluster count badge, zoom button hover.
- **Harbor Line** (#33475A): outlines of controls on dark: language pills, the menu button, footer social buttons, hero search selects, lightbox buttons, the price card's line button.
- **River Silver** (#8FA3B4): secondary text on dark: field labels, notes, breadcrumbs, footer links, the "/month" suffix, the pin count (6.65:1 on water).
- **Lake Mist** (#DCE4EA): primary text on dark (13.47:1 on water), the ground of the home reading panels, the fill of the current language pill.

Paper, from lightest to darkest:
- **Card White** (#FCFDFD): raised surfaces on paper: form fields, the filter box, chips, form cards, leader cards, the hot result plate.
- **Mist Paper** (#F3F5F7): the reading ground of inner pages, the finder list panel and the lift card.
- **Paper Shade** (#E7ECF0): hover ground for rows on paper, photo placeholders, neutral form messages. Inside a mist panel it shifts to #E9EEF2.
- **Paper Hairline** (#CDD6DE): 1px rules on paper, field, chip and segment borders. Inside a mist panel it shifts to #B6C3CE.
- **Slate Ink** (#3E4C59): secondary text on paper (8.06:1), field labels, meta lines.
- **Night Ink** (#0A1219): text on paper (17.26:1), the pin body, selected chip, segment and page fills, text on gold.

### Status
- **Brick** (#A93B2A): invalid field border, error message text (on #F6E5E1), the remove-from-saved hover.
- **Lake Green** (#2E6B4F): success message text (on #E2EFE8) and the check icons for services included in the rent.

### Named Rules
**The Lantern Rule.** At rest, lantern gold marks three things only: a price, a residence pin, and the single primary action of the view; the focus ring on dark grounds is the one functional exception. A gold element that is none of these is drift, not precedent. The build currently also uses lantern for hover tints on dark-ground links and controls, the current-page underline and the saved-count badge in the header, the pressed Save state, and the selected facility dot on the nearby map; do not extend those.

**The Two Golds Rule.** Lantern lives on the dark ground; brass lives on paper. Any gold meaning on paper (link, icon, range, focus ring, caret) uses brass, and paper surfaces reset the focus token to brass.

**The Dusk Ramp Rule.** Depth on the dark ground comes only from stepping up water, land, road and line-dk. No other dark hue enters the system.

## Typography

**Display Font:** Prata (with Shippori Mincho, Georgia, serif)
**Body Font:** Be Vietnam Pro (with Hiragino Kaku Gothic ProN, Yu Gothic UI, Yu Gothic, Meiryo, system-ui, sans-serif)
**Japanese Display Font:** Shippori Mincho 600 (with Prata, Hiragino Mincho ProN, Yu Mincho, serif), loaded from Google Fonts on Japanese pages only

**Character:** A calm, high-contrast serif at regular weight for names and headings, over a clear Vietnamese-designed sans that carries every diacritic. Japanese headings switch to a refined Mincho, so each audience reads its own script at its best. Prata (400) and Be Vietnam Pro (400, 500, 600) are self-hosted as WOFF2 subsets that include Vietnamese.

### Hierarchy
- **Display** (Prata 400, clamp(2.25rem, 1.45rem + 2.6vw, 3.6rem), 1.1): the home hero H1 (in white, max 14ch) and the About hero H1. On Japanese pages the home hero uses **Display JA** (Shippori Mincho 600, clamp(2rem, 1.3rem + 2.2vw, 3.1rem), 1.3, max 11em).
- **Headline** (Prata 400, clamp(1.75rem, 1.35rem + 1.3vw, 2.5rem), 1.2): page H1 on building, apartment, content and status pages. Articles use a larger clamp(1.85rem, 1.4rem + 1.5vw, 2.75rem) at 1.22.
- **Title** (Prata 400, clamp(1.4rem, 1.2rem + .65vw, 1.85rem), 1.25): section H2 on home, detail and content pages; prose H2.
- **Title Small** (Prata 400, 1.2rem, 1.3): names in lists: district names in the ledger (1.6rem for the four largest), signature buildings (1.7rem for the lead), finder plates (1.25rem), blog cards, footer and mega-menu column heads (1.05rem).
- **Subhead** (Be Vietnam Pro 600, 1.125rem, 1.4): service items, prose H3 (1.15rem), detail sub-sections (1rem).
- **Body** (Be Vietnam Pro 400, 1rem, 1.6): all running text. **Body Lead** (1.0625rem, 1.7) for hero and page leads and article prose (1.75). Leads cap at 38–62ch; article bodies at 38em.
- **Small** (Be Vietnam Pro 400, .875rem): meta lines, footer lists, card summaries.
- **Label** (Be Vietnam Pro 500, .8125rem): field labels, breadcrumbs, notes, table heads.
- **Price** (Be Vietnam Pro 600, 1.9rem, 1.15, -0.01em, tabular): the rent on the price card. The "/month" suffix is always smaller (.9375rem), weight 400, in silver on dark or Slate Ink on paper.
- **Pin Label** (Be Vietnam Pro 600, .8125rem, 1, tabular): map pins and clusters.

### Named Rules
**The Two Scripts Rule.** On Japanese pages every heading (H1, H2 and the card and section titles) switches to Shippori Mincho 600 with 0.02em tracking and 1.4 leading. Building names in finder plates stay in Prata, because they are written in Latin script.

**The Tabular Figures Rule.** Every number a tenant compares (rents, counts, areas, page numbers, walking minutes) is set in tabular figures so columns align; running text uses lining figures.

**The Regular Display Rule.** Latin headings are Prata 400, never bolded and never set in the UI face. Weight 600 belongs to the UI: buttons, prices, names in rows.

## Layout

One switch: at 1024px and below the site becomes the phone and tablet interface; 640px and 560px only collapse columns. Hover-capable pointers open map cards on hover; touch pointers open them on tap, and on phones the home map does not pan with one finger.

- **Container:** content sits in a 1200px wrap with a 20px gutter on each side; the mega menu and footer use a wider 1240px inner width, and the header spans the full width with 28px side padding (16px at 1024px and below). The header is 64px tall (58px at 1024px and below) and sticky.
- **Home:** the first viewport is the map, full-bleed, viewport height minus the header (620px to 940px). On desktop the heading, lead and search sit in a left column (max 540px) over a water gradient that fades to transparent across min(820px, 64vw); on phones the column becomes a bottom sheet over a bottom-up gradient covering 74% of the height. Pins under the text column or within 46px of the map edge are hidden. Below, mist reading panels float in water bands of clamp(20px, 2.6vw, 36px); full sections use clamp(64px, 8vw, 112px) vertical padding.
- **Finder:** a two-pane app: a paper list panel of 460–560px on the left (footer included inside it) and the map filling the rest, both at full viewport height. At 1024px and below the list is the page and the map opens full-screen from a floating Map / List pill.
- **Building and apartment:** the photo band, then a main column beside a 360px price card that sticks 24px under the header, 56px apart. At 1024px and below the price card moves inline after the heading.
- **Content pages:** a paper page with 28–48px top and 72–120px bottom padding; articles pair a 38em text column with a 320px sticky aside.
- **Grids:** card grids gap 22–28px; blog grids are 3 columns (2 at 1024px, 1 on the smallest screens); team and gallery become horizontal snap rails on phones.

## Elevation & Depth

A hybrid system. On the dark ground, depth is tonal: surfaces step up from water to land to road, with 1px road hairlines. Paper is flat and separated by 1px hairlines. A single long, soft lift shadow marks the few surfaces that float across grounds (paper over the dark map, dusk over paper), and small, tighter shadows sit under map marks so they read against the map tiles.

### Shadow Vocabulary
- **Lift** (`box-shadow: 0 24px 48px -20px rgba(4, 10, 15, .55), 0 2px 6px rgba(4, 10, 15, .18)`): home reading panels and the lift card over the dark ground; the dark price card over paper.
- **Mega menu** (`box-shadow: 0 30px 60px -30px rgba(0, 0, 0, .7)`): the full-width area menu under the header.
- **Hot plate** (`box-shadow: 0 14px 32px -18px rgba(10, 18, 25, .35)`): the finder result linked to the hovered pin; the only shadow on paper.
- **Pin** (`box-shadow: 0 3px 8px rgba(0, 0, 0, .55)`): price pins; clusters use `0 4px 12px rgba(0, 0, 0, .5)` and the building's own pin `0 4px 10px rgba(0, 0, 0, .5)`.
- **Map control** (`box-shadow: 0 8px 20px -8px rgba(0, 0, 0, .6)`): the zoom control; the floating Map / List pill uses `0 12px 28px -10px rgba(0, 0, 0, .6)`.

### Named Rules
**The Lift Rule.** Only a surface that crosses grounds takes the lift shadow: a mist panel or lift card over the dark ground, the dark price card over paper. Paper content on paper is never lifted, except the hot result plate.

**The Hairline Rule.** On paper, separation is a 1px line in Paper Hairline, and on dark a 1px line in Night Road. Do not box content to separate it.

## Shapes

Soft, consistent corners on a small scale: 8px for small thumbnails, 10px for every control (buttons, fields, selects, segments, page numbers, icon buttons), 12px for photos and cards, 16px for panels, the price card, form cards, the filter box and featured photos. Map marks, chips, language pills, the floating Map / List toggle, the "all photos" button and lightbox buttons are full pills (999px). The lift card uses 14px and lightbox photos 6px, both off the scale.

The pin silhouette is a pill with an 8px square tail rotated 45°, carrying the same gold hairline as the pill. Photo frames are fixed: 4:3 for residence photos (lift card, finder plates, signature buildings, unit rows), 3:4 for consultants, 3:2 for blog and activity cards, 16:10 for press and the featured article, 16:9 for article heroes and video. The detail gallery is one rounded silhouette: only its outer corners are rounded, with 6px gaps between photos; on phones it becomes a square-cornered swipe rail.

Icons are hand-drawn line SVGs on a 24-unit grid, 1.6 stroke, round caps and joins, 15–22px, always in currentColor.

## Components

### Buttons
Solid, unhurried controls with one warm voice.
- **Shape:** gently rounded (10px), minimum 48px tall, 22px side padding, 600 weight at 1rem, 8px gap to an optional leading icon.
- **Primary:** lantern gold with Night Ink text. One per view: "See on the map" in the home search, "Request a viewing" on the price card and as the viewing form submit, "Send request" on forms.
- **Hover / Focus:** hover shifts to Lantern Glow; press moves down 1px; transitions 0.2s on the house easing. Focus is a 2px ring offset 2px (lantern on dark, brass on paper). Busy and disabled states drop to 60% opacity.
- **Line:** transparent with a 1px outline in the text colour. On paper it is ink, and hover adds a faint blue-grey tint (rgba(127, 149, 168, .14)): "About us", "Clear filters", "Ask a consultant". On the dark price card ("Save") it is mist with a Harbor Line outline, turning land with a silver outline on hover.
- **Text link:** brass, 600, followed by an arrow; underlines on hover.

### Chips
- **Style:** filter pills 40px tall, Card White ground, Paper Hairline border, ink text at 500 / .9375rem, with an optional tabular count in Slate Ink.
- **State:** hover darkens the border to Slate Ink; the current chip fills Night Ink with paper text and a silver count. At 640px and below the row becomes a horizontal scroll rail that bleeds to the screen edge.
- **Segmented control (bedrooms):** 40px by at least 52px, 10px corners, hairline border; the checked option fills Night Ink with paper text; focus draws a brass ring on the visible option.

### Cards / Containers
- **Reading panel (home):** Lake Mist ground, 16px corners, clamp(28px, 4.2vw, 60px) padding, lift shadow. Inside it the hairline and hover ground shift darker (#B6C3CE, #E9EEF2) so they still read on mist. At 560px and below: 26px 18px padding, 12px corners.
- **Form card:** Card White, 1px Paper Hairline border, 16px corners, 28px padding (24px to 36px on Contact, 20px on the smallest screens). Holds the viewing or advice form beside a short consultant list.
- **Result plate (finder):** a list row, not a card: a 172px 4:3 thumbnail (8px corners) beside the building name (Prata), a meta line with the brass price range, up to three matching units (spec left, tabular price right) and a brass "N more in this building" link. Rows are separated by hairlines. When its pin is hovered, the plate turns Card White with 12px corners and the hot-plate shadow.
- **Unit row:** 96px 4:3 thumbnail, bedrooms and area in 600, floor and baths in Slate Ink, the price right-aligned, a brass arrow that nudges 3px on hover over a Paper Shade ground.
- **Photo cards (signature buildings, blog, press):** the photo carries the shape (12px, or 8px for press); text sits below without a box. Photos scale to 1.03 over 0.6–0.7s on hover.

### Inputs / Fields
- **Style:** label above (Label style, Slate Ink, 6px gap); field Card White, 46px tall, 1px Paper Hairline border, 10px corners, 10px 14px padding; selects use a custom Slate Ink chevron; textareas start at 96px. Placeholder text is #66737F.
- **Focus:** the global 2px ring offset 2px, brass on paper; the text caret is brass. Hover darkens the border to #AEBAC5.
- **Error / Disabled:** an invalid field takes a Brick border; the status message below appears on #F6E5E1 (error) or #E2EFE8 (success). Required fields carry a brass asterisk.
- **On dark (home search):** a box of Lakeshore Land at 92% with a Harbor Line border, 16px corners and 18px padding; selects are 48px on Dusk Water with white text, a silver chevron and a Harbor Line border. At 1024px and below only Area and the gold button remain, side by side.

### Navigation
- **Header:** Dusk Water, 64px, Night Road bottom border. The brand (gold pin logo with "Property Plus" in Prata) on the left, then links in mist at 500 / .9375rem, each the full header height. The chevron beside Areas opens a full-width mega menu of four columns (district, type, bedrooms, signature buildings) with Prata column heads and silver links, fading in over 0.2s from 6px above.
- **Language switch:** 32px pills in the order 日本語, EN, VI, with a Harbor Line border; the current language fills Lake Mist with ink text.
- **Mobile (1024px and below):** a 44px menu button opens a full-screen water sheet: 56px link rows with road dividers, area lists inline in two columns, language pills at the bottom at 40px.
- **Breadcrumbs:** Label size, silver on dark and Slate Ink on paper, above the H1.
- **Pagination:** 40px squares with 10px corners; the current page fills Night Ink with paper text.
- **Footer:** Dusk Water with silver text, four columns (brand and company, contact lines from the back office, districts in two columns, company links), Prata column heads in white, a legal line above a road hairline.

### Price Pin and Cluster (signature)
A residence on the map is a dark pill with a gold hairline and a gold price.
- **Pin:** Night Ink pill, lantern text, 1px lantern hairline at 75% opacity, Pin Label type, 5px 10px 6px padding, pin shadow, tail pointing to the building. The label is the building's lowest rent in short form ($2.4k); buildings with several homes append a silver count (·3). Its accessible name reads in full: building, "from $2,400", number of homes.
- **Active:** on hover, keyboard focus, or when its row is hovered in the finder list, the pin fills lantern with ink text and scales to 1.06 (0.18s colour, 0.25s scale), rising above its neighbours.
- **Cluster:** when pins would overlap on screen (a greedy elliptical spacing seeded by the building with most homes, off from zoom 16), they merge into a centred pill: a 24px Night Road count badge in white, then the lowest rent with "+" (〜 on Japanese pages), lantern hairline at 50%. Clicking flies to the group's bounds over 0.6s.
- **Map ground:** Esri World Dark Gray tiles tinted toward night water by a CSS filter (sepia, hue-rotate 168°, saturate 1.9, brightness .78, contrast 1.08), labels at 62% opacity, zoom buttons 38px on Lakeshore Land.

### Lift Card (signature)
Hovering or tapping a gold price lifts the residence into view on mist paper.
- **Shape:** 280px wide, 14px corners, Mist Paper ground, lift shadow, opening 30px above the pin and panning the map to keep 40px clear.
- **Content:** a 4:3 photo; the rent range in Prata 1.5rem with tabular figures and a small "/month"; the building name in 600; bedrooms and size; "N homes available" in Slate Ink; a line under a hairline giving the nearest supermarket and its walking time; "View building" in brass with an arrow.
- **Data limit:** the walking-time line comes from the building's recorded supermarket (or, failing that, market) in the back office. The data cannot tell a Japanese supermarket apart, so the card says "Nearest supermarket" (最寄りのスーパー), never "Japanese supermarket", and follows the recorded type.
- **Behaviour:** on desktop home, one building (a signature building in view, else the largest) is kept as its own pin with its card open on load.

### Price Card (signature)
The rent and the next step, held on the dark ground beside paper content.
- **Style:** Dusk Water, mist text, 16px corners, 24px padding, lift shadow, sticky beside the content on desktop.
- **Content:** the rent in the Price style in lantern ("Price on request" at 1.25rem when the data has none), a summary line, the gold "Request a viewing" button, a line "Save" button, and phone and LINE rows under a road hairline with silver icons and labels.
- **Article variant:** in the blog article aside the same card carries a white Prata title and a short note in place of the rent, with "See on the map" as its gold button.

### District Ledger (signature)
Inventory as a readable table on a home reading panel: district name (Prata, larger for the four largest districts), homes, buildings, typical (median) rent and lowest rent, right-aligned in tabular figures, with a 1px ink rule under the head row and hairlines between rows. The whole row is the link; hover or keyboard focus tints it, and hover nudges the brass arrow 4px right. At 1024px and below the head row hides and each figure carries its own small label.

### Nearby Map
On building and apartment pages a smaller dusk map shows the building as a filled lantern pill with its name, and everyday places as 14px mist dots ringed in water, listed beside the map with walking times. Walking times are labelled as straight-line estimates.

## Do's and Don'ts

### Do:
- **Do** keep the dark map as the ground of the first viewport, with text on a water gradient that fades to transparent, not in a box.
- **Do** write rent as "$4,550/month": tabular figures, the suffix smaller, lighter and quieter (silver on dark, Slate Ink on paper).
- **Do** use brass (#7C5A16) for links, arrows and line icons on paper, and keep body links in ink.
- **Do** separate paper content with 1px hairlines (#CDD6DE, or #B6C3CE inside mist panels).
- **Do** frame residence photos at 4:3 with object-fit: cover over a land or Paper Shade placeholder.
- **Do** give every interactive element a 2px focus ring offset 2px: lantern on dark, brass on paper.
- **Do** change layout once, at 1024px.
- **Do** collapse transitions to 0.01ms under prefers-reduced-motion.

### Don't:
- **Don't** build a classifieds grid of identical listing cards with badges above a search bar; residences are pins on the map, plates in a list and rows in a table.
- **Don't** use lantern gold for navigation states, hover tints, counters, facility markers or decoration.
- **Don't** put lantern gold text or focus rings on paper (1.69:1).
- **Don't** show more than one gold button in a view.
- **Don't** add eyebrow or kicker labels above headings; context comes from the breadcrumb and the line under the H1.
- **Don't** bold Latin headings or set them in the UI face.
- **Don't** add a new hue for depth on the dark ground; step up water, land, road.
- **Don't** add scarcity, rating or award badges to residences.
