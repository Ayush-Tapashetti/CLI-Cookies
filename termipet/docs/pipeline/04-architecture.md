# 04 Architecture (FROZEN)
## Stack
| Dimension | Choice | Why |
|---|---|---|
| Language | TypeScript strict, Node >=22.13 | User choice; npm install |
| Argument parsing | node:util parseArgs | No runtime dependencies |
| Storage | JSON files in ~/.termipet | User choice; offline, inspectable |
| UI | Plain ANSI | User choice; small and fast |
| Tests | Vitest | Pairs with TypeScript |

## Dials
Interactivity: experimental (animated cat). Realtime: polling the snapshot every 500 ms (limit: 2 s). Auth: none.
## Rendering & SEO
None. This is a CLI.
## Layering
cli -> services -> store; services call domain (pure). No arrows backwards.
## Data flow & trust boundaries
```mermaid
flowchart LR
  Shell[zsh / bash hook] -->|command + exit code, background| CLI
  CLI --> Classify[classifyCommand, in memory]
  Classify -->|event kind only| Log[(events.jsonl)]
  Log --> Engine[replay] --> Snap[(pet.json + prompt.txt)]
  Snap --> Prompt[shell prompt reads file]
  Snap --> Pane[tmux watch pane]
```
## Security & masking
- Command text is classified in memory and never written or sent
- Data directory is user-only (0700)
- No network calls in v1
## Hook performance
The hook starts recording in the background; the prompt only reads prompt.txt, so Node startup never delays the shell.
Shell aliases and functions that wrap tests or git are only recognised by the typed name.
## Containers
Disabled: the hook must run in the host shell.
## Folder structure
See repo.structure.txt
## Environment variables
See .env.example
## Pinned dependencies
Runtime: none. Dev: typescript 6.0.3, vitest 5.1.2, @types/node 22.20.7, eslint 10.16.0, typescript-eslint 8.74.0, prettier 3.10.2. No base images.
## Run commands
npm ci; npm run build; npm test; npm link
## Decisions log
- JSON files: SQLite rejected (extra setup, little query need)
- Plain ANSI: Ink rejected (heavier)
- TypeScript 6.0.3: 7.0 rejected because typescript-eslint 8.74.0 supports <6.1
- Web stages adapted for CLI: 05a storage, 05a5 errors, 05b rules and services, shell hook in place of integrations/routes, 06 terminal UI, 07 tests, 09 CI; 05d, 06a, 08 skipped
