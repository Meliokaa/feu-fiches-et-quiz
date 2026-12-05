import { describe, expect, it } from "vitest";
import { FLOOR, WALL, cellAt, computeScore, createSim, generateMap, hasContact, reachable, step, talk, type GameMap } from "@/lib/progression/engine";
import { TOP_N, addScore, getScores, qualifies } from "@/lib/scores";

describe("progression map", () => {
  it("teammate follows every return step while carrying, without changing the guide line", () => {
    const cells = new Uint8Array(25).fill(WALL);
    for (let y = 1; y <= 4; y++) cells[y * 5 + 2] = FLOOR;
    const map: GameMap = { w: 5, h: 5, cells, room: new Int16Array(25), exit: { x: 2, y: 4 }, victim: { x: 2, y: 1 } };
    const s = createSim(map, "gauche");
    for (let i = 0; i < 3; i++) { s.moveCd = 0; step(s, { dir: 0 }, 0.05); }
    expect(s.carrying).toBe(true);
    const guide = [...s.trail];
    for (let y = 2; y <= 4; y++) {
      s.moveCd = 0; step(s, { dir: 2 }, 0.05);
      expect(s.teammate).toEqual({ x: 2, y: y - 1 });
      expect(s.trail).toEqual(guide);
    }
    expect(s.status).toBe("won");
    expect(hasContact(s)).toBe(true);
    s.x = 1; s.y = 1;
    expect(hasContact(s)).toBe(false);
  });
  it("can talk while evacuating the victim to lower stress at an air cost", () => {
    const s = createSim(generateMap(2), "gauche");
    s.carrying = true; s.stress = 70;
    expect(talk(s)).toBe(true);
    expect(s.stress).toBeLessThan(70);
    expect(s.air).toBeLessThan(100);
  });
  it("victim is reachable and far from the entrance", () => {
    for (let seed = 1; seed < 30; seed++) {
      const m = generateMap(seed);
      expect(cellAt(m, m.victim.x, m.victim.y)).toBe(FLOOR);
      expect(reachable(m, m.exit, m.victim)).toBe(true);
      expect(Math.abs(m.victim.x - m.exit.x) + Math.abs(m.victim.y - m.exit.y)).toBeGreaterThan(8);
    }
  });
  it("rescue scores more than a failure", () => {
    const base = { air: 20, time: 120, contactLost: 0, bumps: 0 };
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
