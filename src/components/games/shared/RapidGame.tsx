import { useEffect, useRef, useState, type ReactNode } from "react";
import { Flame, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RAPID_CORRECT_BONUS_SECONDS, rafalePoints, rapidDeadlineAfterAnswer } from "@/lib/games/scoring";
import { GameEnd, GameStart, type ReviewItem } from "./GameEnd";

export interface RapidRound { prompt: ReactNode; options: string[]; answer: number; explication?: string; dragLabel?: string }

// Countdown, rapid-fire answers with a streak bonus and a full end-of-game review.
export function RapidGame({ game, duree, rules, nextRound, columns = 2 }: { game: string; duree: number; rules: string; nextRound: () => RapidRound; columns?: 1 | 2 }) {
  const [phase, setPhase] = useState<"start" | "play" | "end">("start");
  const [round, setRound] = useState<RapidRound | null>(null);
  const [left, setLeft] = useState(duree);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [stats, setStats] = useState({ ok: 0, ko: 0, best: 0 });
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [review, setReview] = useState<ReviewItem[]>([]);
  const endAt = useRef(0);

  useEffect(() => {
    if (phase !== "play") return;
    const id = setInterval(() => {
      const l = Math.max(0, (endAt.current - performance.now()) / 1000);
      setLeft(l);
      if (l <= 0) setPhase("end");
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  const start = () => {
    endAt.current = performance.now() + duree * 1000;
    setScore(0); setStreak(0); setStats({ ok: 0, ko: 0, best: 0 }); setFlash(null); setLeft(duree); setReview([]);
    setRound(nextRound()); setPhase("play");
  };
  const pick = (i: number) => {
    if (!round || phase !== "play") return;
    const ok = i === round.answer;
    endAt.current = rapidDeadlineAfterAnswer(endAt.current, ok);
    const pts = rafalePoints(ok, streak);
    const given = round.options[i] ?? "";
    const expected = round.options[round.answer] ?? "";
    setScore((s) => s + pts);
    setStreak(ok ? streak + 1 : 0);
    setStats((s) => ({ ok: s.ok + (ok ? 1 : 0), ko: s.ko + (ok ? 0 : 1), best: Math.max(s.best, ok ? streak + 1 : 0) }));
    setReview((items) => [...items, { question: round.prompt, given, expected, correct: ok, explanation: round.explication ?? "" }]);
    setFlash({ ok, text: ok ? `+${pts} pts · +${RAPID_CORRECT_BONUS_SECONDS} s` : `Réponse : ${expected}${round.explication ? ` — ${round.explication}` : ""}` });
    setRound(nextRound());
  };

  if (phase === "start") return <GameStart game={game} rules={`${duree} secondes au départ. Chaque bonne réponse ajoute ${RAPID_CORRECT_BONUS_SECONDS} secondes. ${rules}`} onStart={start} />;
  if (phase === "end")
    return <GameEnd game={game} score={score} onReplay={start} review={review} details={[["Bonnes réponses", String(stats.ok)], ["Erreurs", String(stats.ko)], ["Meilleure série", String(stats.best)]]} />;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 text-center text-sm font-bold">
        <span className="flex items-center justify-center gap-1 rounded-lg border bg-card py-2 tabular-nums"><Timer className="h-4 w-4" aria-hidden />{Math.ceil(left)} s</span>
        <span className="rounded-lg border bg-card py-2 tabular-nums" aria-label="Score">{score} pts</span>
        <span className="flex items-center justify-center gap-1 rounded-lg border bg-card py-2 tabular-nums" aria-label="Série"><Flame className="h-4 w-4 text-primary" aria-hidden />×{streak}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded bg-muted"><div className="h-full bg-primary transition-[width]" style={{ width: `${Math.min(100, (left / duree) * 100)}%` }} /></div>
      <div className="min-h-40 rounded-lg border bg-card p-5 text-center text-lg font-bold" draggable={!!round?.dragLabel} onDragStart={(e) => { if (round?.dragLabel) e.dataTransfer.setData("text/plain", round.dragLabel); }}>{round?.prompt}</div>
      <div className={`grid gap-2 ${columns === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
        {round?.options.map((o, i) => (
          <Button variant="outline" key={o + i} onClick={() => pick(i)} onDragOver={(e) => { if (round.dragLabel) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); if (round.dragLabel && e.dataTransfer.getData("text/plain") === round.dragLabel) pick(i); }} className="h-auto min-h-14 whitespace-normal rounded-lg bg-card px-3 py-3 text-sm font-semibold active:bg-muted">{o}</Button>
        ))}
      </div>
      {flash && <p role="status" className={`rounded-lg px-3 py-2 text-sm font-semibold ${flash.ok ? "bg-accent text-accent-foreground" : "bg-destructive/10 text-destructive"}`}>{flash.ok ? "Correct " : "Raté. "}{flash.text}</p>}
    </div>
  );
}
