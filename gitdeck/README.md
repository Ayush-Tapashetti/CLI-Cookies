# gitdeck

A read-only terminal dashboard that shows which of your git repos need attention.

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Node 22.13+](https://img.shields.io/badge/node-%E2%89%A5%2022.13-339933)
![Read-only](https://img.shields.io/badge/git-read--only-555555)

```text
gitdeck  3/3 repos

> api                            ●2   api  main
  notes                           ✓   ~/code/api
  web                             ✓   staged 0  changed 1  untracked 1
                                      no upstream
                                      not a GitHub repo
                                      Recent commits
                                        cba88ad Add first draft of api 0m
↑↓/jk move  / search  d dirty  o editor  b browser  r refresh  q quit
```

*Output on three sample repositories, with the path shortened.* Part of [cli-cookies](../README.md).

## Table of Contents

<!-- toc:start -->
- [Features](#features)
- [Quickstart](#quickstart)
- [Usage](#usage)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Limitations](#limitations)
- [Development](#development)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
<!-- toc:end -->

## Features

- **One view of every repo:** branch, changed files, ahead and behind, and the last 10 commits.
- **Attention first:** failing CI or scan errors, then changes, unpushed, behind, clean.
- **Pull requests and CI:** from GitHub through your existing `gh` login.
- **Fast to navigate:** search, a dirty-only filter, and open in your editor or browser.
- **Hands off:** it never commits, fetches, pulls, pushes or switches branches.
- **Careful with untrusted repos:** repo-local hooks, filters and file-system monitors are disabled while scanning.

## Quickstart

You need Node 22.13 or newer, npm and git, on Linux. Run this inside the `gitdeck` folder:

```bash
npm install && npm run build && npm link
gitdeck add ~/code
gitdeck
```

Replace `~/code` with the folder that holds your repositories. It is searched 3 levels deep.

> [!TIP]
> If `npm link` fails with a permission error, run `npm config set prefix ~/.local` once, add `~/.local/bin` to your `PATH`, and try again.

For pull requests and CI, install the GitHub CLI and log in:

```bash
sudo pacman -S github-cli xdg-utils    # Arch
gh auth login
```

## Usage

| Command | What it does |
|---|---|
| `gitdeck` | Opens the dashboard |
| `gitdeck --plain` | Prints a simple list of local state |
| `gitdeck add <folder>` | Adds a folder to scan |
| `gitdeck roots` | Lists your folders |
| `gitdeck remove <folder>` | Removes a folder from the list (deletes nothing) |

| Key | Action |
|---|---|
| `j` `k` or arrows | Move |
| `/` | Search by name (Enter keeps it, Esc clears) |
| `d` | Show only repos with changes |
| `o` | Open in `$VISUAL` or `$EDITOR` |
| `b` | Open the branch's pull request, or the repo, on GitHub |
| `r` | Refresh now, including GitHub |
| `q` | Quit |

| Mark | Meaning |
|---|---|
| `✗` | Failing CI or a scan error |
| `●` | Changed files |
| `↑` / `↓` | Commits to push / to pull |
| `✓` | Clean |

## Configuration

| Variable | Purpose |
|---|---|
| `GITDECK_HOME` | Config folder (default `~/.config/gitdeck`) |
| `VISUAL`, `EDITOR` | Editor opened with `o` |

`SITE_URL` and `ALLOW_INDEXING` appear in the example env file but the code does not read them.

Local data refreshes every 10 seconds and GitHub data every 2 minutes.

## How it works

```mermaid
flowchart LR
  Folders["your folders"] --> Scan["scanner"]
  Scan --> Git["git"]
  Scan --> GH["gh"]
  Git --> UI["dashboard"]
  GH --> UI
```

Only your folder list is saved. Everything else is rebuilt on each scan.

## Limitations

- Ahead and behind reflect your last `git fetch`.
- Changes inside submodules are not shown.
- Repos that rely on repo-local git filters may show extra changes.
- `--plain` shows no CI or pull requests.
- GitHub only.
- GitHub data has been tested with a stand-in for `gh`, not a real account. Arch is unverified.

## Development

```bash
npm ci
npm run typecheck && npm run lint && npm run build && npm test
```

## Roadmap

- [ ] Stash and stale-branch view
- [ ] JSON output

## Contributing

Bug reports and ideas are welcome as GitHub issues. Before a pull request, run the checks in [Development](#development).

## License

[MIT](LICENSE)
