export interface LocalStatus {
  branch: string | null;
  detached: boolean;
  unborn: boolean;
  staged: number;
  unstaged: number;
  untracked: number;
  conflicts: number;
  ahead: number | null;
  behind: number | null;
}
export interface Commit { shortHash: string; author: string; committedAt: number; subject: string }
export interface PullRequest { number: number; title: string; branch: string; draft: boolean; url: string }
export type CiState = 'passing' | 'failing' | 'running' | 'none';
export interface GhRun { workflowName: string; status: string; conclusion: string; createdAt: string; url: string }
export type ScanState = 'pending' | 'scanning' | 'ready' | 'failed';
export interface Repository {
  id: string;
  path: string;
  name: string;
  status: LocalStatus | null;
  commits: Commit[];
  slug: string | null;
  scanError: string | null;
}
