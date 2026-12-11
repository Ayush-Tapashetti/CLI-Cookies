import { readdirSync, readFileSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import type { Battery, Disk } from '../domain/types.js';

export function read(path: string): string | null {
  try {
    return readFileSync(path, 'utf8').trim();
  } catch {
    return null;
  }
}

function list(path: string): string[] {
  try {
    return readdirSync(path);
  } catch {
    return [];
  }
}

const CPU_SENSORS = ['coretemp', 'k10temp', 'zenpower', 'cpu_thermal'];

/** Hottest CPU sensor; falls back to the ACPI thermal zones. */
export function cpuTemp(root = '/'): number | null {
  const hwmon = join(root, 'sys/class/hwmon');
  const values: number[] = [];
  const add = (path: string) => {
    const n = Number(read(path) ?? NaN) / 1000;
    if (n > 0 && n < 150) values.push(n);
  };
  for (const dir of list(hwmon)) {
    if (!CPU_SENSORS.includes(read(join(hwmon, dir, 'name')) ?? '')) continue;
    for (const f of list(join(hwmon, dir))) if (/^temp\d+_input$/.test(f)) add(join(hwmon, dir, f));
  }
  if (!values.length) {
    const zones = join(root, 'sys/class/thermal');
    for (const z of list(zones)) if (z.startsWith('thermal_zone')) add(join(zones, z, 'temp'));
  }
  return values.length ? Math.max(...values) : null;
}

/** Laptop batteries only: mice and headsets report scope "Device". */
export function battery(root = '/'): Battery | null {
  const base = join(root, 'sys/class/power_supply');
  const found: Battery[] = [];
  for (const name of list(base)) {
    const at = (f: string) => read(join(base, name, f));
    const percent = Number(at('capacity') ?? NaN);
    if (at('type') !== 'Battery' || at('scope') === 'Device' || !Number.isFinite(percent)) continue;
    found.push({ percent, state: at('status') ?? 'Unknown' });
  }
  if (!found.length) return null;
  const state = found.find((b) => b.state === 'Discharging')?.state ?? found[0]!.state;
  return { percent: Math.round(found.reduce((a, b) => a + b.percent, 0) / found.length), state };
}

const REAL_FS = new Set(['ext2', 'ext3', 'ext4', 'btrfs', 'xfs', 'f2fs', 'vfat', 'exfat', 'ntfs3', 'zfs', 'bcachefs', 'fuseblk']);
const unescape = (s: string) => s.replace(/\\([0-7]{3})/g, (_, o: string) => String.fromCharCode(parseInt(o, 8)));

/** One entry per device, so btrfs subvolumes are not listed repeatedly. */
export function mounts(table: string): string[] {
  const byDevice = new Map<string, string>();
  for (const line of table.split('\n')) {
    const [device, mount, type] = line.split(' ');
    if (!device || !mount || !type || !REAL_FS.has(type)) continue;
    const path = unescape(mount);
    const old = byDevice.get(device);
    if (!old || path.length < old.length) byDevice.set(device, path);
  }
  return [...byDevice.values()].sort();
}

export function disks(root = '/', stat: typeof statfsSync = statfsSync): Disk[] {
  return mounts(read(join(root, 'proc/self/mounts')) ?? '').flatMap((mount) => {
    try {
      const s = stat(mount);
      const used = (Number(s.blocks) - Number(s.bfree)) * Number(s.bsize);
      const free = Number(s.bavail) * Number(s.bsize);
      if (used + free <= 0) return [];
      return [{ mount, used, size: Number(s.blocks) * Number(s.bsize), percent: (used / (used + free)) * 100 }];
    } catch {
      return [];
    }
  });
}
