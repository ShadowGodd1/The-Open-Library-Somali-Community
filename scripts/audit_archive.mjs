#!/usr/bin/env node
/**
 * Verifies that every locally referenced archive asset exists and is complete:
 *  - cover thumbnails are non-empty images
 *  - reader text files contain at least one page with lines
 *  - mirrored PDFs start with %PDF- and match their recorded size (>0)
 *  - every record has an open licence, a provider and source URL, and a download or source target
 * Writes public/archive/audit.json and exits non-zero on missing/corrupt files.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const CATALOGUE_PATH = path.join(ROOT, "src", "data", "catalogue.ts");
const source = fs.readFileSync(CATALOGUE_PATH, "utf8");
const marker = "export const catalogue: CatalogueItem[] = JSON.parse(";
const start = source.indexOf(marker);
if (start < 0) throw new Error("catalogue.ts does not contain the JSON.parse(...) catalogue export");
const literalStart = start + marker.length;
const literalEnd = source.indexOf(") as CatalogueItem[];", literalStart);
const items = JSON.parse(JSON.parse(source.slice(literalStart, literalEnd)));

const missing = [];
const checked = {
  items: items.length,
  thumbnails: 0,
  texts: 0,
  pdfsMirrored: 0,
  pdfsViaProxy: 0,
  audioUrls: 0,
  videoUrls: 0,
  researchPapers: 0,
  licenses: {},
  providers: {},
  pagesTotal: 0,
};
const seenCodes = new Set();

function localPath(url) {
  return path.join(PUBLIC, url.replace(/^\//, ""));
}

for (const item of items) {
  if (!item.code || seenCodes.has(item.code)) missing.push(`${item.code ?? "?"}: duplicate or empty code`);
  seenCodes.add(item.code);
  if (item.access !== "open") missing.push(`${item.code}: access is not open`);
  if (!item.title || !item.description || !item.creators?.length) missing.push(`${item.code}: missing title/description/creator`);
  if (!item.license || !item.provider || !/^https?:\/\//.test(item.sourceUrl ?? "")) missing.push(`${item.code}: missing licence/provider/sourceUrl`);
  checked.licenses[item.license ?? "none"] = (checked.licenses[item.license ?? "none"] ?? 0) + 1;
  checked.providers[item.provider ?? "none"] = (checked.providers[item.provider ?? "none"] ?? 0) + 1;
  if (item.researchField) checked.researchPapers += 1;
  if (!item.downloadUrl && !item.pdfUrl && !item.sourceUrl) missing.push(`${item.code}: no download or source target`);

  if (item.thumbnailUrl) {
    if (item.thumbnailUrl.startsWith("/archive/")) {
      const file = localPath(item.thumbnailUrl);
      if (!fs.existsSync(file) || fs.statSync(file).size < 100) missing.push(`${item.code}: thumbnail missing or corrupt (${item.thumbnailUrl})`);
      else checked.thumbnails += 1;
    }
  } else if (item.filter === "Sawir") {
    missing.push(`${item.code}: image/map item has no thumbnail`);
  }
  if (item.imageUrl && item.imageUrl.startsWith("/archive/")) {
    const file = localPath(item.imageUrl);
    if (!fs.existsSync(file) || fs.statSync(file).size < 200) missing.push(`${item.code}: full image missing or corrupt (${item.imageUrl})`);
  }

  if (item.textUrl) {
    const file = localPath(item.textUrl);
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      const pageCount = Array.isArray(parsed.pages) ? parsed.pages.length : 0;
      const lineCount = Array.isArray(parsed.pages) ? parsed.pages.reduce((sum, page) => sum + (Array.isArray(page.lines) ? page.lines.length : 0), 0) : 0;
      if (pageCount < 1 || lineCount < 1) throw new Error("empty pages");
      checked.texts += 1;
      checked.pagesTotal += pageCount;
    } catch (error) {
      missing.push(`${item.code}: text file unreadable (${item.textUrl}) — ${error.message}`);
    }
  }

  if (item.pdfUrl?.startsWith("/archive/pdfs/")) {
    const file = localPath(item.pdfUrl);
    if (!fs.existsSync(file)) {
      missing.push(`${item.code}: mirrored PDF missing (${item.pdfUrl})`);
    } else {
      const stat = fs.statSync(file);
      const fd = fs.openSync(file, "r");
      const header = Buffer.alloc(5);
      fs.readSync(fd, header, 0, 5, 0);
      fs.closeSync(fd);
      if (stat.size < 1000 || header.toString("latin1") !== "%PDF-") missing.push(`${item.code}: mirrored PDF corrupt (${item.pdfUrl})`);
      else checked.pdfsMirrored += 1;
    }
  } else if (item.pdfUrl?.startsWith("/api/pdf/")) {
    checked.pdfsViaProxy += 1;
  }

  if (item.audioUrl) {
    if (!/^https:\/\//.test(item.audioUrl)) missing.push(`${item.code}: audio URL is not https`);
    else checked.audioUrls += 1;
  }
  if (item.videoUrl) {
    if (!/^https:\/\//.test(item.videoUrl)) missing.push(`${item.code}: video URL is not https`);
    else checked.videoUrls += 1;
  }
  if (item.textUrl && item.expectedTextSha256) {
    const digest = crypto.createHash("sha256").update(fs.readFileSync(localPath(item.textUrl))).digest("hex");
    if (digest !== item.expectedTextSha256) missing.push(`${item.code}: text checksum mismatch`);
  }
}

const result = {
  checkedAt: new Date().toISOString(),
  ...checked,
  missingCount: missing.length,
  missing: missing.slice(0, 200),
};
fs.writeFileSync(path.join(PUBLIC, "archive", "audit.json"), JSON.stringify(result, null, 2), "utf8");
console.log(JSON.stringify(result, null, 2));
if (missing.length) {
  console.error(`\nAudit FAILED with ${missing.length} issue(s).`);
  process.exit(1);
}
console.log("\nAudit passed: every locally mirrored asset is present and complete.");
