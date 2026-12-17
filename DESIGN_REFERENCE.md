# OLSC "Open Shelf" Design Reference

Developer-facing source of truth for the Open Library of Somali Community interface.

## 1. Product character

OLSC is a Somali-first, open digital library. The interface should feel warm, literary, calm and editorial — a public reading room rather than a SaaS dashboard.

- **Open:** every catalogue item is readable by anyone, with no tiers, badges or locks.
- **Somali-first:** Soomaali is the default locale; English and العربية (full RTL) are equal alternatives.
- **Mobile & low-bandwidth first:** one-column mobile layouts, system-friendly assets, offline support through a service worker.
- **Trustworthy:** provenance, rights and history are visible on every item; nothing claims more than the catalogue knows.

Avoid generic dashboard cards, gradients, glass effects, stock icon sets and placeholder disclaimers.

## 2. Source map

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Hash router, home page, item page, media-aware reader, search, collections, saved, contribute, shared cover/logo components |
| `src/views/AdminView.tsx` | Staff console: sign-in notice (auth disabled until real provider), contribution and report moderation, audit log, uploaded-file download |
| `src/views/AccountPanel.tsx` | Member sign-in notice, saved-list sync status and contribution history for authenticated sessions |
| `src/views/PdfViewer.tsx` | Lazy-loaded PDF.js viewer with page controls, zoom and download |
| `src/i18n.ts` | Global UI strings (Soomaali / English / العربية) |
| `src/pagesCopy.ts` | Secondary-page strings, item tabs, reader offline strings |
| `src/index.css` | Tokens, typography, responsive layout, RTL rules, components |
| `src/data/catalogue.ts` | Auto-generated real catalogue (Internet Archive, Wikimedia Commons, OpenAlex); no seed data |
| `src/data/collections.ts` | Auto-generated collections built from real records |
| `scripts/harvest_somali_open.mjs` | Repeatable harvester for open Somali materials (`--resume` backfills missing Commons files while reusing existing records) |
| `scripts/optimise_archive_thumbs.py` | Converts PNG/JPG/GIF thumbnails to WebP and rebuilds `thumbs-index.json` |
| `scripts/sync_archive_links.mjs` | Repoints catalogue thumbnail URLs at the optimised WebP files |
| `scripts/audit_archive.mjs` | Verifies every mirrored text/PDF/thumbnail and licence field |
| `src/a11y.test.tsx` | Automated axe-core accessibility checks on key routes |
| `public/archive/` | Mirrored OCR texts (`texts/`), PDFs (`pdfs/`), thumbnails (`thumbs/`), audit + manifest |
| `src/lib/search.ts` | Somali-aware normalisation and catalogue search |
| `src/lib/citations.ts` | Citation export (APA, MLA, Chicago, BibTeX, RIS, CSL-JSON) and plain-text record |
| `src/lib/api.ts` | Typed client for the backend API |
| `src/lib/offline.ts` | Offline reading list and cache helpers |
| `src/assets/somali-archive-hero.webp` | Primary archival storytelling image (optimised WebP) |
| `server/` | Node + SQLite API, seed, search, OAI-PMH and catalogue dumps |
| `public/font.html` | OLSC Osma type specimen |

## 3. Brand identity

- **Wordmark:** `Open Library` with the sub-line `of Somali Community`.
- **Somali descriptor:** `Maktabadda Furan ee Soomaaliyeed`.
- **Tagline:** *Every Somali story, in one open shelf.*
- **Logo:** `LogoMark` in `src/App.tsx` — an open book, a guiding star and leaf/laurel strokes in a single line weight. The favicon and PWA icons are simplified derivatives.
- **Typeface:** **OLSC Osma** is applied site-wide for display, body and labels. Arabic script falls back to self-hosted **Noto Naskh Arabic**.
- **Language selector:** always visible in the header; options are `Soomaali`, `English`, `العربية`. There is no Italian UI.

## 4. Colour tokens

| Token | Value | Use |
| --- | --- | --- |
| `--bone` | `#f6f1e6` | Page background |
| `--cream` | `#fcf9f2` | Cards, panels, text on dark |
| `--ink` | `#161a17` | Primary text |
| `--teal` | `#0e3a36` | Primary brand, buttons, shelf panel |
| `--teal-2` | `#155048` | Teal hover / secondary |
| `--clay` | `#c6532d` | Primary action, accents, links |
| `--clay-2` | `#a84221` | Clay hover |
| `--saffron` | `#e9b34b` | Highlight on dark, offline bar |
| `--sage` / `--sage-2` | `#dce7dc` / `#edf2ea` | Quiet surfaces, tags |
| `--plum` | `#592b48` | Research paper covers |
| `--muted` | `#575a52` | Secondary text |
| `--line` / `--line-2` | translucent ink | Hairlines and control borders |

## 5. Layout & components

- **Header:** sticky bone bar — brand lockup, primary nav (Collection, Search, Saved, Audio, Research, Story), language select, clay `Contribute` button, mobile menu.
- **Home:** hero search with live dropdown → woven diamond divider → shelf of five covers → transcript-first audio card → featured collection → research papers with field tabs → contribution panel → footer.
- **Item page:** real cover thumbnail (with procedural fallback), title, byline, read/download/save actions, source and original-file links, metadata grid, tabs **Details / Text / Related / History / Cite**, and an expandable issue-report form.
- **Reader:** mode-appropriate viewer — PDF.js viewer for documents, paginated OCR reader with **OLSC Osma / Serif** toggle, A−/A+, reflow, dark mode; audio player card; native video player; image viewer — plus offline save, per-media download, TXT download for text, citation copy and arrow-key navigation.
- **Search:** full-width search, type filters, count, cover rows, empty state.
- **Collections:** editorial cards with stacked covers and detail pages with facts and item list.
- **Saved:** saved items plus a "Ready to read offline" section.
- **Contribute:** four-step wizard — type → details/file → rights/audio consent → confirmation with reference.
- **Staff console:** contribution moderation, report queue and audit log; sign-in is disabled with an explanatory notice until a real authentication provider is configured.

## 6. Accessibility & i18n rules

- WCAG 2.2 AA target: semantic landmarks, visible `:focus-visible` rings, 44px tap targets, labelled controls, live regions for async status.
- `html[dir="rtl"]` and `.olsc-app[dir="rtl"]` flip layout direction; directional arrows mirror; Arabic headings use looser line-height.
- Catalogue content stays in its original language; UI chrome follows the selected locale.
- All motion is limited to short colour/transform transitions; scrolling is not globally animated.

## 7. Corpus rules

- No illustrative/seed catalogue records. Every record comes from Internet Archive, Wikimedia Commons or OpenAlex with an explicit open licence (CC0, public domain, CC BY, CC BY-SA) or a pre-1930 publication date.
- NC/ND licences, religious tracts, extremist media, AI-generated images and unrelated keyword matches are excluded by the harvester.
- Cover thumbnails, OCR reader text and PDFs up to 3 MB are mirrored locally; larger PDFs are streamed through a same-origin proxy that only serves stored catalogue URLs. Full originals remain downloadable from the source.
- `node scripts/audit_archive.mjs` must pass after any harvest; it verifies files, page data, PDF headers and open-licence/source fields.

## 8. What not to add

- No access-tier badges, locked items, registration walls or "request access" prompts.
- No demo/prototype disclaimers or "illustrative" labels in the UI.
- No Italian strings, no Faraha/Osmanya script section, no external webfont CDN calls.
