# OLSC Osma release bundle

`publish/olsc-osma/` is the synced release copy for the separate OLSC Osma typeface repository and specimen page:

- Source of truth for the web app: `public/fonts/` and `public/font.html`
- Font generator: `scripts/make_osma_font.py`
- Release bundle: `publish/olsc-osma/` (font files, OFL licence, specimen page, zip)

Do not edit font binaries in `publish/` by hand; regenerate them with `scripts/make_osma_font.py` and keep both copies in sync. The font is licensed under the SIL Open Font License 1.1.
