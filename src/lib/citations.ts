import type { CatalogueItem } from "../data/catalogue";
import { isArabicPrimary } from "./search";

export const citationStyles = ["APA", "MLA", "Chicago", "BibTeX", "RIS", "CSL-JSON"] as const;
export type CitationStyle = (typeof citationStyles)[number];

export function itemUrl(item: CatalogueItem): string {
  return `https://olsc.org/item/${encodeURIComponent(item.code)}`;
}

export function itemYear(item: CatalogueItem): string {
  const match = item.dateCreated.match(/\d{4}/);
  return match ? match[0] : item.dateCreated;
}

function firstCreator(item: CatalogueItem): string {
  return item.creators[0]?.name ?? "OLSC";
}

function creatorList(item: CatalogueItem): string {
  return item.creators.map((creator) => creator.name).join(", ") || "OLSC";
}

function itemKind(item: CatalogueItem): string {
  switch (item.filter) {
    case "Cod":
      return "audio recording";
    case "Sawir":
      return "visual work";
    case "Wargeys":
      return "newspaper issue";
    default:
      return "text";
  }
}

function risType(item: CatalogueItem): string {
  switch (item.filter) {
    case "Cod":
      return "SOUND";
    case "Sawir":
      return "ART";
    case "Wargeys":
      return "NEWS";
    default:
      return "BOOK";
  }
}

function cslType(item: CatalogueItem): string {
  switch (item.filter) {
    case "Cod":
      return "song";
    case "Sawir":
      return "graphic";
    case "Wargeys":
      return "article-newspaper";
    default:
      return "book";
  }
}

function bibtexType(item: CatalogueItem): string {
  switch (item.filter) {
    case "Cod":
      return "misc";
    case "Sawir":
      return "misc";
    case "Wargeys":
      return "article";
    default:
      return "book";
  }
}

function cleanBibtex(value: string): string {
  return value.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
}

export function buildCitation(item: CatalogueItem, style: CitationStyle): string {
  const year = itemYear(item);
  const primary = firstCreator(item);
  const url = itemUrl(item);
  const title = isArabicPrimary(item) ? item.title : item.title;

  switch (style) {
    case "APA":
      return `${primary}. (${year}). ${title} [${itemKind(item)}]. ${item.place}: Open Library of Somali Community. ${url}`;
    case "MLA":
      return `${primary}. “${title}.” ${item.place}, ${year}. Open Library of Somali Community, ${url}.`;
    case "Chicago":
      return `${primary}. ${title}. ${item.place}: Open Library of Somali Community, ${year}. ${url}.`;
    case "BibTeX":
      return [
        `@${bibtexType(item)}{olsc_${item.code.replace(/[^a-z0-9]/gi, "_").toLowerCase()},`,
        `  author = {${cleanBibtex(creatorList(item))}},`,
        `  title = {${cleanBibtex(item.title)}},`,
        `  year = {${year}},`,
        `  address = {${cleanBibtex(item.place)}},`,
        `  publisher = {Open Library of Somali Community},`,
        `  note = {${cleanBibtex(item.license ?? item.typeName)}. ${item.code}},`,
        `  url = {${url}}`,
        "}",
      ].join("\n");
    case "RIS":
      return [
        `TY  - ${risType(item)}`,
        ...item.creators.map((creator) => `AU  - ${creator.name}`),
        `TI  - ${item.title}`,
        `PY  - ${year}`,
        `CY  - ${item.place}`,
        "PB  - Open Library of Somali Community",
        `ID  - ${item.code}`,
        `KW  - ${(item.subjects ?? []).join("; ")}`,
        `UR  - ${url}`,
        `N1  - ${item.license ?? item.typeName}`,
        "ER  -",
      ].join("\n");
    case "CSL-JSON":
      return JSON.stringify(
        {
          id: item.id,
          type: cslType(item),
          title: item.title,
          author: item.creators.map((creator) => ({ literal: creator.name })),
          issued: { "date-parts": [[Number(year) || year]] },
          publisher: "Open Library of Somali Community",
          "publisher-place": item.place,
          language: item.languageCodes[0] ?? "so",
          URL: url,
          note: `${item.code}${item.license ? ` · ${item.license}` : ""}`,
        },
        null,
        2,
      );
  }
}

export function buildPlainTextRecord(item: CatalogueItem): string {
  const lines: string[] = [
    "OPEN LIBRARY OF SOMALI COMMUNITY (OLSC) — Maktabadda Furan ee Soomaaliyeed",
    "========================================",
    `${item.title}${item.titleTranslation ? ` / ${item.titleTranslation}` : ""}`,
    `${item.typeName} · ${item.code}`,
    "",
    `Creator(s): ${creatorList(item)}`,
    `Date: ${item.dateCreated}${item.datePublished && item.datePublished !== item.dateCreated ? ` (published ${item.datePublished})` : ""}`,
    `Place: ${item.place}`,
    `Languages: ${item.languages.join(", ")}`,
    `Scripts: ${(item.scripts ?? []).join(", ")}`,
    `Subjects: ${(item.subjects ?? []).join(", ")}`,
    "",
    "Description",
    item.description,
    "",
    `Rights: ${item.rightsStatus}${item.license ? ` · ${item.license}` : ""} (${item.rightsHolder ?? firstCreator(item)})`,
    `Provenance: ${item.provenance ?? ""}`,
    `Source: ${item.source ?? item.provider ?? ""}`,
    `Physical description: ${item.physical ?? ""}`,
    `Identifiers: ${(item.identifiers ?? []).map((identifier) => `${identifier.type}: ${identifier.value}`).join("; ")}`,
    "",
    `URL: ${itemUrl(item)}`,
    "",
  ];

  if (item.pages) {
    item.pages.forEach((page, index) => {
      lines.push(`--- Page ${index + 1} · ${page.label} ---`, "", ...page.lines, "");
    });
  }

  if (item.transcript) {
    lines.push("--- Transcript ---", "");
    item.transcript.forEach((cue) => {
      lines.push(`[${cue.time}] ${cue.speaker}: ${cue.text}`);
    });
    lines.push("");
  }

  lines.push("Record generated by Open Library of Somali Community (OLSC).");
  return lines.join("\n");
}
