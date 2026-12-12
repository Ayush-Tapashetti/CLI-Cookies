import { execFileSync } from 'node:child_process';
import { ACHIEVEMENTS } from '../domain/progress.js';
import { AppError } from '../errors.js';
import { loadSkin } from '../services/extras.js';
import { currentFocus, currentNag } from '../services/focus.js';
import { refresh, status } from '../services/pet.js';
import { art, colorMode, type ColorMode } from './render.js';
import { NAGS, sass } from './lines.js';

const clock = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const bar = (health: number) => '█'.repeat(Math.round(health / 10)).padEnd(10, '░');

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && line.length + word.length + 1 > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return [...lines, line].map((l) => l.slice(0, width));
}

export function frame(dir: string, now: number, tick: number, mode: ColorMode, columns: number, rows: number): string[] {
  const s = status(dir, now);
  const width = Math.max(10, columns - 1);
  const focus = currentFocus(dir, now);
  const nag = currentNag(dir, now);
  const last = s.unlocks.at(-1);
  const info = [
    `${s.name}  Lv${s.level} ${s.form}`,
    `♥ ${bar(s.pet.health)} ${s.pet.health}`,
    `XP ${s.pet.xp}  streak ${s.streak.currentDays}d`,
  ];
  if (focus?.phase === 'focusing') info.push(`Focus ${clock(focus.phaseEndsAt - now)}`);
  if (focus?.phase === 'on_break') info.push(`Break ${clock(focus.phaseEndsAt - now)}`);
  if (last && now - last.at < 60_000) info.push(`Unlocked: ${ACHIEVEMENTS.find((a) => a.code === last.code)?.title}`);
  info.push('', ...wrap(`"${nag ? NAGS[nag] : sass(s.mood, now)}"`, width));
  let cat = art(loadSkin(dir), s.mood, s.form, mode, tick % 10 === 9);
  // Fall back to the small cat when the pane cannot fit the picture.
  const visible = (line: string) => line.replace(new RegExp('\x1b\\[[0-9;]*m', 'g'), '').length;
  if (cat.some((l) => visible(l) > columns) || cat.length + info.length + 2 > rows) cat = art(loadSkin(dir), s.mood, s.form, 'none');
  return [...cat, '', ...info.map((l) => l.slice(0, width))].slice(0, Math.max(1, rows - 1));
}

export function watch(dir: string): void {
  status(dir, Date.now()); // fail early if there is no cat
  const mode = colorMode(process.env);
  let tick = 0;
  let phase = currentFocus(dir, Date.now())?.phase;
  const draw = () => {
    const now = Date.now();
    let lines: string[];
    let bell = '';
    try {
      const next = currentFocus(dir, now)?.phase;
      if (phase !== next && (next === 'on_break' || next === 'done')) bell = '\x07';
      phase = next;
      if (tick % 120 === 0) refresh(dir, now);
      lines = frame(dir, now, tick, mode, process.stdout.columns ?? 40, process.stdout.rows ?? 24);
    } catch (e) {
      lines = [`termipet: ${(e as Error).message}`];
    }
    tick += 1;
    process.stdout.write(`${bell}\x1b[H${lines.map((l) => `${l}\x1b[K`).join('\n')}\x1b[J`);
  };
  const quit = () => {
    process.stdout.write('\x1b[?25h\x1b[?1049l');
    process.exit(0);
  };
  process.on('SIGINT', quit);
  process.on('SIGTERM', quit);
  process.stdout.write('\x1b[?1049h\x1b[?25l');
  draw();
  setInterval(draw, 500);
}

const quote = (s: string) => `'${s.replaceAll("'", `'\\''`)}'`;

export function openPane(cliPath: string, dir: string): void {
  if (!process.env.TMUX) throw new AppError('NoTmux', 'you are not inside tmux. Start `tmux` first, or run `termipet watch`');
  const command = `TERMIPET_HOME=${quote(dir)} ${quote(process.execPath)} ${quote(cliPath)} watch`;
  try {
    execFileSync('tmux', ['split-window', '-h', '-d', '-l', '36', command], { stdio: 'pipe' });
  } catch {
    throw new AppError('NoTmux', 'tmux could not split the window (is it wide enough?)');
  }
}
