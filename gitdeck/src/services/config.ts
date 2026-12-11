import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { AppError } from '../errors.js';

export const configDir = (): string => process.env.GITDECK_HOME || join(homedir(), '.config', 'gitdeck');
export const idOf = (path: string): string => createHash('sha256').update(path).digest('hex').slice(0, 16);

export function readRoots(dir: string): string[] {
  let text: string;
  try {
    text = readFileSync(join(dir, 'roots.json'), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
  try {
    const data = JSON.parse(text) as { version: number; roots: unknown };
    if (data.version === 1 && Array.isArray(data.roots) && data.roots.every((r) => typeof r === 'string')) return data.roots as string[];
  } catch {
    // fall through
  }
  throw new AppError('BadConfig', `${join(dir, 'roots.json')} is damaged`);
}

function save(dir: string, roots: string[]): void {
  mkdirSync(dir, { recursive: true });
  const tmp = join(dir, `.roots.${process.pid}.tmp`);
  writeFileSync(tmp, `${JSON.stringify({ version: 1, roots }, null, 2)}\n`);
  renameSync(tmp, join(dir, 'roots.json'));
}

export function addRoot(dir: string, input: string): string {
  let path: string;
  try {
    path = realpathSync(resolve(input));
    if (!statSync(path).isDirectory()) throw new Error('not a folder');
  } catch {
    throw new AppError('BadPath', `not a folder: ${input}`);
  }
  const roots = readRoots(dir);
  if (!roots.includes(path)) save(dir, [...roots, path]);
  return path;
}

export function removeRoot(dir: string, input: string): boolean {
  const roots = readRoots(dir);
  const kept = roots.filter((r) => r !== resolve(input));
  if (kept.length === roots.length) return false;
  save(dir, kept);
  return true;
}
