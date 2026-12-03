import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { addScore, getScores, qualifies, type ScoreEntry } from "@/lib/scores";

export function Leaderboard({ game, score }: { game: string; score?: number }) {
  const [list, setList] = useState<ScoreEntry[]>([]);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => setList(getScores(game)), [game]);
  const canSave = score !== undefined && !saved && qualifies(list, score);
  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="flex items-center gap-2 font-bold"><Trophy className="h-4 w-4 text-primary" aria-hidden />Top 10 (sur cet appareil)</h3>
      {canSave && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; setList(addScore(game, name, score)); setSaved(true); }}
        >
          <input aria-label="Votre prénom" placeholder="Votre prénom" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
          <button className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Enregistrer</button>
        </form>
      )}
      {list.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Aucun score pour l'instant.</p>
      ) : (
        <ol className="mt-3 space-y-1 text-sm">
          {list.map((e, i) => (
            <li key={e.date + i} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-2">
              <span className="font-bold text-muted-foreground">{i + 1}.</span>
              <span className="truncate">{e.prenom}</span>
              <span className="font-semibold tabular-nums">{e.score}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
