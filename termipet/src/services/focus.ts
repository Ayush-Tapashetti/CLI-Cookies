import { advanceFocus, breakNag, cancelFocus, startFocus, type FocusSession, type Nag } from '../domain/focus.js';
import { AppError } from '../errors.js';
import { readEvents, readJson, writeAtomic } from '../store/files.js';

const save = (dir: string, s: FocusSession) => writeAtomic(dir, 'focus.json', JSON.stringify(s));

export function currentFocus(dir: string, now: number): FocusSession | null {
  const s = readJson<FocusSession>(dir, 'focus.json');
  return s ? advanceFocus(s, now) : null;
}

export function beginFocus(dir: string, now: number, focus?: number, rest?: number): FocusSession {
  const s = startFocus(now, focus, rest);
  save(dir, s);
  return s;
}

export function stopFocus(dir: string, now: number): FocusSession {
  const s = currentFocus(dir, now);
  if (!s) throw new AppError('IllegalTransition', 'no focus session to stop');
  const stopped = cancelFocus(s);
  save(dir, stopped);
  return stopped;
}

/** Activity counts as continuous while gaps stay under 10 minutes. */
export function currentNag(dir: string, now: number): Nag | null {
  let since = now;
  for (const e of readEvents(dir).reverse()) {
    if (since - e.at >= 10 * 60_000) break;
    since = e.at;
  }
  return breakNag(since, now, new Date(now).getHours());
}
