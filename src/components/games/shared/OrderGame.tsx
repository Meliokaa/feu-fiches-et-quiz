import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { orderRoundScore } from "@/lib/games/scoring";
import { GameEnd, GameStart } from "./GameEnd";

export interface OrderRound { titre: string; palette: { id: string; label: string }[]; target: string[]; reuse: boolean; source?: string }

// Build a hydraulic sequence piece by piece, by tapping or dragging pieces onto the line.
export function OrderGame({ game, rules, makeRounds }: { game: string; rules: string; makeRounds: () => OrderRound[] }) {
  const [phase, setPhase] = useState<"start" | "play" | "end">("start");
  const [rounds, setRounds] = useState<OrderRound[]>([]);
  const [ri, setRi] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [errors, setErrors] = useState(0);
  const [totalErr, setTotalErr] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [shake, setShake] = useState(false);
  const [drag, setDrag] = useState<{ id: string; label: string; x: number; y: number; moved: boolean } | null>(null);
  const t0 = useRef(0), total0 = useRef(0);
  const round = rounds[ri];

  useEffect(() => {
    if (phase !== "play") return;
    const id = setInterval(() => setElapsed((performance.now() - t0.current) / 1000), 100);
    return () => clearInterval(id);
  }, [phase, ri]);

  const start = () => {
    const r = makeRounds(); setRounds(r); setRi(0); setPlaced([]); setErrors(0); setTotalErr(0); setScore(0);
    t0.current = performance.now(); total0.current = performance.now(); setElapsed(0); setPhase("play");
  };
  const add = (id: string) => {
    if (!round) return;
    const expected = round.target[placed.length];
    if (id !== expected) { setErrors((e) => e + 1); setTotalErr((e) => e + 1); setShake(true); setTimeout(() => setShake(false), 300); return; }
    const next = [...placed, id];
    if (next.length < round.target.length) { setPlaced(next); return; }
    const secs = (performance.now() - t0.current) / 1000;
    setScore((s) => s + orderRoundScore(secs, errors));
    if (ri + 1 >= rounds.length) { setPhase("end"); return; }
    setRi(ri + 1); setPlaced([]); setErrors(0); t0.current = performance.now(); setElapsed(0);
  };

  const onDown = (e: React.PointerEvent, p: { id: string; label: string }) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setDrag({ ...p, x: e.clientX, y: e.clientY, moved: false });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 });
    const up = (e: PointerEvent) => {
      const d = drag; setDrag(null);
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-drop]");
      if (!d.moved || over) add(d.id);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up, { once: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  });

  if (phase === "start") return <GameStart game={game} rules={rules} onStart={start} />;
  if (phase === "end" || !round)
    return <GameEnd game={game} score={score} onReplay={start} details={[["Manches", String(rounds.length)], ["Erreurs", String(totalErr)]]} />;
  const label = (id: string) => round.palette.find((p) => p.id === id)?.label ?? id;
  const palette = round.reuse ? round.palette : round.palette.filter((p) => !placed.includes(p.id));
  return (
    <div className="space-y-3 select-none">
      <div className="grid grid-cols-3 gap-2 text-center text-sm font-bold">
        <span className="rounded-lg border bg-card py-2">Manche {ri + 1}/{rounds.length}</span>
        <span className="flex items-center justify-center gap-1 rounded-lg border bg-card py-2 tabular-nums"><Timer className="h-4 w-4" aria-hidden />{elapsed.toFixed(1)} s</span>
        <span className="rounded-lg border bg-card py-2 tabular-nums">{score} pts</span>
      </div>
      <p className="text-center text-lg font-extrabold">{round.titre}</p>
      {round.source && <p className="text-center text-xs text-muted-foreground">{round.source}</p>}
      <div data-drop className={`min-h-28 rounded-xl border-2 border-dashed p-3 transition-colors ${shake ? "border-destructive bg-destructive/10" : drag?.moved ? "border-primary bg-accent" : "bg-card"}`} aria-label="Zone de construction">
        {placed.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Glissez ou touchez la première pièce</p>}
        <ol className="flex flex-wrap items-center gap-1.5">
          {placed.map((id, i) => (
            <li key={i} className="flex items-center gap-1 rounded-md bg-accent px-2 py-1.5 text-sm font-semibold text-accent-foreground"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />{label(id)}{i < round.target.length - 1 && <span aria-hidden className="ml-1 text-muted-foreground">→</span>}</li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-muted-foreground">{placed.length}/{round.target.length} pièces</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {palette.map((p) => (
          <Button variant="outline" key={p.id} onPointerDown={(e) => onDown(e, p)} onClick={(e) => { if (e.detail === 0) add(p.id); }} className="h-auto min-h-14 touch-none whitespace-normal rounded-lg bg-card px-3 py-3 text-sm font-semibold active:bg-muted">{p.label}</Button>
        ))}
      </div>
      {drag?.moved && <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground shadow-lg" style={{ left: drag.x, top: drag.y }}>{drag.label}</div>}
    </div>
  );
}
