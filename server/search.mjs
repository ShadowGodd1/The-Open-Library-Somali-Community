const stripDiacritics = (value) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

export function normalizeSomali(input) {
  let value = stripDiacritics(String(input ?? "")).toLowerCase();
  value = value.replace(/[’‘ʼ`ʿʾ'c]/g, "");
  value = value.replace(/dh/g, "d").replace(/kh/g, "h").replace(/x/g, "h").replace(/q/g, "k");
  value = value.replace(/([aeiou])\1+/g, "$1");
  value = value.replace(/[^a-z0-9\s]/g, " ");
  return value.replace(/\s+/g, " ").trim();
}

const SYNONYM_GROUPS = [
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

const SYNONYM_MAP = {};
for (const group of SYNONYM_GROUPS) {
  const key = normalizeSomali(group[0]);
  for (const variant of group) {
    const normalized = normalizeSomali(variant);
    if (normalized) SYNONYM_MAP[normalized] = key;
  }
}

function tokenize(input) {
  const normalized = normalizeSomali(input);
  if (!normalized) return [];
  return normalized
    .split(" ")
    .filter(Boolean)
    .map((token) => SYNONYM_MAP[token] ?? token);
}

function tokenMatches(a, b) {
  if (a === b) return true;
  const numeric = /^\d+$/;
  if (numeric.test(a) || numeric.test(b)) return false;
  if (a.length >= 4 && b.length >= 4) return a.startsWith(b) || b.startsWith(a);
  return false;
}

export function itemSearchTokens(item) {
  const text = [
    item.title,
    item.titleTranslation ?? "",
    ...(item.creators ?? []).flatMap((creator) => [creator.name, ...(creator.variants ?? [])]),
    ...(item.creators ?? []).map((creator) => creator.role),
    item.description,
    item.excerpt,
    item.place,
    item.dateCreated,
    item.subjects?.join(" ") ?? "",
    item.genre,
    item.typeName,
    item.code,
    item.provenance,
    ...(item.pages ?? []).flatMap((page) => page.lines),
    ...(item.transcript ?? []).map((cue) => `${cue.speaker} ${cue.text}`),
  ].join(" ");
  return tokenize(text);
}

export function filterItems(items, { query = "", filter = "Dhammaan", category = null } = {}) {
  let pool = items;
  if (category) pool = pool.filter((item) => item.category === category);
  if (filter && filter !== "Dhammaan") pool = pool.filter((item) => item.filter === filter);
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return pool;

  const scored = [];
  pool.forEach((item, order) => {
    const tokens = itemSearchTokens(item);
    let score = 0;
    for (const queryToken of queryTokens) {
      if (!tokens.some((token) => tokenMatches(token, queryToken))) return;
      score += 1;
    }
    if (normalizeSomali(item.title).includes(normalizeSomali(query))) score += 5;
    scored.push({ item, score, order });
  });
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).map((entry) => entry.item);
}
