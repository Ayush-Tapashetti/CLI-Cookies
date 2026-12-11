# 04 Architecture (FROZEN)
## Stack
| Dimension | Choice | Why |
|---|---|---|
| Language | TypeScript strict, Node >=22.13 | User choice |
| TUI | Ink 8 + React 19 | User choice; keyboard dashboard |
| Git data | git CLI, machine-readable output | No library to drift from real git |
| GitHub data | gh CLI | Existing login, no stored tokens |
| Storage | one JSON file in ~/.config/gitdeck | Only the folder list is saved |
## Dials
Interactivity experimental. Local refresh 10 s, GitHub 2 min, r forces. Auth none.
## Rendering & SEO
None.
## Layering
ui -> services -> adapters; services call domain (pure).
## Data flow & trust boundaries
```mermaid
flowchart LR
  Config[(roots.json)] --> Scan --> Git[git, per repo] --> UI
  Scan --> GH[gh] --> GitHub
  UI -->|keypress| Open[editor / browser]
```
## Security & masking
- Repositories are untrusted: arguments are passed as arrays, never through a shell
- git runs with GIT_OPTIONAL_LOCKS=0, core.fsmonitor=false, core.hooksPath=/dev/null; filters, external diff and pagers must not be triggered
- Branch names, commit subjects and PR titles are sanitised before drawing
- Browser opens only https://github.com URLs
## Containers
Disabled.
## Folder structure
See repo.structure.txt
## Environment variables
See .env.example
## Pinned dependencies
ink 8.0.0, react 19.3.1; dev: typescript 6.0.3, vitest 5.1.2, @types/node 22.20.7, @types/react 19.3.3, ink-testing-library 4.0.0, eslint 10.16.0, typescript-eslint 8.74.0
## Run commands
npm install; npm run build; npm link. Arch: pacman -S nodejs npm git github-cli
## Concurrency
At most 8 repos scanned at once; each git call times out after 5 s.
## Decisions log
- git CLI over a JS git library: matches the user's real git
- gh over a token: nothing secret to store
- TypeScript 6.0.3: typescript-eslint does not yet support 7
