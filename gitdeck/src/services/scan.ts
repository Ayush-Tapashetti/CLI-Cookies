import { basename } from 'node:path';
import { filterOverrides, git, safeEnv } from '../adapters/git.js';
import { parseLog, parseStatus } from '../domain/parse.js';
import { githubSlug, sanitize } from '../domain/rules.js';
import type { Repository } from '../domain/types.js';
import { idOf } from './config.js';

export async function scanRepo(path: string): Promise<Repository> {
  const repo: Repository = { id: idOf(path), path, name: sanitize(basename(path)), status: null, commits: [], slug: null, scanError: null };
  try {
    const env = safeEnv(await filterOverrides(path));
    // Submodules are skipped: looking inside would load their config too.
    const st = await git(path, ['status', '--porcelain=v2', '--branch', '-z', '--ignore-submodules=all'], env);
    if (!st.ok) {
      return { ...repo, scanError: st.timedOut ? 'git timed out' : sanitize(st.stderr.split('\n')[0] ?? '') || 'git failed' };
    }
    const status = parseStatus(st.stdout);
    const [log, remote] = await Promise.all([
      status.unborn ? null : git(path, ['log', '-z', '-n', '10', '--format=%h%x00%an%x00%ct%x00%s'], env),
      git(path, ['config', '--get', 'remote.origin.url'], env),
    ]);
    return {
      ...repo,
      status: { ...status, branch: status.branch && sanitize(status.branch) },
      commits: parseLog(log?.stdout ?? '').map((c) => ({ ...c, author: sanitize(c.author), subject: sanitize(c.subject) })),
      slug: githubSlug(remote.stdout),
    };
  } catch (e) {
    return { ...repo, scanError: (e as Error).message };
  }
}

/** Scans a few repos at a time and reports each as soon as it is ready. */
export async function scanAll(paths: string[], onResult: (repo: Repository) => void = () => {}, limit = 8): Promise<Repository[]> {
  const results = new Array<Repository>(paths.length);
  let next = 0;
  const worker = async () => {
    while (next < paths.length) {
      const i = next++;
      results[i] = await scanRepo(paths[i]!);
      onResult(results[i]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, paths.length) }, worker));
  return results;
}
