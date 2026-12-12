import { randomUUID } from 'node:crypto';
import { AppError } from '../errors.js';
import { classifyCommand } from '../domain/classify.js';
import { applyAbsence, applyEvent, levelOf, moodOf, newPet } from '../domain/pet.js';
import { evaluate, formOf, PLAY_CAP, type Form, type Unlock } from '../domain/progress.js';
import { noStreak, streakBonus, updateStreak } from '../domain/streak.js';
import type { EventKind, Mood, Pet, PetEvent, Streak } from '../domain/types.js';
import { appendEvent, readEvents, readJson, writeAtomic, type Meta } from '../store/files.js';

export interface Status { name: string; pet: Pet; mood: Mood; level: number; form: Form; streak: Streak; unlocks: Unlock[] }

export const localDate = (at: number): string => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function replay(createdAt: number, events: PetEvent[], now: number): { pet: Pet; streak: Streak; unlocks: Unlock[] } {
  let pet = newPet(createdAt);
  let streak = noStreak;
  let unlocks: Unlock[] = [];
  let tests = 0;
  const plays = new Map<string, number>();
  for (const e of events) {
    pet = applyAbsence(pet, Math.max(e.at, pet.lastSeenAt));
    const fainted = pet.condition === 'fainted';
    if (e.kind === 'play_win') {
      const day = localDate(e.at);
      plays.set(day, (plays.get(day) ?? 0) + 1);
      if ((plays.get(day) ?? 0) > PLAY_CAP) continue;
    }
    pet = applyEvent(pet, e.kind, e.at);
    if (e.kind === 'commit') {
      const next = updateStreak(streak, localDate(e.at));
      pet = { ...pet, xp: pet.xp + streakBonus(streak, next) };
      streak = next;
    }
    if (e.kind === 'test_passed') tests += 1;
    const revived = fainted && pet.condition === 'awake';
    unlocks = evaluate(unlocks, { kind: e.kind, tests, streakDays: streak.currentDays, level: levelOf(pet.xp), revived }, e.at);
  }
  return { pet: applyAbsence(pet, Math.max(now, pet.lastSeenAt)), streak, unlocks };
}

export function hatch(dir: string, name: string, now: number): Meta {
  const existing = readJson<Meta>(dir, 'pet.json');
  if (existing) return existing;
  const meta: Meta = { version: 1, id: randomUUID(), name, species: 'cat', createdAt: now };
  writeAtomic(dir, 'pet.json', JSON.stringify(meta));
  refresh(dir, now);
  return meta;
}

export function status(dir: string, now: number): Status {
  const meta = readJson<Meta>(dir, 'pet.json');
  if (!meta) throw new AppError('NoPet', 'no cat yet: run `termipet hatch`');
  const { pet, streak, unlocks } = replay(meta.createdAt, readEvents(dir), now);
  return { name: meta.name, pet, mood: moodOf(pet), level: levelOf(pet.xp), form: formOf(levelOf(pet.xp)), streak, unlocks };
}

const FACES: Record<Mood, string> = { happy: '(=^.^=)', okay: '(=o.o=)', sad: '(=;.;=)', fainted: '(=x.x=)' };

/** Rewrites the one-line file the shell prompt reads. */
export function refresh(dir: string, now: number): string {
  const s = status(dir, now);
  const line = `${FACES[s.mood]} Lv${s.level} ♥${s.pet.health}`;
  writeAtomic(dir, 'prompt.txt', line);
  return line;
}

export function record(dir: string, command: string, exitCode: number, now: number): EventKind | null {
  const kind = classifyCommand(command, exitCode);
  if (!kind || !readJson<Meta>(dir, 'pet.json')) return null;
  appendEvent(dir, { id: randomUUID(), kind, at: now });
  refresh(dir, now);
  return kind;
}

/** Returns false when there is no cat to cheer up. */
export function recordPlayWin(dir: string, now: number): boolean {
  if (!readJson<Meta>(dir, 'pet.json')) return false;
  appendEvent(dir, { id: randomUUID(), kind: 'play_win', at: now });
  refresh(dir, now);
  return true;
}
