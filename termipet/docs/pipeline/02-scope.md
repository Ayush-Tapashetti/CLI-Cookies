# 02 Scope
## P0 (max 5 product features)
| ID | Feature | Persona | Acceptance check | Interactivity |
|---|---|---|---|---|
| FEAT-001 | Command and test watcher: zsh/bash hook records exit codes, syntax errors and test results | p1 | Hook preserves the exit code; a passing pytest yields one test_passed event | none |
| FEAT-002 | Mood, XP and fainting: Errors lower mood, passes feed and level up; at zero it faints; a passing test or commit revives | p1 | Replaying a fixed event list always gives the same state; a fainted cat revives on test_passed | low |
| FEAT-003 | ASCII cat in prompt and tmux: Cat face in the prompt and an animated tmux pane | p1 | Pane reflects a new event within 2 seconds; prompt works without tmux | experimental |
| FEAT-004 | Git habits: Commits feed the cat, daily streaks add XP, force-push upsets it | p1 | A successful commit feeds once; git push --force lowers mood | low |
| FEAT-005 | Focus and break buddy: Pomodoro timer and break or sleep nags | p1 | A 25 minute session ends with a break reminder under a fake clock | low |
## P1 (deferred)
- FEAT-006 Evolution and unlocks: New cat forms and achievements
- FEAT-008 Mini-games: Short terminal games to cheer the cat up
- FEAT-009 Daily stats report: Errors, passes and streaks per day
- FEAT-010 Friend visits: Export a pet card; import a friend's card to visit
- FEAT-011 Custom skins: User-made ASCII art
## P2 (later)
- FEAT-007 AI personality: opt-in comments with canned fallback
## Infrastructure (conditional)
- FEAT-AUTH: cut because single user, local data
- FEAT-SEO: cut because CLI tool
## Differentiators
| ID | Name | Why it matters here | How it is demonstrated |
|---|---|---|---|
| DIFF-001 | Do-no-harm shell hook | A pet must never slow or break the shell | Tests for exit code preservation, crash isolation and a 50 ms budget |
| DIFF-002 | Private by design | Commands can contain secrets | Only event types are stored; a test feeds fake tokens and finds none on disk |
| DIFF-003 | Replayable pet engine | Mood and XP must be predictable | Event-log replay test produces identical state |
## Cut list
- FEAT-AUTH: single user, local data
- FEAT-SEO: CLI tool, not meant to be found through search
- Windows/PowerShell: out of scope for zsh and bash
- Online server or accounts: friend visits work through shared card files
## Traceability
| Feature | Entities | Routes |
|---|---|---|
| FEAT-001 | Event | CLI termipet record |
| FEAT-002 | Pet, Event | CLI termipet status |
| FEAT-003 | Pet | CLI termipet prompt, CLI termipet watch |
| FEAT-004 | Event, Streak | CLI termipet record |
| FEAT-005 | FocusSession | CLI termipet focus, CLI termipet break |
| FEAT-006 | Pet, Achievement | CLI termipet trophies |
| FEAT-007 | Comment, Event | CLI termipet say |
| FEAT-008 | Pet | CLI termipet play |
| FEAT-009 | Event, Streak | CLI termipet stats |
| FEAT-010 | Pet, PetCard | CLI termipet card, CLI termipet visit |
| FEAT-011 | Skin | CLI termipet skin |
