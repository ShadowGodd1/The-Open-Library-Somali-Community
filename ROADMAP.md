# OLSC roadmap

This roadmap is a shared guide, not a contract. Priorities are discussed in issues/RFCs and may change with community capacity and volunteer time. See [`GOVERNANCE.md`](GOVERNANCE.md) for how significant changes are decided.

## Current state (v1.0)

- **Catalogue:** 2,184 real, openly licensed records — 236 Internet Archive (texts, audio, video, photographs), 1,598 Wikimedia Commons (photographs/artwork/maps), 350 OpenAlex open-access papers; 6 collections.
- **Reader:** PDF.js viewer, complete OCR text reader with Serif/OSMA toggle, reflow, dark mode, audio/video/image viewers, one-click download for every medium.
- **Discovery:** Somali-aware metadata search, 60-per-page results, **full-text search across 23,322 mirrored OCR pages** with deep links to the matching page.
- **Archive:** 165 full texts, 102 mirrored PDFs (63 large PDFs proxied), 1,832 WebP thumbnails, 13 full-size photos; reproducible harvester, optimiser, link sync and audit.
- **App:** Somali default, English, Arabic RTL; PWA/offline shell; WCAG AA-targeted UI; 35 Vitest (RTL + axe) and 10 Node API tests; Docker + Compose and CI.

## Now — open-source launch and foundations

| Area | Task | Good for |
| --- | --- | --- |
| Community | Finalise CONTRIBUTING, GOVERNANCE, CODE_OF_CONDUCT, SECURITY and issue/PR templates; enable GitHub Discussions/Security Advisories; add labels (`good first issue`, `help wanted`, `content`, `translation`, `a11y`, `mobile`, `rfc`) | Maintainers, new contributors |
| CI | Keep CI green: typecheck → `audit:archive` → build → tests; add a `pnpm audit:archive` check; consider caching; document fresh-clone test requirement | Any developer |
| Static deployment readiness | Add a static build mode: fall back `/api/download` links to original `downloadUrl`/mirrored files, handle the 63 proxied PDFs via original URLs or storage, provide static full-text search or graceful notice, add `public/_headers` (CSP/cache), verify PWA on Cloudflare Pages | Web + DevOps |
| Data stewardship | Add a backup/restore helper for SQLite/uploads; document OAI/API export snapshots; periodic archive audit report; license/attribution audit for new sources | Librarians, backend |
| Docs | Keep deployment guide (zero-budget options), architecture and data policy current; add screenshots and short contributor walkthroughs | Docs |
| Security hardening | Real authentication provider (email/SMS OTP over an HTTP API), staff role provisioning, production config guide, upload scanning recommendation, proxy/rate-limit review | Backend/security |
| Accessibility | Re-run browser axe audit on every major route after changes; check tablet/mobile RTL; add regression checks for new widgets | QA, designers |

## Next — depth of the library

### Web & discovery
- **Bundle performance:** reduce the initial JS payload (embedded 2,184-record catalogue ≈ 415 KB Brotli main bundle); options: lazy search route/data, compact catalogue representation, or API-first data with offline cache.
- **Search refinements:** richer Somali normalisation/synonyms, phrase/prefix search, filter full-text hits by type/language, highlight matched terms in snippets, search history/keyboard navigation.
- **Reader enhancements:** PDF page thumbnails/search/remembered page across PDF & text, full-screen mode, downloadable full-text/PDF bundle, better OCR correction feedback workflow.
- **Offline:** let readers pin texts/PDFs explicitly for offline reading, show storage use, better offline indicator and cache management.
- **Collections:** more editorial collections generated from real records (poetry, newspapers, cities, oral history) with a curated presentation.
- **Contribution workflow:** draft saving, clearer rights help in Somali/English/Arabic, review dashboard improvements, email notifications via free HTTP provider.

### Corpus & partnerships
- Widen Commons categories/caps responsibly, add more curated Internet Archive collections and public-domain newspapers, and keep thumbnails optimized (WebP size budgets).
- Improve OCR quality checks; document provenance and rights evidence for curators.
- Explore partnerships with Somali libraries, universities, cultural organisations and diaspora archives for openly licensed collections and digitisation guidance.
- Publish periodic impact/usage notes (privacy-respecting aggregate stats) and open-data dumps.

### Backend & operations
- Storage abstraction so deployments can use remote DB (e.g. Turso/libSQL) and object storage without changing API behaviour (needed for free/ephemeral hosts).
- Optional static full-text index generation (client-side/SQLite FTS) for zero-backend deployments.
- More API tests for proxies, uploads, auth expiry and OAI pagination; optional Playwright end-to-end smoke tests on CI (free for open-source repos).
- Docker image build check in CI where distribution supports it; evaluate multi-arch builds.

## Later — mobile applications

Full plan: [`docs/MOBILE.md`](docs/MOBILE.md).

- **Android-first React Native + Expo (TypeScript)** app, zero-budget distribution via GitHub Releases/F-Droid; PWA remains the iOS zero-cost path unless an Apple Developer account is sponsored.
- Milestones: M0 foundation (theme, i18n/RTL, bundled catalogue, CI APK) → M1 discover/read/OCR reader → M2 offline library & local search → M3 PDF/audio/video/image viewers → M4 optional accounts/contributions sync → M5 F-Droid/Play release & accessibility polish.
- First step: RFC on framework, shared `packages/core` extraction and offline full-text strategy. Contributors can prepare now by keeping pure logic in `src/lib/` and API contracts documented.

## How to pick up work

1. Browse issues with `good first issue`, `help wanted` or an area label (`web`, `api`, `corpus`, `i18n`, `a11y`, `design`, `docs`, `mobile`, `deployment`).
2. For anything large or policy-related, open an RFC issue before coding.
3. Comment on the issue with what you plan to do so nobody duplicates work; maintainers will help scope.
4. If you are a Somali or Arabic speaker, review translations/prose and content metadata — those contributions are as valuable as code.

## Not planned

- Paywalls, access tiers, registration walls or selling reader data.
- Ads or closed-source proprietary add-ons.
- AI-generated content presented as historical records.
- Italian UI or external webfont/CDN dependencies.
