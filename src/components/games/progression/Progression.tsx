import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CheckCircle2, Radio } from "lucide-react";
import { ExempleBanner } from "@/components/app/ExempleBanner";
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
  const [errors, setErrors] = useState(0);
  const [signal, setSignal] = useState("");
  const [result, setResult] = useState<{ score: number; sim: Sim } | null>(null);

  const restart = () => { setSeed(Math.floor(Math.random() * 1e9)); setPhase("brief"); setErrors(0); setSignal(""); setResult(null); };

  return (
    <div className="space-y-4">
      {content.exemple && <ExempleBanner />}
      {phase === "brief" && <Brief content={content} map={map} hand={hand} setHand={setHand} onNext={() => setPhase("checklist")} />}
      {phase === "checklist" && (
        <Checklist content={content} signal={signal} setSignal={setSignal} onError={() => setErrors((e) => e + 1)} onDone={() => setPhase("croise")} />
      )}
      {phase === "croise" && <CrossCheck content={content} signal={signal} onDone={() => setPhase("play")} />}
      {phase === "play" && (
        <Play
          map={map}
          hand={hand}
          signal={signal}
          onEnd={(sim) => {
            setResult({ sim, score: computeScore({ rescued: sim.status === "won", air: sim.air, time: sim.time, checklistErrors: errors, contactLost: sim.contactLost, bumps: sim.bumps }) });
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
              <dt>Erreurs de préparation</dt><dd className="text-right tabular-nums">{errors}</dd>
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
    const ctx = c.getContext("2d")!; ctx.scale(dpr, dpr); drawPlan(ctx, map, W);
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

function Checklist({ content, signal, setSignal, onError, onDone }: { content: ProgressionContent; signal: string; setSignal: (s: string) => void; onError: () => void; onDone: () => void }) {
  const shuffled = useMemo(() => [...content.checklist].sort(() => Math.random() - 0.5), [content]);
  const [done, setDone] = useState<string[]>([]);
  const [msg, setMsg] = useState("Remettez les étapes dans l'ordre : touchez la prochaine étape.");
  const pick = (id: string) => {
    const expected = content.checklist[done.length];
    if (!expected) return;
    if (expected.id === "signal-repli" && id === expected.id && !signal) { setMsg("Choisissez d'abord le signal de repli ci-dessous."); return; }
    if (id === expected.id) { const n = [...done, id]; setDone(n); setMsg(n.length === content.checklist.length ? "Préparation complète." : "Correct. Étape suivante ?"); }
    else { onError(); setMsg("Pas encore : une autre étape vient avant."); }
  };
  const complete = done.length === content.checklist.length;
  return (
    <div className="space-y-4">
      <ChefBubble><p>{msg}</p></ChefBubble>
      <ol className="space-y-2">
        {done.map((id, i) => <li key={id} className="flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-foreground"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />{i + 1}. {content.checklist.find((c) => c.id === id)?.label}</li>)}
      </ol>
      <div className="grid gap-2">
        {shuffled.filter((c) => !done.includes(c.id)).map((c) => (
          <button key={c.id} onClick={() => pick(c.id)} className="rounded-lg border bg-card px-3 py-3 text-left text-sm font-medium active:bg-muted">{c.label}</button>
        ))}
      </div>
      <label className="block rounded-xl border bg-card p-4 text-sm font-semibold">
        Signal de repli
        <select value={signal} onChange={(e) => setSignal(e.target.value)} className="mt-2 w-full rounded-md border bg-background px-3 py-2 font-normal">
          <option value="">Choisir…</option>
          {content.signauxRepli.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      {complete && <button onClick={onDone} className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Contrôle croisé</button>}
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
  const input = useRef<{ dir: number | null; sprint: boolean }>({ dir: null, sprint: false });
  const held = useRef<number[]>([]);
  const [hud, setHud] = useState({ air: 100, stress: 10, fatigue: 0, contact: true, carrying: false, retreat: false, recon: false, talkCd: 0 });
  const [sprint, setSprint] = useState(false);
  const endRef = useRef(onEnd); endRef.current = onEnd;

  useEffect(() => {
    const c = canvas.current!; const ctx = c.getContext("2d")!;
    let raf = 0, last = performance.now(), lastHud = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      const s = sim.current;
      step(s, input.current, dt);
      const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
      if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(ctx, s, W, H, now / 1000);
      if (now - lastHud > 100) {
        lastHud = now;
        setHud({ air: s.air, stress: s.stress, fatigue: s.fatigue, contact: s.contact, carrying: s.carrying, retreat: s.retreat, recon: !!s.recon, talkCd: s.talkCd });
        c.parentElement?.setAttribute("data-scene-ready", "1");
      }
      if (s.status !== "playing") { endRef.current(s); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e: KeyboardEvent) => {
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") { input.current.sprint = true; setSprint(true); return; }
      if (e.code === "KeyT") { talk(sim.current); return; }
      if (e.code === "KeyL") { startRecon(sim.current, "ligne"); return; }
      if (e.code === "KeyC") { startRecon(sim.current, "cercle"); return; }
      const d = KEYS[e.code]; if (d === undefined) return;
      e.preventDefault();
      held.current = [d, ...held.current.filter((x) => x !== d)]; input.current.dir = d;
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") { input.current.sprint = false; setSprint(false); return; }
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

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <Gauge label="Air" value={hud.air} danger={hud.air < 35} invert />
        <Gauge label="Stress" value={hud.stress} danger={hud.stress > 70} />
        <Gauge label="Fatigue" value={hud.fatigue} danger={hud.fatigue > 80} />
      </div>
      <div className="relative overflow-hidden rounded-xl border bg-black">
        <canvas ref={canvas} className="block h-[min(60vh,520px)] w-full" aria-label="Vue de la progression" />
        <div className="pointer-events-none absolute inset-x-2 top-2 flex flex-wrap gap-1.5 text-xs font-semibold">
          <span className={`rounded px-2 py-1 ${hud.contact ? "bg-card/90 text-foreground" : "bg-destructive text-destructive-foreground"}`}>{hud.contact ? `Contact paroi main ${hand}` : "Contact paroi perdu !"}</span>
          {hud.carrying && <span className="rounded bg-warning px-2 py-1 text-warning-foreground">Victime prise en charge : suivez la ligne guide</span>}
          {hud.retreat && <span className="rounded bg-destructive px-2 py-1 text-destructive-foreground">REPLI ! ({signal})</span>}
          {hud.recon && <span className="rounded bg-card/90 px-2 py-1">Reconnaissance du coéquipier…</span>}
        </div>
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <div className="grid grid-cols-3 gap-1.5">
          <span />{pad(0, ArrowUp, "Haut")}<span />
          {pad(3, ArrowLeft, "Gauche")}{pad(2, ArrowDown, "Bas")}{pad(1, ArrowRight, "Droite")}
        </div>
        <div className="grid gap-2 text-sm font-semibold">
          <button aria-pressed={sprint} onClick={() => { input.current.sprint = !input.current.sprint; setSprint(input.current.sprint); }} className="rounded-lg border py-2.5 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Sprint</button>
          <button disabled={hud.talkCd > 0} onClick={() => talk(sim.current)} className="rounded-lg border py-2.5 disabled:opacity-50">Parler au coéquipier</button>
          <div className="grid grid-cols-2 gap-2">
            <button disabled={hud.recon} onClick={() => startRecon(sim.current, "ligne")} className="rounded-lg border py-2.5 disabled:opacity-50">Reco ligne</button>
            <button disabled={hud.recon} onClick={() => startRecon(sim.current, "cercle")} className="rounded-lg border py-2.5 disabled:opacity-50">Reco cercle</button>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Clavier : flèches ou ZQSD, Maj = sprint, T = parler, L = reco ligne, C = reco cercle. S'arrêter fait baisser le stress et la fatigue.</p>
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
