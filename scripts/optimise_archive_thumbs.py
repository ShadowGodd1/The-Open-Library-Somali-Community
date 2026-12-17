#!/usr/bin/env python3
"""Compress harvested archive thumbnails to compact WebP files and write thumbs-index.json."""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
THUMB_DIR = ROOT / "public" / "archive" / "thumbs"
INDEX_PATH = ROOT / "public" / "archive" / "thumbs-index.json"
MAX_SIDE = 480
TARGET_BYTES = 70_000


def to_rgb(image: Image.Image) -> Image.Image:
    if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
        rgba = image.convert("RGBA")
        background = Image.new("RGB", rgba.size, (246, 241, 230))
        background.paste(rgba, mask=rgba.split()[-1])
        return background
    return image.convert("RGB")


def main() -> int:
    THUMB_DIR.mkdir(parents=True, exist_ok=True)
    index: dict[str, str] = {}
    if INDEX_PATH.exists():
        try:
            index = json.loads(INDEX_PATH.read_text(encoding="utf-8"))
        except Exception:
            index = {}

    files = sorted(p for p in THUMB_DIR.iterdir() if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".gif", ".webp"})
    converted = 0
    for path in files:
        code = path.stem
        target = THUMB_DIR / f"{code}.webp"
        if path.suffix.lower() != ".webp" and target.exists():
            path.unlink(missing_ok=True)
            index[code] = f"/archive/thumbs/{target.name}"
            continue
        if path.suffix.lower() == ".webp" and target.exists() and target.stat().st_size > 0:
            index[code] = f"/archive/thumbs/{target.name}"
            continue
        try:
            with Image.open(path) as image:
                rgb = to_rgb(image)
                rgb.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
                quality = 72
                while True:
                    rgb.save(target, "WEBP", quality=quality, method=6)
                    if target.stat().st_size <= TARGET_BYTES or quality <= 45:
                        break
                    quality -= 8
                if target.stat().st_size > TARGET_BYTES * 1.35:
                    rgb.thumbnail((360, 360), Image.Resampling.LANCZOS)
                    rgb.save(target, "WEBP", quality=55, method=6)
            if path.resolve() != target.resolve():
                path.unlink(missing_ok=True)
            index[code] = f"/archive/thumbs/{target.name}"
            converted += 1
        except Exception as error:  # noqa: BLE001 - keep the harvester resilient to a bad image
            print(f"skip {path.name}: {error}", file=sys.stderr)
            if path.exists() and path.suffix.lower() != ".webp":
                continue

    INDEX_PATH.write_text(json.dumps(index, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    total = sum(p.stat().st_size for p in THUMB_DIR.iterdir() if p.is_file())
    print(f"thumbnails: {len(index)} indexed, {converted} converted, total {total / 1024 / 1024:.1f} MB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
