# StayFlow Design v2 — the source of truth

This folder replaces the old v5 prototype. Every page of the site must look like these screens.
The `.dc.html` files are the exact reference: open them as text and copy their layout, sizes, spacing, radius, colours and text.

| File | Screen | Route |
|---|---|---|
| StyleGuide.dc.html | Colours, type, components, motion | (reference only) |
| Main.dc.html | Home | `/` |
| Search.dc.html | Search results with filters | `/packages`, `/destinations/:slug` list part |
| Package.dc.html | Package detail with booking card | `/packages/:id` |
| Checkout.dc.html | Checkout and payment | `/bookings/new`, payment page |
| Traveller.dc.html | Traveller dashboard + trip planner | `/traveller`, `/traveller/trips/:id` |
| Host.dc.html | Host (provider) dashboard | `/partner` |
| Mobile.dc.html | Home at 390 px | `/` on phone |

Note: the `.dc.html` files load `./support.js`, which does not exist in our repo. Do not try to run them; read them as markup. Scenes drawn with SVG are only stand-ins for photos.

## 1. Colours (only three, plus neutrals)

| Token | Hex | Use |
|---|---|---|
| `navy` (primary) | `#0F1B2D` | Text, primary buttons, selected chips, host sidebar, final banner |
| `ivory` (secondary) | `#F4F1EC` | Page background, soft panels, avatars |
| `champagne` (accent) | `#C8A97E` | Rare fills: "New" tag, one accent button per page, highlighted chart bar |
| `champagne-ink` | `#7A6446` | Small accent text: section labels, stars, pending badge text |
| `white` | `#FFFFFF` | Cards, frames, inputs |
| `input` | `#FAF8F5` | Input backgrounds |
| `muted` | `#6B6F78` | Secondary text |
| `body` | `#3E4450` | Long body text |
| `heading-2` | `#80868F` | Grey second line of headings (large text only) |
| `line` | `#E7E3DC` / `#EFEBE4` | Borders, dividers |
| `line-strong` | `#D9D4CB` | Outline buttons |
| `success` | `#2F6B4F` on `#E6EEE9` | Confirmed, paid, available, discounts |
| `error` | `#A33A2E` on `#F5E5E2` | Cancelled, rejected, failed, form errors |
| `pending` | `#7A6446` on `#F3EDE3` | Pending, test mode |
| `neutral badge` | `#3E4450` on `#ECEDEF` | Completed, draft |

No other colours. No orange or saffron. No gradients except the navy photo overlays.

## 2. Type

- One font: **Manrope** (Google Fonts) 400, 500, 600, 700. Replace General Sans and Inter Tight everywhere.
- Hero: 72–80 px desktop, 42 px phone, weight 700, letter-spacing -0.045em, line-height 1.0.
- Section heading: 48–52 px (32 px phone), 700, -0.045em, line-height 1.05, written as two lines: a statement in navy, then a short line in `heading-2` grey. Example: "Choose your next escape." / "Hand-picked across India."
- Page title (inner pages): 44 px, same two-tone rule.
- Card title 17–22 px 600. Body 15–18 px, line-height 1.6–1.7. Labels 13 px 700 uppercase, letter-spacing .12em, `champagne-ink`.
- Numbers (stats, prices): 600–700, letter-spacing -0.04em.

## 3. Shape and layout

- Max content width 1240 px (hero frame 1408 px). Section padding 96 px top and bottom desktop, 56 px phone.
- Radius: page frame 32, hero image 24, images 22–24, cards 20–24, inputs 12, buttons and chips fully rounded (pill).
- Cards: white on ivory, no heavy shadows. Only the booking card gets `0 20px 50px rgba(15,27,45,.08)`.
- Dashboards: 248 px sidebar (white for traveller and admin, navy for host), content on ivory, white panels with radius 24.

## 4. Components

- Primary button: navy pill, white text 15 px 600, padding 15×28.
- Secondary button: outline pill `line-strong`, with a 34 px navy circle holding ↗ on the right.
- Accent button: champagne pill with navy text. At most one per page.
- Inputs: label above (13 px 600), input 15 px, padding 13×16, `input` background, `line` border, radius 12. Errors in `error` red under the field.
- Chips: pill, outline by default, navy fill when selected.
- Status badges: pill, 12–13 px 600, colours from section 1.
- Icons: lucide-react, stroke 1.8, never emoji.
- Hero header: menu sits inside the photo as a see-through pill (`rgba(255,255,255,.14)`, border `.22`), active item white.

## 5. The home hero is one connected block

A white frame (radius 32, padding 12) holds, top to bottom: the photo (radius 24) with the menu on top, the "New" pill, the hero title, text, two buttons, and the white search panel docked inside the bottom of the photo with "Popular" chips; then the four stats with thin left dividers. Nothing is outside that frame until the Destinations section.

Photo overlays: top-to-bottom `rgba(15,27,45,.55) → .2 → .35 → .75` and left-to-right `rgba(15,27,45,.55) → 0` so white text always reads.

## 6. Motion

- Hero title: each word rises 24 px and fades in, 0.7 s, 100 ms apart. Then text, buttons, search panel, stats follow in that order.
- Hero photo: scale 1.08 → 1 over 2.4 s.
- Sections: on first scroll into view, the heading fades up, then cards follow 100 ms apart (IntersectionObserver hook, CSS only, no new library).
- Hover: cards lift 6 px and their photo scales 1.05 (0.35 s); buttons lift 2 px (0.2 s).
- Dashboard numbers count up once.
- `prefers-reduced-motion`: no animation. No layout shift.

## 7. Photos

- Real photos from the seed (Unsplash), calm and slightly muted, of the actual place. Never random stock people or neon colours.
- Every photo with text on it gets the navy overlay above.
- Card photos: object-fit cover, lazy-loaded, fixed height so nothing jumps.

## 8. Words

- Short, specific, Indian places and names. No "discover your next adventure", no emoji, no exclamation marks.
- Prices in rupees with Indian grouping (₹2,48,600). Dates like "15–18 Jan".

## 9. Pages not drawn here

Login, register, forgot and reset password, profile, wishlist, my bookings, booking detail, admin pages, 404: build them from the same parts. Auth pages use a split layout: the left half is a photo with the overlay and a two-tone heading, the right half is the white form panel.
