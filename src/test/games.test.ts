import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ORDER_ERROR_PENALTY_SECONDS, ORDER_ROUND_COUNT, ORDER_ROUND_SECONDS, RAPID_CORRECT_BONUS_SECONDS, buildOptions, orderDeadlineAfterError, orderRoundScore, rafalePoints, rapidDeadlineAfterAnswer, selectOrderRounds } from "@/lib/games/scoring";
import { gameSchemas, parseGame, type QuickGameId } from "@/lib/games/content";
import { TUNING, createSim, stressRate, talkRelief, generateMap, startRecon, talk } from "@/lib/progression/engine";
import { bilanCategoryIndex } from "@/lib/games/bilan";

describe("quick game scoring", () => {
  it("source LDT uses semi-rigid hoses without an intermediate division", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    const ldt = data.etablissements.find((e) => e.type === "LDT");
    expect(ldt?.sequence).toEqual(["engin", "semi-rigides", "lance-ldt"]);
  });
  it("direct LDV is a valid source variant without a division", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    expect(data.etablissements.some((e) => e.type === "LDV" && e.sequence.join(",") === "engin,souples-45,lance-ldv")).toBe(true);
  });
  it("division d'attaque en prolongation keeps the documented division d'alimentation", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    const round = data.etablissements.find((e) => e.nom.includes("division d’attaque en prolongation"));
    expect(round?.sequence).toEqual(["engin", "ligne-70", "division-alimentation", "ligne-70-prolongation", "division-attaque", "souples-45", "lance-ldv"]);
  });
  it("établissement express offers ten documented missions", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    expect(data.etablissements).toHaveLength(10);
  });
  it("établissement express groups pieces into all five families", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    expect(new Set(data.pieces.map((p) => p.famille))).toEqual(new Set(["sources", "tuyaux", "distribution", "projection", "accessoires"]));
    expect(data.etablissements.find((e) => e.nom.includes("LDT hissée"))?.accessoires).toEqual(["commande"]);
  });
  it("wet-column attack starts at the fixed building pump, not an engine", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    const round = data.etablissements.find((e) => e.nom === "Attaque sur colonne humide");
    expect(round?.sequence[0]).toBe("pompe-fixe");
    expect(round?.sequence).not.toContain("engin");
  });
  it("forcing equipment follows the source wording instead of imposing a Halligan", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    expect(data.pieces.some((p) => p.id === "outil-forcement")).toBe(true);
    expect(data.pieces.some((p) => p.label.toLowerCase().includes("halligan"))).toBe(false);
  });
  it("raccord mystère now offers twelve sourced photographs", () => {
    const data = parseGame("raccord-mystere", "raccord-mystere.json", JSON.parse(readFileSync("public/data/games/raccord-mystere.json", "utf8")));
    expect(data.materiels).toHaveLength(12);
    expect(data.materiels.every((m) => m.image?.startsWith("https://") && m.source.length > 0)).toBe(true);
  });
  it("walking alone requires secondary triage, not automatic indemne classification", () => {
    const data = parseGame("triage", "triage.json", JSON.parse(readFileSync("public/data/games/triage.json", "utf8")));
    expect(data.victimes[5]?.categorie).toBe("Tri secondaire nécessaire");
    expect(data.victimes[3]?.categorie).toBe("Blessé léger");
    expect(data.victimes[4]?.categorie).toBe("Décès suspecté");
  });
  const bilan = parseGame("bilan-suap", "bilan-suap.json", JSON.parse(readFileSync("public/data/games/bilan-suap.json", "utf8")));
  it.each([["garrot", "uv"], ["securite", "circ"], ["antecedents", "comp"], ["saignement", "surv"], ["avis", "trans"]])("classifies %s in %s", (id, category) => {
    const action = bilan.actions.find((a) => a.id === id);
    expect(action).toBeDefined();
    if (!action) throw new Error(`Action absente : ${id}`);
    expect(bilan.categories[bilanCategoryIndex(bilan, action)]?.id).toBe(category);
  });
  it("rejects actions referring to a nonexistent bilan", () => {
    expect(() => parseGame("bilan-suap", "bilan-suap.json", { ...bilan, actions: [{ id: "x", label: "x", source: "GO SSUAP III-B", categorie: "inconnu" }] })).toThrow("actions.0.categorie");
  });
  it("rapid games start short and every correct answer adds exactly three seconds", () => {
    for (const [id, duree] of [["vrai-faux", 30], ["bilan-suap", 45], ["plaques-danger", 30], ["triage", 30], ["raccord-mystere", 30]] as const) {
      const data = parseGame(id, `${id}.json`, JSON.parse(readFileSync(`public/data/games/${id}.json`, "utf8")));
      expect(data.duree).toBe(duree);
    }
    expect(RAPID_CORRECT_BONUS_SECONDS).toBe(3);
    expect(rapidDeadlineAfterAnswer(10_000, true)).toBe(13_000);
    expect(rapidDeadlineAfterAnswer(10_000, false)).toBe(10_000);
  });
  it("établissement express draws three rounds and each mistake removes five seconds", () => {
    const data = parseGame("etablissement-express", "etablissement-express.json", JSON.parse(readFileSync("public/data/games/etablissement-express.json", "utf8")));
    expect(ORDER_ROUND_COUNT).toBe(3);
    expect(ORDER_ROUND_SECONDS).toBe(45);
    expect(ORDER_ERROR_PENALTY_SECONDS).toBe(5);
    expect(selectOrderRounds(data.etablissements, () => 0.5)).toHaveLength(3);
    expect(orderDeadlineAfterError(45_000)).toBe(40_000);
  });
  it("streak bonus grows with consecutive answers, wrong answers score 0", () => {
    expect(rafalePoints(true, 0)).toBe(100);
    expect(rafalePoints(true, 3)).toBeGreaterThan(rafalePoints(true, 0));
    expect(rafalePoints(false, 5)).toBe(0);
  });
  it("faster, cleaner rounds score more", () => {
    expect(orderRoundScore(5, 0)).toBeGreaterThan(orderRoundScore(10, 0));
    expect(orderRoundScore(5, 0)).toBeGreaterThan(orderRoundScore(5, 2));
  });
  it("options contain the answer once", () => {
    const o = buildOptions("b", ["a", "b", "c", "d", "e"]);
    expect(o.options).toHaveLength(4);
    expect(o.options[o.answer]).toBe("b");
  });
  it("every content file is valid", () => {
    for (const id of Object.keys(gameSchemas) as QuickGameId[]) {
      const f = `public/data/games/${id}.json`;
      expect(() => parseGame(id, f, JSON.parse(readFileSync(f, "utf8")))).not.toThrow();
    }
  });
});

describe("progression actions", () => {
  it("circle recon costs air and adds stress", () => {
    const s = createSim(generateMap(3), "gauche");
    startRecon(s);
    expect(s.air).toBeLessThan(100);
    expect(s.stress).toBeGreaterThan(10);
  });
  it("talking lowers stress but costs air", () => {
    const s = createSim(generateMap(3), "gauche");
    s.stress = 50;
    talk(s);
    expect(s.stress).toBe(50 - TUNING.TALK_RELIEF);
    s.talkCd = 0; s.stress = 50; talk(s);
    expect(s.stress).toBeCloseTo(50 - talkRelief(1));
    expect(talkRelief(1)).toBeLessThan(TUNING.TALK_RELIEF);
    expect(s.air).toBe(100 - 2 * TUNING.TALK_AIR);
  });
});

describe("progression stress", () => {
  const base = { contact: true, carrying: false, air: 100, time: 0 };
  it("rises faster the longer you stay inside", () => expect(stressRate({ ...base, time: 120 }, true)).toBeGreaterThan(stressRate(base, true)));
  it("rises when air gets low", () => expect(stressRate({ ...base, air: 30 }, true)).toBeGreaterThan(stressRate({ ...base, air: 45 }, true)));
  it("only calms down when stopped against the wall", () => {
    expect(stressRate(base, false)).toBeLessThan(0);
    expect(stressRate({ ...base, contact: false }, false)).toBeGreaterThan(0);
  });
});
