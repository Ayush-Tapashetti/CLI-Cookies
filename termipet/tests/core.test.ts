import { mkdtempSync, readdirSync, readFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { classifyCommand } from '../src/domain/classify.js';
import { advanceFocus, breakNag, cancelFocus, startFocus } from '../src/domain/focus.js';
import { applyAbsence, applyEvent, moodOf, newPet } from '../src/domain/pet.js';
import { noStreak, updateStreak } from '../src/domain/streak.js';
import { hatch, record, status } from '../src/services/pet.js';

const DAY = 86_400_000;
const MIN = 60_000;

describe('classify', () => {
  it.each([
    ['pytest -q', 0, 'test_passed'],
    ['FOO=1 npm test', 1, 'test_failed'],
    ['git add . && git commit -m "x"', 0, 'commit'],
    ['git push origin main --force', 0, 'force_push'],
    ['git push -f', 0, 'force_push'],
    ['git push origin main', 0, 'command_ok'],
    ['echo "git commit"', 0, 'command_ok'],
    ['gti status', 127, 'syntax_error'],
    ['grep nothing file', 1, 'command_ok'],
    ['ls /nope', 2, 'command_failed'],
    ['sleep 100', 130, null],
  ])('%s (%i)', (cmd, code, kind) => expect(classifyCommand(cmd, code)).toBe(kind));
});

describe('pet rules', () => {
  it('faints at zero and revives on a passing test', () => {
    let pet = { ...newPet(0), health: 5 };
    pet = applyEvent(pet, 'test_failed', 1);
    expect(moodOf(pet)).toBe('fainted');
    expect(applyEvent(pet, 'command_ok', 2).condition).toBe('fainted');
    expect(applyEvent(pet, 'test_passed', 3)).toMatchObject({ condition: 'awake', health: 30 });
  });
  it('gets hungry per full day away', () => {
    expect(applyAbsence(newPet(0), DAY - 1).health).toBe(80);
    expect(applyAbsence(newPet(0), 3 * DAY).health).toBe(65);
  });
  it('counts streaks', () => {
    const a = updateStreak(noStreak, '2026-12-07');
    expect(updateStreak(a, '2026-12-07')).toBe(a);
    expect(updateStreak(a, '2026-12-08').currentDays).toBe(2);
    expect(updateStreak(a, '2026-12-10').currentDays).toBe(1);
  });
});

describe('focus', () => {
  it('goes focus, break, done under a fake clock', () => {
    const s = startFocus(0);
    expect(advanceFocus(s, 25 * MIN).phase).toBe('on_break');
    expect(advanceFocus(s, 30 * MIN).phase).toBe('done');
    expect(() => cancelFocus(advanceFocus(s, 30 * MIN))).toThrow();
  });
  it('nags', () => {
    expect(breakNag(0, 90 * MIN, 14)).toBe('take_a_break');
    expect(breakNag(0, MIN, 2)).toBe('go_to_sleep');
  });
});

describe('storage', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'termipet-'));
    hatch(dir, 'Miso', 1000);
  });
  const onDisk = () => readdirSync(dir).map((f) => readFileSync(join(dir, f), 'utf8')).join();

  it('never writes command text or secrets', () => {
    record(dir, 'curl -H "Authorization: Bearer sk-FAKE123" x', 1, 2000);
    expect(onDisk()).not.toMatch(/sk-FAKE123|curl|Bearer/);
  });
  it('replays to the same state and survives a damaged line', () => {
    record(dir, 'pytest', 0, 2000);
    appendFileSync(join(dir, 'events.jsonl'), '{broken\n');
    expect(status(dir, 3000)).toEqual(status(dir, 3000));
    expect(status(dir, 3000).pet).toMatchObject({ health: 88, xp: 10 });
  });
});
