import { AppError } from '../errors.js';

export interface FocusSession {
  phase: 'focusing' | 'on_break' | 'done' | 'cancelled';
  focusMinutes: number;
  breakMinutes: number;
  startedAt: number;
  phaseEndsAt: number;
}

const MIN = 60_000;

export const startFocus = (now: number, focusMinutes = 25, breakMinutes = 5): FocusSession =>
  ({ phase: 'focusing', focusMinutes, breakMinutes, startedAt: now, phaseEndsAt: now + focusMinutes * MIN });

export function advanceFocus(s: FocusSession, now: number): FocusSession {
  let next = s;
  if (next.phase === 'focusing' && now >= next.phaseEndsAt) {
    next = { ...next, phase: 'on_break', phaseEndsAt: next.phaseEndsAt + next.breakMinutes * MIN };
  }
  if (next.phase === 'on_break' && now >= next.phaseEndsAt) next = { ...next, phase: 'done' };
  return next;
}

export function cancelFocus(s: FocusSession): FocusSession {
  if (s.phase === 'done' || s.phase === 'cancelled') throw new AppError('IllegalTransition', `cannot cancel a ${s.phase} session`);
  return { ...s, phase: 'cancelled' };
}

export type Nag = 'take_a_break' | 'go_to_sleep';

export function breakNag(activeSince: number, now: number, localHour: number): Nag | null {
  if (localHour < 5) return 'go_to_sleep';
  return now - activeSince >= 90 * MIN ? 'take_a_break' : null;
}
