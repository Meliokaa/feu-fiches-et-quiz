import { useEffect, useState } from "react";
import { Globe2, Trophy } from "lucide-react";
import { addScore, getScores, qualifies, type ScoreEntry } from "@/lib/scores";
import { addGlobalScore, getGlobalScores } from "@/lib/shared-scores";

export function Leaderboard({ game, score }: { game: string; score?: number }) {
  const [list, setList] = useState<ScoreEntry[]>([]);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"global" | "local">("global");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setSaved(false);
    setNotice("");
    getGlobalScores(game)
      .then((scores) => { if (active) { setList(scores); setMode("global"); } })
      .catch(() => { if (active) { setList(getScores(game)); setMode("local"); } });
    return () => { active = false; };
  }, [game, score]);

  const canSave = score !== undefined && !saved && qualifies(list, score);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (score === undefined || !name.trim() || saving) return;
    setSaving(true);
    setNotice("");
    try {
      setList(await addGlobalScore(game, name, score));
      setMode("global");
      setNotice("Score ajouté au classement mondial.");
    } catch {
      setList(addScore(game, name, score));
      setMode("local");
      setNotice("Connexion indisponible : score enregistré uniquement sur cet appareil.");
    } finally {
      setSaved(true);
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="flex items-center gap-2 font-bold"><Trophy className="h-4 w-4 text-primary" aria-hidden />Top 10 {mode === "global" ? "mondial" : "local"}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        {mode === "global" ? <><Globe2 className="h-3.5 w-3.5" aria-hidden />Scores partagés entre tous les appareils.</> : "Scores conservés sur cet appareil (mode hors ligne)."}
      </p>
      {canSave && (
        <form className="mt-3 flex gap-2" onSubmit={submit}>
          <input aria-label="Votre prénom" placeholder="Votre prénom" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
          <button disabled={saving || !name.trim()} className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">{saving ? "Envoi…" : "Enregistrer"}</button>
        </form>
      )}
      {notice && <p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
      {list.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Aucun score pour l'instant.</p>
      ) : (
        <ol className="mt-3 space-y-1 text-sm">
          {list.map((entry, i) => (
            <li key={`${entry.date}-${entry.prenom}-${i}`} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-2">
              <span className="font-bold text-muted-foreground">{i + 1}.</span>
              <span className="truncate">{entry.prenom}</span>
              <span className="font-semibold tabular-nums">{entry.score}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
