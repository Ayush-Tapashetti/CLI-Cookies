# termipet

A cat that lives in your terminal and reacts to your commands, tests and commits.

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Node 22.13+](https://img.shields.io/badge/node-%E2%89%A5%2022.13-339933)
![Shells: zsh and bash](https://img.shields.io/badge/shell-zsh%20%7C%20bash-555555)

![termipet's cat as a kitten, as a cat with a collar, and as a royal cat with a crown](reports/evolution.png)

Part of [cli-cookies](../README.md).

## Table of Contents

<!-- toc:start -->
- [Features](#features)
- [Quickstart](#quickstart)
- [Usage](#usage)
- [How the game works](#how-the-game-works)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Limitations](#limitations)
- [Uninstall](#uninstall)
- [Development](#development)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
<!-- toc:end -->

## Features

- **Feeds on good work:** passing tests and commits heal and level up your cat.
- **Notices mistakes:** failed commands, typos and force-pushes lower its health.
- **Lives where you work:** a face in your prompt, or a pixel cat in a tmux pane.
- **Grows:** three forms, nine trophies, four mini-games and daily stats.
- **Keeps you paced:** a focus timer and break reminders.
- **Social and custom:** share a pet card with a friend, or draw your own skin.
- **Private:** only the kind of each event is stored, never the command text. Nothing is sent anywhere.

## Quickstart

You need Node 22.13 or newer, npm, and zsh or bash. Run this inside the `termipet` folder:

```bash
npm install && npm run build && npm link
termipet hatch Iggy
```

Add one line to your shell config, after any prompt theme setup, then open a new terminal:

```bash
eval "$(termipet init zsh)"    # in ~/.zshrc
eval "$(termipet init bash)"   # in ~/.bashrc
```

Your prompt now starts with something like `(=^.^=) Lv1 ♥80`.

> [!TIP]
> If `npm link` fails with a permission error, run `npm config set prefix ~/.local` once, add `~/.local/bin` to your `PATH`, and try again.

## Usage

| Command | What it does |
|---|---|
| `termipet status` | Health, level, XP, streak and a sassy remark |
| `termipet pane` | Opens the live cat in a tmux split |
| `termipet watch` | Live cat in the current terminal (Ctrl-C quits) |
| `termipet focus start` | 25 minute focus, 5 minute break (`--minutes`, `--break`) |
| `termipet focus stop` | Cancels the session |
| `termipet trophies` | Trophies and current form |
| `termipet play mouse` | Mini-game; also `guess`, `rps`, `typing` |
| `termipet stats --days 7` | Daily passes, failures, typos and commits |
| `termipet card` | Saves your pet card as a file |
| `termipet visit friend.json` | Shows a friend's cat next to yours |
| `termipet skin template my.json` | Writes an editable skin file |
| `termipet skin use my.json` | Applies it (`termipet skin reset` undoes) |

Example after three passing test runs:

```text
Iggy: happy  Lv1  ♥100  XP 30  streak 0d (best 0d)
"Look at you, being competent."
```

## How the game works

| Event | Health | XP |
|---|---|---|
| Test passed | +8 | +10 |
| Commit | +6 | +8 |
| Command failed | -2 | 0 |
| Typo (command not found) | -4 | 0 |
| Test failed | -6 | 0 |
| Force-push | -10 | 0 |
| Mini-game win (first 3 a day) | +5 | 0 |

- A new cat starts at 80 health. It loses 5 for each full day you are away.
- At 0 it faints. A passing test or a commit revives it at 30.
- Each 100 XP is a level. Level 3 adds a collar and level 6 a crown.
- Committing on consecutive days adds bonus XP, up to 10.
- A break reminder appears after 90 minutes of activity, and a bedtime one from midnight to 5 am.

## Configuration

| Variable | Purpose |
|---|---|
| `TERMIPET_HOME` | Data folder (default `~/.termipet`) |
| `TERMIPET_DISABLE` | Set to `1` to pause recording in this shell |
| `NO_COLOR` | Set to `1` for the plain ASCII cat in the pane |

`INTEGRATION_MODE`, `FORCE_FALLBACK`, `SITE_URL` and `ALLOW_INDEXING` appear in the example env file but the code does not read them.

## How it works

```mermaid
flowchart LR
  Hook["shell hook"] --> Classify["classify the command"]
  Classify --> Log["event log"]
  Log --> Engine["game rules"]
  Engine --> Prompt["prompt face"]
  Engine --> Pane["tmux pane"]
```

## Limitations

- The prompt face updates one prompt late, because recording runs in the background.
- Prompt themes that rebuild the prompt, such as starship or powerlevel10k, can hide the face.
- In bash with `HISTCONTROL=ignorespace`, a command starting with a space may be scored as the previous one.
- Custom skins replace the collar and crown.
- Tested on Linux only. macOS and Windows are unverified.

## Uninstall

Remove the `eval` line from your shell config, run `npm unlink -g termipet`, and delete `~/.termipet` if you no longer want your cat.

## Development

```bash
npm ci
npm run typecheck && npm run lint && npm run build && npm test
python3 scripts/shell-test.py
```

The last command needs both bash and zsh installed.

## Roadmap

- [ ] AI personality with canned lines as fallback

## Contributing

Bug reports and ideas are welcome as GitHub issues. Before a pull request, run the checks in [Development](#development).

## License

[MIT](LICENSE)
