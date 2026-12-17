import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startServer } from "./index.mjs";

let srv;
let base;
let dbPath;
let uploadDir;
let firstItem;
let secondItem;
let firstCollection;

test.before(async () => {
  dbPath = path.join(os.tmpdir(), `olsc-api-test-${Date.now()}.db`);
  uploadDir = path.join(os.tmpdir(), `olsc-api-uploads-${Date.now()}`);
  srv = await startServer({ port: 0, dbPath, uploadDir, maxUploadMb: 1 });
  base = `http://127.0.0.1:${srv.port}`;
  const items = await (await fetch(`${base}/api/items?limit=2`)).json();
  firstItem = items.items[0];
  secondItem = items.items[1];
  const collections = await (await fetch(`${base}/api/collections`)).json();
  firstCollection = collections.collections[0];
});

test.after(() => {
  srv.server.close();
  srv.db.close();
  fs.rmSync(uploadDir, { recursive: true, force: true });
  for (const suffix of ["", "-wal", "-shm"]) {
    try {
      fs.rmSync(dbPath + suffix, { force: true });
    } catch {
      // Ignore cleanup errors.
    }
  }
  for (const dir of ["pdf-cache", "download-cache"]) {
    fs.rmSync(path.join(path.dirname(dbPath), dir), { recursive: true, force: true });
  }
});

async function jsonRequest(url, options = {}) {
  const response = await fetch(base + url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
  });
  const body = await response.json();
  return { status: response.status, body };
}

/** Seed a test user + bearer session directly; production sign-in is disabled until a real provider is configured. */
function createTestSession({ id, name, roles }) {
  srv.db
    .prepare("INSERT INTO users (id, identifier_hash, display_name, roles) VALUES (?, ?, ?, ?)")
    .run(id, `test-hash:${id}`, name, JSON.stringify(roles));
  const token = `test-token-${id}`;
  srv.db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 day'))").run(token, id);
  return { Authorization: `Bearer ${token}` };
}

test("health reports the harvested catalogue", async () => {
  const { status, body } = await jsonRequest("/api/health");
  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.ok(body.works >= 800, `expected a large real catalogue, got ${body.works}`);
});

test("Somali-aware search and item lookup", async () => {
  const search = await jsonRequest("/api/items?q=Somali");
  assert.equal(search.status, 200);
  assert.ok(search.body.items.length > 0);

  const code = encodeURIComponent(firstItem.code);
  const item = await jsonRequest(`/api/items/${code}`);
  assert.equal(item.status, 200);
  assert.equal(item.body.item.title, firstItem.title);
  assert.equal(item.body.item.access, "open");
  assert.ok(item.body.item.sourceUrl);

  const text = await jsonRequest(`/api/items/${code}/text`);
  assert.equal(text.status, 200);
  assert.ok(["ocr", "human", "catalogue"].includes(text.body.source));
});

test("full-text search finds words inside mirrored OCR pages", async () => {
  const hit = await jsonRequest("/api/search/text?q=hadraawi");
  assert.equal(hit.status, 200);
  assert.ok(hit.body.totalMatches >= 1, "expected at least one page mentioning Hadraawi");
  assert.ok(hit.body.totalItems >= 1);
  const first = hit.body.results[0];
  assert.ok(first.code);
  assert.ok(first.page >= 1);
  assert.ok(first.title);
  assert.match(first.snippet, /Hadraawi/i);

  const empty = await jsonRequest("/api/search/text?q=");
  assert.equal(empty.status, 200);
  assert.equal(empty.body.totalMatches, 0);
  assert.deepEqual(empty.body.results, []);

  const missing = await jsonRequest("/api/search/text?q=zzzznotarealword");
  assert.equal(missing.status, 200);
  assert.equal(missing.body.totalMatches, 0);
});

test("collections and vocabularies come from real records", async () => {
  const collections = await jsonRequest("/api/collections");
  assert.equal(collections.status, 200);
  assert.ok(collections.body.collections.length >= 6);
  assert.ok(collections.body.collections.some((collection) => collection.featured));

  const collection = await jsonRequest(`/api/collections/${encodeURIComponent(firstCollection.slug)}`);
  assert.equal(collection.status, 200);
  assert.ok(collection.body.collection.items.length >= 3);

  const vocab = await jsonRequest("/api/vocab/types");
  assert.equal(vocab.status, 200);
  assert.ok(vocab.body.vocabulary.length >= 5);
});

test("public stats and open catalogue dumps cover the full corpus", async () => {
  const stats = await jsonRequest("/api/stats");
  assert.equal(stats.status, 200);
  assert.ok(stats.body.works >= 800);
  assert.equal(stats.body.openWorks, stats.body.works);
  assert.ok(stats.body.collections >= 6);
  assert.ok(stats.body.byLanguageCode.so > 0);

  const dump = await jsonRequest("/api/dumps/catalogue.json");
  assert.equal(dump.status, 200);
  assert.equal(dump.body.format, "olsc-catalogue-dump");
  assert.equal(dump.body.license.metadata, "CC0-1.0");
  assert.equal(dump.body.works.length, stats.body.works);
  const featured = dump.body.collections.find((entry) => entry.featured);
  assert.ok(featured.itemCodes.length >= 3);

  const csvResponse = await fetch(`${base}/api/export/catalogue.csv`);
  assert.equal(csvResponse.status, 200);
  assert.match(csvResponse.headers.get("content-type"), /text\/csv/);
  const csv = await csvResponse.text();
  assert.match(csv, /code,title,title_translation/);
  assert.ok(csv.split("\r\n").length > stats.body.works);
});

test("one-click downloads deliver complete local originals with attachment headers", async () => {
  const textRow = srv.db.prepare("SELECT code FROM works WHERE pdf_url LIKE '/archive/pdfs/%' LIMIT 1").get();
  assert.ok(textRow, "expected a locally mirrored PDF in the catalogue");
  const pdfResponse = await fetch(`${base}/api/download/${encodeURIComponent(textRow.code)}`);
  assert.equal(pdfResponse.status, 200);
  assert.equal(pdfResponse.headers.get("content-type"), "application/pdf");
  assert.match(pdfResponse.headers.get("content-disposition"), /^attachment;/);
  const pdfBytes = Buffer.from(await pdfResponse.arrayBuffer());
  assert.ok(pdfBytes.length > 1000);
  assert.equal(pdfBytes.subarray(0, 5).toString("latin1"), "%PDF-");
  assert.equal(Number(pdfResponse.headers.get("content-length")), pdfBytes.length);

  const imageRow = srv.db.prepare("SELECT code FROM works WHERE image_url LIKE '/archive/images/%' LIMIT 1").get();
  assert.ok(imageRow, "expected a locally mirrored image in the catalogue");
  const imageResponse = await fetch(`${base}/api/download/${encodeURIComponent(imageRow.code)}`);
  assert.equal(imageResponse.status, 200);
  assert.match(imageResponse.headers.get("content-type"), /^image\//);
  assert.match(imageResponse.headers.get("content-disposition"), /^attachment;/);
  const imageBytes = Buffer.from(await imageResponse.arrayBuffer());
  assert.ok(imageBytes.length > 200);
  assert.equal(Number(imageResponse.headers.get("content-length")), imageBytes.length);
});

test("large responses use compression and safe cache headers", async () => {
  const htmlResponse = await fetch(`${base}/`, { headers: { "Accept-Encoding": "br" } });
  assert.equal(htmlResponse.status, 200);
  assert.equal(htmlResponse.headers.get("content-encoding"), "br");
  assert.equal(htmlResponse.headers.get("cache-control"), "no-cache");
  assert.match(htmlResponse.headers.get("content-security-policy"), /wasm-unsafe-eval/);
  const html = await htmlResponse.text();
  const scriptMatch = html.match(/assets\/index-[^"]+\.js/);
  assert.ok(scriptMatch, "expected a built main script in index.html");

  const jsResponse = await fetch(`${base}/${scriptMatch[0]}`, { headers: { "Accept-Encoding": "br" } });
  assert.equal(jsResponse.status, 200);
  assert.equal(jsResponse.headers.get("content-encoding"), "br");
  assert.match(jsResponse.headers.get("cache-control"), /immutable/);
  assert.match(jsResponse.headers.get("content-type"), /javascript/);

  const apiResponse = await fetch(`${base}/api/dumps/catalogue.json`, { headers: { "Accept-Encoding": "gzip" } });
  assert.equal(apiResponse.status, 200);
  assert.equal(apiResponse.headers.get("content-encoding"), "gzip");
  assert.ok((await apiResponse.json()).works.length >= 800);
});

test("OAI-PMH endpoint exposes Dublin Core records", async () => {
  const identify = await fetch(`${base}/oai?verb=Identify`);
  assert.equal(identify.status, 200);
  assert.match(identify.headers.get("content-type"), /application\/xml/);
  const identifyXml = await identify.text();
  assert.match(identifyXml, /<repositoryName>Open Library of Somali Community \(OLSC\)<\/repositoryName>/);

  const formats = await (await fetch(`${base}/api/oai?verb=ListMetadataFormats`)).text();
  assert.match(formats, /<metadataPrefix>oai_dc<\/metadataPrefix>/);

  const sets = await (await fetch(`${base}/oai?verb=ListSets`)).text();
  assert.ok(sets.includes(`<setSpec>collection:${firstCollection.slug}</setSpec>`));

  const records = await (await fetch(`${base}/oai?verb=ListRecords&metadataPrefix=oai_dc&set=collection:${encodeURIComponent(firstCollection.slug)}`)).text();
  assert.match(records, /<record>/);
  assert.match(records, /<dc:title>/);
  assert.match(records, /<dc:identifier>oai:olsc\.org:/);

  const record = await (await fetch(`${base}/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=${encodeURIComponent(`oai:olsc.org:${firstItem.code}`)}`)).text();
  assert.match(record, /<dc:title>/);
  assert.ok(record.includes("<dc:creator>"));

  const missing = await fetch(`${base}/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=oai:olsc.org:nope`);
  assert.match(await missing.text(), /<error code="idDoesNotExist">/);
});

test("simulated OTP sign-in is disabled until a real provider is configured", async () => {
  for (const identifier of ["admin@olsc.org", "reader@example.com"]) {
    const request = await jsonRequest("/api/auth/request-otp", {
      method: "POST",
      body: JSON.stringify({ identifier }),
    });
    assert.equal(request.status, 503);
    assert.equal(request.body.error, "auth_not_configured");
    assert.equal(request.body.devCode, undefined);
    assert.equal(request.body.ok, undefined);

    const verify = await jsonRequest("/api/auth/verify", {
      method: "POST",
      body: JSON.stringify({ identifier, code: "758884" }),
    });
    assert.equal(verify.status, 503);
    assert.equal(verify.body.error, "auth_not_configured");
    assert.equal(verify.body.token, undefined);
  }
  assert.equal(srv.db.prepare("SELECT COUNT(*) AS count FROM otp_codes").get().count, 0);
});

test("member account syncs saved items, reading progress and own contributions", async () => {
  const code = encodeURIComponent(secondItem.code);
  const unauthSaved = await jsonRequest("/api/me/saved");
  assert.equal(unauthSaved.status, 401);

  const auth = createTestSession({ id: "usr_member", name: "reader", roles: ["member"] });
  const me = await jsonRequest("/api/me", { headers: auth });
  assert.equal(me.status, 200);
  assert.deepEqual(me.body.user.roles, ["member"]);

  const initialSaved = await jsonRequest("/api/me/saved", { headers: auth });
  assert.deepEqual(initialSaved.body.codes, []);

  const saved = await jsonRequest(`/api/me/saved/${code}`, { method: "PUT", headers: auth });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.codes, [secondItem.code]);

  const unknownSaved = await jsonRequest("/api/me/saved/UNKNOWN", { method: "PUT", headers: auth });
  assert.equal(unknownSaved.status, 404);

  const removed = await jsonRequest(`/api/me/saved/${code}`, { method: "DELETE", headers: auth });
  assert.equal(removed.status, 200);
  assert.deepEqual(removed.body.codes, []);

  const progress = await jsonRequest(`/api/me/progress/${code}`, {
    method: "PUT",
    headers: auth,
    body: JSON.stringify({ page: 2 }),
  });
  assert.equal(progress.status, 200);
  assert.equal(progress.body.page, 2);
  const progressList = await jsonRequest("/api/me/progress", { headers: auth });
  assert.deepEqual(progressList.body.progress, [{ code: secondItem.code, page: 2 }]);

  const submitted = await jsonRequest("/api/contributions", {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ type: "Cod ama wareysi", title: "My family tape" }),
  });
  assert.equal(submitted.status, 201);
  const mine = await jsonRequest("/api/me/contributions", { headers: auth });
  assert.equal(mine.status, 200);
  assert.equal(mine.body.contributions.length, 1);
  assert.equal(mine.body.contributions[0].title, "My family tape");
  assert.equal(mine.body.contributions[0].state, "submitted");

  const staffOnly = await jsonRequest("/api/contributions", { headers: auth });
  assert.equal(staffOnly.status, 403);
});

test("contribution upload, report, staff moderation and audit", async () => {
  const created = await jsonRequest("/api/contributions", {
    method: "POST",
    body: JSON.stringify({ type: "Buug ama qoraal", title: "Cajalad tijaabo", creator: "Ayaan" }),
  });
  assert.equal(created.status, 201);
  assert.match(created.body.reference, /^OLSC·SUB·/);

  const invalid = await jsonRequest("/api/contributions", {
    method: "POST",
    body: JSON.stringify({ type: "Buug ama qoraal", title: "" }),
  });
  assert.equal(invalid.status, 400);

  const upload = await fetch(`${base}/api/contributions/${created.body.id}/file?name=${encodeURIComponent("cajalad.txt")}`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "hello OLSC",
  });
  assert.equal(upload.status, 201);
  const uploaded = await upload.json();
  assert.equal(uploaded.file.name, "cajalad.txt");
  assert.equal(uploaded.file.size, 10);
  assert.equal(uploaded.file.sha256.length, 64);

  const emptyUpload = await fetch(`${base}/api/contributions/${created.body.id}/file?name=empty.txt`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "",
  });
  assert.equal(emptyUpload.status, 400);

  const oversized = await fetch(`${base}/api/contributions/${created.body.id}/file?name=big.txt`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "x".repeat(1024 * 1024 + 32),
  });
  assert.equal(oversized.status, 413);

  const code = encodeURIComponent(firstItem.code);
  const report = await jsonRequest(`/api/items/${code}/report`, {
    method: "POST",
    body: JSON.stringify({ reason: "Macluumaad khaldan", note: "Test" }),
  });
  assert.equal(report.status, 201);

  const auth = createTestSession({
    id: "usr_staff",
    name: "staff",
    roles: ["admin", "reviewer", "cataloguer", "member"],
  });

  const list = await jsonRequest("/api/contributions", { headers: auth });
  assert.equal(list.status, 200);
  const listed = list.body.contributions.find((entry) => entry.id === created.body.id);
  assert.ok(listed);
  assert.equal(listed.file_name, "cajalad.txt");
  assert.equal(listed.file_size, 10);
  assert.equal(listed.file_sha256, uploaded.file.sha256);

  const forbiddenDownload = await fetch(`${base}/api/contributions/${created.body.id}/file`);
  assert.equal(forbiddenDownload.status, 403);
  const download = await fetch(`${base}/api/contributions/${created.body.id}/file`, { headers: auth });
  assert.equal(download.status, 200);
  assert.equal(download.headers.get("content-type"), "application/octet-stream");
  assert.equal(await download.text(), "hello OLSC");

  const moderated = await jsonRequest(`/api/contributions/${created.body.id}`, {
    method: "PATCH",
    headers: auth,
    body: JSON.stringify({ state: "approved", notes: "Ok" }),
  });
  assert.equal(moderated.status, 200);
  assert.equal(moderated.body.contribution.state, "approved");

  const closedUpload = await fetch(`${base}/api/contributions/${created.body.id}/file?name=late.txt`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "too late",
  });
  assert.equal(closedUpload.status, 409);

  const forbidden = await jsonRequest("/api/audit");
  assert.equal(forbidden.status, 403);

  const audit = await jsonRequest("/api/audit", { headers: auth });
  assert.equal(audit.status, 200);
  assert.ok(audit.body.entries.length >= 4);

  const missingPdf = await fetch(`${base}/api/pdf/UNKNOWN-CODE`);
  assert.equal(missingPdf.status, 404);

  const missingDownload = await fetch(`${base}/api/download/UNKNOWN-CODE`);
  assert.equal(missingDownload.status, 404);
});
