import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CheckCircle2, Radio } from "lucide-react";
import { ExempleBanner } from "@/components/app/ExempleBanner";
import { Button } from "@/components/ui/button";
import { Leaderboard } from "@/components/games/Leaderboard";
import type { ProgressionContent } from "@/lib/progression/content";
import { computeScore, createSim, generateMap, startRecon, step, talk, victimHint, type Hand, type Sim } from "@/lib/progression/engine";
import { drawPlan, drawScene } from "./render";

type Phase = "brief" | "checklist" | "croise" | "play" | "end";

export function Progression({ content }: { content: ProgressionContent }) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const map = useMemo(() => generateMap(seed), [seed]);
  const [phase, setPhase] = useState<Phase>("brief");
  const [hand, setHand] = useState<Hand>("gauche");
  const [signal, setSignal] = useState("");
  const [result, setResult] = useState<{ score: number; sim: Sim } | null>(null);

  const restart = () => { setSeed(Math.floor(Math.random() * 1e9)); setPhase("brief"); setSignal(""); setResult(null); };

  return (
    <div className="space-y-4">
      {content.exemple && <ExempleBanner />}
      {phase === "brief" && <Brief content={content} map={map} hand={hand} setHand={setHand} onNext={() => setPhase("checklist")} />}
      {phase === "checklist" && (
        <Checklist content={content} signal={signal} setSignal={setSignal} onDone={() => setPhase("croise")} />
      )}
      {phase === "croise" && <CrossCheck content={content} signal={signal} onDone={() => setPhase("play")} />}
      {phase === "play" && (
        <Play
          map={map}
          hand={hand}
          signal={signal}
          onEnd={(sim) => {
            setResult({ sim, score: computeScore({ rescued: sim.status === "won", air: sim.air, time: sim.time, contactLost: sim.contactLost, bumps: sim.bumps }) });
            setPhase("end");
          }}
        />
      )}
      {phase === "end" && result && (
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-5 text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{result.sim.status === "won" ? "Mission réussie" : "Mission échouée"}</p>
            <p className="mt-1 text-lg font-bold">{result.sim.reason}</p>
            <p className="mt-3 text-5xl font-extrabold text-primary tabular-nums">{result.score}</p>
            <p className="text-sm text-muted-foreground">points</p>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-left text-sm">
              <dt>Temps</dt><dd className="text-right tabular-nums">{Math.round(result.sim.time)} s</dd>
              <dt>Air restant</dt><dd className="text-right tabular-nums">{Math.round(result.sim.air)} %</dd>
              <dt>Perte de contact paroi</dt><dd className="text-right tabular-nums">{Math.round(result.sim.contactLost)} s</dd>
              <dt>Chocs</dt><dd className="text-right tabular-nums">{result.sim.bumps}</dd>
            </dl>
            <button onClick={restart} className="mt-5 w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Nouvelle mission</button>
          </div>
          <Leaderboard game="progression" score={result.score} />
        </div>
      )}
      {phase === "brief" && <Leaderboard game="progression" />}
    </div>
  );
}

function ChefBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl border bg-card p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Radio className="h-4 w-4" aria-hidden /></span>
      <div className="min-w-0 text-sm leading-relaxed"><p className="font-bold">Chef d'agrès</p>{children}</div>
    </div>
  );
}

function Brief({ content, map, hand, setHand, onNext }: { content: ProgressionContent; map: ReturnType<typeof generateMap>; hand: Hand; setHand: (h: Hand) => void; onNext: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const W = c.clientWidth, dpr = window.devicePixelRatio || 1;
    c.width = W * dpr; c.height = (W * map.h / map.w) * dpr;
    const ctx = c.getContext("2d"); if (!ctx) return;
    ctx.scale(dpr, dpr); drawPlan(ctx, map, W);
  }, [map]);
  return (
    <div className="space-y-4">
      <ChefBubble><p>{content.consigneChef}</p><p className="mt-2 italic">{victimHint(map)}</p></ChefBubble>
      <div className="rounded-xl border bg-card p-3">
        <p className="mb-2 text-sm font-semibold">Plan du volume (entrée en vert). Mémorisez-le : à l'intérieur, vous ne verrez presque rien.</p>
        <canvas ref={ref} className="w-full rounded-md" style={{ aspectRatio: `${map.w} / ${map.h}` }} aria-label="Plan du volume" />
      </div>
      <fieldset className="rounded-xl border bg-card p-4">
        <legend className="px-1 text-sm font-semibold">Progression en suivant la paroi</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["gauche", "droite"] as const).map((h) => (
            <button key={h} type="button" aria-pressed={hand === h} onClick={() => setHand(h)} className="rounded-lg border py-2.5 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground">
              Main {h}
            </button>
          ))}
        </div>
      </fieldset>
      <button onClick={onNext} className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Préparer l'engagement</button>
    </div>
  );
}

function Checklist({ content, signal, setSignal, onDone }: { content: ProgressionContent; signal: string; setSignal: (s: string) => void; onDone: () => void }) {
  return (
    <div className="space-y-4">
      <ChefBubble><p>Préparez-vous avant l'engagement et choisissez le signal de repli.</p></ChefBubble>
      <ul className="space-y-2">
        {content.checklist.map((c) => <li key={c.id} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden />{c.label}</li>)}
      </ul>
      <label className="block rounded-xl border bg-card p-4 text-sm font-semibold">
        Signal de repli
        <select value={signal} onChange={(e) => setSignal(e.target.value)} className="mt-2 w-full rounded-md border bg-background px-3 py-2 font-normal">
          <option value="">Choisir…</option>
          {content.signauxRepli.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <button disabled={!signal} onClick={onDone} className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50">Contrôle croisé</button>
    </div>
  );
}

function CrossCheck({ content, signal, onDone }: { content: ProgressionContent; signal: string; onDone: () => void }) {
  const [i, setI] = useState(0);
  const item = content.checklist[i];
  return (
    <div className="space-y-4">
      <ChefBubble><p>Contrôle croisé avec votre coéquipier. Signal de repli convenu : <strong>{signal}</strong>.</p></ChefBubble>
      {item ? (
        <div className="rounded-xl border bg-card p-5 text-center">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Coéquipier · {i + 1}/{content.checklist.length}</p>
          <p className="mt-2 text-lg font-bold">« {item.label} ? »</p>
          <button onClick={() => setI(i + 1)} className="mt-4 w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Vérifié</button>
        </div>
      ) : (
        <button onClick={onDone} className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Pénétrer dans le volume</button>
      )}
    </div>
  );
}

const KEYS: Record<string, number> = { ArrowUp: 0, KeyW: 0, KeyZ: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3, KeyQ: 3 };

function Play({ map, hand, signal, onEnd }: { map: ReturnType<typeof generateMap>; hand: Hand; signal: string; onEnd: (s: Sim) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sim = useRef<Sim>(createSim(map, hand));
  const input = useRef<{ dir: number | null }>({ dir: null });
  const held = useRef<number[]>([]);
  const [hud, setHud] = useState({ air: 100, stress: 10, contact: true, carrying: false, retreat: false, recon: false, talkCd: 0 });
  const endRef = useRef(onEnd); endRef.current = onEnd;

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    let raf = 0, last = performance.now(), lastHud = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      const s = sim.current;
      step(s, input.current, dt);
      const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(ctx, s, W, H, now / 1000);
      if (now - lastHud > 100) {
        lastHud = now;
        setHud({ air: s.air, stress: s.stress, contact: s.contact, carrying: s.carrying, retreat: s.retreat, recon: !!s.recon, talkCd: s.talkCd });
        c.parentElement?.setAttribute("data-scene-ready", "1");
      }
      if (s.status !== "playing") { endRef.current(s); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e: KeyboardEvent) => {
      if (e.code === "KeyT") { talk(sim.current); return; }
      if (e.code === "KeyC") { startRecon(sim.current); return; }
      const d = KEYS[e.code]; if (d === undefined) return;
      e.preventDefault();
      held.current = [d, ...held.current.filter((x) => x !== d)]; input.current.dir = d;
    };
    const up = (e: KeyboardEvent) => {
      const d = KEYS[e.code]; if (d === undefined) return;
      held.current = held.current.filter((x) => x !== d); input.current.dir = held.current[0] ?? null;
    };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  const pad = (d: number, Icon: typeof ArrowUp, label: string) => (
    <button
      aria-label={label}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); input.current.dir = d; }}
      onPointerUp={() => { input.current.dir = null; }}
      onPointerCancel={() => { input.current.dir = null; }}
      className="flex h-14 w-14 touch-none select-none items-center justify-center rounded-xl bg-secondary text-secondary-foreground active:bg-primary active:text-primary-foreground"
    ><Icon className="h-6 w-6" aria-hidden /></button>
  );

  // Full-screen, non-scrolling layout while playing so gauges and controls stay visible on phones.
  useEffect(() => {
    const html = document.documentElement, body = document.body;
    const prev = [html.style.overflow, body.style.overflow, body.style.overscrollBehavior];
    html.style.overflow = "hidden"; body.style.overflow = "hidden"; body.style.overscrollBehavior = "none";
    return () => { html.style.overflow = prev[0] ?? ""; body.style.overflow = prev[1] ?? ""; body.style.overscrollBehavior = prev[2] ?? ""; };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex h-dvh flex-col gap-2 bg-background p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" data-testid="progression-play">
      <div className="grid shrink-0 grid-cols-2 gap-2">
        <Gauge label="Air" value={hud.air} danger={hud.air < 35} invert />
        <Gauge label="Stress" value={hud.stress} danger={hud.stress > 70} />
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border bg-black">
        <canvas ref={canvas} className="block h-full w-full" aria-label="Vue de la progression" />
        <div className="pointer-events-none absolute inset-x-2 top-2 flex flex-wrap gap-1.5 text-xs font-semibold">
          <span className={`rounded px-2 py-1 ${hud.contact ? "bg-card/90 text-foreground" : "bg-destructive text-destructive-foreground"}`}>{hud.contact ? `Contact paroi main ${hand}` : "Contact paroi perdu !"}</span>
          {hud.carrying && <span className="rounded bg-warning px-2 py-1 text-warning-foreground">Victime prise en charge : suivez la ligne guide</span>}
          {hud.retreat && <span className="rounded bg-destructive px-2 py-1 text-destructive-foreground">REPLI ! ({signal})</span>}
          {hud.recon && <span className="rounded bg-card/90 px-2 py-1">Reconnaissance du coéquipier…</span>}
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <div className="grid grid-cols-3 gap-1.5">
          <span />{pad(0, ArrowUp, "Haut")}<span />
          {pad(3, ArrowLeft, "Gauche")}{pad(2, ArrowDown, "Bas")}{pad(1, ArrowRight, "Droite")}
        </div>
        <div className="grid gap-2 text-sm font-semibold">
          <Button variant="outline" disabled={hud.talkCd > 0} onClick={() => talk(sim.current)} className="h-auto min-h-11 whitespace-normal py-2.5">{hud.talkCd > 0 ? `Échange dans ${Math.ceil(hud.talkCd)} s` : "Parler au coéquipier"}</Button>
          <Button variant="outline" disabled={hud.recon} onClick={() => startRecon(sim.current)} className="h-auto min-h-11 whitespace-normal py-2.5">Reco en cercle</Button>
        </div>
      </div>
      <p className="hidden shrink-0 text-xs text-muted-foreground sm:block">Clavier : flèches ou ZQSD, T = parler, C = reco en cercle. Parler et la reco consomment de l'air ; la reco ajoute du stress. S'arrêter contre la paroi calme le stress ; chaque échange rassure un peu moins.</p>
    </div>
  );
}

function Gauge({ label, value, danger, invert = false }: { label: string; value: number; danger: boolean; invert?: boolean }) {
  return (
    <div className="rounded-lg border bg-card p-2">
      <div className="flex justify-between text-xs font-semibold"><span>{label}</span><span className="tabular-nums">{Math.round(value)}%</span></div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-muted" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)}>
        <div className={`h-full ${danger ? "bg-destructive" : invert ? "bg-chart-2" : "bg-chart-4"}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
