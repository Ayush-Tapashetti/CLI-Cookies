import { execFile } from 'node:child_process';
import { parseJournal, parseUnits, parseUpdates } from '../domain/parse.js';
import type { LogEntry, Source, Unit, Update } from '../domain/types.js';

export interface Result { code: number | null; stdout: string; stderr: string; missing: boolean }
export type Runner = (file: string, args: string[], timeout?: number) => Promise<Result>;

/** Argument arrays only: no shell, no sudo. */
export const run: Runner = (file, args, timeout = 10_000) =>
  new Promise((resolve) => {
    execFile(file, args, { timeout, maxBuffer: 8_000_000, env: { ...process.env, LC_ALL: 'C.UTF-8' } }, (error, stdout, stderr) => {
      const e = error as { code?: number | string } | null;
      resolve({ code: !e ? 0 : typeof e.code === 'number' ? e.code : null, stdout, stderr, missing: e?.code === 'ENOENT' });
    });
  });

export async function failedUnits(exec: Runner = run): Promise<Source<Unit[]>> {
  const query = async (scope: Unit['scope']) => {
    const args = ['list-units', '--state=failed', '--output=json', '--no-pager'];
    const r = await exec('systemctl', scope === 'user' ? ['--user', ...args] : args);
    if (r.code !== 0) return null;
    try {
      return parseUnits(r.stdout, scope);
    } catch {
      return null;
    }
  };
  const [system, user] = await Promise.all([query('system'), query('user')]);
  if (!system) return { ok: false, reason: 'systemd is not available' };
  return { ok: true, value: [...system, ...(user ?? [])], ...(user ? {} : { note: 'user services not checked' }) };
}

export async function journalErrors(exec: Runner = run): Promise<Source<LogEntry[]>> {
  const r = await exec('journalctl', ['--boot', '--priority=err', '--lines=50', '--output=json', '--no-pager']);
  if (r.code !== 0) return { ok: false, reason: r.missing ? 'journalctl is not available' : 'could not read the journal' };
  const partial = /not seeing messages|insufficient permissions/i.test(r.stderr);
  return { ok: true, value: parseJournal(r.stdout), ...(partial ? { note: 'only your own logs: join the systemd-journal group to see all' } : {}) };
}

export async function pendingUpdates(exec: Runner = run): Promise<Source<Update[]>> {
  // checkupdates syncs a private copy of the database, so the real one is never touched.
  const r = await exec('checkupdates', ['--nocolor'], 60_000);
  if (r.missing) return { ok: false, reason: 'install pacman-contrib to see updates' };
  return parseUpdates(r.stdout, r.code ?? -1);
}
