import { run, type Result } from './run.js';

/** Settings passed through the environment override anything in the repo's own config. */
export function safeEnv(overrides: [string, string][] = [], base = process.env): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(base)) if (!k.startsWith('GIT_')) env[k] = v;
  const config: [string, string][] = [
    ['core.fsmonitor', 'false'],
    ['core.hooksPath', '/dev/null'],
    ['log.showSignature', 'false'],
    ...overrides,
  ];
  config.forEach(([k, v], i) => {
    env[`GIT_CONFIG_KEY_${i}`] = k;
    env[`GIT_CONFIG_VALUE_${i}`] = v;
  });
  return { ...env, GIT_CONFIG_COUNT: String(config.length), GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: 'none', GIT_PAGER: 'cat' };
}

/** Filters defined by the repo itself could run any program, so they are blanked. Your global ones (e.g. LFS) stay. */
export async function filterOverrides(path: string): Promise<[string, string][]> {
  const r = await run('git', ['-C', path, 'config', '--show-scope', '--includes', '-z', '--name-only', '--get-regexp', '^filter\\.'], { env: safeEnv() });
  const fields = r.stdout.split('\0');
  const names = new Set<string>();
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const m = /^filter\.(.*)\.[^.]+$/s.exec(fields[i + 1]!);
    if (m && (fields[i] === 'local' || fields[i] === 'worktree')) names.add(m[1]!);
  }
  return [...names].flatMap((n): [string, string][] => [
    [`filter.${n}.clean`, ''],
    [`filter.${n}.smudge`, ''],
    [`filter.${n}.process`, ''],
    [`filter.${n}.required`, 'false'],
  ]);
}

export const git = (path: string, args: string[], env: NodeJS.ProcessEnv): Promise<Result> => run('git', ['-C', path, ...args], { env });
