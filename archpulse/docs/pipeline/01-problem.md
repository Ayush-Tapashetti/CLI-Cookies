# 01 Problem & Guardrails
## Problem
An Arch laptop user needs one live view of system health because the information is scattered across many commands, so the app collects it continuously and highlights what needs attention.
## Core journey
1. Run archpulse in a terminal
2. Glance at live CPU, memory, disk, temperature, network, battery and alerts
3. Open a panel to see top processes, failed services, pending updates or journal errors
## Personas & deployment
- p1: Arch laptop user
- Deployment: cli
## Deterministic vs model
Nothing is model-backed.
- code: parsing /proc and /sys
- code: rates and percentages from counter differences
- code: alert thresholds
- code: parsing systemctl, journalctl and checkupdates output
## Hard limits
- [hard] Read-only: never changes services, packages or files, and never asks for sudo
- [hard] A missing sensor or tool disables only its own panel
- [hard] Checking updates never touches the system package database
- [hard] Runs on Arch Linux with systemd
- [soft] Uses under 3% of one CPU core while idle on screen
- [soft] Works offline except the update check
## Signals
| Signal | Value | Why |
|---|---|---|
| heavy_interactivity | true | live dashboard with panels |
| realtime_required | true | metrics refresh continuously |
| offline_first | true | reads local system data |
| visual_polish | high | charts read at a glance |
| multi_user | false | single user |
| needs_identity | false | local tool |
| seo_required | false | CLI tool |
| containers_allowed | false | must read the host system |
## Assumptions
- Laptop, so battery and charging state are shown
- Update count comes from checkupdates (pacman-contrib); AUR is not included
- Journal errors are limited to what the current user may read
