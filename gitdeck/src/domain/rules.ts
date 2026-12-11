import { AppError } from '../errors.js';
import type { CiState, GhRun, Repository, ScanState } from './types.js';

export function githubSlug(remoteUrl: string): string | null {
  const m = /^(?:https:\/\/(?:[^@/]+@)?github\.com\/|ssh:\/\/git@github\.com\/|git@github\.com:)([\w-][\w.-]*)\/([\w.-]+?)(?:\.git)?\/?$/.exec(remoteUrl.trim());
  return m ? `${m[1]}/${m[2]}` : null;
}

const FAILED = new Set(['failure', 'timed_out', 'startup_failure', 'action_required']);

/** Looks at the newest run of each workflow. Any failure wins, then running. */
export function ciState(runs: GhRun[]): CiState {
  const newest = new Map<string, GhRun>();
  for (const run of [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (!newest.has(run.workflowName)) newest.set(run.workflowName, run);
  }
  const latest = [...newest.values()];
  if (latest.some((r) => r.status === 'completed' && FAILED.has(r.conclusion))) return 'failing';
  if (latest.some((r) => r.status !== 'completed')) return 'running';
  return latest.some((r) => r.conclusion === 'success') ? 'passing' : 'none';
}

export const isDirty = (r: Repository): boolean =>
  !!r.status && r.status.staged + r.status.unstaged + r.status.untracked + r.status.conflicts > 0;

export function attentionRank(repo: Repository, ci: CiState): number {
  if (ci === 'failing' || repo.scanError) return 0;
  if (isDirty(repo)) return 1;
  if ((repo.status?.ahead ?? 0) > 0) return 2;
  return (repo.status?.behind ?? 0) > 0 ? 3 : 4;
}

export const sortRepos = (repos: Repository[], ci: (r: Repository) => CiState): Repository[] =>
  [...repos].sort((a, b) => attentionRank(a, ci(a)) - attentionRank(b, ci(b)) || a.name.localeCompare(b.name, undefined, { numeric: true }));

export const filterRepos = (repos: Repository[], query: string, dirtyOnly: boolean): Repository[] =>
  repos.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()) && (!dirtyOnly || isDirty(r)));

/** Removes control and direction-override characters from text that came from a repo or GitHub. */
export const sanitize = (text: string): string => text.replace(/[\p{Cc}‎‏‪-‮⁦-⁩]/gu, '');

const NEXT: Record<ScanState, Partial<Record<'start' | 'success' | 'error' | 'refresh', ScanState>>> = {
  pending: { start: 'scanning' },
  scanning: { success: 'ready', error: 'failed' },
  ready: { refresh: 'scanning' },
  failed: { refresh: 'scanning' },
};

export function transition(state: ScanState, event: 'start' | 'success' | 'error' | 'refresh'): ScanState {
  const next = NEXT[state][event];
  if (!next) throw new AppError('IllegalTransition', `cannot ${event} while ${state}`);
  return next;
}
