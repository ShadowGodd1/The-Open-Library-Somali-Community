import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = fs.readFileSync(path.join(here, "schema.sql"), "utf8");

function ensureColumn(db, table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all().map((entry) => entry.name);
  if (!columns.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

/** Apply lightweight forward migrations for databases created by earlier builds. */
function migrate(db) {
  ensureColumn(db, "contributions", "file_path", "TEXT");
  ensureColumn(db, "contributions", "file_size", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "contributions", "file_sha256", "TEXT");
  ensureColumn(db, "contributions", "file_mime", "TEXT");
  ensureColumn(db, "works", "provider", "TEXT");
  ensureColumn(db, "works", "source_url", "TEXT");
  ensureColumn(db, "works", "download_url", "TEXT");
  ensureColumn(db, "works", "thumbnail_url", "TEXT");
  ensureColumn(db, "works", "text_url", "TEXT");
  ensureColumn(db, "works", "audio_url", "TEXT");
  ensureColumn(db, "works", "video_url", "TEXT");
  ensureColumn(db, "works", "pdf_url", "TEXT");
  ensureColumn(db, "works", "image_url", "TEXT");
}

export function openDatabase(dbPath) {
  const directory = path.dirname(dbPath);
  fs.mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  migrate(db);
  return db;
}

export function seedDatabase(db, { catalogue, collections }) {
  db.exec("BEGIN");
  try {
    for (const table of [
      "work_subjects",
      "work_agents",
      "subjects",
      "agents",
      "collection_items",
      "collections",
      "vocab",
      "works",
    ]) {
      db.exec(`DELETE FROM ${table}`);
    }

    const insertWork = db.prepare(`
      INSERT INTO works (
        id, code, category, filter, type, type_name, title, title_translation, date_created,
        date_published, place, languages, language_codes, scripts, subjects, genre, description,
        excerpt, rights_status, license, rights_holder, access, provenance, source, physical,
        identifiers, sensitivity, quality, history, pages, transcript, research_field,
        provider, source_url, download_url, thumbnail_url, text_url, audio_url, video_url, pdf_url, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertAgent = db.prepare("INSERT OR IGNORE INTO agents (name) VALUES (?)");
    const getAgent = db.prepare("SELECT id FROM agents WHERE name = ?");
    const insertWorkAgent = db.prepare("INSERT OR IGNORE INTO work_agents (work_id, agent_id, role) VALUES (?, ?, ?)");
    const insertSubject = db.prepare("INSERT OR IGNORE INTO subjects (label) VALUES (?)");
    const getSubject = db.prepare("SELECT id FROM subjects WHERE label = ?");
    const insertWorkSubject = db.prepare("INSERT OR IGNORE INTO work_subjects (work_id, subject_id) VALUES (?, ?)");

    for (const item of catalogue) {
      insertWork.run(
        item.id,
        item.code,
        item.category,
        item.filter,
        item.type,
        item.typeName,
        item.title,
        item.titleTranslation ?? null,
        item.dateCreated,
        item.datePublished ?? null,
        item.place,
        JSON.stringify(item.languages ?? []),
        JSON.stringify(item.languageCodes ?? []),
        JSON.stringify(item.scripts ?? []),
        JSON.stringify(item.subjects ?? []),
        item.genre ?? "",
        item.description ?? "",
        item.excerpt ?? "",
        item.rightsStatus ?? "open_license",
        item.license ?? null,
        item.rightsHolder ?? "",
        item.access ?? "open",
        item.provenance ?? "",
        item.source ?? "",
        item.physical ?? "",
        JSON.stringify(item.identifiers ?? []),
        item.sensitivity ?? "Ma jiro",
        JSON.stringify(item.quality ?? {}),
        JSON.stringify(item.history ?? []),
        item.pages ? JSON.stringify(item.pages) : null,
        item.transcript ? JSON.stringify(item.transcript) : null,
        item.researchField ?? null,
        item.provider ?? null,
        item.sourceUrl ?? null,
        item.downloadUrl ?? null,
        item.thumbnailUrl ?? null,
        item.textUrl ?? null,
        item.audioUrl ?? null,
        item.videoUrl ?? null,
        item.pdfUrl ?? null,
        item.imageUrl ?? null,
      );

      for (const creator of item.creators ?? []) {
        insertAgent.run(creator.name);
        const agentId = getAgent.get(creator.name).id;
        insertWorkAgent.run(item.id, agentId, creator.role ?? "Qoraa");
      }
      for (const subject of item.subjects ?? []) {
        insertSubject.run(subject);
        insertWorkSubject.run(item.id, getSubject.get(subject).id);
      }
    }

    const insertCollection = db.prepare(
      "INSERT INTO collections (slug, title, description, period, languages, rights, featured) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    const insertCollectionItem = db.prepare(
      "INSERT OR IGNORE INTO collection_items (collection_slug, work_code, position) VALUES (?, ?, ?)",
    );
    for (const collection of collections) {
      insertCollection.run(
        collection.slug,
        collection.title,
        collection.description ?? "",
        collection.period ?? "",
        collection.languages ?? "",
        collection.rights ?? "",
        collection.featured ? 1 : 0,
      );
      collection.itemCodes.forEach((code, index) => insertCollectionItem.run(collection.slug, code, index));
    }

    const insertVocab = db.prepare(
      "INSERT OR IGNORE INTO vocab (vocabulary, code, label_so, label_en) VALUES (?, ?, ?, ?)",
    );
    const vocab = {
      types: [
        ["book", "Buug", "Book"],
        ["poem", "Gabay", "Poem"],
        ["audio", "Cod", "Audio"],
        ["map", "Khariidad", "Map"],
        ["photo", "Sawir", "Photograph"],
        ["newspaper", "Wargeys", "Newspaper"],
        ["manuscript", "Qoraal gacmeed", "Manuscript"],
        ["research", "Qoraal cilmiyeed", "Research paper"],
      ],
      genres: [
        ["gabay", "Gabay", "Gabay poem"],
        ["geeraar", "Geeraar", "Geeraar poem"],
        ["buraanbur", "Buraanbur", "Buraanbur"],
        ["maahmaah", "Maahmaah", "Proverb"],
        ["hees", "Hees", "Song"],
        ["sheeko", "Sheeko", "Story"],
        ["taariikh", "Taariikh", "History"],
      ],
      rights: [
        ["public_domain", "Milkiweyn dadweyne", "Public domain"],
        ["open_license", "Ruqsad furan", "Open licence"],
        ["permission_granted", "Oggolaansho la helay", "Permission granted"],
        ["unknown", "Xuquuq lama hubin", "Rights unknown"],
      ],
      fields: [
        ["history", "Taariikh", "History"],
        ["language", "Af-Soomaali", "Somali language"],
        ["literature", "Suugaan", "Literature"],
        ["law", "Xeer", "Customary law"],
        ["health", "Caafimaad", "Health"],
        ["education", "Waxbarasho", "Education"],
        ["economy", "Dhaqaale", "Economy"],
      ],
    };
    for (const [vocabulary, entries] of Object.entries(vocab)) {
      for (const [code, labelSo, labelEn] of entries) insertVocab.run(vocabulary, code, labelSo, labelEn);
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function parseJson(value, fallback) {
  if (value == null) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

const WORK_COLUMNS = `
  id, code, category, filter, type, type_name AS typeName, title, title_translation AS titleTranslation,
  date_created AS dateCreated, date_published AS datePublished, place, languages, language_codes AS languageCodes,
  scripts, subjects, genre, description, excerpt, rights_status AS rightsStatus, license,
  rights_holder AS rightsHolder, access, provenance, source, physical, identifiers, sensitivity, quality,
  history, pages, transcript, research_field AS researchField,
  provider, source_url AS sourceUrl, download_url AS downloadUrl, thumbnail_url AS thumbnailUrl,
  text_url AS textUrl, audio_url AS audioUrl, video_url AS videoUrl,
  pdf_url AS pdfUrl, image_url AS imageUrl
`;

function rowToItem(db, row) {
  if (!row) return null;
  const creators = db
    .prepare(
      "SELECT a.name, wa.role FROM work_agents wa JOIN agents a ON a.id = wa.agent_id WHERE wa.work_id = ? ORDER BY wa.rowid",
    )
    .all(row.id)
    .map((entry) => ({ name: entry.name, role: entry.role }));
  return {
    ...row,
    languages: parseJson(row.languages, []),
    languageCodes: parseJson(row.languageCodes, []),
    scripts: parseJson(row.scripts, []),
    subjects: parseJson(row.subjects, []),
    identifiers: parseJson(row.identifiers, []),
    quality: parseJson(row.quality, {}),
    history: parseJson(row.history, []),
    pages: parseJson(row.pages, undefined),
    transcript: parseJson(row.transcript, undefined),
    creators,
  };
}

export function listWorks(db) {
  return db
    .prepare(`SELECT ${WORK_COLUMNS} FROM works ORDER BY rowid`)
    .all()
    .map((row) => rowToItem(db, row));
}

export function getWorkByCode(db, code) {
  const row = db.prepare(`SELECT ${WORK_COLUMNS} FROM works WHERE code = ?`).get(code);
  return rowToItem(db, row);
}

export function listCollections(db) {
  return db
    .prepare(
      `SELECT c.slug, c.title, c.description, c.period, c.languages, c.rights, c.featured,
        (SELECT COUNT(*) FROM collection_items ci WHERE ci.collection_slug = c.slug) AS itemCount
       FROM collections c ORDER BY c.rowid`,
    )
    .all()
    .map((row) => ({ ...row, featured: Boolean(row.featured) }));
}

export function getCollectionBySlug(db, slug) {
  const row = db
    .prepare("SELECT slug, title, description, period, languages, rights, featured FROM collections WHERE slug = ?")
    .get(slug);
  if (!row) return null;
  const itemCodes = db
    .prepare("SELECT work_code AS code FROM collection_items WHERE collection_slug = ? ORDER BY position")
    .all(slug)
    .map((entry) => entry.code);
  const items = itemCodes.map((code) => getWorkByCode(db, code)).filter(Boolean);
  return { ...row, featured: Boolean(row.featured), itemCodes, items };
}

export function listVocab(db, vocabulary) {
  if (vocabulary) {
    return db
      .prepare("SELECT code, label_so AS labelSo, label_en AS labelEn FROM vocab WHERE vocabulary = ? ORDER BY rowid")
      .all(vocabulary);
  }
  return db.prepare("SELECT vocabulary, code, label_so AS labelSo, label_en AS labelEn FROM vocab ORDER BY rowid").all();
}

export function addAudit(db, actor, action, entity, detail) {
  db.prepare("INSERT INTO audit_log (actor, action, entity, detail) VALUES (?, ?, ?, ?)").run(
    actor,
    action,
    entity,
    detail ? JSON.stringify(detail) : null,
  );
}
