import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { parseLibrary, pdfUrl } from "@/lib/content";
import { filterDocuments } from "@/lib/library-filter";

const valid = {
  categories: [{ id: "secourisme", titre: "Secourisme" }],
  documents: [
    { id: "gossuap", categorie: "secourisme", titre: "GOSSUAP", fiche: "a.md", motsCles: ["SUAP"] },
    { id: "gnr", categorie: "secourisme", titre: "GNR SUAP", fiche: "b.md" },
  ],
};

describe("library.json", () => {
  it("accepts the shipped file", () => {
    const raw = JSON.parse(readFileSync("public/data/library.json", "utf8"));
    expect(parseLibrary(raw).categories).toHaveLength(4);
  });
  it("keeps GOSSUAP and GNR SUAP as separate documents", () => {
    expect(parseLibrary(valid).documents.map((d) => d.id)).toEqual(["gossuap", "gnr"]);
  });
  it("rejects a document in an unknown category, naming the field", () => {
    const bad = { ...valid, documents: [{ ...valid.documents[0], categorie: "inconnue" }] };
    expect(() => parseLibrary(bad)).toThrow(/documents\.0\.categorie/);
  });
  it("rejects duplicate ids", () => {
    const bad = { ...valid, documents: [valid.documents[0], valid.documents[0]] };
    expect(() => parseLibrary(bad)).toThrow(/double/);
  });
  it("search ignores accents and case", () => {
    const lib = parseLibrary(valid);
    expect(filterDocuments(lib.documents, "suap").map((d) => d.id)).toEqual(["gossuap", "gnr"]);
  });
  it("builds Cloudflare PDF links with encoded names", () => {
    expect(pdfUrl("GTO/A b.pdf", "https://x.r2.dev")).toBe("https://x.r2.dev/GTO/A%20b.pdf");
    expect(pdfUrl("https://y.fr/a.pdf", "https://x.r2.dev")).toBe("https://y.fr/a.pdf");
  });
});
