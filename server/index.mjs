import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import {
  addAudit,
  getCollectionBySlug,
  getWorkByCode,
  listCollections,
  listVocab,
  listWorks,
  openDatabase,
} from "./db.mjs";
import { filterItems } from "./search.mjs";
import { createFulltextSearch } from "./fulltext.mjs";
import { ensureSeeded } from "./seed.mjs";
import { catalogueDump, statsFor, worksToCsv } from "./export.mjs";
import { handleOai } from "./oai.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const DIST = path.join(root, "dist");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

const CORS_ORIGIN = process.env.OLSC_CORS_ORIGIN || "";
const CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://archive.org https://*.archive.org https://upload.wikimedia.org https://thumb.wikimedia.org https://commons.wikimedia.org; media-src 'self' https://archive.org https://*.archive.org; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

const BASE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  ...(CORS_ORIGIN
    ? {
        "Access-Control-Allow-Origin": CORS_ORIGIN,
        Vary: "Origin",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
      }
    : {}),
};

const COMPRESSIBLE_EXT = new Set([".html", ".js", ".mjs", ".css", ".json", ".svg", ".txt", ".xml", ".webmanifest"]);
const compressionCache = new Map();

function pickEncoding(req) {
  const accepted = String(req?.headers?.["accept-encoding"] || "");
  if (/\bbr\b/.test(accepted)) return "br";
  if (/\bgzip\b/.test(accepted)) return "gzip";
  return "";
}

function compressBuffer(buffer, encoding) {
  if (encoding === "br") {
    return zlib.brotliCompressSync(buffer, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } });
  }
  return zlib.gzipSync(buffer, { level: 6 });
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const raw = Buffer.from(JSON.stringify(payload));
  const encoding = raw.length > 1024 ? pickEncoding(res.req) : "";
  const body = encoding ? compressBuffer(raw, encoding) : raw;
  const headers = {
    ...BASE_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": body.length,
    "Cache-Control": "no-store",
    ...extraHeaders,
  };
  if (encoding) {
    headers["Content-Encoding"] = encoding;
    headers.Vary = "Accept-Encoding";
  }
  res.writeHead(status, headers);
  res.end(body);
}

function sendXml(res, status, xml) {
  res.writeHead(status, {
    ...BASE_HEADERS,
    "Content-Type": "application/xml; charset=utf-8",
    "Content-Length": Buffer.byteLength(xml),
    "Cache-Control": "no-store",
  });
  res.end(xml);
}

function sendCsv(res, status, filename, csv) {
  res.writeHead(status, {
    ...BASE_HEADERS,
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Content-Length": Buffer.byteLength(csv),
    "Cache-Control": "public, max-age=300",
  });
  res.end(csv);
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw new Error("payload_too_large");
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    throw new Error("invalid_json");
  }
}

const id = (prefix) => `${prefix}_${crypto.randomBytes(8).toString("hex")}`;

function getUser(req, db) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.display_name AS displayName, u.roles, u.locale
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > datetime('now')`,
    )
    .get(token);
  if (!row) return null;
  let roles = [];
  try {
    roles = JSON.parse(row.roles);
  } catch {
    roles = ["member"];
  }
  return { ...row, roles };
}

function hasRole(user, roles) {
  return Boolean(user) && user.roles.some((role) => roles.includes(role));
}

function validateContribution(body) {
  const errors = [];
  if (typeof body.title !== "string" || body.title.trim().length < 2) errors.push("title_required");
  if (body.title && body.title.length > 300) errors.push("title_too_long");
  if (body.description && String(body.description).length > 4000) errors.push("description_too_long");
  return errors;
}

const STATES = ["submitted", "in_review", "needs_info", "approved", "published", "rejected", "archived", "withdrawn", "taken_down"];
const UPLOAD_OPEN_STATES = ["submitted", "in_review", "needs_info"];

function sanitiseFileName(input) {
  const base = path
    .basename(String(input || ""))
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 120);
  const safe = base || "upload.bin";
  return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(safe) ? `file_${safe}` : safe;
}

/** Stream a raw request body to disk, hashing it and enforcing a hard byte limit. */
async function receiveUpload(req, tmpPath, maxBytes) {
  const hash = crypto.createHash("sha256");
  let size = 0;
  const out = fs.createWriteStream(tmpPath);
  out.on("error", () => {});
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBytes) {
        const error = new Error("payload_too_large");
        error.code = "payload_too_large";
        throw error;
      }
      hash.update(chunk);
      await new Promise((resolve, reject) => out.write(chunk, (writeError) => (writeError ? reject(writeError) : resolve())));
    }
    await new Promise((resolve, reject) => out.end((endError) => (endError ? reject(endError) : resolve())));
    return { size, sha256: hash.digest("hex") };
  } catch (error) {
    out.destroy();
    try {
      fs.rmSync(tmpPath, { force: true });
    } catch {
      // Ignore cleanup errors for a partially written upload.
    }
    throw error;
  }
}

const DOWNLOAD_MIME = {
  ".pdf": "application/pdf",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogv": "video/ogg",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".zip": "application/zip",
  ".epub": "application/epub+zip",
  ".txt": "text/plain; charset=utf-8",
};

function sendLocalDownload(res, filePath, filename) {
  const ext = path.extname(filename || filePath).toLowerCase();
  const contentType = DOWNLOAD_MIME[ext] || "application/octet-stream";
  const safeAscii = String(filename || "download").replace(/[^\w.\-]+/g, "_").slice(0, 120) || "download";
  const stat = fs.statSync(filePath);
  res.writeHead(200, {
    ...BASE_HEADERS,
    "Content-Type": contentType,
    "Content-Length": stat.size,
    "Content-Disposition": `attachment; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(filename || safeAscii)}`,
    "Cache-Control": "private, max-age=3600",
  });
  fs.createReadStream(filePath).pipe(res);
}

function waitForDrain(res) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      res.removeListener("drain", onDrain);
      res.removeListener("close", onClose);
      res.removeListener("error", onError);
    };
    const onDrain = () => {
      cleanup();
      resolve();
    };
    const onClose = () => {
      cleanup();
      reject(new Error("client_closed"));
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    res.once("drain", onDrain);
    res.once("close", onClose);
    res.once("error", onError);
  });
}

async function writeWithBackpressure(res, chunk) {
  if (res.destroyed) throw new Error("client_closed");
  if (!res.write(chunk)) await waitForDrain(res);
}

function sendLocalPdf(req, res, filePath) {
  const stat = fs.statSync(filePath);
  let start = 0;
  let end = stat.size - 1;
  let status = 200;
  const range = req.headers.range;
  const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range) : null;
  if (match) {
    if (match[1] === "") {
      const suffix = Number(match[2] || 0);
      start = Math.max(stat.size - suffix, 0);
    } else {
      start = Number(match[1]);
    }
    if (match[2]) end = Math.min(Number(match[2]), stat.size - 1);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= stat.size) {
      res.writeHead(416, { ...BASE_HEADERS, "Content-Range": `bytes */${stat.size}` });
      res.end();
      return;
    }
    status = 206;
  }
  const headers = {
    ...BASE_HEADERS,
    "Content-Type": "application/pdf",
    "Content-Length": end - start + 1,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
  };
  if (status === 206) headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
  res.writeHead(status, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  fs.createReadStream(filePath, { start, end }).pipe(res);
}

export async function startServer(options = {}) {
  const port = options.port ?? Number(process.env.OLSC_PORT || process.env.PORT_API || 8787);
  const dbPath = options.dbPath ?? process.env.OLSC_DB ?? path.join(root, "data", "olsc.db");
  const rootDir = options.rootDir ?? root;
  const uploadDir = path.resolve(options.uploadDir ?? process.env.OLSC_UPLOAD_DIR ?? path.join(path.dirname(dbPath), "uploads"));
  const pdfCacheDir = path.join(path.dirname(dbPath), "pdf-cache");
  const downloadCacheDir = path.join(path.dirname(dbPath), "download-cache");
  const inflightDownloads = new Map();
  const inflightPdfs = new Map();
  const fulltext = createFulltextSearch(path.join(DIST, "archive", "texts"));
  const maxUploadBytes = Math.max(1, Math.round(Number(options.maxUploadMb ?? process.env.OLSC_MAX_UPLOAD_MB ?? 25) * 1024 * 1024));
  const db = openDatabase(dbPath);
  if (options.autoSeed !== false) await ensureSeeded(db, rootDir);
  const rateBuckets = new Map();
  const allowRate = (req, bucket, limit, windowMs) => {
    const key = `${bucket}:${req.socket.remoteAddress || "local"}`;
    const now = Date.now();
    const entry = rateBuckets.get(key);
    if (!entry || entry.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (entry.count >= limit) return false;
    entry.count += 1;
    return true;
  };

  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204, BASE_HEADERS);
        res.end();
        return;
      }
      const url = new URL(req.url || "/", "http://localhost");
      const pathname = url.pathname;
      const method = req.method || "GET";

      if (pathname === "/oai" && method === "GET") {
        const result = handleOai(url.searchParams, db);
        sendXml(res, result.status, result.xml);
        return;
      }

      if (!pathname.startsWith("/api/")) {
        serveStatic(pathname, req, res);
        return;
      }

      const segments = pathname.split("/").filter(Boolean).map((segment) => {
        try {
          return decodeURIComponent(segment);
        } catch {
          return segment;
        }
      });
      // segments: ["api", ...rest]
      const [, resource, ...rest] = segments;

      if (resource === "health" && method === "GET") {
        sendJson(res, 200, {
          ok: true,
          service: "olsc-api",
          version: "1.0.0",
          works: db.prepare("SELECT COUNT(*) AS count FROM works").get().count,
        });
        return;
      }

      if (resource === "stats" && method === "GET") {
        return sendJson(res, 200, statsFor(db));
      }

      if (resource === "oai" && method === "GET") {
        const result = handleOai(url.searchParams, db);
        return sendXml(res, result.status, result.xml);
      }

      if ((resource === "export" || resource === "dumps") && method === "GET" && rest.length >= 1) {
        const target = rest.join("/");
        const works = listWorks(db);
        if (target === "catalogue.json" || target === "catalogue" || target === "latest") {
          return sendJson(res, 200, catalogueDump(db, works, listCollections(db)), {
            "Cache-Control": "public, max-age=300",
            "Content-Disposition": 'inline; filename="olsc-catalogue.json"',
          });
        }
        if (target === "catalogue.csv" || target === "latest.csv" || target === "catalogue.txt") {
          return sendCsv(res, 200, "olsc-catalogue.csv", worksToCsv(works));
        }
      }

      if (resource === "search" && method === "GET" && rest.length === 1 && rest[0] === "text") {
        const query = url.searchParams.get("q") ?? "";
        const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 24, 1), 60);
        try {
          const payload = await fulltext.search(query, limit);
          const results = payload.results.map((hit) => {
            const item = getWorkByCode(db, hit.code);
            return {
              ...hit,
              title: item?.title ?? hit.code,
              typeName: item?.typeName ?? "Qoraal",
              provider: item?.provider ?? "",
              thumbnailUrl: item?.thumbnailUrl ?? "",
            };
          });
          return sendJson(res, 200, { ...payload, results });
        } catch {
          return sendJson(res, 500, { error: "fulltext_unavailable" });
        }
      }

      if ((resource === "items" || resource === "search") && method === "GET" && rest.length === 0) {
        const query = url.searchParams.get("q") ?? "";
        const filter = url.searchParams.get("filter") ?? "Dhammaan";
        const category = url.searchParams.get("category") ?? null;
        const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 50, 1), 200);
        const offset = Math.max(Number(url.searchParams.get("offset")) || 0, 0);
        const all = filterItems(listWorks(db), { query, filter, category });
        sendJson(res, 200, { items: all.slice(offset, offset + limit), total: all.length, limit, offset });
        return;
      }

      if (resource === "items" && method === "GET" && rest.length === 1) {
        const item = getWorkByCode(db, rest[0]);
        if (!item) return sendJson(res, 404, { error: "not_found" });
        return sendJson(res, 200, { item });
      }

      if (resource === "items" && method === "GET" && rest.length === 2 && rest[1] === "files") {
        const item = getWorkByCode(db, rest[0]);
        if (!item) return sendJson(res, 404, { error: "not_found" });
        return sendJson(res, 200, { files: [] });
      }

      if (resource === "items" && method === "GET" && rest.length === 2 && rest[1] === "text") {
        const item = getWorkByCode(db, rest[0]);
        if (!item) return sendJson(res, 404, { error: "not_found" });
        if (item.pages?.length) {
          const pageIndex = Math.max(Number(url.searchParams.get("page") || 1) - 1, 0);
          const page = item.pages[Math.min(pageIndex, item.pages.length - 1)];
          return sendJson(res, 200, { page: pageIndex + 1, totalPages: item.pages.length, label: page.label, lines: page.lines, source: "ocr" });
        }
        if (item.transcript?.length) {
          return sendJson(res, 200, { transcript: item.transcript, source: "human" });
        }
        return sendJson(res, 200, { lines: [item.description, item.provenance, item.physical], source: "catalogue" });
      }

      if (resource === "items" && method === "POST" && rest.length === 2 && rest[1] === "report") {
        if (!allowRate(req, "report", 30, 10 * 60 * 1000)) {
          return sendJson(res, 429, { error: "rate_limited" });
        }
        const item = getWorkByCode(db, rest[0]);
        if (!item) return sendJson(res, 404, { error: "not_found" });
        const body = await readJson(req);
        if (typeof body.reason !== "string" || !body.reason.trim()) {
          return sendJson(res, 400, { error: "reason_required" });
        }
        const user = getUser(req, db);
        const reportId = id("rpt");
        const reference = `OLSC·RPT·${crypto.randomInt(100000, 999999)}`;
        db.prepare(
          "INSERT INTO reports (id, reference, work_code, reason, note, user_id) VALUES (?, ?, ?, ?, ?, ?)",
        ).run(reportId, reference, item.code, body.reason.trim().slice(0, 120), String(body.note ?? "").slice(0, 4000), user?.id ?? null);
        addAudit(db, user?.id ?? "anonymous", "report.create", `work:${item.code}`, { reason: body.reason });
        return sendJson(res, 201, { id: reportId, reference, state: "open" });
      }

      // One-click download endpoint for every media type. Mirrored files are sent
      // directly. A remote original is streamed to the client while the complete
      // file is written to a local cache (verified against the upstream size), so
      // the browser shows real progress and later downloads are instant. Upstream
      // errors, HTML interstitials and oversized files fall back to the source URL.
      if (resource === "download" && method === "GET" && rest.length === 1) {
        const item = getWorkByCode(db, rest[0]);
        if (!item) return sendJson(res, 404, { error: "not_found" });
        const localUrl = [item.imageUrl, item.pdfUrl].find((value) => typeof value === "string" && value.startsWith("/archive/"));
        if (localUrl) {
          const localFile = path.join(DIST, localUrl.replace(/^\//, ""));
          if (fs.existsSync(localFile)) {
            sendLocalDownload(res, localFile, path.basename(localFile));
            return;
          }
        }
        const remote = item.downloadUrl || item.audioUrl || item.videoUrl || item.sourceUrl;
        if (!remote) return sendJson(res, 404, { error: "download_not_available" });
        let remoteUrl;
        try {
          remoteUrl = new URL(remote);
        } catch {
          return sendJson(res, 404, { error: "download_not_available" });
        }
        const fallbackExt = item.filter === "Cod" ? (item.typeName === "Fiidiyow" ? ".mp4" : ".mp3") : item.provider === "OpenAlex" || item.pdfUrl || item.textUrl ? ".pdf" : item.filter === "Sawir" ? ".jpg" : ".bin";
        let ext = path.extname(remoteUrl.pathname).toLowerCase();
        if (!/^\.[a-z0-9]{2,5}$/.test(ext)) ext = fallbackExt;
        let rawName = "";
        try {
          rawName = decodeURIComponent(remoteUrl.pathname.split("/").pop() || "");
        } catch {
          rawName = "";
        }
        const filename = /\.[a-z0-9]{2,5}$/i.test(rawName) ? rawName : `${item.code.replace(/[^\w.-]+/g, "-")}${ext}`;
        const cacheFile = path.join(downloadCacheDir, `${crypto.createHash("sha1").update(remoteUrl.toString()).digest("hex")}${ext}`);
        if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 100) {
          sendLocalDownload(res, cacheFile, filename);
          return;
        }
        const redirectToSource = () => {
          if (item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl) && item.sourceUrl !== remote) {
            res.writeHead(302, { ...BASE_HEADERS, Location: item.sourceUrl });
            res.end();
            return true;
          }
          return false;
        };
        const fail = () => {
          if (!redirectToSource()) sendJson(res, 502, { error: "download_unavailable" });
        };
        if (inflightDownloads.has(cacheFile)) {
          try {
            await inflightDownloads.get(cacheFile);
            sendLocalDownload(res, cacheFile, filename);
          } catch {
            fail();
          }
          return;
        }
        let settle;
        const done = new Promise((resolve, reject) => {
          settle = { resolve, reject };
        });
        done.catch(() => {});
        inflightDownloads.set(cacheFile, done);
        let headersSent = false;
        let tmpFile = "";
        let fileStream = null;
        try {
          const upstream = await fetch(remoteUrl, {
            redirect: "follow",
            signal: AbortSignal.timeout(240000),
            headers: {
              "User-Agent": "OLSC-OpenLibrary/1.0 (https://olsc.org; hello@olsc.org)",
              "Accept-Encoding": "identity",
            },
          });
          const upstreamType = String(upstream.headers.get("content-type") || "");
          const declared = Number(upstream.headers.get("content-length") || 0);
          const limit = 150 * 1024 * 1024;
          if (!upstream.ok || !upstream.body || /text\/html/i.test(upstreamType) || declared > limit) {
            if (upstream.body) await upstream.body.cancel().catch(() => {});
            throw new Error("upstream_rejected");
          }
          const contentType = DOWNLOAD_MIME[ext] || (/^[\w.+-]+\/[\w.+-]+/.test(upstreamType) ? upstreamType.split(";")[0].trim() : "application/octet-stream");
          const safeAscii = filename.replace(/[^\w.\-]+/g, "_").slice(0, 120) || "download";
          const responseHeaders = {
            ...BASE_HEADERS,
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
            "Cache-Control": "private, max-age=3600",
          };
          if (declared > 0) responseHeaders["Content-Length"] = declared;
          res.writeHead(200, responseHeaders);
          headersSent = true;
          fs.mkdirSync(downloadCacheDir, { recursive: true });
          tmpFile = `${cacheFile}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.part`;
          fileStream = fs.createWriteStream(tmpFile);
          fileStream.on("error", () => {});
          let total = 0;
          for await (const chunk of upstream.body) {
            total += chunk.length;
            if (total > limit) throw new Error("too_large");
            if (!fileStream.write(chunk)) await once(fileStream, "drain");
            await writeWithBackpressure(res, chunk);
          }
          if (declared > 0 && total !== declared) throw new Error("incomplete_upstream");
          await new Promise((resolve, reject) => fileStream.end((error) => (error ? reject(error) : resolve())));
          fileStream = null;
          fs.renameSync(tmpFile, cacheFile);
          tmpFile = "";
          settle.resolve(cacheFile);
          inflightDownloads.delete(cacheFile);
          res.end();
          return;
        } catch (error) {
          if (fileStream) fileStream.destroy();
          if (tmpFile) {
            try {
              fs.rmSync(tmpFile, { force: true });
            } catch {
              // Ignore cleanup errors for a partial cache file.
            }
          }
          inflightDownloads.delete(cacheFile);
          settle.reject(error);
          if (!headersSent) fail();
          else res.destroy();
          return;
        }
      }

      // Same-origin PDF stream for the in-browser PDF.js reader. Only a PDF URL
      // stored on a catalogue record is fetched; the full file is validated and
      // cached locally on first access so the whole document is transferred and
      // later Range requests are served from disk.
      if (resource === "pdf" && method === "GET" && rest.length === 1) {
        const item = getWorkByCode(db, rest[0]);
        if (!item) return sendJson(res, 404, { error: "not_found" });
        const candidates = [item.downloadUrl, item.sourceUrl, item.pdfUrl].filter((value) => typeof value === "string" && /^https?:\/\//i.test(value));
        const remote = candidates.find((value) => /\.pdf($|\?)/i.test(value)) ?? (item.provider === "OpenAlex" ? candidates[0] : undefined);
        if (!remote) return sendJson(res, 404, { error: "pdf_not_available" });
        const cacheFile = path.join(pdfCacheDir, `${crypto.createHash("sha1").update(rest[0]).digest("hex")}.pdf`);
        if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 1000) {
          sendLocalPdf(req, res, cacheFile);
          return;
        }
        if (inflightPdfs.has(cacheFile)) {
          try {
            await inflightPdfs.get(cacheFile);
            sendLocalPdf(req, res, cacheFile);
          } catch {
            sendJson(res, 502, { error: "pdf_unavailable" });
          }
          return;
        }
        let settle;
        const done = new Promise((resolve, reject) => {
          settle = { resolve, reject };
        });
        done.catch(() => {});
        inflightPdfs.set(cacheFile, done);
        let tmpFile = "";
        try {
          const upstream = await fetch(remote, {
            method: "GET",
            redirect: "follow",
            signal: AbortSignal.timeout(240000),
            headers: {
              "User-Agent": "OLSC-OpenLibrary/1.0 (https://olsc.org; hello@olsc.org)",
              "Accept-Encoding": "identity",
            },
          });
          const upstreamType = String(upstream.headers.get("content-type") || "");
          if (!upstream.ok || !upstream.body || /text\/html/i.test(upstreamType)) {
            if (upstream.body) await upstream.body.cancel().catch(() => {});
            throw new Error("upstream_rejected");
          }
          const buffer = Buffer.from(await upstream.arrayBuffer());
          if (buffer.length < 1000 || buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
            throw new Error("not_pdf");
          }
          if (buffer.length <= 80 * 1024 * 1024) {
            fs.mkdirSync(pdfCacheDir, { recursive: true });
            tmpFile = `${cacheFile}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.part`;
            fs.writeFileSync(tmpFile, buffer);
            fs.renameSync(tmpFile, cacheFile);
            tmpFile = "";
            settle.resolve(cacheFile);
            inflightPdfs.delete(cacheFile);
            sendLocalPdf(req, res, cacheFile);
            return;
          }
          inflightPdfs.delete(cacheFile);
          settle.reject(new Error("pdf_too_large_to_cache"));
          res.writeHead(200, {
            ...BASE_HEADERS,
            "Content-Type": "application/pdf",
            "Content-Length": buffer.length,
            "Accept-Ranges": "none",
            "Cache-Control": "public, max-age=3600",
          });
          res.end(buffer);
          return;
        } catch (error) {
          if (tmpFile) {
            try {
              fs.rmSync(tmpFile, { force: true });
            } catch {
              // Ignore cleanup errors for a partial cache file.
            }
          }
          inflightPdfs.delete(cacheFile);
          settle.reject(error);
          return sendJson(res, 502, { error: "pdf_unavailable" });
        }
      }

      if (resource === "collections" && method === "GET" && rest.length === 0) {
        return sendJson(res, 200, { collections: listCollections(db) });
      }
      if (resource === "collections" && method === "GET" && rest.length === 1) {
        const collection = getCollectionBySlug(db, rest[0]);
        if (!collection) return sendJson(res, 404, { error: "not_found" });
        return sendJson(res, 200, { collection });
      }

      if (resource === "vocab" && method === "GET") {
        return sendJson(res, 200, { vocabulary: listVocab(db, rest[0] ?? null) });
      }

      if (resource === "contributions" && method === "POST" && rest.length === 0) {
        if (!allowRate(req, "contribution", 30, 10 * 60 * 1000)) {
          return sendJson(res, 429, { error: "rate_limited" });
        }
        const body = await readJson(req);
        const errors = validateContribution(body);
        if (errors.length) return sendJson(res, 400, { error: "validation_failed", fields: errors });
        const user = getUser(req, db);
        const contributionId = id("sub");
        const reference = `OLSC·SUB·${crypto.randomInt(100000, 999999)}`;
        db.prepare(
          `INSERT INTO contributions (id, reference, type, title, creator, place, description, file_name, rights_choice, consent, user_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          contributionId,
          reference,
          String(body.type ?? "Buug ama qoraal").slice(0, 80),
          body.title.trim().slice(0, 300),
          String(body.creator ?? "").slice(0, 200),
          String(body.place ?? "").slice(0, 200),
          String(body.description ?? "").slice(0, 4000),
          String(body.fileName ?? "").slice(0, 255),
          String(body.rightsChoice ?? "").slice(0, 200),
          String(body.consent ?? "").slice(0, 200),
          user?.id ?? null,
        );
        addAudit(db, user?.id ?? "anonymous", "contribution.create", `contribution:${contributionId}`, { reference });
        return sendJson(res, 201, { id: contributionId, reference, state: "submitted" });
      }

      if (resource === "contributions" && rest.length === 2 && rest[1] === "file" && (method === "POST" || method === "PUT")) {
        const contribution = db.prepare("SELECT id, state, file_path FROM contributions WHERE id = ?").get(rest[0]);
        if (!contribution) return sendJson(res, 404, { error: "not_found" });
        if (!UPLOAD_OPEN_STATES.includes(contribution.state)) {
          return sendJson(res, 409, { error: "upload_closed", state: contribution.state });
        }
        if (!allowRate(req, "upload", 30, 10 * 60 * 1000)) return sendJson(res, 429, { error: "rate_limited" });
        const declared = Number(req.headers["content-length"] || 0);
        if (Number.isFinite(declared) && declared > maxUploadBytes) {
          return sendJson(res, 413, { error: "payload_too_large", maxBytes: maxUploadBytes });
        }
        const fileName = sanitiseFileName(url.searchParams.get("name") || "upload.bin");
        const mime = String(req.headers["content-type"] || "application/octet-stream").slice(0, 120);
        const contributionDir = path.join(uploadDir, contribution.id);
        fs.mkdirSync(contributionDir, { recursive: true });
        const finalPath = path.join(contributionDir, fileName);
        const tmpPath = `${finalPath}.part`;
        try {
          const { size, sha256 } = await receiveUpload(req, tmpPath, maxUploadBytes);
          if (size === 0) {
            fs.rmSync(tmpPath, { force: true });
            return sendJson(res, 400, { error: "empty_file" });
          }
          fs.renameSync(tmpPath, finalPath);
          db.prepare(
            `UPDATE contributions
             SET file_name = ?, file_path = ?, file_size = ?, file_sha256 = ?, file_mime = ?, updated_at = datetime('now')
             WHERE id = ?`,
          ).run(fileName, path.join(contribution.id, fileName), size, sha256, mime, contribution.id);
          if (contribution.file_path && contribution.file_path !== path.join(contribution.id, fileName)) {
            const previous = path.resolve(uploadDir, contribution.file_path);
            if (previous.startsWith(uploadDir + path.sep)) fs.rmSync(previous, { force: true });
          }
          addAudit(db, "contributor", "contribution.file.upload", `contribution:${contribution.id}`, { name: fileName, size, sha256 });
          return sendJson(res, 201, { file: { name: fileName, size, sha256, mime } });
        } catch (error) {
          if (error?.code === "payload_too_large") {
            return sendJson(res, 413, { error: "payload_too_large", maxBytes: maxUploadBytes });
          }
          throw error;
        }
      }

      if (resource === "contributions" && method === "GET" && rest.length === 2 && rest[1] === "file") {
        const user = getUser(req, db);
        if (!hasRole(user, ["cataloguer", "reviewer", "admin"])) return sendJson(res, 403, { error: "forbidden" });
        const row = db.prepare("SELECT id, file_name, file_path, file_size, file_mime FROM contributions WHERE id = ?").get(rest[0]);
        if (!row) return sendJson(res, 404, { error: "not_found" });
        if (!row.file_path) return sendJson(res, 404, { error: "file_not_found" });
        const storedPath = path.resolve(uploadDir, row.file_path);
        if (!storedPath.startsWith(uploadDir + path.sep) || !fs.existsSync(storedPath)) {
          return sendJson(res, 404, { error: "file_not_found" });
        }
        const stat = fs.statSync(storedPath);
        res.writeHead(200, {
          ...BASE_HEADERS,
          "Content-Type": "application/octet-stream",
          "Content-Length": stat.size,
          "Content-Disposition": `attachment; filename="upload${path.extname(row.file_name || "")}"; filename*=UTF-8''${encodeURIComponent(row.file_name || "upload.bin")}`,
          "Cache-Control": "private, no-store",
        });
        fs.createReadStream(storedPath).pipe(res);
        return;
      }

      // Sign-in is intentionally disabled until a real email/SMS OTP provider is
      // configured. Do not reintroduce a simulated or development code flow here.
      if (resource === "auth" && method === "POST" && rest.length === 1 && (rest[0] === "request-otp" || rest[0] === "verify")) {
        return sendJson(res, 503, { error: "auth_not_configured" });
      }

      if (resource === "me" && rest.length === 0 && method === "GET") {
        const user = getUser(req, db);
        if (!user) return sendJson(res, 401, { error: "unauthorized" });
        return sendJson(res, 200, { user });
      }

      if (resource === "me" && rest[0] === "saved" && method === "GET") {
        const user = getUser(req, db);
        if (!user) return sendJson(res, 401, { error: "unauthorized" });
        const codes = db.prepare("SELECT work_code AS code FROM saved_items WHERE user_id = ? ORDER BY created_at, work_code").all(user.id).map((row) => row.code);
        return sendJson(res, 200, { codes });
      }

      if (resource === "me" && rest[0] === "saved" && rest.length === 2 && (method === "PUT" || method === "DELETE")) {
        const user = getUser(req, db);
        if (!user) return sendJson(res, 401, { error: "unauthorized" });
        const code = rest[1];
        const work = getWorkByCode(db, code);
        if (!work) return sendJson(res, 404, { error: "not_found" });
        if (method === "PUT") {
          db.prepare("INSERT OR IGNORE INTO saved_items (user_id, work_code) VALUES (?, ?)").run(user.id, work.code);
        } else {
          db.prepare("DELETE FROM saved_items WHERE user_id = ? AND work_code = ?").run(user.id, work.code);
        }
        const codes = db.prepare("SELECT work_code AS code FROM saved_items WHERE user_id = ? ORDER BY created_at, work_code").all(user.id).map((row) => row.code);
        return sendJson(res, 200, { codes });
      }

      if (resource === "me" && rest[0] === "progress" && method === "GET") {
        const user = getUser(req, db);
        if (!user) return sendJson(res, 401, { error: "unauthorized" });
        const progress = db.prepare("SELECT work_code AS code, page FROM reading_progress WHERE user_id = ?").all(user.id);
        return sendJson(res, 200, { progress });
      }

      if (resource === "me" && rest[0] === "progress" && rest.length === 2 && method === "PUT") {
        const user = getUser(req, db);
        if (!user) return sendJson(res, 401, { error: "unauthorized" });
        const work = getWorkByCode(db, rest[1]);
        if (!work) return sendJson(res, 404, { error: "not_found" });
        const body = await readJson(req);
        const page = Number.isFinite(Number(body.page)) ? Math.max(0, Math.round(Number(body.page))) : 0;
        db.prepare(
          `INSERT INTO reading_progress (user_id, work_code, page, updated_at)
           VALUES (?, ?, ?, datetime('now'))
           ON CONFLICT(user_id, work_code) DO UPDATE SET page = excluded.page, updated_at = datetime('now')`,
        ).run(user.id, work.code, page);
        return sendJson(res, 200, { code: work.code, page });
      }

      if (resource === "me" && rest[0] === "contributions" && method === "GET") {
        const user = getUser(req, db);
        if (!user) return sendJson(res, 401, { error: "unauthorized" });
        const contributions = db
          .prepare(
            `SELECT id, reference, type, title, state, file_name, file_size, decision_notes, created_at, updated_at
             FROM contributions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
          )
          .all(user.id);
        return sendJson(res, 200, { contributions });
      }

      if (resource === "contributions" && method === "GET" && rest.length === 0) {
        const user = getUser(req, db);
        if (!hasRole(user, ["cataloguer", "reviewer", "admin"])) return sendJson(res, 403, { error: "forbidden" });
        const state = url.searchParams.get("state");
        const rows = state
          ? db.prepare("SELECT * FROM contributions WHERE state = ? ORDER BY created_at DESC").all(state)
          : db.prepare("SELECT * FROM contributions ORDER BY created_at DESC").all();
        return sendJson(res, 200, { contributions: rows });
      }

      if (resource === "contributions" && method === "PATCH" && rest.length === 1) {
        const user = getUser(req, db);
        if (!hasRole(user, ["reviewer", "admin"])) return sendJson(res, 403, { error: "forbidden" });
        const existing = db.prepare("SELECT id FROM contributions WHERE id = ?").get(rest[0]);
        if (!existing) return sendJson(res, 404, { error: "not_found" });
        const body = await readJson(req);
        if (!STATES.includes(body.state)) return sendJson(res, 400, { error: "invalid_state" });
        db.prepare(
          "UPDATE contributions SET state = ?, reviewer_id = ?, decision_notes = ?, updated_at = datetime('now') WHERE id = ?",
        ).run(body.state, user.id, String(body.notes ?? "").slice(0, 2000), rest[0]);
        addAudit(db, user.id, "contribution.moderate", `contribution:${rest[0]}`, { state: body.state });
        return sendJson(res, 200, { contribution: db.prepare("SELECT * FROM contributions WHERE id = ?").get(rest[0]) });
      }

      if (resource === "reports" && method === "GET" && rest.length === 0) {
        const user = getUser(req, db);
        if (!hasRole(user, ["reviewer", "admin"])) return sendJson(res, 403, { error: "forbidden" });
        const state = url.searchParams.get("state");
        const rows = state
          ? db.prepare("SELECT * FROM reports WHERE state = ? ORDER BY created_at DESC").all(state)
          : db.prepare("SELECT * FROM reports ORDER BY created_at DESC").all();
        return sendJson(res, 200, { reports: rows });
      }

      if (resource === "reports" && method === "PATCH" && rest.length === 1) {
        const user = getUser(req, db);
        if (!hasRole(user, ["reviewer", "admin"])) return sendJson(res, 403, { error: "forbidden" });
        const existing = db.prepare("SELECT id FROM reports WHERE id = ?").get(rest[0]);
        if (!existing) return sendJson(res, 404, { error: "not_found" });
        const body = await readJson(req);
        if (!["open", "in_review", "resolved", "dismissed"].includes(body.state)) {
          return sendJson(res, 400, { error: "invalid_state" });
        }
        db.prepare("UPDATE reports SET state = ?, updated_at = datetime('now') WHERE id = ?").run(body.state, rest[0]);
        addAudit(db, user.id, "report.update", `report:${rest[0]}`, { state: body.state });
        return sendJson(res, 200, { report: db.prepare("SELECT * FROM reports WHERE id = ?").get(rest[0]) });
      }

      if (resource === "audit" && method === "GET") {
        const user = getUser(req, db);
        if (!hasRole(user, ["admin"])) return sendJson(res, 403, { error: "forbidden" });
        const entries = db.prepare("SELECT * FROM audit_log ORDER BY id DESC LIMIT 100").all();
        return sendJson(res, 200, { entries });
      }

      sendJson(res, 404, { error: "not_found" });
    } catch (error) {
      if (error?.message === "invalid_json" || error?.message === "payload_too_large") {
        sendJson(res, error.message === "payload_too_large" ? 413 : 400, { error: error.message });
        return;
      }
      console.error("[olsc-api]", error);
      sendJson(res, 500, { error: "internal_error" });
    }
  });

  await new Promise((resolve) => server.listen(port, options.host ?? "127.0.0.1", resolve));
  fulltext.warm();
  const address = server.address();
  const actualPort = typeof address === "object" && address ? address.port : port;
  return { server, db, port: actualPort };
}

function serveStatic(pathname, req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "method_not_allowed" });
    return;
  }
  const safePath = normalizePath(pathname);
  let filePath = path.join(DIST, safePath === "/" ? "index.html" : safePath);
  if (!filePath.startsWith(DIST + path.sep) && filePath !== path.join(DIST, "index.html")) {
    sendJson(res, 403, { error: "forbidden" });
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const ext = path.extname(pathname);
    if (ext && ext !== ".html") {
      res.writeHead(404, { ...BASE_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    filePath = path.join(DIST, "index.html");
  }
  if (!fs.existsSync(filePath)) {
    sendJson(res, 404, { error: "dist_not_built", hint: "Run pnpm build first." });
    return;
  }
  const data = fs.readFileSync(filePath);
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const rel = path.relative(DIST, filePath).replace(/\\/g, "/");
  let body = data;
  let encoding = "";
  if (COMPRESSIBLE_EXT.has(ext) && data.length > 1024) {
    encoding = pickEncoding(req);
    if (encoding) {
      const cacheKey = `${filePath}:${stat.mtimeMs}:${encoding}`;
      const cached = compressionCache.get(cacheKey);
      if (cached) {
        body = cached;
      } else {
        body = compressBuffer(data, encoding);
        if (compressionCache.size > 80) compressionCache.clear();
        compressionCache.set(cacheKey, body);
      }
    }
  }
  const cacheControl =
    ext === ".html"
      ? "no-cache"
      : rel === "sw.js" || rel === "manifest.webmanifest" || rel === "font.html"
        ? "no-cache"
        : rel.startsWith("assets/")
          ? "public, max-age=31536000, immutable"
          : "public, max-age=86400";
  const headers = {
    ...BASE_HEADERS,
    "Content-Security-Policy": CSP,
    "Content-Type": CONTENT_TYPES[ext] || "application/octet-stream",
    "Content-Length": body.length,
    "Cache-Control": cacheControl,
  };
  if (encoding) {
    headers["Content-Encoding"] = encoding;
    headers.Vary = "Accept-Encoding";
  }
  res.writeHead(200, headers);
  res.end(req.method === "HEAD" ? undefined : body);
}

function normalizePath(pathname) {
  try {
    const decoded = decodeURIComponent(pathname);
    const normalized = path.posix.normalize(decoded).replace(/^(\.\.[/\\])+/, "");
    if (normalized.includes("..")) return "/index.html";
    return normalized.startsWith("/") ? normalized : `/${normalized}`;
  } catch {
    return "/index.html";
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { server, db, port } = await startServer();
  console.log(`OLSC API + static server running on http://127.0.0.1:${port}`);
  console.log(`Database: ${db.prepare("SELECT COUNT(*) AS count FROM works").get().count} works`);
  const shutdown = () => {
    server.close(() => {
      try {
        db.close();
      } catch {
        // Ignore close errors.
      }
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
