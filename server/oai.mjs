import {
  getCollectionBySlug,
  getWorkByCode,
  listCollections,
  listWorks,
} from "./db.mjs";
import { itemUrl } from "./export.mjs";

const REPOSITORY_NAME = "Open Library of Somali Community (OLSC)";
const ADMIN_EMAIL = "hello@olsc.org";
const METADATA_PREFIX = "oai_dc";
const DATESTAMP = "2026-12-15T00:00:00Z";

export function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function identifierFor(code) {
  return `oai:olsc.org:${code}`;
}

function headerFor(item, includeSet = true) {
  const sets = includeSet
    ? `<setSpec>category:${escapeXml(item.category)}</setSpec>`
    : "";
  return `<header><identifier>${escapeXml(identifierFor(item.code))}</identifier><datestamp>${DATESTAMP}</datestamp>${sets}</header>`;
}

function recordFor(item) {
  const dc = [
    `<dc:title>${escapeXml(item.title)}</dc:title>`,
    item.titleTranslation ? `<dc:title>${escapeXml(item.titleTranslation)}</dc:title>` : "",
    ...item.creators.map((creator) => `<dc:creator>${escapeXml(creator.name)}</dc:creator>`),
    `<dc:date>${escapeXml(item.dateCreated)}</dc:date>`,
    `<dc:type>${escapeXml(item.typeName)}</dc:type>`,
    `<dc:identifier>${escapeXml(identifierFor(item.code))}</dc:identifier>`,
    `<dc:identifier>${escapeXml(itemUrl(item.code))}</dc:identifier>`,
    item.description ? `<dc:description>${escapeXml(item.description)}</dc:description>` : "",
    ...item.subjects.map((subject) => `<dc:subject>${escapeXml(subject)}</dc:subject>`),
    ...item.languages.map((language) => `<dc:language>${escapeXml(language)}</dc:language>`),
    `<dc:publisher>${escapeXml(REPOSITORY_NAME)}</dc:publisher>`,
    `<dc:rights>${escapeXml(`${item.rightsStatus}${item.license ? ` · ${item.license}` : ""}`)}</dc:rights>`,
    `<dc:source>${escapeXml(item.source || item.provenance || item.place)}</dc:source>`,
    ...(item.related ?? []).map((relation) => `<dc:relation>${escapeXml(`${relation.code} — ${relation.note}`)}</dc:relation>`),
  ].filter(Boolean);
  return `<record>${headerFor(item)}<metadata><oai_dc:dc xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/oai_dc/ http://www.openarchives.org/OAI/2.0/oai_dc.xsd">${dc.join("")}</oai_dc:dc></metadata></record>`;
}

function selectItems(db, set) {
  if (!set) return listWorks(db);
  if (set.startsWith("category:")) {
    const category = set.slice("category:".length);
    return listWorks(db).filter((item) => item.category === category);
  }
  if (set.startsWith("collection:")) {
    const collection = getCollectionBySlug(db, set.slice("collection:".length));
    return collection ? listWorks(db).filter((item) => collection.itemCodes.includes(item.code)) : [];
  }
  return [];
}

function envelope(verb, inner, extra = "") {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/ http://www.openarchives.org/OAI/2.0/OAI-PMH.xsd">',
    `<responseDate>${new Date().toISOString()}</responseDate>`,
    "<request>https://olsc.org/oai</request>",
    extra,
    `<${verb}>${inner}</${verb}>`,
    "</OAI-PMH>",
  ].join("");
}

function errorEnvelope(code, message) {
  return envelope("error", escapeXml(message), "").replace("<error>", `<error code="${code}">`);
}

/**
 * Minimal OAI-PMH 2.0 endpoint exposing Dublin Core records for every work.
 * Supports Identify, ListMetadataFormats, ListSets, ListIdentifiers, ListRecords and GetRecord.
 */
export function handleOai(searchParams, db) {
  const verb = searchParams.get("verb") || "";
  const set = searchParams.get("set") || "";
  const metadataPrefix = searchParams.get("metadataPrefix") || "";
  const identifier = searchParams.get("identifier") || "";

  if (!verb) return { status: 400, xml: errorEnvelope("badVerb", "Missing OAI-PMH verb.") };

  if (verb === "Identify") {
    return {
      status: 200,
      xml: envelope(
        "Identify",
        [
          `<repositoryName>${escapeXml(REPOSITORY_NAME)}</repositoryName>`,
          `<baseURL>https://olsc.org/oai</baseURL>`,
          `<protocolVersion>2.0</protocolVersion>`,
          `<adminEmail>${ADMIN_EMAIL}</adminEmail>`,
          `<earliestDatestamp>${DATESTAMP}</earliestDatestamp>`,
          "<deletedRecord>no</deletedRecord>",
          "<granularity>YYYY-MM-DDThh:mm:ssZ</granularity>",
        ].join(""),
      ),
    };
  }

  if (verb === "ListMetadataFormats") {
    return {
      status: 200,
      xml: envelope(
        "ListMetadataFormats",
        `<metadataFormat><metadataPrefix>${METADATA_PREFIX}</metadataPrefix><schema>http://www.openarchives.org/OAI/2.0/oai_dc.xsd</schema><metadataNamespace>http://www.openarchives.org/OAI/2.0/oai_dc/</metadataNamespace></metadataFormat>`,
      ),
    };
  }

  if (verb === "ListSets") {
    const sets = listCollections(db)
      .map((collection) => `<set><setSpec>collection:${escapeXml(collection.slug)}</setSpec><setName>${escapeXml(collection.title)}</setName></set>`)
      .join("");
    const categories = [...new Set(listWorks(db).map((item) => item.category))]
      .map((category) => `<set><setSpec>category:${escapeXml(category)}</setSpec><setName>${escapeXml(category)}</setName></set>`)
      .join("");
    return { status: 200, xml: envelope("ListSets", sets + categories) };
  }

  if (verb === "GetRecord") {
    if (!identifier.startsWith("oai:olsc.org:")) {
      return { status: 400, xml: errorEnvelope("idDoesNotExist", "Unknown identifier.") };
    }
    const item = getWorkByCode(db, identifier.slice("oai:olsc.org:".length));
    if (!item) return { status: 400, xml: errorEnvelope("idDoesNotExist", "Unknown identifier.") };
    if (metadataPrefix !== METADATA_PREFIX) {
      return { status: 400, xml: errorEnvelope("cannotDisseminateFormat", "Only oai_dc is supported.") };
    }
    return { status: 200, xml: envelope("GetRecord", recordFor(item)) };
  }

  if (verb === "ListIdentifiers" || verb === "ListRecords") {
    if (metadataPrefix !== METADATA_PREFIX) {
      return { status: 400, xml: errorEnvelope("cannotDisseminateFormat", "Only oai_dc is supported.") };
    }
    const items = selectItems(db, set);
    const inner = verb === "ListRecords" ? items.map(recordFor).join("") : items.map((item) => headerFor(item)).join("");
    return { status: 200, xml: envelope(verb, inner) };
  }

  return { status: 400, xml: errorEnvelope("badVerb", "Unsupported OAI-PMH verb.") };
}
