# cli-cookies

Small terminal tools for everyday coding: a pet that reacts to your work, a git dashboard and a system monitor.

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Node 22.13+](https://img.shields.io/badge/node-%E2%89%A5%2022.13-339933)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

![termipet's cat in its three forms: kitten, cat with a collar, and royal with a crown](termipet/reports/evolution.png)

[Pick a cookie](#the-cookies) · [Quickstart](#quickstart) · [Usage](#usage) · [Roadmap](#roadmap)

## Table of Contents

<!-- toc:start -->
- [The cookies](#the-cookies)
- [Features](#features)
  - [What termipet does](#what-termipet-does)
  - [What gitdeck does](#what-gitdeck-does)
  - [What archpulse does](#what-archpulse-does)
- [Quickstart](#quickstart)
  - [Install termipet](#install-termipet)
  - [Install gitdeck](#install-gitdeck)
  - [Install archpulse](#install-archpulse)
- [Usage](#usage)
  - [Use termipet](#use-termipet)
  - [Use gitdeck](#use-gitdeck)
  - [Use archpulse](#use-archpulse)
- [Configuration](#configuration)
- [How it fits together](#how-it-fits-together)
- [Development](#development)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
<!-- toc:end -->

## The cookies

| Tool | What you get | Made for | Details |
|---|---|---|---|
| **termipet** | A cat in your prompt or a tmux pane that reacts to commands, tests and commits | zsh or bash | [termipet README](termipet/README.md) |
| **gitdeck** | One dashboard for many git repos: changes, sync state, commits, pull requests and CI | Linux, with `git` | [gitdeck README](gitdeck/README.md) |
| **archpulse** | A live view of CPU, memory, temperature, network, battery, disks, services and updates | Arch Linux | [archpulse README](archpulse/README.md) |

> [!NOTE]
> These are early versions. Automated tests run against sample data on Linux. They have not yet been verified on a real Arch laptop or on macOS.

## Features

### What termipet does
- **Reacts to your work:** passing tests and commits feed the cat; failures and force-pushes upset it.
- **Grows with you:** levels, three forms, trophies, four mini-games and daily stats.
- **Keeps you paced:** a 25/5 focus timer and break reminders.
- **Keeps secrets out:** it stores the kind of event, never the command text.

### What gitdeck does
- **See what needs attention first:** failing CI, then uncommitted, unpushed and behind.
- **Stays read-only:** it never commits, fetches, pulls, pushes or switches branches.
- **Handles untrusted repos with care:** repo-local hooks, filters and file-system monitors are disabled while scanning.
- **Works without GitHub:** pull requests and CI appear when `gh` is logged in.

### What archpulse does
- **Glance and go:** history charts and alerts for heat, full disks, high memory, low battery and failed services.
- **Looks deeper:** tabs for services and updates, journal errors and top processes.
- **Never uses sudo:** it only reads, and update checks use `checkupdates`.
- **Degrades gracefully:** a missing sensor or tool only blanks its own line.

## Quickstart

You need Node 22.13 or newer, npm and git. Clone or download this repository, open a terminal in its folder, then install the tool you want.

### Install termipet

```bash
cd termipet
npm install && npm run build && npm link
termipet hatch Iggy
```

Add one line to your shell config, then open a new terminal:

```bash
eval "$(termipet init zsh)"    # in ~/.zshrc
eval "$(termipet init bash)"   # in ~/.bashrc
```

Your prompt now starts with something like `(=^.^=) Lv1 ♥80`.

### Install gitdeck

```bash
cd gitdeck
npm install && npm run build && npm link
gitdeck add ~/code
gitdeck
```

Replace `~/code` with the folder that holds your repositories. Run `gh auth login` to see pull requests and CI.

### Install archpulse

```bash
cd archpulse
npm install && npm run build && npm link
archpulse
```

> [!TIP]
> If `npm link` fails with a permission error (common with a system-wide Node, as on Arch), run `npm config set prefix ~/.local` once, make sure `~/.local/bin` is on your `PATH`, and try again. You do not need sudo.

<details>
<summary>Arch packages</summary>

```bash
sudo pacman -S nodejs npm git github-cli xdg-utils pacman-contrib tmux
```

`github-cli` and `xdg-utils` serve gitdeck, `pacman-contrib` serves archpulse, and `tmux` serves termipet's live pane.

</details>

## Usage

### Use termipet

```bash
termipet status
termipet pane              # inside tmux
termipet focus start
termipet play mouse        # also: guess, rps, typing
termipet trophies
termipet stats --days 7
```

### Use gitdeck

| Key | Action |
|---|---|
| `j` `k` or arrows | Move |
| `/` | Search by name |
| `d` | Show only repos with changes |
| `o` / `b` | Open in your editor / on GitHub |
| `r` / `q` | Refresh / quit |

`gitdeck --plain` prints a simple list of local state.

### Use archpulse

| Key | Action |
|---|---|
| `1` `2` `3` `4` | Overview, services, logs, processes |
| `j` `k` or arrows | Scroll |
| `c` / `m` | Sort processes by CPU or memory |
| `r` / `q` | Refresh / quit |

`archpulse --once` prints one snapshot and exits.

## Configuration

Everything works without configuration.

| Variable | Tool | Purpose |
|---|---|---|
| `TERMIPET_HOME` | termipet | Where the cat's data lives (default `~/.termipet`) |
| `TERMIPET_DISABLE` | termipet | Set to `1` to pause recording in a shell |
| `GITDECK_HOME` | gitdeck | Config folder (default `~/.config/gitdeck`) |
| `VISUAL`, `EDITOR` | gitdeck | Editor opened with `o` |

<details>
<summary>Placeholders in the example env files that the code does not read</summary>

`INTEGRATION_MODE` and `FORCE_FALLBACK` are reserved for termipet's planned AI personality. `SITE_URL` and `ALLOW_INDEXING` exist only to satisfy a planning check.

</details>

## How it fits together

```mermaid
flowchart LR
  Shell["zsh or bash hook"] --> Pet["termipet"]
  Repos["local git repos"] --> Deck["gitdeck"]
  GH["GitHub via gh"] --> Deck
  Linux["proc, sys, systemd"] --> Pulse["archpulse"]
  Pet --> Screen["your terminal"]
  Deck --> Screen
  Pulse --> Screen
```

Each tool is a separate package with its own dependencies. All are written in strict TypeScript; the dashboards use Ink.

## Development

Run these for each tool, starting from the repository root (shown for gitdeck):

```bash
cd gitdeck
npm ci
npm run typecheck && npm run lint && npm run build && npm test
```

CI runs the same steps for every tool, and a real zsh and bash test for termipet. See [the workflow](.github/workflows/ci.yml) and the [changelog](CHANGELOG.md).

## Roadmap

- [ ] pacman-pilot: package browsing, orphan detection and safe cleanup (planning)
- [ ] loglens: search and tail logs
- [ ] snipvault: snippet and command manager
- [ ] taskforge: local-first task manager
- [ ] netcanvas: network dashboard
- [ ] devpulse: personal coding dashboard
- [ ] termipet AI personality
- [ ] gitdeck stash view and JSON output

## Contributing

Bug reports and ideas are welcome as GitHub issues. Before a pull request, run the checks in [Development](#development) for the tool you changed.

## License

Released under the [MIT License](LICENSE).
