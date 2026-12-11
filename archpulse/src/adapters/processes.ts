import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { sanitize } from '../domain/parse.js';
import type { ProcTimes } from '../domain/processes.js';
import { read } from './files.js';

/** Reads only names and counters, never command lines, which can hold secrets. */
export function readProcesses(root = '/'): ProcTimes[] {
  let ids: string[];
  try {
    ids = readdirSync(join(root, 'proc')).filter((n) => /^\d+$/.test(n));
  } catch {
    return [];
  }
  return ids.flatMap((id) => {
    const stat = read(join(root, 'proc', id, 'stat'));
    if (!stat) return []; // it exited while we were looking
    // The name sits in brackets and may itself contain brackets or spaces.
    const open = stat.indexOf('(');
    const close = stat.lastIndexOf(')');
    const rest = stat.slice(close + 2).split(' ');
    const ticks = Number(rest[11]) + Number(rest[12]);
    if (open < 0 || close < 0 || !Number.isFinite(ticks)) return [];
    const rss = /^VmRSS:\s+(\d+) kB/m.exec(read(join(root, 'proc', id, 'status')) ?? '');
    return [{ pid: Number(id), started: rest[19] ?? '', name: sanitize(stat.slice(open + 1, close)), ticks, rss: Number(rss?.[1] ?? 0) * 1024 }];
  });
}

export const coreCount = (root = '/'): number => (read(join(root, 'proc/stat'))?.match(/^cpu\d+ /gm) ?? []).length || 1;
