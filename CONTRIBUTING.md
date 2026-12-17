# Contributing to OLSC

Thank you for helping preserve and share Somali knowledge. OLSC is a volunteer-run, open-source library: there is no company or paid team behind it. Every translation, metadata correction, bug fix, test or design review matters.

By participating, you agree to follow [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). For security issues, follow [`SECURITY.md`](SECURITY.md) instead of opening a public issue. By contributing, you agree that code is licensed under AGPL-3.0-only, OLSC-produced metadata under CC0 1.0, and contributed content remains subject to the rights rules in [`docs/DATA_POLICY.md`](docs/DATA_POLICY.md).

## Ways to contribute

You don't have to write code:

- **Report bugs and content problems** using the GitHub issue templates.
- **Fix or add metadata** (titles, creators, dates, places, descriptions, licences) with sources.
- **Review Somali, English and Arabic copy** and help make the interface natural in all three languages.
- **Test accessibility** with a keyboard, screen reader, zoomed text and mobile devices.
- **Curate / harvest content** using the repeatable scripts and audit pipeline.
- **Design** illustrations, covers, icons or mobile wireframes that fit the Open Shelf design.
- **Write code** on the web app, API, tests, mobile future (see `docs/MOBILE.md`), or tooling.
- **Document** setup problems you hit, deployment experiences, or usage guides.

## Ground rules

1. **No fake or illustrative catalogue data.** Every record must be a real, sourced item with an explicit open licence or pre-1930 public-domain basis (see `docs/DATA_POLICY.md`).
2. **No access tiers, registration walls, ads or tracking.** Every item stays open to every reader.
3. **Never hand-edit generated files** (`src/data/catalogue.ts`, `src/data/collections.ts`, `public/archive/*`). Change the scripts/harvester instead.
4. **No external font or script CDNs.** OLSC Osma and Noto Naskh Arabic are self-hosted.
5. **Keep `so`, `en` and `ar` in sync** for any UI change, and check RTL layout for Arabic.
6. **Accessibility and mobile-first quality are not optional.** Aim for WCAG 2.2 AA and 44px touch targets.
7. **Never commit secrets, `data/`, uploads, `.env` files or personal information.**
8. **Be respectful and patient.** This is a multilingual, cross-timezone volunteer project.

## Getting started (development)

Requirements:

- **Node.js 22.5+** (Node 24 LTS recommended; the API uses built-in `node:sqlite`)
- **pnpm 10** (the repo is pinned via `packageManager`; `corepack enable` or `mise install` works)
- **Python 3 + Pillow** only if you run thumbnail/font scripts: `python -m pip install -r scripts/requirements.txt`

```bash
git clone <your-fork-url> olsc
cd olsc
pnpm install
pnpm dev            # terminal 1: Vite on http://127.0.0.1:5173 (proxies /api → 8787)
pnpm api            # terminal 2: Node API + static server, creates/seeds data/olsc.db
```

Production-style local run:

```bash
pnpm build          # outputs dist/
pnpm start          # serves dist/ + /api on http://127.0.0.1:8787
```

Checks:

```bash
pnpm typecheck      # TypeScript
pnpm test           # Vitest/RTL/axe + Node API tests
pnpm test:web       # web tests only
pnpm test:api       # API tests only (reads built dist/, run pnpm build first on a fresh clone)
pnpm audit:archive  # verify every mirrored text/PDF/thumbnail and licence field
```

The test suite is fast; run `pnpm build` before `pnpm test` on a fresh checkout because API tests read `dist/archive/texts` and static assets.

### First-read map

- [`AGENTS.md`](AGENTS.md) — short operating guide and rules
- [`DESIGN_REFERENCE.md`](DESIGN_REFERENCE.md) — visual, content and accessibility source of truth
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — how the app, API, database and harvest pipeline fit together
- [`docs/DATA_POLICY.md`](docs/DATA_POLICY.md) — what content may enter the library and how it is licensed
- [`ROADMAP.md`](ROADMAP.md) and [`docs/MOBILE.md`](docs/MOBILE.md) — where help is wanted next

## Development workflow

1. **Open or find an issue first** for anything larger than a small fix (new feature, API change, corpus policy, design system change). Governance-sensitive changes need an RFC issue — see [`GOVERNANCE.md`](GOVERNANCE.md).
2. **Fork and branch** from `main`:
   - `feat/…` for features
   - `fix/…` for bugs
   - `docs/…` for documentation
   - `a11y/…`, `i18n/…`, `harvest/…`, `refactor/…` as appropriate
3. **Keep pull requests small and focused.** One concern per PR makes review possible for volunteers.
4. **Add or update tests** for behaviour changes. UI changes should keep the axe smoke tests passing and should be checked in a real browser.
5. **Update docs** when you change setup, commands, API behaviour, content rules or architecture.
6. **Run checks before pushing:** `pnpm typecheck`, `pnpm build`, `pnpm test`, and `pnpm audit:archive` if you touched archive/content.

### Commits and sign-off

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat: …`, `fix: …`, `docs: …`, `test: …`, `refactor: …`, `chore: …`, `content: …`, `i18n: …`, with an optional scope such as `feat(reader): …`.

We use a lightweight **Developer Certificate of Origin (DCO)**: sign off every commit with `git commit -s` to certify you have the right to contribute it under the project licence. Do not add a `Signed-off-by` for someone else.

## Pull request checklist

- [ ] Summary explains **what** changed and **why**, with linked issue/RFC
- [ ] Focused diff; generated files updated only through scripts
- [ ] `pnpm typecheck` passes
- [ ] `pnpm build` and `pnpm test` pass
- [ ] `pnpm audit:archive` passes if archive/content changed
- [ ] UI changes: tested in `so`, `en` and `ar` (RTL), desktop and mobile widths, keyboard + screen reader basics, no horizontal overflow
- [ ] Screenshots or short clip included for visual changes
- [ ] New UI strings added to all three locales
- [ ] No secrets, `.env`, `data/`, uploads or personal data included
- [ ] Docs/README updated if commands, API or policies changed
- [ ] Commits signed off (`git commit -s`)

## Contributing content and metadata

Bulk harvesting is script-driven; individual corrections and contributions are reviewed by humans. Read [`docs/DATA_POLICY.md`](docs/DATA_POLICY.md) before contributing any record or file.

- **Corrections:** reference the item code/URL and cite a reliable source in the issue or PR description.
- **Rights concerns / takedowns:** use the content issue template; maintainers may hide an item while reviewing. Never upload copyrighted or NC/ND material.
- **New mirror content:** edit `scripts/harvest_somali_open.mjs` (allowlists, categories, queries) or add a new collector script, then run the harvester/optimiser/sync/audit. Do not hand-add thousands of generated records.
- **OCR text fixes:** prefer improving the harvesting/normalisation logic or documenting the source problem; if a text JSON needs a targeted correction, explain the source mismatch in the PR.
- **Translations:** update `src/i18n.ts` and/or `src/pagesCopy.ts`. Keep catalogue content in its original language. If you are a native speaker reviewing Somali or Arabic, say so in the PR — community review is valuable.
- **Sensitive material:** if an item is culturally sensitive, flag it in metadata/subjects and explain your concern to curators before changing or removing it.

### Harvest pipeline changes

If you modify harvesting or archive scripts:

```bash
pnpm harvest          # full harvest; slow and network-heavy (Wikimedia/IA rate limits)
pnpm harvest:resume   # backfill missing Commons files without dropping existing records
python scripts/optimise_archive_thumbs.py   # thumbnails → WebP + index
pnpm thumbs:sync      # repoint catalogue thumbnail URLs
pnpm audit:archive    # must pass before opening the PR
```

Avoid running full harvests in CI or as part of unrelated PRs. If a harvest changes hundreds of records, split the generated-data commit from the script change and summarise counts/licence changes in the PR.

## Design, accessibility and i18n

- Read [`DESIGN_REFERENCE.md`](DESIGN_REFERENCE.md). Use existing tokens/classes; avoid new one-off visual languages.
- Somali (`so`) is default; English (`en`) and Arabic (`ar`) must stay complete. Arabic uses `dir="rtl"` and logical CSS properties; mirror directional icons where needed.
- Test at ~360–390px mobile width and with keyboard only. New controls should be at least 44×44px.
- Follow the design "what not to add" list: no tiers, no placeholder disclaimers, no Italian UI, no external fonts.

## Review process

- A maintainer or reviewer will acknowledge new PRs when available (usually within a week, but this is volunteer work — gentle pings after 7 days are welcome).
- Routine changes need one approving review plus green checks. Sensitive or cross-cutting changes need two maintainer approvals or an accepted RFC.
- Reviewers may push small fixups only with the author's agreement; otherwise they leave suggestions.
- If a PR goes stale for 60+ days with unresolved author feedback, maintainers may close it with an invitation to reopen when ready.

## Getting help

- Open a GitHub Discussion/issue (if Discussions is enabled) or an issue using the appropriate template.
- For conduct or security matters, use the private contacts in `CODE_OF_CONDUCT.md` and `SECURITY.md`.
- New contributors: look for `good first issue`, `help wanted`, `docs`, `translation`, `a11y` and `mobile` labels.

Thank you for building an open shelf for Somali memory.
