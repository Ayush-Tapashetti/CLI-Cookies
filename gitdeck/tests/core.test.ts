import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, realpathSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { githubInfo } from '../src/adapters/github.js';
import { browserCommand, editorCommand } from '../src/adapters/open.js';
import { attentionRank, ciState, filterRepos, githubSlug, sanitize, sortRepos, transition } from '../src/domain/rules.js';
import type { GhRun } from '../src/domain/types.js';
import { addRoot, readRoots, removeRoot } from '../src/services/config.js';
import { discover } from '../src/services/discover.js';
import { scanAll, scanRepo } from '../src/services/scan.js';

const temp = () => realpathSync(mkdtempSync(join(tmpdir(), 'gitdeck-')));
const sh = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, stdio: 'pipe' });
function makeRepo(path: string): string {
  mkdirSync(path, { recursive: true });
  sh(path, 'init', '-q', '-b', 'main');
  writeFileSync(join(path, 'a.txt'), 'one\n');
  sh(path, 'add', '.');
  sh(path, 'commit', '-q', '-m', 'first');
  return path;
}

describe('scanning', () => {
  it('finds repos up to 3 levels and skips node_modules and hidden folders', async () => {
    const root = temp();
    for (const p of ['a', 'x/b', 'x/y/c', 'x/y/z/too-deep', 'node_modules/n', '.hidden/h']) makeRepo(join(root, p));
    expect(await discover([root])).toEqual(['a', 'x/b', 'x/y/c'].map((p) => join(root, p)));
  });

  it('reports changes, ahead and behind without writing to the repo', async () => {
    const root = temp();
    const origin = makeRepo(join(root, 'origin'));
    sh(root, 'clone', '-q', origin, 'work');
    const work = join(root, 'work');
    writeFileSync(join(work, 'b.txt'), 'b');
    sh(work, 'add', 'b.txt');
    sh(work, 'commit', '-q', '-m', 'local');
    writeFileSync(join(work, 'a.txt'), 'changed\n');
    writeFileSync(join(work, 'new.txt'), 'n');
    const before = statSync(join(work, '.git', 'index')).mtimeMs;
    const repo = await scanRepo(work);
    expect(repo.status).toMatchObject({ branch: 'main', unstaged: 1, untracked: 1, staged: 0, ahead: 1, behind: 0 });
    expect(repo.commits.map((c) => c.subject)).toEqual(['local', 'first']);
    expect(statSync(join(work, '.git', 'index')).mtimeMs).toBe(before);
  });

  it('handles empty and broken repos', async () => {
    const root = temp();
    const empty = join(root, 'empty');
    mkdirSync(empty);
    sh(empty, 'init', '-q', '-b', 'main');
    mkdirSync(join(root, 'broken', '.git'), { recursive: true });
    expect((await scanRepo(empty)).status).toMatchObject({ unborn: true, ahead: null });
    expect((await scanRepo(join(root, 'broken'))).scanError).toBeTruthy();
  });

  it('runs nothing planted in a hostile repo config', async () => {
    const root = temp();
    const repo = makeRepo(join(root, 'evil'));
    const plant = (flag: string) => {
      const script = join(root, `${flag}.sh`);
      writeFileSync(script, `#!/bin/sh\ntouch '${join(root, flag)}'\ncat\n`);
      chmodSync(script, 0o755);
      return script;
    };
    writeFileSync(join(repo, '.gitattributes'), '* filter=x=y.z\n* filter=evil\n');
    sh(repo, 'config', 'filter.evil.clean', plant('FILTER'));
    sh(repo, 'config', 'core.fsmonitor', plant('MONITOR'));
    const later = new Date(Date.now() + 5000);
    utimesSync(join(repo, 'a.txt'), later, later); // forces git to re-read the content
    expect((await scanRepo(repo)).scanError).toBeNull();
    expect(existsSync(join(root, 'FILTER'))).toBe(false);
    expect(existsSync(join(root, 'MONITOR'))).toBe(false);
    // Control: plain git does run them, so the test means something.
    sh(repo, 'status');
    expect(existsSync(join(root, 'FILTER')) || existsSync(join(root, 'MONITOR'))).toBe(true);
  });

  it('scans 50 repos', async () => {
    const root = temp();
    const first = makeRepo(join(root, 'r0'));
    for (let i = 1; i < 50; i++) execFileSync('cp', ['-r', first, join(root, `r${i}`)]);
    const start = Date.now();
    let reported = 0;
    expect(await scanAll(await discover([root]), () => reported++)).toHaveLength(50);
    expect(reported).toBe(50);
    expect(Date.now() - start).toBeLessThan(5000);
  });
});

describe('rules', () => {
  const run = (workflowName: string, conclusion: string, createdAt: string, status = 'completed'): GhRun => ({ workflowName, conclusion, createdAt, status, url: '' });
  it('judges the newest run of each workflow', () => {
    expect(ciState([])).toBe('none');
    expect(ciState([run('a', 'failure', '1'), run('a', 'success', '2')])).toBe('passing');
    expect(ciState([run('a', 'success', '2'), run('b', 'failure', '1')])).toBe('failing');
    expect(ciState([run('a', '', '2', 'in_progress')])).toBe('running');
  });
  it('reads GitHub remotes only', () => {
    expect(githubSlug('git@github.com:me/app.git\n')).toBe('me/app');
    expect(githubSlug('https://github.com/me/my.app')).toBe('me/my.app');
    expect(githubSlug('https://github.com.evil.io/me/app')).toBeNull();
    expect(githubSlug('https://gitlab.com/me/app')).toBeNull();
  });
  it('sorts, filters, sanitises and guards transitions', async () => {
    const base = await scanRepo(makeRepo(join(temp(), 'clean')));
    const dirty = { ...base, name: 'zeta', status: { ...base.status!, unstaged: 1 } };
    expect(sortRepos([base, dirty], () => 'none')[0]?.name).toBe('zeta');
    expect(attentionRank(base, 'failing')).toBe(0);
    expect(filterRepos([base, dirty], 'ZE', true)).toEqual([dirty]);
    expect(sanitize('a\x1b[2Jb‮c')).toBe('a[2Jbc');
    expect(() => transition('ready', 'success')).toThrow();
  });
});

describe('github, open, config', () => {
  const fake = (body: string) => {
    const bin = join(temp(), 'gh');
    writeFileSync(bin, `#!/bin/sh\n${body}\n`);
    chmodSync(bin, 0o755);
    return bin;
  };
  it('explains why GitHub data is missing', async () => {
    expect(await githubInfo('a/b', 'main', '/no/such/gh')).toMatchObject({ ok: false, reason: expect.stringContaining('not installed') });
    expect(await githubInfo('a/b', 'main', fake('echo "run gh auth login" >&2; exit 4'))).toMatchObject({ reason: expect.stringContaining('logged in') });
  });
  it('maps gh output', async () => {
    const gh = fake(`case $1 in pr) echo '[{"number":7,"title":"Fix","headRefName":"f","isDraft":false,"url":"https://github.com/a/b/pull/7"}]';; run) echo '[{"workflowName":"ci","status":"completed","conclusion":"failure","createdAt":"1","url":"u"}]';; esac`);
    expect(await githubInfo('a/b', 'main', gh)).toMatchObject({ ok: true, ci: 'failing', pulls: [{ number: 7 }] });
  });
  it('passes odd paths as one argument and refuses other links', () => {
    expect(editorCommand("/x/my repo; rm -rf 'y'", { EDITOR: 'code -w' }).args).toEqual(['-w', "/x/my repo; rm -rf 'y'"]);
    expect(() => editorCommand('/x', {})).toThrow();
    expect(() => browserCommand('file:///etc/passwd')).toThrow();
  });
  it('adds and removes folders', () => {
    const dir = temp();
    const root = temp();
    addRoot(dir, root);
    addRoot(dir, root);
    expect(readRoots(dir)).toEqual([root]);
    expect(removeRoot(dir, root)).toBe(true);
    expect(() => addRoot(dir, '/no/such')).toThrow();
  });
});
