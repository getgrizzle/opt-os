import { type ClassValue, clsx } from 'clsx';

// Simple cn utility without tailwind-merge to keep deps light
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function formatPercent(num: number, decimals = 1): string {
  return `${(num * 100).toFixed(decimals)}%`;
}

export function formatPosition(pos: number): string {
  return pos.toFixed(1);
}

export function getChangeIndicator(change: number): { color: string; arrow: string } {
  if (change > 0) return { color: 'text-green-600', arrow: '\u2191' };
  if (change < 0) return { color: 'text-red-600', arrow: '\u2193' };
  return { color: 'text-gray-500', arrow: '\u2192' };
}

export function daysSince(date: string | Date): number {
  const d = typeof date === 'string' ? new Date(date) : date;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}
