# 01 Problem & Guardrails
## Problem
A student developer needs a playful companion in the terminal because coding alone with failing commands is dull and draining, so the app watches command, test and git results and produces a pet whose mood and growth reflect their habits.
## Core journey
1. Install and add one line to .zshrc or .bashrc to hatch the pet
2. Code as usual while the pet reacts to commands, tests and commits
3. Check on the pet (prompt or tmux pane) to see mood, level, unlocks and break reminders
## Personas & deployment
- p1: student developer, beginner to intermediate, during everyday coding
- Deployment: cli
## Deterministic vs model
| Capability | Owner (code / model) | Fallback if model fails |
|---|---|---|
| detect exit codes, syntax errors and test results | code | n/a |
| XP, levels, mood and hunger state transitions | code | n/a |
| git commit streaks and force-push detection | code | n/a |
| evolution and achievement unlock rules | code | n/a |
| focus and break timers | code | n/a |
| secret masking before any model call | code | n/a |
| personality comments on errors and milestones | model | canned lines chosen by mood and event |
## Hard limits
- [hard] Secrets and personal data in commands are never stored or sent unmasked
- [hard] The shell hook never changes a command's exit code or output, and a pet crash never breaks the shell
- [hard] Prompt hook adds under 50 ms and never waits on the network
- [hard] Everything except AI comments works offline
- [hard] Runs on zsh and bash, macOS and Linux
- [soft] AI personality is opt-in and free to run by default
## Signals
| Signal | Value | Why |
|---|---|---|
| heavy_interactivity | false | it reacts passively; the user mostly codes |
| realtime_required | true | tmux pane updates live from local events |
| offline_first | true | terminal tool must work without network |
| visual_polish | high | the ASCII creature is the product |
| multi_user | false | one pet per user |
| needs_identity | false | local data only |
| seo_required | false | CLI tool |
| containers_allowed | false | must hook into the host shell |
## Assumptions
- Working name: termipet
- AI comments are off until the user enables them
- Pet state is stored locally on the machine
- Windows/PowerShell is out of scope
