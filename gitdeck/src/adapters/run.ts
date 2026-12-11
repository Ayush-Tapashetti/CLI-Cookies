import { execFile } from 'node:child_process';

export interface Result { ok: boolean; stdout: string; stderr: string; missing: boolean; timedOut: boolean }

/** Runs a program with an argument array. Never uses a shell. */
export function run(file: string, args: string[], options: { env?: NodeJS.ProcessEnv; cwd?: string; timeout?: number } = {}): Promise<Result> {
  return new Promise((resolve) => {
    execFile(file, args, { timeout: 5000, maxBuffer: 8_000_000, encoding: 'utf8', ...options }, (error, stdout, stderr) => {
      const e = error as (NodeJS.ErrnoException & { killed?: boolean }) | null;
      resolve({ ok: !e, stdout, stderr, missing: e?.code === 'ENOENT', timedOut: !!e?.killed });
    });
  });
}
