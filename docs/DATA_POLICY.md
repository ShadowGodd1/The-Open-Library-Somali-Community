# OLSC data, provenance and licensing policy

This policy governs what enters the OLSC catalogue, how records are attributed, and how contributors and maintainers handle rights, corrections and removals.

## 1. Principles

- **Open by default.** Every catalogue item must be readable by anyone without registration, payment or access tiers.
- **Explicit rights only.** A record is included only when its rights status is clear.
- **Source fidelity.** Catalogue metadata must describe what the source actually says. Do not invent dates, creators, places, translations, descriptions or licences.
- **Attribution and provenance.** Every record names its provider, source page/identifier, licence or public-domain basis, and original download URL where available.
- **Cultural respect.** Somali language, regional and clan identities, religious and historical material must be described carefully and neutrally. Sensitive material is flagged and can be reviewed by curators.

## 2. Accepted rights basis

Accepted for inclusion:

- **CC0 1.0** or **Public Domain Mark / public domain** with documented basis
- **CC BY** (any version)
- **CC BY-SA** (any version)
- **Works published before 1930** treated as public domain, only with reliable publication evidence
- Explicit permission recorded for a contributed item (see section 5)

Not accepted (excluded by the harvester or rejected in review):

- CC BY-NC, CC BY-ND, CC BY-NC-SA, CC BY-NC-ND
- GFDL-only files where no acceptable CC/PD licence is offered
- All-rights-reserved books, newspapers, images, audio or video without documented permission
- Paywalled articles, scraped social media, or material of unclear authorship/rights
- AI-generated images presented as historical/cultural records
- Extremist, hateful, explicitly sexual or gory content
- Unrelated keyword matches or empty/duplicate records

If no explicit licence is visible on a source page, the item is **not** included. “Found on the internet” is not a licence.

## 3. Sources and harvester rules

The repeatable pipeline is `scripts/harvest_somali_open.mjs`:

- **Internet Archive** — allowlisted collections/identifiers, pre-1930 public-domain books discovered by date/subject, Somali Wikipedia article PDFs, and automatically discovered items with explicit open licences. Audio/video/photos only from open collections; NC/ND and exclusion-list content is skipped. OCR text is mirrored for every text; PDFs ≤3 MB are mirrored locally.
- **Wikimedia Commons** — 42 Somali/Somalia/Somaliland categories (as configured in `COMMONS_PLAN`). Only image files with accepted licences and minimum dimensions are included; thumbnails are mirrored and optimised to WebP. NC/ND, GFDL-only, AI-generated, extremist and unrelated content is skipped.
- **OpenAlex** — open-access works whose title matches Somalia/Somali/Somaliland and whose licence is CC BY, CC BY-SA, CC0 or public domain. Abstracts are reconstructed from the OpenAlex inverted index.

`--resume` reuses existing Internet Archive/OpenAlex/Commons records and backfills missing Commons candidates without dropping existing records. Run `node scripts/audit_archive.mjs` after **any** harvest or manual archive change; it must report zero missing/corrupt assets.

### Generated files

Never hand-edit `src/data/catalogue.ts`, `src/data/collections.ts` or files under `public/archive/`. Change the harvester/scripts and regenerate. Small post-processing renames (for example syncing WebP URLs) are done by `scripts/sync_archive_links.mjs`.

## 4. Metadata quality checklist

For every record (harvester output or manual correction):

- [ ] Title matches the source (normalised capitalisation/underscores are fine; no invented titles)
- [ ] Creators are named with role; unknown is `Lama sheegin` / not stated, never guessed
- [ ] Date and place are sourced or marked `—` / generic place; do not guess
- [ ] Description/summary is factual, concise and non-promotional
- [ ] Subjects/type/filter fit the catalogue taxonomy (`Qoraal`, `Cod`, `Sawir`; type `Buug`, `Maqaal`, `Khariidad`, `Sawir`, `Cod`, `Fiidiyow`, `Qoraal cilmiyeed`)
- [ ] Licence and `rightsStatus` are explicit and consistent with the source
- [ ] Provider, source URL, download URL (and local archive paths when mirrored) are present
- [ ] Language codes/scripts are correct (Somali `so`, English `en`, Arabic `ar`, Italian `it`, etc.)
- [ ] No duplicate record (same provider identifier/source URL/code)
- [ ] Sensitive content is flagged clearly in the record

## 5. Contributed items and uploads

The contribution wizard (`#/contribute`) and API accept community submissions, but **nothing is published automatically**.

- Contributors must state their rights basis (they created it, family holds it, written/spoken permission, or they are unsure and need help) and consent status for recordings.
- Staff/cataloguers verify rights before publication. Items needing help are routed to `needs_info`.
- Personal data, private recordings, medical/legal records and material about living people require consent and care; when in doubt, do not publish or restrict access until reviewed.
- Uploaded files are stored under `data/uploads/<contribution>/` with size limits and SHA-256; see `SECURITY.md` for the current prototype limitations.

## 6. Corrections, rights complaints and takedowns

- Anyone can report an item issue via the item page or the “Content / rights issue” issue template.
- Rights-holders requesting removal should provide the item URL/code, the material concerned and a basis for the claim. Maintainers will hide the item from the public catalogue pending review, record the decision, and respond in good faith. Repeated or bad-faith requests are handled under `GOVERNANCE.md`.
- Corrections to metadata should cite a reliable source.
- If a systematic licensing problem is found in a source/collection, maintainers may pause that harvester source and audit affected records; significant policy changes use the RFC process.

## 7. Licensing of OLSC's own work

- **Code:** AGPL-3.0-only (see `LICENSE`).
- **Catalogue metadata produced by OLSC:** CC0 1.0 (as exported by `/api/dumps/catalogue.json`).
- **Mirrored third-party content:** retains the licence stated on its record. OLSC does not relicense source content; it only stores the licence metadata and attribution required by the source.
- **OLSC Osma font:** SIL Open Font License 1.1 (`public/fonts/OFL.txt`).
- **Noto Naskh Arabic:** SIL Open Font License 1.1 (`public/fonts/OFL-NotoNaskhArabic.txt`).
- **PDF.js:** Apache-2.0.

By contributing code or metadata to OLSC you agree to license your contribution under these terms (inbound = outbound). See `CONTRIBUTING.md`.
