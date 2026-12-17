#!/usr/bin/env node
/**
 * Point generated catalogue thumbnail URLs at the optimized files listed in
 * public/archive/thumbs-index.json. Run after scripts/optimise_archive_thumbs.py
 * converts newly harvested PNG/JPEG thumbnails to WebP.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cataloguePath = path.join(ROOT, "src", "data", "catalogue.ts");
const indexPath = path.join(ROOT, "public", "archive", "thumbs-index.json");

const index = JSON.parse(fs.readFileSync(indexPath, "utf8"));
const source = fs.readFileSync(cataloguePath, "utf8");
const marker = "export const catalogue: CatalogueItem[] = JSON.parse(";
const start = source.indexOf(marker);
if (start < 0) throw new Error("Could not find the generated catalogue array in src/data/catalogue.ts");
const literalStart = start + marker.length;
const literalEnd = source.indexOf(") as CatalogueItem[];", literalStart);
if (literalEnd < 0) throw new Error("Could not find the end of the generated catalogue array");
const items = JSON.parse(JSON.parse(source.slice(literalStart, literalEnd)));

let updated = 0;
const missing = [];
for (const item of items) {
  if (typeof item.thumbnailUrl !== "string" || !item.thumbnailUrl.startsWith("/archive/thumbs/")) continue;
  const code = path.basename(item.thumbnailUrl).replace(/\.[a-z0-9]+$/i, "");
  const mapped = index[code];
  if (!mapped) {
    missing.push(`${item.code}: no thumbs-index entry for ${item.thumbnailUrl}`);
    continue;
  }
  if (item.thumbnailUrl !== mapped) {
    item.thumbnailUrl = mapped;
    updated += 1;
  }
}

const next = source.slice(0, literalStart) + JSON.stringify(JSON.stringify(items)) + source.slice(literalEnd);
fs.writeFileSync(cataloguePath, next, "utf8");
console.log(`archive links synced: ${updated} thumbnail URLs updated, ${items.length} catalogue records, ${missing.length} missing index entries`);
if (missing.length) {
  for (const line of missing.slice(0, 12)) console.log(`  missing ${line}`);
  process.exitCode = 1;
}
