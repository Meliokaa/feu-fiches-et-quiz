import { readJSON, writeJSON } from "./storage";

// Local top-10 leaderboard per game (static site: scores stay on this device).
export interface ScoreEntry {
  prenom: string;
  score: number;
  date: string;
}

export const TOP_N = 10;
const key = (game: string) => `scores:${game}`;

export function getScores(game: string): ScoreEntry[] {
  const list = readJSON<ScoreEntry[]>(key(game), []);
  return Array.isArray(list) ? [...list].sort((a, b) => b.score - a.score).slice(0, TOP_N) : [];
}

export function qualifies(list: ScoreEntry[], score: number): boolean {
  if (score <= 0) return false;
  if (list.length < TOP_N) return true;
  const last = list[list.length - 1];
  return last ? score > last.score : true;
}

export function addScore(game: string, prenom: string, score: number): ScoreEntry[] {
  const name = prenom.trim().slice(0, 20);
  const cur = getScores(game);
  if (!name || !qualifies(cur, score)) return cur;
  const next = [...cur, { prenom: name, score, date: new Date().toISOString() }]
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_N);
  writeJSON(key(game), next);
  return next;
}
