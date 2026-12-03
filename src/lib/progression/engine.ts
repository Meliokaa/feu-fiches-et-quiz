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
  SPRINT_STEP: 0.13,
  CARRY_STEP_MULT: 1.6,
  AIR_BASE: 0.35,
  AIR_SPRINT: 0.9,
  AIR_CARRY: 0.45,
  AIR_STRESS: 0.3,
  FATIGUE_SPRINT: 14,
  FATIGUE_WALK: 0.6,
  FATIGUE_CARRY: 3.5,
  FATIGUE_REST: 7,
  STRESS_BASE: 0.6,
  STRESS_NO_CONTACT: 2.2,
  STRESS_CARRY: 0.8,
  STRESS_REST: 3,
  STRESS_BUMP: 3, // per bump
  TALK_RELIEF: 18,
  TALK_COOLDOWN: 6,
  RECON_TIME: 4,
  RECON_AIR: 1.5,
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
  dist[q[0]!] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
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
export interface Recon { kind: "ligne" | "cercle"; t: number; x: number; y: number; dir: number }
export interface Sim {
  map: GameMap;
  x: number; y: number; dir: number; hand: Hand;
  stress: number; fatigue: number; air: number;
  carrying: boolean; moveCd: number; time: number; talkCd: number;
  contact: boolean; contactLost: number; bumps: number;
  trail: Pt[]; recon: Recon | null;
  status: "playing" | "won" | "lost"; reason: string; retreat: boolean;
}
export interface Input { dir: number | null; sprint: boolean }

export function createSim(map: GameMap, hand: Hand): Sim {
  return {
    map, x: map.exit.x, y: map.exit.y, dir: 0, hand,
    stress: 10, fatigue: 0, air: 100, carrying: false, moveCd: 0, time: 0, talkCd: 0,
    contact: true, contactLost: 0, bumps: 0,
    trail: [{ ...map.exit }], recon: null, status: "playing", reason: "", retreat: false,
  };
}

export function hasContact(s: Sim): boolean {
  const side = DIRS[(s.dir + (s.hand === "gauche" ? 3 : 1)) % 4]!;
  const f = DIRS[s.dir]!;
  const sx = s.x + side.x, sy = s.y + side.y;
  return isSolid(s.map, sx, sy) || isSolid(s.map, sx + f.x, sy + f.y) || isSolid(s.map, sx - f.x, sy - f.y);
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));

export function talk(s: Sim): boolean {
  if (s.status !== "playing" || s.talkCd > 0) return false;
  s.stress = clamp(s.stress - TUNING.TALK_RELIEF);
  s.talkCd = TUNING.TALK_COOLDOWN;
  return true;
}

export function startRecon(s: Sim, kind: Recon["kind"]): boolean {
  if (s.status !== "playing" || s.recon) return false;
  s.recon = { kind, t: TUNING.RECON_TIME, x: s.x, y: s.y, dir: s.dir };
  s.air = clamp(s.air - TUNING.RECON_AIR);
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
  const sprinting = moving && input.sprint && s.fatigue < 95;
  if (moving && s.moveCd <= 0 && input.dir !== null) {
    s.dir = input.dir;
    const d = DIRS[input.dir]!;
    const nx = s.x + d.x, ny = s.y + d.y;
    let cd = sprinting ? TUNING.SPRINT_STEP : TUNING.WALK_STEP;
    if (s.carrying) cd *= TUNING.CARRY_STEP_MULT;
    if (s.fatigue > 80) cd *= 1.3;
    if (!isSolid(s.map, nx, ny)) {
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

  s.air = clamp(s.air - (TUNING.AIR_BASE + (sprinting ? TUNING.AIR_SPRINT : 0) + (s.carrying ? TUNING.AIR_CARRY : 0) + (s.stress > 70 ? TUNING.AIR_STRESS : 0)) * dt);
  s.fatigue = clamp(s.fatigue + (sprinting ? TUNING.FATIGUE_SPRINT : moving ? TUNING.FATIGUE_WALK + (s.carrying ? TUNING.FATIGUE_CARRY : 0) : -TUNING.FATIGUE_REST) * dt);
  s.stress = clamp(s.stress + (moving ? TUNING.STRESS_BASE + (s.contact ? 0 : TUNING.STRESS_NO_CONTACT) + (s.carrying ? TUNING.STRESS_CARRY : 0) : -TUNING.STRESS_REST) * dt);
  if (s.air <= TUNING.RETREAT_AIR) s.retreat = true;

  if (s.carrying && s.x === s.map.exit.x && s.y === s.map.exit.y) { s.status = "won"; s.reason = "Victime évacuée !"; }
  else if (s.air <= 0) { s.status = "lost"; s.reason = "Air épuisé."; }
  else if (s.stress >= 100) { s.status = "lost"; s.reason = "Panique : le binôme a dû être extrait."; }
}

export interface ScoreInput { rescued: boolean; air: number; time: number; checklistErrors: number; contactLost: number; bumps: number }
export function computeScore(i: ScoreInput): number {
  const prep = Math.max(0, 300 - i.checklistErrors * 50);
  if (!i.rescued) return Math.round(prep / 3);
  return Math.max(0, Math.round(1000 + prep + i.air * 8 - i.time * 2 - i.contactLost * 5 - i.bumps * 5));
}
