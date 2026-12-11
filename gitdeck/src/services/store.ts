import { githubInfo, type GitHubInfo } from '../adapters/github.js';
import type { CiState, Repository } from '../domain/types.js';
import { readRoots } from './config.js';
import { discover } from './discover.js';
import { scanAll } from './scan.js';

export interface Snapshot { repos: Repository[]; github: Map<string, GitHubInfo>; scanning: boolean; error: string | null }

export const LOCAL_MS = 10_000;
export const GITHUB_MS = 120_000;

const key = (r: Repository) => (r.slug ? `${r.slug}#${r.status?.branch ?? ''}` : null);

/** Holds scan results and notifies the screen as each one arrives. */
export function createStore(dir: string, fetchGitHub: typeof githubInfo = githubInfo) {
  const repos = new Map<string, Repository>();
  const github = new Map<string, GitHubInfo>();
  const fetchedAt = new Map<string, number>();
  const listeners = new Set<() => void>();
  let scanning = false;
  let error: string | null = null;
  let snapshot: Snapshot = { repos: [], github: new Map(), scanning, error };

  const emit = () => {
    snapshot = { repos: [...repos.values()], github: new Map(github), scanning, error };
    for (const l of listeners) l();
  };

  async function refreshGitHub(force: boolean): Promise<void> {
    const due = new Map<string, Repository>();
    for (const r of repos.values()) {
      const k = key(r);
      if (k && (force || Date.now() - (fetchedAt.get(k) ?? 0) >= GITHUB_MS)) due.set(k, r);
    }
    const queue = [...due];
    for (const [k] of queue) fetchedAt.set(k, Date.now());
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const [k, r] = item;
        github.set(k, await fetchGitHub(r.slug!, r.status?.branch ?? null));
        emit();
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }

  /** Skips if a local scan is already running, so slow disks never pile up work. */
  async function refresh(force = false): Promise<void> {
    if (scanning) return;
    scanning = true;
    emit();
    try {
      const paths = await discover(readRoots(dir));
      for (const path of repos.keys()) if (!paths.includes(path)) repos.delete(path);
      await scanAll(paths, (r) => {
        repos.set(r.path, r);
        emit();
      });
      error = null;
    } catch (e) {
      error = (e as Error).message;
    }
    scanning = false;
    emit();
    await refreshGitHub(force);
  }

  return {
    refresh,
    get: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    githubFor: (s: Snapshot, r: Repository): GitHubInfo | undefined => {
      const k = key(r);
      return k ? s.github.get(k) : undefined;
    },
  };
}

export type Store = ReturnType<typeof createStore>;
export const ciOf = (info: GitHubInfo | undefined): CiState => (info?.ok ? info.ci : 'none');
