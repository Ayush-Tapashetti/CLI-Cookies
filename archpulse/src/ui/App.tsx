import { Box, Text, useApp, useInput, useWindowSize } from 'ink';
import { useEffect, useState, useSyncExternalStore, type ReactElement } from 'react';
import { alerts } from '../domain/alerts.js';
import { bar, bytes, sparkline } from '../domain/format.js';
import { topProcesses, type SortBy } from '../domain/processes.js';
import type { Source } from '../domain/types.js';
import type { Monitor, State } from '../services/monitor.js';

export const TABS = ['Overview', 'Services', 'Logs', 'Procs'] as const;

const row = (key: string, text: string, color?: string, bold = false): ReactElement => (
  <Text key={key} wrap="truncate-end" color={color} bold={bold}>{text || ' '}</Text>
);

const summary = <T,>(s: Source<T[]> | null, show: (n: number) => string) =>
  s === null ? 'checking...' : s.ok ? show(s.value.length) : s.reason;

function overview(state: State, columns: number): ReactElement[] {
  const history = state.history;
  const now = history.at(-1);
  if (!now) return [row('wait', 'reading...')];
  const width = Math.max(8, Math.min(60, columns - 30));
  const chart = (values: (number | null)[], max: number) => sparkline(values, width, max).padStart(width);
  const out: ReactElement[] = [];
  for (const a of alerts(now, state.units?.ok ? state.units.value : [])) {
    out.push(row(a.id, `! ${a.message}`, a.level === 'critical' ? 'red' : 'yellow', true));
  }
  const metric = (key: string, label: string, graph: string, value: string, color: string) =>
    out.push(
      <Text key={key} wrap="truncate-end">
        <Text bold>{label.padEnd(6)}</Text>
        <Text color={color}>{graph}</Text> {value}
      </Text>,
    );
  metric('cpu', 'CPU', chart(history.map((s) => s.cpuPercent), 100), now.cpuPercent === null ? 'unavailable' : `${now.cpuPercent.toFixed(0)}%`, 'green');
  const mem = history.map((s) => (s.memory ? (s.memory.used / s.memory.total) * 100 : null));
  metric('mem', 'RAM', chart(mem, 100), now.memory ? `${bytes(now.memory.used)}/${bytes(now.memory.total)}` : 'unavailable', 'magenta');
  metric('temp', 'TEMP', chart(history.map((s) => s.tempC), 100), now.tempC === null ? 'unavailable' : `${now.tempC.toFixed(0)}°C`, 'yellow');
  const peak = Math.max(1024, ...history.flatMap((s) => (s.net ? [s.net.rx, s.net.tx] : [])));
  metric('rx', 'DOWN', chart(history.map((s) => s.net?.rx ?? null), peak), now.net ? `${bytes(now.net.rx)}/s` : 'unavailable', 'cyan');
  metric('tx', 'UP', chart(history.map((s) => s.net?.tx ?? null), peak), now.net ? `${bytes(now.net.tx)}/s` : 'unavailable', 'blue');
  const b = now.battery;
  metric('bat', 'BAT', b ? bar(b.percent, width) : ''.padStart(width), b ? `${b.percent}% ${b.state}` : 'unavailable', 'green');
  out.push(row('gap1', ''));
  for (const d of now.disks) {
    out.push(row(`disk${d.mount}`, `DISK  ${bar(d.percent, width)} ${d.percent.toFixed(0)}% of ${bytes(d.size)}  ${d.mount}`, d.percent >= 90 ? 'red' : undefined));
  }
  out.push(row('gap2', ''));
  out.push(row('units', `Failed services: ${summary(state.units, String)}`));
  out.push(row('logs', `Journal errors:  ${summary(state.logs, (n) => (n >= 50 ? '50+' : String(n)))}`));
  out.push(row('updates', `Updates:         ${summary(state.updates, String)}`));
  return out;
}

function section<T>(title: string, source: Source<T[]> | null, line: (item: T, i: number) => ReactElement, empty: string): ReactElement[] {
  const out = [row(title, title, 'cyan', true)];
  if (source === null) return [...out, row(`${title}w`, '  checking...')];
  if (!source.ok) return [...out, row(`${title}e`, `  ${source.reason}`, 'yellow')];
  if (source.note) out.push(row(`${title}n`, `  ${source.note}`, 'yellow'));
  if (!source.value.length) return [...out, row(`${title}0`, `  ${empty}`, 'green')];
  return [...out, ...source.value.map(line)];
}

const time = (at: number) => new Date(at).toTimeString().slice(0, 5);

function processes(state: State, sortBy: SortBy): ReactElement[] {
  const header = row('ph', `    PID   CPU%     MEM  NAME            (sorted by ${sortBy}: c / m)`, 'cyan', true);
  if (!state.processes) return [header, row('pw', 'reading...')];
  if (!state.processes.length) return [header, row('pe', 'process list unavailable', 'yellow')];
  return [
    header,
    ...topProcesses(state.processes, sortBy).map((p) =>
      row(`p${p.pid}`, `${String(p.pid).padStart(7)} ${(p.cpuPercent === null ? '-' : p.cpuPercent.toFixed(1)).padStart(6)} ${bytes(p.rss).padStart(7)}  ${p.name}`),
    ),
  ];
}

function content(tab: number, state: State, columns: number, sortBy: SortBy): ReactElement[] {
  if (tab === 3) return processes(state, sortBy);
  if (tab === 0) return overview(state, columns);
  if (tab === 1) {
    return [
      ...section('Failed services', state.units, (u) => row(`${u.scope}${u.name}`, `  ✗ ${u.name} (${u.scope})  ${u.description}`, 'red'), 'none'),
      row('gap', ''),
      ...section('Pending updates', state.updates, (u) => row(`up${u.name}`, `  ${u.name}  ${u.current} -> ${u.next}`), 'system is up to date'),
    ];
  }
  return section('Errors since boot (newest first)', state.logs, (e, i) => row(`log${i}`, `  ${time(e.at)} ${e.unit}: ${e.message}`), 'no errors');
}

export function App({ monitor, size }: { monitor: Monitor; size?: { columns: number; rows: number } }) {
  const { exit } = useApp();
  const window = useWindowSize();
  const { columns, rows } = size ?? window;
  const state = useSyncExternalStore(monitor.subscribe, monitor.get);
  const [tab, setTab] = useState(0);
  const [scroll, setScroll] = useState(0);
  const [sortBy, setSortBy] = useState<SortBy>('cpu');

  useEffect(() => monitor.start(), [monitor]);
  useEffect(() => monitor.watchProcesses(tab === 3), [monitor, tab]);

  const lines = content(tab, state, columns, sortBy);
  const height = Math.max(3, rows - 4);
  const top = Math.min(scroll, Math.max(0, lines.length - height));
  const open = (n: number) => {
    setTab(n);
    setScroll(0);
  };

  useInput((input, key) => {
    if (input === 'q') exit();
    else if (/^[1-4]$/.test(input)) open(Number(input) - 1);
    else if (key.tab || key.rightArrow) open((tab + 1) % TABS.length);
    else if (key.leftArrow) open((tab + TABS.length - 1) % TABS.length);
    else if (key.downArrow || input === 'j') setScroll(Math.min(top + 1, Math.max(0, lines.length - height)));
    else if (key.upArrow || input === 'k') setScroll(Math.max(0, top - 1));
    else if (input === 'r') void monitor.refresh();
    else if (tab === 3 && (input === 'c' || input === 'm')) {
      setSortBy(input === 'c' ? 'cpu' : 'memory');
      setScroll(0);
    }
  });

  const count = state.history.length ? alerts(state.history.at(-1)!, state.units?.ok ? state.units.value : []).length : 0;
  return (
    <Box flexDirection="column" width={columns - 1}>
      <Text wrap="truncate-end">
        {TABS.map((name, i) => (
          <Text key={name} inverse={i === tab} bold={i === tab}> {i + 1} {name} </Text>
        ))}
        {count > 0 && <Text color="red" bold>  {count} alert{count > 1 ? 's' : ''}</Text>}
      </Text>
      <Text> </Text>
      <Box flexDirection="column">{lines.slice(top, top + height)}</Box>
      <Text dimColor wrap="truncate-end">
        1-4/←→ tabs  ↑↓ scroll  r refresh  q quit{lines.length > height ? `  (${top + 1}-${Math.min(lines.length, top + height)} of ${lines.length})` : ''}
      </Text>
    </Box>
  );
}
