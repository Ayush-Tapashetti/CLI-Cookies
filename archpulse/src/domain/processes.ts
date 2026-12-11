export interface ProcTimes { pid: number; started: string; name: string; ticks: number; rss: number }
export interface Process { pid: number; name: string; cpuPercent: number | null; rss: number }

/** CPU percent is of one core, like top. A reused process id counts as new. */
export function processUsage(prev: ProcTimes[], next: ProcTimes[], totalDelta: number, cores: number): Process[] {
  const before = new Map(prev.map((p) => [`${p.pid}:${p.started}`, p.ticks]));
  return next.map((p) => {
    const old = before.get(`${p.pid}:${p.started}`);
    const cpuPercent = old === undefined || totalDelta <= 0 ? null : Math.max(0, ((p.ticks - old) / totalDelta) * cores * 100);
    return { pid: p.pid, name: p.name, rss: p.rss, cpuPercent };
  });
}

export type SortBy = 'cpu' | 'memory';

export const topProcesses = (list: Process[], by: SortBy, limit = 50): Process[] =>
  [...list]
    .sort((a, b) => (by === 'cpu' ? (b.cpuPercent ?? -1) - (a.cpuPercent ?? -1) : b.rss - a.rss) || b.rss - a.rss)
    .slice(0, limit);
