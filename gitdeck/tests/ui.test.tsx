import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanup, render } from 'ink-testing-library';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GitHubInfo } from '../src/adapters/github.js';
import { addRoot } from '../src/services/config.js';
import { createStore } from '../src/services/store.js';
import { App, type Actions } from '../src/ui/App.js';

afterEach(cleanup);
const tick = () => new Promise((r) => setTimeout(r, 40));

async function setup(github: (slug: string) => GitHubInfo) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'gitdeck-ui-')));
  const git = (name: string, ...args: string[]) => execFileSync('git', args, { cwd: join(root, name), stdio: 'pipe' });
  for (const name of ['alpha', 'broken-build', 'zulu']) {
    mkdirSync(join(root, name));
    git(name, 'init', '-q', '-b', 'main');
    git(name, 'remote', 'add', 'origin', `git@github.com:me/${name}.git`);
  }
  writeFileSync(join(root, 'zulu', 'todo'), 'x');
  const config = join(root, '.config');
  addRoot(config, root);
  const store = createStore(config, async (slug) => github(slug));
  const actions: Actions = { editor: vi.fn(async () => {}), browser: vi.fn(async () => {}) };
  const ui = render(<App store={store} actions={actions} size={{ columns: 100, rows: 30 }} />);
  await vi.waitFor(() => expect(store.get().github.size).toBe(3), { timeout: 5000 });
  await tick();
  const press = async (keys: string) => {
    ui.stdin.write(keys);
    await tick();
  };
  const listed = () => [...ui.lastFrame()!.matchAll(/^[> ] (alpha|broken-build|zulu)\b/gm)].map((m) => m[1]);
  return { ui, press, listed, actions };
}

const info = (slug: string): GitHubInfo => ({
  ok: true,
  ci: slug === 'me/broken-build' ? 'failing' : 'passing',
  ciUrl: null,
  pulls: slug === 'me/broken-build' ? [{ number: 4, title: 'Repair', branch: 'main', draft: false, url: 'https://github.com/me/broken-build/pull/4' }] : [],
});

describe('dashboard', () => {
  it('puts failing CI first, then changes, then clean', async () => {
    const { ui, listed } = await setup(info);
    expect(listed()).toEqual(['broken-build', 'zulu', 'alpha']);
    expect(ui.lastFrame()).toContain('CI failing');
    expect(ui.lastFrame()).toContain('#4 Repair');
  });

  it('moves, filters, searches and opens the PR', async () => {
    const { ui, press, listed, actions } = await setup(info);
    await press('b');
    expect(actions.browser).toHaveBeenCalledWith({ file: 'xdg-open', args: ['https://github.com/me/broken-build/pull/4'] });
    await press('j');
    expect(ui.lastFrame()).toContain('> zulu');
    await press('d');
    expect(listed()).toEqual(['zulu']);
    await press('d');
    await press('/');
    await press('alp');
    expect(listed()).toEqual(['alpha']);
    await press('\x1b');
    await vi.waitFor(() => expect(listed()).toHaveLength(3));
  });

  it('still works without gh and says why', async () => {
    const { ui } = await setup(() => ({ ok: false, reason: 'not logged in: run gh auth login' }));
    expect(ui.lastFrame()).toContain('run gh auth login');
  });
});
