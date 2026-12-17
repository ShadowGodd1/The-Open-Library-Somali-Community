import { describe, expect, it } from "vitest";
import { catalogue, getItemByCode, researchPapers, type SearchFilter } from "../data/catalogue";
import { normalizeSomali, searchCatalogue } from "./search";

const search = (query: string, filter: SearchFilter = "Dhammaan") =>
  searchCatalogue(catalogue, { query, filter, scopeCategory: null });

describe("Somali search normalisation", () => {
  it("collapses common orthographic variants", () => {
    expect(normalizeSomali("Xasan")).toBe("hasan");
    expect(normalizeSomali("Cabdi")).toBe("abdi");
    expect(normalizeSomali("Maxamed")).toBe("mahamed");
    expect(normalizeSomali("Muqdisho")).toBe("mukdisho");
    expect(normalizeSomali("Soomaaliya")).toBe(normalizeSomali("Somaliya"));
  });

  it("is case and diacritic insensitive", () => {
    expect(normalizeSomali("SOMALI")).toBe(normalizeSomali("sómalí"));
  });
});

describe("searchCatalogue on the harvested catalogue", () => {
  it("returns the complete catalogue for an empty query", () => {
    expect(search("")).toHaveLength(catalogue.length);
    expect(catalogue.length).toBeGreaterThan(800);
  });

  it("finds Hadraawi's Daba Huwan through creator variants", () => {
    const results = search("Hadraawi");
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((item) => item.title === "Daba Huwan")).toBe(true);
  });

  it("finds items matching every query term", () => {
    const results = search("Somalia health");
    expect(results.length).toBeGreaterThan(0);
    for (const item of results) {
      const haystack = `${item.title} ${item.description} ${(item.subjects ?? []).join(" ")} ${item.place}`.toLowerCase();
      expect(haystack).toMatch(/somali|somalia|somaliland|soomaali/);
    }
  });

  it("filters by material type", () => {
    const audio = search("", "Cod");
    const expected = catalogue.filter((item) => item.filter === "Cod");
    expect(audio).toHaveLength(expected.length);
    expect(expected.length).toBeGreaterThan(10);
    expect(audio.every((item) => item.filter === "Cod")).toBe(true);

    const images = search("Mogadishu", "Sawir");
    expect(images.length).toBeGreaterThan(0);
    expect(images.every((item) => item.filter === "Sawir")).toBe(true);
  });

  it("finds maps and research papers in the unified catalogue", () => {
    const maps = search("Somalia map", "Sawir");
    expect(maps.some((item) => item.typeName === "Khariidad")).toBe(true);
    expect(researchPapers.some((item) => Boolean(item.researchField))).toBe(true);
  });
});

describe("catalogue integrity", () => {
  it("keeps every item open to the reader", () => {
    expect(catalogue.every((item) => item.access === "open")).toBe(true);
  });

  it("replaces all seed data with sourced, openly licensed real records", () => {
    expect(catalogue.every((item) => item.code.startsWith("IA·") || item.code.startsWith("WC·") || item.code.startsWith("OA·"))).toBe(true);
    expect(catalogue.every((item) => Boolean(item.provider && item.sourceUrl))).toBe(true);
    expect(catalogue.every((item) => /^https?:\/\//.test(item.sourceUrl ?? ""))).toBe(true);
    expect(catalogue.every((item) => !/K·(BOOK|POEM|AUDIO|MAP|NEWS|PHOTO|MS|RS)·/.test(item.code))).toBe(true);
  });

  it("contains substantial research, texts, audio, maps and images", () => {
    expect(researchPapers.length).toBeGreaterThan(150);
    expect(catalogue.filter((item) => item.filter === "Qoraal").length).toBeGreaterThan(120);
    expect(catalogue.filter((item) => item.typeName === "Khariidad").length).toBeGreaterThan(50);
    expect(catalogue.filter((item) => item.filter === "Cod").length).toBeGreaterThan(20);
    expect(catalogue.filter((item) => item.filter === "Sawir").length).toBeGreaterThan(500);
  });

  it("gives every item a title, creator, description and open licence", () => {
    for (const item of catalogue) {
      expect(item.title.length).toBeGreaterThan(1);
      expect(item.creators.length).toBeGreaterThan(0);
      expect(item.description.length).toBeGreaterThan(8);
      expect(item.license).toBeTruthy();
      expect(["open_license", "public_domain"]).toContain(item.rightsStatus);
    }
  });

  it("links item pages via the getItemByCode helper", () => {
    const first = catalogue[0];
    expect(getItemByCode(first.code)?.id).toBe(first.id);
    expect(getItemByCode("DOES-NOT-EXIST")).toBeUndefined();
    expect(new Set(catalogue.map((item) => item.code)).size).toBe(catalogue.length);
  });
});
