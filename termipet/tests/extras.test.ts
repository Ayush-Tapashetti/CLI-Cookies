import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanName, parseCard } from '../src/domain/card.js';
import { judge, typingWin } from '../src/domain/games.js';
import { parseSkin } from '../src/domain/skin.js';
import { dailyStats, exportCard, loadSkin, readCard, useSkin, writeTemplate } from '../src/services/extras.js';
import { hatch, record, recordPlayWin, status } from '../src/services/pet.js';
import { art, defaultSkin, dress } from '../src/ui/render.js';
import { frame } from '../src/ui/watch.js';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'termipet-'));
  hatch(dir, 'Iggy', 1000);
});

describe('progress', () => {
  it('unlocks each trophy once', () => {
    record(dir, 'pytest', 0, 2000);
    record(dir, 'pytest', 0, 3000);
    expect(status(dir, 4000).unlocks).toEqual([{ code: 'first_test', at: 2000 }]);
  });
  it('evolves with level', () => {
    for (let i = 0; i < 20; i++) record(dir, 'pytest', 0, 2000 + i);
    expect(status(dir, 5000)).toMatchObject({ level: 3, form: 'cat' });
  });
  it('caps game healing at 3 wins a day', () => {
    for (let i = 0; i < 5; i++) record(dir, 'false', 1, 2000 + i);
    for (let i = 0; i < 6; i++) recordPlayWin(dir, 3000 + i);
    expect(status(dir, 4000).pet.health).toBe(70 + 15);
  });
});

describe('games', () => {
  it('judges', () => {
    expect(judge('paper', 'rock')).toBe('win');
    expect(judge('rock', 'paper')).toBe('lose');
    expect(judge('scissors', 'scissors')).toBe('draw');
    expect(typingWin('abc', 'abc', 100)).toBe(true);
    expect(typingWin('abc', 'abd', 100)).toBe(false);
  });
});

describe('stats, cards, skins', () => {
  it('counts match events', () => {
    record(dir, 'pytest', 0, 2000);
    record(dir, 'nope', 127, 3000);
    expect(dailyStats(dir, 4000, 2)[0]?.counts).toEqual({ test_passed: 1, syntax_error: 1 });
  });
  it('card holds no commands or paths and cannot inject escape codes', () => {
    record(dir, 'cat /home/me/secret', 0, 2000);
    const file = join(dir, 'card.json');
    exportCard(dir, file, 3000);
    expect(readFileSync(file, 'utf8')).not.toMatch(/secret|home/);
    expect(readCard(file).name).toBe('Iggy');
    expect(cleanName('\x1b[2JEvil')).toBe('2JEvil');
    expect(parseCard({ version: 1 })).toBeNull();
  });
  it('rejects bad skins and falls back to the default', () => {
    const file = join(dir, 'skin.json');
    writeFileSync(file, '{"palette":{"K":"red"}}');
    expect(loadSkin(dir)).toBe(defaultSkin);
    const good = join(dir, 'good.json');
    writeTemplate(good);
    useSkin(dir, good);
    expect(parseSkin(JSON.parse(readFileSync(good, 'utf8')))).not.toBeNull();
    expect(() => useSkin(dir, join(dir, 'missing'))).toThrow();
  });
});

describe('drawing', () => {
  it('keeps sprite size across forms', () => {
    for (const form of ['kitten', 'cat', 'royal'] as const) {
      expect(dress(defaultSkin, 'happy', form).rows.map((r) => r.length)).toEqual(Array(16).fill(16));
    }
    expect(art(defaultSkin, 'sad', 'cat', 'none')[1]).toBe('( ;.; )');
  });
  it('fits tiny panes', () => {
    const lines = frame(dir, 5000, 0, '256', 12, 8);
    expect(lines.length).toBeLessThanOrEqual(7);
    expect(lines.join()).not.toContain('▀');
  });
});
