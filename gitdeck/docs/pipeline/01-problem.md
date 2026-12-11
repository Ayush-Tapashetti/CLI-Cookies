# 01 Problem & Guardrails
## Problem
A developer with many local repositories needs one view of their state because checking each by hand is slow and unfinished work gets forgotten, so the app scans chosen folders and shows branches, changes, commits, pull requests and CI status.
## Core journey
1. Add one or more folders to scan
2. Open gitdeck and see every repo's branch, changes, sync state, PRs and CI
3. Select a repo to see details and open it in the editor or browser
## Personas & deployment
- p1: developer with many repos, starting or ending a session
- Deployment: cli
## Deterministic vs model
Nothing is model-backed.
- code: repository discovery
- code: branch, dirty-file, ahead/behind and commit parsing
- code: sorting and filtering
- code: PR and CI status mapping from gh output
- code: opening editor or browser safely
## Hard limits
- [hard] Never changes a repository: no commit, checkout, fetch, pull or push
- [hard] Scanning a repo must not run code from its config or hooks
- [hard] Local data works offline and without gh
- [hard] Uses the existing gh login and never stores tokens
- [hard] Runs on Arch Linux
- [soft] First screen appears in under 1 s and rows fill in as scans finish; target 50 repos
## Signals
| Signal | Value | Why |
|---|---|---|
| heavy_interactivity | true | keyboard-driven dashboard |
| realtime_required | true | refreshes while open |
| offline_first | true | local git works without network |
| visual_polish | high | a dashboard is read at a glance |
| multi_user | false | single user |
| needs_identity | false | gh handles GitHub login |
| seo_required | false | CLI tool |
| containers_allowed | false | needs direct access to local repos |
## Assumptions
- Ahead/behind reflects the last fetch the user ran
- Only GitHub remotes get PR and CI data
- Quick actions in v1 are open in editor and open in browser only
