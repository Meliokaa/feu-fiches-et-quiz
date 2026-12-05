import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildOptions, orderRoundScore, rafalePoints } from "@/lib/games/scoring";
import { gameSchemas, parseGame, type QuickGameId } from "@/lib/games/content";
import { TUNING, createSim, stressRate, talkRelief, generateMap, startRecon, talk } from "@/lib/progression/engine";

describe("quick game scoring", () => {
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
