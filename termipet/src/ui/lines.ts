import type { Mood } from '../domain/types.js';

const LINES: Record<Mood, string[]> = {
  happy: ['Green tests? I suppose you may pet me.', 'Look at you, being competent.', 'Fed and fabulous. Do not ruin it.'],
  okay: ['I have seen worse code. Yesterday, even.', 'A passing test would not kill you.', 'I am watching. Judging, mostly.'],
  sad: ['Did you even read the error?', 'My bowl is as empty as your test suite.', 'Bold strategy, failing like that.'],
  fainted: ['x_x  (Pass a test or commit. I will wait.)'],
};

export const sass = (mood: Mood, now: number): string => {
  const lines = LINES[mood];
  return lines[Math.floor(now / 60_000) % lines.length] ?? '';
};

export const NAGS = { take_a_break: '90 minutes straight. Stretch, human.', go_to_sleep: 'It is past midnight. Go to bed.' };
