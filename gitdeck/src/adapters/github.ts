import { homedir } from 'node:os';
import { ciState, sanitize } from '../domain/rules.js';
import type { CiState, GhRun, PullRequest } from '../domain/types.js';
import { run, type Result } from './run.js';

export type GitHubInfo =
  | { ok: true; pulls: PullRequest[]; ci: CiState; ciUrl: string | null }
  | { ok: false; reason: string };

function reason(r: Result): string {
  if (r.missing) return 'gh is not installed (pacman -S github-cli)';
  if (r.timedOut) return 'GitHub timed out';
  if (/auth login|not logged|authentication|HTTP 401/i.test(r.stderr)) return 'not logged in: run gh auth login';
  return 'GitHub unavailable';
}

export async function githubInfo(slug: string, branch: string | null, bin = 'gh'): Promise<GitHubInfo> {
  // --repo plus a neutral cwd means gh never reads the local repository.
  const gh = (args: string[]) => run(bin, [...args, `--repo=${slug}`], { cwd: homedir(), timeout: 15_000, env: { ...process.env, GH_PROMPT_DISABLED: '1' } });
  const [prs, runs] = await Promise.all([
    gh(['pr', 'list', '--limit=20', '--json=number,title,headRefName,isDraft,url']),
    branch ? gh(['run', 'list', `--branch=${branch}`, '--limit=20', '--json=workflowName,status,conclusion,createdAt,url']) : null,
  ]);
  if (!prs.ok) return { ok: false, reason: reason(prs) };
  if (runs && !runs.ok) return { ok: false, reason: reason(runs) };
  try {
    const raw = JSON.parse(prs.stdout) as { number: number; title: string; headRefName: string; isDraft: boolean; url: string }[];
    const ciRuns = runs ? (JSON.parse(runs.stdout) as GhRun[]) : [];
    return {
      ok: true,
      pulls: raw.map((p) => ({ number: p.number, title: sanitize(p.title), branch: sanitize(p.headRefName), draft: p.isDraft, url: p.url })),
      ci: ciState(ciRuns),
      ciUrl: ciRuns[0]?.url ?? null,
    };
  } catch {
    return { ok: false, reason: 'unexpected reply from gh' };
  }
}
