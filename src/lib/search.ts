import type { CatalogueItem, CategoryKey, SearchFilter } from "../data/catalogue";

const stripDiacritics = (value: string) =>
  value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/**
 * Somali-aware search normalisation.
 * Handles orthographic variants (x/h, c/', dh/d, kh/x, q/k in loanwords),
 * doubled vowels, diacritics and light suffix matching.
 */
export function normalizeSomali(input: string): string {
  let value = stripDiacritics(input).toLowerCase();
  value = value.replace(/[’‘ʼ`ʿʾ'c]/g, "");
  value = value.replace(/dh/g, "d").replace(/kh/g, "h").replace(/x/g, "h").replace(/q/g, "k");
  value = value.replace(/([aeiou])\1+/g, "$1");
  value = value.replace(/[^a-z0-9\s]/g, " ");
  return value.replace(/\s+/g, " ").trim();
}

const SYNONYM_GROUPS: string[][] = [
  ["maxamed", "mohamed", "mohamud", "mohammed", "muxammad", "muhammad", "maxamad"],
  ["xasan", "hasan", "hassan", "hasaan"],
  ["xuseen", "hussein", "husein", "xussein"],
  ["cabdi", "abdi", "abdul", "abdulle"],
  ["faarax", "farah", "farax"],
  ["soomaaliya", "somalia", "somaliya", "soomaaliyeed", "somali"],
  ["muqdisho", "mogadishu", "muqdishu", "xamar"],
  ["hargeysa", "hargeisa"],
  ["burco", "burao"],
  ["xeer", "heer", "xer", "law"],
  ["gabay", "gabayo", "poem", "poetry"],
  ["taariikh", "taariikhda", "history"],
  ["suugaan", "suugaanta", "literature"],
  ["wargeys", "wargeyska", "newspaper"],
  ["sawir", "sawirro", "photo", "image"],
  ["cod", "codad", "audio", "recording"],
];

const SYNONYM_MAP: Record<string, string> = {};
for (const group of SYNONYM_GROUPS) {
  const key = normalizeSomali(group[0]);
  for (const variant of group) {
    const normalized = normalizeSomali(variant);
    if (normalized) SYNONYM_MAP[normalized] = key;
  }
}

function tokenize(input: string): string[] {
  const normalized = normalizeSomali(input);
  if (!normalized) return [];
  return normalized
    .split(" ")
    .filter(Boolean)
    .map((token) => SYNONYM_MAP[token] ?? token);
}

function tokenMatches(a: string, b: string): boolean {
  if (a === b) return true;
  const numeric = /^\d+$/;
  if (numeric.test(a) || numeric.test(b)) return false;
  if (a.length >= 4 && b.length >= 4) return a.startsWith(b) || b.startsWith(a);
  return false;
}

interface IndexedItem {
  item: CatalogueItem;
  title: string[];
  byline: string[];
  meta: string[];
  body: string[];
  all: string[];
  normalizedTitle: string;
  normalizedBody: string;
}

const indexCache = new WeakMap<CatalogueItem, IndexedItem>();

function getIndex(item: CatalogueItem): IndexedItem {
  const cached = indexCache.get(item);
  if (cached) return cached;

  const title = tokenize(item.title);
  const byline = tokenize(
    [
      ...item.creators.flatMap((creator) => [creator.name, ...(creator.variants ?? [])]),
      ...item.creators.map((creator) => creator.role),
    ].join(" "),
  );
  const meta = tokenize(
    [
      item.place,
      item.dateCreated,
      item.datePublished ?? "",
      (item.subjects ?? []).join(" "),
      item.genre ?? "",
      item.languages.join(" "),
      (item.scripts ?? []).join(" "),
      item.typeName,
      item.code,
      ...(item.identifiers ?? []).map((identifier) => identifier.value),
      item.category,
    ].join(" "),
  );
  const body = tokenize(
    [
      item.description,
      item.excerpt ?? "",
      item.provenance ?? "",
      ...(item.pages?.flatMap((page) => [page.label, ...page.lines]) ?? []),
      ...(item.transcript?.map((cue) => `${cue.speaker} ${cue.text}`) ?? []),
    ].join(" "),
  );

  const indexed: IndexedItem = {
    item,
    title,
    byline,
    meta,
    body,
    all: [...title, ...byline, ...meta, ...body],
    normalizedTitle: normalizeSomali(`${item.title} ${item.titleTranslation ?? ""}`),
    normalizedBody: normalizeSomali(`${item.description} ${item.excerpt ?? ""}`),
  };
  indexCache.set(item, indexed);
  return indexed;
}

export interface SearchParams {
  query: string;
  filter: SearchFilter;
  scopeCategory: CategoryKey | null;
  savedIds?: string[];
}

export function searchCatalogue(items: CatalogueItem[], params: SearchParams): CatalogueItem[] {
  let pool = items;

  if (params.savedIds) {
    pool = pool.filter((item) => params.savedIds?.includes(item.id));
  } else {
    if (params.scopeCategory) {
      pool = pool.filter((item) => item.category === params.scopeCategory);
    }
    if (params.filter !== "Dhammaan") {
      pool = pool.filter((item) => item.filter === params.filter);
    }
  }

  const queryTokens = tokenize(params.query);
  if (queryTokens.length === 0) return pool;

  const normalizedQuery = normalizeSomali(params.query);
  const scored: { item: CatalogueItem; score: number; order: number }[] = [];

  pool.forEach((item, order) => {
    const index = getIndex(item);
    let score = 0;
    let matched = true;

    for (const queryToken of queryTokens) {
      let best = 0;
      if (index.title.some((token) => tokenMatches(token, queryToken))) best = 4;
      else if (index.byline.some((token) => tokenMatches(token, queryToken))) best = 3;
      else if (index.meta.some((token) => tokenMatches(token, queryToken))) best = 2;
      else if (index.body.some((token) => tokenMatches(token, queryToken))) best = 1;

      if (best === 0) {
        matched = false;
        break;
      }
      score += best;
    }

    if (!matched) return;
    if (normalizedQuery && index.normalizedTitle.includes(normalizedQuery)) score += 5;
    else if (normalizedQuery && index.normalizedBody.includes(normalizedQuery)) score += 2;
    scored.push({ item, score, order });
  });

  return scored
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((entry) => entry.item);
}

export function isArabicPrimary(item: CatalogueItem): boolean {
  return item.languageCodes[0] === "ar";
}
