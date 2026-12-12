#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { AppError } from './errors.js';
import { beginFocus, currentFocus, currentNag, stopFocus } from './services/focus.js';
import { hatch, record, refresh, status } from './services/pet.js';
import { homeDir } from './store/files.js';
import { ACHIEVEMENTS } from './domain/progress.js';
import { dailyStats, exportCard, loadSkin, readCard, resetSkin, useSkin, writeTemplate } from './services/extras.js';
import { recordPlayWin } from './services/pet.js';
import { NAGS, sass } from './ui/lines.js';
import { GAMES, play, type GameName } from './ui/play.js';
import { art, colorMode, defaultSkin } from './ui/render.js';
import { openPane, watch } from './ui/watch.js';

const HELP = `termipet: a cat that lives in your terminal
  hatch [name]          adopt your cat
  status                how is your cat doing?
  focus [start|stop]    25/5 focus timer (--minutes, --break)
  pane                  open the live cat beside you (tmux)
  watch                 live cat in this terminal
  trophies              achievements and evolution
  play <guess|rps|typing|mouse>
  stats [--days 7]      daily report
  card [file]           export your cat card
  visit <file>          a friend's cat drops by
  skin template <file> | use <file> | reset
  init <zsh|bash>       print the shell hook`;

function bounded(value: string | undefined, max: number, label: string): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) throw new TypeError(`${label} must be a whole number from 1 to ${max}`);
  return n;
}

async function main(argv: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { exit: { type: 'string' }, minutes: { type: 'string' }, break: { type: 'string' }, days: { type: 'string' }, help: { type: 'boolean' } },
  });
  const [cmd, arg, file] = positionals;
  const dir = homeDir();
  const now = Date.now();

  switch (values.help ? undefined : cmd) {
    case 'hatch': {
      const meta = hatch(dir, arg ?? 'Iggy', now);
      console.log(`${refresh(dir, now)}  ${meta.name} is here.`);
      break;
    }
    case 'record':
      // Called by the hook: must never disturb the shell.
      try {
        record(dir, readFileSync(0, 'utf8'), Number(values.exit), now);
      } catch {
        // ignored on purpose
      }
      break;
    case 'status': {
      const s = status(dir, now);
      refresh(dir, now);
      console.log(`${s.name}: ${s.mood}  Lv${s.level}  ♥${s.pet.health}  XP ${s.pet.xp}  streak ${s.streak.currentDays}d (best ${s.streak.bestDays}d)`);
      console.log(`"${sass(s.mood, now)}"`);
      const nag = currentNag(dir, now);
      if (nag) console.log(`"${NAGS[nag]}"`);
      break;
    }
    case 'focus': {
      const s = arg === 'start' ? beginFocus(dir, now, bounded(values.minutes, 600, 'minutes'), bounded(values.break, 600, 'break'))
        : arg === 'stop' ? stopFocus(dir, now) : currentFocus(dir, now);
      if (!s) console.log('No focus session. Try: termipet focus start');
      else if (s.phase === 'focusing' || s.phase === 'on_break') {
        console.log(`${s.phase === 'focusing' ? 'Focusing' : 'Break time'}: ${Math.ceil((s.phaseEndsAt - now) / 60_000)} min left`);
      } else console.log(`Focus session ${s.phase}.`);
      break;
    }
    case 'watch':
      watch(dir);
      break;
    case 'pane':
      status(dir, now);
      openPane(fileURLToPath(import.meta.url), dir);
      break;
    case 'trophies': {
      const s = status(dir, now);
      console.log(`${s.name} is a ${s.form} (Lv${s.level}). ${s.unlocks.length}/${ACHIEVEMENTS.length} trophies`);
      for (const a of ACHIEVEMENTS) console.log(`  ${s.unlocks.some((u) => u.code === a.code) ? '[x]' : '[ ]'} ${a.title}: ${a.hint}`);
      break;
    }
    case 'play': {
      if (!arg || !Object.hasOwn(GAMES, arg)) throw new TypeError('usage: termipet play <guess|rps|typing|mouse>');
      status(dir, now);
      const won = await play(arg as GameName);
      if (won === null) console.log('\nMaybe later.');
      else if (won) {
        recordPlayWin(dir, Date.now());
        console.log('You win! Happy cat: +5 health (first 3 wins each day).');
      } else console.log('You lose. Smug purring ensues.');
      break;
    }
    case 'stats': {
      status(dir, now);
      const report = dailyStats(dir, now, bounded(values.days, 90, 'days') ?? 7);
      console.log('date         pass fail errors typos commits');
      for (const { date, counts: c } of report) {
        const cells = [c.test_passed, c.test_failed, c.command_failed, c.syntax_error, c.commit].map((n) => String(n ?? 0).padStart(5));
        console.log(`${date} ${cells.join(' ')}`);
      }
      break;
    }
    case 'card': {
      const path = arg ?? 'termipet-card.json';
      exportCard(dir, path, now);
      console.log(`Saved ${path}. Send it to a friend.`);
      break;
    }
    case 'visit': {
      if (!arg) throw new TypeError('usage: termipet visit <card.json>');
      const mine = status(dir, now);
      const friend = readCard(arg);
      const mode = colorMode(process.env);
      console.log(art(loadSkin(dir), mine.mood, mine.form, mode).join('\n'));
      console.log(`${mine.name}  Lv${mine.level} ${mine.form}\n`);
      console.log(art(defaultSkin, friend.mood, friend.form, mode).join('\n'));
      console.log(`${friend.name}  Lv${friend.level} ${friend.form}, ${friend.trophies} trophies\n`);
      console.log(`"${friend.level > mine.level ? 'Oh. THEY have a competent human.' : 'Cute. Do not get comfortable, visitor.'}"`);
      break;
    }
    case 'skin':
      if (arg === 'reset') resetSkin(dir);
      else if (arg === 'use' && file) useSkin(dir, file);
      else if (arg === 'template' && file) writeTemplate(file);
      else throw new TypeError('usage: termipet skin template <file> | use <file> | reset');
      console.log('Done.');
      break;
    case 'init':
      if (arg !== 'zsh' && arg !== 'bash') throw new TypeError('usage: termipet init <zsh|bash>');
      process.stdout.write(readFileSync(new URL(`../src/hook/termipet.${arg}`, import.meta.url), 'utf8'));
      break;
    default:
      console.log(HELP);
  }
}

try {
  await main(process.argv.slice(2));
} catch (e) {
  if (!(e instanceof AppError || e instanceof TypeError)) throw e;
  console.error(`termipet: ${e.message}`);
  process.exitCode = 1;
}
