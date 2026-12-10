# 02 Scope
## P0
| ID | Feature | Persona | Acceptance check | Interactivity |
|---|---|---|---|---|
| FEAT-001 | Live metrics: CPU, memory, disks, temperatures, network rates and battery | p1 | Fixture /proc and /sys files give exact values; a missing sensor shows as unavailable | none |
| FEAT-002 | Services and journal errors: Failed systemd units and recent error-level log lines | p1 | Sample systemctl and journalctl output lists the right units and messages | low |
| FEAT-003 | Pending updates: Count and list of repo updates | p1 | checkupdates exit codes map to updates, none, or unavailable | low |
| FEAT-004 | Dashboard with tabs and charts: Overview with history charts; tabs for services and logs | p1 | Number keys switch tabs; charts fit narrow terminals | experimental |
| FEAT-005 | Alerts: Highlight high temperature, full disk, low battery, high memory and failed services | p1 | Each threshold raises one alert and clears when the value recovers | low |
## P1 (built after v0.1)
- FEAT-006 Top processes
## Infrastructure (conditional)
- FEAT-AUTH: cut because local tool
- FEAT-SEO: cut because CLI tool
## Differentiators
| ID | Name | Why it matters here | How it is demonstrated |
|---|---|---|---|
| DIFF-001 | Degrades panel by panel | Laptops differ in sensors and tools | Tests remove each source and the rest still renders |
| DIFF-002 | Light on the machine | A monitor must not be the load | Measured CPU use while the dashboard runs |
## Cut list
- FEAT-AUTH: local tool
- FEAT-SEO: CLI tool
- Restarting services, installing updates: read-only
- GPU stats and AUR updates: not requested
## Traceability
| Feature | Entities | Routes |
|---|---|---|
| FEAT-001 | Sample | CLI archpulse |
| FEAT-002 | Unit, LogEntry | CLI archpulse |
| FEAT-003 | Update | CLI archpulse |
| FEAT-004 | Sample | CLI archpulse |
| FEAT-005 | Alert, Sample, Unit | CLI archpulse |
| FEAT-006 | Process | CLI archpulse |
