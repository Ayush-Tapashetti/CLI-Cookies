const BLOCKS = '▁▂▃▄▅▆▇█';

/** The newest values on the right; never wider than width. */
export function sparkline(values: (number | null)[], width: number, max: number): string {
  if (width <= 0) return '';
  return values
    .slice(-width)
    .map((v) => (v === null ? ' ' : BLOCKS[Math.max(0, Math.min(7, Math.round((v / Math.max(max, 1e-9)) * 7)))]))
    .join('');
}

export const bar = (percent: number, width: number): string => {
  const filled = Math.max(0, Math.min(width, Math.round((percent / 100) * width)));
  return '█'.repeat(filled) + '░'.repeat(width - filled);
};

export function bytes(n: number): string {
  const units = ['B', 'K', 'M', 'G', 'T'];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${i === 0 || n >= 100 ? Math.round(n) : n.toFixed(1)}${units[i]}`;
}
