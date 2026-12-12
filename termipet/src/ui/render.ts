import type { Skin } from '../domain/skin.js';
import type { Form } from '../domain/progress.js';
import type { Mood } from '../domain/types.js';
import sprites from './sprites.json' with { type: 'json' };

export type ColorMode = 'truecolor' | '256' | 'none';

export function colorMode(env: NodeJS.ProcessEnv): ColorMode {
  if (env.NO_COLOR || env.TERM === 'dumb') return 'none';
  return /truecolor|24bit/.test(env.COLORTERM ?? '') ? 'truecolor' : '256';
}

export const defaultSkin = sprites as Skin;
const EXTRA = { Y: '#ffd23f', R: '#d7263d' };

/** Kitten is the base art; the cat form gains a collar; royal also gains a crown. */
export function dress(skin: Skin, mood: Mood, form: Form): { rows: string[]; palette: Record<string, string> } {
  const rows = [...skin.moods[mood]];
  if (skin !== defaultSkin || form === 'kitten') return { rows, palette: skin.palette };
  const paint = (y: number, x: number, text: string) => {
    const row = rows[y] ?? '';
    rows[y] = row.slice(0, x) + text + row.slice(x + text.length);
  };
  paint(11, 4, 'RRRYYRRR');
  if (form === 'royal') {
    paint(0, 5, 'Y.YY.Y');
    paint(1, 5, 'YYYYYY');
  }
  return { rows, palette: { ...skin.palette, ...EXTRA } };
}

function code(hex: string, mode: ColorMode, layer: 38 | 48): string {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  if (mode === 'truecolor') return `\x1b[${layer};2;${r};${g};${b}m`;
  const level = (v: number) => Math.round((v / 255) * 5);
  return `\x1b[${layer};5;${16 + 36 * level(r) + 6 * level(g) + level(b)}m`;
}

/** Two pixel rows become one text row using half blocks. */
export function pixels(rows: string[], palette: Record<string, string>, mode: Exclude<ColorMode, 'none'>): string[] {
  const width = Math.max(...rows.map((r) => r.length));
  const out: string[] = [];
  for (let y = 0; y < rows.length; y += 2) {
    let line = '';
    for (let x = 0; x < width; x++) {
      const top = palette[rows[y]?.[x] ?? '.'];
      const bottom = palette[rows[y + 1]?.[x] ?? '.'];
      if (top && bottom) line += `${code(top, mode, 38)}${code(bottom, mode, 48)}▀\x1b[0m`;
      else if (top) line += `${code(top, mode, 38)}▀\x1b[0m`;
      else if (bottom) line += `${code(bottom, mode, 38)}▄\x1b[0m`;
      else line += ' ';
    }
    out.push(line);
  }
  return out;
}

const EYES: Record<Mood, string> = { happy: '^.^', okay: 'o.o', sad: ';.;', fainted: 'x.x' };
export const asciiCat = (mood: Mood): string[] => [' /\\_/\\', `( ${EYES[mood]} )`, ' > ^ <'];

export function art(skin: Skin, mood: Mood, form: Form, mode: ColorMode, blink = false): string[] {
  if (mode === 'none') return asciiCat(mood);
  const dressed = dress(skin, mood, form);
  const rows = blink && skin === defaultSkin && mood === 'okay' ? dressed.rows.map((r) => r.replaceAll('E', 'O')) : dressed.rows;
  return pixels(rows, dressed.palette, mode);
}
