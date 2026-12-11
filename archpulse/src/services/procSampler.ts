import { join } from 'node:path';
import { read } from '../adapters/files.js';
import { coreCount, readProcesses } from '../adapters/processes.js';
import { parseCpu } from '../domain/parse.js';
import { processUsage, type Process, type ProcTimes } from '../domain/processes.js';

export function createProcessSampler(root = '/') {
  let prev: { list: ProcTimes[]; total: number } | null = null;
  return {
    sample(): Process[] {
      const total = parseCpu(read(join(root, 'proc/stat')) ?? '')?.total ?? 0;
      const list = readProcesses(root);
      const out = processUsage(prev?.list ?? [], list, prev ? total - prev.total : 0, coreCount(root));
      prev = { list, total };
      return out;
    },
    /** Forget old counters so a long pause does not average into the next reading. */
    reset() {
      prev = null;
    },
  };
}
export type ProcessSampler = ReturnType<typeof createProcessSampler>;
