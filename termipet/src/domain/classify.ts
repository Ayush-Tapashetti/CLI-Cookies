import type { EventKind } from './types.js';

const TEST = /^(?:(?:npx )?(?:vitest|jest)|pytest|python3? -m (?:pytest|unittest)|(?:npm|pnpm|yarn|bun) (?:run )?test|go test|cargo test|make test|mvn test)(?=$|[\s:])/;
const COMMIT = /^git commit(?=$|\s)/;
const FORCE_PUSH = /^git push\b.*\s(?:-f|--force(?:-with-lease)?(?:=\S*)?)(?=$|\s)/;
// These exit 1 to answer "no", which is not a mistake.
const QUIET_ONE = /^(?:grep|rg|diff|test|\[)(?=$|\s)/;

/** Looks at the command in memory only; callers must never store it. */
export function classifyCommand(command: string, exitCode: number): EventKind | null {
  if (exitCode === 130 || command.trim() === '') return null;
  const parts = command
    .replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, 'Q')
    .split(/&&|\|\||[;|\n]/)
    .map((p) => p.trim().replace(/^(?:\w+=\S*\s+)+/, ''));
  const has = (re: RegExp) => parts.some((p) => re.test(p));
  if (exitCode === 127) return 'syntax_error';
  if (has(TEST)) return exitCode === 0 ? 'test_passed' : 'test_failed';
  if (exitCode === 0) {
    if (has(FORCE_PUSH)) return 'force_push';
    return has(COMMIT) ? 'commit' : 'command_ok';
  }
  return exitCode === 1 && QUIET_ONE.test(parts.at(-1) ?? '') ? 'command_ok' : 'command_failed';
}
