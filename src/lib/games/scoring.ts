// Shared rules for the quick games: pure functions, no React.
export const STREAK_BONUS = 20;
export const STREAK_CAP = 10;

/** Points for one answer in a rapid-fire game; `streak` = correct answers in a row before this one. */
export function rafalePoints(correct: boolean, streak: number): number {
  if (!correct) return 0;
  return 100 + STREAK_BONUS * Math.min(Math.max(0, streak), STREAK_CAP);
}

/** Points for one ordering / building round: faster and cleaner is better, never below 50. */
export function orderRoundScore(seconds: number, errors: number): number {
  return Math.max(50, Math.round(600 - seconds * 15 - errors * 60));
}

export function shuffle<T>(list: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Correct answer plus up to `n - 1` distinct distractors, shuffled; returns options and the answer index. */
export function buildOptions(answer: string, pool: readonly string[], n = 4, rand: () => number = Math.random) {
  const others = shuffle([...new Set(pool.filter((p) => p !== answer))], rand).slice(0, n - 1);
  const options = shuffle([answer, ...others], rand);
  return { options, answer: options.indexOf(answer) };
}
