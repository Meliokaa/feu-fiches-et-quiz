import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Droplets, GitFork, Timer, Truck, Waves, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ORDER_ERROR_PENALTY_SECONDS, ORDER_ROUND_SECONDS, orderDeadlineAfterError, orderRoundScore } from "@/lib/games/scoring";
import { GameEnd, GameStart, type ReviewItem } from "./GameEnd";

export type Family = "sources" | "tuyaux" | "distribution" | "projection" | "accessoires";
export interface OrderPiece { id: string; label: string; famille: Family }
export interface OrderRound { titre: string; description: string; palette: OrderPiece[]; target: string[]; accessoires: string[]; reuse: boolean; source: string }

const FAMILIES: { id: Family; label: string; Icon: typeof Truck }[] = [
  { id: "sources", label: "Sources et prises d’eau", Icon: Truck },
  { id: "tuyaux", label: "Transport de l’eau", Icon: Waves },
  { id: "distribution", label: "Divisions et vannes", Icon: GitFork },
  { id: "projection", label: "Lances", Icon: Droplets },
  { id: "accessoires", label: "Accessoires de mission", Icon: Wrench },
];

// Build the hydraulic line first, then select any accessories explicitly requested.
export function OrderGame({ game, rules, makeRounds }: { game: string; rules: string; makeRounds: () => OrderRound[] }) {
  const [phase, setPhase] = useState<"start" | "play" | "end">("start");
  const [rounds, setRounds] = useState<OrderRound[]>([]);
  const [ri, setRi] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [accessories, setAccessories] = useState<string[]>([]);
  const [errors, setErrors] = useState(0);
  const [totalErr, setTotalErr] = useState(0);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(ORDER_ROUND_SECONDS);
  const [shake, setShake] = useState(false);
  const [review, setReview] = useState<ReviewItem[]>([]);
  const [drag, setDrag] = useState<{ id: string; label: string; x: number; y: number; moved: boolean } | null>(null);
  const t0 = useRef(0);
  const endAt = useRef(0);
  const round = rounds[ri];

  useEffect(() => {
    if (phase !== "play") return;
    const id = setInterval(() => {
      const now = performance.now();
      const remaining = Math.max(0, (endAt.current - now) / 1000);
      setLeft(remaining);
      if (remaining <= 0) setPhase("end");
    }, 100);
    return () => clearInterval(id);
  }, [phase, ri]);

  const start = () => {
    const r = makeRounds(); setRounds(r); setRi(0); setPlaced([]); setAccessories([]); setErrors(0); setTotalErr(0); setScore(0); setReview([]);
    const now = performance.now();
    t0.current = now; endAt.current = now + ORDER_ROUND_SECONDS * 1000;
    setLeft(ORDER_ROUND_SECONDS); setPhase("play");
  };
  const label = (id: string) => round?.palette.find((p) => p.id === id)?.label ?? id;
  const wrong = () => {
    endAt.current = orderDeadlineAfterError(endAt.current);
    const remaining = Math.max(0, (endAt.current - performance.now()) / 1000);
    setLeft(remaining);
    if (remaining <= 0) setPhase("end");
    setErrors((e) => e + 1); setTotalErr((e) => e + 1); setShake(true); setTimeout(() => setShake(false), 300);
  };
  const complete = () => {
    if (!round) return;
    const secs = (performance.now() - t0.current) / 1000;
    setScore((s) => s + orderRoundScore(secs, errors));
    const expected = [...round.target, ...round.accessoires].map(label).join(" → ");
    setReview((items) => [...items, {
      question: round.titre,
      given: errors === 0 ? "Montage exact, sans erreur" : `${errors} erreur${errors > 1 ? "s" : ""} pendant la manche`,
      expected,
        correct: errors === 0,
      explanation: round.source,
    }]);
    if (ri + 1 >= rounds.length) { setPhase("end"); return; }
    const now = performance.now();
    setRi(ri + 1); setPlaced([]); setAccessories([]); setErrors(0);
    t0.current = now; endAt.current = now + ORDER_ROUND_SECONDS * 1000; setLeft(ORDER_ROUND_SECONDS);
  };
  const add = (id: string) => {
    if (!round) return;
    if (placed.length < round.target.length) {
      if (id !== round.target[placed.length]) { wrong(); return; }
      const next = [...placed, id]; setPlaced(next);
      if (next.length === round.target.length && round.accessoires.length === 0) complete();
      return;
    }
    if (!round.accessoires.includes(id) || accessories.includes(id)) { wrong(); return; }
    const next = [...accessories, id]; setAccessories(next);
    if (next.length === round.accessoires.length) complete();
  };

  const onDown = (e: React.PointerEvent, p: OrderPiece) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setDrag({ id: p.id, label: p.label, x: e.clientX, y: e.clientY, moved: false });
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
    return <GameEnd game={game} score={score} onReplay={start} review={review} details={[["Manches", String(rounds.length)], ["Erreurs", String(totalErr)]]} />;

  const hydraulicDone = placed.length === round.target.length;
  const available = round.palette.filter((p) => {
    if (hydraulicDone) return round.accessoires.includes(p.id) || !round.accessoires.length;
    return round.reuse || !placed.includes(p.id);
  }).filter((p) => !accessories.includes(p.id));

  return (
    <div className="space-y-3 select-none">
      <div className="grid grid-cols-3 gap-2 text-center text-sm font-bold">
        <span className="rounded-lg border bg-card py-2">Manche {ri + 1}/{rounds.length}</span>
        <span className="flex items-center justify-center gap-1 rounded-lg border bg-card py-2 tabular-nums"><Timer className="h-4 w-4" aria-hidden />{Math.ceil(left)} s</span>
        <span className="rounded-lg border bg-card py-2 tabular-nums">{score} pts</span>
      </div>
      {totalErr > 0 && <p role="status" className="text-center text-sm font-semibold text-destructive">{totalErr} erreur{totalErr > 1 ? "s" : ""} · −{ORDER_ERROR_PENALTY_SECONDS} s chacune</p>}
      <div className="text-center">
        <p className="text-lg font-extrabold">{round.titre}</p>
        <p className="mt-1 text-sm text-muted-foreground">{round.description}</p>
      </div>
      <div data-drop className={`min-h-28 rounded-xl border-2 border-dashed p-3 transition-colors ${shake ? "border-destructive bg-destructive/10" : drag?.moved ? "border-primary bg-accent" : "bg-card"}`} aria-label="Zone de construction">
        {placed.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Glissez ou touchez la première pièce</p>}
        <ol className="flex flex-wrap items-center gap-1.5">
          {placed.map((id, i) => (
            <li key={`${id}-${i}`} className="flex items-center gap-1 rounded-md bg-accent px-2 py-1.5 text-sm font-semibold text-accent-foreground"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />{label(id)}{i < round.target.length - 1 && <span aria-hidden className="ml-1 text-muted-foreground">→</span>}</li>
          ))}
        </ol>
        {accessories.length > 0 && <p className="mt-2 text-sm font-semibold">Accessoires : {accessories.map(label).join(" · ")}</p>}
        <p className="mt-2 text-xs text-muted-foreground">{hydraulicDone ? `Accessoires demandés : ${accessories.length}/${round.accessoires.length}` : `${placed.length}/${round.target.length} pièces hydrauliques`}</p>
      </div>
      <div className="space-y-3">
        {FAMILIES.map(({ id, label: familyLabel, Icon }) => {
          const pieces = available.filter((p) => p.famille === id);
          if (!pieces.length) return null;
          return (
            <section key={id}>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase text-muted-foreground"><Icon className="h-4 w-4 text-primary" aria-hidden />{familyLabel}</h3>
              <div className="grid grid-cols-2 gap-2">
                {pieces.map((p) => (
                  <Button variant="outline" key={p.id} onPointerDown={(e) => onDown(e, p)} onClick={(e) => { if (e.detail === 0) add(p.id); }} className="h-auto min-h-14 touch-none whitespace-normal rounded-lg bg-card px-3 py-3 text-left text-sm font-semibold active:bg-muted"><Icon className="mr-1 inline h-4 w-4 shrink-0 text-primary" aria-hidden />{p.label}</Button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {drag?.moved && <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground shadow-lg" style={{ left: drag.x, top: drag.y }}>{drag.label}</div>}
    </div>
  );
}
