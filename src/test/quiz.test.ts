import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { isCorrect, parseQuizFile, quizIndexSchema, selectQuestions } from "@/lib/quiz";
import type { Question } from "@/lib/quiz-schema";

const dir = "public/data/quiz";
const lib = JSON.parse(readFileSync("public/data/library.json", "utf8")) as { documents: { id: string }[] };

describe("quiz files", () => {
  const idx = quizIndexSchema.parse(JSON.parse(readFileSync(`${dir}/index.json`, "utf8")));
  it("index lists every quiz file", () => {
    expect([...idx.fichiers].sort()).toEqual(readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json").sort());
  });
  it.each(idx.fichiers)("%s is valid and matches a library document", (f) => {
    const q = parseQuizFile(f, JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));
    expect(lib.documents.some((d) => d.id === q.document)).toBe(true);
  });
});

describe("quiz rules", () => {
  it("300-bar ARI is a precise easy question", () => {
    const bank = parseQuizFile("rdp-engagement-en-milieu-vicie.json", JSON.parse(readFileSync(`${dir}/rdp-engagement-en-milieu-vicie.json`, "utf8")));
    const q = bank.questions.find((q) => q.id === "rdp-engagement-en-milieu-vicie-q01");
    if (!q) throw new Error("Question pression ARI absente");
    expect(q.niveau).toBe("facile");
    expect(isCorrect(q, "300 bars")).toBe(true);
    expect(isCorrect(q, "200 bars")).toBe(false);
  });
  it("systolic and diastolic pressure names are moderate and both required", () => {
    const bank = parseQuizFile("go-ssuap.json", JSON.parse(readFileSync(`${dir}/go-ssuap.json`, "utf8")));
    const q = bank.questions.find((q) => q.id === "go-ssuap-pa-deux-valeurs");
    if (!q || q.type !== "qcm-multiple") throw new Error("Question PA absente");
    expect(q.niveau).toBe("modere");
    expect(q.reponses.map((i) => q.choix[i])).toEqual(["Systolique", "Diastolique"]);
    expect(isCorrect(q, [0, 1])).toBe(true);
    expect(isCorrect(q, [0])).toBe(false);
  });
  const base = { id: "x", document: "d", niveau: "facile" as const, enonce: "?", explication: "", source: "" };
  it("short answers ignore case and accents", () => {
    const q: Question = { ...base, type: "reponse-courte", reponsesAcceptees: ["Échelle"] };
    expect(isCorrect(q, "  echelle ")).toBe(true);
    expect(isCorrect(q, "")).toBe(false);
    expect(isCorrect(q, null)).toBe(false);
  });
  it("multiple choice needs exactly all correct answers", () => {
    const q: Question = { ...base, type: "qcm-multiple", choix: ["a", "b", "c"], reponses: [0, 2] };
    expect(isCorrect(q, [2, 0])).toBe(true);
    expect(isCorrect(q, [0])).toBe(false);
    expect(isCorrect(q, [0, 1, 2])).toBe(false);
  });
  it("selection respects documents, levels, types and count", () => {
    const qs: Question[] = [1, 2, 3, 4].map((i) => ({ ...base, id: `q${i}`, document: i < 4 ? "a" : "b", type: "vrai-faux", reponse: true }));
    const r = selectQuestions(qs, { documents: ["a"], niveaux: ["facile"], types: ["vrai-faux"], nombre: 2 });
    expect(r).toHaveLength(2);
    expect(r.every((q) => q.document === "a")).toBe(true);
  });
});
