# 03 Domain & Schema
Only ScanRoot is saved to disk. Everything else is rebuilt by scanning.
Scan depth: 3 levels. Skips node_modules and hidden folders; does not look inside a found repo.
## Entities
### ScanRoot
| Field | Type | Null |
|---|---|---|
| id | text | no |
| path | text | no |
| added_at | timestamp | no |
### Repository
| Field | Type | Null |
|---|---|---|
| id | text | no |
| scan_root_id | text | no |
| path | text | no |
| name | text | no |
| branch | text | yes |
| detached | bool | no |
| staged | int | no |
| unstaged | int | no |
| untracked | int | no |
| conflicts | int | no |
| ahead | int | yes |
| behind | int | yes |
| remote_url | text | yes |
| scan_error | text | yes |
| scanned_at | timestamp | no |
### Commit
| Field | Type | Null |
|---|---|---|
| id | text | no |
| repository_id | text | no |
| short_hash | text | no |
| subject | text | no |
| author | text | no |
| committed_at | timestamp | no |
### PullRequest
| Field | Type | Null |
|---|---|---|
| id | text | no |
| repository_id | text | no |
| number | int | no |
| title | text | no |
| branch | text | no |
| draft | bool | no |
| url | text | no |
### CiRun
| Field | Type | Null |
|---|---|---|
| id | text | no |
| repository_id | text | no |
| branch | text | no |
| state | text | no |
| url | text | yes |
## ER diagram
```mermaid
erDiagram
  ScanRoot ||--o{ Repository : contains
  Repository ||--o{ Commit : has
  Repository ||--o{ PullRequest : has
  Repository ||--o{ CiRun : has
```
## State machines
| From | Event | To |
|---|---|---|
| pending | start | scanning |
| scanning | success | ready |
| scanning | error | failed |
| ready | refresh | scanning |
| failed | refresh | scanning |
## Domain function contracts
- `parseStatus(porcelainV2: string) -> LocalStatus` : Input is NUL-separated porcelain v2 with branch headers. ahead/behind are null without an upstream.
- `parseLog(output: string) -> Commit[]` : At most 10 commits; empty for a repo with no commits.
- `githubSlug(remoteUrl: string) -> 'owner/name' | null` : Only github.com over https or ssh.
- `ciState(runs: GhRun[]) -> 'passing' | 'failing' | 'running' | 'none'` : Judge the newest run of each workflow on the current branch: any failure wins, then running.
- `attentionRank(repo: Repository, ci: CiState) -> int` : 0 failing CI or scan error, 1 uncommitted or conflicts, 2 unpushed, 3 behind, 4 clean. Ties by name.
- `filterRepos(repos, query: string, dirtyOnly: bool) -> repos` : Case-insensitive name match; dirty means any staged, unstaged, untracked or conflict.
- `sanitize(text: string) -> string` : Strips control characters from commit subjects, branch names and PR titles before drawing.
- `transition(state: ScanState, event: ScanEvent) -> ScanState` : Pure state machine.
## Traceability
| Feature | Entities | Functions |
|---|---|---|
| FEAT-001 | ScanRoot, Repository | - |
| FEAT-002 | Repository, Commit | parseStatus, parseLog, sanitize |
| FEAT-003 | Repository | attentionRank, filterRepos, sanitize, transition |
| FEAT-004 | Repository, PullRequest, CiRun | githubSlug, ciState, sanitize |
| FEAT-005 | Repository | githubSlug |
| FEAT-006 | Repository | - |
| FEAT-007 | Repository | - |
