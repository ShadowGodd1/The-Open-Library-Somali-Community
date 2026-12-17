# OLSC Osma

**OLSC Osma** is a monoline Latin display typeface drawn in the hand of the Osmanya
(Far Soomaali / Cismaaniya) script — leaning stems, curved entry hooks, circular bowls,
open loops and figure-eight terminals. Osmanya is unicase, so OLSC Osma is unicase too:
lowercase maps to small-cap forms.

## Files

| File | Use |
| --- | --- |
| `olsc-osma.woff2` | Web embedding (preferred) |
| `olsc-osma.ttf` | Desktop / print / apps |
| `OFL.txt` | SIL Open Font License 1.1 |

## Coverage (v1.0, 106 glyphs)

- Uppercase A–Z, small-cap lowercase a–z
- Digits 0–9
- Full Basic Latin punctuation, including `& “” ‘’ … → % # @ $ * = [ ] { } | \ < > _ ^ ~`
- Common typographic marks (`– — · •`)

## Design notes

- Centre-line drawn glyphs expanded with rounded caps and joins.
- 1000 units per em, cap height 700, x-height 518, stroke 78 (11% of cap height).
- 3.4° forward lean and hooked terminals for the Osmanya scribal feel.
- Lowercase is generated as small-cap forms from the uppercase skeletons.

## Build

```bash
python scripts/make_osma_font.py
python -c "from fontTools.ttLib import TTFont; f=TTFont('public/fonts/olsc-osma.ttf'); f.flavor='woff2'; f.save('public/fonts/olsc-osma.woff2')"
```

## Licence

SIL Open Font License 1.1. Reserved Font Name: `OLSC Osma`.
© 2026 Open Library of Somali Community (OLSC).
