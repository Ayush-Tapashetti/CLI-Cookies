import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { AppError } from '../errors.js';
import { EVENT_KINDS, type PetEvent } from '../domain/types.js';

export interface Meta { version: 1; id: string; name: string; species: 'cat'; createdAt: number }

export const homeDir = (): string => process.env.TERMIPET_HOME || join(homedir(), '.termipet');

function readText(path: string): string | null {
  try {
    return readFileSync(path, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
}

export function readJson<T>(dir: string, name: string): T | null {
  const text = readText(join(dir, name));
  if (text === null) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AppError('CorruptData', `${name} is not valid JSON`);
  }
}

/** Write to a temp file then rename, so readers never see half a file. */
export function writeAtomic(dir: string, name: string, content: string): void {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = join(dir, `.${name}.${process.pid}.tmp`);
  writeFileSync(tmp, content, { mode: 0o600 });
  renameSync(tmp, join(dir, name));
}

export function appendEvent(dir: string, event: PetEvent): void {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  appendFileSync(join(dir, 'events.jsonl'), `${JSON.stringify(event)}\n`, { mode: 0o600 });
}

/** Damaged lines are skipped so one bad write cannot lose the cat. */
export function readEvents(dir: string): PetEvent[] {
  const events: PetEvent[] = [];
  for (const line of (readText(join(dir, 'events.jsonl')) ?? '').split('\n')) {
    try {
      const e = JSON.parse(line) as PetEvent;
      if (EVENT_KINDS.includes(e.kind) && Number.isFinite(e.at)) events.push(e);
    } catch {
      continue;
    }
  }
  return events.sort((a, b) => a.at - b.at);
}
