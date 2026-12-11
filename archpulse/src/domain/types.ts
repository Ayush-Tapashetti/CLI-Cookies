export interface CpuTimes { busy: number; total: number }
export interface Memory { used: number; total: number }
export interface NetCounters { rx: number; tx: number }
export interface Disk { mount: string; used: number; size: number; percent: number }
export interface Battery { percent: number; state: string }
export interface Sample {
  at: number;
  cpuPercent: number | null;
  memory: Memory | null;
  disks: Disk[];
  tempC: number | null;
  net: NetCounters | null; // bytes per second
  battery: Battery | null;
}
export interface Unit { name: string; description: string; scope: 'system' | 'user' }
export interface LogEntry { at: number; unit: string; message: string }
export interface Update { name: string; current: string; next: string }
export interface Alert { id: string; level: 'warn' | 'critical'; message: string }
/** A source either has data or says why it does not, so one failure never hides the rest. */
export type Source<T> = { ok: true; value: T; note?: string } | { ok: false; reason: string };
