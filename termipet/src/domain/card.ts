import type { Mood } from './types.js';
import { formOf, type Form } from './progress.js';

export interface PetCard { version: 1; name: string; species: 'cat'; level: number; form: Form; mood: Mood; trophies: number; exportedAt: number }

/** Strips control characters so a friend's card cannot send terminal escape codes. */
export const cleanName = (name: string): string => name.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 24) || 'Mystery';

export function parseCard(raw: unknown): PetCard | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const c = raw as Record<string, unknown>;
  const int = (v: unknown, min: number): v is number => Number.isSafeInteger(v) && (v as number) >= min;
  const mood = (['happy', 'okay', 'sad', 'fainted'] as const).find((m) => m === c.mood);
  if (c.version !== 1 || typeof c.name !== 'string' || !mood || !int(c.level, 1) || !int(c.trophies, 0) || !int(c.exportedAt, 0)) return null;
  return { version: 1, name: cleanName(c.name), species: 'cat', level: c.level, form: formOf(c.level), mood, trophies: c.trophies, exportedAt: c.exportedAt };
}
