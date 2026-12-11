import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

export const MAX_DEPTH = 3;

/** Finds repos up to 3 levels below each root. Symlinks are not followed. */
export async function discover(roots: string[]): Promise<string[]> {
  const found = new Set<string>();
  async function walk(dir: string, depth: number): Promise<void> {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return; // unreadable or removed folder
    }
    if (entries.some((e) => e.name === '.git')) {
      found.add(dir);
      return;
    }
    if (depth >= MAX_DEPTH) return;
    for (const e of entries) {
      if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules') await walk(join(dir, e.name), depth + 1);
    }
  }
  for (const root of roots) await walk(root, 0);
  return [...found].sort();
}
