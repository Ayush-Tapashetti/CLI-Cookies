import type { CpuTimes, LogEntry, Memory, NetCounters, Source, Unit, Update } from './types.js';

export const sanitize = (text: string): string => text.replace(/[\p{Cc}‎‏‪-‮⁦-⁩]/gu, ' ');

export function parseCpu(procStat: string): CpuTimes | null {
  const m = /^cpu\s+(.+)$/m.exec(procStat);
  // user nice system idle iowait irq softirq steal; guest time is already inside user.
  const v = m?.[1]?.trim().split(/\s+/).slice(0, 8).map(Number);
  if (!v || v.length < 4 || v.some((n) => !Number.isFinite(n))) return null;
  const total = v.reduce((a, b) => a + b, 0);
  return { total, busy: total - v[3]! - (v[4] ?? 0) };
}

export function cpuPercent(prev: CpuTimes, next: CpuTimes): number | null {
  const total = next.total - prev.total;
  const busy = next.busy - prev.busy;
  if (total <= 0 || busy < 0) return null;
  return Math.min(100, (busy / total) * 100);
}

export function parseMemory(meminfo: string): Memory | null {
  const kb = (key: string) => {
    const m = new RegExp(`^${key}:\\s+(\\d+) kB`, 'm').exec(meminfo);
    return m ? Number(m[1]) * 1024 : null;
  };
  const total = kb('MemTotal');
  const free = kb('MemAvailable');
  return total && free !== null ? { total, used: total - free } : null;
}

const VIRTUAL = /^(lo|veth|docker|br-|virbr|vnet|tun|tap|wg|tailscale)/;

export function parseNet(netDev: string): NetCounters | null {
  let found = false;
  const sum = { rx: 0, tx: 0 };
  for (const line of netDev.split('\n')) {
    const m = /^\s*([^:\s]+):\s*(.+)$/.exec(line);
    if (!m || VIRTUAL.test(m[1]!)) continue;
    const v = m[2]!.trim().split(/\s+/).map(Number);
    sum.rx += v[0] ?? 0;
    sum.tx += v[8] ?? 0;
    found = true;
  }
  return found ? sum : null;
}

export function netRates(prev: NetCounters, next: NetCounters, seconds: number): NetCounters | null {
  if (seconds <= 0 || next.rx < prev.rx || next.tx < prev.tx) return null;
  return { rx: (next.rx - prev.rx) / seconds, tx: (next.tx - prev.tx) / seconds };
}

export function parseUnits(json: string, scope: Unit['scope']): Unit[] {
  const rows = JSON.parse(json) as { unit?: unknown; description?: unknown }[];
  return rows.map((r) => ({ name: sanitize(String(r.unit)), description: sanitize(String(r.description ?? '')), scope }));
}

/** journalctl -o json gives one object per line; binary messages arrive as byte arrays. */
export function parseJournal(lines: string): LogEntry[] {
  const out: LogEntry[] = [];
  for (const line of lines.split('\n')) {
    if (!line.trim()) continue;
    try {
      const e = JSON.parse(line) as Record<string, unknown>;
      const raw = e.MESSAGE;
      const message = typeof raw === 'string' ? raw : Array.isArray(raw) ? Buffer.from(raw as number[]).toString('utf8') : '(no text)';
      out.push({
        at: Number(e.__REALTIME_TIMESTAMP) / 1000,
        unit: sanitize(String(e._SYSTEMD_UNIT ?? e.SYSLOG_IDENTIFIER ?? 'kernel')),
        message: sanitize(message).slice(0, 500),
      });
    } catch {
      continue;
    }
  }
  return out.slice(-50).reverse();
}

/** checkupdates exits 0 with updates, 2 when there are none. */
export function parseUpdates(output: string, exitCode: number): Source<Update[]> {
  if (exitCode === 2) return { ok: true, value: [] };
  if (exitCode !== 0) return { ok: false, reason: 'update check failed (offline?)' };
  const value = output.split('\n').flatMap((line) => {
    const m = /^(\S+) (\S+) -> (\S+)/.exec(line);
    return m ? [{ name: sanitize(m[1]!), current: sanitize(m[2]!), next: sanitize(m[3]!) }] : [];
  });
  return { ok: true, value };
}
