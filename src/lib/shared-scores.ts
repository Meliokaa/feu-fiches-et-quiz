import { supabase } from "@/integrations/supabase/client";
import type { ScoreEntry } from "./scores";

// Public family leaderboard. The publishable key is browser-safe; grants and RLS
// allow only validated reads/inserts, never score updates or deletion.
export async function getGlobalScores(game: string): Promise<ScoreEntry[]> {
  const { data, error } = await supabase
    .from("scores_globaux")
    .select("prenom, score, created_at")
    .eq("game", game)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(10);
  if (error) throw error;
  return (data ?? []).map((row) => ({ prenom: row.prenom, score: row.score, date: row.created_at }));
}

export async function addGlobalScore(game: string, prenom: string, score: number): Promise<ScoreEntry[]> {
  const name = prenom.trim();
  if (!name || name.length > 20 || !Number.isInteger(score) || score <= 0 || score > 100000) {
    throw new Error("Score ou prénom invalide.");
  }
  const { error } = await supabase.from("scores_globaux").insert({ game, prenom: name, score });
  if (error) throw error;
  return getGlobalScores(game);
}
