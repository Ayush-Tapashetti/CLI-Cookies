#!/usr/bin/env node
import { render } from 'ink';
import { createElement } from 'react';
import { failedUnits, journalErrors, pendingUpdates } from './adapters/commands.js';
import { alerts } from './domain/alerts.js';
import { bytes } from './domain/format.js';
import type { Source } from './domain/types.js';
import { createMonitor, systemSources } from './services/monitor.js';
import { createSampler } from './services/sampler.js';
import { App } from './ui/App.js';

const count = <T>(s: Source<T[]>) => (s.ok ? `${s.value.length}${s.note ? ` (${s.note})` : ''}` : `unavailable: ${s.reason}`);
const na = <T>(v: T | null, show: (v: T) => string) => (v === null ? 'unavailable' : show(v));

async function snapshot(): Promise<void> {
  const sample = createSampler();
  sample();
  const [units, logs, updates] = await Promise.all([failedUnits(), journalErrors(), pendingUpdates(), new Promise((r) => setTimeout(r, 1000))]);
  const s = sample();
  console.log(`CPU      ${na(s.cpuPercent, (v) => `${v.toFixed(0)}%`)}`);
  console.log(`Memory   ${na(s.memory, (m) => `${bytes(m.used)} / ${bytes(m.total)}`)}`);
  console.log(`Temp     ${na(s.tempC, (t) => `${t.toFixed(0)}°C`)}`);
  console.log(`Battery  ${na(s.battery, (b) => `${b.percent}% ${b.state}`)}`);
  console.log(`Network  ${na(s.net, (n) => `down ${bytes(n.rx)}/s  up ${bytes(n.tx)}/s`)}`);
  for (const d of s.disks) console.log(`Disk     ${d.mount}  ${d.percent.toFixed(0)}% of ${bytes(d.size)}`);
  console.log(`Failed services  ${count(units)}`);
  console.log(`Journal errors   ${count(logs)}`);
  console.log(`Updates          ${count(updates)}`);
  for (const a of alerts(s, units.ok ? units.value : [])) console.log(`! ${a.message}`);
}

const [arg] = process.argv.slice(2);
if (arg !== undefined && arg !== '--once') {
  console.log('usage: archpulse [--once]');
  process.exitCode = arg === '--help' ? 0 : 1;
} else if (arg === '--once' || !process.stdin.isTTY || !process.stdout.isTTY) {
  await snapshot();
} else {
  const monitor = createMonitor(systemSources());
  await render(createElement(App, { monitor }), { alternateScreen: true }).waitUntilExit();
  process.exit(0); // do not wait for an update check still running
}
