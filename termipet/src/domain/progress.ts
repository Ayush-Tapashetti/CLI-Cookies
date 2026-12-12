import type { EventKind } from './types.js';

export const PLAY_CAP = 3;
export type Form = 'kitten' | 'cat' | 'royal';
export const formOf = (level: number): Form => (level >= 6 ? 'royal' : level >= 3 ? 'cat' : 'kitten');

export interface Facts { kind: EventKind; tests: number; streakDays: number; level: number; revived: boolean }

export const ACHIEVEMENTS = [
  { code: 'first_test', title: 'First Green', hint: 'pass a test', met: (f: Facts) => f.tests >= 1 },
  { code: 'ten_tests', title: 'Test Muncher', hint: 'pass 10 tests', met: (f: Facts) => f.tests >= 10 },
  { code: 'first_commit', title: 'First Meal', hint: 'make a commit', met: (f: Facts) => f.kind === 'commit' },
  { code: 'streak_3', title: 'On a Roll', hint: 'commit 3 days in a row', met: (f: Facts) => f.streakDays >= 3 },
  { code: 'streak_7', title: 'Week Warrior', hint: 'commit 7 days in a row', met: (f: Facts) => f.streakDays >= 7 },
  { code: 'grown_up', title: 'Grown Up', hint: 'reach level 3', met: (f: Facts) => f.level >= 3 },
  { code: 'royalty', title: 'Royalty', hint: 'reach level 6', met: (f: Facts) => f.level >= 6 },
  { code: 'comeback', title: 'Nine Lives', hint: 'revive a fainted cat', met: (f: Facts) => f.revived },
  { code: 'playmate', title: 'Playmate', hint: 'win a mini-game', met: (f: Facts) => f.kind === 'play_win' },
] as const;

export interface Unlock { code: string; at: number }

/** Adds newly met achievements; each unlocks exactly once. */
export function evaluate(unlocked: Unlock[], facts: Facts, at: number): Unlock[] {
  const fresh = ACHIEVEMENTS.filter((a) => a.met(facts) && !unlocked.some((u) => u.code === a.code));
  return fresh.length ? [...unlocked, ...fresh.map((a) => ({ code: a.code, at }))] : unlocked;
}
