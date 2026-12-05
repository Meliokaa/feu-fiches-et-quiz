import type { ReactNode } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Leaderboard } from "@/components/games/Leaderboard";

export interface ReviewItem {
  question: ReactNode;
  given: string;
  expected: string;
  correct: boolean;
  explanation: string;
}

export function GameEnd({ game, score, details, review = [], onReplay }: { game: string; score: number; details: [string, string][]; review?: ReviewItem[]; onReplay: () => void }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-5 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Partie terminée</p>
        <p className="mt-2 text-5xl font-extrabold text-primary tabular-nums">{score}</p>
        <p className="text-sm text-muted-foreground">points</p>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-left text-sm">
          {details.map(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={k + "v"} className="text-right tabular-nums">{v}</dd>])}
        </dl>
        <button onClick={onReplay} className="mt-5 w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Rejouer</button>
      </div>
      {review.length > 0 && (
        <section className="space-y-2" aria-label="Corrigé détaillé">
          <h3 className="font-bold">Corrigé détaillé</h3>
          <ol className="space-y-2">
            {review.map((item, i) => (
              <li key={i} className="rounded-xl border bg-card p-4 text-sm">
                <div className="flex gap-2 font-semibold">
                  {item.correct ? <CheckCircle2 className="h-4 w-4 shrink-0 text-chart-2" aria-label="Juste" /> : <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-label="Faux" />}
                  <div className="min-w-0 flex-1">{item.question}</div>
                </div>
                <p className="mt-2 text-muted-foreground">Votre réponse : <span className="text-foreground">{item.given}</span></p>
                {!item.correct && <p className="mt-1">Réponse attendue : <strong>{item.expected}</strong></p>}
                {item.explanation && <p className="mt-2 leading-relaxed text-muted-foreground">{item.explanation}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <Leaderboard game={game} score={score} />
    </div>
  );
}

export function GameStart({ game, rules, onStart }: { game: string; rules: string; onStart: () => void }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-5">
        <p className="text-sm leading-relaxed">{rules}</p>
        <button onClick={onStart} className="mt-4 w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Commencer</button>
      </div>
      <Leaderboard game={game} />
    </div>
  );
}

export function MediaBox({ image, fallback }: { image?: string | undefined; fallback: string }) {
  return image ? (
    <img src={image} alt={fallback} className="mx-auto h-40 w-full max-w-64 rounded-lg bg-muted object-contain sm:h-56" />
  ) : (
    <div className="mx-auto flex aspect-square w-full max-w-64 items-center justify-center rounded-lg border-2 border-dashed bg-muted p-4 text-center text-sm font-semibold text-muted-foreground">{fallback}</div>
  );
}
