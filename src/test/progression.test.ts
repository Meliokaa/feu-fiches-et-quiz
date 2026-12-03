import { describe, expect, it } from "vitest";
import { FLOOR, cellAt, computeScore, generateMap, reachable } from "@/lib/progression/engine";
import { TOP_N, addScore, getScores, qualifies } from "@/lib/scores";

describe("progression map", () => {
  it("victim is reachable and far from the entrance", () => {
    for (let seed = 1; seed < 30; seed++) {
      const m = generateMap(seed);
      expect(cellAt(m, m.victim.x, m.victim.y)).toBe(FLOOR);
      expect(reachable(m, m.exit, m.victim)).toBe(true);
      expect(Math.abs(m.victim.x - m.exit.x) + Math.abs(m.victim.y - m.exit.y)).toBeGreaterThan(8);
    }
  });
  it("rescue scores more than a failure", () => {
    const base = { air: 20, time: 120, checklistErrors: 0, contactLost: 0, bumps: 0 };
    expect(computeScore({ ...base, rescued: true })).toBeGreaterThan(computeScore({ ...base, rescued: false }));
  });
});

describe("leaderboard", () => {
  it("keeps only the 10 best scores", () => {
    for (let i = 1; i <= 12; i++) addScore("t", `P${i}`, i * 10);
    const list = getScores("t");
    expect(list).toHaveLength(TOP_N);
    expect(list[0]?.score).toBe(120);
    expect(qualifies(list, 25)).toBe(false);
    expect(qualifies(list, 35)).toBe(true);
  });
});
