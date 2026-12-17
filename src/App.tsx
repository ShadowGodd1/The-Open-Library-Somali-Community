import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, MouseEvent } from "react";
import {
  catalogue,
  featuredAudioCode,
  getItemByCode,
  researchPapers,
  type CatalogueItem,
  type SearchFilter,
} from "./data/catalogue";
import { searchCatalogue } from "./lib/search";
import { buildCitation, buildPlainTextRecord, citationStyles, itemUrl, type CitationStyle } from "./lib/citations";
import { copy, locales, format, fieldOrder, fieldKeyBySomali, type Locale, type FieldKey, type Copy } from "./i18n";
import { pagesCopy, type PagesCopy } from "./pagesCopy";
import {
  deleteSavedCode,
  fetchReadingProgress,
  fetchSavedCodes,
  putReadingProgress,
  putSavedCode,
  searchFulltext,
  submitContribution,
  submitReport,
  uploadContributionFile,
  type FulltextResponse,
} from "./lib/api";
import { readAuthSession, type StoredSession } from "./lib/auth";
import {
  cacheItemForOffline,
  loadOfflineCodes,
  saveOfflineCodes,
  uncacheItem,
} from "./lib/offline";
import AdminView from "./views/AdminView";
import AccountPanel, { type SyncState } from "./views/AccountPanel";
import { collections, getCollection } from "./data/collections";
import { IS_STATIC_DEPLOYMENT } from "./lib/deployment";

const PdfViewer = lazy(() => import("./views/PdfViewer"));

type ReaderMode = "pdf" | "text" | "audio" | "video" | "image";

function hasReadablePdf(item: CatalogueItem): boolean {
  if (!item.pdfUrl) return false;
  // Static deployments have no /api/pdf proxy; large proxied PDFs remain downloadable from source.
  return !(IS_STATIC_DEPLOYMENT && item.pdfUrl.startsWith("/api/pdf/"));
}

function readerModesFor(item: CatalogueItem): ReaderMode[] {
  const modes: ReaderMode[] = [];
  if (hasReadablePdf(item)) modes.push("pdf");
  if (item.textUrl || (item.filter !== "Cod" && item.filter !== "Sawir")) modes.push("text");
  if (item.audioUrl) modes.push("audio");
  if (item.videoUrl) modes.push("video");
  if (item.filter === "Sawir") modes.push("image");
  if (!modes.length) modes.push("text");
  return modes;
}

function defaultReaderMode(item: CatalogueItem): ReaderMode {
  if (hasReadablePdf(item)) return "pdf";
  if (item.audioUrl) return "audio";
  if (item.videoUrl) return "video";
  if (item.filter === "Sawir") return "image";
  return "text";
}

function downloadHrefFor(item: CatalogueItem): string | undefined {
  if (IS_STATIC_DEPLOYMENT) {
    // Static hosting (Vercel/Pages) has no download proxy: serve local mirrors
    // directly and send remote originals straight to their source URL.
    if (item.pdfUrl?.startsWith("/archive/pdfs/")) return item.pdfUrl;
    if (item.imageUrl?.startsWith("/archive/images/")) return item.imageUrl;
    return item.downloadUrl || item.audioUrl || item.videoUrl || item.sourceUrl;
  }
  // One endpoint for every medium: sends mirrored files directly or fetches,
  // caches and attaches the full original from the source platform.
  return `/api/download/${encodeURIComponent(item.code)}`;
}

type CoverVariant = "cv-teal" | "cv-clay" | "cv-ink" | "cv-sage" | "cv-bone" | "cv-plum";

const coverArt: Record<CoverVariant, string> = {
  "cv-teal":
    '<svg class="cv-art" viewBox="0 0 200 266" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#E9B34B" stroke-opacity=".5" stroke-width="1.4"><path d="M100 250c-38-26-68-26-92-16V70c26-10 56-4 92 20 36-24 66-30 92-20v164c-24-10-54-10-92 16Z" opacity=".28"/><path d="M0 158 28 140l28 18-28 18Zm56 0 28-18 28 18-28 18Zm56 0 28-18 28 18-28 18Zm56 0 28-18 28 18-28 18Z" stroke-opacity=".42"/><path d="M0 180l28-18 28 18-28 18Zm56 0 28-18 28 18-28 18Zm56 0 28-18 28 18-28 18Zm56 0 28-18 28 18-28 18Z" stroke-opacity=".22"/></g><circle cx="100" cy="64" r="28" fill="#E9B34B" fill-opacity=".16"/><path d="M100 44l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L100 67.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5Z" fill="#E9B34B" fill-opacity=".7"/></svg>',
  "cv-clay":
    '<svg class="cv-art" viewBox="0 0 200 266" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#FCF9F2" stroke-opacity=".32" stroke-width="1.3"><circle cx="166" cy="214" r="60"/><circle cx="166" cy="214" r="84"/><circle cx="166" cy="214" r="108"/><path d="M0 236c34-20 66-20 100 0s66 20 100 0" stroke-opacity=".4"/></g><text x="140" y="118" font-family="Georgia,serif" font-size="120" font-style="italic" fill="#FCF9F2" fill-opacity=".14">“</text></svg>',
  "cv-ink":
    '<svg class="cv-art" viewBox="0 0 200 266" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#E9B34B" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".65"><path d="M22 196v-14M32 196v-24M42 196v-34M52 196v-18M62 196v-40M72 196v-26M82 196v-12M92 196v-32M102 196v-52M112 196v-22M122 196v-38M132 196v-16M142 196v-44M152 196v-24M162 196v-14M172 196v-30"/></g><circle cx="160" cy="52" r="26" fill="none" stroke="#E9B34B" stroke-opacity=".35"/><path d="M158 42l3 7 7.5 1-5.5 5.3 1.3 7.4-6.3-3.4-6.3 3.4 1.3-7.4-5.5-5.3 7.5-1Z" fill="#E9B34B" fill-opacity=".7"/></svg>',
  "cv-sage":
    '<svg class="cv-art" viewBox="0 0 200 266" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#0E3A36" stroke-opacity=".4" stroke-width="1.2"><path d="M-20 190c40-32 70-8 102-46s70-30 138-2"/><path d="M-20 214c44-32 76-8 108-46s70-28 132-2"/><path d="M-10 162c36-26 64-8 94-40s64-26 126-4"/><path d="M8 238c46-28 78-6 110-40s66-22 106-4"/><path d="M30 118c26-18 48-8 70-30s46-18 84-8"/></g><g fill="#C6532D"><circle cx="92" cy="168" r="4" /><circle cx="118" cy="192" r="3" /><circle cx="150" cy="74" r="3.5" /></g><path d="M40 48l10 10-10 10-10-10Z" fill="none" stroke="#0E3A36" stroke-opacity=".45" stroke-width="1.2"/></svg>',
  "cv-bone":
    '<svg class="cv-art" viewBox="0 0 200 266" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke="#161A17" stroke-opacity=".2" stroke-width="1"><path d="M16 54h168M16 60h168M16 66h168M16 72h168M16 90h168M16 118h168M16 142h168M16 166h168M16 190h168M16 214h168"/></g><rect x="16" y="98" width="112" height="14" fill="#E9B34B" fill-opacity=".65"/><rect x="16" y="198" width="86" height="10" fill="#C6532D" fill-opacity=".55"/></svg>',
  "cv-plum":
    '<svg class="cv-art" viewBox="0 0 200 266" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#E9B34B" stroke-opacity=".4" stroke-width="1.3"><path d="M100 26 174 100 100 240 26 100Z"/><path d="M100 58 146 104 100 194 54 104Z"/><path d="M100 90 120 110 100 146 80 110Z"/></g></svg>',
};

interface ShelfEntry {
  code: string;
  cover: CoverVariant;
  coverTitle: string;
  coverAuthor: string;
  thumbnailUrl?: string;
}

function shortTitle(title: string): string {
  const text = title.trim();
  return text.length > 58 ? `${text.slice(0, 56).trim()}…` : text;
}

function buildShelfEntries(items: CatalogueItem[]): ShelfEntry[] {
  const picks: { cover: CoverVariant; test: (item: CatalogueItem) => boolean }[] = [
    { cover: "cv-sage", test: (item) => item.typeName === "Khariidad" && Boolean(item.thumbnailUrl) },
    {
      cover: "cv-clay",
      test: (item) =>
        Boolean(item.thumbnailUrl) &&
        (item.title === "Daba Huwan" ||
          (item.filter === "Qoraal" && !item.researchField && item.typeName === "Buug" && item.languageCodes.includes("so"))),
    },
    { cover: "cv-ink", test: (item) => item.filter === "Cod" && Boolean(item.audioUrl) && Boolean(item.thumbnailUrl) },
    { cover: "cv-bone", test: (item) => item.filter === "Sawir" && item.typeName !== "Khariidad" && Boolean(item.thumbnailUrl) && item.place === "Muqdisho" },
    {
      cover: "cv-teal",
      test: (item) =>
        item.filter === "Qoraal" && !item.researchField && item.typeName === "Buug" && item.title !== "Daba Huwan" && Boolean(item.thumbnailUrl),
    },
    { cover: "cv-plum", test: (item) => Boolean(item.researchField) && Boolean(item.thumbnailUrl) },
  ];
  const used = new Set<string>();
  const entries: ShelfEntry[] = [];
  for (const pick of picks) {
    const item = items.find((candidate) => !used.has(candidate.code) && pick.test(candidate)) ??
      items.find((candidate) => !used.has(candidate.code) && Boolean(candidate.thumbnailUrl));
    if (!item) continue;
    used.add(item.code);
    entries.push({
      code: item.code,
      cover: pick.cover,
      coverTitle: shortTitle(item.title),
      coverAuthor: shortTitle(item.creators[0]?.name ?? item.provider ?? "OLSC"),
      thumbnailUrl: item.thumbnailUrl,
    });
    if (entries.length >= 5) break;
  }
  return entries;
}

const shelfEntries: ShelfEntry[] = buildShelfEntries(catalogue);

const dotByVariant: Record<CoverVariant, string> = {
  "cv-teal": "dot-teal",
  "cv-clay": "dot-clay",
  "cv-ink": "dot-ink",
  "cv-sage": "dot-sage",
  "cv-bone": "dot-bone",
  "cv-plum": "dot-plum",
};

const waveHeights = [
  22, 38, 28, 52, 74, 44, 30, 58, 82, 64, 36, 22, 48, 72, 92, 56, 34, 68, 84, 42, 24, 58, 88, 66,
  38, 28, 54, 76, 48, 32, 66, 86, 60, 40, 22, 44, 72, 54, 30, 18, 42, 64, 48, 26,
];

function formatTime(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function variantFor(item: CatalogueItem): CoverVariant {
  const entry = shelfEntries.find((candidate) => candidate.code === item.code);
  if (entry) return entry.cover;
  if (item.researchField) return "cv-plum";
  if (item.typeName === "Khariidad") return "cv-sage";
  if (item.filter === "Cod") return "cv-ink";
  if (item.filter === "Wargeys") return "cv-bone";
  if (item.filter === "Sawir") return "cv-sage";
  if (item.category === "poetry") return "cv-clay";
  if (item.category === "books") return "cv-teal";
  return "cv-plum";
}

function Cover({
  variant,
  label,
  title,
  author,
  thumbnailUrl,
}: {
  variant: CoverVariant;
  label: string;
  title: string;
  author: string;
  thumbnailUrl?: string;
}) {
  return (
    <span className={`cover ${variant}${thumbnailUrl ? " has-thumb" : ""}`}>
      <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: coverArt[variant] }} />
      {thumbnailUrl && (
        <img
          className="cv-thumb"
          src={thumbnailUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={(event) => {
            event.currentTarget.style.display = "none";
            event.currentTarget.parentElement?.classList.remove("has-thumb");
          }}
        />
      )}
      <span className="cv-label">{label}</span>
      <span className="cv-title">{title}</span>
      <span className="cv-author">{author}</span>
    </span>
  );
}

function LogoMark({ className = "" }: { className?: string }) {
  const leaves = [
    "M70 173q-24-4-24-24 19 4 24 24Z",
    "M61 153q-22-8-19-27 18 8 19 27Z",
    "M56 131q-19-10-13-29 17 11 13 29Z",
    "M56 107q-13-15-4-31 12 14 4 31Z",
    "M63 84q-7-17 5-30 8 17-5 30Z",
    "M70 173q-3-20 13-28 3 19-13 28Z",
    "M61 151q-1-20 15-26 1 18-15 26Z",
    "M57 128q3-20 20-23-3 18-20 23Z",
    "M57 104q7-17 23-17-5 16-23 17Z",
  ];
  return (
    <svg
      aria-hidden="true"
      className={`logo-mark ${className}`}
      viewBox="33 15 254 190"
    >
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        <path d="M91 190C52 170 42 108 71 52M229 190c39-20 49-82 20-138" />
        <path d="M160 173c-23-16-47-21-73-16v-64c28-7 52-2 73 14 21-16 45-21 73-14v64c-26-5-50 0-73 16Zm0-66v66" />
        <path d="M83 100h-6v65c32-5 61 1 83 15 22-14 51-20 83-15v-65h-6" />
        {[0, 1, 2].map((row) => (
          <path
            key={row}
            transform={`translate(0 ${row * 13})`}
            d="M104 107q20-1 42 11m70-11q-20-1-42 11"
          />
        ))}
        <path
          d="m160 43 3.4 9.7 10.3.2-8.2 6.2 3 10-8.5-5.9-8.5 5.9 3-10-8.2-6.2 10.3-.2Z"
          fill="currentColor"
        />
        <path d="M160 31v-7m-21 16-5-5m47 5 5-5m-59 22h-7m73 0h7" />
        {leaves.map((path) => (
          <path key={path} d={path} />
        ))}
        <g transform="translate(320 0) scale(-1 1)">
          {leaves.map((path) => (
            <path key={path} d={path} />
          ))}
        </g>
      </g>
    </svg>
  );
}


type Route =
  | { name: "home"; section?: string }
  | { name: "item"; code: string }
  | { name: "read"; code: string; page?: number }
  | { name: "collections" }
  | { name: "collection"; slug: string }
  | { name: "search"; q?: string }
  | { name: "saved" }
  | { name: "contribute" }
  | { name: "admin" };

const HOME_SECTIONS = ["shelf", "audio", "collection", "research"];

function parseRoute(): Route {
  const raw = window.location.hash.replace(/^#/, "");
  if (HOME_SECTIONS.includes(raw)) return { name: "home", section: raw };
  if (raw === "/collections") return { name: "collections" };
  const collectionMatch = raw.match(/^\/collection\/(.+)$/);
  if (collectionMatch) {
    try {
      return { name: "collection", slug: decodeURIComponent(collectionMatch[1]) };
    } catch {
      return { name: "collections" };
    }
  }
  const searchMatch = raw.match(/^\/search(?:\?(.*))?$/);
  if (searchMatch) {
    const params = new URLSearchParams(searchMatch[1] ?? "");
    const q = params.get("q");
    return q ? { name: "search", q } : { name: "search" };
  }
  if (raw === "/saved") return { name: "saved" };
  if (raw === "/contribute") return { name: "contribute" };
  if (raw === "/admin") return { name: "admin" };
  const match = raw.match(/^\/(item|read)\/([^?]+)(?:\?(.*))?$/);
  if (!match) return { name: "home" };
  try {
    const code = decodeURIComponent(match[2]);
    if (match[1] === "read") {
      const params = new URLSearchParams(match[3] ?? "");
      const pageNumber = Number(params.get("page"));
      const page = Number.isFinite(pageNumber) && pageNumber >= 1 ? Math.floor(pageNumber) : undefined;
      return { name: "read", code, page };
    }
    return { name: "item", code };
  } catch {
    return { name: "home" };
  }
}

interface ReadPage {
  label: string;
  lines?: string[];
  cues?: { time: string; speaker: string; text: string }[];
}

function readPagesFor(item: CatalogueItem, t: Copy): ReadPage[] {
  if (item.pages?.length) return item.pages.map((page) => ({ label: page.label, lines: page.lines }));
  if (item.transcript?.length) {
    return [{ label: t.dialog.readLabel, cues: item.transcript.map((cue) => ({ time: cue.time, speaker: cue.speaker, text: cue.text })) }];
  }
  return [
    {
      label: t.dialog.readLabel,
      lines: [item.description, "", item.provenance ?? "", "", item.physical ?? ""],
    },
  ];
}

function ItemView({
  item,
  t,
  p,
  saved,
  onSave,
  onRead,
  onBack,
  onOpenRelated,
}: {
  item: CatalogueItem;
  t: Copy;
  p: PagesCopy;
  saved: boolean;
  onSave: () => void;
  onRead: () => void;
  onBack: () => void;
  onOpenRelated: (code: string) => void;
}) {
  const entry = shelfEntries.find((candidate) => candidate.code === item.code);
  const [tab, setTab] = useState<"details" | "text" | "related" | "history" | "cite">("details");
  const [style, setStyle] = useState<CitationStyle>("APA");
  const [copyStatus, setCopyStatus] = useState<"" | "cite" | "link">("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reasonIndex, setReasonIndex] = useState(0);
  const [note, setNote] = useState("");
  const [reportState, setReportState] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [reportRef, setReportRef] = useState("");

  useEffect(() => {
    setTab("details");
    setReportOpen(false);
    setReportState("idle");
    setNote("");
    setReasonIndex(0);
    setCopyStatus("");
  }, [item.code]);

  useEffect(() => {
    if (!copyStatus) return;
    const timer = window.setTimeout(() => setCopyStatus(""), 2400);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  const pages = readPagesFor(item, t);
  const firstPage = pages[0];
  const related = (item.related ?? [])
    .map((relation) => ({ relation, target: getItemByCode(relation.code) }))
    .filter((row): row is { relation: { code: string; note: string }; target: CatalogueItem } => Boolean(row.target));

  const tabItems: { value: typeof tab; label: string }[] = [
    { value: "details", label: p.item.tabs.details },
    { value: "text", label: p.item.tabs.text },
    { value: "related", label: p.item.tabs.related },
    { value: "history", label: p.item.tabs.history },
    { value: "cite", label: p.item.tabs.cite },
  ];

  const copyText = async (text: string, kind: "cite" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(kind);
    } catch {
      // Clipboard may be unavailable; the citation stays selectable.
    }
  };

  const downloadRecord = () => {
    const blob = new Blob([buildPlainTextRecord(item)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${item.code.replace(/[^\w]+/g, "-")}-record.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const submitIssue = async (event: FormEvent) => {
    event.preventDefault();
    if (reportState === "sending") return;
    setReportState("sending");
    const reason = p.item.report.reasons[reasonIndex] ?? p.item.report.reasons[0];
    const result = await submitReport(item.code, reason, note.trim());
    if (result) {
      setReportRef(result.reference);
      setReportState("success");
      setNote("");
    } else {
      setReportState("error");
    }
  };

  const previewLines = (firstPage?.lines ?? []).filter((line) => line.trim().length > 0).slice(0, 4);

  return (
    <article className="item-page">
      <div className="wrap">
        <button className="section-link item-back" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> {t.reader.backShelf}
        </button>
        <div className="item-page-grid">
          <div className="item-page-cover" aria-hidden="true">
            <Cover
              variant={variantFor(item)}
              label={`${t.types[item.type] ?? item.type} · ${item.dateCreated}`}
              title={entry?.coverTitle ?? shortTitle(item.title)}
              author={entry?.coverAuthor ?? item.creators[0]?.name ?? "OLSC"}
              thumbnailUrl={item.thumbnailUrl}
            />
          </div>
          <div className="item-page-main">
            <span className="mono">
              {t.types[item.type] ?? item.type} · {item.code}
            </span>
            <h1>{item.title}</h1>
            {item.titleTranslation && <p className="item-page-translation">{item.titleTranslation}</p>}
            <p className="item-page-byline">
              {item.creators.map((creator) => creator.name).join(", ")} · {item.dateCreated} · {item.place}
            </p>
            <p className="item-page-desc">{item.description}</p>
            <div className="item-page-actions">
              <button className="btn btn-teal" type="button" onClick={onRead}>
                {t.dialog.read} <span aria-hidden="true">→</span>
              </button>
              {downloadHrefFor(item) && (
                <a className="btn btn-outline" href={downloadHrefFor(item)} download>
                  {p.reader.downloadOriginal} <span aria-hidden="true">↓</span>
                </a>
              )}
              <button className="btn btn-outline" type="button" aria-pressed={saved} onClick={onSave}>
                {saved ? t.dialog.saved : t.dialog.save}
              </button>
              <span className="access-pill">{t.dialog.access}</span>
            </div>
            {(item.sourceUrl || item.downloadUrl || item.provider) && (
              <div className="item-source-links">
                {item.provider && <span className="mono">{item.provider}</span>}
                {item.sourceUrl && (
                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {p.item.details.viewSource} <span aria-hidden="true">↗</span>
                  </a>
                )}
                {item.downloadUrl && (
                  <a href={item.downloadUrl} target="_blank" rel="noopener noreferrer">
                    {p.item.details.downloadOriginal} <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            )}
            {item.audioUrl && (
              <audio className="item-audio" controls preload="none" src={item.audioUrl} aria-label={`${t.audio.play} — ${item.title}`}>
                {item.title}
              </audio>
            )}
            <dl className="dialog-meta item-page-meta">
              <div>
                <dt>{t.dialog.meta.creator}</dt>
                <dd>{item.creators.map((creator) => creator.name).join(", ")}</dd>
              </div>
              <div>
                <dt>{t.dialog.meta.date}</dt>
                <dd>{item.dateCreated}</dd>
              </div>
              <div>
                <dt>{t.dialog.meta.place}</dt>
                <dd>{item.place}</dd>
              </div>
              <div>
                <dt>{t.dialog.meta.language}</dt>
                <dd>{item.languages.join(" · ")}</dd>
              </div>
              <div>
                <dt>{t.dialog.meta.rights}</dt>
                <dd>
                  {t.rights[item.rightsStatus]}
                  {item.license ? ` · ${item.license}` : ""}
                </dd>
              </div>
              <div>
                <dt>{t.dialog.meta.id}</dt>
                <dd>{item.code}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="item-tabs-wrap">
          <div className="item-tabs" role="tablist" aria-label={p.item.tabsLabel}>
            {tabItems.map((entryTab) => (
              <button
                key={entryTab.value}
                id={`item-tab-${entryTab.value}`}
                type="button"
                role="tab"
                aria-selected={tab === entryTab.value}
                aria-controls={`item-panel-${entryTab.value}`}
                tabIndex={tab === entryTab.value ? 0 : -1}
                className={tab === entryTab.value ? "active" : ""}
                onClick={() => setTab(entryTab.value)}
                onKeyDown={(event) => {
                  const currentIndex = tabItems.findIndex((candidate) => candidate.value === tab);
                  const rtl = document.documentElement.dir === "rtl";
                  let nextIndex = currentIndex;
                  if (event.key === "ArrowRight") nextIndex = (currentIndex + (rtl ? -1 : 1) + tabItems.length) % tabItems.length;
                  else if (event.key === "ArrowLeft") nextIndex = (currentIndex + (rtl ? 1 : -1) + tabItems.length) % tabItems.length;
                  else if (event.key === "Home") nextIndex = 0;
                  else if (event.key === "End") nextIndex = tabItems.length - 1;
                  else return;
                  event.preventDefault();
                  const nextTab = tabItems[nextIndex];
                  setTab(nextTab.value);
                  document.getElementById(`item-tab-${nextTab.value}`)?.focus();
                }}
              >
                {entryTab.label}
              </button>
            ))}
          </div>

          <div className="item-panel" id={`item-panel-${tab}`} role="tabpanel" aria-labelledby={`item-tab-${tab}`}>
            {tab === "details" && (
              <dl className="item-details-grid">
                <div className="wide">
                  <dt>{p.item.details.provenance}</dt>
                  <dd>{item.provenance || p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.provider}</dt>
                  <dd>{item.provider || item.source || p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.source}</dt>
                  <dd>{item.source || item.provider || p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.physical}</dt>
                  <dd>{item.physical || p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.rightsHolder}</dt>
                  <dd>{item.rightsHolder || item.creators[0]?.name || p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.subjects}</dt>
                  <dd>{(item.subjects ?? []).length ? (item.subjects ?? []).join(" · ") : p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.identifiers}</dt>
                  <dd>{(item.identifiers ?? []).length ? (item.identifiers ?? []).map((identifier) => `${identifier.type}: ${identifier.value}`).join(" · ") : p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.quality}</dt>
                  <dd>{[item.quality?.scan, item.quality?.ocr, item.quality?.completeness].filter(Boolean).join(" · ") || p.item.details.none}</dd>
                </div>
                <div>
                  <dt>{p.item.details.sensitivity}</dt>
                  <dd>{item.sensitivity || p.item.details.none}</dd>
                </div>
              </dl>
            )}

            {tab === "text" && (
              <div className="item-text-preview">
                <p className="mono">{item.transcript ? p.item.text.transcript : p.item.text.preview}</p>
                {item.transcript ? (
                  item.transcript.slice(0, 3).map((cue, index) => (
                    <p className="reader-cue" key={index}>
                      <strong>{cue.time}</strong> {cue.speaker}: {cue.text}
                    </p>
                  ))
                ) : previewLines.length ? (
                  previewLines.map((line, index) => <p key={index}>{line}</p>)
                ) : (
                  <p>{item.description}</p>
                )}
                <button className="btn btn-teal" type="button" onClick={onRead}>
                  {p.item.text.readFull} <span aria-hidden="true">→</span>
                </button>
              </div>
            )}

            {tab === "related" && (
              <div>
                <h2 className="item-panel-title">{p.item.related.heading}</h2>
                {related.length === 0 ? (
                  <p className="page-empty">{p.item.related.empty}</p>
                ) : (
                  <div className="related-list">
                    {related.map(({ relation, target }) => (
                      <button key={target.code} type="button" className="related-row" onClick={() => onOpenRelated(target.code)}>
                        <span className="mono">{t.types[target.type] ?? target.type} · {target.dateCreated}</span>
                        <strong>{target.title}</strong>
                        <small>{relation.note}</small>
                        <span className="row-arrow" aria-hidden="true">→</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "history" && (
              <div>
                <h2 className="item-panel-title">{p.item.history.heading}</h2>
                {(item.history ?? []).length === 0 ? (
                  <p className="page-empty">{p.item.history.empty}</p>
                ) : (
                  <ol className="history-list">
                    {(item.history ?? []).map((entryHistory, index) => (
                      <li key={index}>
                        <time>{entryHistory.date}</time>
                        <div>
                          <strong>{entryHistory.actor}</strong>
                          <p>{entryHistory.note}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            {tab === "cite" && (
              <div className="item-cite">
                <p className="mono">{p.item.cite.style}</p>
                <div className="cite-styles" role="group" aria-label={p.item.cite.style}>
                  {citationStyles.map((entryStyle) => (
                    <button
                      key={entryStyle}
                      type="button"
                      aria-pressed={style === entryStyle}
                      className={style === entryStyle ? "active" : ""}
                      onClick={() => setStyle(entryStyle)}
                    >
                      {entryStyle}
                    </button>
                  ))}
                </div>
                <pre className="cite-output" tabIndex={0}>{buildCitation(item, style)}</pre>
                <div className="item-cite-actions">
                  <button className="btn btn-teal" type="button" onClick={() => void copyText(buildCitation(item, style), "cite")}>
                    {copyStatus === "cite" ? p.item.cite.copied : p.item.cite.copy}
                  </button>
                  <button className="btn btn-outline" type="button" onClick={() => void copyText(itemUrl(item), "link")}>
                    {copyStatus === "link" ? p.item.cite.linkCopied : p.item.cite.copyLink}
                  </button>
                  <button className="btn btn-outline" type="button" onClick={downloadRecord}>
                    {p.item.cite.downloadRecord}
                  </button>
                </div>
                <p className="visually-hidden" role="status" aria-live="polite">
                  {copyStatus === "cite" ? p.item.cite.copied : copyStatus === "link" ? p.item.cite.linkCopied : ""}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="item-report">
          <button
            className="section-link item-report-toggle"
            type="button"
            aria-expanded={reportOpen}
            aria-controls="item-report-form"
            onClick={() => setReportOpen((open) => !open)}
          >
            {p.item.report.toggle} <span aria-hidden="true">{reportOpen ? "−" : "+"}</span>
          </button>
          {reportOpen && (
            <div className="item-report-card" id="item-report-form">
              {reportState === "success" ? (
                <div role="status">
                  <h2 className="item-panel-title">{p.item.report.title}</h2>
                  <p>{p.item.report.success} <strong>{reportRef}</strong>.</p>
                </div>
              ) : (
                <form onSubmit={submitIssue}>
                  <h2 className="item-panel-title">{p.item.report.title}</h2>
                  <p className="page-intro">{p.item.report.intro}</p>
                  <div className="contribute-fields">
                    <label>
                      {p.item.report.reason}
                      <select value={reasonIndex} onChange={(event) => setReasonIndex(Number(event.target.value))}>
                        {p.item.report.reasons.map((reason, index) => (
                          <option key={reason} value={index}>{reason}</option>
                        ))}
                      </select>
                    </label>
                    <label className="wide">
                      {p.item.report.note}
                      <textarea rows={3} value={note} placeholder={p.item.report.notePlaceholder} onChange={(event) => setNote(event.target.value)} />
                    </label>
                  </div>
                  <div className="item-report-actions">
                    <button className="btn btn-teal" type="submit" disabled={reportState === "sending"}>
                      {reportState === "sending" ? p.item.report.sending : p.item.report.submit}
                    </button>
                    <button className="btn btn-outline" type="button" onClick={() => setReportOpen(false)}>
                      {p.item.report.close}
                    </button>
                  </div>
                  {reportState === "error" && <p className="field-error" role="alert">{p.item.report.error}</p>}
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function ReaderView({
  item,
  t,
  p,
  offline,
  onToggleOffline,
  onBackItem,
  accountToken,
  initialPage,
}: {
  item: CatalogueItem;
  t: Copy;
  p: PagesCopy;
  offline: boolean;
  onToggleOffline: () => void;
  onBackItem: () => void;
  accountToken?: string;
  initialPage?: number;
}) {
  const availableModes = useMemo(() => readerModesFor(item), [item]);
  const hasExplicitPage = typeof initialPage === "number" && Number.isFinite(initialPage) && initialPage >= 0;
  const preferredMode = (): ReaderMode =>
    hasExplicitPage && readerModesFor(item).includes("text") ? "text" : defaultReaderMode(item);
  const [mode, setMode] = useState<ReaderMode>(preferredMode);
  const [pages, setPages] = useState<ReadPage[]>(() => readPagesFor(item, t));
  const [textLoading, setTextLoading] = useState(Boolean(item.textUrl));
  const [textError, setTextError] = useState(false);
  const [page, setPage] = useState(0);
  const [reflow, setReflow] = useState(false);
  const [font, setFont] = useState<"osma" | "serif">(() => {
    try {
      return window.localStorage.getItem("olsc:readerFont") === "serif" ? "serif" : "osma";
    } catch {
      return "osma";
    }
  });
  const [size, setSize] = useState(() => {
    try {
      return Number(window.localStorage.getItem("olsc:readerSize")) || 100;
    } catch {
      return 100;
    }
  });
  const [dark, setDark] = useState(() => {
    try {
      return window.localStorage.getItem("olsc:readerDark") === "1";
    } catch {
      return false;
    }
  });
  const [copied, setCopied] = useState(false);
  const downloadHref = downloadHrefFor(item);

  useEffect(() => {
    setMode(hasExplicitPage && readerModesFor(item).includes("text") ? "text" : defaultReaderMode(item));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.code, initialPage]);

  const changeFont = (next: "osma" | "serif") => {
    setFont(next);
    try {
      window.localStorage.setItem("olsc:readerFont", next);
    } catch {
      // Ignore storage errors.
    }
  };

  useEffect(() => {
    let cancelled = false;
    setPages(readPagesFor(item, t));
    setTextError(false);
    if (!item.textUrl) {
      setTextLoading(false);
      return;
    }
    setTextLoading(true);
    fetch(item.textUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: { pages?: { label?: string; lines?: unknown[] }[] }) => {
        if (cancelled) return;
        const loaded: ReadPage[] = Array.isArray(data?.pages)
          ? data.pages
              .filter((entry) => entry && Array.isArray(entry.lines) && entry.lines.length)
              .map((entry, index) => ({
                label: String(entry.label || `Bogga ${index + 1}`),
                lines: (entry.lines ?? []).map((line) => String(line)),
              }))
          : [];
        if (loaded.length) setPages(loaded);
        else setTextError(true);
        setTextLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTextError(true);
        setTextLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.code, item.textUrl, t]);

  useEffect(() => {
    let restored = 0;
    const explicit = typeof initialPage === "number" && Number.isFinite(initialPage) && initialPage >= 0 ? Math.floor(initialPage) : -1;
    if (explicit >= 0) {
      restored = explicit;
    } else {
      try {
        const saved = Number(window.localStorage.getItem(`olsc:read:${item.code}`));
        if (Number.isFinite(saved) && saved > 0) restored = saved;
      } catch {
        // Ignore storage errors.
      }
    }
    const maxPage = Math.max(pages.length - 1, 0);
    const bounded = Math.min(Math.max(restored, 0), maxPage);
    setPage(bounded);
    if (explicit >= 0) {
      try {
        window.localStorage.setItem(`olsc:read:${item.code}`, String(bounded));
      } catch {
        // Ignore storage errors.
      }
    }
    if (!accountToken || explicit >= 0) return;
    let cancelled = false;
    fetchReadingProgress(accountToken).then((entries) => {
      if (cancelled || !entries) return;
      const remote = entries.find((entry) => entry.code === item.code)?.page ?? 0;
      if (remote > restored) {
        const remoteBounded = Math.min(Math.max(remote, 0), maxPage);
        setPage(remoteBounded);
        try {
          window.localStorage.setItem(`olsc:read:${item.code}`, String(remoteBounded));
        } catch {
          // Ignore storage errors.
        }
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.code, accountToken, pages.length, initialPage]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const goTo = (next: number) => {
    const bounded = Math.min(Math.max(next, 0), Math.max(pages.length - 1, 0));
    setPage(bounded);
    try {
      window.localStorage.setItem(`olsc:read:${item.code}`, String(bounded));
    } catch {
      // Ignore storage errors.
    }
    if (accountToken) void putReadingProgress(accountToken, item.code, bounded);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  useEffect(() => {
    if (mode !== "text" || reflow) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(page + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(page - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const changeSize = (delta: number) => {
    setSize((current) => {
      const next = Math.min(135, Math.max(85, current + delta));
      try {
        window.localStorage.setItem("olsc:readerSize", String(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const toggleDark = () => {
    setDark((current) => {
      const next = !current;
      try {
        window.localStorage.setItem("olsc:readerDark", next ? "1" : "0");
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const downloadText = () => {
    const lines = [item.title, `${t.types[item.type] ?? item.type} · ${item.code}`, ""];
    pages.forEach((entry) => {
      lines.push(`--- ${entry.label} ---`, "");
      if (entry.cues) entry.cues.forEach((cue) => lines.push(`[${cue.time}] ${cue.speaker}: ${cue.text}`));
      else lines.push(...(entry.lines ?? []));
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${item.code.replace(/[^\w]+/g, "-")}-text.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const copyCitation = async () => {
    const citation = buildCitation(item, "APA");
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
    } catch {
      // Clipboard may be unavailable.
    }
  };

  const renderBody = (entry: ReadPage) => (
    <>
      <p className="reader-paper-label">{entry.label}</p>
      {entry.cues
        ? entry.cues.map((cue, index) => (
            <p className="reader-cue" key={index}>
              <strong>{cue.time}</strong> {cue.speaker}: {cue.text}
            </p>
          ))
        : (entry.lines ?? []).map((line, index) =>
            line.trim() === "" ? <span className="reader-break" key={index} /> : <p key={index}>{line}</p>,
          )}
    </>
  );

  const modeLabel = (entry: ReaderMode) => {
    if (entry === "pdf") return p.reader.pdfMode;
    if (entry === "text") return p.reader.textMode;
    if (entry === "audio") return p.reader.audioMode;
    if (entry === "video") return p.reader.videoMode;
    return p.reader.imageMode;
  };

  return (
    <section className={`reader-view reader-mode-${mode} reader-font-${font}${dark ? " is-dark" : ""}`} aria-label={item.title}>
      <div className="wrap">
        <div className="reader-bar">
          <button className="section-link" type="button" onClick={onBackItem}>
            <span aria-hidden="true">←</span> {t.reader.backItem}
          </button>
          <div className="reader-tools">
            {mode === "text" && (
              <>
                <span className="reader-tool-label">{p.reader.fontLabel}</span>
                <button type="button" aria-pressed={font === "osma"} onClick={() => changeFont("osma")}>
                  {p.reader.fontOsma}
                </button>
                <button type="button" aria-pressed={font === "serif"} onClick={() => changeFont("serif")}>
                  {p.reader.fontSerif}
                </button>
                <button type="button" onClick={() => changeSize(-10)} aria-label={`A− · ${t.reader.fontDown}`} title={t.reader.fontDown}>A−</button>
                <button type="button" onClick={() => changeSize(10)} aria-label={`A+ · ${t.reader.fontUp}`} title={t.reader.fontUp}>A+</button>
                {pages.length > 1 && pages.length <= 60 && (
                  <button type="button" aria-pressed={reflow} onClick={() => setReflow((value) => !value)}>
                    {t.reader.reflow}
                  </button>
                )}
                <button type="button" aria-pressed={dark} onClick={toggleDark} aria-label={dark ? t.reader.light : t.reader.dark}>
                  {dark ? t.reader.light : t.reader.dark}
                </button>
              </>
            )}
            <button
              type="button"
              aria-pressed={offline}
              onClick={onToggleOffline}
              aria-label={offline ? p.reader.offlineSaved : p.reader.offlineSave}
              title={offline ? p.reader.offlineSaved : p.reader.offlineSave}
            >
              {offline ? "✓" : "⤓"}
            </button>
            {mode === "text" && (
              <button type="button" onClick={downloadText} aria-label={`TXT · ${t.reader.download}`} title={t.reader.download}>
                TXT
              </button>
            )}
            {downloadHref && (
              <a
                className="reader-tool-link"
                href={downloadHref}
                download
                aria-label={p.reader.downloadOriginal}
                title={p.reader.downloadOriginal}
              >
                ↓
              </a>
            )}
            <button type="button" onClick={copyCitation} aria-label={copied ? t.reader.copied : t.reader.cite} title={t.reader.cite}>
              {copied ? "✓" : "⧉"}
            </button>
          </div>
        </div>
        <p className="reader-offline-note" role="status">
          {offline ? p.reader.offlineHint : ""}
          <span className="visually-hidden" aria-live="polite">{copied ? t.reader.copied : ""}</span>
        </p>

        <header className="reader-head">
          <span className="mono">
            {t.types[item.type] ?? item.type} · {item.code}
          </span>
          <h1>{item.title}</h1>
          <p>
            {item.creators.map((creator) => creator.name).join(", ")} · {item.dateCreated} · {item.place}
          </p>
          {item.provider && (
            <p className="reader-credit">
              {item.provider} · {item.license ?? ""}
            </p>
          )}
        </header>

        {availableModes.length > 1 && (
          <div className="reader-mode-switch" role="group" aria-label={p.reader.modeLabel}>
            {availableModes.map((entry) => (
              <button
                key={entry}
                type="button"
                aria-pressed={mode === entry}
                className={mode === entry ? "active" : ""}
                onClick={() => setMode(entry)}
              >
                {modeLabel(entry)}
              </button>
            ))}
          </div>
        )}

        {mode === "pdf" && item.pdfUrl && (
          <Suspense fallback={<p className="pdf-status" role="status">{p.reader.pdfLoading}</p>}>
            <PdfViewer
              url={item.pdfUrl}
              title={item.title}
              downloadHref={downloadHref}
              labels={{
                loading: p.reader.pdfLoading,
                error: p.reader.pdfError,
                prev: t.reader.prev,
                next: t.reader.next,
                zoomIn: p.reader.pdfZoomIn,
                zoomOut: p.reader.pdfZoomOut,
                pageOf: t.reader.pageOf,
                download: p.reader.downloadOriginal,
                retry: p.reader.pdfRetry,
              }}
            />
          </Suspense>
        )}

        {mode === "text" && (
          <>
            {textLoading && <p className="reader-status" role="status">{p.reader.loading}</p>}
            {textError && <p className="reader-status reader-status-error" role="status">{p.reader.loadError}</p>}
            {reflow && pages.length <= 60 ? (
              pages.map((entry, index) => (
                <article className="reader-paper reader-paper-flow" style={{ fontSize: `${size}%` }} key={index}>
                  {renderBody(entry)}
                </article>
              ))
            ) : (
              <>
                <div className="reader-progress">
                  <span>{format(t.reader.pageOf, { page: page + 1, total: pages.length })}</span>
                  <i>
                    <b style={{ width: `${((page + 1) / pages.length) * 100}%` }} />
                  </i>
                </div>
                <article className="reader-paper" style={{ fontSize: `${size}%` }}>
                  {renderBody(pages[page] ?? pages[0])}
                </article>
                <div className="reader-nav">
                  <button className="btn btn-outline" type="button" disabled={page === 0} onClick={() => goTo(page - 1)}>
                    <span aria-hidden="true">←</span> {t.reader.prev}
                  </button>
                  {page < pages.length - 1 ? (
                    <button className="btn btn-outline" type="button" onClick={() => goTo(page + 1)}>
                      {t.reader.next} <span aria-hidden="true">→</span>
                    </button>
                  ) : (
                    <span className="mono reader-end">{t.reader.end}</span>
                  )}
                </div>
              </>
            )}
          </>
        )}

        {mode === "audio" && item.audioUrl && (
          <div className="media-viewer media-audio">
            <div className="media-card">
              {item.thumbnailUrl && <img className="media-cover" src={item.thumbnailUrl} alt="" />}
              <div className="media-copy">
                <span className="mono">{t.types[item.type] ?? item.type} · {item.code}</span>
                <h2>{item.title}</h2>
                <p className="media-byline">
                  {item.creators.map((creator) => creator.name).join(", ")} · {item.dateCreated} · {item.place}
                </p>
                <audio className="media-audio-player" controls preload="metadata" src={item.audioUrl}>
                  {item.title}
                </audio>
                <p className="media-description">{item.description}</p>
                <div className="media-actions">
                  {downloadHref && (
                    <a className="btn btn-outline" href={downloadHref} download>
                      {p.reader.downloadOriginal} <span aria-hidden="true">↓</span>
                    </a>
                  )}
                  {item.sourceUrl && (
                    <a className="btn btn-outline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                      {p.item.details.viewSource} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {mode === "video" && (
          <div className="media-viewer media-video">
            {item.videoUrl && (
              <video className="media-video-player" controls preload="metadata" poster={item.thumbnailUrl} src={item.videoUrl}>
                <a href={item.videoUrl}>{item.title}</a>
              </video>
            )}
            <p className="media-caption">{item.description}</p>
            <div className="media-actions">
              {item.sourceUrl && (
                <a className="btn btn-outline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {p.reader.watchSource} <span aria-hidden="true">↗</span>
                </a>
              )}
              {downloadHref && (
                <a className="btn btn-outline" href={downloadHref} download>
                  {p.reader.downloadOriginal} <span aria-hidden="true">↓</span>
                </a>
              )}
            </div>
          </div>
        )}

        {mode === "image" && (
          <div className="media-viewer media-image">
            {(item.imageUrl || item.thumbnailUrl) && (
              <figure className="reader-image">
                <img src={item.imageUrl ?? item.thumbnailUrl} alt={item.title} />
              </figure>
            )}
            <p className="media-caption">{item.description}</p>
            <div className="media-actions">
              {downloadHref && (
                <a className="btn btn-outline" href={downloadHref} download>
                  {p.reader.downloadOriginal} <span aria-hidden="true">↓</span>
                </a>
              )}
              {item.sourceUrl && (
                <a className="btn btn-outline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {p.item.details.viewSource} <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ItemRow({
  item,
  t,
  onOpen,
  onRemove,
  removeLabel,
}: {
  item: CatalogueItem;
  t: Copy;
  onOpen: () => void;
  onRemove?: () => void;
  removeLabel?: string;
}) {
  const variant = variantFor(item);
  const entry = shelfEntries.find((candidate) => candidate.code === item.code);
  return (
    <div className="page-result-row">
      <button className="row-main" type="button" onClick={onOpen}>
        <span className="row-cover" aria-hidden="true">
          <Cover
            variant={variant}
            label={`${t.types[item.type] ?? item.type} · ${item.dateCreated}`}
            title={entry?.coverTitle ?? shortTitle(item.title)}
            author={entry?.coverAuthor ?? item.creators[0]?.name ?? "OLSC"}
            thumbnailUrl={item.thumbnailUrl}
          />
        </span>
        <span className="row-copy">
          <span className="mono">
            {t.types[item.type] ?? item.type} · {item.code}
          </span>
          <strong>{item.title}</strong>
          <small>
            {item.creators[0]?.name ?? "OLSC"} · {item.dateCreated} · {item.place}
          </small>
          <p>{item.excerpt || item.description.slice(0, 180)}</p>
        </span>
        <span className="row-arrow" aria-hidden="true">→</span>
      </button>
      {onRemove && (
        <button className="row-remove" type="button" onClick={onRemove} aria-label={removeLabel}>
          ×
        </button>
      )}
    </div>
  );
}

function SearchView({
  t,
  p,
  query,
  onQueryChange,
  onOpen,
}: {
  t: Copy;
  p: PagesCopy;
  query: string;
  onQueryChange: (value: string) => void;
  onOpen: (code: string) => void;
}) {
  const [filter, setFilter] = useState<SearchFilter>("Dhammaan");
  const [limit, setLimit] = useState(60);
  useEffect(() => {
    setLimit(60);
  }, [query, filter]);
  const filterItems: { value: SearchFilter; label: string }[] = [
    { value: "Dhammaan", label: p.search.filters.all },
    { value: "Qoraal", label: p.search.filters.text },
    { value: "Cod", label: p.search.filters.audio },
    { value: "Sawir", label: p.search.filters.image },
    { value: "Wargeys", label: p.search.filters.periodical },
  ];
  const results = useMemo(
    () => searchCatalogue(catalogue, { query, filter, scopeCategory: null }),
    [query, filter],
  );
  const trimmedQuery = query.trim();
  const [fulltext, setFulltext] = useState<FulltextResponse | null>(null);
  const [fulltextLoading, setFulltextLoading] = useState(false);
  const [fulltextError, setFulltextError] = useState(false);
  useEffect(() => {
    if (trimmedQuery.length < 2) {
      setFulltext(null);
      setFulltextLoading(false);
      setFulltextError(false);
      return;
    }
    if (IS_STATIC_DEPLOYMENT) {
      // Full-text search is served by the Node API; static mirrors do not include it.
      setFulltext(null);
      setFulltextLoading(false);
      setFulltextError(true);
      return;
    }
    let cancelled = false;
    setFulltextLoading(true);
    setFulltextError(false);
    const timer = window.setTimeout(() => {
      searchFulltext(trimmedQuery, 24)
        .then((data) => {
          if (cancelled) return;
          setFulltext(data);
          setFulltextLoading(false);
          setFulltextError(!data);
        })
        .catch(() => {
          if (cancelled) return;
          setFulltext(null);
          setFulltextLoading(false);
          setFulltextError(true);
        });
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery]);
  return (
    <section className="page-view">
      <div className="wrap">
        <h1 className="page-title">{p.search.heading}</h1>
        <form className="search page-search" role="search" onSubmit={(event) => event.preventDefault()}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            type="search"
            aria-label={t.hero.searchAria}
            placeholder={p.search.placeholder}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
          <button type="submit">{p.search.button}</button>
        </form>
        <div className="filter-row page-filters" role="group" aria-label={t.research.tabsLabel}>
          {filterItems.map((entry) => (
            <button
              key={entry.value}
              type="button"
              aria-pressed={filter === entry.value}
              className={filter === entry.value ? "active" : ""}
              onClick={() => setFilter(entry.value)}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <p className="mono page-count">{format(p.search.count, { n: results.length })}</p>
        {results.length === 0 ? (
          <p className="page-empty">{p.search.empty}</p>
        ) : (
          <>
            <div className="page-results">
              {results.slice(0, limit).map((item) => (
                <ItemRow key={item.code} item={item} t={t} onOpen={() => onOpen(item.code)} />
              ))}
            </div>
            {results.length > limit && (
              <button className="btn btn-outline page-more" type="button" onClick={() => setLimit((current) => current + 60)}>
                {format(p.search.loadMore, { n: results.length - limit })}
              </button>
            )}
          </>
        )}
        {trimmedQuery.length >= 2 && (
          <section className="fulltext-section" aria-labelledby="fulltext-heading">
            <div className="fulltext-head">
              <h2 id="fulltext-heading">{p.search.fulltextHeading}</h2>
              <p className="page-intro">{p.search.fulltextIntro}</p>
            </div>
            {fulltextLoading && (
              <p className="fulltext-status" role="status">
                {p.search.fulltextLoading}
              </p>
            )}
            {!fulltextLoading && fulltextError && (
              <p className="fulltext-status" role="status">
                {p.search.fulltextUnavailable}
              </p>
            )}
            {!fulltextLoading && !fulltextError && fulltext && fulltext.totalMatches === 0 && (
              <p className="page-empty">{p.search.fulltextEmpty}</p>
            )}
            {!fulltextLoading && !fulltextError && fulltext && fulltext.totalMatches > 0 && (
              <>
                <p className="mono page-count">
                  {format(p.search.fulltextCount, { pages: fulltext.totalMatches, items: fulltext.totalItems })}
                </p>
                <p className="fulltext-note">{format(p.search.fulltextTop, { n: fulltext.results.length })}</p>
                <ol className="fulltext-results">
                  {fulltext.results.map((hit) => (
                    <li className="fulltext-row" key={`${hit.code}:${hit.page}`}>
                      <a className="fulltext-link" href={`#/read/${encodeURIComponent(hit.code)}?page=${hit.page}`}>
                        <span className="fulltext-meta mono">
                          {hit.typeName} · {hit.code} · {format(p.search.fulltextPage, { n: hit.page })}
                        </span>
                        <strong>{hit.title}</strong>
                        <p>{hit.snippet}</p>
                        <span className="fulltext-open" aria-hidden="true">
                          →
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
        )}
      </div>
    </section>
  );
}

function CollectionsView({
  t,
  p,
  onOpen,
}: {
  t: Copy;
  p: PagesCopy;
  onOpen: (code: string) => void;
}) {
  return (
    <section className="page-view">
      <div className="wrap">
        <h1 className="page-title">{p.collections.heading}</h1>
        <p className="page-intro">{p.collections.intro}</p>
        <div className="collections-page-list">
          {collections.map((collection) => {
            const items = collection.itemCodes.map((code) => getItemByCode(code)).filter((item): item is CatalogueItem => Boolean(item));
            return (
              <article className="collection-page-card" key={collection.slug}>
                <div className="collection-page-covers" aria-hidden="true">
                  {items.slice(0, 3).map((item) => {
                    const entry = shelfEntries.find((candidate) => candidate.code === item.code);
                    return (
                      <Cover
                        key={item.code}
                        variant={variantFor(item)}
                        label={`${t.types[item.type] ?? item.type} · ${item.dateCreated}`}
                        title={entry?.coverTitle ?? shortTitle(item.title)}
                        author={entry?.coverAuthor ?? item.creators[0]?.name ?? "OLSC"}
                        thumbnailUrl={item.thumbnailUrl}
                      />
                    );
                  })}
                </div>
                <div className="collection-page-copy">
                  <h2>{collection.title}</h2>
                  <p>{collection.description}</p>
                  <div className="collection-page-meta">
                    <span>{collection.period}</span>
                    <span>{format(p.collections.itemCount, { n: items.length })}</span>
                    <span>{collection.languages}</span>
                  </div>
                  <div className="collection-page-actions">
                    <a className="btn btn-teal" href={`#/collection/${collection.slug}`}>
                      {p.collections.open} <span aria-hidden="true">→</span>
                    </a>
                    <button className="btn btn-outline" type="button" onClick={() => items[0] && onOpen(items[0].code)}>
                      {t.dialog.read}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CollectionDetailView({
  slug,
  t,
  p,
  onOpen,
}: {
  slug: string;
  t: Copy;
  p: PagesCopy;
  onOpen: (code: string) => void;
}) {
  const collection = getCollection(slug);
  if (!collection) {
    return (
      <section className="page-view">
        <div className="wrap">
          <h1 className="page-title">404</h1>
          <a className="section-link" href="#/collections">← {p.collections.back}</a>
        </div>
      </section>
    );
  }
  const items = collection.itemCodes.map((code) => getItemByCode(code)).filter((item): item is CatalogueItem => Boolean(item));
  return (
    <section className="page-view">
      <div className="wrap">
        <a className="section-link" href="#/collections">
          <span aria-hidden="true">←</span> {p.collections.back}
        </a>
        <div className="collection-detail-head">
          <div>
            <h1 className="page-title">{collection.title}</h1>
            <p className="page-intro">{collection.description}</p>
            <dl className="facts">
              <div><dt>{t.collection.period}</dt><dd>{collection.period}</dd></div>
              <div><dt>{t.collection.items}</dt><dd>{format(p.collections.itemCount, { n: items.length })}</dd></div>
              <div><dt>{t.collection.languages}</dt><dd>{collection.languages}</dd></div>
              <div><dt>{t.dialog.meta.rights}</dt><dd>{collection.rights}</dd></div>
            </dl>
          </div>
          {collection.imageUrl && (
            <figure className="photo-frame collection-photo">
              <img src={collection.imageUrl} alt={collection.title} />
            </figure>
          )}
        </div>
        <h2 className="page-subtitle">{p.collections.itemsHeading}</h2>
        <div className="page-results">
          {items.map((item) => (
            <ItemRow key={item.code} item={item} t={t} onOpen={() => onOpen(item.code)} />
          ))}
        </div>
      </div>
    </section>
  );
}

function SavedView({
  t,
  p,
  locale,
  savedCodes,
  offlineCodes,
  session,
  syncState,
  onOpen,
  onToggle,
  onToggleOffline,
}: {
  t: Copy;
  p: PagesCopy;
  locale: Locale;
  savedCodes: string[];
  offlineCodes: string[];
  session: StoredSession | null;
  syncState: SyncState;
  onOpen: (code: string) => void;
  onToggle: (code: string) => void;
  onToggleOffline: (code: string) => void;
}) {
  const items = catalogue.filter((item) => savedCodes.includes(item.code));
  const offlineItems = catalogue.filter((item) => offlineCodes.includes(item.code));
  return (
    <section className="page-view">
      <div className="wrap">
        <h1 className="page-title">{p.saved.heading}</h1>
        <p className="mono page-count">{format(p.saved.count, { n: items.length })}</p>
        {items.length === 0 ? (
          <div className="page-empty-card">
            <h2>{p.saved.emptyTitle}</h2>
            <p>{p.saved.emptyBody}</p>
            <a className="btn btn-teal" href="#/search">{p.saved.browse} <span aria-hidden="true">→</span></a>
          </div>
        ) : (
          <div className="page-results">
            {items.map((item) => (
              <ItemRow
                key={item.code}
                item={item}
                t={t}
                onOpen={() => onOpen(item.code)}
                onRemove={() => onToggle(item.code)}
                removeLabel={p.saved.remove}
              />
            ))}
          </div>
        )}

        <div className="offline-section">
          <h2 className="page-subtitle">{p.saved.offlineHeading}</h2>
          <p className="mono page-count">{format(p.saved.count, { n: offlineItems.length })}</p>
          {offlineItems.length === 0 ? (
            <p className="page-empty">{p.saved.offlineEmpty}</p>
          ) : (
            <div className="page-results">
              {offlineItems.map((item) => (
                <ItemRow
                  key={item.code}
                  item={item}
                  t={t}
                  onOpen={() => onOpen(item.code)}
                  onRemove={() => onToggleOffline(item.code)}
                  removeLabel={p.saved.offlineRemove}
                />
              ))}
            </div>
          )}
        </div>

        <AccountPanel
          locale={locale}
          token={session?.token ?? ""}
          user={session?.user ?? null}
          syncState={syncState}
        />
      </div>
    </section>
  );
}

function ContributeView({ p }: { p: PagesCopy }) {
  const [step, setStep] = useState(1);
  const [type, setType] = useState(0);
  const [draft, setDraft] = useState({
    title: "",
    creator: "",
    place: "",
    description: "",
    fileName: "",
    rights: 0,
    consent: 0,
  });
  const [file, setFile] = useState<File | null>(null);
  const [titleError, setTitleError] = useState(false);
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [uploadWarning, setUploadWarning] = useState(false);
  const isAudio = type === 1;

  const goNext = async () => {
    if (step === 2 && !draft.title.trim()) {
      setTitleError(true);
      return;
    }
    if (step === 3) {
      setSubmitting(true);
      setSubmitError(false);
      setUploadWarning(false);
      const remote = await submitContribution(
        {
          type: p.contribute.types[type],
          title: draft.title.trim(),
          creator: draft.creator,
          place: draft.place,
          description: draft.description,
          fileName: draft.fileName,
          rightsChoice: p.contribute.rights[draft.rights],
          consent: isAudio ? p.contribute.consentOptions[draft.consent] : "",
        },
        readAuthSession()?.token,
      );
      if (!remote) {
        setSubmitting(false);
        setSubmitError(true);
        return;
      }
      if (file) {
        const uploaded = await uploadContributionFile(remote.id, file);
        if (!uploaded) setUploadWarning(true);
      }
      setSubmitting(false);
      setReference(remote.reference);
    }
    setStep((current) => Math.min(current + 1, 4));
  };

  const update = (patch: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...patch }));
  const stepName = p.contribute.stepNames[step - 1] ?? p.contribute.stepNames[0];

  return (
    <section className="page-view">
      <div className="wrap page-narrow">
        <h1 className="page-title">{p.contribute.heading}</h1>
        <p className="page-intro">{p.contribute.intro}</p>
        <div className="contribute-page-card">
          <div className="deposit-progress" aria-hidden="true">
            {[1, 2, 3, 4].map((value) => (
              <span key={value} className={step >= value ? "active" : ""}>0{value}</span>
            ))}
          </div>
          <p className="mono step-kicker">{format(p.contribute.stepKicker, { step, name: stepName })}</p>

          {step === 1 && (
            <>
              <h2>{p.contribute.typeTitle}</h2>
              <div className="contribute-types">
                {p.contribute.types.map((label, index) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={type === index}
                    className={type === index ? "active" : ""}
                    onClick={() => setType(index)}
                  >
                    <span>{label}</span>
                    <i aria-hidden="true" />
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2>{p.contribute.detailsTitle}</h2>
              <div className="contribute-fields">
                <label>
                  {p.contribute.fields.title}
                  <input
                    value={draft.title}
                    aria-invalid={titleError}
                    placeholder={p.contribute.fields.titlePh}
                    onChange={(event) => { update({ title: event.target.value }); setTitleError(false); }}
                  />
                  {titleError && <span className="field-error" role="alert">{p.contribute.titleError}</span>}
                </label>
                <label>
                  {p.contribute.fields.creator}
                  <input value={draft.creator} placeholder={p.contribute.fields.creatorPh} onChange={(event) => update({ creator: event.target.value })} />
                </label>
                <label>
                  {p.contribute.fields.place}
                  <input value={draft.place} placeholder={p.contribute.fields.placePh} onChange={(event) => update({ place: event.target.value })} />
                </label>
                <label className="wide">
                  {p.contribute.fields.description}
                  <textarea rows={3} value={draft.description} placeholder={p.contribute.fields.descriptionPh} onChange={(event) => update({ description: event.target.value })} />
                </label>
              </div>
              <label className="contribute-file">
                <input
                  type="file"
                  className="visually-hidden"
                  onChange={(event) => {
                    const selected = event.target.files?.[0] ?? null;
                    setFile(selected);
                    update({ fileName: selected?.name ?? "" });
                  }}
                />
                <strong>{p.contribute.fields.file}</strong>
                <span>{draft.fileName || p.contribute.fields.fileHint}</span>
              </label>
            </>
          )}

          {step === 3 && (
            <>
              <h2>{p.contribute.rightsTitle}</h2>
              <div className="contribute-radios">
                {p.contribute.rights.map((label, index) => (
                  <label key={label}>
                    <input type="radio" name="rights" checked={draft.rights === index} onChange={() => update({ rights: index })} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              {isAudio && (
                <div className="consent-block">
                  <h3>{p.contribute.consentTitle}</h3>
                  <p>{p.contribute.consentBody}</p>
                  <div className="contribute-radios">
                    {p.contribute.consentOptions.map((label, index) => (
                      <label key={label}>
                        <input type="radio" name="consent" checked={draft.consent === index} onChange={() => update({ consent: index })} />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <p className="privacy-note">{p.contribute.privacy}</p>
            </>
          )}

          {step === 4 && (
            <div className="contribute-success">
              <h2>{p.contribute.successTitle}</h2>
              <p>{p.contribute.successBody}</p>
              <dl className="deposit-summary">
                <div><dt>{p.contribute.summary.reference}</dt><dd>{reference}</dd></div>
                <div><dt>{p.contribute.summary.type}</dt><dd>{p.contribute.types[type]}</dd></div>
                <div><dt>{p.contribute.summary.title}</dt><dd>{draft.title || p.contribute.emptyValue}</dd></div>
                <div><dt>{p.contribute.summary.creator}</dt><dd>{draft.creator || p.contribute.defaultCreator}</dd></div>
                <div><dt>{p.contribute.summary.rights}</dt><dd>{p.contribute.rights[draft.rights]}</dd></div>
                {isAudio && <div><dt>{p.contribute.summary.consent}</dt><dd>{p.contribute.consentOptions[draft.consent]}</dd></div>}
                <div><dt>{p.contribute.summary.file}</dt><dd>{draft.fileName || p.contribute.emptyValue}</dd></div>
              </dl>
              {uploadWarning && (
                <p className="field-error contribute-warning" role="alert">{p.contribute.uploadWarning}</p>
              )}
            </div>
          )}

          <div className="contribute-actions">
            {step > 1 && step < 4 && (
              <button type="button" className="btn btn-outline" onClick={() => setStep((current) => Math.max(current - 1, 1))}>
                {p.contribute.back}
              </button>
            )}
            {step < 4 ? (
              <button type="button" className="btn btn-teal" onClick={goNext} disabled={submitting}>
                {step === 3 ? p.contribute.review : p.contribute.next} <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button type="button" className="btn btn-teal" onClick={() => { window.location.hash = ""; }}>
                {p.contribute.done}
              </button>
            )}
          </div>
          {submitError && <p className="field-error" role="alert" style={{ marginTop: 12 }}>{p.contribute.submitError}</p>}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const stored = window.localStorage.getItem("olsc:locale");
      return stored === "en" || stored === "ar" ? stored : "so";
    } catch {
      return "so";
    }
  });
  const t = copy[locale];
  const p = pagesCopy[locale];
  const dir = locale === "ar" ? "rtl" : "ltr";
  const [route, setRoute] = useState<Route>(() => parseRoute());
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState(() => {
    const initialRoute = parseRoute();
    return initialRoute.name === "search" ? initialRoute.q ?? "" : "";
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [audioPos, setAudioPos] = useState(0);
  const [audioTotal, setAudioTotal] = useState(0);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [savedCodes, setSavedCodes] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem("olsc:saved");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string") : [];
    } catch {
      return [];
    }
  });
  const [offlineCodes, setOfflineCodes] = useState<string[]>(() => loadOfflineCodes());
  const [auth, setAuth] = useState<StoredSession | null>(() => readAuthSession());
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [activeField, setActiveField] = useState<FieldKey>("all");
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const savedCodesRef = useRef(savedCodes);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    savedCodesRef.current = savedCodes;
  }, [savedCodes]);

  useEffect(() => {
    const refreshAuth = () => setAuth(readAuthSession());
    window.addEventListener("olsc:auth-change", refreshAuth);
    window.addEventListener("storage", refreshAuth);
    return () => {
      window.removeEventListener("olsc:auth-change", refreshAuth);
      window.removeEventListener("storage", refreshAuth);
    };
  }, []);

  useEffect(() => {
    const token = auth?.token;
    if (!token) {
      setSyncState("idle");
      return;
    }
    let cancelled = false;
    setSyncState("syncing");
    (async () => {
      const remote = await fetchSavedCodes(token);
      if (cancelled) return;
      if (!remote) {
        setSyncState("error");
        return;
      }
      const local = savedCodesRef.current;
      const merged = Array.from(new Set([...remote, ...local]));
      const missingOnServer = local.filter((code) => !remote.includes(code));
      let ok = true;
      if (missingOnServer.length) {
        const results = await Promise.all(missingOnServer.map((code) => putSavedCode(token, code)));
        ok = results.every((entry) => entry !== null);
      }
      if (cancelled) return;
      savedCodesRef.current = merged;
      setSavedCodes(merged);
      try {
        window.localStorage.setItem("olsc:saved", JSON.stringify(merged));
      } catch {
        // Ignore storage errors; the synced list is still held in memory.
      }
      setSyncState(ok ? "synced" : "error");
    })();
    return () => {
      cancelled = true;
    };
  }, [auth?.token]);

  const shelfItems = useMemo(
    () =>
      shelfEntries
        .map((entry) => ({ entry, item: getItemByCode(entry.code) }))
        .filter((row): row is { entry: ShelfEntry; item: CatalogueItem } => Boolean(row.item)),
    [],
  );

  const featuredAudio = getItemByCode(featuredAudioCode) ?? catalogue.find((item) => Boolean(item.audioUrl));
  const routeItem = (route.name === "item" || route.name === "read") ? getItemByCode(route.code) : undefined;

  useEffect(() => {
    const base = "Open Library of Somali Community (OLSC)";
    let title = base;
    if (routeItem && route.name === "item") title = `${routeItem.title} — OLSC`;
    else if (routeItem && route.name === "read") title = `${routeItem.title} — ${t.dialog.readLabel} · OLSC`;
    else if (route.name === "collections") title = `${p.collections.heading} — OLSC`;
    else if (route.name === "collection") title = `${getCollection(route.slug)?.title ?? p.collections.heading} — OLSC`;
    else if (route.name === "search") title = `${p.search.heading} — OLSC`;
    else if (route.name === "saved") title = `${p.saved.heading} — OLSC`;
    else if (route.name === "contribute") title = `${p.contribute.heading} — OLSC`;
    else if (route.name === "admin") title = `Staff console — OLSC`;
    document.title = title;
  }, [route, routeItem, t, p]);

  const visiblePapers = (
    activeField === "all"
      ? researchPapers
      : researchPapers.filter((paper) => fieldKeyBySomali[paper.researchField ?? ""] === activeField)
  ).slice(0, 9);

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return searchCatalogue(catalogue, {
      query: trimmed,
      filter: "Dhammaan",
      scopeCategory: null,
    }).slice(0, 6);
  }, [query]);

  const featuredCollection = collections.find((collection) => collection.featured) ?? collections[0];
  const featuredCollectionCount = featuredCollection
    ? featuredCollection.itemCodes.filter((code) => Boolean(getItemByCode(code))).length
    : 0;
  const totalResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return 0;
    return searchCatalogue(catalogue, { query: trimmed, filter: "Dhammaan", scopeCategory: null }).length;
  }, [query]);

  useEffect(() => {
    if (route.name === "home" && !route.section) setPlaying(Boolean(audioRef.current && !audioRef.current.paused));
  }, [route]);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!searchWrapRef.current?.contains(event.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function openItem(item: CatalogueItem) {
    setSearchOpen(false);
    window.location.hash = `/item/${encodeURIComponent(item.code)}`;
  }

  function openRelated(code: string) {
    setSearchOpen(false);
    window.location.hash = `/item/${encodeURIComponent(code)}`;
  }

  function toggleOffline(code: string) {
    setOfflineCodes((current) => {
      const removing = current.includes(code);
      const next = removing ? current.filter((entry) => entry !== code) : [...current, code];
      saveOfflineCodes(next);
      if (removing) void uncacheItem(code);
      else void cacheItemForOffline(code);
      return next;
    });
  }

  function toggleSaved(code: string) {
    const current = savedCodesRef.current;
    const adding = !current.includes(code);
    const next = adding ? [...current, code] : current.filter((entry) => entry !== code);
    savedCodesRef.current = next;
    setSavedCodes(next);
    try {
      window.localStorage.setItem("olsc:saved", JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
    const token = auth?.token;
    if (token) {
      setSyncState("syncing");
      const action = adding ? putSavedCode(token, code) : deleteSavedCode(token, code);
      void action.then((result) => setSyncState(result ? "synced" : "error"));
    }
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    const nextHash = `/search?q=${encodeURIComponent(trimmed)}`;
    if (window.location.hash === `#${nextHash}`) setRoute({ name: "search", q: trimmed });
    else window.location.hash = nextHash;
  }

  function toggleDemo() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      if (audio.ended) audio.currentTime = 0;
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }

  function skipToContent(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const main = document.getElementById("top");
    if (main) {
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: "start" });
    }
  }

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (route.name === "search") setQuery(route.q ?? "");
    if (route.name === "home" && route.section) {
      document.getElementById(route.section)?.scrollIntoView({ block: "start", behavior: "auto" });
      return;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem("olsc:locale", locale);
    } catch {
      // Storage unavailable; language still works for the session.
    }
  }, [locale, dir]);

  return (
    <div className="olsc-app" dir={dir} lang={locale}>
      <a className="skip-link" href="#top" onClick={skipToContent}>
        {t.skip}
      </a>

      {!isOnline && (
        <div className="offline-bar" role="status">
          <div className="wrap">{t.offline}</div>
        </div>
      )}

      <header className="topbar">
        <div className="wrap">
          <a className="brand" href="#/">
            <LogoMark />
            <span className="brand-name">
              <strong>Open Library</strong>
              <small>{t.brandSub}</small>
            </span>
          </a>

          <nav
            className={menuOpen ? "nav nav-open" : "nav"}
            id="site-nav"
            aria-label={t.navLabel}
          >
            <a
              href="#/collections"
              aria-current={route.name === "collections" || route.name === "collection" ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {t.nav.shelf}
            </a>
            <a href="#/search" aria-current={route.name === "search" ? "page" : undefined} onClick={() => setMenuOpen(false)}>
              {t.nav.search}
            </a>
            <a href="#/saved" aria-current={route.name === "saved" ? "page" : undefined} onClick={() => setMenuOpen(false)}>
              {t.nav.saved}
              {savedCodes.length > 0 && <span className="nav-count" aria-hidden="true">{savedCodes.length}</span>}
            </a>
            <a href="#audio" onClick={() => setMenuOpen(false)}>
              {t.nav.audio}
            </a>
            <a href="#research" onClick={() => setMenuOpen(false)}>
              {t.nav.research}
            </a>
            <a href="#/contribute" aria-current={route.name === "contribute" ? "page" : undefined} onClick={() => setMenuOpen(false)}>
              {t.nav.story}
            </a>
            <a className="nav-cta" href="#/contribute" onClick={() => setMenuOpen(false)}>
              {t.nav.contribute} <span aria-hidden="true">→</span>
            </a>
          </nav>

          <div className="head-actions">
            <label className="lang-select">
              <span className="visually-hidden">{t.langLabel}</span>
              <select
                aria-label={t.langLabel}
                value={locale}
                onChange={(event) => setLocale(event.target.value as Locale)}
              >
                {locales.map((entry) => (
                  <option key={entry.code} value={entry.code}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </label>
            <a className="btn btn-clay" href="#/contribute">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 16V4M7 9l5-5 5 5" />
                <path d="M5 15v5h14v-5" />
              </svg>
              {t.nav.contribute}
            </a>
            <button
              className="menu-btn"
              type="button"
              aria-label={menuOpen ? t.menu.close : t.menu.open}
              aria-expanded={menuOpen}
              aria-controls="site-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main id="top" tabIndex={-1}>
        {route.name === "item" && routeItem ? (
          <ItemView
            item={routeItem}
            t={t}
            p={p}
            saved={savedCodes.includes(routeItem.code)}
            onSave={() => toggleSaved(routeItem.code)}
            onRead={() => {
              window.location.hash = `/read/${encodeURIComponent(routeItem.code)}`;
            }}
            onBack={() => {
              window.location.hash = "";
            }}
            onOpenRelated={openRelated}
          />
        ) : route.name === "read" && routeItem ? (
          <ReaderView
            item={routeItem}
            t={t}
            p={p}
            offline={offlineCodes.includes(routeItem.code)}
            onToggleOffline={() => toggleOffline(routeItem.code)}
            accountToken={auth?.token}
            initialPage={route.page !== undefined ? route.page - 1 : undefined}
            onBackItem={() => {
              window.location.hash = `/item/${encodeURIComponent(routeItem.code)}`;
            }}
          />
        ) : route.name === "admin" ? (
          <AdminView locale={locale} />
        ) : route.name === "item" || route.name === "read" ? (
          <section className="page-view">
            <div className="wrap">
              <h1 className="page-title">404</h1>
              <p className="page-intro">{p.search.empty}</p>
              <a className="btn btn-teal" href="#/search">{p.saved.browse} <span aria-hidden="true">→</span></a>
            </div>
          </section>
        ) : route.name === "collections" ? (
          <CollectionsView
            t={t}
            p={p}
            onOpen={(code) => {
              window.location.hash = `/item/${encodeURIComponent(code)}`;
            }}
          />
        ) : route.name === "collection" ? (
          <CollectionDetailView
            slug={route.slug}
            t={t}
            p={p}
            onOpen={(code) => {
              window.location.hash = `/item/${encodeURIComponent(code)}`;
            }}
          />
        ) : route.name === "search" ? (
          <SearchView
            t={t}
            p={p}
            query={query}
            onQueryChange={setQuery}
            onOpen={(code) => {
              window.location.hash = `/item/${encodeURIComponent(code)}`;
            }}
          />
        ) : route.name === "saved" ? (
          <SavedView
            t={t}
            p={p}
            locale={locale}
            savedCodes={savedCodes}
            offlineCodes={offlineCodes}
            session={auth}
            syncState={syncState}
            onOpen={(code) => {
              window.location.hash = `/item/${encodeURIComponent(code)}`;
            }}
            onToggle={toggleSaved}
            onToggleOffline={toggleOffline}
          />
        ) : route.name === "contribute" ? (
          <ContributeView p={p} />
        ) : (
        <>
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <h1>
                {t.hero.line1} <em>{t.hero.em}</em>
              </h1>
              <p className="hero-intro">
{t.hero.intro}
              </p>

              <div className="search-wrap" ref={searchWrapRef}>
                <form className="search" role="search" onSubmit={submitSearch}>
                  <svg
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                  </svg>
                  <input
                    type="search"
                    aria-label={t.hero.searchAria}
                    placeholder={t.hero.placeholder}
                    autoComplete="off"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setSearchOpen(Boolean(event.target.value.trim()));
                    }}
                    onFocus={() => {
                      if (query.trim()) setSearchOpen(true);
                    }}
                  />
                  <button type="submit">{t.hero.button}</button>
                </form>

                <div
                  className={searchOpen ? "search-results open" : "search-results"}
                  aria-live="polite"
                >
                  <div className="search-results-head">
                    <span>{t.results.title}</span>
                    <span>{format(t.results.count, { n: totalResults })}</span>
                  </div>
                  {results.length > 0 ? (
                    <>
                      {results.map((item) => {
                        const variant = variantFor(item);
                        return (
                          <button
                            className="search-result"
                            key={item.code}
                            type="button"
                            onClick={() => openItem(item)}
                          >
                            <span className={`dot ${dotByVariant[variant]}`} />
                            <span>
                              <strong>{item.title}</strong>
                              <small>
                                {item.creators[0]?.name ?? "OLSC"} · {t.types[item.type] ?? item.type} · {item.dateCreated}
                              </small>
                            </span>
                            <span aria-hidden="true">→</span>
                          </button>
                        );
                      })}
                      <a
                        className="search-view-all"
                        href={`#/search?q=${encodeURIComponent(query.trim())}`}
                        onClick={() => setSearchOpen(false)}
                      >
                        {format(t.results.viewAll, { n: totalResults })} <span aria-hidden="true">→</span>
                      </a>
                    </>
                  ) : (
                    <div className="search-empty">
                      {t.results.empty}
                    </div>
                  )}
                </div>

              </div>
            </div>

            <aside className="shelf-panel" aria-label={t.shelf.heading}>
              <div className="mini-shelf">
                {shelfItems.slice(0, 3).map(({ entry, item }) => (
                  <button
                    className="mini-cover"
                    key={entry.code}
                    type="button"
                    onClick={() => openItem(item)}
                  >
                    <small>{t.types[item.type] ?? item.type} · {item.dateCreated}</small>
                    <strong>{shortTitle(entry.coverTitle)}</strong>
                    <span className="mini-author">{shortTitle(entry.coverAuthor)}</span>
                  </button>
                ))}
              </div>
              <div className="shelf-foot">
                <a href="#/search">
                  {t.shelf.openShelf} <span aria-hidden="true">→</span>
                </a>
              </div>
            </aside>
          </div>
        </section>

        <div className="weave-divider" aria-hidden="true">
          <svg width="100%" height="18" preserveAspectRatio="none">
            <defs>
              <pattern id="weaveB" width="48" height="18" patternUnits="userSpaceOnUse">
                <rect width="48" height="18" fill="#F6F1E6" />
                <path d="M0 9 12 2 24 9 12 16Z" fill="none" stroke="#0E3A36" strokeWidth="1.4" />
                <path d="M24 9 36 2 48 9 36 16Z" fill="#DCE7DC" />
                <circle cx="12" cy="9" r="2" fill="#C6532D" />
                <circle cx="36" cy="9" r="1.6" fill="#0E3A36" />
              </pattern>
            </defs>
            <rect width="100%" height="18" fill="url(#weaveB)" />
          </svg>
        </div>

        <section className="section" id="shelf">
          <div className="wrap">
            <div className="section-head">
              <h2>{t.shelf.heading}</h2>
            </div>
            <div className="shelf-grid">
              {shelfItems.map(({ entry, item }) => (
                <button
                  className="book"
                  key={entry.code}
                  type="button"
                  onClick={() => openItem(item)}
                >
                  <Cover
                    variant={entry.cover}
                    label={`${t.types[item.type] ?? item.type} · ${item.dateCreated}`}
                    title={entry.coverTitle}
                    author={entry.coverAuthor}
                    thumbnailUrl={entry.thumbnailUrl}
                  />
                  <span className="book-meta">
                    <strong>{item.title}</strong>
                    <small>{item.creators[0]?.name ?? "OLSC"}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="audio-section" id="audio">
          <div className="wrap audio-grid">
            <div className="audio-copy">
              <h2>
                {t.audio.line1} <em>{t.audio.em}</em>
              </h2>
              <p>
{t.audio.body}
              </p>
            </div>

            <article className="listen-card">
              {featuredAudio ? (
                <>
                  <h3>{featuredAudio.title}</h3>
                  <p className="listen-quote">“{featuredAudio.excerpt || featuredAudio.description.slice(0, 170)}”</p>
                  <div className="listen-controls">
                    <button
                      className="play-btn"
                      type="button"
                      aria-label={playing ? t.audio.pause : t.audio.play}
                      aria-pressed={playing}
                      onClick={toggleDemo}
                    >
                      {playing ? (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <rect x="7" y="5" width="3.5" height="14" rx="1" />
                          <rect x="13.5" y="5" width="3.5" height="14" rx="1" />
                        </svg>
                      ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M8 5.5v13l11-6.5Z" />
                        </svg>
                      )}
                    </button>
                    <div
                      className={playing ? "waveform playing" : "waveform"}
                      role="img"
                      aria-label="Mowjadda codka"
                    >
                      {waveHeights.map((height, index) => (
                        <i
                          key={index}
                          style={{ height: `${height}%`, animationDelay: `${index * 22}ms` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="listen-time">
                    <span>{formatTime(audioPos)}</span>
                    <span>{audioTotal > 0 ? formatTime(audioTotal) : "--:--"}</span>
                  </div>
                  <audio
                    ref={audioRef}
                    className="home-audio-native"
                    controls
                    preload="none"
                    src={featuredAudio.audioUrl}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onEnded={() => {
                      setPlaying(false);
                      setAudioPos(0);
                    }}
                    onTimeUpdate={(event) => setAudioPos(Math.floor(event.currentTarget.currentTime || 0))}
                    onLoadedMetadata={(event) => {
                      const duration = event.currentTarget.duration;
                      setAudioTotal(Number.isFinite(duration) ? Math.floor(duration) : 0);
                    }}
                  >
                    {featuredAudio.title}
                  </audio>
                  <p className="listen-source">
                    {featuredAudio.creators[0]?.name} · {featuredAudio.provider} · {featuredAudio.license}
                  </p>
                  <div className="listen-foot">
                    <button
                      type="button"
                      className="section-link"
                      style={{ border: 0, background: "none", padding: 0 }}
                      onClick={() => openItem(featuredAudio)}
                    >
                      <strong>{t.audio.open} →</strong>
                    </button>
                  </div>
                </>
              ) : (
                <p className="listen-quote">{t.audio.body}</p>
              )}
            </article>
          </div>
        </section>

        <section className="section" id="collection">
          <div className="wrap collection-grid">
            <div className="collection-copy">
              <h2>{featuredCollection?.title ?? t.collection.heading}</h2>
              <p>{featuredCollection?.description ?? t.collection.body}</p>
              <dl className="facts">
                <div>
                  <dt>{t.collection.period}</dt>
                  <dd>{featuredCollection?.period ?? "—"}</dd>
                </div>
                <div>
                  <dt>{t.collection.items}</dt>
                  <dd>{format(p.collections.itemCount, { n: featuredCollectionCount })}</dd>
                </div>
                <div>
                  <dt>{t.collection.languages}</dt>
                  <dd>{featuredCollection?.languages ?? "SO · AR"}</dd>
                </div>
              </dl>
              <a className="btn btn-teal" href={`#/collection/${featuredCollection?.slug ?? ""}`}>
                {t.collection.open} <span aria-hidden="true">→</span>
              </a>
            </div>
            {featuredCollection?.imageUrl && (
              <figure className="photo-frame collection-photo">
                <img src={featuredCollection.imageUrl} alt={`${featuredCollection.title} — ${t.collection.alt}`} />
              </figure>
            )}
          </div>
        </section>

        <section className="section research-section" id="research" aria-labelledby="research-title">
          <div className="wrap">
            <div className="research-head">
              <h2 id="research-title">{t.research.heading}</h2>
              <p>
{t.research.body}
              </p>
            </div>
            <div className="field-tabs" role="tablist" aria-label={t.research.tabsLabel}>
              {fieldOrder.map((field, index) => (
                <button
                  key={field}
                  id={`research-tab-${field}`}
                  type="button"
                  role="tab"
                  aria-selected={activeField === field}
                  aria-controls="research-panel"
                  tabIndex={activeField === field ? 0 : -1}
                  onClick={() => setActiveField(field)}
                  onKeyDown={(event) => {
                    const rtl = document.documentElement.dir === "rtl";
                    let nextIndex = index;
                    if (event.key === "ArrowRight") nextIndex = (index + (rtl ? -1 : 1) + fieldOrder.length) % fieldOrder.length;
                    else if (event.key === "ArrowLeft") nextIndex = (index + (rtl ? 1 : -1) + fieldOrder.length) % fieldOrder.length;
                    else if (event.key === "Home") nextIndex = 0;
                    else if (event.key === "End") nextIndex = fieldOrder.length - 1;
                    else return;
                    event.preventDefault();
                    const nextField = fieldOrder[nextIndex];
                    setActiveField(nextField);
                    document.getElementById(`research-tab-${nextField}`)?.focus();
                  }}
                >
                  {t.research.fields[field]}
                </button>
              ))}
            </div>
            <div
              className="papers-grid"
              id="research-panel"
              role="tabpanel"
              aria-labelledby={`research-tab-${activeField}`}
              aria-live="polite"
            >
              {visiblePapers.map((paper) => (
                <button
                  className="paper-card"
                  key={paper.code}
                  type="button"
                  onClick={() => openItem(paper)}
                >
                  <span className="paper-top">
                    <span className="paper-field">{t.research.fields[fieldKeyBySomali[paper.researchField ?? ""] ?? "all"]}</span>
                    <span className="paper-year">{paper.dateCreated}</span>
                  </span>
                  <strong>{paper.title}</strong>
                  <span className="paper-author">{paper.creators[0]?.name}</span>
                  <p>{paper.excerpt || paper.description.slice(0, 180)}</p>
                  <span className="paper-more">
                    {t.research.open} <span aria-hidden="true">→</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>


        <section className="contribute" id="contribute">
          <div className="wrap contribute-grid">
            <div className="contribute-copy">
              <h2>
                {t.contribute.line1} <em>{t.contribute.em}</em>
              </h2>
              <p>
{t.contribute.body}
              </p>
              <ul className="steps">
                {t.contribute.steps.map(([title, rest], index) => (
                  <li key={title}>
                    <span className="step-no">0{index + 1}</span>
                    <span>
                      <strong>{title}</strong>
                      {rest}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="contribute-panel">
              <a className="btn btn-clay" href="#/contribute">
                <span>{t.contribute.button}</span>
                <span aria-hidden="true">→</span>
              </a>
              <p className="privacy-note">
{t.contribute.privacy}
              </p>
            </div>
          </div>
        </section>
        </>
        )}
      </main>

      <footer>
        <div className="wrap">
          <div className="footer-grid">
            <div className="footer-brand">
              <a className="brand" href="#/" style={{ color: "var(--cream)" }}>
                <LogoMark />
                <span className="brand-name">
                  <strong>Open Library</strong>
              <small>{t.brandSub}</small>
                </span>
              </a>
              <p>
{t.footer.paragraph}
              </p>
            </div>
            <div className="footer-col">
              <p className="footer-heading">OLSC</p>
              <ul>
                <li>
                  <a href="#/collections">{t.footer.links.shelf}</a>
                </li>
                <li>
                  <a href="#/search">{t.nav.search}</a>
                </li>
                <li>
                  <a href="#audio">{t.footer.links.audio}</a>
                </li>
                <li>
                  <a href="#research">{t.footer.links.research}</a>
                </li>
                <li>
                  <a href="#/contribute">{t.footer.links.contribute}</a>
                </li>
                <li>
                  <a href="#/admin">{t.footer.links.staff}</a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
