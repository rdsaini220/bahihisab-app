/**
 * Pure date-range & compact INR helpers shared across Reports, Day-by-Day Analytics,
 * All Sale Bills, and Purchase Bill List.
 */

export type DateRangePreset =
  | 'all'
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'month'
  | 'last_month'
  | 'quarter'
  | 'year'
  | 'fy'
  | 'custom';

export interface CustomDateRange {
  date_from: string; // YYYY-MM-DD
  date_to: string; // YYYY-MM-DD
}

export interface DateRangeParams {
  date_from?: string;
  date_to?: string;
}

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function getCurrentFYRange(ref: Date = new Date()): CustomDateRange {
  const fyStartYear = ref.getMonth() >= 3 ? ref.getFullYear() : ref.getFullYear() - 1;
  return {
    date_from: `${fyStartYear}-04-01`,
    date_to: `${fyStartYear + 1}-03-31`,
  };
}

export function getCurrentFYLabel(ref: Date = new Date()): string {
  const fyStartYear = ref.getMonth() >= 3 ? ref.getFullYear() : ref.getFullYear() - 1;
  return `FY ${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`;
}

export function resolveDateRangeValue(
  preset: DateRangePreset,
  custom?: CustomDateRange | null,
  ref: Date = new Date()
): DateRangeParams {
  if (preset === 'all') return {};
  if (preset === 'custom') {
    if (custom?.date_from && custom?.date_to) {
      return custom.date_from <= custom.date_to
        ? { date_from: custom.date_from, date_to: custom.date_to }
        : { date_from: custom.date_to, date_to: custom.date_from };
    }
    return {};
  }
  const todayStr = toISODate(ref);
  if (preset === 'today') return { date_from: todayStr, date_to: todayStr };
  if (preset === 'yesterday') {
    const y = new Date(ref);
    y.setDate(y.getDate() - 1);
    const ys = toISODate(y);
    return { date_from: ys, date_to: ys };
  }
  if (preset === '7d') {
    const s = new Date(ref);
    s.setDate(s.getDate() - 6);
    return { date_from: toISODate(s), date_to: todayStr };
  }
  if (preset === '30d') {
    const s = new Date(ref);
    s.setDate(s.getDate() - 29);
    return { date_from: toISODate(s), date_to: todayStr };
  }
  if (preset === 'month') {
    return { date_from: toISODate(new Date(ref.getFullYear(), ref.getMonth(), 1)), date_to: todayStr };
  }
  if (preset === 'last_month') {
    const start = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
    const end = new Date(ref.getFullYear(), ref.getMonth(), 0);
    return { date_from: toISODate(start), date_to: toISODate(end) };
  }
  if (preset === 'quarter') {
    const qStartMonth = Math.floor(ref.getMonth() / 3) * 3;
    return { date_from: toISODate(new Date(ref.getFullYear(), qStartMonth, 1)), date_to: todayStr };
  }
  if (preset === 'year') {
    return { date_from: `${ref.getFullYear()}-01-01`, date_to: todayStr };
  }
  return getCurrentFYRange(ref);
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '';
  const d = parseISODate(iso);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function formatDateRangeLabel(
  dateFrom?: string,
  dateTo?: string,
  includeYear = false
): string {
  if (!dateFrom && !dateTo) return 'All Dates';
  const f = dateFrom || dateTo || '';
  const t = dateTo || dateFrom || '';
  const df = parseISODate(f);
  const dt = parseISODate(t);
  const fmt = (d: Date, showY: boolean) =>
    `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}${showY ? ` ${d.getFullYear()}` : ''}`;
  if (f === t) return fmt(df, includeYear || df.getFullYear() !== new Date().getFullYear());
  const diffYear = df.getFullYear() !== dt.getFullYear();
  return `${fmt(df, includeYear || diffYear)} – ${fmt(dt, includeYear || diffYear)}`;
}

export function daysBetweenInclusive(from?: string, to?: string): number {
  if (!from || !to) return 0;
  const a = parseISODate(from).getTime();
  const b = parseISODate(to).getTime();
  return Math.floor(Math.abs(b - a) / 86_400_000) + 1;
}

/** Compact INR axis/badge formatter: 0 -> "₹0", 16133 -> "₹16.1k", 142820 -> "₹1.4L", 12500000 -> "₹1.3Cr". */
export function formatCompactINR(val: number | string | null | undefined): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n) || n === 0) return '₹0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(abs >= 100_000_000 ? 0 : 1).replace(/\.0$/, '')}Cr`;
  if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(abs >= 1_000_000 ? 0 : 1).replace(/\.0$/, '')}L`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `${sign}₹${Math.round(abs)}`;
}
