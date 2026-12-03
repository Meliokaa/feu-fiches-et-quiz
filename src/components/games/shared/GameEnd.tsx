import { Leaderboard } from "@/components/games/Leaderboard";

export function GameEnd({ game, score, details, onReplay }: { game: string; score: number; details: [string, string][]; onReplay: () => void }) {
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
    <img src={image} alt="" className="mx-auto aspect-square w-full max-w-64 rounded-lg bg-muted object-contain" />
  ) : (
    <div className="mx-auto flex aspect-square w-full max-w-64 items-center justify-center rounded-lg border-2 border-dashed bg-muted p-4 text-center text-sm font-semibold text-muted-foreground">{fallback}</div>
  );
}
