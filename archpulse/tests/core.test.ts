import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { failedUnits, journalErrors, pendingUpdates, type Result, type Runner } from '../src/adapters/commands.js';
import { battery, cpuTemp, mounts } from '../src/adapters/files.js';
import { readProcesses } from '../src/adapters/processes.js';
import { processUsage, topProcesses } from '../src/domain/processes.js';
import { alerts } from '../src/domain/alerts.js';
import { bar, bytes, sparkline } from '../src/domain/format.js';
import { cpuPercent, netRates, parseCpu, parseJournal, parseMemory, parseNet } from '../src/domain/parse.js';
import type { Sample } from '../src/domain/types.js';
import { createSampler } from '../src/services/sampler.js';

function tree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'archpulse-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
const result = (r: Partial<Result>): Runner => async () => ({ code: 0, stdout: '', stderr: '', missing: false, ...r });
const quiet: Sample = { at: 0, cpuPercent: 1, memory: { used: 1, total: 10 }, disks: [], tempC: 40, net: null, battery: null };

describe('metrics', () => {
  it('computes CPU, memory and network from /proc', () => {
    const a = parseCpu('cpu  100 0 100 700 100 0 0 0 50 0\n')!;
    const b = parseCpu('cpu  150 0 150 750 100 0 0 0 90 0\n')!;
    expect(cpuPercent(a, b)).toBeCloseTo(66.67, 1);
    expect(cpuPercent(b, a)).toBeNull();
    expect(parseMemory('MemTotal: 1000 kB\nMemAvailable: 250 kB\n')).toEqual({ total: 1_024_000, used: 768_000 });
    const net = parseNet('h\n  lo: 9 0 0 0 0 0 0 0 9 0\n wlan0: 100 0 0 0 0 0 0 0 50 0\n docker0: 7 0 0 0 0 0 0 0 7 0\n')!;
    expect(net).toEqual({ rx: 100, tx: 50 });
    expect(netRates(net, { rx: 300, tx: 50 }, 2)).toEqual({ rx: 100, tx: 0 });
    expect(netRates({ rx: 5, tx: 5 }, { rx: 0, tx: 0 }, 2)).toBeNull();
  });
  it('reads CPU temperature and laptop battery, ignoring a mouse', () => {
    const root = tree({
      'sys/class/hwmon/hwmon0/name': 'nvme', 'sys/class/hwmon/hwmon0/temp1_input': '90000',
      'sys/class/hwmon/hwmon1/name': 'k10temp', 'sys/class/hwmon/hwmon1/temp1_input': '61000',
      'sys/class/power_supply/BAT0/type': 'Battery', 'sys/class/power_supply/BAT0/capacity': '84', 'sys/class/power_supply/BAT0/status': 'Charging',
      'sys/class/power_supply/mouse/type': 'Battery', 'sys/class/power_supply/mouse/scope': 'Device', 'sys/class/power_supply/mouse/capacity': '5',
    });
    expect(cpuTemp(root)).toBe(61);
    expect(battery(root)).toEqual({ percent: 84, state: 'Charging' });
  });
  it('shows missing sources as unavailable', () => {
    const sample = createSampler(tree({}))();
    expect(sample).toMatchObject({ cpuPercent: null, memory: null, tempC: null, net: null, battery: null, disks: [] });
  });
  it('lists real filesystems once per device', () => {
    const table = '/dev/sda2 / btrfs rw 0 0\n/dev/sda2 /home btrfs rw 0 0\ntmpfs /tmp tmpfs rw 0 0\n/dev/sdb1 /mnt/my\\040disk ext4 rw 0 0';
    expect(mounts(table)).toEqual(['/', '/mnt/my disk']);
  });
});

describe('commands', () => {
  it('maps update exit codes', async () => {
    expect(await pendingUpdates(result({ stdout: 'linux 6.1-1 -> 6.2-1\n' }))).toEqual({ ok: true, value: [{ name: 'linux', current: '6.1-1', next: '6.2-1' }] });
    expect(await pendingUpdates(result({ code: 2 }))).toEqual({ ok: true, value: [] });
    expect(await pendingUpdates(result({ code: 1 }))).toMatchObject({ ok: false });
    expect(await pendingUpdates(result({ code: null, missing: true }))).toMatchObject({ reason: expect.stringContaining('pacman-contrib') });
  });
  it('lists failed units and degrades without systemd', async () => {
    const ok = result({ stdout: '[{"unit":"foo.service","description":"Foo"}]' });
    expect(await failedUnits(ok)).toMatchObject({ ok: true, value: [{ name: 'foo.service', scope: 'system' }, { scope: 'user' }] });
    expect(await failedUnits(result({ code: 1 }))).toMatchObject({ ok: false });
  });
  it('parses the journal newest first and strips escape codes', async () => {
    const lines = '{"__REALTIME_TIMESTAMP":"1000","SYSLOG_IDENTIFIER":"a","MESSAGE":"old"}\nnot json\n{"__REALTIME_TIMESTAMP":"2000","_SYSTEMD_UNIT":"b","MESSAGE":[27,91,50,74,33]}';
    const parsed = parseJournal(lines);
    expect(parsed.map((e) => e.unit)).toEqual(['b', 'a']);
    expect(parsed[0]?.message).toBe(' [2J!');
    expect(await journalErrors(result({ stderr: 'Hint: You are currently not seeing messages from other users' }))).toMatchObject({ note: expect.any(String) });
  });
});

describe('alerts and charts', () => {
  it('raises each alert at its limit and clears it afterwards', () => {
    const bad: Sample = { ...quiet, tempC: 85, memory: { used: 9, total: 10 }, disks: [{ mount: '/', used: 9, size: 10, percent: 90 }], battery: { percent: 20, state: 'Discharging' } };
    expect(alerts(bad, [{ name: 'x', description: '', scope: 'system' }]).map((a) => a.id)).toEqual(['temp', 'disk:/', 'memory', 'battery', 'unit:system:x']);
    expect(alerts(quiet, [])).toEqual([]);
    expect(alerts({ ...quiet, battery: { percent: 5, state: 'Charging' } }, [])).toEqual([]);
  });
  it('draws charts that fit', () => {
    expect(sparkline([0, 50, 100, null], 3, 100)).toBe('▅█ ');
    expect(sparkline([1, 2], 0, 100)).toBe('');
    expect(bar(150, 4)).toBe('████');
    expect(bytes(1536)).toBe('1.5K');
  });
});

describe('processes', () => {
  it('reads awkward names and measures CPU between readings', () => {
    const stat = '7 (a (b) c) S 1 1 1 0 -1 0 0 0 0 0 30 20 0 0 20 0 1 0 555 0 0';
    const list = readProcesses(tree({ 'proc/7/stat': stat, 'proc/7/status': 'VmRSS:\t 100 kB' }));
    expect(list).toEqual([{ pid: 7, started: '555', name: 'a (b) c', ticks: 50, rss: 102400 }]);
    const later = [{ ...list[0]!, ticks: 150 }];
    expect(processUsage(list, later, 400, 4)[0]?.cpuPercent).toBe(100);
    expect(processUsage(list, [{ ...later[0]!, started: '999' }], 400, 4)[0]?.cpuPercent).toBeNull();
    expect(topProcesses(processUsage(list, later, 400, 4), 'cpu', 0)).toEqual([]);
  });
});
