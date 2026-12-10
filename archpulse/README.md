# archpulse

A live, read-only terminal dashboard for the health of an Arch Linux laptop.

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Node 22.13+](https://img.shields.io/badge/node-%E2%89%A5%2022.13-339933)
![Platform: Arch Linux](https://img.shields.io/badge/platform-Arch%20Linux-1793d1)

```text
 1 Overview  2 Services  3 Logs  4 Procs   1 alert

! example.service has failed
CPU                                   ▂▂▂▃▅▄▃▂▃▃ 23%
RAM                                   ▅▅▅▅▅▅▅▅▅▅ 4.6G/8.0G
TEMP                                  ▅▅▅▅▆▅▅▅▅▅ 56°C
DOWN                                  ▂▃▂▅█▆▄▃▄▄ 674K/s
UP                                    ▁▁▁▂▂▂▁▁▁▁ 89.8K/s
BAT   ███████████████████████████████████░░░░░░░ 84% Charging

DISK  ██████████████████████████░░░░░░░░░░░░░░░░ 62% of 476G  /

Failed services: 1
Journal errors:  0
Updates:         12
1-4/←→ tabs  ↑↓ scroll  r refresh  q quit
```

*Screen drawn from made-up sample data.* Part of [cli-cookies](../README.md).

## Table of Contents

<!-- toc:start -->
- [Features](#features)
- [Quickstart](#quickstart)
- [Usage](#usage)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Limitations](#limitations)
- [Development](#development)
- [Contributing](#contributing)
- [License](#license)
<!-- toc:end -->

## Features

- **Live overview:** CPU, memory, temperature, network, battery and disks, with history charts.
- **Alerts:** heat, full disks, high memory, low battery and failed services.
- **Drill down:** failed services and pending updates, journal errors, top processes.
- **Safe:** never uses sudo, changes nothing and never touches the pacman database.
- **Degrades gracefully:** a missing sensor or tool only blanks its own line.

## Quickstart

You need Node 22.13 or newer and npm. Install `pacman-contrib` to see updates:

```bash
sudo pacman -S nodejs npm pacman-contrib
```

Then run this inside the `archpulse` folder:

```bash
npm install && npm run build && npm link
archpulse
```

> [!TIP]
> If `npm link` fails with a permission error, run `npm config set prefix ~/.local` once, add `~/.local/bin` to your `PATH`, and try again.

## Usage

| Command | What it does |
|---|---|
| `archpulse` | Opens the live dashboard |
| `archpulse --once` | Prints one snapshot and exits |

| Key | Action |
|---|---|
| `1` `2` `3` `4` | Overview, services and updates, logs, processes |
| Left, right, Tab | Switch tabs |
| `j` `k` or arrows | Scroll |
| `c` / `m` | On processes: sort by CPU or memory |
| `r` | Refresh now |
| `q` | Quit |

## Configuration

There is nothing to configure. `SITE_URL` and `ALLOW_INDEXING` appear in the example env file but the code does not read them.

| Alert | Fires when |
|---|---|
| Temperature | CPU is 85°C or hotter |
| Disk | A filesystem is 90% full or more |
| Memory | 90% used or more |
| Battery | 20% or less while discharging |
| Service | Any systemd unit has failed |

| Data | Refreshed |
|---|---|
| Metrics and processes | Every 2 seconds (processes only while that tab is open) |
| Services and journal | Every 30 seconds |
| Updates | At start and every 30 minutes |

## How it works

```mermaid
flowchart LR
  Kernel["proc and sys files"] --> Monitor["monitor"]
  Tools["systemctl, journalctl, checkupdates"] --> Monitor
  Monitor --> Alerts["alert rules"]
  Alerts --> UI["dashboard"]
```

## Limitations

- Update counts exclude AUR packages.
- The journal view shows the newest 50 errors since boot. Without journal permission you only see your own.
- Process CPU is a percentage of one core, so it can exceed 100.
- Battery, temperature, systemd and update parsing are tested with sample data, not on a real Arch laptop.
- On a cloud test machine it used about 1% of one CPU core. Your machine may differ.

## Development

```bash
npm ci
npm run typecheck && npm run lint && npm run build && npm test
```

## Contributing

Bug reports and ideas are welcome as GitHub issues. Before a pull request, run the checks in [Development](#development).

## License

[MIT](LICENSE)
