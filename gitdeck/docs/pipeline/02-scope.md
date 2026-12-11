# 02 Scope
## P0
| ID | Feature | Persona | Acceptance check | Interactivity |
|---|---|---|---|---|
| FEAT-001 | Folder scanning: Add or remove folders; find repos inside them | p1 | A fixture tree with 3 repos lists exactly 3; node_modules is skipped | low |
| FEAT-002 | Repository status: Branch, changed files, ahead/behind, last commit and recent commits | p1 | Fixture repos report correct counts; no file inside the repo changes | none |
| FEAT-003 | Keyboard dashboard with search, filter and smart sort: Navigate repos, open details, search by name, show only dirty ones; repos needing attention come first; auto refresh and r | p1 | Keys move and filter the list; a repo with failing CI or changes sorts above a clean one | experimental |
| FEAT-004 | Pull requests and CI status: Open PRs and latest CI result per GitHub repo through gh | p1 | With gh missing or logged out the dashboard still works and says why | low |
| FEAT-005 | Open in editor or browser: Open the selected repo or its PR | p1 | A repo path with spaces and symbols is passed as one argument | low |
## P1 (deferred)
- FEAT-006 Stash and stale-branch view: Surface stashes and old branches
- FEAT-007 Plain and JSON output: Print status for scripts
## Infrastructure (conditional)
- FEAT-AUTH: cut because gh handles login
- FEAT-SEO: cut because CLI tool
## Differentiators
| ID | Name | Why it matters here | How it is demonstrated |
|---|---|---|---|
| DIFF-001 | Safe scanning | Repo config can make git run programs | Test with a hostile repo config proves nothing runs |
| DIFF-002 | Progressive concurrent scan | 50 repos must not block the first screen | Timing test with 50 fixture repos |
## Cut list
- FEAT-AUTH: gh handles GitHub login
- FEAT-SEO: CLI tool
- Fetch, pull, push, branch switching: v1 is read-only
- GitLab: GitHub only
## Traceability
| Feature | Entities | Routes |
|---|---|---|
| FEAT-001 | ScanRoot, Repository | CLI gitdeck add, CLI gitdeck remove, CLI gitdeck roots |
| FEAT-002 | Repository, Commit | CLI gitdeck |
| FEAT-003 | Repository | CLI gitdeck |
| FEAT-004 | Repository, PullRequest, CiRun | CLI gitdeck |
| FEAT-005 | Repository | CLI gitdeck |
| FEAT-006 | Repository | CLI gitdeck |
| FEAT-007 | Repository | CLI gitdeck --json |
