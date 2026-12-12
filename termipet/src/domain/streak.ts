import type { Streak } from './types.js';

export const noStreak: Streak = { currentDays: 0, bestDays: 0, lastCommitDate: null };
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

/** Dates are local YYYY-MM-DD strings. */
export function updateStreak(streak: Streak, commitDate: string): Streak {
  const gap = streak.lastCommitDate === null ? null : dayNumber(commitDate) - dayNumber(streak.lastCommitDate);
  if (gap !== null && gap <= 0) return streak;
  const currentDays = gap === 1 ? streak.currentDays + 1 : 1;
  return { currentDays, bestDays: Math.max(streak.bestDays, currentDays), lastCommitDate: commitDate };
}

/** Bonus XP for the first commit of a consecutive day: 2 per streak day, at most 10. */
export const streakBonus = (before: Streak, after: Streak): number =>
  before !== after && after.currentDays >= 2 ? Math.min(10, after.currentDays * 2) : 0;
