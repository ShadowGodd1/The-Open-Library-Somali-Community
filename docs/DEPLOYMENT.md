# Deploying OLSC

OLSC is designed to be cheap to run: the core library is static files, and the Node/SQLite backend is optional. This guide covers zero-budget, self-hosted and small-budget options. Free-tier limits change; figures were checked in late 2026 — verify current provider terms before relying on them.

## 1. What you are deploying

| Component | Size / notes |
| --- | --- |
| Built frontend + archive (`dist/`) | ~175.5 MB, ~2,341 files, largest file ~3.05 MB (2,184-record catalogue bundled in JS; 165 OCR texts; 102 mirrored PDFs; 1,832 WebP thumbnails; 13 full images; PDF.js assets) |
| Node API (`server/`) | Node ≥22.5 (`node:sqlite`), zero npm runtime dependencies beyond the repo build |
| Persistent data (`data/`) | SQLite DB, uploads (`data/uploads`), regenerable caches (`data/pdf-cache`, `data/download-cache`) — gitignored |

### Works with static hosting only

- Browsing/search/filtering/collections/item pages (catalogue is bundled).
- OCR text reader, Serif/dark/reflow, PDF.js for the 102 locally mirrored PDFs.
- Audio/video/image viewers (remote archive.org/Wikimedia media).
- Offline PWA shell and cached local archive assets.
- Downloading locally mirrored files directly from `/archive/pdfs/...` etc.

### Needs a backend (or a static-mode workaround)

| Feature | Current dependency | Zero-cost workaround |
| --- | --- | --- |
| Full-text search inside texts | `GET /api/search/text` over server `dist/archive/texts` | Prebuilt static index/sharding, or an API host |
| One-click remote download | `GET /api/download/:code` streaming/caching | Link directly to stored `downloadUrl` in static mode |
| Large PDFs (63 items >3 MB) | `GET /api/pdf/:code` proxy | Direct original PDF URL (verify CORS/Range) or mirror to free object storage |
| Accounts, saved sync, progress | Sign-in disabled until provider configured (`/api/auth/*` returns 503); `/api/me/*` needs an authenticated session | Local-only saves/progress on device; configure a real auth provider before enabling sync |
| Contributions/uploads, reports, admin | `/api/contributions*`, `/api/reports*`, `/api/audit`, `#/admin` | Keep disabled/hidden until a backend is deployed |
| OAI-PMH, dumps, stats | `/oai`, `/api/export/*`, `/api/dumps/*`, `/api/stats` | Serve generated static dumps if needed |

> **Current status:** the repo runs as a single Node server (plus optional Vite static build). A dedicated `VITE_STATIC_MODE` build flag and a static full-text index are **roadmap items** — check the current build before assuming a pure static host covers every button. The Node server is the supported deployment today.

## 2. Option A — Zero-budget dynamic deployment (Node + SQLite on a machine you control)

Best when you want **every** feature (accounts, contributions, full-text search, proxies) for $0.

### A1. Home PC / Raspberry Pi / old laptop + Cloudflare Tunnel

- Any always-on machine with Node 22.5+ (24 LTS recommended), 1 GB RAM and ~1 GB free disk.
- Run `pnpm install && pnpm build`, then `node server/index.mjs` (or Docker Compose). Account sign-in is disabled until a real email/SMS provider is configured.
- Expose it with a free Cloudflare Tunnel (`cloudflared tunnel --url http://127.0.0.1:8787`) or Tailscale Funnel; point a domain or use the free tunnel hostname.
- Pros: persistent SQLite + uploads, no monthly bill, full feature set.
- Cons: depends on your power/internet; keep backups (see section 5); restrict admin access; don't expose raw SQLite files.

### A2. Free VM with persistent disk (e.g. Oracle Cloud Always Free)

- Always Free ARM/x86 VM with a real disk can run the same Node server + SQLite, behind Caddy/Nginx with Let's Encrypt.
- Requires card verification for signup, and free capacity varies by region; this is operations work (firewall, updates, backups).

### A3. Docker Compose (any host)

```bash
docker compose up --build -d   # http://localhost:8787, SQLite/uploads in olsc-data volume
```

`Dockerfile` is multi-stage on `node:24-bookworm-slim`, runs as non-root, includes a healthcheck and `/data` volume. Docker configuration is included but has not been built in this workspace (Docker daemon unavailable); verify on your host.

## 3. Option B — Free static frontend + free API elsewhere

### B1. Cloudflare Pages Free for `dist/`

Current Pages Free limits fit comfortably:

- Unlimited static requests/bandwidth for static assets
- Up to **20,000 files** per site (we have ~2,341)
- Up to **25 MiB per file** (largest is ~3.05 MB)
- 500 builds/month, free HTTPS on `*.pages.dev`, optional custom domain (custom domain itself is the only usual cost, ~$10/year)
- No credit card required for Pages

Deployment via Wrangler (you need a Cloudflare account and login):

```bash
pnpm build
npx wrangler pages deploy dist --project-name olsc
```

Notes:

- The app uses **hash routing** (`/#/item/...`), so no SPA rewrite rule is needed.
- Replicate the Node security headers with a `public/_headers` file (CSP, `X-Content-Type-Options`, frame denial, cache policy for `assets/*` immutable vs `index.html`/`sw.js` no-cache). The Node server currently sets these headers; static `_headers` is a roadmap addition.
- If the API is on another origin, add it to CSP `connect-src`/`media-src` as needed and set `OLSC_CORS_ORIGIN` on the API.
- Service worker/PWA requires HTTPS; Pages provides it automatically.
- A 175 MB static deploy uploads fine, but keep archive additions intentional (site file count/size limits).
- For static-only builds, implement the static-mode fallbacks from section 1 before launch (otherwise `/api/download` and `/api/pdf` links 404).

### B2. Free Node API on Render (with caveats)

Render's free web service (512 MB RAM, 0.1 CPU, 750 instance hours/workspace/month, no card to start) can run Node 22/24, **but**:

- It spins down after ~15 minutes idle; next request wakes in ~1 minute.
- **No persistent disk** on free services: local SQLite, uploads, and caches vanish on restart/redeploy/spin-down.
- Render's free Postgres expires after 30 days — do not rely on it.

To use Render for the API you must add:

1. A remote SQLite-compatible database such as **Turso/libSQL** (free tier ~5 GB storage, generous read/write quotas; requires replacing `node:sqlite` calls in `server/db.mjs` with a libSQL adapter).
2. External object storage for uploads (and optionally PDF/download cache) using a free-tier compatible provider — check whether a card is required for that provider.
3. OTP delivery through an email HTTP API (Render blocks SMTP ports) or disable accounts until available.

This is **not** a drop-in deployment today; treat it as a backend adapter project tracked in the roadmap.

### B3. Vercel static mirror (existing project)

The existing Vercel project (`the-open-library-somali-community`) is connected to GitHub and auto-deploys `main`. Use these settings so it builds the Vite app rather than the old Next.js prototype:

- Framework preset: **Vite**
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm build`
- Output directory: `dist`
- Environment variable (Production/Preview/Development): `VITE_STATIC_MODE=1`

`vercel.json` in the repo declares the commands/framework; the Project Settings must also use the Vite preset and define `VITE_STATIC_MODE=1`. In static mode the app serves mirrored PDFs/images directly, links remote downloads to their source URLs, hides the `api/pdf` proxy viewer (those books open in OCR text mode and remain downloadable), and shows a notice for server-only full-text search/accounts/contributions. It is a read-only mirror; deploy the Node server (option A/C) when the dynamic API is required.

### B4. Other hosts

- Koyeb's free tier is reportedly no longer available to new signups (2026) and free instances have no persistent volumes; don't plan around it.
- Fly.io and Railway no longer have a dependable always-free plan for this workload.
- Cloudflare Pages uses the same static mode: build with `VITE_STATIC_MODE=1` and set the same fallback limitations.
- Netlify is fine for static assets; serverless functions have ephemeral filesystems and request limits, so `node:sqlite` and local caches don't persist there.

## 4. Option C — Cloudflare-only free stack (future)

Cloudflare Pages + Workers + D1 + R2 can be entirely free within generous limits (Workers Free 100k requests/day, D1 metadata DB, R2 object storage), but the current `server/index.mjs` is a long-lived Node HTTP process using `node:sqlite` and local files. Porting it to Workers/D1/R2 is a significant rewrite (routing, streaming proxies, DB driver, auth) and should be designed via RFC before work starts.

## 5. Configuration and operations

| Variable | Default | Purpose |
| --- | --- | --- |
| `OLSC_PORT` / `PORT_API` | `8787` | API/static server port |
| `OLSC_DB` | `data/olsc.db` | SQLite database path |
| `OLSC_UPLOAD_DIR` | `data/uploads` | Contribution upload directory |
| `OLSC_MAX_UPLOAD_MB` | `25` | Upload size cap |
| `OLSC_CORS_ORIGIN` | empty | Allow a specific cross-origin frontend origin |
| `PORT`, `OLSC_DEV_HOST`, `OLSC_API_URL` | `5173`, `127.0.0.1`, `http://127.0.0.1:8787` | Vite dev server/proxy |

### Backups and reset

- **Back up:** `data/olsc.db` (plus `-wal`/`-shm` if copied while running; safer to stop the service or use SQLite backup/`VACUUM INTO`) and `data/uploads/`. Caches are regenerable.
- Catalogue/archive source of truth is git + the reproducible harvester; repeated `GET /api/dumps/catalogue.json` and CSV exports are public backups of metadata.
- **Reset local DB:** stop server, delete `data/olsc.db*` (and optionally caches/uploads), restart — it reseeds 2,184 works and 6 collections from `src/catalogue.ts`.

### Production hardening checklist (before public launch with accounts/contributions)

- [ ] Configure a real email/SMS OTP provider and staff role provisioning before enabling account sign-in/contributions (sign-in endpoints currently return `503 auth_not_configured`)
- [ ] HTTPS/TLS via reverse proxy or platform; HSTS at the proxy
- [ ] Off-site backups and restore test; least-privilege file permissions
- [ ] Antivirus/content-disposition handling for uploads; storage quota monitoring
- [ ] Edge/reverse-proxy rate limits and request size limits
- [ ] Review privacy policy, take-down process and content moderation workflow
- [ ] Monitor disk space for PDF/download caches (they grow as remote files are fetched)
- [ ] Run `pnpm audit:archive`, `pnpm typecheck`, `pnpm test` on the release commit
- [ ] If static-only: implement/verify static-mode download and PDF fallbacks, `_headers`, and full-text strategy

## 6. Recommendation

1. **Launch now, at $0:** self-host the full Node server on a home/Raspberry Pi machine behind Cloudflare Tunnel if you have an always-on device; otherwise deploy the static library to Cloudflare Pages after the static-mode work.
2. **Grow later:** add free/cheap backend adapters only when accounts/contributions require them; keep the static library deployable on its own so free API cold starts or outages never take down reading.
