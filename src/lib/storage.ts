import type { BlunderPuzzle } from "../types/chess";

const PUZZLES_KEY = "secondlook_puzzles_v1";
const STREAK_KEY = "secondlook_streak_v1";

export interface StreakData {
  count: number;
  lastDate: string | null; // YYYY-MM-DD
  solvedTotal: number;
}

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(now.getDate()).padStart(2, "0")}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(d.getDate()).padStart(2, "0")}`;
}

export function loadSavedPuzzles(): Record<string, BlunderPuzzle> {
  try {
    const raw = window.localStorage.getItem(PUZZLES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, BlunderPuzzle>) : {};
  } catch {
    return {};
  }
}

export function savePuzzles(map: Record<string, BlunderPuzzle>) {
  try {
    window.localStorage.setItem(PUZZLES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function loadStreak(): StreakData {
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    if (!raw) return { count: 0, lastDate: null, solvedTotal: 0 };
    return JSON.parse(raw) as StreakData;
  } catch {
    return { count: 0, lastDate: null, solvedTotal: 0 };
  }
}

export function recordSolvedPuzzle(prev: StreakData): StreakData {
  const today = todayKey();
  let count: number;
  if (prev.lastDate === today) {
    count = Math.max(1, prev.count);
  } else if (prev.lastDate === yesterdayKey()) {
    count = prev.count + 1;
  } else {
    count = 1;
  }

  const next: StreakData = {
    count,
    lastDate: today,
    solvedTotal: prev.solvedTotal + 1,
  };
  try {
    window.localStorage.setItem(STREAK_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
  return next;
}

/**
 * Updates spaced-repetition interval after a Blunder Buster attempt.
 * Miss -> retry in 2 days; Solve -> push out by 3 days, then 7, 14, 30.
 */
export function applyPuzzleAttempt(
  puzzle: BlunderPuzzle,
  solved: boolean,
): BlunderPuzzle {
  const DAY = 24 * 60 * 60 * 1000;
  if (!solved) {
    return {
      ...puzzle,
      attempts: puzzle.attempts + 1,
      streak: 0,
      lastResult: "missed",
      nextDueAt: Date.now() + 2 * DAY,
    };
  }
  const nextStreak = puzzle.streak + 1;
  const intervalDays =
    nextStreak === 1 ? 3 : nextStreak === 2 ? 7 : nextStreak === 3 ? 14 : 30;
  return {
    ...puzzle,
    attempts: puzzle.attempts + 1,
    solvedCount: puzzle.solvedCount + 1,
    streak: nextStreak,
    lastResult: "solved",
    nextDueAt: Date.now() + intervalDays * DAY,
  };
}
