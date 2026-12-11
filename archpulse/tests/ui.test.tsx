import { cleanup, render } from 'ink-testing-library';
import { afterEach, describe, expect, it } from 'vitest';
import type { Sample } from '../src/domain/types.js';
import { createMonitor, HISTORY, type Sources } from '../src/services/monitor.js';
import { App } from '../src/ui/App.js';

afterEach(cleanup);
const tick = () => new Promise((r) => setTimeout(r, 40));

const sample: Sample = { at: 0, cpuPercent: 23, memory: { used: 4 * 2 ** 30, total: 8 * 2 ** 30 }, disks: [{ mount: '/', used: 1, size: 100 * 2 ** 30, percent: 40 }], tempC: 91, net: { rx: 2048, tx: 0 }, battery: { percent: 84, state: 'Charging' } };
const sources = (patch: Partial<Sources> = {}): Sources => ({
  sample: () => sample,
  units: async () => ({ ok: true, value: [{ name: 'foo.service', description: 'Foo', scope: 'system' }] }),
  logs: async () => ({ ok: true, value: Array.from({ length: 40 }, (_, i) => ({ at: 0, unit: 'u', message: `error-${i}` })) }),
  updates: async () => ({ ok: true, value: [{ name: 'linux', current: '1', next: '2' }] }),
  processes: {
    sample: () => [
      { pid: 1, name: 'hungry', cpuPercent: 1, rss: 9 * 2 ** 30 },
      { pid: 2, name: 'busy', cpuPercent: 80, rss: 2 ** 20 },
    ],
    reset: () => {},
  },
  ...patch,
});

async function open(s: Sources, columns = 90, rows = 30) {
  const monitor = createMonitor(s);
  const ui = render(<App monitor={monitor} size={{ columns, rows }} />);
  await tick();
  const press = async (key: string) => {
    ui.stdin.write(key);
    await tick();
  };
  return { ui, press, monitor };
}

describe('dashboard', () => {
  it('shows metrics and alerts on the overview', async () => {
    const { ui } = await open(sources());
    for (const text of ['CPU is hot: 91°C', 'foo.service has failed', '23%', '4.0G/8.0G', '2.0K/s', '84% Charging', '2 alerts']) {
      expect(ui.lastFrame()).toContain(text);
    }
  });

  it('switches tabs and scrolls the log', async () => {
    const { ui, press } = await open(sources(), 90, 20);
    await press('2');
    expect(ui.lastFrame()).toContain('linux  1 -> 2');
    await press('3');
    expect(ui.lastFrame()).toContain('error-0');
    await press('j');
    await press('j');
    expect(ui.lastFrame()).not.toContain('error-0');
  });

  it('lists processes by CPU or memory only while that tab is open', async () => {
    const { ui, press, monitor } = await open(sources());
    expect(monitor.get().processes).toBeNull();
    await press('4');
    const order = () => ui.lastFrame()!.match(/hungry|busy/g);
    expect(order()).toEqual(['busy', 'hungry']);
    await press('m');
    expect(order()).toEqual(['hungry', 'busy']);
    await press('1');
    expect(monitor.get().processes).toBeNull();
  });

  it('keeps working when sources are missing or crash', async () => {
    const { ui, press } = await open(sources({ updates: async () => ({ ok: false, reason: 'install pacman-contrib to see updates' }), units: async () => Promise.reject(new Error('boom')) }));
    expect(ui.lastFrame()).toContain('install pacman-contrib');
    expect(ui.lastFrame()).toContain('Failed services: check failed');
    expect(ui.lastFrame()).toContain('23%');
    await press('r');
    expect(ui.lastFrame()).toContain('23%');
  });

  it('fits a small terminal', async () => {
    const { ui } = await open(sources(), 40, 12);
    const lines = ui.lastFrame()!.split('\n');
    expect(lines.length).toBeLessThan(12);
    expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(40);
  });

  it('keeps a limited history', () => {
    const monitor = createMonitor(sources());
    for (let i = 0; i < HISTORY + 5; i++) monitor.tick();
    expect(monitor.get().history).toHaveLength(HISTORY);
  });
});
