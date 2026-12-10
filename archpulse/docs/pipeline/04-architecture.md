# 04 Architecture (FROZEN)
## Stack
| Dimension | Choice | Why |
|---|---|---|
| Language | TypeScript strict, Node >=22.13 | Same as gitdeck |
| TUI | Ink 8 + React 19 | Same as gitdeck |
| Metrics | /proc and /sys files, statfs | No extra processes every 2 s |
| Services, logs | systemctl and journalctl, JSON output | Machine-readable |
| Updates | checkupdates (pacman-contrib) | Uses its own database copy |
## Dials
Interactivity experimental. Polling. No auth.
## Rendering & SEO
None.
## Layering
ui -> services -> adapters; services call domain (pure).
## Data flow & trust boundaries
```mermaid
flowchart LR
  Proc[/proc, /sys/] --> Collector
  Tools[systemctl, journalctl, checkupdates] --> Collector --> Alerts --> UI
```
## Security & masking
Arguments passed as arrays, no shell, no sudo. Log text is sanitised before drawing. Nothing is sent or saved.
## Containers
Disabled.
## Folder structure
See repo.structure.txt
## Environment variables
See .env.example
## Pinned dependencies
Same versions as gitdeck.
## Run commands
pacman -S nodejs npm pacman-contrib; npm install; npm run build; npm link
## Decisions log
- Read files directly instead of a system-information library: fewer dependencies, testable with fixtures
- Plain checkupdates, never pacman -Sy: avoids partial-upgrade risk
