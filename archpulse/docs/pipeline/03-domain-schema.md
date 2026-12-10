# 03 Domain & Schema
Nothing is saved to disk. History for charts is kept in memory (last 120 samples).
## Entities
### Sample
id (int), at (timestamp), cpu_percent (float?), mem_used (int?), mem_total (int?), disks (json?), temp_c (float?), rx_per_s (float?), tx_per_s (float?), battery_percent (int?), battery_state (text?)
### Unit
id (text), description (text), active (text), sub (text)
### LogEntry
id (int), at (timestamp), unit (text?), message (text)
### Update
id (text), current (text), next (text)
### Alert
id (text), level (text), message (text)
### Process
id (int), name (text), cpu_percent (float), rss (int)
## ER diagram
```mermaid
erDiagram
  Sample
  Unit
  LogEntry
  Update
  Alert
  Process
```
## Refresh
Metrics 2 s. Services and journal (since boot) 30 s. Updates on start and every 30 min.
## State machines
None.
## Domain function contracts
- `parseCpu(procStat: string) -> CpuTimes | null` : Aggregate cpu line.
- `cpuPercent(prev: CpuTimes, next: CpuTimes) -> float | null` : Busy share of the difference; null on no elapsed time or counter reset.
- `parseMemory(meminfo: string) -> {used,total} | null` : used = MemTotal - MemAvailable.
- `netRates(prev, next, seconds) -> {rx,tx} | null` : Excludes loopback and virtual interfaces; null on counter reset.
- `parseUnits(systemctlJson: string) -> Unit[]` : Failed units.
- `parseJournal(jsonLines: string) -> LogEntry[]` : Newest 50; message sanitised.
- `parseUpdates(output: string, exitCode: int) -> UpdateState` : 0 = updates, 2 = none, anything else = unavailable.
- `alerts(sample: Sample, units: Unit[]) -> Alert[]` : Temp >= 85 C, disk >= 90%, RAM >= 90%, battery <= 20% while discharging, any failed unit.
- `sparkline(values: float[], width: int, max: float) -> string` : Never wider than width.
## Traceability
| Feature | Entities | Functions |
|---|---|---|
| FEAT-001 | Sample | parseCpu, cpuPercent, parseMemory, netRates |
| FEAT-002 | Unit, LogEntry | parseUnits, parseJournal |
| FEAT-003 | Update | parseUpdates |
| FEAT-004 | Sample | sparkline |
| FEAT-005 | Sample, Unit, Alert | alerts |
| FEAT-006 | Process | - |
