import { join } from 'node:path';
import { battery, cpuTemp, disks, read } from '../adapters/files.js';
import { cpuPercent, netRates, parseCpu, parseMemory, parseNet } from '../domain/parse.js';
import type { CpuTimes, NetCounters, Sample } from '../domain/types.js';

/** Remembers the last counters so each call can report rates. */
export function createSampler(root = '/') {
  let prev: { cpu: CpuTimes | null; net: NetCounters | null; at: number } | null = null;
  return (now = Date.now()): Sample => {
    const file = (p: string) => read(join(root, p)) ?? '';
    const cpu = parseCpu(file('proc/stat'));
    const net = parseNet(file('proc/net/dev'));
    const sample: Sample = {
      at: now,
      cpuPercent: prev?.cpu && cpu ? cpuPercent(prev.cpu, cpu) : null,
      memory: parseMemory(file('proc/meminfo')),
      disks: disks(root),
      tempC: cpuTemp(root),
      net: prev?.net && net ? netRates(prev.net, net, (now - prev.at) / 1000) : null,
      battery: battery(root),
    };
    prev = { cpu, net, at: now };
    return sample;
  };
}
