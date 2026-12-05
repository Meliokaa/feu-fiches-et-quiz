// Smoke-filled building search: pure rules, no React or rendering.
export const FLOOR = 0;
export const WALL = 1;
export const OBSTACLE = 2;

export interface Pt { x: number; y: number }
export interface GameMap {
  w: number;
  h: number;
  cells: Uint8Array;
  room: Int16Array;
  exit: Pt;
  victim: Pt;
}

export const DIRS: readonly Pt[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

// Feel constants (per second unless noted).
export const TUNING = {
  WALK_STEP: 0.24, // s per tile
  CARRY_STEP_MULT: 1.6,
  AIR_BASE: 0.35,
  AIR_CARRY: 0.6,
  AIR_STRESS: 0.3,
  STRESS_BASE: 1.8,
  STRESS_TIME: 0.012, // extra walking stress per second spent inside
  STRESS_NO_CONTACT: 4,
  STRESS_CARRY: 1.6,
  STRESS_LOW_AIR: 1.5, // extra when air < 50 %, doubled under the retreat threshold
  STRESS_REST: 1.5, // only while touching the wall
  STRESS_BUMP: 6, // per bump
  PANIC_LEVEL: 65, // above: slower steps and stumbling
  PANIC_STEP_MULT: 1.35,
  TALK_RELIEF: 14,
  TALK_DECAY: 0.75, // each talk is less effective than the previous one
  TALK_MIN: 5,
  TALK_COOLDOWN: 9,
  TALK_AIR: 2,
  RECON_TIME: 4,
  RECON_AIR: 4,
  RECON_STRESS: 8,
  RETREAT_AIR: 35,
};

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellAt(m: GameMap, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return WALL;
  return m.cells[y * m.w + x] ?? WALL;
}
export const isSolid = (m: GameMap, x: number, y: number) => cellAt(m, x, y) !== FLOOR;

function bfs(cells: Uint8Array, w: number, h: number, start: Pt): Int32Array {
  const dist = new Int32Array(w * h).fill(-1);
  const q: number[] = [start.y * w + start.x];
   dist[start.y * w + start.x] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (c === undefined) continue;
    const cx = c % w, cy = (c - cx) / w;
    for (const d of DIRS) {
      const nx = cx + d.x, ny = cy + d.y;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx;
      if (dist[n] !== -1 || cells[n] !== FLOOR) continue;
      dist[n] = (dist[c] ?? 0) + 1;
      q.push(n);
    }
  }
  return dist;
}

export function generateMap(seed: number, w = 31, h = 25): GameMap {
  const r = rng(seed);
  const ri = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const cells = new Uint8Array(w * h).fill(FLOOR);
  const room = new Int16Array(w * h).fill(-1);
  for (let x = 0; x < w; x++) { cells[x] = WALL; cells[(h - 1) * w + x] = WALL; }
  for (let y = 0; y < h; y++) { cells[y * w] = WALL; cells[y * w + w - 1] = WALL; }
  const doors = new Set<number>();
  const leaves: { x0: number; y0: number; x1: number; y1: number }[] = [];

  const split = (x0: number, y0: number, x1: number, y1: number, depth: number) => {
    const rw = x1 - x0 + 1, rh = y1 - y0 + 1;
    const canV = rw >= 9, canH = rh >= 9;
    if ((!canV && !canH) || (depth > 2 && r() < 0.25)) { leaves.push({ x0, y0, x1, y1 }); return; }
    const vertical = canV && (!canH || rw > rh || (rw === rh && r() < 0.5));
    for (let tries = 0; tries < 12; tries++) {
      if (vertical) {
        const s = ri(x0 + 3, x1 - 3);
        if (doors.has((y0 - 1) * w + s) || doors.has((y1 + 1) * w + s)) continue;
        for (let y = y0; y <= y1; y++) cells[y * w + s] = WALL;
        const dy = ri(y0, y1);
        cells[dy * w + s] = FLOOR; doors.add(dy * w + s);
        split(x0, y0, s - 1, y1, depth + 1); split(s + 1, y0, x1, y1, depth + 1);
        return;
      } else {
        const s = ri(y0 + 3, y1 - 3);
        if (doors.has(s * w + x0 - 1) || doors.has(s * w + x1 + 1)) continue;
        for (let x = x0; x <= x1; x++) cells[s * w + x] = WALL;
        const dx = ri(x0, x1);
        cells[s * w + dx] = FLOOR; doors.add(s * w + dx);
        split(x0, y0, x1, s - 1, depth + 1); split(x0, s + 1, x1, y1, depth + 1);
        return;
      }
    }
    leaves.push({ x0, y0, x1, y1 });
  };
  split(1, 1, w - 2, h - 2, 0);
  leaves.forEach((l, i) => { for (let y = l.y0; y <= l.y1; y++) for (let x = l.x0; x <= l.x1; x++) room[y * w + x] = i; });

  // Entrance on the bottom wall.
  const ex = ri(2, w - 3);
  const exit = { x: ex, y: h - 1 };
  cells[(h - 1) * w + ex] = FLOOR;
  if (cells[(h - 2) * w + ex] !== FLOOR) cells[(h - 2) * w + ex] = FLOOR;

  // Furniture, keeping every floor cell reachable.
  const reachableCount = () => { const d = bfs(cells, w, h, exit); let n = 0; for (const v of d) if (v >= 0) n++; return n; };
  let total = reachableCount();
  for (const l of leaves) {
    const n = ri(1, 3) + ((l.x1 - l.x0) * (l.y1 - l.y0) > 40 ? 2 : 0);
    for (let k = 0; k < n; k++) {
      const bw = ri(1, 2), bh = ri(1, 2);
      const fx = ri(l.x0, Math.max(l.x0, l.x1 - bw + 1)), fy = ri(l.y0, Math.max(l.y0, l.y1 - bh + 1));
      const placed: number[] = [];
      for (let y = fy; y < fy + bh && y <= l.y1; y++) for (let x = fx; x < fx + bw && x <= l.x1; x++) {
        const i = y * w + x;
        const nearDoor = [...doors].some((d) => Math.abs((d % w) - x) + Math.abs(Math.floor(d / w) - y) <= 1);
        if (cells[i] === FLOOR && !nearDoor && !(x === ex && y >= h - 3)) { cells[i] = OBSTACLE; placed.push(i); }
      }
      const now = reachableCount();
      if (now !== total - placed.length) placed.forEach((i) => (cells[i] = FLOOR));
      else total = now;
    }
  }

  const dist = bfs(cells, w, h, exit);
  let max = 0; for (const v of dist) max = Math.max(max, v);
  const far: number[] = [];
  dist.forEach((v, i) => { if (v >= max * 0.7 && cells[i] === FLOOR) far.push(i); });
  const vi = far[Math.floor(r() * far.length)] ?? 0;
  return { w, h, cells, room, exit, victim: { x: vi % w, y: Math.floor(vi / w) } };
}

export function reachable(m: GameMap, from: Pt, to: Pt): boolean {
  return (bfs(m.cells, m.w, m.h, from)[to.y * m.w + to.x] ?? -1) >= 0;
}

// Vague witness hint, relative to the entrance.
export function victimHint(m: GameMap): string {
  const dx = m.victim.x - m.exit.x;
  const side = Math.abs(dx) < m.w * 0.15 ? "plutôt dans l'axe de l'entrée" : dx < 0 ? "plutôt sur la gauche" : "plutôt sur la droite";
  const depth = m.victim.y < m.h * 0.4 ? "au fond du bâtiment" : "à mi-profondeur";
  return `Un témoin pense que la victime est ${depth}, ${side}. Rien n'est sûr.`;
}

export type Hand = "gauche" | "droite";
export interface Recon { kind: "cercle"; t: number; x: number; y: number; dir: number }
export interface Sim {
  map: GameMap;
  x: number; y: number; dir: number; hand: Hand;
  stress: number; air: number;
  carrying: boolean; moveCd: number; time: number; talkCd: number; talks: number;
  contact: boolean; contactLost: number; bumps: number;
  trail: Pt[]; recon: Recon | null;
  teammate: Pt;
  status: "playing" | "won" | "lost"; reason: string; retreat: boolean;
}
export interface Input { dir: number | null }

export function createSim(map: GameMap, hand: Hand): Sim {
  return {
    map, x: map.exit.x, y: map.exit.y, dir: 0, hand,
    stress: 10, air: 100, carrying: false, moveCd: 0, time: 0, talkCd: 0, talks: 0,
    contact: true, contactLost: 0, bumps: 0,
    trail: [{ ...map.exit }], teammate: { ...map.exit }, recon: null, status: "playing", reason: "", retreat: false,
  };
}

export function hasContact(s: Sim): boolean {
  // With a victim, the crew retreats along the guide line, not by wall-following.
  // Membership in the outbound trail avoids false wall-contact warnings in open rooms.
  if (s.carrying) return s.trail.some((p) => p.x === s.x && p.y === s.y);
  const side = DIRS[(s.dir + (s.hand === "gauche" ? 3 : 1)) % 4];
  const f = DIRS[s.dir];
  if (!side || !f) return false;
  const sx = s.x + side.x, sy = s.y + side.y;
  return isSolid(s.map, sx, sy) || isSolid(s.map, sx + f.x, sy + f.y) || isSolid(s.map, sx - f.x, sy - f.y);
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));

export const talkRelief = (talks: number) => Math.max(TUNING.TALK_MIN, TUNING.TALK_RELIEF * TUNING.TALK_DECAY ** talks);

/** Stress change per second: walking, time inside, lost wall contact, carrying and low air all add up. */
export function stressRate(s: Pick<Sim, "contact" | "carrying" | "air" | "time">, moving: boolean): number {
  const lowAir = s.air < 50 ? TUNING.STRESS_LOW_AIR * (s.air <= TUNING.RETREAT_AIR ? 2 : 1) : 0;
  if (!moving) return lowAir + (s.contact ? -TUNING.STRESS_REST : TUNING.STRESS_NO_CONTACT / 2);
  return TUNING.STRESS_BASE + TUNING.STRESS_TIME * s.time + (s.contact ? 0 : TUNING.STRESS_NO_CONTACT) + (s.carrying ? TUNING.STRESS_CARRY : 0) + lowAir;
}

export function talk(s: Sim): boolean {
  if (s.status !== "playing" || s.talkCd > 0) return false;
  s.stress = clamp(s.stress - talkRelief(s.talks));
  s.talks++;
  s.talkCd = TUNING.TALK_COOLDOWN;
  s.air = clamp(s.air - TUNING.TALK_AIR);
  return true;
}

export function startRecon(s: Sim): boolean {
  if (s.status !== "playing" || s.recon) return false;
  s.recon = { kind: "cercle", t: TUNING.RECON_TIME, x: s.x, y: s.y, dir: s.dir };
  s.air = clamp(s.air - TUNING.RECON_AIR);
  s.stress = clamp(s.stress + TUNING.RECON_STRESS);
  return true;
}

export function step(s: Sim, input: Input, rawDt: number) {
  if (s.status !== "playing") return;
  const dt = Math.min(rawDt, 0.05);
  s.time += dt;
  s.moveCd -= dt;
  s.talkCd = Math.max(0, s.talkCd - dt);
  if (s.recon) { s.recon.t -= dt; if (s.recon.t <= 0) s.recon = null; }

  const moving = input.dir !== null && !s.recon;
  if (moving && s.moveCd <= 0 && input.dir !== null) {
    s.dir = input.dir;
    const d = DIRS[input.dir];
    if (!d) return;
    const nx = s.x + d.x, ny = s.y + d.y;
    let cd = TUNING.WALK_STEP;
    if (s.carrying) cd *= TUNING.CARRY_STEP_MULT;
    if (s.stress > TUNING.PANIC_LEVEL) cd *= TUNING.PANIC_STEP_MULT;
    if (!isSolid(s.map, nx, ny)) {
      s.teammate = { x: s.x, y: s.y };
      s.x = nx; s.y = ny;
      const last = s.trail[s.trail.length - 1];
      if (!s.carrying && (!last || last.x !== nx || last.y !== ny)) s.trail.push({ x: nx, y: ny });
      if (!s.carrying && nx === s.map.victim.x && ny === s.map.victim.y) s.carrying = true;
    } else {
      s.stress = clamp(s.stress + TUNING.STRESS_BUMP);
      s.bumps++;
    }
    s.moveCd = cd;
  }
  s.contact = hasContact(s);
  if (moving && !s.contact) s.contactLost += dt;

  s.air = clamp(s.air - (TUNING.AIR_BASE + (s.carrying ? TUNING.AIR_CARRY : 0) + (s.stress > 70 ? TUNING.AIR_STRESS : 0)) * dt);
  s.stress = clamp(s.stress + stressRate(s, moving) * dt);
  if (s.air <= TUNING.RETREAT_AIR) s.retreat = true;

  if (s.carrying && s.x === s.map.exit.x && s.y === s.map.exit.y) { s.status = "won"; s.reason = "Victime évacuée !"; }
  else if (s.air <= 0) { s.status = "lost"; s.reason = "Air épuisé."; }
  else if (s.stress >= 100) { s.status = "lost"; s.reason = "Panique : le binôme a dû être extrait."; }
}

export interface ScoreInput { rescued: boolean; air: number; time: number; contactLost: number; bumps: number }
export function computeScore(i: ScoreInput): number {
  if (!i.rescued) return 100;
  return Math.max(0, Math.round(1300 + i.air * 8 - i.time * 2 - i.contactLost * 5 - i.bumps * 5));
}
