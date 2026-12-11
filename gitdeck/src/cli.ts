#!/usr/bin/env node
import { AppError } from './errors.js';
import { spawn } from 'node:child_process';
import { render } from 'ink';
import { createElement } from 'react';
import type { Command } from './adapters/open.js';
import { sortRepos } from './domain/rules.js';
import type { Repository } from './domain/types.js';
import { addRoot, configDir, readRoots, removeRoot } from './services/config.js';
import { discover } from './services/discover.js';
import { scanAll } from './services/scan.js';
import { createStore } from './services/store.js';
import { App, type Actions } from './ui/App.js';

function line(r: Repository): string {
  if (!r.status) return `✗ ${r.name.padEnd(24)} ${r.scanError}`;
  const s = r.status;
  const changes = s.staged + s.unstaged + s.untracked + s.conflicts;
  const marks = [changes && `●${changes}`, s.ahead && `↑${s.ahead}`, s.behind && `↓${s.behind}`].filter(Boolean).join(' ');
  return `${marks ? ' ' : '✓'} ${r.name.padEnd(24)} ${(s.branch ?? '(detached)').padEnd(20)} ${marks}`;
}

/** Starts a program without a shell and reports why it could not run. */
const launch = (command: Command, takeTerminal: boolean): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn(command.file, command.args, takeTerminal ? { stdio: 'inherit' } : { stdio: 'ignore', detached: true });
    child.once('error', () => reject(new AppError('BadPath', `could not run ${command.file}`)));
    if (takeTerminal) child.once('close', () => resolve());
    else
      child.once('spawn', () => {
        child.unref();
        resolve();
      });
  });

const actions: Actions = { editor: (c) => launch(c, true), browser: (c) => launch(c, false) };

async function main([cmd, arg]: string[]): Promise<void> {
  const dir = configDir();
  if (cmd === 'add' && arg) console.log(`Added ${addRoot(dir, arg)}`);
  else if (cmd === 'remove' && arg) console.log(removeRoot(dir, arg) ? 'Removed.' : 'That folder was not in the list.');
  else if (cmd === 'roots') console.log(readRoots(dir).join('\n') || 'No folders yet.');
  else if (cmd === undefined && process.stdin.isTTY && process.stdout.isTTY) {
    const store = createStore(dir);
    await render(createElement(App, { store, actions }), { alternateScreen: true }).waitUntilExit();
    process.exit(0); // do not wait for scans still in flight
  } else if (cmd === undefined || cmd === '--plain') {
    const roots = readRoots(dir);
    if (!roots.length) return console.log('No folders yet. Try: gitdeck add ~/code');
    const repos = await scanAll(await discover(roots));
    if (!repos.length) return console.log('No git repos found in your folders.');
    for (const r of sortRepos(repos, () => 'none')) console.log(line(r));
  } else console.log('usage: gitdeck [--plain | add <folder> | remove <folder> | roots]');
}

try {
  await main(process.argv.slice(2));
} catch (e) {
  if (!(e instanceof AppError)) throw e;
  console.error(`gitdeck: ${e.message}`);
  process.exitCode = 1;
}
