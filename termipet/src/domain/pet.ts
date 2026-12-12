import { AppError } from '../errors.js';
import type { EventKind, Mood, Pet } from './types.js';

const DAY = 86_400_000;
export const RULES: Record<EventKind, { health: number; xp: number }> = {
  command_ok: { health: 0, xp: 0 },
  command_failed: { health: -2, xp: 0 },
  syntax_error: { health: -4, xp: 0 },
  test_failed: { health: -6, xp: 0 },
  test_passed: { health: 8, xp: 10 },
  commit: { health: 6, xp: 8 },
  force_push: { health: -10, xp: 0 },
  play_win: { health: 5, xp: 0 },
};

export const newPet = (now: number): Pet => ({ health: 80, xp: 0, condition: 'awake', lastSeenAt: now });
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const withHealth = (pet: Pet, health: number): Pet => ({ ...pet, health, condition: health === 0 ? 'fainted' : 'awake' });

/** Loses 5 health per full 24h since lastSeenAt. Does not move lastSeenAt. */
export function applyAbsence(pet: Pet, now: number): Pet {
  if (now < pet.lastSeenAt) throw new AppError('ClockWentBackwards', 'now is before the last activity');
  const days = Math.floor((now - pet.lastSeenAt) / DAY);
  return days === 0 || pet.condition === 'fainted' ? pet : withHealth(pet, clamp(pet.health - 5 * days));
}

export function applyEvent(pet: Pet, kind: EventKind, now: number): Pet {
  if (!Object.hasOwn(RULES, kind)) throw new AppError('UnknownEvent', `unknown event: ${kind}`);
  const rule = RULES[kind];
  const seen = { ...pet, lastSeenAt: Math.max(now, pet.lastSeenAt) };
  if (pet.condition === 'fainted') {
    const revives = kind === 'test_passed' || kind === 'commit';
    return revives ? { ...seen, health: 30, condition: 'awake', xp: pet.xp + rule.xp } : seen;
  }
  return withHealth({ ...seen, xp: pet.xp + rule.xp }, clamp(pet.health + rule.health));
}

export function moodOf(pet: Pet): Mood {
  if (pet.health <= 0) return 'fainted';
  if (pet.health >= 70) return 'happy';
  return pet.health >= 35 ? 'okay' : 'sad';
}

export const levelOf = (xp: number): number => 1 + Math.floor(xp / 100);
