// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { catalogue } from "./data/catalogue";

vi.mock("./views/PdfViewer", () => ({
  default: () => null,
}));

const textItem = catalogue.find((item) => item.title === "Daba Huwan") ?? catalogue.find((item) => item.filter === "Qoraal") ?? catalogue[0];
const imageItem = catalogue.find((item) => item.filter === "Sawir" && Boolean(item.thumbnailUrl)) ?? catalogue[0];

async function runAxe() {
  const results = await axe.run(document.body, {
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    },
    rules: {
      // jsdom has no layout/paint engine, so computed colour contrast is audited in a real browser.
      "color-contrast": { enabled: false },
    },
  });
  return results.violations.map(
    (violation) =>
      `${violation.id} (${violation.nodes.length}): ${violation.nodes
        .slice(0, 3)
        .map((node) => node.target.join(" "))
        .join(", ")}`,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.location.hash = "";
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  URL.createObjectURL = vi.fn(() => "blob:olsc-a11y-test");
  URL.revokeObjectURL = vi.fn();
  document.documentElement.dir = "ltr";
  document.documentElement.lang = "so";
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: false, status: 404, json: async () => ({ error: "not_found" }) }) as Response),
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("accessibility smoke checks (axe-core in jsdom)", () => {
  it("home page has no WCAG A/AA violations", async () => {
    render(<App />);
    expect(await runAxe()).toEqual([]);
  });

  it("search page and item page have no WCAG A/AA violations", async () => {
    window.location.hash = "#/search";
    render(<App />);
    expect(await runAxe()).toEqual([]);
    cleanup();

    window.location.hash = `#/item/${encodeURIComponent(textItem.code)}`;
    render(<App />);
    expect(await runAxe()).toEqual([]);
  });

  it("media reader and collections have no WCAG A/AA violations", async () => {
    window.location.hash = `#/read/${encodeURIComponent(imageItem.code)}`;
    render(<App />);
    expect(await runAxe()).toEqual([]);
    cleanup();

    window.location.hash = "#/collections";
    render(<App />);
    expect(await runAxe()).toEqual([]);
  });

  it("Arabic RTL home page has no WCAG A/AA violations", async () => {
    window.localStorage.setItem("olsc:locale", "ar");
    render(<App />);
    expect(document.documentElement.dir).toBe("rtl");
    expect(await runAxe()).toEqual([]);
  });
});
