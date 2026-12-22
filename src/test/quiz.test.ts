import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { buildCustomQuestion, customQuestionError, emptyCustomDraft, redrawQuestion, correctLabel, isCorrect, parseQuizFile, quizIndexSchema, selectQuestions } from "@/lib/quiz";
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
  it.each(idx.fichiers)("%s offers difficult and hardcore single-choice questions", (f) => {
    const bank = parseQuizFile(f, JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));
    for (const niveau of ["difficile", "hardcore"] as const) {
      expect(bank.questions.some((q) => q.niveau === niveau && q.type === "qcm-unique")).toBe(true);
    }
  });
  it("uses globally unique question IDs", () => {
    const ids = idx.fichiers.flatMap((f) => parseQuizFile(f, JSON.parse(readFileSync(`${dir}/${f}`, "utf8"))).questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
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
  it("compression prolonged means strictly more than two hours", () => {
    const bank = parseQuizFile("go-ssuap.json", JSON.parse(readFileSync(`${dir}/go-ssuap.json`, "utf8")));
    const q = bank.questions.find((q) => q.id === "go-ssuap-compression-longue-duree");
    expect(q?.niveau).toBe("difficile");
    expect(q && correctLabel(q)).toBe("Strictement plus de 2 heures");
  });
  it("guide-line olive groups are 2.5 metres apart", () => {
    const bank = parseQuizFile("rdp-engagement-en-milieu-vicie.json", JSON.parse(readFileSync(`${dir}/rdp-engagement-en-milieu-vicie.json`, "utf8")));
    const q = bank.questions.find((q) => q.id === "rdp-engagement-olives-distance");
    expect(q?.niveau).toBe("difficile");
    expect(q && correctLabel(q)).toBe("2,5 mètres");
  });
  it("LSPCC rope diameter is 12 to 13 mm", () => {
    const bank = parseQuizFile("gto-sauvetage-et-mise-en-securite.json", JSON.parse(readFileSync(`${dir}/gto-sauvetage-et-mise-en-securite.json`, "utf8")));
    const q = bank.questions.find((q) => q.id === "gto-sauvetage-lspcc-diametre");
    expect(q?.niveau).toBe("difficile");
    expect(q && correctLabel(q)).toBe("12 à 13 mm");
  });
  it("the documented 300-bar filling condition is 15 degrees and hardcore", () => {
    const bank = parseQuizFile("gto-engagement-milieux-vicies.json", JSON.parse(readFileSync(`${dir}/gto-engagement-milieux-vicies.json`, "utf8")));
    const q = bank.questions.find((q) => q.id === "gto-engagement-ari-temperature-hardcore");
    expect(q?.niveau).toBe("hardcore");
    expect(q && correctLabel(q)).toBe("15 °C");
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
  it("chosen chapters narrow only the document that declares them", () => {
    const mk = (id: string, document: string, theme?: string): Question => ({ ...base, id, document, type: "vrai-faux", reponse: true, ...(theme ? { theme } : {}) });
    const qs = [mk("g1", "g", "iv-b"), mk("g2", "g", "v-c"), mk("o1", "o")];
    const r = selectQuestions(qs, { documents: ["g", "o"], niveaux: ["facile"], types: ["vrai-faux"], nombre: 10, themes: { g: ["v-c"] } });
    expect(r.map((q) => q.id).sort()).toEqual(["g2", "o1"]);
  });
  it("a file that declares chapters rejects a question outside them", () => {
    const file = { document: "g", themes: [{ id: "iv-b", titre: "IV-B" }], questions: [{ ...base, document: "g", type: "vrai-faux", reponse: true, theme: "zz" }] };
    expect(() => parseQuizFile("g.json", file)).toThrow(/theme/);
  });
  it("redrawing swaps one question for an unused one from the same settings", () => {
    const mk = (id: string): Question => ({ ...base, id, type: "vrai-faux", reponse: true });
    const pool = ["a", "b", "c"].map(mk);
    const r = redrawQuestion(pool, [mk("a"), mk("b")], 0);
    expect(r?.map((q) => q.id)).toEqual(["c", "b"]);
    expect(redrawQuestion(pool, pool, 0)).toBeNull();
  });
  it("an added question needs its answer and a justification before joining the quiz", () => {
    const d = { ...emptyCustomDraft, enonce: "Pression ?", choix: ["200 bar", " ", "300 bar"] };
    expect(customQuestionError({ ...d, enonce: " " }, "question")).not.toBeNull();
    expect(customQuestionError(d, "question")).toBeNull();
    expect(customQuestionError(d, "corrige")).toMatch(/bonne réponse/);
    expect(customQuestionError({ ...d, bonnes: [1] }, "corrige")).toMatch(/justification/);
    const ok = { ...d, bonnes: [1], explication: "Voir la notice." };
    expect(customQuestionError(ok, "corrige")).toBeNull();
    const q = buildCustomQuestion(ok, "perso-1", "doc");
    expect(correctLabel(q)).toBe("300 bar");
    expect(q.explication).toBe("Voir la notice.");
  });
});
