export const guessHint = (secret: number, guess: number): 'higher' | 'lower' | 'correct' =>
  guess === secret ? 'correct' : guess < secret ? 'higher' : 'lower';

export const MOVES = ['rock', 'paper', 'scissors'] as const;
export type Move = (typeof MOVES)[number];

export function parseMove(text: string): Move | null {
  const t = text.trim().toLowerCase();
  return MOVES.find((m) => m === t || m[0] === t) ?? null;
}

export function judge(you: Move, cat: Move): 'win' | 'lose' | 'draw' {
  if (you === cat) return 'draw';
  return MOVES[(MOVES.indexOf(cat) + 1) % 3] === you ? 'win' : 'lose';
}

export const SNIPPETS = [
  'for i in range(10): print(i)',
  'const sum = xs.reduce((a, b) => a + b, 0);',
  'git commit -m "feed the cat"',
  'if (!user) return null;',
  'while left < right: left += 1',
];

/** Exact match needed; the allowance is 400 ms per character plus 2 s. */
export const typingWin = (target: string, typed: string, ms: number): boolean => typed === target && ms <= 2000 + target.length * 400;

export const wordsPerMinute = (chars: number, ms: number): number => Math.round(chars / 5 / (Math.max(ms, 1) / 60_000));

export const REACTION_LIMIT_MS = 700;
