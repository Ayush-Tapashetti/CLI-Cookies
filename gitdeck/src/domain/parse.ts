import { AppError } from '../errors.js';
import type { Commit, LocalStatus } from './types.js';

/** Parses `git status --porcelain=v2 --branch -z`. */
export function parseStatus(output: string): LocalStatus {
  const s: LocalStatus = { branch: null, detached: false, unborn: false, staged: 0, unstaged: 0, untracked: 0, conflicts: 0, ahead: null, behind: null };
  const tokens = output.split('\0');
  let sawHead = false;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (t.startsWith('# branch.head ')) {
      sawHead = true;
      const head = t.slice('# branch.head '.length);
      if (head === '(detached)') s.detached = true;
      else s.branch = head;
    } else if (t === '# branch.oid (initial)') s.unborn = true;
    else if (t.startsWith('# branch.ab ')) {
      const m = /\+(\d+) -(\d+)$/.exec(t);
      if (m) [s.ahead, s.behind] = [Number(m[1]), Number(m[2])];
    } else if (t.startsWith('1 ') || t.startsWith('2 ')) {
      if (t[2] !== '.') s.staged++;
      if (t[3] !== '.') s.unstaged++;
      if (t.startsWith('2 ')) i++; // the next token is the old path of a rename
    } else if (t.startsWith('u ')) s.conflicts++;
    else if (t.startsWith('? ')) s.untracked++;
  }
  if (!sawHead) throw new AppError('BadGitOutput', 'git status output has no branch header');
  return s;
}

/** Parses `git log -z --format=%h%x00%an%x00%ct%x00%s`. */
export function parseLog(output: string): Commit[] {
  const f = output.split('\0');
  const commits: Commit[] = [];
  for (let i = 0; i + 3 < f.length && commits.length < 10; i += 4) {
    commits.push({ shortHash: f[i]!.replace(/^\n/, ''), author: f[i + 1]!, committedAt: Number(f[i + 2]) * 1000, subject: f[i + 3]! });
  }
  return commits;
}
