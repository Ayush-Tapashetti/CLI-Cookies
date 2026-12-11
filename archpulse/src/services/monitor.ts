import { failedUnits, journalErrors, pendingUpdates } from '../adapters/commands.js';
import type { LogEntry, Sample, Source, Unit, Update } from '../domain/types.js';
import type { Process } from '../domain/processes.js';
import { createProcessSampler } from './procSampler.js';
import { createSampler } from './sampler.js';

export const SAMPLE_MS = 2000;
export const SERVICES_MS = 30_000;
export const UPDATES_MS = 30 * 60_000;
export const HISTORY = 120;

export interface State {
  history: Sample[];
  units: Source<Unit[]> | null; // null = still loading
  logs: Source<LogEntry[]> | null;
  updates: Source<Update[]> | null;
  processes: Process[] | null;
}

export interface Sources {
  sample: () => Sample;
  units: () => Promise<Source<Unit[]>>;
  logs: () => Promise<Source<LogEntry[]>>;
  updates: () => Promise<Source<Update[]>>;
  processes: { sample(): Process[]; reset(): void };
}

export const systemSources = (): Sources => ({ sample: createSampler(), units: failedUnits, logs: journalErrors, updates: pendingUpdates, processes: createProcessSampler() });

export function createMonitor(sources: Sources) {
  let state: State = { history: [], units: null, logs: null, updates: null, processes: null };
  let watching = false;
  const listeners = new Set<() => void>();
  const busy = new Set<keyof State>();
  const set = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    for (const l of listeners) l();
  };

  /** Never starts a second copy of a slow check, and a crash only marks its own panel. */
  async function check<K extends 'units' | 'logs' | 'updates'>(key: K): Promise<void> {
    if (busy.has(key)) return;
    busy.add(key);
    try {
      set({ [key]: await sources[key]() });
    } catch {
      set({ [key]: { ok: false, reason: 'check failed' } });
    }
    busy.delete(key);
  }

  const readProcesses = () => {
    try {
      set({ processes: sources.processes.sample() });
    } catch {
      set({ processes: [] });
    }
  };

  const tick = () => {
    try {
      set({ history: [...state.history, sources.sample()].slice(-HISTORY) });
    } catch {
      // keep the previous sample on screen
    }
    if (watching) readProcesses();
  };
  const services = () => Promise.all([check('units'), check('logs')]);
  const refresh = () => {
    tick();
    return Promise.all([services(), check('updates')]);
  };

  return {
    refresh,
    tick,
    /** Scanning every process costs CPU, so it only happens while that tab is open. */
    watchProcesses(on: boolean) {
      if (on === watching) return;
      watching = on;
      sources.processes.reset();
      if (on) readProcesses();
      else set({ processes: null });
    },
    /** Starts the timers and returns a function that stops them. */
    start() {
      void refresh();
      const timers = [setInterval(tick, SAMPLE_MS), setInterval(() => void services(), SERVICES_MS), setInterval(() => void check('updates'), UPDATES_MS)];
      return () => timers.forEach(clearInterval);
    },
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type Monitor = ReturnType<typeof createMonitor>;
