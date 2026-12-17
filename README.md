# Open Library of Somali Community (OLSC)

**Every Somali story, in one open shelf.**

A Somali-first, open digital library — books, poetry, oral history, maps, newspapers, photographs, audio, video and research papers. Every item in the catalogue is open to the reader, readable in **Soomaali**, **English** and **العربية** (full RTL), and works offline after the first visit.

The catalogue contains **2,184 real, openly licensed records** harvested from the internet — no illustrative or seed data:

| Source | Records | What it brings |
| --- | ---: | --- |
| **Internet Archive** | 236 | Somali Wikipedia articles, Somali-language books, pre-1930 public-domain books and dictionaries, government reports, lectures, music, video and historical photographs |
| **Wikimedia Commons** | 1,598 | Freely licensed maps, historical photographs, cultural heritage, portraits, institutions and city photographs |
| **OpenAlex** | 350 | Open-access research papers on Somalia, Somalis and Somaliland (CC BY / CC BY-SA / CC0 / public domain) |

Breakdown: **515 text records** (139 books, 26 encyclopedia articles, 350 research papers), **58 audio/video records** (33 audio, 25 video) and **1,611 image/map records** (1,407 photographs/artwork and 204 maps). **165 full reader texts (23,322 pages)** are mirrored locally, plus **102 complete PDFs** (all others stream and cache on first view), **13 full-resolution photographs** and **1,832 local cover thumbnails**.

Built with **React 19 + Vite 8 + TypeScript + Tailwind CSS v4**, **PDF.js**, a zero-dependency **Node + SQLite** backend, and the custom **OLSC Osma** brand typeface.

## Open source and community

OLSC is free software and community-governed. Contributions of code, Somali/English/Arabic copy, metadata corrections, accessibility testing, design and documentation are welcome.

- **[CONTRIBUTING.md](CONTRIBUTING.md)** — setup, workflow, PR checklist, content and translation contributions
- **[GOVERNANCE.md](GOVERNANCE.md)** — roles, lazy consensus, RFC process, maintainer changes, account stewardship
- **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)** — Contributor Covenant 2.1 and reporting
- **[SECURITY.md](SECURITY.md)** — private vulnerability reporting and production hardening limits
- **[ROADMAP.md](ROADMAP.md)** — current priorities and how to pick up work
- **[docs/](docs/README.md)** — [architecture](docs/ARCHITECTURE.md), [data/licensing policy](docs/DATA_POLICY.md), [zero-budget deployment](docs/DEPLOYMENT.md), [mobile apps plan](docs/MOBILE.md)
- **[DESIGN_REFERENCE.md](DESIGN_REFERENCE.md)** — Open Shelf design, accessibility and corpus rules
- **[AGENTS.md](AGENTS.md)** — short operating guide for developers and coding agents

**Project status:** the web app, corpus, reader/viewers, full-text search and backend endpoints are functional. Account sign-in/OTP is intentionally disabled until a real email/SMS provider is configured; contribution and moderation flows remain prototype-grade and need production hardening before untrusted public use. Native mobile apps are planned (see `docs/MOBILE.md`). The archive (~167 MB) is committed directly to git — no Git LFS required.

## Quick start

```bash
pnpm install
pnpm build
pnpm start        # serves dist/ + /api on http://127.0.0.1:8787
```

For development:

```bash
pnpm dev          # Vite dev server (proxies /api to 127.0.0.1:8787)
pnpm api          # API + static server
```

The SQLite database is created and seeded automatically on first start from `src/data/catalogue.ts` (at `data/olsc.db`). To reset the database, delete `data/olsc.db*` and restart.

Other scripts:

```bash
pnpm typecheck       # TypeScript check
pnpm test            # 37 Vitest (Testing Library + axe-core) tests and 11 Node API integration tests
pnpm test:web        # web tests only
pnpm test:api        # API tests only (reads built dist/ — run pnpm build first on a fresh clone)
pnpm harvest         # re-harvest open Somali materials, texts, thumbnails and PDFs
pnpm harvest:resume  # reuse existing IA/OpenAlex records and backfill missing Commons thumbnails/records
pnpm audit:archive   # verify every mirrored asset, text page, PDF header and licence field
pnpm thumbs:sync     # repoint catalogue thumbnail URLs at optimised WebP files
pnpm seed            # re-seed data/olsc.db from the generated catalogue
pnpm format          # oxfmt
```

Node **22.5+** is required (Node 24 LTS recommended) because the API uses the built-in `node:sqlite` module. Python 3 with Pillow (`python -m pip install -r scripts/requirements.txt`) is only needed for thumbnail optimisation and the font generator. API tests read built assets from `dist/`, so on a fresh checkout run `pnpm build` before `pnpm test`.

## Routes

| Route | View |
| --- | --- |
| `#/` | Home — live search, shelf of real covers, featured audio, featured collection, research fields, contribute |
| `#/search?q=…` | Full archive search over 2,184 records, type filters, 60-per-page "show more" pagination, plus **Inside the texts** full-text page hits with snippets that open the reader at the matching page |
| `#/collections` | Six curated collections built from real records |
| `#/collection/:slug` | Collection detail with facts, image and item list |
| `#/item/:code` | Item page — real cover, read/download/save actions, source and original-file links, tabs for **Details / Text / Related / History / Cite**, issue report |
| `#/read/:code` | Media-aware reader and viewer (see below); `?page=N` opens the OCR text in text mode at page N |
| `#/saved` | Saved list, "Ready to read offline" list, account sign-in with synced saves, contribution history |
| `#/contribute` | Four-step contribution wizard with real file upload (type → details/file → rights/consent → confirmation) |
| `#/admin` | Staff console — sign-in notice (auth disabled until provider configured), contribution and report moderation, uploaded-file download, audit log |
| `#audio`, `#research` | Jump to home page sections from any page |

## Media-aware reader

The reader chooses the right viewer for each medium:

- **PDF viewer** (PDF.js, lazy-loaded): page navigation, page-number jump, zoom 50–300%, keyboard arrows, download. Mirrored PDFs are served locally; larger PDFs stream through a same-origin proxy that downloads the **entire file**, verifies the `%PDF-` header and caches it for fast Range requests. Default view for books and documents; switch to **Qoraal** (OCR text) any time.
- **OCR text reader**: lazy-loads the full mirrored text, paginates the complete document, supports reflow, text size A−/A+, dark mode, TXT download, arrow-key navigation, and a **typeface toggle — OLSC Osma or Serif** (persisted in `olsc:readerFont`).
- **Audio player**: large native audio player, cover art, notes, download and source link.
- **Video player**: native HTML5 video with poster, plus open-at-source and download actions.
- **Image/map viewer**: framed full image (high-resolution local copies for Internet Archive photos, 480px WebP covers for Commons items while the original is downloadable), caption and download.
- **Download button for every item** — in the item actions, reader toolbar and each media action bar; every link targets `GET /api/download/:code`. The endpoint serves mirrored files directly and streams remote originals (PDF, MP3, MP4, JPG/PNG/SVG, OpenAlex papers) with an `attachment` header, real `Content-Length` progress and a local cache under `data/download-cache/`. Upstream failures or HTML interstitials redirect to the source page instead of saving a broken file.
- **Full-text search inside texts**: the search page also queries `GET /api/search/text` over the **23,322 mirrored OCR pages** (165 texts). Matches are ranked by occurrences/phrase, with context snippets; each result links to `#/read/:code?page=N`, which switches to the text reader at that exact page. Normalisation is case- and diacritic-insensitive and keeps Somali, English and Arabic letters.
- **Offline**: save an item for offline reading; app shell, fonts, featured image and opened local archive files are cached by the service worker. Remote audio/video and proxy-only PDFs still need a connection on first play/view.

## Languages and accessibility

UI strings live in `src/i18n.ts` (global chrome) and `src/pagesCopy.ts` (pages, item tabs, reader). The selected locale is stored in `olsc:locale`. Catalogue content keeps its original language.

- Arabic switches the whole document to `dir="rtl"` with logical CSS properties and mirrored arrows.
- Semantic landmarks, skip link, visible focus rings, labelled controls, live regions, 44px targets and AA contrast.
- Browser axe-core audits (WCAG 2.0/2.1/2.2 A/AA + best practices) found **0 violations** on home, search (including the new **Inside the texts** results), item, text reader (including Serif and dark mode), PDF reader, audio and image viewers, collections, collection detail, saved, contribute and admin in English, plus home, search, item, PDF reader and text reader in Arabic (RTL).
- `src/a11y.test.tsx` adds automated axe-core checks in jsdom for the home, search, item, media reader, collections and Arabic RTL pages (WCAG A/AA rules; colour contrast is covered by the browser audits).
- Fonts are self-hosted: **OLSC Osma** plus **Noto Naskh Arabic**; no external font requests. The reader's optional **Serif** mode uses system serif fonts for long-form reading.

## Data and harvesting

`scripts/harvest_somali_open.mjs` is the repeatable harvester:

1. **Internet Archive**
   - Somali Wikipedia article PDFs (`sowiki-*`, 26 items, CC BY-SA 3.0).
   - Curated allowlist of Somali-language books, poetry, history and government documents, plus 24 Somali story books split from a collected volume, and safe open audio/video/photographs.
   - Automatic discovery of **pre-1930 public-domain books** (78 built) via title/subject + date queries, with duplicate-title removal.
   - Automatic discovery of additional openly licensed Somali-language texts, audio and Somali TV video, filtered by an exclusion list (NC/ND licences, religious tracts, extremist content, unrelated keyword matches).
   - Full DjVu OCR text is downloaded for every text and split into complete pages (no page cap); thumbnails are mirrored; PDFs ≤3 MB are mirrored locally and larger PDFs are served through the caching proxy.
2. **Wikimedia Commons**
   - 42 Somali/Somalia/Somaliland categories (maps, culture, history, people, cities, institutions, nature, etc.).
   - Only CC0 / public domain / CC BY / CC BY-SA files; NC/ND and GFDL-only files are skipped; AI-generated, extremist and irrelevant content excluded.
   - Thumbnails (typically 640–960 px) are downloaded with polite throttling and retries (accepting large PNG/GIF maps up to 6 MB before optimisation), converted to compact WebP files and stored locally; originals remain downloadable from Commons.
   - `--resume` keeps existing records and backfills newly available/missing files; it recovered 481 Commons maps and photographs that earlier runs skipped.
3. **OpenAlex**
   - Open-access articles with title matching Somalia/Somali/Somaliland and a CC BY / CC BY-SA / CC0 / public-domain licence.
   - Top cited works plus recent publications; abstracts reconstructed from OpenAlex inverted indexes; classified into **Taariikh, Af-Soomaali, Suugaan, Xeer, Caafimaad, Waxbarasho, Dhaqaale**.

Post-processing helpers:

```bash
python scripts/optimise_archive_thumbs.py   # compress raw thumbnails to WebP + rebuild thumbs-index.json
node scripts/sync_archive_links.mjs         # point catalogue thumbnail URLs at the WebP files
node scripts/audit_archive.mjs              # verify assets, pages, PDF headers, licences, providers
```

`--resume` keeps already-audited Internet Archive, OpenAlex and Commons records, then retries Commons candidates that were previously skipped (for example because a large PNG/GIF thumbnail exceeded the old size cap). Thumbnail downloads from Wikimedia are gently throttled, honour `Retry-After` and accept thumbnails up to 6 MB before WebP optimisation.

Live output of the harvester is recorded in `public/archive/manifest.json`; the audit result is in `public/archive/audit.json` (2,184 items, 165 texts / 23,322 pages, 102 mirrored PDFs, 63 proxy PDFs, 1,832 thumbnails, 0 missing).

### Curation and limits

“All” here means every record matching our explicit open-licence and curation rules across the three sources above — not an exhaustive crawl of the entire internet. Copyrighted Somali books, NC/ND-licensed uploads, social-media archives, publisher paywalls and content requiring rights clearance are intentionally excluded. Coverage can be extended by editing the queries/allowlists in `scripts/harvest_somali_open.mjs` and re-running it.

## Backend API (Node + SQLite)

`server/` is a dependency-free Node server using `node:sqlite` and serves the built `dist/` single-page app.

| Area | Endpoints |
| --- | --- |
| Health & stats | `GET /api/health`, `GET /api/stats` |
| Catalogue | `GET /api/items?q=&filter=&category=&limit=&offset=`, `GET /api/search`, `GET /api/items/:code`, `/files`, `/text?page=` |
| Full-text search | `GET /api/search/text?q=&limit=` — page-level search across all mirrored OCR texts with ranked snippets, code, page and item metadata (index lazily built and warmed at startup) |
| PDF reader stream | `GET /api/pdf/:code` — same-origin stream for a stored PDF; full validated download + local cache on first access (deduplicated across concurrent requests), Range requests afterwards |
| Downloads | `GET /api/download/:code` — attachment download for every medium; mirrored files directly, remote originals streamed and cached in `data/download-cache/` (150 MB cap, 240 s upstream timeout) |
| Collections & vocab | `GET /api/collections`, `GET /api/collections/:slug`, `GET /api/vocab`, `GET /api/vocab/:name` |
| Contributions | `POST /api/contributions`, `GET /api/contributions` (cataloguer/reviewer/admin), `PATCH /api/contributions/:id` (reviewer/admin) |
| Deposit files | `POST /api/contributions/:id/file?name=…` (raw binary, 25 MB default, SHA-256 recorded), `GET /api/contributions/:id/file` (cataloguer/reviewer/admin) |
| Member account | `GET/PUT/DELETE /api/me/saved[/:code]`, `GET /api/me/progress`, `PUT /api/me/progress/:code`, `GET /api/me/contributions` (bearer token) |
| Reports | `POST /api/items/:code/report`, `GET /api/reports` (reviewer/admin), `PATCH /api/reports/:id` |
| Auth | `POST /api/auth/request-otp`, `POST /api/auth/verify` (currently return `503 auth_not_configured` until a real provider is wired), `GET /api/me` (bearer session) |
| Audit | `GET /api/audit` (admin) |
| Open data | `GET /api/export/catalogue.csv`, `GET /api/dumps/catalogue.json` (CC0 metadata dump, also `/api/export/catalogue.json`) |
| Interoperability | `GET /oai` (OAI-PMH 2.0: `Identify`, `ListMetadataFormats`, `ListSets`, `ListIdentifiers`, `ListRecords`, `GetRecord`; `oai_dc`) |

### Delivery, compression and caching

- Text responses (HTML, JS/MJS, CSS, JSON, SVG, XML, TXT, manifest) above 1 KB are compressed with **Brotli** or **gzip** according to `Accept-Encoding`; large JSON API payloads (catalogue dumps, search results) are compressed too, which brings the main app bundle (now carrying 2,184 records) to roughly **415 KB over the wire** with Brotli; the PDF viewer is a separate lazy 121 KB chunk.
- Hashed `assets/*` are served `Cache-Control: public, max-age=31536000, immutable`; HTML, `sw.js` and the manifest are `no-cache`; mirrored archive assets are cached for a day.
- Upstream download and PDF fetches use an explicit timeout, `Accept-Encoding: identity` (so declared lengths match the bytes received), and unique temporary files; a partial cache file is deleted if the client aborts or upstream truncates.
- Concurrent viewers/downloads of the same remote file share one upstream fetch.

### Authentication status

- **OTP sign-in is currently disabled** until a real email/SMS verification provider is configured. `POST /api/auth/request-otp` and `POST /api/auth/verify` return `503 { "error": "auth_not_configured" }`; no verification code is generated, stored or returned.
- The saved-page account panel explains that email/phone verification is not connected yet; saved items and reading progress remain local to the device.
- The staff console (`#/admin`) shows the same not-configured notice instead of a simulated sign-in form. There is no hard-coded demo admin account.
- The database tables for users, sessions, OTPs and roles remain ready for a future real provider; staff roles will be assigned by trusted configuration/administration, never by a fixed email address.
- Existing authenticated sessions (once a real provider is added) can use `/api/me`, saved/progress sync and role-protected endpoints; expired/invalid tokens are cleared automatically on a 401 response.

### Security notes

- No wildcard CORS by default; set `OLSC_CORS_ORIGIN` to allow another web origin.
- Production responses include CSP (`script-src 'self' 'wasm-unsafe-eval'`, `worker-src 'self' blob:`, restricted `img-src`/`media-src` for archive.org and Wikimedia, `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`.
- The PDF and download proxies only resolve URLs already stored on a catalogue record and validate the `%PDF-` signature where relevant; they cannot be used as open proxies. Upstream HTML responses are rejected, and remote downloads are capped at 150 MB with a 240-second timeout.
- In-memory fixed-window rate limits cover OTP request/verify, contributions, uploads and reports.
- JSON bodies are capped at 1 MB. Deposit uploads stream to disk under `data/uploads/<contribution>/`, are limited by `OLSC_MAX_UPLOAD_MB` (default 25) and have their SHA-256 recorded.
- Roles are enforced server-side for moderation, reports, audit and deposit-file endpoints; admin/rights actions are written to an append-only `audit_log`.
- Account OTP sign-in is disabled until a real delivery provider and staff role provisioning are configured. Before public launch also add TLS, antivirus scanning on uploaded files, object storage, off-site backups and legal review.

## Member accounts and sync

- Account sign-in is **not enabled yet**: the saved page (`#/saved`) shows a clear notice that email/phone verification is not configured, and saved items/reading progress stay on the device.
- The sync client and backend endpoints remain in place for when a real authentication provider is configured: authenticated sessions can merge local saves with the server list, sync later saves/removals and reader page turns, and list “Your contributions”.
- Signing out leaves the local saved list and reading progress on the device.

## PWA and offline reading

- `public/sw.js` (`olsc-v4`) caches the app shell, fonts, icons, featured collection image and static assets; same-origin archive texts/thumbnails/PDFs are cached on first access.
- API reads are network-first with cache fallback.
- The service worker registers only in production builds.
- An offline banner appears when the connection drops; saved lists and reader text remain usable.

## OLSC Osma typeface

- `scripts/make_osma_font.py` — centre-line glyph generator (106 glyphs: Latin upper/lower small caps, digits, punctuation)
- `public/fonts/` — `olsc-osma.woff2`, `olsc-osma.ttf`, `OFL.txt`, `README.md`, `olsc-osma-1.0.zip`, self-hosted Noto Naskh Arabic and its licence
- `public/font.html` — type specimen
- Applied site-wide via `@font-face` and `--serif` / `--sans` / `--mono` tokens; reader offers a persisted **Serif** alternative for long-form reading
- Published at <https://github.com/ShadowGodd1/olsc-osma> · live specimen at <https://shadowgodd1.github.io/olsc-osma/>

## Docker and CI

```bash
docker compose up --build   # http://localhost:8787, SQLite persisted in the olsc-data volume
```

- `Dockerfile` — multi-stage build on `node:24-bookworm-slim`, non-root runtime, healthcheck, `/data` volume (DB, uploads, PDF cache)
- `.github/workflows/ci.yml` — install, typecheck, archive audit, build and test on push/PR/manual dispatch
- `.dockerignore` and `.gitignore` keep build output, local databases and secrets out of images/commits
- Docker configuration is included but has not been built in this environment (Docker daemon unavailable); see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for zero-budget and hosted deployment guidance.

## Project layout

```text
src/
  App.tsx              hash router, home, item, media-aware reader, search, collections, saved, contribute
  views/AdminView.tsx  staff console and moderation rows
  views/AccountPanel.tsx member sign-in, sync status and contribution history
  views/PdfViewer.tsx  lazy-loaded PDF.js viewer with page/zoom/download controls
  i18n.ts              global UI copy (so/en/ar)
  pagesCopy.ts         secondary page copy, item tabs, reader strings (so/en/ar)
  index.css            tokens, typography, layout, components, RTL
  data/catalogue.ts    auto-generated real catalogue (JSON.parse literal, 2,184 items)
  data/collections.ts  auto-generated collections
  lib/                 search, citations, api client, auth session, offline helpers, unit tests
  App.test.tsx         Testing Library integration tests
  a11y.test.tsx        automated axe-core accessibility smoke tests
server/
  index.mjs            HTTP server, API, download + PDF stream/cache proxies, compressed static serving, security headers
  db.mjs, schema.sql   SQLite schema, migrations, seed and queries
  search.mjs           server-side Somali-aware catalogue search
  fulltext.mjs         page-level OCR full-text index and ranked snippet search
  export.mjs           CC0 JSON/CSV dumps and stats
  oai.mjs              OAI-PMH 2.0 Dublin Core endpoint
  data.mjs, seed.mjs   catalogue loader and seeding
  api.test.mjs         Node API integration tests
public/
  archive/             texts/ (165 JSON), pdfs/ (102), thumbs/ (1,832 WebP), images/ (13), manifest + audit + index
  fonts/, font.html    brand font + specimen + Noto Naskh Arabic
  pdfjs/               PDF.js cmaps, standard fonts, wasm and icc data (self-hosted)
  icons/, favicon.svg  PWA and browser icons
  sw.js                offline service worker (olsc-v4)
  manifest.webmanifest PWA manifest
docs/
  README.md            documentation index
  ARCHITECTURE.md      system map, API, database, data pipeline, constraints
  DATA_POLICY.md       accepted licences, provenance, corrections and takedowns
  DEPLOYMENT.md        zero-budget, self-hosted and hosted deployment guide
  MOBILE.md            future Android/iOS plan and contributor brief
.github/
  workflows/ci.yml     typecheck → archive audit → build → tests
  ISSUE_TEMPLATE/      bug, feature, content/rights, translation and RFC forms
  PULL_REQUEST_TEMPLATE.md
publish/olsc-osma/     synced release bundle for the OLSC Osma font repository/specimen
scripts/
  harvest_somali_open.mjs      repeatable harvester (Internet Archive, Wikimedia Commons, OpenAlex) with --resume backfill
  optimise_archive_thumbs.py   thumbnail compression (PNG/JPG/GIF → WebP) + index rebuild
  sync_archive_links.mjs       repoint catalogue thumbnail URLs at optimised WebP files
  audit_archive.mjs            completeness and licence audit
  make_osma_font.py            OLSC Osma generator
  requirements.txt             Python dependencies (Pillow) for the optional scripts
```

Other root documents: [`CONTRIBUTING.md`](CONTRIBUTING.md), [`GOVERNANCE.md`](GOVERNANCE.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), [`SECURITY.md`](SECURITY.md), [`ROADMAP.md`](ROADMAP.md), [`DESIGN_REFERENCE.md`](DESIGN_REFERENCE.md) and [`AGENTS.md`](AGENTS.md).

## Licence

- Code: **AGPL-3.0-only** (see `LICENSE`). Contributions are accepted inbound=outbound under AGPL-3.0-only with DCO sign-off (`git commit -s`) — see `CONTRIBUTING.md`.
- Catalogue metadata produced by OLSC: **CC0 1.0** (see `GET /api/dumps/catalogue.json`). Item content keeps the licence stated on each record (CC0, public domain, CC BY, CC BY-SA, or pre-1930 public domain); see `docs/DATA_POLICY.md`.
- OLSC Osma: **SIL Open Font License 1.1**. Noto Naskh Arabic: SIL OFL 1.1. PDF.js: Apache-2.0.
