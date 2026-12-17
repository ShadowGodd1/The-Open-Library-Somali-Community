# OLSC architecture

This document explains how the Open Library of Somali Community is put together so contributors can change one part without breaking another. For commands and coding conventions see [`../AGENTS.md`](../AGENTS.md); for UI rules see [`../DESIGN_REFERENCE.md`](../DESIGN_REFERENCE.md).

## 1. System overview

```mermaid
flowchart LR
  Reader[Reader's browser / PWA] --> SPA[React SPA<br/>bundled catalogue + copy + CSS]
  SPA -->|hash routes, reader modes| SPA
  SPA -->|fetch local JSON| Archive[(public/archive<br/>texts · thumbs · PDFs · images)]
  SPA -->|remote media| Sources[Internet Archive · Wikimedia · OpenAlex]
  SPA -->|optional API| API[Node HTTP API<br/>server/index.mjs]
  API --> DB[(SQLite<br/>data/olsc.db)]
  API --> Archive
  API -->|full-text index| Texts[OCR text JSON files]
  API -->|PDF / download proxies| Sources
  API --> Caches[(data/pdf-cache<br/>data/download-cache)]
  API --> Uploads[(data/uploads)]
  Scripts[Harvest + maintenance scripts] --> Archive
  Scripts --> Generated[src/data/catalogue.ts<br/>src/data/collections.ts]
  Generated --> SPA
  DB --- Seeded[Seeded on first run from catalogue]
```

The project has two deployable halves:

1. **A static library** — the SPA bundle, OCR text JSON, mirrored PDFs, WebP thumbnails, full-size photos, fonts, PDF.js assets and service worker. Everything a reader needs for browsing, reading OCR texts, viewing local PDFs/media and downloading mirrored files works without the API.
2. **An optional Node API + SQLite backend** — same-origin `/api/*` endpoints for full-text search, remote download/PDF streaming, member accounts/sync, contributions/uploads, reports, moderation, OAI-PMH, open-data dumps and stats.

The long-term goal is for both halves to be deployable independently (see [`DEPLOYMENT.md`](DEPLOYMENT.md)).

## 2. Frontend

| Concern | Where |
| --- | --- |
| Entry point | `index.html` → `src/main.tsx` → `src/App.tsx` |
| Routing | Hash router in `src/App.tsx` (`parseRoute`): home, search, item, read, collections, collection, saved, contribute, admin |
| Reader | `ReaderView` in `src/App.tsx` + lazy `src/views/PdfViewer.tsx` |
| Search | `src/lib/search.ts` (catalogue metadata) and `SearchView` full-text hits via `src/lib/api.ts` |
| i18n | `src/i18n.ts` global chrome, `src/pagesCopy.ts` page/reader copy — all `so`/`en`/`ar` |
| Design | `src/index.css` design tokens, layout, components, RTL rules; tokens documented in `DESIGN_REFERENCE.md` |
| API client | `src/lib/api.ts` (typed fetch helpers, clears auth on 401) |
| Auth session | `src/lib/auth.ts` (`localStorage` key `olsc:auth`) |
| Offline | `src/lib/offline.ts` + `public/sw.js` (`olsc-v4`) |
| Generated data | `src/data/catalogue.ts`, `src/data/collections.ts` — do not edit by hand |

### Reader modes

`readerModesFor(item)` and `defaultReaderMode(item)` decide which viewer opens:

- `pdf` — local `/archive/pdfs/...` or same-origin proxy `/api/pdf/:code` via PDF.js
- `text` — full OCR pages fetched from `item.textUrl` (`/archive/texts/:code.json`), paginated; deep link `#/read/:code?page=N` opens text mode at page N
- `audio` — native audio player card
- `video` — native video player
- `image` — full image (`item.imageUrl`) or local WebP thumbnail fallback

Every item exposes a download action targeting `/api/download/:code` (one-click endpoint on the Node backend). Reader preferences (font, size, dark mode, progress) live in `localStorage` under `olsc:*` keys.

### Offline / PWA

`public/sw.js` caches the app shell, fonts, icons, featured collection image and same-origin archive assets on first access; API reads are network-first. Bump `VERSION` in `public/sw.js` when the caching strategy or precached shell changes. The service worker registers only in production builds.

## 3. Content pipeline (generated files)

The catalogue and mirror are **reproducible outputs**, not hand-authored source:

```
scripts/harvest_somali_open.mjs
  ├─ Internet Archive (texts, audio, video, photographs; explicit open licence or pre-1930)
  ├─ Wikimedia Commons (42 categories, open licences only, thumbnails throttled/retried)
  └─ OpenAlex (CC-licensed open-access papers on Somalia/Somali studies)
        │
        ├─► src/data/catalogue.ts        (2,184 records; JSON.parse literal to keep TS fast)
        ├─► src/data/collections.ts      (6 collections)
        ├─► public/archive/texts/*.json  (165 OCR texts, 23,322 pages)
        ├─► public/archive/thumbs/*      (1,832 thumbnails, originally PNG/JPG/GIF)
        ├─► public/archive/pdfs/*        (102 PDFs ≤3 MB; 63 larger PDFs use proxy)
        ├─► public/archive/manifest.json + thumbs-index.json
        └─► public/archive/featured-collection.webp

scripts/optimise_archive_thumbs.py   → converts thumbnails to WebP, rebuilds thumbs-index.json
scripts/sync_archive_links.mjs       → repoints catalogue thumbnailUrl values at .webp files
scripts/audit_archive.mjs            → writes public/archive/audit.json; exits non-zero on missing/bad assets
scripts/make_osma_font.py            → OLSC Osma font generator (see public/fonts)
```

`--resume` reuses already-audited records and backfills missing Commons files. Always run the audit after archive changes. Content policy is in [`DATA_POLICY.md`](DATA_POLICY.md).

Repository footprint at the time of writing: `dist/` is ~175 MB across ~2,340 files (largest 3.05 MB), and the archive is committed directly to git without Git LFS. Keep new binary additions intentional and optimised.

## 4. Backend (`server/`)

`server/index.mjs` is a dependency-free Node HTTP server (Node ≥22.5 for `node:sqlite`) that both serves `dist/` and exposes `/api/*`, `/oai` and open-data exports.

| Module | Responsibility |
| --- | --- |
| `index.mjs` | HTTP server, security/CSP headers, Brotli/gzip static compression, JSON API routes, PDF/download proxies with in-flight dedupe and local caching |
| `db.mjs` + `schema.sql` | SQLite schema/migrations, seed from generated catalogue, queries |
| `seed.mjs` / `data.mjs` | Loads generated catalogue and fills `works`/`collections` when DB is empty |
| `search.mjs` | Somali-aware catalogue metadata search (`filterItems`) |
| `fulltext.mjs` | Page-level OCR full-text index (lazily loaded, warmed at startup) over `dist/archive/texts` |
| `export.mjs` | Stats, CC0 JSON/CSV catalogue dumps |
| `oai.mjs` | OAI-PMH 2.0 Dublin Core endpoint (`/oai`) |
| `api.test.mjs` | Node integration tests using an isolated temp SQLite database |

### SQLite data model (high level)

- `works` — one row per catalogue record, including provider/source/download/thumbnail/text/audio/video/pdf/image URLs
- `collections` + collection membership — seeded from `src/data/collections.ts`
- `users`, `otp_codes`, `sessions` — schema ready for passwordless auth (sign-in endpoints are disabled until a real provider is configured)
- `saved_items`, `reading_progress` — per-user sync
- `contributions`, uploaded file metadata (`file_path`, `file_size`, `file_sha256`, `file_mime`), `reports`
- `audit_log` — append-only staff action log

See `server/schema.sql` for the exact current columns and indexes.

### API surface

Full endpoint documentation lives in the root [`README.md`](../README.md#backend-api-node--sqlite). Important contracts for clients (including the future mobile app):

| Endpoint | Notes |
| --- | --- |
| `GET /api/health`, `GET /api/stats` | Service/catalogue status |
| `GET /api/items?q=&filter=&category=&limit=&offset=` | Catalogue search/pagination (`limit` max 200); returns full work objects |
| `GET /api/items/:code` | Single item by code (codes contain `·`, so URL-encode them) |
| `GET /api/items/:code/text?page=` | Catalogue/transcript text snippet |
| `GET /api/search/text?q=&limit=` | Full-text search across mirrored OCR pages; returns ranked hits with code/page/snippet |
| `GET /api/collections`, `GET /api/collections/:slug` | Collections |
| `GET /api/pdf/:code` | Same-origin PDF stream; downloads the full stored PDF, validates `%PDF-`, caches it, then serves Range requests |
| `GET /api/download/:code` | Attachment download for every medium; local mirrors direct, remote originals streamed to the client while cached; falls back to source URL on failure |
| `GET /api/export/catalogue.csv`, `GET /api/dumps/catalogue.json` | CC0 metadata exports |
| `/oai?verb=…` | OAI-PMH 2.0 (`oai_dc`) |
| `/api/auth/*`, `/api/me/*`, `/api/contributions*`, `/api/reports*`, `/api/audit` | Auth endpoints currently return `503 auth_not_configured`; account sync, uploads, moderation and staff audit remain ready for an authenticated session |

### Proxies and security boundaries

- The PDF and download endpoints only resolve URLs already stored on a catalogue record; they are not arbitrary proxies.
- Remote downloads are size-capped (150 MB), time-limited (240 s) and reject HTML upstream responses; PDF files must start with `%PDF-`.
- Responses include CSP (`script-src 'self' 'wasm-unsafe-eval'`, `worker-src 'self' blob:`, restricted image/media hosts), `nosniff`, frame denial, referrer and permissions policies.
- JSON bodies are capped at 1 MB; deposit uploads stream to disk with SHA-256, size limit and role checks; OTP/contribution/report endpoints have in-memory rate limits.
- Account auth is **intentionally disabled**: `/api/auth/request-otp` and `/api/auth/verify` return `503 auth_not_configured`, no OTP is generated or returned and there is no demo admin account. The saved/staff UIs show a notice; local saves/progress still work. A real email/SMS provider and staff role provisioning must be added before enabling accounts. Uploads are not virus-scanned; TLS, backups and real auth delivery are deployment responsibilities.

## 5. Testing

| Suite | Command | What it covers |
| --- | --- | --- |
| Web unit/integration | `pnpm test:web` | Search/citations logic, App UI flows (routing, reader modes, serif toggle, downloads, full-text hits, deep links, contribute wizard, admin) and axe-core smoke checks in jsdom (`src/a11y.test.tsx`) |
| API integration | `pnpm test:api` | Health/search, full-text search, dumps/OAI, downloads, compression/cache headers, auth/sync/uploads/moderation, PDF/download errors |
| Archive audit | `pnpm audit:archive` | Every mirrored text/PDF/thumbnail/image exists, complete pages, PDF signatures, licences/providers |
| Type check | `pnpm typecheck` | Strict TypeScript across `src` and `vite.config.ts` |

The API tests read built files from `dist/` (static assets, archive texts), so on a fresh checkout run `pnpm build` before `pnpm test`. CI runs typecheck → archive audit → build → test.

Colour contrast and layout need a real browser; jsdom axe checks cover structural WCAG rules. When changing UI, run a browser accessibility audit and test Somali, English and Arabic (RTL), desktop and ~390 px mobile.

## 6. Known constraints and technical debt

- **Bundle size:** the full 2,184-record catalogue is embedded in the main JS bundle (~3.1 MB minified, ~415 KB Brotli). Splitting search/catalogue data or moving to an API-first data layer for the web is a roadmap item.
- **SQLite locality:** `data/olsc.db`, uploads and proxy caches live on the server's local filesystem. Hosts with ephemeral disks need a storage adapter/remote DB before dynamic features can be trusted there.
- **Disabled account auth and moderation:** sign-in is disabled until a real email/SMS provider and staff role provisioning exist; there is no antivirus scanning and rate limiting is single-instance.
- **Remote PDFs:** 63 catalogue PDFs larger than 3 MB are not mirrored; they require the API proxy (or network access to the original source in a static deployment).
- **Full-text index:** currently in-memory on the Node server; a static deployment needs a prebuilt client-side index/sharding or an API service.
- **Frontend structure:** `src/App.tsx` is intentionally a single large file while the product stabilises; extracting feature views is welcome as behaviour-preserving refactors with tests.

## 7. Good extension points

- Add API routes in `server/index.mjs` and cover them in `server/api.test.mjs`.
- Add pure, DOM-free logic to `src/lib/` so it can later be shared with the mobile app.
- Add new viewer modes through `readerModesFor`/`defaultReaderMode` and the reader render switch in `src/App.tsx`.
- Keep archive/source URLs and licence fields in the catalogue records — they are the contract for attribution, readers, downloads, exports and OAI.
