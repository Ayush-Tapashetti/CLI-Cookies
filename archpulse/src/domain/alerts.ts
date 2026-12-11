import type { Alert, Sample, Unit } from './types.js';

export const LIMITS = { tempC: 85, diskPercent: 90, memPercent: 90, batteryPercent: 20 };

export function alerts(sample: Sample, failed: Unit[]): Alert[] {
  const out: Alert[] = [];
  if (sample.tempC !== null && sample.tempC >= LIMITS.tempC) {
    out.push({ id: 'temp', level: 'critical', message: `CPU is hot: ${Math.round(sample.tempC)}°C` });
  }
  for (const d of sample.disks) {
    if (d.percent >= LIMITS.diskPercent) out.push({ id: `disk:${d.mount}`, level: 'critical', message: `${d.mount} is ${Math.round(d.percent)}% full` });
  }
  const mem = sample.memory ? (sample.memory.used / sample.memory.total) * 100 : 0;
  if (mem >= LIMITS.memPercent) out.push({ id: 'memory', level: 'warn', message: `Memory is ${Math.round(mem)}% used` });
  const b = sample.battery;
  if (b && b.state === 'Discharging' && b.percent <= LIMITS.batteryPercent) {
    out.push({ id: 'battery', level: 'warn', message: `Battery low: ${b.percent}%` });
  }
  for (const u of failed) out.push({ id: `unit:${u.scope}:${u.name}`, level: 'critical', message: `${u.name} has failed` });
  return out;
}
