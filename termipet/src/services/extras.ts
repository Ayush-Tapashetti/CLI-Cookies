import { readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCard, cleanName, type PetCard } from '../domain/card.js';
import { parseSkin, type Skin } from '../domain/skin.js';
import type { EventKind } from '../domain/types.js';
import { AppError } from '../errors.js';
import { readEvents, readJson, writeAtomic } from '../store/files.js';
import { defaultSkin } from '../ui/render.js';
import { localDate, status } from './pet.js';

export interface DayStats { date: string; counts: Partial<Record<EventKind, number>> }

/** Newest day first, including quiet days. */
export function dailyStats(dir: string, now: number, days: number): DayStats[] {
  const events = readEvents(dir);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const date = localDate(d.getTime());
    const counts: DayStats['counts'] = {};
    for (const e of events) if (localDate(e.at) === date) counts[e.kind] = (counts[e.kind] ?? 0) + 1;
    return { date, counts };
  });
}

/** Reads a file someone else may have made: size limited, never trusted. */
function readUntrusted(path: string): unknown {
  try {
    const info = statSync(path);
    if (!info.isFile() || info.size > 64_000) throw new Error('too big');
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new AppError('BadFile', `cannot read ${path} (it must be a small JSON file)`);
  }
}

export function exportCard(dir: string, path: string, now: number): PetCard {
  const s = status(dir, now);
  const card: PetCard = { version: 1, name: cleanName(s.name), species: 'cat', level: s.level, form: s.form, mood: s.mood, trophies: s.unlocks.length, exportedAt: now };
  try {
    writeFileSync(path, `${JSON.stringify(card, null, 2)}\n`, { flag: 'wx' });
  } catch {
    throw new AppError('BadFile', `cannot create ${path} (does it already exist?)`);
  }
  return card;
}

export function readCard(path: string): PetCard {
  const card = parseCard(readUntrusted(path));
  if (!card) throw new AppError('BadFile', 'that is not a termipet card');
  return card;
}

export function loadSkin(dir: string): Skin {
  try {
    return parseSkin(readJson(dir, 'skin.json')) ?? defaultSkin;
  } catch {
    return defaultSkin;
  }
}

export function useSkin(dir: string, path: string): void {
  const skin = parseSkin(readUntrusted(path));
  if (!skin) throw new AppError('BadFile', 'invalid skin: start from `termipet skin template my-skin.json`');
  writeAtomic(dir, 'skin.json', JSON.stringify(skin));
}

export const resetSkin = (dir: string): void => rmSync(join(dir, 'skin.json'), { force: true });

export function writeTemplate(path: string): void {
  try {
    writeFileSync(path, `${JSON.stringify(defaultSkin, null, 2)}\n`, { flag: 'wx' });
  } catch {
    throw new AppError('BadFile', `cannot create ${path} (does it already exist?)`);
  }
}
