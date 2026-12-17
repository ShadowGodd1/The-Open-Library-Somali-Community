const CSV_COLUMNS = [
  "code",
  "title",
  "title_translation",
  "creators",
  "type",
  "date_created",
  "date_published",
  "place",
  "languages",
  "subjects",
  "rights_status",
  "license",
  "rights_holder",
  "access",
  "description",
  "provenance",
  "source",
  "identifiers",
  "url",
];

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function itemUrl(code) {
  return `https://olsc.org/item/${encodeURIComponent(code)}`;
}

export function worksToCsv(items) {
  const rows = items.map((item) => {
    const record = {
      code: item.code,
      title: item.title,
      title_translation: item.titleTranslation ?? "",
      creators: item.creators.map((creator) => creator.name).join("; "),
      type: item.typeName,
      date_created: item.dateCreated,
      date_published: item.datePublished ?? "",
      place: item.place,
      languages: item.languages.join("; "),
      subjects: item.subjects.join("; "),
      rights_status: item.rightsStatus,
      license: item.license ?? "",
      rights_holder: item.rightsHolder,
      access: item.access,
      description: item.description,
      provenance: item.provenance,
      source: item.source,
      identifiers: item.identifiers.map((identifier) => `${identifier.type}: ${identifier.value}`).join("; "),
      url: itemUrl(item.code),
    };
    return CSV_COLUMNS.map((column) => csvCell(record[column])).join(",");
  });
  return `\uFEFF${[CSV_COLUMNS.join(","), ...rows].join("\r\n")}\r\n`;
}

export function catalogueDump(db, items, collections, generatedAt = new Date().toISOString()) {
  const vocab = db
    .prepare("SELECT vocabulary, code, label_so AS labelSo, label_en AS labelEn FROM vocab ORDER BY rowid")
    .all();
  return {
    format: "olsc-catalogue-dump",
    version: "1.0",
    generatedAt,
    license: {
      metadata: "CC0-1.0",
      description: "Catalogue metadata is released under CC0 1.0. Item content keeps the rights stated on each record.",
      url: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    counts: {
      works: items.length,
      collections: collections.length,
      vocab: vocab.length,
    },
    vocab,
    collections: collections.map((collection) => ({
      slug: collection.slug,
      title: collection.title,
      description: collection.description,
      period: collection.period,
      languages: collection.languages,
      rights: collection.rights,
      featured: collection.featured,
      itemCodes: db
        .prepare("SELECT work_code AS code FROM collection_items WHERE collection_slug = ? ORDER BY position")
        .all(collection.slug)
        .map((entry) => entry.code),
    })),
    works: items,
  };
}

export function statsFor(db) {
  const count = (sql, ...params) => db.prepare(sql).get(...params).count;
  const group = (column) =>
    Object.fromEntries(db.prepare(`SELECT ${column} AS key, COUNT(*) AS count FROM works GROUP BY ${column} ORDER BY count DESC`).all().map((row) => [row.key, row.count]));
  const collections = db
    .prepare(
      `SELECT c.slug, c.title, COUNT(ci.work_code) AS itemCount
       FROM collections c LEFT JOIN collection_items ci ON ci.collection_slug = c.slug
       GROUP BY c.slug ORDER BY c.rowid`,
    )
    .all();
  const byLanguageCode = {};
  for (const row of db.prepare("SELECT language_codes AS codes FROM works").all()) {
    let codes = [];
    try {
      codes = JSON.parse(row.codes);
    } catch {
      codes = [];
    }
    for (const code of Array.isArray(codes) ? codes : []) {
      byLanguageCode[code] = (byLanguageCode[code] ?? 0) + 1;
    }
  }
  return {
    works: count("SELECT COUNT(*) AS count FROM works"),
    openWorks: count("SELECT COUNT(*) AS count FROM works WHERE access = 'open'"),
    collections: collections.length,
    collectionItems: collections.map((entry) => ({ slug: entry.slug, title: entry.title, itemCount: entry.itemCount })),
    byFilter: group("filter"),
    byCategory: group("category"),
    byLanguageCode,
    withText: count("SELECT COUNT(*) AS count FROM works WHERE pages IS NOT NULL OR transcript IS NOT NULL"),
    generatedAt: new Date().toISOString(),
  };
}
