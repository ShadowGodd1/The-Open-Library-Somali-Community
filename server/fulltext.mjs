import fs from "node:fs";
import path from "node:path";

/** Case/diacritic-insensitive normaliser that preserves Somali, Latin and Arabic letters. */
export function normalizeFulltext(input) {
  return String(input ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .toLowerCase()
    .replace(/[’‘ʼ`ʿʾ']/g, "")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let index = 0;
  while ((index = haystack.indexOf(needle, index)) !== -1) {
    count += 1;
    index += needle.length;
  }
  return count;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSnippet(lines, tokens, phrase, maxLength = 260) {
  let best = -1;
  let bestScore = -1;
  for (let index = 0; index < lines.length; index += 1) {
    const { norm } = lines[index];
    if (!norm) continue;
    const hits = tokens.filter((token) => norm.includes(token)).length;
    if (hits === 0) continue;
    const score = hits * 10 + (phrase && norm.includes(phrase) ? 20 : 0) - index * 0.01;
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  }
  if (best < 0) return "";
  const line = lines[best].raw.trim();
  let snippet = line;
  if (snippet.length > maxLength) {
    let matchIndex = -1;
    for (const token of [phrase, ...tokens]) {
      if (!token) continue;
      const match = new RegExp(escapeRegExp(token), "i").exec(line);
      if (match && (matchIndex === -1 || match.index < matchIndex)) matchIndex = match.index;
    }
    if (matchIndex < 0) matchIndex = 0;
    const start = Math.max(0, matchIndex - Math.floor(maxLength * 0.35));
    const end = Math.min(line.length, start + maxLength);
    snippet = `${start > 0 ? "…" : ""}${line.slice(start, end).trim()}${end < line.length ? "…" : ""}`;
  }
  const previous = lines[best - 1]?.raw.trim();
  if (previous && snippet.length + previous.length < maxLength - 20) snippet = `${previous} ${snippet}`;
  const next = lines[best + 1]?.raw.trim();
  if (next && snippet.length + next.length < maxLength - 20) snippet = `${snippet} ${next}`;
  return snippet.replace(/\s+/g, " ").trim();
}

/**
 * Full-text page search across the mirrored OCR JSON files in public/archive/texts.
 * Files are indexed lazily on the first query and cached in memory.
 */
export function createFulltextSearch(textDir) {
  let docs = null;
  let loading = null;

  function load() {
    if (docs) return docs;
    if (!loading) {
      loading = (async () => {
        const indexed = [];
        if (fs.existsSync(textDir)) {
          const names = fs.readdirSync(textDir);
          for (let fileIndex = 0; fileIndex < names.length; fileIndex += 1) {
            const name = names[fileIndex];
            if (!name.toLowerCase().endsWith(".json")) continue;
            if (fileIndex > 0 && fileIndex % 40 === 0) {
              await new Promise((resolve) => setImmediate(resolve));
            }
            const code = name.slice(0, -5);
            try {
              const data = JSON.parse(fs.readFileSync(path.join(textDir, name), "utf8"));
              const pages = [];
              for (let index = 0; index < (data.pages?.length ?? 0); index += 1) {
                const entry = data.pages[index];
                if (!entry || !Array.isArray(entry.lines)) continue;
                const lines = entry.lines
                  .map((line) => String(line ?? ""))
                  .filter((line) => line.trim().length > 0)
                  .map((raw) => ({ raw, norm: normalizeFulltext(raw) }));
                const normText = lines.map((line) => line.norm).filter(Boolean).join(" ");
                if (!normText) continue;
                pages.push({ index, label: String(entry.label || `Bogga ${index + 1}`), lines, normText });
              }
              if (pages.length) indexed.push({ code, pages });
            } catch {
              // Skip a malformed or partially written text file.
            }
          }
        }
        docs = indexed;
        return docs;
      })().finally(() => {
        loading = null;
      });
    }
    return loading;
  }

  async function search(rawQuery, limit = 24) {
    const query = String(rawQuery ?? "").trim();
    const normalized = normalizeFulltext(query);
    const tokens = [...new Set(normalized.split(" ").filter((token) => token.length > 0))];
    if (tokens.length === 0) return { query, totalMatches: 0, totalItems: 0, results: [] };
    const indexed = await load();
    const hits = [];
    const matchedCodes = new Set();
    for (const doc of indexed) {
      for (const page of doc.pages) {
        if (!tokens.every((token) => page.normText.includes(token))) continue;
        matchedCodes.add(doc.code);
        const occurrences = tokens.reduce((sum, token) => sum + countOccurrences(page.normText, token), 0);
        const phraseBonus = tokens.length > 1 && page.normText.includes(normalized) ? 12 : 0;
        const score = occurrences + phraseBonus;
        hits.push({
          code: doc.code,
          page: page.index + 1,
          pageLabel: page.label,
          snippet: buildSnippet(page.lines, tokens, normalized),
          matches: occurrences,
          score,
        });
      }
    }
    hits.sort((a, b) => b.score - a.score || a.code.localeCompare(b.code) || a.page - b.page);
    return {
      query,
      totalMatches: hits.length,
      totalItems: matchedCodes.size,
      results: hits.slice(0, limit).map(({ score: _score, ...hit }) => hit),
    };
  }

  return { search, warm: () => void load(), normalize: normalizeFulltext };
}
