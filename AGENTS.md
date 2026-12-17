# OLSC contributor and coding-agent guide

This file is the quick operating guide for coding agents and new contributors working on the **Open Library of Somali Community (OLSC)**. For community rules see `CONTRIBUTING.md`, `GOVERNANCE.md` and `CODE_OF_CONDUCT.md`; for the system map see `docs/ARCHITECTURE.md`.

## Project at a glance

OLSC is a Somali-first, open digital library with an editorial "Open Shelf" design. It is a React 19 + Vite 8 + TypeScript + Tailwind CSS v4 single-page app with a zero-dependency Node 22.5+ / SQLite backend (`node:sqlite`). The catalogue contains **2,184 real, openly licensed records** harvested from Internet Archive, Wikimedia Commons and OpenAlex — never add illustrative or seed catalogue data.

- Default locale is **Soomaali**; **English** and **العربية** (full RTL) are equal alternatives.
- Every item is open: no access tiers, locks or registration walls.
- The custom **OLSC Osma** font and **Noto Naskh Arabic** are self-hosted; never call Google Fonts or other font CDNs.
- Design tokens, typography, layout, accessibility rules and corpus rules live in `DESIGN_REFERENCE.md` — read it before UI or content work.

## Setup and commands

Requirements: Node **22.5+** (24 LTS recommended), pnpm 10, and Python 3 with Pillow only for the optional thumbnail/font scripts (`pip install -r scripts/requirements.txt`).

```bash
pnpm install
pnpm dev            # Vite on http://127.0.0.1:5173 (proxies /api to 127.0.0.1:8787)
pnpm api            # Node API + static server on http://127.0.0.1:8787
pnpm build          # production build into dist/
pnpm start          # serve dist/ + /api on 8787
pnpm typecheck      # tsc --noEmit
pnpm test           # Vitest (src) + Node API tests (server)
pnpm test:web       # Vitest only
pnpm test:api       # Node API tests only
pnpm audit:archive  # verify every mirrored text, PDF, thumbnail, licence and source
```

`pnpm dev` and `pnpm api` run separately; the first run of `pnpm api` creates and seeds `data/olsc.db` from `src/data/catalogue.ts`. `data/` is gitignored.

Harvest and maintenance commands (network-heavy; do not run casually in CI):

```bash
pnpm harvest          # full re-harvest (Internet Archive + Commons + OpenAlex)
pnpm harvest:resume   # backfill missing Commons files, reusing existing records
python scripts/optimise_archive_thumbs.py   # PNG/JPG/GIF thumbnails -> WebP + index
pnpm thumbs:sync      # repoint catalogue thumbnail URLs at WebP files
```

## Repository map

| Path | Purpose |
| --- | --- |
| `src/App.tsx` | Hash router, home, item, media-aware reader, search (including full-text hits), collections, saved, contribute |
| `src/views/PdfViewer.tsx` | Lazy-loaded PDF.js viewer |
| `src/views/AdminView.tsx`, `src/views/AccountPanel.tsx` | Staff console and member account/sync UI |
| `src/i18n.ts`, `src/pagesCopy.ts` | All UI copy in `so`, `en`, `ar` |
| `src/index.css` | Design tokens, typography, layout, components, RTL and responsive rules |
| `src/lib/` | API client, search, citations, auth session, offline helpers |
| `src/data/` | **Generated** catalogue and collections |
| `server/` | Node HTTP API, SQLite schema/seed, search, full-text index, OAI-PMH, dumps, PDF/download cache proxies, tests |
| `public/archive/` | **Generated** mirrored texts, PDFs, thumbnails, full images, manifest/audit/index |
| `public/pdfjs/` | Self-hosted PDF.js cmaps, fonts, wasm and icc data |
| `scripts/` | Repeatable harvester, thumbnail optimiser, link sync, archive audit, OLSC Osma font generator |
| `publish/olsc-osma/` | Release bundle for the separate OLSC Osma font repository/Pages site |
| `docs/` | Architecture, deployment, mobile roadmap |
| `public/sw.js` | Offline service worker (version bumped when caching strategy changes) |

## Rules for changes

1. **Never hand-edit generated data.** `src/data/catalogue.ts`, `src/data/collections.ts` and files under `public/archive/` come from `scripts/harvest_somali_open.mjs` and its helpers. Change the harvester or scripts, then regenerate. `pnpm audit:archive` must pass after any archive change.
2. **No fake content.** No seed records, placeholder covers, dummy collections or invented metadata. Only explicit open licences (CC0, public domain, CC BY, CC BY-SA) or pre-1930 public-domain texts. NC/ND, extremist, AI-generated and unrelated material are excluded.
3. **Keep all three locales in sync.** Add new UI strings to `so`, `en` and `ar` in both `src/i18n.ts` and `src/pagesCopy.ts` as appropriate, and use logical CSS properties (`margin-inline-*`, `inset-inline-*`) plus mirrored arrows for RTL.
4. **Accessibility is part of done.** WCAG 2.2 AA target: semantic landmarks, labelled controls, visible focus rings, 44px tap targets, live regions for async status, AA contrast. Run `pnpm test` (includes axe-core smoke tests) and update `src/a11y.test.tsx` when adding routes/widgets; colour contrast must be checked in a real browser.
5. **Keep the reader media-aware.** `readerModesFor` / `defaultReaderMode` in `src/App.tsx` select `pdf | text | audio | video | image`; every item has a download action via `/api/download/:code`. OCR deep links use `#/read/:code?page=N` and must open text mode at that page.
6. **Tests and types.** Run `pnpm typecheck` and `pnpm test` before proposing changes. Add tests for API routes, search, reader and UI behaviour. Keep `scripts/audit_archive.mjs` passing.
7. **Security and secrets.** Never commit `.env` files, tokens, uploads or `data/`. Account OTP sign-in is disabled until a real email/SMS provider is configured: `/api/auth/request-otp` and `/api/auth/verify` return `503 auth_not_configured`, and no simulated/dev code flow may be reintroduced. PDF and download proxies only resolve URLs stored on catalogue records.
8. **No external font/CDN calls, no tiers, no Italian UI, no prototype disclaimers in the UI.** Full "what not to add" list is in `DESIGN_REFERENCE.md`.
9. **Deployment is cost-sensitive.** Prefer static-friendly changes; read `docs/DEPLOYMENT.md` before adding infrastructure that assumes paid hosting or persistent local disks.
10. **Mobile future.** Shared types, copy and API contracts should stay reusable for the planned mobile app; see `docs/MOBILE.md`.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `OLSC_PORT` (or `PORT_API`) | server | API port (default `8787`) |
| `OLSC_DB` | server | SQLite database path (default `data/olsc.db`) |
| `OLSC_UPLOAD_DIR` | server | Deposit file directory (default `data/uploads`) |
| `OLSC_MAX_UPLOAD_MB` | server | Upload limit (default `25`) |
| `OLSC_CORS_ORIGIN` | server | Optional allowed cross-origin frontend origin |
| `PORT`, `OLSC_DEV_HOST`, `OLSC_API_URL` | Vite dev server | Dev server port/host and `/api` proxy target |

## Where to read next

- `CONTRIBUTING.md` — workflow, commits, pull requests, content contributions
- `GOVERNANCE.md` — roles, decision making, RFCs, maintainer changes
- `ROADMAP.md` and `docs/MOBILE.md` — priorities and mobile app plan
- `docs/ARCHITECTURE.md` — data flow, API, storage, security
- `docs/DEPLOYMENT.md` — zero-budget and self-hosted deployment options
- `DESIGN_REFERENCE.md` — visual and content source of truth
