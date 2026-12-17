import { describe, expect, it } from "vitest";
import { catalogue, getItemByCode } from "../data/catalogue";
import { buildCitation, buildPlainTextRecord, citationStyles } from "./citations";

const item = getItemByCode("IA·TXT·DABA") ?? catalogue.find((entry) => entry.title === "Daba Huwan") ?? catalogue[0];

describe("citation export", () => {
  it("builds every citation style with the item title and an OLSC URL", () => {
    for (const style of citationStyles) {
      const output = buildCitation(item, style);
      expect(output).toContain(item.title);
      expect(output.length).toBeGreaterThan(30);
      expect(output).toContain("olsc.org/item/");
    }
  });

  it("builds valid BibTeX and RIS", () => {
    expect(buildCitation(item, "BibTeX")).toMatch(/^@\w+\{olsc_/);
    expect(buildCitation(item, "RIS")).toContain("ER  -");
    expect(buildCitation(item, "RIS")).toContain(`ID  - ${item.code}`);
  });

  it("builds parseable CSL-JSON and names the Open Library of Somali Community", () => {
    const parsed = JSON.parse(buildCitation(item, "CSL-JSON"));
    expect(parsed.title).toBe(item.title);
    expect(parsed.publisher).toBe("Open Library of Somali Community");
    expect(parsed.author[0].literal).toBeTruthy();
  });

  it("uses OLSC branding in every style", () => {
    for (const style of citationStyles) {
      const output = buildCitation(item, style);
      expect(output).toContain("Open Library of Somali Community");
      expect(output).not.toMatch(/\bKayd\b|kayd_/);
    }
  });

  it("exports the full plain-text record including licence and source URL", () => {
    const record = buildPlainTextRecord(item);
    expect(record).toContain("OPEN LIBRARY OF SOMALI COMMUNITY (OLSC)");
    expect(record).toContain(item.title);
    expect(record).toContain(item.code);
    expect(record).toContain(item.license ?? "");
    expect(record).toContain("olsc.org/item/");
  });
});
