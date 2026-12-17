# OLSC mobile apps — future plan and contributor guide

> **Status:** planned, not started. This document is a design and contribution brief so developers, designers and Somali-language reviewers can prepare and pick up mobile work without waiting for a finished spec.

## 1. Why mobile matters

OLSC readers are mobile-first. Many use entry-level Android phones, prepaid data and intermittent connectivity. A mobile app should make the library feel native and dependable offline, not merely shrink the website.

Goals:

- Fast first launch and low data use on low-end Android devices.
- A real **offline library**: saved texts, PDFs, thumbnails and audio downloads that work without a connection.
- The same Somali-first, trilingual experience (`Soomaali` default, `English`, `العربية` with RTL) and the same "Open Shelf" visual language as the web app.
- Public search, reading and downloads work **without an account**; backend features are optional enhancements.
- Zero-cost distribution path for a volunteer project: direct APK via GitHub Releases and F-Droid first; paid stores only if sponsored.

Non-goals for the first release: social feed, comments, recommendations, push notifications, in-app purchases, DRM or access tiers (OLSC has none).

## 2. Recommended technical direction

**Recommendation: build the first native app as a PWA-first enhancement followed by a React Native + Expo (TypeScript) Android-first app.**

Why React Native + Expo:

- The current team and codebase are TypeScript/React; contributors can reuse types, API client patterns, search normalisation, citation helpers and copy structure.
- Expo gives file-system access, SQLite, fonts, audio/video, image handling, deep links and a good developer experience without maintaining native projects at the start.
- Android can be built and distributed without paid store fees: GitHub Releases APK and F-Droid. iOS can follow if an Apple Developer account is sponsored (Apple charges $99/year; a Mac or macOS GitHub Actions runner is also needed for signing).

Alternatives considered:

| Option | Strengths | Trade-offs |
| --- | --- | --- |
| Improved PWA (current) | Zero install friction, one codebase, already works offline for shell/local assets | iOS storage limits, background downloads, PDF/audio offline reliability and store discoverability are weaker |
| React Native + Expo (**suggested**) | Shared TypeScript, strong offline modules, one Android/iOS codebase | New codebase; PDF rendering needs care; app size grows with fonts/PDF engine |
| Flutter | Excellent custom UI and performance | Dart splits contributor skills from the TS/React web team |
| Native Kotlin / Swift | Best platform integration | Two more codebases, too heavy for a volunteer team |
| Capacitor wrapper | Fastest reuse of web UI | Still webview-bound; not a real offline native experience |

This recommendation is not final until an RFC is accepted (see `GOVERNANCE.md`). Contributors should keep the web architecture compatible either way.

## 3. How the web app influences mobile now

Small decisions today reduce mobile rework later:

- Keep DOM-free logic in `src/lib/` (`search.ts`, `citations.ts`, pure helpers) so it can move to a shared package.
- Keep API contracts explicit and documented (`docs/ARCHITECTURE.md`, root `README.md`); mobile will call the same `/api/*` routes and static `/archive/*` files.
- Keep generated `CatalogueItem` fields stable and typed; add mobile-safe fields rather than DOM-only hacks.
- Keep all UI strings in `i18n.ts`/`pagesCopy.ts` with matching keys in `so`, `en`, `ar`.
- Record design tokens (colours, type scale, spacing, radii) in `DESIGN_REFERENCE.md` so the mobile theme can mirror them.
- Package fonts with their licences: OLSC Osma and Noto Naskh Arabic are already self-hosted under `public/fonts/` (both OFL).
- Avoid requiring the API for core reading when adding features; treat it as optional enhancement.

## 4. Target mobile architecture

```text
apps/mobile (or mobile/)         React Native + Expo + TypeScript
  app/                           Expo Router routes (tabs + stacks)
  theme/                         OLSC tokens, typography, RTL helpers
  features/
    catalogue/                   bundled catalogue metadata + filters
    search/                      metadata search + app-side full-text index
    reader/                      OCR text reader, PDF, audio, video, image
    downloads/                   offline library + progress/queue
    account/                     optional API session / sync (later)
  i18n/                          so / en / ar copy shared from core
packages/core (later)            Pure TS: types, catalogue access, search,
                                 citations, copy, formatting — shared with web
API + static archive             Existing Node API and public/archive on the web
```

### Offline data strategy

- **Catalogue metadata:** ship a compressed snapshot (or bundled JSON) of the generated catalogue at build time. It is a few hundred KB compressed; the mobile app must open instantly without network.
- **OCR texts:** download on demand as `/archive/texts/:code.json` and store in app storage; a user can "Download for offline" a text.
- **Full-text search offline:** generate a compact SQLite FTS index at build time (or downloadable packs) from the 165 OCR texts; or start with metadata-only search offline and full-text search when online. The server endpoint stays `GET /api/search/text`.
- **Thumbnails/images/PDFs:** cache in app storage; allow users to pin downloads for offline use. Show sizes where possible and let users clear the cache.
- **Audio/video:** streaming by default, optional download where the source file is accessible and licence permits.
- **Saved items and reading progress:** local first; optional sync with `/api/me/saved` and `/api/me/progress` when the user signs in and a backend is configured.

### Suggested Expo modules

`expo-router`, `expo-sqlite` (with FTS5), `expo-file-system`, `expo-font`, `expo-image`, `expo-audio`, `expo-video`, `expo-linking`, `expo-sharing`, `expo-document-picker` (optional contribution drafts later), `expo-localization`, `expo-haptics` (sparingly). PDF options to evaluate: `react-native-pdf` (platform PDF engines), a WebView with bundled PDF.js, or platform document viewer for downloads. Test large PDFs and offline files on low-end Android before committing.

## 5. Milestones

Each milestone should be shippable on its own and have acceptance criteria and tests.

### M0 — Foundation (Android, local data only)

- Create `mobile/` Expo TypeScript workspace (or `apps/mobile` if the repo moves to a pnpm workspace; decide via RFC).
- Theme from `DESIGN_REFERENCE.md` tokens; bundle OLSC Osma + Noto Naskh Arabic with licences.
- Trilingual copy for `so` (default), `en`, `ar` with RTL layout handling and mirrored directional icons.
- Bundle catalogue snapshot; bottom navigation: Home, Search, Downloads/Library, Settings.
- CI job that typechecks, runs tests and builds an Android APK on GitHub Actions; artifact uploaded to the workflow run.
- **Done when:** a contributor can install a debug APK, browse the catalogue offline and switch languages including RTL.

### M1 — Discover and read

- Home shelves/featured content; catalogue search with filters.
- Item page with provenance, licence, source link, download/save actions.
- OCR text reader: pagination, font-size, OLSC Osma / Serif toggle, dark mode, resume position, Serif using a device serif stack.
- External deep links for items/readers (`olsc://item/:code` and/or universal links later).
- Share item link.
- **Done when:** the core reading journey works on a fresh install with no backend configured.

### M2 — Offline library

- Download manager for OCR texts, local PDFs, thumbnails and permitted media; queue with pause/retry/cancel and storage report.
- Local saved list and offline reading progress; clear cache option.
- Offline full-text search (FTS5 index) if the index size is acceptable; otherwise clearly label online-only search.
- Optional API base URL in settings (self-hosted / community server).
- **Done when:** a user can save a book/PDF, enable airplane mode and still open and read it.

### M3 — Media

- PDF viewer with page controls and zoom for local and remote files (with caching).
- Audio player (background playback, seek), video player, image/map viewer with pinch zoom.
- Download/action buttons for every medium matching the web rule (one download action per item).
- **Done when:** each media type opens in its appropriate native viewer and handles low-memory conditions gracefully.

### M4 — Accounts and contributions (requires a running backend)

- Passwordless sign-in (email OTP or magic link; web sign-in is disabled until a real delivery provider is configured).
- Saved/progress sync with conflict handling.
- Draft contribution form with camera/audio/document picker, rights/consent questions, upload progress and resumable upload if feasible.
- **Done when:** a signed-in reader can sync saves and submit a contribution securely; offline drafts remain until upload.

### M5 — Distribution and polish

- Release signing, versioning, changelog, APK/AAB artifacts via GitHub Releases; F-Droid metadata; Play Store listing only if the $25 registration and policy requirements are covered by a sponsor.
- iOS build only if an Apple Developer account is sponsored; the PWA remains the zero-cost iPhone option.
- Accessibility: TalkBack/VoiceOver labels, dynamic type, 48dp minimum touch targets, contrast, RTL QA.
- Performance budgets on low-end devices, privacy-respecting optional crash reporting, offline error states.
- **Done when:** a signed release is available from a public channel with installation and privacy notes.

## 6. Testing and quality bar

- TypeScript strict; unit tests for pure logic and data access (Jest + React Native Testing Library).
- Integration/widget tests for search, reader pagination, downloads and RTL.
- Optional E2E smoke tests with Maestro on Android (free, local/emulator).
- GitHub Actions: typecheck, tests, Android build; no signing keys or secrets committed.
- Manual matrix: small Android screen (e.g. 360×640), modern Android, dark mode, airplane mode, `so`/`en`/`ar`, screen reader basics.
- Archive/content rules are identical to the web (`docs/DATA_POLICY.md`): no seed/fake data, no access tiers, no external font CDNs.

## 7. How to contribute before the app exists

You do not need to wait for M0 to help:

1. **Keep the core clean:** extract pure, DOM-free helpers into `src/lib/` with tests; propose a `packages/core` shared layer in an RFC.
2. **Document API contracts:** improve `docs/ARCHITECTURE.md` and add examples/fixtures for mobile consumers.
3. **Design:** propose mobile wireframes using the existing Open Shelf tokens; check Somali text length and RTL in Arabic.
4. **Content:** review catalogue metadata in Somali/English/Arabic; test on small screens.
5. **Prototype:** build a small Expo reader proof-of-concept in a branch or separate repo linked from an issue; measure startup, catalogue load and PDF rendering on a real low-end Android phone.
6. **Accessibility & translation:** prepare mobile copy glossaries and screen-reader test scripts.
7. **Issues:** use the `mobile` label; open an RFC for framework/monorepo decisions before large implementations.

## 8. Open decisions for the first mobile RFC

- Framework confirmation (React Native + Expo vs Flutter vs improved PWA).
- Timing of a pnpm workspace / `packages/core` extraction; how shared copy and types stay in sync.
- Bundled vs downloadable full-text index; acceptable app size.
- PDF engine strategy and offline DRM-free file storage.
- API base URL discoverability (official community server vs self-hosted).
- Store funding and ownership of signing credentials/accounts (governance-sensitive; see `GOVERNANCE.md`).
- Minimum Android version and device performance targets.

## 9. Repository expectations for mobile code (once started)

- Keep app code under `mobile/` (or `apps/mobile`) with its own README, `package.json` and tests; never commit keystores, signing passwords, API secrets or `google-services.json`.
- Use the same issue/PR workflow, Conventional Commits and DCO sign-off as the web app (`CONTRIBUTING.md`).
- Follow `CODE_OF_CONDUCT.md` and `GOVERNANCE.md`; store release credentials with at least two maintainers when possible.
- Mobile releases must include source corresponding to the distributed binary, consistent with AGPL-3.0.
