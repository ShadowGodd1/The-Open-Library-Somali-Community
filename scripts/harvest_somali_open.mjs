#!/usr/bin/env node
/**
 * Open Library of Somali Community (OLSC) — open Somali materials harvester
 *
 * Replaces the illustrative seed catalogue with real, openly licensed records from:
 *   1. Internet Archive  (texts, audio, video, images — explicit open licences only)
 *   2. Wikimedia Commons (freely licensed photographs, maps, artwork)
 *   3. OpenAlex          (open-access research articles about Somalia / Somali studies)
 *
 * Outputs:
 *   src/data/catalogue.ts        typed catalogue consumed by app + API
 *   src/data/collections.ts      collections built from real records
 *   public/archive/texts/*.json  full OCR / encyclopedic text for the reader
 *   public/archive/thumbs/*      local cover thumbnails
 *   public/archive/featured.*    local hero image for the featured collection
 *   public/archive/manifest.json provenance + counts
 *
 * Usage:
 *   node scripts/harvest_somali_open.mjs               full harvest
 *   node scripts/harvest_somali_open.mjs --resume      reuse existing IA/OpenAlex + Commons records and backfill missing Commons files
 *   node scripts/harvest_somali_open.mjs --no-thumbs   skip thumbnail downloads
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE_DIR = path.join(ROOT, "public", "archive");
const TEXT_DIR = path.join(ARCHIVE_DIR, "texts");
const THUMB_DIR = path.join(ARCHIVE_DIR, "thumbs");
const PDF_DIR = path.join(ARCHIVE_DIR, "pdfs");
const DATA_DIR = path.join(ROOT, "src", "data");
const PDF_MIRROR_MAX_BYTES = 3 * 1024 * 1024;
const DOWNLOAD_THUMBS = !process.argv.includes("--no-thumbs");
const RESUME = process.argv.includes("--resume");
const USER_AGENT = "OLSC-OpenLibrary-Harvester/1.0 (https://olsc.org; hello@olsc.org)";
const TODAY = new Date().toISOString().slice(0, 10);
const THUMB_INDEX_PATH = path.join(ARCHIVE_DIR, "thumbs-index.json");
let thumbIndex = {};
try {
  thumbIndex = JSON.parse(fs.readFileSync(THUMB_INDEX_PATH, "utf8"));
} catch {
  thumbIndex = {};
}

for (const dir of [ARCHIVE_DIR, TEXT_DIR, THUMB_DIR, PDF_DIR, DATA_DIR]) fs.mkdirSync(dir, { recursive: true });

const sha1 = (value) => crypto.createHash("sha1").update(String(value)).digest("hex");
const codeFor = (prefix, key) => `${prefix}·${sha1(key).slice(0, 6).toUpperCase()}`;
const uuidFor = (key) => {
  const h = sha1(key);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function decodeEntities(value) {
  return String(value ?? "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)));
}
function stripHtml(value) {
  return decodeEntities(
    String(value ?? "")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<\/p>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function cleanMojibake(value) {
  return String(value ?? "")
    .replace(/â€œ|â€|â€˜|â€™|Â«|Â»/g, (m) => ({ "â€œ": '"', "â€": '"', "â€˜": "'", "â€™": "'", "Â«": "«", "Â»": "»" })[m] ?? m)
    .replace(/Â·/g, "·")
    .replace(/â€”/g, "—")
    .replace(/â€“/g, "–")
    .replace(/â€™/g, "’")
    .trim();
}
function truncate(value, max) {
  const text = String(value ?? "").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).trim()}…`;
}
function cleanLine(value) {
  return cleanMojibake(stripHtml(value)).replace(/\s+/g, " ").trim();
}
function extractYear(value) {
  const match = String(value ?? "").match(/\b(1[5-9]\d{2}|20[0-2]\d)\b/);
  return match ? match[1] : "";
}
function firstName(value) {
  if (Array.isArray(value)) return cleanLine(value.filter(Boolean).slice(0, 2).join("; "));
  return cleanLine(value);
}

async function fetchWithRetry(url, options = {}, tries = 4) {
  let lastError;
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: { "User-Agent": USER_AGENT, ...(options.headers ?? {}) },
      });
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get("retry-after"));
        await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 15_000) : 700 * attempt);
        lastError = new Error(`HTTP ${response.status} for ${url}`);
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      await sleep(500 * attempt);
    }
  }
  throw lastError;
}
async function fetchJson(url, options, tries = 4) {
  const response = await fetchWithRetry(url, options, tries);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
}
async function pool(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

const LANG_MAP = {
  som: ["Af-Soomaali", "so"],
  somali: ["Af-Soomaali", "so"],
  "af-soomaali": ["Af-Soomaali", "so"],
  eng: ["Ingiriisi", "en"],
  english: ["Ingiriisi", "en"],
  ita: ["Talyaani", "it"],
  italian: ["Talyaani", "it"],
  ara: ["Carabi", "ar"],
  arabic: ["Carabi", "ar"],
  deu: ["Jarmal", "de"],
  ger: ["Jarmal", "de"],
  german: ["Jarmal", "de"],
  fra: ["Faransiis", "fr"],
  french: ["Faransiis", "fr"],
  swe: ["Iswidhish", "sv"],
  dut: ["Holandays", "nl"],
};
function languagePair(raw) {
  const key = String(raw ?? "").toLowerCase().split(/[;,]/)[0].trim();
  if (LANG_MAP[key]) return LANG_MAP[key];
  if (/somali|soomaali/i.test(key)) return LANG_MAP.som;
  if (/^en/.test(key) || /english/.test(key)) return LANG_MAP.eng;
  if (/^it/.test(key) || /italian/.test(key)) return LANG_MAP.ita;
  if (/^ar/.test(key) || /arabic/.test(key)) return LANG_MAP.ara;
  if (/^de/.test(key) || /german/.test(key)) return LANG_MAP.deu;
  return ["Ingiriisi", "en"];
}
function languagesFor(rawList) {
  const labels = [];
  const codes = [];
  for (const raw of rawList) {
    const [label, code] = languagePair(raw);
    if (!codes.includes(code)) {
      codes.push(code);
      labels.push(label);
    }
  }
  if (!codes.length) {
    return { languages: ["Ingiriisi"], languageCodes: ["en"] };
  }
  return { languages: labels, languageCodes: codes };
}
function placeFromText(text, fallback = "Soomaaliya") {
  const value = String(text ?? "").toLowerCase();
  if (/mogadishu|muqdisho|xamar/.test(value)) return "Muqdisho";
  if (/hargeisa|hargeysa/.test(value)) return "Hargeysa";
  if (/berbera|berbera/.test(value)) return "Berbera";
  if (/kismayo|kismaayo/.test(value)) return "Kismaayo";
  if (/bosaso|boosaaso/.test(value)) return "Boosaaso";
  if (/baidoa|baydhabo/.test(value)) return "Baydhabo";
  if (/garowe|garoowe/.test(value)) return "Garoowe";
  if (/somaliland/.test(value)) return "Somaliland";
  if (/puntland/.test(value)) return "Puntland";
  if (/seattle|minnesota|london|diaspora|united states|europe|qurbaha/.test(value)) return "Qurbaha";
  return fallback;
}
function emptyQuality(note) {
  return { scan: note, ocr: "—", completeness: "80%" };
}
function cleanTitle(raw) {
  return cleanLine(raw)
    .replace(/\.(pdf|djvu\.txt|jpg|jpeg|png|gif|svg|webm|ogv|mp4|mp3|ogg)$/i, "")
    .replace(/^File:/i, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function prettyBookTitle(fileName) {
  return cleanTitle(fileName)
    .replace(/_djvu$/i, "")
    .replace(/^sowiki-/i, "")
    .replace(/-\d{8}$/i, "")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/* ------------------------------------------------------------------ */
/* 1. Internet Archive                                                 */
/* ------------------------------------------------------------------ */

const IA_TEXT_ALLOWLIST = [
  { id: "QoraalkaAfSoomaaligaDib-u-eegis", subjects: ["Af-Soomaali", "Qoraal-hab", "Luqad"] },
  { id: "daba-huwan-mohamed-ibrahim-warsame", title: "Daba Huwan", creator: "Maxamed Ibraahim Warsame (Hadraawi)", subjects: ["Gabay", "Suugaan", "Soomaaliya"] },
  { id: "sheekosoomalibooks", split: true, subjects: ["Sheeko", "Suugaan", "Soomaaliya"] },
  { id: "hengheshii-la-iixidhay", title: "Hengeshii La Iixidhay", subjects: ["Sheeko", "Suugaan"] },
  { id: "5-bilood-hassan-kafi-abdi", title: "5 Biloood", subjects: ["Sheeko", "Suugaan"] },
  { id: "gabadhey-adan-kuu-hadyadeeyay-fuad-ismadhibe", title: "Gabadhey Adan Kuu Hadyadeeyay", subjects: ["Sheeko", "Suugaan"] },
  { id: "iftiinka-bari-taariikh-siyaasad-buuga-dhiirogelinta-soomaalida-cusub", title: "Iftiinka Bari: Taariikh & Siyaasad", subjects: ["Taariikh", "Siyaasad"] },
  { id: "the-power-of-somali-poetry-11", title: "The Power of Somali Poetry", subjects: ["Suugaan", "Gabay", "Soomaaliya"] },
  { id: "dhambaal-27-4-88-somali", title: "Dhambaal (27/4/88)", subjects: ["Wargeys", "Taariikh", "Soomaaliya"] },
  { id: "habraaca-heshiis-yada-dowladda-la-gasho-dalal-ama-shirkaddo-shisheeye", subjects: ["Xeer", "Siyaasad", "Soomaaliya"] },
  { id: "somali-lead-in-your-home-booklet-color-2020-508", candidates: ["booklet"], title: "Ka Badbaa di Qoyska Halista Leedhka", subjects: ["Caafimaad", "Deegaanka"] },
  { id: "SheekadiiMaganSuldaanGuuleedmagan-gaabocirca1790-1840", title: "Sheekadii Magan Suldaan Guuleed (Magan-Gaabo, c. 1790–1840)", creator: "Rashid Jama", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "sooyaalkii-iyo-maansadii-ugaas-cilmi-warfaa-cilmi-dheere", title: "Taariikhdii iyo Gabayadii Ugaas Cilmi Warfaa Cilmi Dheere", subjects: ["Taariikh", "Gabay", "Soomaaliya"] },
  { id: "SuldaanNuurAxnedAmaanAndTheSomaliDervishMovement", title: "Suldaan Nuur Axmed Amaan and the Somali Dervish Movement", creator: "Rashid Jama", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "IntelligenceHandbookForSpecialOperationsSomaliRepublic", title: "Intelligence Handbook for Special Operations: Somali Republic (1966)", creator: "Central Intelligence Agency", subjects: ["Taariikh", "Soomaaliya", "Xeer"] },
  { id: "UnitedStatesForcesSomalia", title: "United States Forces Somalia: After Action Report and Historical Overview", creator: "Center of Military History", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "ReviewoftheCircumstancesSurroundingtheRangerRaidonOctober341993inMogadishuSomalia", title: "Review of the Circumstances Surrounding the Ranger Raid on 3–4 October 1993 in Mogadishu", creator: "U.S. Department of Defense", subjects: ["Taariikh", "Muqdisho", "Soomaaliya"] },
  { id: "18369-srp-somalia", title: "Detailed Shelter Response Profile: Somalia — Local Building Cultures", subjects: ["Soomaaliya", "Qurxinta", "Deegaanka"] },
  { id: "enwiki-Somali_language-20200726.pdf", title: "Somali Language — Wikipedia", creator: "Wikipedia", subjects: ["Af-Soomaali", "Luqad"] },
  { id: "lion-hunting-in-somaliland", title: "Lion Hunting in Somaliland (1895)", creator: "C. J. Melliss", subjects: ["Taariikh", "Somaliland"] },
  { id: "philtrans08232280", title: "On Some Palaeolithic Implements Found in Somaliland (1896)", creator: "J. Evans", subjects: ["Taariikh", "Somaliland", "Qadiimiga"] },
  { id: "paper-doi-10_1038_056193a0", title: "Through Unknown African Countries: From Somaliland to Lake Lamu (1897)", creator: "J. W. Gregory", subjects: ["Taariikh", "Somaliland", "Safarka"] },
  { id: "paper-doi-10_1038_083391a0", title: "The Mammals of Somaliland (1910)", creator: "H. H. Johnston", subjects: ["Xayawaanka", "Somaliland"] },
  { id: "LItaliaELaSuaColoniaAfricana", title: "L'Italia e la Sua Colonia Africana (1891)", creator: "Leopoldo Franchetti", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "jagd-in-somaliland-1897-graf-josef-potocki", title: "Jagd in Somaliland (1897)", creator: "Graf Josef Potocki", subjects: ["Taariikh", "Somaliland"] },
  { id: "second-version-of-somali-ciivl-code", title: "Somali Civil Code — Second Version", creator: "Dr Osman Mohamed Ismail", subjects: ["Xeer", "Soomaaliya"] },
  { id: "somali-claims-to-northeast-kenya-voa-radio-script", title: "Somali Claims to Northeast Kenya — VOA Radio Script (1978)", creator: "Voice of America", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "kenya-and-the-horn-voa-radio-script", title: "Kenya and the Horn — VOA Radio Script (1978)", creator: "Voice of America", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "liberation-groups-the-search-for-legitimacy-voa-radio-script", title: "Liberation Groups: The Search for Legitimacy — VOA Radio Script (1978)", creator: "Voice of America", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "djibouti-backgrounder-voa-radio-script", title: "Djibouti Backgrounder — VOA Radio Script (1976)", creator: "Voice of America", subjects: ["Taariikh", "Soomaaliya"] },
  { id: "nsia-SOMALIA2012HumanRightsReportbyU.S.DepartmentofState46p1.5v5uj", title: "Somalia 2012 Human Rights Report", creator: "U.S. Department of State", subjects: ["Xuquuqda Aadanaha", "Soomaaliya"] },
];

const IA_AUDIO_ALLOWLIST = [
  { id: "Riyaadu-Saalixiin", title: "Riyaadu Saalixiin — Xadiith", creator: "Sheekh Shariif Cabdi Nuur", subjects: ["Khudbad", "Diin"] },
  { id: "SheikhAliHijrFromSomalia", title: "Sheekh Cali Hijr — Khudbad", creator: "Sheekh Cali Hijr", subjects: ["Khudbad", "Diin"] },
  { id: "Al-ArbaciinAnnawawiyahBySh.AxmedMaxamuudAxmedYare", title: "Al-Arbaciin Annawawiyah", creator: "Sheekh Axmed Maxamuud (Axmed Yare)", subjects: ["Khudbad", "Diin"] },
  { id: "KitaabuTawxiid", title: "Kitaabu Tawxiid", creator: "Sheekh Cabdullaahi Xasan Haashi (Barbaraawi)", subjects: ["Khudbad", "Diin"] },
  { id: "sh-axmed-baydhabo-abaajamrah", title: "Abaa Jamra", creator: "Sheekh Axmed Baydhabo", subjects: ["Khudbad", "Diin"] },
  { id: "arbaciinalnawawiafmaaysheekhaxmedbaydhabo", title: "Al-Arbaciin Alnawawi", creator: "Sheekh Axmed Baydhabo", subjects: ["Khudbad", "Diin"] },
  { id: "sh.Mustafax.Ismaaciil_Sh.CaliCambeIimaankaiyosiyaabaLagudhawro", title: "Iimaanka iyo Siyaabaha Lagu Dhawro", creator: "Sh. Mustafa X. Ismaaciil", subjects: ["Khudbad", "Diin"] },
  { id: "009-02", title: "Tafsiir Af-Somaali — Sheekh Cumar Faaruuq", creator: "Hassan Mowlid", subjects: ["Tafsiir", "Diin"] },
  { id: "Minhaajutaalibiin", title: "Minhaaj Al-Taalibiin", creator: "Banuushaashi", subjects: ["Khudbad", "Diin"] },
  { id: "salax-qasin", title: "Heeso", creator: "Elmakaniko", subjects: ["Hees", "Muusig", "Soomaaliya"] },
  { id: "AbidNorIftinAndMamaMalyunFINALMIX", title: "Abdi Nor Iftin and Mama Malyun — Interview", creator: "Michael Butler", subjects: ["Wareysi", "Qurbaha", "Soomaaliya"] },
  { id: "SomaliFundForEducationsafeBbcInterviewWithHodanGuledNovember162010", title: "BBC Interview with Hodan Guled", creator: "Somali Fund for Education (SAFE)", subjects: ["Wareysi", "Waxbarasho"] },
  { id: "registervote_somali", title: "Register to Vote — Somali", creator: "MultCo Global", subjects: ["Cod", "Qurbaha"] },
  { id: "tafsiirq", title: "Tafsiirka Quraanka Kariimka", creator: "Daarul Culuum", subjects: ["Tafsiir", "Diin"] },
  { id: "kashfu-shufaha", title: "Kashfu Shufaha", creator: "Maktabada Darul Dacwah", subjects: ["Khudbad", "Diin"] },
];

const IA_MOVIE_ALLOWLIST = [
  { id: "fomacsomalielders", title: "Somali Elders", creator: "FOMACS", subjects: ["Fiidiyow", "Waayeelka", "Soomaaliya"] },
  { id: "scm-63590-somaliindependencedaysomalitv", subjects: ["Fiidiyow", "Qurbaha", "Soomaaliya"] },
  { id: "scm-191526-townhallmeetingprofsamatarmns", subjects: ["Fiidiyow", "Qurbaha", "Waxbarasho"] },
  { id: "scm-83222-axkaantasoonkasomalitv", subjects: ["Fiidiyow", "Qurbaha", "Soomaaliya"] },
  { id: "scm-67626-somaliamericanautismsupportsom", subjects: ["Fiidiyow", "Caafimaad", "Qurbaha"] },
  { id: "scm-361566-somalitvofseattlesomalicommun", subjects: ["Fiidiyow", "Qurbaha", "Soomaaliya"] },
  { id: "scm-173810-hopeforsomaliasomtv", subjects: ["Fiidiyow", "Qurbaha", "Soomaaliya"] },
  { id: "scm-369652-somalihealthboardseattlewasom", subjects: ["Fiidiyow", "Caafimaad", "Qurbaha"] },
  { id: "scm-258402-somalialondon2013somtv-seattl", subjects: ["Fiidiyow", "Qurbaha", "Soomaaliya"] },
  { id: "HammiBeelLTeaserTrailer2017", title: "Hammi Beel — Teaser Trailer", subjects: ["Fiidiyow", "Filim", "Soomaaliya"] },
];

const IA_IMAGE_ALLOWLIST = [
  { id: "american-soldiers-in-mogadishu-1994", subjects: ["Muqdisho", "Taariikh", "Sawir"] },
  { id: "checkpoint-in-mogadishu-january-1994-1", title: "Checkpoint in Mogadishu (1994)", subjects: ["Muqdisho", "Taariikh"] },
  { id: "port-of-mogadishu", title: "Port of Mogadishu (1994)", subjects: ["Muqdisho", "Dekedda"] },
  { id: "day-laborer-in-mogadishu", title: "Day Laborer in Mogadishu (1994)", subjects: ["Muqdisho", "Bulshada"] },
  { id: "egyptian-soldiers-in-mogadishu", title: "Egyptian Soldiers in Mogadishu (1994)", subjects: ["Muqdisho", "Taariikh"] },
  { id: "operation-restore-hope-02-24-1994", title: "Operation Restore Hope (1994)", subjects: ["Muqdisho", "Taariikh"] },
  { id: "u.-s.-army-in-mogadishu", title: "U.S. Army in Mogadishu (1994)", subjects: ["Muqdisho", "Taariikh"] },
  { id: "american-soldiers-departing-mogadishu", title: "American Soldiers Departing Mogadishu (1994)", subjects: ["Muqdisho", "Taariikh"] },
  { id: "somalian-airlines", title: "Somalian Airlines Boeing 707 — Postcard (1979)", subjects: ["Diyaarad", "Soomaaliya"] },
  { id: "HAMMIBEEL", title: "Hammi Beel — Poster", subjects: ["Filim", "Farshaxan"] },
  { id: "opencontext-169-lesur-figure-3", title: "Laas Geel Rock Art — Figure", subjects: ["Laas Geel", "Qadiimiga", "Somaliland"] },
  { id: "rock-art-at-the-laas-geel-complex-in-somalia-endlos", title: "Rock Art at the Laas Geel Complex", subjects: ["Laas Geel", "Qadiimiga", "Somaliland"] },
  { id: "kcz5ga", title: "Oxfam Novib — Leefbaar Somalië Campaign Poster (2003)", subjects: ["Qurbaha", "Siyaasad"] },
];

function iaOpenLicense(licenseUrl) {
  const raw = String(licenseUrl ?? "").trim();
  const url = raw.replace(/^http:\/\//i, "https://");
  if (/creativecommons\.org\/publicdomain\/zero/i.test(url) || /publicdomain\/zero/i.test(url)) {
    return { rightsStatus: "public_domain", license: "CC0 1.0" };
  }
  if (/creativecommons\.org\/publicdomain\/mark/i.test(url) || /publicdomain\/mark/i.test(url)) {
    return { rightsStatus: "public_domain", license: "Public domain mark" };
  }
  if (/creativecommons\.org\/licenses\/publicdomain/i.test(url)) {
    return { rightsStatus: "public_domain", license: "Public domain" };
  }
  const cc = url.match(/creativecommons\.org\/licenses\/(by(?:-sa)?)\/(\d\.\d)/i);
  if (cc) {
    return { rightsStatus: "open_license", license: `CC ${cc[1].toUpperCase()} ${cc[2]}` };
  }
  return null;
}
function licenseUrlFor(license) {
  if (!license) return "";
  if (/^CC0/i.test(license)) return "https://creativecommons.org/publicdomain/zero/1.0/";
  if (/^Public domain mark/i.test(license)) return "https://creativecommons.org/publicdomain/mark/1.0/";
  if (/^Public domain/i.test(license)) return "https://creativecommons.org/publicdomain/mark/1.0/";
  const m = license.match(/^CC (BY(?:-SA)?) (\d\.\d)$/i);
  if (m) return `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/`;
  return "";
}
function filenameFromUrl(urlPath, fallbackExt = ".jpg") {
  try {
    const base = decodeURIComponent(urlPath.split("/").pop() || "");
    const match = base.match(/\.(jpe?g|png|webp|gif|svg)$/i);
    return match ? `.${match[1].toLowerCase().replace("jpeg", "jpg")}` : fallbackExt;
  } catch {
    return fallbackExt;
  }
}
async function downloadFile(url, dest, options = {}) {
  const response = await fetchWithRetry(url, options, 3);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buffer);
  return buffer;
}
let thumbNextSlot = 0;
async function downloadThumb(url, code, maxBytes = 400_000, options = {}) {
  if (thumbIndex[code]) return thumbIndex[code];
  if (!DOWNLOAD_THUMBS) return null;
  const ext = filenameFromUrl(new URL(url).pathname, ".jpg");
  const dest = path.join(THUMB_DIR, `${code}${ext}`);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
    thumbIndex[code] = `/archive/thumbs/${code}${ext}`;
    return thumbIndex[code];
  }
  try {
    if (options.throttleMs) {
      const now = Date.now();
      const wait = Math.max(0, thumbNextSlot - now);
      thumbNextSlot = Math.max(now, thumbNextSlot) + options.throttleMs;
      if (wait > 0) await sleep(wait);
    }
    const response = await fetchWithRetry(url.replace(/\?.*$/, ""), {}, options.tries ?? 2);
    if (!response.ok) return null;
    const type = response.headers.get("content-type") || "";
    if (!/^image\//i.test(type)) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 800 || buffer.length > maxBytes) return null;
    fs.writeFileSync(dest, buffer);
    thumbIndex[code] = `/archive/thumbs/${code}${ext}`;
    return thumbIndex[code];
  } catch {
    return null;
  }
}

function paginateText(raw, maxChars = 1900) {
  const cleaned = String(raw ?? "")
    .replace(/\r/g, "")
    .replace(/[\u0000-\u0008\u000b\u000e-\u001f]/g, " ");
  const rawPages = cleaned.split(/\f/).map((part) => part.trim()).filter(Boolean);
  const blocks = rawPages.length > 1 ? rawPages : [cleaned.trim()];
  const pages = [];
  const pushLines = (lines) => {
    const trimmed = lines.map((line) => line.replace(/[ \t]+/g, " ").trim());
    while (trimmed.length && !trimmed[0]) trimmed.shift();
    while (trimmed.length && !trimmed[trimmed.length - 1]) trimmed.pop();
    if (trimmed.length) pages.push({ label: `Bogga ${pages.length + 1}`, lines: trimmed });
  };
  for (const block of blocks) {
    const paragraphs = block.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
    let buffer = [];
    let length = 0;
    const flush = () => {
      if (!buffer.length) return;
      pushLines(buffer.flatMap((part) => part.split("\n")));
      buffer = [];
      length = 0;
    };
    for (const paragraph of paragraphs) {
      if (paragraph.length > maxChars * 1.7) {
        flush();
        let lineBuffer = [];
        let lineLength = 0;
        for (const line of paragraph.split("\n")) {
          if (lineLength + line.length > maxChars && lineBuffer.length) {
            pushLines(lineBuffer);
            lineBuffer = [];
            lineLength = 0;
          }
          lineBuffer.push(line);
          lineLength += line.length + 1;
        }
        if (lineBuffer.length) pushLines(lineBuffer);
        continue;
      }
      if (length + paragraph.length > maxChars && buffer.length) flush();
      buffer.push(paragraph);
      length += paragraph.length + 1;
    }
    flush();
  }
  return pages;
}

function textFromPages(pages) {
  return pages.flatMap((page) => page.lines).join(" ").replace(/\s+/g, " ").trim();
}

async function harvestInternetArchive() {
  console.log("→ Internet Archive: discovering Somali materials…");
  const iaFields = ["identifier", "title", "creator", "date", "year", "language", "licenseurl", "subject", "description", "mediatype", "downloads"];
  async function iaQuery(q, sort = "downloads desc", maxRows = 500) {
    const docs = [];
    for (let page = 1; docs.length < maxRows; page += 1) {
      const params = new URLSearchParams({ q, rows: "500", page: String(page), output: "json" });
      params.append("sort[]", sort);
      for (const field of iaFields) params.append("fl[]", field);
      const data = await fetchJson(`https://archive.org/advancedsearch.php?${params}`, {}, 3);
      const batch = data.response?.docs ?? [];
      docs.push(...batch);
      if (batch.length < 500 || docs.length >= (data.response?.numFound ?? 0)) break;
    }
    return docs.slice(0, maxRows);
  }

  const sowikiDocs = (await iaQuery("identifier:sowiki-* AND language:(Somali)", "identifier asc", 100)).filter(
    (doc) => /\.pdf$/i.test(doc.identifier) && !/database dump/i.test(String(doc.title ?? "")),
  );
  const uniqueSowiki = [...new Set(sowikiDocs.map((doc) => doc.identifier))];
  console.log(`  found ${uniqueSowiki.length} Somali Wikipedia article PDFs`);

  const historicalDocs = await iaQuery(
    'mediatype:texts AND date:[1800-01-01 TO 1929-12-31] AND (title:(Somali OR Somalia OR Somaliland OR Soomaali OR "Somali language") OR subject:(Somalia OR Somaliland OR Somali OR "Somali language"))',
    "downloads desc",
    600,
  );
  const blockedHistorical = /gospel|tract|navy|naval|nmrdc|lepidoptera|tarantula|sand snake|new species|new genus|first record|checklist|occurrence|parasite|taxonomy|jihad|mujahid|nashiid|anasheed|shabaab|nazi|hitler|trump|meme|wallpaper|porn|sex|casino|loan|dating|escort|crypto|betting|lottery/i;
  const historicalIds = new Set();
  const histSeen = new Set();
  const historicalJobs = [];
  for (const doc of historicalDocs) {
    const title = cleanTitle(doc.title ?? "");
    const haystack = `${title} ${cleanLine(doc.creator)} ${cleanLine(doc.description)}`;
    if (!title || blockedHistorical.test(haystack)) continue;
    const key = title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 56);
    if (histSeen.has(key)) continue;
    histSeen.add(key);
    historicalIds.add(doc.identifier);
    historicalJobs.push({ id: doc.identifier, kind: "text", historical: true, subjects: ["Taariikh", "Soomaaliya", "Qoraal qadiim ah"] });
    if (historicalJobs.length >= 90) break;
  }
  console.log(`  found ${historicalJobs.length} pre-1930 public-domain books`);

  // Additional openly licensed modern items not covered by the curated allowlists.
  const curatedIds = new Set([
    ...uniqueSowiki,
    ...historicalIds,
    ...IA_TEXT_ALLOWLIST.map((entry) => entry.id),
    ...IA_AUDIO_ALLOWLIST.map((entry) => entry.id),
    ...IA_MOVIE_ALLOWLIST.map((entry) => entry.id),
    ...IA_IMAGE_ALLOWLIST.map((entry) => entry.id),
  ]);
  const openDocs = await iaQuery(
    '(language:(som OR somali OR "Af-Soomaali") OR subject:(somali OR somalia OR somaliland) OR title:(somali OR somalia OR somaliland OR soomaaliya)) AND licenseurl:* AND mediatype:(texts OR audio OR movies)',
    "downloads desc",
    1300,
  );
  const blockedOpen = /free gospel|gospel tract|tract|anti[- ]|porn|sex|jihad|mujahid|nashiid|anasheed|shabaab|nazi|hitler|trump|meme|wallpaper|ai[- ]generated|sora ai|crypto|casino|loan|escort|dating|betting|lottery|navy|naval|nmrdc|medical news|lepidoptera|tarantula|sand snake|new species|new genus|first record|checklist|occurrence|parasite|taxonomy|terror|militant|suicide/i;
  const autoTexts = [];
  const autoAudio = [];
  const autoMovies = [];
  const autoIds = new Set();
  const somaliWord = /somali|somalia|somaliland|soomaali|muqdisho|mogadishu|hargeisa|hargeysa|af.soomaali|sheeko|gabay|hees|xeer|dhaqan|qaamuus|eray|xisaab|saynis|taariikh|luuqad|wargeys|buug|qoraal|dowlad|tafsiir|khudbad/i;
  for (const doc of openDocs) {
    if (curatedIds.has(doc.identifier) || autoIds.has(doc.identifier)) continue;
    const haystack = `${cleanTitle(doc.title ?? "")} ${cleanLine(doc.creator)} ${cleanLine(doc.description)}`.trim();
    if (!haystack || blockedOpen.test(haystack)) continue;
    const somaliLanguage = /^(som|somali|af-soomaali)$/i.test(String(doc.language ?? "").trim()) || /^som/i.test(String(doc.language ?? ""));
    if (doc.mediatype === "texts" && autoTexts.length < 28) {
      if (!somaliLanguage || !somaliWord.test(haystack)) continue;
      autoTexts.push({ id: doc.identifier, kind: "text", subjects: ["Soomaaliya", "Qoraal"] });
      autoIds.add(doc.identifier);
    } else if (doc.mediatype === "audio" && autoAudio.length < 22) {
      if (!somaliLanguage) continue;
      autoAudio.push({ id: doc.identifier, kind: "audio", subjects: ["Cod", "Soomaaliya"] });
      autoIds.add(doc.identifier);
    } else if (doc.mediatype === "movies" && autoMovies.length < 18) {
      if (!/somali|somalia|somalitv|somtv|somali tv/i.test(`${doc.title ?? ""} ${doc.creator ?? ""}`)) continue;
      autoMovies.push({ id: doc.identifier, kind: "movie", subjects: ["Fiidiyow", "Soomaaliya"] });
      autoIds.add(doc.identifier);
    }
  }
  console.log(`  extra open items: ${autoTexts.length} texts, ${autoAudio.length} audio, ${autoMovies.length} video`);

  const jobs = [
    ...uniqueSowiki.map((id) => ({ id, kind: "text", sowiki: true, subjects: ["Soomaaliya", "Wikipedia", "Aqoon"] })),
    ...IA_TEXT_ALLOWLIST.map((entry) => ({ ...entry, kind: "text" })),
    ...historicalJobs,
    ...autoTexts,
    ...IA_AUDIO_ALLOWLIST.map((entry) => ({ ...entry, kind: "audio" })),
    ...autoAudio,
    ...IA_MOVIE_ALLOWLIST.map((entry) => ({ ...entry, kind: "movie" })),
    ...autoMovies,
    ...IA_IMAGE_ALLOWLIST.map((entry) => ({ ...entry, kind: "image" })),
  ];

  const seenIds = new Set();
  const orderedJobs = jobs.filter((job) => {
    if (seenIds.has(job.id)) return false;
    seenIds.add(job.id);
    return true;
  });

  const built = [];
  const skipped = [];

  await pool(orderedJobs, 5, async (job) => {
    try {
      const meta = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(job.id)}`);
      const md = meta.metadata ?? {};
      let license = iaOpenLicense(md.licenseurl);
      if (!license && job.historical) {
        const publishedYear = Number(extractYear(md.date || md.year || md.publicdate || ""));
        if (publishedYear > 0 && publishedYear <= 1929) {
          license = { rightsStatus: "public_domain", license: "Public domain (published before 1930)" };
        }
      }
      if (!license) {
        skipped.push(`${job.id}: no explicit open licence (${md.licenseurl ?? "none"})`);
        return;
      }
      const files = meta.files ?? [];
      const creator = job.creator || firstName(md.creator || md.author) || (job.sowiki ? "Wikipedia Soomaali" : "Lama sheegin");
      const date = job.date || extractYear(md.date || md.year || md.publicdate) || "—";
      const basePlace = job.place || placeFromText([md.title, md.description, ...(job.subjects ?? [])].join(" "), job.sowiki ? "Soomaaliya" : "Soomaaliya");
      const sourceUrl = `https://archive.org/details/${job.id}`;
      const subjects = job.subjects ?? ["Soomaaliya", "Kaydka"];
      const rightsHolder = creator === "Lama sheegin" ? "Internet Archive contributor" : creator;

      if (job.kind === "text") {
        const txtFiles = files
          .filter((file) => /djvu\.txt$/i.test(file.name) && Number(file.size || 0) > 250 && Number(file.size || 0) < 2_500_000)
          .sort((a, b) => a.name.localeCompare(b.name));
        const candidates = txtFiles.filter((file) => {
          if (!job.candidates?.length) return true;
          const name = file.name.toLowerCase();
          return job.candidates.some((needle) => name.includes(needle));
        });
        const split = Boolean(job.split) && candidates.length > 1;
        const chosen = split ? candidates : candidates.slice(0, 1);
        if (!chosen.length) {
          skipped.push(`${job.id}: no DjVu text file`);
          return;
        }
        for (const txtFile of chosen) {
          const videoKey = `${job.id}::${txtFile.name}`;
          const code = codeFor("IA·TXT", videoKey);
          const txtUrl = `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(txtFile.name)}`;
          const response = await fetchWithRetry(txtUrl, {}, 3);
          if (!response.ok) {
            skipped.push(`${job.id}: text download failed`);
            continue;
          }
          const pages = paginateText(await response.text());
          if (!pages.length) {
            skipped.push(`${job.id}: empty OCR`);
            continue;
          }
          const fullText = textFromPages(pages);
          const stem = txtFile.name.replace(/_djvu\.txt$/i, "").replace(/_djvu$/i, "").replace(/\.txt$/i, "");
          const matchingPdf = files.find((file) => file.name.replace(/\.pdf$/i, "").toLowerCase() === stem.toLowerCase() && /\.pdf$/i.test(file.name));
          const derivedTitle = split
            ? prettyBookTitle(stem)
            : job.title || (job.sowiki ? prettyBookTitle(job.id) : cleanTitle(md.title || stem));
          let metaDescription = cleanLine(md.description);
          if (metaDescription.length < 24 || /^\d+(\s*(p|pp|pages?|bog))?\.?$/i.test(metaDescription)) metaDescription = "";
          const description = truncate(
            job.sowiki
              ? `Maqaal ka socda Wikipedia Soomaaliga: ${derivedTitle}.`
              : metaDescription || `${derivedTitle} — qoraal laga soo helay Internet Archive. ${truncate(fullText, 240)}`,
            job.sowiki ? 180 : 380,
          );
          const textPath = path.join(TEXT_DIR, `${code}.json`);
          fs.writeFileSync(textPath, JSON.stringify({ source: "Internet Archive OCR", sourceUrl, license: license.license, pages }));
          const thumb = await downloadThumb(`https://archive.org/services/img/${encodeURIComponent(job.id)}`, code);
          const pdfFile =
            matchingPdf ||
            files.find((file) => /\.pdf$/i.test(file.name) && !/_text\.pdf$/i.test(file.name)) ||
            files.find((file) => /\.pdf$/i.test(file.name));
          const pdfName = pdfFile?.name;
          let pdfUrl = null;
          if (pdfFile) {
            const pdfSize = Number(pdfFile.size || 0);
            if (pdfSize > 0 && pdfSize <= PDF_MIRROR_MAX_BYTES) {
              const pdfDest = path.join(PDF_DIR, `${code}.pdf`);
              if (!fs.existsSync(pdfDest) || fs.statSync(pdfDest).size !== pdfSize) {
                try {
                  const remotePdf = `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(pdfFile.name)}`;
                  const pdfBuffer = await downloadFile(remotePdf, pdfDest);
                  if (pdfBuffer.length === 0) fs.rmSync(pdfDest, { force: true });
                } catch {
                  // proxy fallback is used below
                }
              }
              if (fs.existsSync(pdfDest) && fs.statSync(pdfDest).size > 0) pdfUrl = `/archive/pdfs/${code}.pdf`;
            }
            if (!pdfUrl) pdfUrl = `/api/pdf/${encodeURIComponent(code)}`;
          }
          const { languages, languageCodes } = job.sowiki ? { languages: ["Af-Soomaali"], languageCodes: ["so"] } : languagesFor(Array.isArray(md.language) ? md.language : [md.language]);
          built.push({
            id: uuidFor(videoKey),
            code,
            category: "books",
            filter: "Qoraal",
            type: job.sowiki ? "MAQAAL" : "BUUG",
            typeName: job.sowiki ? "Maqaal" : "Buug",
            title: derivedTitle,
            creators: [{ name: split ? "Ururin Sheeko Soomaali" : creator, role: "Qoraa" }],
            dateCreated: date,
            place: basePlace,
            languages,
            languageCodes,
            scripts: ["Laatiin"],
            subjects,
            genre: job.sowiki ? "Maqaal-koob" : "Qoraal",
            description,
            excerpt: truncate(job.sowiki ? description : fullText || description, 160),
            rightsStatus: license.rightsStatus,
            license: license.license,
            rightsHolder,
            access: "open",
            provenance: `Internet Archive (${job.id}); ${license.license}.`,
            source: job.sowiki ? "Wikipedia Soomaali · Internet Archive" : "Internet Archive",
            physical: `${pages.length} bog · OCR`,
            identifiers: [{ type: "Internet Archive", value: job.id }],
            related: [],
            sensitivity: "Ma jiro",
            quality: { scan: job.sowiki ? "PDF" : "OCR", ocr: "Qoraal OCR", completeness: "85%" },
            history: [{ date: TODAY, actor: "OLSC", note: `Internet Archive · ${license.license}` }],
            textUrl: `/archive/texts/${code}.json`,
            ...(thumb ? { thumbnailUrl: thumb } : {}),
            provider: "Internet Archive",
            sourceUrl,
            ...(pdfUrl ? { pdfUrl } : {}),
            ...(pdfName ? { downloadUrl: `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(pdfName)}` } : {}),
          });
        }
        return;
      }

      if (job.kind === "audio") {
        const audioFile =
          files.find((file) => /\.mp3$/i.test(file.name) && Number(file.size || 0) > 20_000) ||
          files.find((file) => /\.ogg$/i.test(file.name) && Number(file.size || 0) > 20_000);
        if (!audioFile) {
          skipped.push(`${job.id}: no audio file`);
          return;
        }
        const code = codeFor("IA·COD", job.id);
        const title = job.title || cleanTitle(md.title) || "Cod";
        const metaDescription = cleanLine(md.description);
        const description = truncate(
          metaDescription.length >= 18 ? metaDescription : `${title} — cod laga soo helay Internet Archive.`,
          300,
        );
        const { languages, languageCodes } = languagesFor(Array.isArray(md.language) ? md.language : [md.language]);
        const thumb = await downloadThumb(`https://archive.org/services/img/${encodeURIComponent(job.id)}`, code);
        built.push({
          id: uuidFor(`audio:${job.id}`),
          code,
          category: "audio",
          filter: "Cod",
          type: "COD",
          typeName: "Cod",
          title,
          creators: [{ name: creator, role: "Cod-haye" }],
          dateCreated: date,
          place: basePlace,
          languages,
          languageCodes,
          scripts: ["Laatiin"],
          subjects,
          genre: subjects.includes("Hees") ? "Hees" : "Khudbad",
          description,
          excerpt: truncate(description, 150),
          rightsStatus: license.rightsStatus,
          license: license.license,
          rightsHolder,
          access: "open",
          provenance: `Internet Archive (${job.id}); ${license.license}.`,
          source: "Internet Archive",
          physical: audioFile.format || "Audio",
          identifiers: [{ type: "Internet Archive", value: job.id }],
          related: [],
          sensitivity: "Ma jiro",
          quality: { scan: "Cod", ocr: "—", completeness: "75%" },
          history: [{ date: TODAY, actor: "OLSC", note: `Internet Archive · ${license.license}` }],
          audioUrl: `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(audioFile.name)}`,
          ...(thumb ? { thumbnailUrl: thumb } : {}),
          provider: "Internet Archive",
          sourceUrl,
          downloadUrl: `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(audioFile.name)}`,
        });
        return;
      }

      if (job.kind === "movie") {
        const videoFile =
          files.find((file) => /\.mp4$/i.test(file.name) && Number(file.size || 0) > 50_000) ||
          files.find((file) => /\.(ogv|mpg|mpeg)$/i.test(file.name) && Number(file.size || 0) > 50_000);
        if (!videoFile) {
          skipped.push(`${job.id}: no video file`);
          return;
        }
        const code = codeFor("IA·FILM", job.id);
        const title = job.title || cleanTitle(md.title) || "Fiidiyow";
        const metaDescription = cleanLine(md.description);
        const description = truncate(
          metaDescription.length >= 18 ? metaDescription : `${title} — fiidiyow laga soo helay Internet Archive.`,
          300,
        );
        const { languages, languageCodes } = languagesFor(Array.isArray(md.language) ? md.language : [md.language]);
        const thumb = await downloadThumb(`https://archive.org/services/img/${encodeURIComponent(job.id)}`, code);
        built.push({
          id: uuidFor(`movie:${job.id}`),
          code,
          category: "audio",
          filter: "Cod",
          type: "FIIDIYOW",
          typeName: "Fiidiyow",
          title,
          creators: [{ name: creator, role: "Soo-saare" }],
          dateCreated: date,
          place: basePlace,
          languages,
          languageCodes,
          scripts: ["Laatiin"],
          subjects,
          genre: "Fiidiyow",
          description,
          excerpt: truncate(description, 150),
          rightsStatus: license.rightsStatus,
          license: license.license,
          rightsHolder,
          access: "open",
          provenance: `Internet Archive (${job.id}); ${license.license}.`,
          source: "Internet Archive",
          physical: videoFile.format || "Fiidiyow",
          identifiers: [{ type: "Internet Archive", value: job.id }],
          related: [],
          sensitivity: "Ma jiro",
          quality: { scan: "Fiidiyow", ocr: "—", completeness: "70%" },
          history: [{ date: TODAY, actor: "OLSC", note: `Internet Archive · ${license.license}` }],
          videoUrl: `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(videoFile.name)}`,
          ...(thumb ? { thumbnailUrl: thumb } : {}),
          provider: "Internet Archive",
          sourceUrl,
          downloadUrl: `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(videoFile.name)}`,
        });
        return;
      }

      if (job.kind === "image") {
        const code = codeFor("IA·SAWIR", job.id);
        const title = job.title || cleanTitle(md.title) || "Sawir";
        const metaDescription = cleanLine(md.description);
        const description = truncate(
          metaDescription.length >= 18 ? metaDescription : `${title} — sawir laga soo helay Internet Archive.`,
          280,
        );
        const { languages, languageCodes } = languagesFor(Array.isArray(md.language) ? md.language : [md.language]);
        const thumb = await downloadThumb(`https://archive.org/services/img/${encodeURIComponent(job.id)}`, code);
        const imageFile = files.find((file) => /\.(jpe?g|png)$/i.test(file.name) && Number(file.size || 0) > 10_000);
        built.push({
          id: uuidFor(`image:${job.id}`),
          code,
          category: "image",
          filter: "Sawir",
          type: "SAWIR",
          typeName: "Sawir",
          title,
          creators: [{ name: creator, role: "Sawirqaade" }],
          dateCreated: date,
          place: basePlace,
          languages,
          languageCodes,
          scripts: ["Laatiin"],
          subjects,
          genre: "Sawir",
          description,
          excerpt: truncate(description, 150),
          rightsStatus: license.rightsStatus,
          license: license.license,
          rightsHolder,
          access: "open",
          provenance: `Internet Archive (${job.id}); ${license.license}.`,
          source: "Internet Archive",
          physical: "Sawir",
          identifiers: [{ type: "Internet Archive", value: job.id }],
          related: [],
          sensitivity: "Ma jiro",
          quality: { scan: "Sawir", ocr: "—", completeness: "80%" },
          history: [{ date: TODAY, actor: "OLSC", note: `Internet Archive · ${license.license}` }],
          ...(thumb ? { thumbnailUrl: thumb } : {}),
          provider: "Internet Archive",
          sourceUrl,
          ...(imageFile ? { downloadUrl: `https://archive.org/download/${encodeURIComponent(job.id)}/${encodeURIComponent(imageFile.name)}` } : {}),
        });
      }
    } catch (error) {
      skipped.push(`${job.id}: ${error.message}`);
    }
  });

  console.log(`  Internet Archive: ${built.length} records built, ${skipped.length} skipped`);
  for (const line of skipped.slice(0, 12)) console.log(`    skipped ${line}`);
  return { items: built, skipped };
}

/* ------------------------------------------------------------------ */
/* 2. Wikimedia Commons                                                */
/* ------------------------------------------------------------------ */

const COMMONS_PLAN = [
  { cat: "Maps of Somalia", cap: 250, kind: "map" },
  { cat: "Maps of Somaliland", cap: 100, kind: "map" },
  { cat: "Somali-language books", cap: 15 },
  { cat: "Somali-language book covers", cap: 15 },
  { cat: "Somali-language charts", cap: 10 },
  { cat: "Somali-language SVG charts", cap: 10 },
  { cat: "Culture of Somalia", cap: 65 },
  { cat: "History of Somalia", cap: 75 },
  { cat: "Art of Somalia", cap: 30 },
  { cat: "Music of Somalia", cap: 15 },
  { cat: "Cuisine of Somalia", cap: 30 },
  { cat: "Architecture of Somalia", cap: 15 },
  { cat: "Somali language", cap: 20 },
  { cat: "Islam in Somalia", cap: 15 },
  { cat: "Somali clans", cap: 18 },
  { cat: "Somalis", cap: 130 },
  { cat: "People of Somalia", cap: 115 },
  { cat: "Somali women", cap: 150 },
  { cat: "Somali men", cap: 115 },
  { cat: "Somali children", cap: 25 },
  { cat: "Somali diaspora", cap: 15 },
  { cat: "Somali Bantu", cap: 5 },
  { cat: "Somali Region", cap: 30 },
  { cat: "British Somaliland", cap: 75 },
  { cat: "Somali Civil War", cap: 75 },
  { cat: "Somali Civil War (2009–present)", cap: 10 },
  { cat: "Somali National Army", cap: 110 },
  { cat: "Somali Police Force", cap: 65 },
  { cat: "Somali Youth League", cap: 10 },
  { cat: "Education in Somalia", cap: 30 },
  { cat: "Flags of Somalia", cap: 35 },
  { cat: "Somali Airlines", cap: 15 },
  { cat: "Nature of Somalia", cap: 20 },
  { cat: "Culture of Somaliland", cap: 20 },
  { cat: "History of Somaliland", cap: 25 },
  { cat: "Mogadishu", cap: 120 },
  { cat: "Hargeisa", cap: 75 },
  { cat: "Kismayo", cap: 75 },
  { cat: "Berbera", cap: 65 },
  { cat: "Bosaso", cap: 45 },
  { cat: "Baidoa", cap: 45 },
  { cat: "Garowe", cap: 50 },
];

const COMMONS_CATEGORY_PLACE = {
  Mogadishu: "Muqdisho",
  Hargeisa: "Hargeysa",
  Kismayo: "Kismaayo",
  Berbera: "Berbera",
  Bosaso: "Boosaaso",
  Baidoa: "Baydhabo",
  Garowe: "Garoowe",
  Somaliland: "Somaliland",
  Puntland: "Puntland",
  "Somali diaspora": "Qurbaha",
  "Somali Region": "Soomaali Galbeed",
};

function commonsLicense(shortName) {
  const name = cleanLine(shortName);
  if (!name) return null;
  if (/^CC0/i.test(name)) return { rightsStatus: "open_license", license: "CC0 1.0" };
  if (/^public domain/i.test(name) || /^PD/i.test(name) || /^PDM/i.test(name)) return { rightsStatus: "public_domain", license: "Public domain" };
  const cc = name.match(/^CC[ -]BY(?:[ -](SA))?[ ,]?v?(\d\.\d)/i);
  if (cc) return { rightsStatus: "open_license", license: `CC BY${cc[1] ? "-SA" : ""} ${cc[2]}` };
  const cc2 = name.match(/^CC[ -]BY(?:[ -](SA))?[ ,]?(\d\.\d)/i);
  if (cc2) return { rightsStatus: "open_license", license: `CC BY${cc2[1] ? "-SA" : ""} ${cc2[2]}` };
  if (/^CC BY/i.test(name) && !/NC|ND/i.test(name)) return { rightsStatus: "open_license", license: name.replace(/^CC BY[ -]?/i, "CC BY ") };
  return null;
}

async function commonsCategoryMembers(cat, cap) {
  const titles = [];
  let continuation = "";
  while (titles.length < cap) {
    const params = new URLSearchParams({
      action: "query",
      list: "categorymembers",
      cmtitle: `Category:${cat}`,
      cmtype: "file",
      cmlimit: "500",
      format: "json",
      origin: "*",
    });
    if (continuation) params.set("cmcontinue", continuation);
    const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`);
    const members = data.query?.categorymembers ?? [];
    titles.push(...members.map((entry) => entry.title));
    if (!data.continue?.cmcontinue || members.length === 0) break;
    continuation = data.continue.cmcontinue;
  }
  return [...new Set(titles)].slice(0, cap);
}

async function commonsImageInfo(titles) {
  const map = new Map();
  for (let offset = 0; offset < titles.length; offset += 40) {
    const batch = titles.slice(offset, offset + 40);
    const params = new URLSearchParams({
      action: "query",
      titles: batch.join("|"),
      prop: "imageinfo",
      iiprop: "url|extmetadata|size|mime",
      iiurlwidth: "640",
      format: "json",
      origin: "*",
    });
    const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`);
    for (const page of Object.values(data.query?.pages ?? {})) {
      if (page.imageinfo?.[0]) map.set(page.title, page.imageinfo[0]);
    }
    await sleep(120);
  }
  return map;
}

async function harvestCommons(existingBySource = new Map()) {
  console.log("→ Wikimedia Commons: reading category members…");
  const categoryFiles = await pool(COMMONS_PLAN, 4, async (plan) => {
    const titles = await commonsCategoryMembers(plan.cat, plan.cap);
    return titles.map((title) => ({ title, plan }));
  });
  const allEntries = categoryFiles.flat();
  const titleToPlans = new Map();
  for (const entry of allEntries) {
    if (!titleToPlans.has(entry.title)) titleToPlans.set(entry.title, []);
    if (!titleToPlans.get(entry.title).some((plan) => plan.cat === entry.plan.cat)) titleToPlans.get(entry.title).push(entry.plan);
  }
  const uniqueTitles = [...titleToPlans.keys()];
  console.log(`  ${uniqueTitles.length} unique files across ${COMMONS_PLAN.length} categories`);

  const infoMap = await commonsImageInfo(uniqueTitles);
  const excluded = /nazi|hitler|jihad|isis|al-shabaab|porn|nude|naked|sexual|gore|corpse|ai-generated|artificial intelligence generated/i;
  const matchedExisting = new Set();
  let skipped = 0;

  const records = (
    await pool(uniqueTitles, 4, async (title) => {
      const info = infoMap.get(title);
      if (!info) {
        skipped += 1;
        return null;
      }
      if (!/^image\//i.test(info.mime || "")) {
        skipped += 1;
        return null;
      }
      const existing = info.descriptionurl ? existingBySource.get(info.descriptionurl) : null;
      if (existing) {
        matchedExisting.add(info.descriptionurl);
        return existing;
      }
      const meta = info.extmetadata ?? {};
      const license = commonsLicense(meta.LicenseShortName?.value);
      if (!license) {
        skipped += 1;
        return null;
      }
      if ((info.width ?? 0) < 320 || (info.height ?? 0) < 240) {
        skipped += 1;
        return null;
      }
      const plans = titleToPlans.get(title) ?? [];
      const primaryPlan = plans[0];
      const description = cleanLine(meta.ImageDescription?.value);
      const artist = cleanLine(meta.Artist?.value) || "Warbixinada Wikimedia Commons";
      let rawTitle = cleanTitle(title);
      if (/^[a-z0-9]+(?:[-_][a-z0-9]+)+$/i.test(rawTitle) && !/[A-Z]/.test(rawTitle)) {
        rawTitle = rawTitle.replace(/[-_]+/g, " ").replace(/^./, (char) => char.toUpperCase());
      }
      if (excluded.test(`${title} ${description}`)) {
        skipped += 1;
        return null;
      }
      const code = codeFor("WC·IMG", title);
      const thumb = await downloadThumb(info.thumburl, code, 6_000_000, { tries: 5, throttleMs: 140 });
      if (!thumb) {
        skipped += 1;
        console.log(`    skipped (thumbnail unavailable): ${title}`);
        return null;
      }
      const mapLike = plans.some((plan) => plan.kind === "map") || /\b(map|khariidad|atlas|chart)\b/i.test(`${rawTitle} ${description}`);
      const titleFromDescription = truncate(description, 90);
      let displayTitle = rawTitle;
      if (displayTitle.length < 4 || /^(img|dsc|pxl|photo|image|scan|document|file|screenshot)[\s_-]*\d+/i.test(displayTitle)) {
        displayTitle = titleFromDescription || `${mapLike ? "Khariidad" : "Sawir"} — ${primaryPlan.cat}`;
      }
      displayTitle = truncate(displayTitle.replace(/\s+/g, " "), 120);
      const place =
        plans.map((plan) => COMMONS_CATEGORY_PLACE[plan.cat]).find(Boolean) ||
        placeFromText(`${title} ${description}`, "Soomaaliya");
      const date = extractYear(meta.DateTimeOriginal?.value || meta.DateTime?.value || meta.DateTimeMetadata?.value) || "—";
      const subjects = [];
      for (const plan of plans) {
        if (!subjects.includes(plan.cat)) subjects.push(plan.cat);
      }
      if (mapLike && !subjects.includes("Khariidad")) subjects.unshift("Khariidad");
      subjects.push("Soomaaliya");
      const usableDescription = description.length >= 12 && !/^(default|image|photo|test)$/i.test(description) ? description : "";
      const shortDescription = truncate(usableDescription || `${displayTitle} — ${primaryPlan.cat} (Wikimedia Commons).`, 280);
      return {
        id: uuidFor(`commons:${title}`),
        code,
        category: "image",
        filter: "Sawir",
        type: mapLike ? "KHARIIDAD" : "SAWIR",
        typeName: mapLike ? "Khariidad" : "Sawir",
        title: displayTitle,
        creators: [{ name: truncate(artist, 70), role: mapLike ? "Khariidad-sameeye" : "Sawirqaade" }],
        dateCreated: date,
        place,
        languages: ["Af-Soomaali", "Ingiriisi"],
        languageCodes: ["so", "en"],
        subjects: subjects.slice(0, 3),
        description: shortDescription,
        rightsStatus: license.rightsStatus,
        license: license.license,
        access: "open",
        thumbnailUrl: thumb,
        provider: "Wikimedia Commons",
        sourceUrl: info.descriptionurl,
        downloadUrl: info.url,
      };
    })
  ).filter(Boolean);

  // Keep existing Commons records that are no longer linked from the sampled
  // category pages so a resume never drops already-audited material.
  for (const [sourceUrl, existing] of existingBySource) {
    if (!matchedExisting.has(sourceUrl)) records.push(existing);
  }

  console.log(`  Wikimedia Commons: ${records.length} records built, ${skipped} skipped`);
  return { items: records, skipped };
}

/* ------------------------------------------------------------------ */
/* 3. OpenAlex open-access research                                    */
/* ------------------------------------------------------------------ */

const FIELD_BY_KEY = {
  history: "Taariikh",
  language: "Af-Soomaali",
  literature: "Suugaan",
  law: "Xeer",
  health: "Caafimaad",
  education: "Waxbarasho",
  economy: "Dhaqaale",
};

function classifyField(title, abstract) {
  const text = `${title} ${abstract}`.toLowerCase();
  if (/linguistic|language|orthograph|lexicon|dictionary|translat|syntax|phonolog|morpholog|dialect|sociolinguist/.test(text)) return "language";
  if (/poet|literature|novel|narrative|oral tradition|storytelling|folklore|gabay|maahmaah|literary/.test(text)) return "literature";
  if (/health|medical|medicine|disease|nutrition|vaccin|mental|maternal|child health|hiv|tubercul|malaria|cholera|covid|disabilit|clinic|hospital|mortality|stunting|wasting|healthcare|breastfeed|psychotic|khat|pregnan/.test(text)) return "health";
  if (/law|legal|rights|justice|customary|xeer|governance|constitution|policy|parliament|election|peace|conflict|security|migration|refugee|displace|state collapse|federalism/.test(text)) return "law";
  if (/educat|school|learn|teacher|curricul|universit|student|literacy|pedagog/.test(text)) return "education";
  if (/economic|economy|trade|finance|livelihood|employment|labour|labor|market|business|bank|tax|fiscal|investment|agricultur|livestock|fishing|remittance|poverty|food security|climate/.test(text)) return "economy";
  return "history";
}

function openAlexAbstract(inverted) {
  if (!inverted || typeof inverted !== "object") return "";
  const pairs = [];
  for (const [word, positions] of Object.entries(inverted)) {
    for (const position of positions) pairs.push([position, word]);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map((entry) => entry[1]).join(" ").replace(/\s+/g, " ").trim();
}
function openAlexLicenseName(raw) {
  const value = String(raw ?? "").toLowerCase();
  if (!value) return null;
  if (value === "cc0") return { rightsStatus: "open_license", license: "CC0 1.0" };
  if (value === "public-domain" || value === "pd") return { rightsStatus: "public_domain", license: "Public domain" };
  const match = value.match(/^cc-by(-sa)?$/);
  if (match) return { rightsStatus: "open_license", license: `CC BY${match[1] ? "-SA" : ""} 4.0` };
  return null;
}

async function harvestOpenAlex() {
  console.log("→ OpenAlex: fetching open-access Somali studies…");
  const filter =
    "title.search:somalia|somali|somaliland,is_oa:true,open_access.oa_status:gold|hybrid|diamond,primary_location.license:cc-by|cc-by-sa|cc0|public-domain";
  const select =
    "id,doi,title,publication_year,publication_date,authorships,primary_location,best_oa_location,open_access,cited_by_count,type,language,abstract_inverted_index";
  const queries = [
    { sort: "cited_by_count:desc", pages: 4, perPage: 50 },
    { sort: "publication_date:desc", pages: 3, perPage: 50 },
  ];
  const byId = new Map();
  for (const query of queries) {
    for (let page = 1; page <= query.pages; page += 1) {
      const params = new URLSearchParams({
        filter,
        sort: query.sort,
        "per-page": String(query.perPage),
        page: String(page),
        mailto: "hello@olsc.org",
        select,
      });
      const data = await fetchJson(`https://api.openalex.org/works?${params}`, {}, 3);
      for (const work of data.results ?? []) {
        if (work?.id && !byId.has(work.id)) byId.set(work.id, work);
      }
      await sleep(120);
    }
  }
  const records = [];
  let skipped = 0;
  for (const work of byId.values()) {
    const title = cleanLine(work.title);
    if (!title) {
      skipped += 1;
      continue;
    }
    if (!/somali|somalia|somaliland|horn of africa/i.test(title)) {
      skipped += 1;
      continue;
    }
    if (/global burden|global, regional|global cancer statistics|worldwide/i.test(title) && !/somalia|somali|somaliland/i.test(title)) {
      skipped += 1;
      continue;
    }
    const primary = work.primary_location ?? {};
    const best = work.best_oa_location ?? {};
    const license = openAlexLicenseName(primary.license || best.license);
    const pdfUrl = best.pdf_url || work.open_access?.oa_url || primary.pdf_url || primary.landing_page_url || "";
    if (!license || !pdfUrl) {
      skipped += 1;
      continue;
    }
    const abstract = openAlexAbstract(work.abstract_inverted_index);
    const fieldKey = classifyField(title, abstract);
    const field = FIELD_BY_KEY[fieldKey];
    const authors = (work.authorships ?? [])
      .map((authorship) => cleanLine(authorship.author?.display_name))
      .filter(Boolean)
      .slice(0, 4);
    const creator = authors[0] || "Lama sheegin";
    const year = String(work.publication_year || "—");
    const sourceName = cleanLine(primary.source?.display_name || best.source?.display_name) || "Open access";
    const doi = String(work.doi || "").replace(/^https?:\/\/doi\.org\//i, "");
    const langKnown = /^so$/i.test(work.language || "");
    const { languages, languageCodes } = langKnown ? { languages: ["Af-Soomaali"], languageCodes: ["so"] } : { languages: ["Ingiriisi"], languageCodes: ["en"] };
    const description = truncate(abstract || `${title} — qoraal cilmiyeed furan oo laga helay ${sourceName}.`, 420);
    const subjects = [field, "Cilmi-baaris", "Soomaaliya"];
    if (/somaliland/i.test(title)) subjects.push("Somaliland");
    const code = codeFor("OA·RS", work.id);
    records.push({
      id: uuidFor(`openalex:${work.id}`),
      code,
      category: "books",
      filter: "Qoraal",
      type: "QORAAL CILMIYEED",
      typeName: "Qoraal cilmiyeed",
      title: truncate(title, 220),
      creators: authors.length ? authors.map((name) => ({ name, role: "Qoraa" })) : [{ name: "Lama sheegin", role: "Qoraa" }],
      dateCreated: year,
      place: truncate(sourceName, 44),
      languages,
      languageCodes,
      scripts: ["Laatiin"],
      subjects,
      genre: "Daraasad cilmiyeed",
      description,
      excerpt: truncate(abstract || description, 160),
      rightsStatus: license.rightsStatus,
      license: license.license,
      rightsHolder: creator,
      access: "open",
      provenance: `OpenAlex; ${license.license}.`,
      source: sourceName,
      physical: `Open Access · ${work.type || "article"}`,
      identifiers: [
        ...(doi ? [{ type: "DOI", value: doi }] : []),
        { type: "OpenAlex", value: String(work.id).replace("https://openalex.org/", "") },
      ],
      related: [],
      sensitivity: "Ma jiro",
      quality: { scan: "Open Access", ocr: "Abstract", completeness: "85%" },
      history: [{ date: TODAY, actor: "OLSC", note: `OpenAlex · ${license.license}` }],
      provider: "OpenAlex",
      sourceUrl: doi ? `https://doi.org/${doi}` : String(work.id),
      downloadUrl: pdfUrl,
      researchField: field,
      citedByCount: work.cited_by_count ?? 0,
    });
  }
  console.log(`  OpenAlex: ${records.length} records built, ${skipped} skipped`);
  return { items: records, skipped };
}

/* ------------------------------------------------------------------ */
/* 4. Write generated TypeScript modules                               */
/* ------------------------------------------------------------------ */

function buildCollections(allItems) {
  const byCode = new Map(allItems.map((item) => [item.code, item]));
  const pick = (predicate, limit) => allItems.filter(predicate).slice(0, limit).map((item) => item.code);
  const maps = allItems.filter((item) => item.typeName === "Khariidad");
  const mugadishu = allItems.filter((item) => item.place === "Muqdisho" && item.filter === "Sawir");
  const somaliTexts = allItems.filter((item) => item.filter === "Qoraal" && item.languageCodes?.includes("so") && !item.researchField);
  const audio = allItems.filter((item) => item.filter === "Cod");
  const research = allItems.filter((item) => Boolean(item.researchField));
  const north = allItems.filter((item) => ["Somaliland", "Puntland", "Hargeysa", "Berbera", "Boosaaso", "Garoowe"].includes(item.place) && item.filter === "Sawir");

  const collections = [];
  const add = (collection) => {
    const codes = collection.itemCodes.filter((code) => byCode.has(code));
    if (codes.length >= 3) collections.push({ ...collection, itemCodes: codes });
  };

  const mapCodes = maps.slice(0, 40).map((item) => item.code);
  const featuredMap = maps.find((item) => item.thumbnailUrl);
  add({
    slug: "khariidadaha-soomaaliya",
    title: "Khariidadaha Soomaaliya",
    description:
      "Khariidado taariikhi ah iyo kuwa casri ah oo muujinaya Soomaaliya, gobolladeeda, magaalooyinkeeda iyo jasiiradaha — laga soo ururiyay Wikimedia Commons.",
    period: "1891—2026",
    languages: "SO · EN · IT · AR",
    rights: "Furan / ruqsad furan",
    itemCodes: mapCodes,
    featured: true,
    ...(featuredMap?.thumbnailUrl ? { imageUrl: featuredMap.thumbnailUrl } : {}),
  });
  add({
    slug: "sawirada-muqdisho",
    title: "Muqdisho: Sawirro",
    description:
      "Sawirro muujinaya Muqdisho — xeebta, suuqyada, dhismayaasha iyo nolosha maalinlaha ah — oo laga soo ururiyay Wikimedia Commons iyo Internet Archive.",
    period: "1890—2026",
    languages: "SO · EN · IT",
    rights: "Furan / ruqsad furan",
    itemCodes: mugadishu.slice(0, 36).map((item) => item.code),
  });
  add({
    slug: "qoraallada-soomaaliga",
    title: "Qoraallada Af-Soomaaliga",
    description:
      "Buugaag, maqaallo iyo qoraallo taariikhi ah oo af-Soomaali ku qoran — min Wikipedia Soomaaliga iyo Internet Archive, oo leh qoraal la akhriyi karo.",
    period: "1960—2026",
    languages: "SO",
    rights: "Furan / ruqsad furan",
    itemCodes: somaliTexts.slice(0, 44).map((item) => item.code),
  });
  add({
    slug: "codadka-soomaalida",
    title: "Codadka Soomaalida",
    description:
      "Khudbado, heeso, wareysiyo iyo fiidiyowyo laga soo ururiyay Internet Archive — dhammaan leh ruqsad furan ama milkiweyn dadweyne.",
    period: "1976—2026",
    languages: "SO · EN",
    rights: "Furan / ruqsad furan",
    itemCodes: audio.slice(0, 40).map((item) => item.code),
  });
  add({
    slug: "cilmi-baarista-soomaaliya",
    title: "Cilmi-baarista Soomaaliya",
    description:
      "Qoraallo cilmiyeed oo Open Access ah oo ku saabsan Soomaaliya iyo Soomaalida — taariikh, af, suugaan, xeer, caafimaad, waxbarasho iyo dhaqaale.",
    period: "1990—2026",
    languages: "EN · SO",
    rights: "Open Access / CC",
    itemCodes: research.slice(0, 44).map((item) => item.code),
  });
  add({
    slug: "somaliland-iyo-puntland",
    title: "Somaliland iyo Puntland",
    description:
      "Sawirro iyo khariidado muujinaya Hargeysa, Berbera, Boosaaso, Garoowe iyo gobolka — laga soo ururiyay Wikimedia Commons.",
    period: "1885—2026",
    languages: "SO · EN",
    rights: "Furan / ruqsad furan",
    itemCodes: north.slice(0, 36).map((item) => item.code),
  });
  return collections;
}

function writeCatalogue(items, featuredAudioCode) {
  const header = `// AUTO-GENERATED by scripts/harvest_somali_open.mjs — do not edit by hand.
// Real records from Internet Archive, Wikimedia Commons and OpenAlex. Run the harvester to refresh.

export type CategoryKey = "books" | "poetry" | "audio" | "image" | "periodical";

export type SearchFilter = "Dhammaan" | "Qoraal" | "Cod" | "Sawir" | "Wargeys";

export type AccessLevel = "open" | "read_only" | "registered" | "on_request";

export type RightsStatus =
  | "public_domain"
  | "open_license"
  | "permission_granted"
  | "unknown";

export interface Category {
  key: CategoryKey;
  number: string;
  label: string;
  count: string;
  description: string;
  filter: Exclude<SearchFilter, "Dhammaan">;
}

export interface Creator {
  name: string;
  role: string;
  variants?: string[];
}

export interface ReaderPage {
  label: string;
  lines: string[];
}

export interface TranscriptCue {
  time: string;
  seconds: number;
  speaker: string;
  text: string;
}

export interface HistoryEntry {
  date: string;
  actor: string;
  note: string;
}

export interface CatalogueItem {
  id: string;
  code: string;
  category: CategoryKey;
  filter: Exclude<SearchFilter, "Dhammaan">;
  type: string;
  typeName: string;
  title: string;
  titleTranslation?: string;
  creators: Creator[];
  dateCreated: string;
  datePublished?: string;
  place: string;
  languages: string[];
  languageCodes: string[];
  scripts?: string[];
  subjects?: string[];
  genre?: string;
  description: string;
  excerpt?: string;
  rightsStatus: RightsStatus;
  license?: string;
  rightsHolder?: string;
  access: AccessLevel;
  provenance?: string;
  source?: string;
  physical?: string;
  identifiers?: { type: string; value: string }[];
  related?: { code: string; note: string }[];
  sensitivity?: string;
  quality?: { scan: string; ocr: string; completeness: string };
  history?: HistoryEntry[];
  pages?: ReaderPage[];
  transcript?: TranscriptCue[];
  researchField?: string;
  provider?: string;
  sourceUrl?: string;
  downloadUrl?: string;
  pdfUrl?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  textUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  citedByCount?: number;
}

// Parsed from a JSON string literal so TypeScript does not have to infer a huge array literal union.
export const catalogue: CatalogueItem[] = JSON.parse(${JSON.stringify(JSON.stringify(items))}) as CatalogueItem[];

export const researchPapers: CatalogueItem[] = catalogue.filter((item) => Boolean(item.researchField));

export function getItemByCode(code: string | null): CatalogueItem | undefined {
  if (!code) return undefined;
  return catalogue.find((item) => item.code === code);
}

export const featuredAudioCode = ${JSON.stringify(featuredAudioCode)};
`;
  fs.writeFileSync(path.join(DATA_DIR, "catalogue.ts"), header, "utf8");
}

function writeCollections(collections) {
  const source = `// AUTO-GENERATED by scripts/harvest_somali_open.mjs — collections built from real records.

export interface CollectionRecord {
  slug: string;
  title: string;
  description: string;
  period: string;
  languages: string;
  rights: string;
  itemCodes: string[];
  featured?: boolean;
  imageUrl?: string;
}

export const collections: CollectionRecord[] = ${JSON.stringify(collections, null, 2)};

export function getCollection(slug: string | null): CollectionRecord | undefined {
  if (!slug) return undefined;
  return collections.find((collection) => collection.slug === slug);
}
`;
  fs.writeFileSync(path.join(DATA_DIR, "collections.ts"), source, "utf8");
}

/* ------------------------------------------------------------------ */
/* 5. Main                                                             */
/* ------------------------------------------------------------------ */

function readExistingCatalogue() {
  const file = path.join(DATA_DIR, "catalogue.ts");
  if (!fs.existsSync(file)) return [];
  const source = fs.readFileSync(file, "utf8");
  const marker = "export const catalogue: CatalogueItem[] = JSON.parse(";
  const start = source.indexOf(marker);
  if (start < 0) return [];
  const literalStart = start + marker.length;
  const literalEnd = source.indexOf(") as CatalogueItem[];", literalStart);
  return JSON.parse(JSON.parse(source.slice(literalStart, literalEnd)));
}

async function main() {
  const started = Date.now();
  let ia;
  let commons;
  let openalex;
  if (RESUME) {
    const existing = readExistingCatalogue();
    if (!existing.length) throw new Error("No existing catalogue found to resume from");
    ia = { items: existing.filter((item) => item.provider === "Internet Archive") };
    openalex = { items: existing.filter((item) => item.provider === "OpenAlex") };
    const existingCommonsBySource = new Map(
      existing
        .filter((item) => item.provider === "Wikimedia Commons" && item.sourceUrl)
        .map((item) => [item.sourceUrl, item]),
    );
    console.log(
      `→ Resume mode: reusing ${ia.items.length} Internet Archive + ${openalex.items.length} OpenAlex records and ${existingCommonsBySource.size} existing Commons records`,
    );
    commons = await harvestCommons(existingCommonsBySource);
  } else {
    ia = await harvestInternetArchive();
    commons = await harvestCommons();
    openalex = await harvestOpenAlex();
  }

  // Global de-duplication by code and by normalized source key.
  const all = [];
  const usedCodes = new Set();
  for (const item of [...ia.items, ...commons.items, ...openalex.items]) {
    if (usedCodes.has(item.code)) item.code = `${item.code}-${usedCodes.size.toString(36).toUpperCase()}`;
    usedCodes.add(item.code);
    all.push(item);
  }

  // Research papers stay grouped with research fields; everything else in catalogue.
  const featuredAudio =
    all.find((item) => item.audioUrl && /Heeso/i.test(item.title) && item.provider === "Internet Archive") ||
    all.find((item) => item.audioUrl);
  const featuredAudioCode = featuredAudio?.code ?? "";

  // Build collections before stripping OpenAlex-only helper counters.
  const collections = buildCollections(all);
  for (const item of all) delete item.citedByCount;

  // Put featured collection image into a stable local asset if we have one.
  let featuredImageNote = "";
  const featuredCollection = collections.find((collection) => collection.featured);
  const existingHero = path.join(ARCHIVE_DIR, "featured-collection.webp");
  if (RESUME && fs.existsSync(existingHero) && fs.statSync(existingHero).size > 1000) {
    featuredCollection.imageUrl = "/archive/featured-collection.webp";
    featuredImageNote = "/archive/featured-collection.webp";
  } else if (featuredCollection?.imageUrl) {
    const sourcePath = path.join(ROOT, "public", featuredCollection.imageUrl.replace(/^\//, ""));
    if (fs.existsSync(sourcePath)) {
      for (const stale of ["featured-collection.png", "featured-collection.jpg", "featured-collection.webp"]) {
        fs.rmSync(path.join(ARCHIVE_DIR, stale), { force: true });
      }
      const ext = path.extname(sourcePath);
      const dest = path.join(ARCHIVE_DIR, `featured-collection${ext}`);
      fs.copyFileSync(sourcePath, dest);
      featuredCollection.imageUrl = `/archive/featured-collection${ext}`;
      featuredImageNote = `/archive/featured-collection${ext}`;
    }
  }
  fs.writeFileSync(THUMB_INDEX_PATH, JSON.stringify(thumbIndex, null, 1), "utf8");

  writeCatalogue(all, featuredAudioCode);
  writeCollections(collections);

  const byProvider = {};
  const byFilter = {};
  const byTypeName = {};
  for (const item of all) {
    byProvider[item.provider ?? "Other"] = (byProvider[item.provider ?? "Other"] ?? 0) + 1;
    byFilter[item.filter] = (byFilter[item.filter] ?? 0) + 1;
    byTypeName[item.typeName] = (byTypeName[item.typeName] ?? 0) + 1;
  }
  const manifest = {
    generatedAt: new Date().toISOString(),
    durationSeconds: Math.round((Date.now() - started) / 1000),
    totalItems: all.length,
    researchPapers: all.filter((item) => item.researchField).length,
    byProvider,
    byFilter,
    byTypeName,
    collections: collections.map((collection) => ({ slug: collection.slug, title: collection.title, count: collection.itemCodes.length, featured: Boolean(collection.featured) })),
    featuredAudioCode,
    featuredImage: featuredImageNote,
    pdfsMirrored: all.filter((item) => item.pdfUrl?.startsWith("/archive/pdfs/")).length,
    pdfsViaProxy: all.filter((item) => item.pdfUrl?.startsWith("/api/pdf/")).length,
    sources: [
      "Internet Archive (archive.org) — explicit CC BY / CC BY-SA / CC0 / public domain items only",
      "Wikimedia Commons — freely licensed images, maps and artwork only",
      "OpenAlex (openalex.org) — open-access journal articles with CC / public-domain licences",
    ],
    notes: "Curation rules: only explicit open licences; NC/ND licences excluded; religious tracts, extremist media, AI-generated images and unrelated keyword matches excluded. Full original files remain on the source platforms; OCR text and thumbnails are mirrored locally for reading and offline use.",
  };
  fs.writeFileSync(path.join(ARCHIVE_DIR, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log("\nHarvest complete:");
  console.log(JSON.stringify(manifest, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
