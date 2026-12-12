import type { Mood } from './types.js';

export interface Skin { palette: Record<string, string>; moods: Record<Mood, string[]> }
const MOODS: Mood[] = ['happy', 'okay', 'sad', 'fainted'];

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Returns null for anything unsafe or malformed. Skins are untrusted files. */
export function parseSkin(raw: unknown): Skin | null {
  if (!isObject(raw) || !isObject(raw.palette) || !isObject(raw.moods)) return null;
  const palette: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw.palette)) {
    if (!/^[A-Za-z]$/.test(key) || typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) return null;
    palette[key] = value;
  }
  const moods = {} as Record<Mood, string[]>;
  for (const mood of MOODS) {
    const rows = raw.moods[mood];
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > 32) return null;
    const ok = rows.every((r) => typeof r === 'string' && r.length >= 1 && r.length <= 32 && [...r].every((c) => c === '.' || Object.hasOwn(palette, c)));
    if (!ok) return null;
    moods[mood] = rows as string[];
  }
  return { palette, moods };
}
