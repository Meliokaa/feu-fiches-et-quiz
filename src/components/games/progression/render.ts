import { DIRS, FLOOR, OBSTACLE, WALL, cellAt, type GameMap, type Sim } from "@/lib/progression/engine";

const T = 34;
let dark: HTMLCanvasElement | null = null;

// Pseudo-3D top-down: walls are extruded away from the camera centre.
export function drawScene(ctx: CanvasRenderingContext2D, s: Sim, W: number, H: number, time: number) {
  const m = s.map;
  const cx = W / 2, cy = H / 2;
  const ox = cx - (s.x + 0.5) * T, oy = cy - (s.y + 0.5) * T;
  ctx.fillStyle = "#141414";
  ctx.fillRect(0, 0, W, H);
  const x0 = Math.max(0, Math.floor(-ox / T) - 1), x1 = Math.min(m.w - 1, Math.ceil((W - ox) / T) + 1);
  const y0 = Math.max(0, Math.floor(-oy / T) - 1), y1 = Math.min(m.h, Math.ceil((H - oy) / T) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (cellAt(m, x, y) === FLOOR || (x === m.exit.x && y === m.exit.y)) {
      ctx.fillStyle = (x + y) % 2 ? "#3a3530" : "#36312c";
      ctx.fillRect(ox + x * T, oy + y * T, T, T);
    }
  }
  // exit
  ctx.fillStyle = "#2f6b3a";
  ctx.fillRect(ox + m.exit.x * T, oy + m.exit.y * T, T, T);

  // guide line
  ctx.strokeStyle = "#f2c230"; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
  ctx.beginPath();
  s.trail.forEach((p, i) => { const px = ox + (p.x + 0.5) * T, py = oy + (p.y + 0.5) * T; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
  ctx.stroke(); ctx.setLineDash([]);

  // victim
  if (!s.carrying) {
    const vx = ox + (m.victim.x + 0.5) * T, vy = oy + (m.victim.y + 0.5) * T;
    ctx.fillStyle = "#c9a27e"; ctx.beginPath(); ctx.arc(vx - 9, vy, 6, 0, 7); ctx.fill();
    ctx.fillStyle = "#4b6fa8"; ctx.fillRect(vx - 4, vy - 6, 16, 12);
  }

  // extruded blocks
  const blocks: { x: number; y: number; h: number; c: number }[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = cellAt(m, x, y);
    if (c === WALL && !(x === m.exit.x && y === m.exit.y)) blocks.push({ x, y, h: 0.22, c });
    else if (c === OBSTACLE) blocks.push({ x, y, h: 0.1, c });
  }
  const off = (b: { x: number; y: number }, k: number) => {
    const bx = ox + b.x * T, by = oy + b.y * T;
    return [bx + (bx + T / 2 - cx) * k, by + (by + T / 2 - cy) * k] as const;
  };
  blocks.sort((a, b) => Math.hypot(ox + b.x * T - cx, oy + b.y * T - cy) - Math.hypot(ox + a.x * T - cx, oy + a.y * T - cy));
  for (const b of blocks) {
    for (let i = 0; i <= 4; i++) {
      const [px, py] = off(b, (b.h * i) / 4);
      ctx.fillStyle = b.c === WALL ? (i === 4 ? "#8d8781" : "#55504b") : i === 4 ? "#8a5a35" : "#5a3a22";
      ctx.fillRect(px, py, T, T);
    }
  }

  // teammate & player
  const mate = s.trail[s.trail.length - 2] ?? s.trail[0];
  if (mate) drawFF(ctx, ox + (mate.x + 0.5) * T, oy + (mate.y + 0.5) * T, s.dir, "#2f4f8f");
  drawFF(ctx, cx, cy, s.dir, "#b8262b");
  if (s.carrying) { ctx.fillStyle = "#4b6fa8"; ctx.fillRect(cx - 7, cy + 6, 14, 8); }

  // smoke + darkness
  if (!dark) dark = document.createElement("canvas");
  if (dark.width !== W || dark.height !== H) { dark.width = W; dark.height = H; }
  const d = dark.getContext("2d")!;
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, W, H);
  d.fillStyle = "rgba(6,6,8,0.97)";
  d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, a: number) => {
    const g = d.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill();
  };
  const flick = 1 + Math.sin(time * 9) * 0.02 + Math.sin(time * 23) * 0.015;
  hole(cx, cy, T * (2.6 - s.stress * 0.008) * flick, 1);
  if (s.recon) {
    const prog = 1 - s.recon.t / 4;
    if (s.recon.kind === "ligne") {
      const dd = DIRS[s.recon.dir]!;
      let px = s.recon.x, py = s.recon.y, n = 0;
      while (cellAt(m, px + dd.x, py + dd.y) !== WALL && n < 14 * prog + 1) { px += dd.x; py += dd.y; n++; hole(ox + (px + 0.5) * T, oy + (py + 0.5) * T, T * 1.4, 0.85); }
    } else {
      const id = m.room[s.recon.y * m.w + s.recon.x] ?? -1;
      if (id >= 0) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
        if (m.room[y * m.w + x] === id && Math.random() < 0.9) hole(ox + (x + 0.5) * T, oy + (y + 0.5) * T, T * 1.1 * Math.min(1, prog * 2), 0.6);
    }
  }
  ctx.drawImage(dark, 0, 0);
  // drifting smoke
  for (let i = 0; i < 6; i++) {
    const sx = (Math.sin(time * 0.13 + i * 2.1) * 0.5 + 0.5) * W, sy = (Math.cos(time * 0.11 + i * 1.7) * 0.5 + 0.5) * H;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.35);
    g.addColorStop(0, "rgba(120,115,110,0.09)"); g.addColorStop(1, "rgba(120,115,110,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}

function drawFF(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, color: string) {
  const d = DIRS[dir]!;
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
  ctx.fillStyle = "#e8e2d0"; ctx.beginPath(); ctx.arc(x + d.x * 6, y + d.y * 6, 4, 0, 7); ctx.fill();
}

// Floor plan shown at briefing (no victim).
export function drawPlan(ctx: CanvasRenderingContext2D, m: GameMap, W: number) {
  const t = W / m.w;
  ctx.fillStyle = "#f4f1ea"; ctx.fillRect(0, 0, W, t * m.h);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const c = cellAt(m, x, y);
    if (c === WALL) { ctx.fillStyle = "#33404d"; ctx.fillRect(x * t, y * t, t + 0.5, t + 0.5); }
    else if (c === OBSTACLE) { ctx.fillStyle = "#c9b79c"; ctx.fillRect(x * t + 1, y * t + 1, t - 2, t - 2); }
  }
  ctx.fillStyle = "#2f8a46"; ctx.fillRect(m.exit.x * t, m.exit.y * t, t, t);
}
