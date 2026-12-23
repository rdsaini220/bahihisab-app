import { format, startOfMonth, endOfMonth } from 'date-fns';
import { DateRangeOption, MONTH_NAMES } from '../types';

interface MonthYearItem {
  month: number;
  year: number;
}

interface MonthlyExpensePoint extends MonthYearItem {
  total_expense?: number;
}

/**
 * Formats a list of monthly data into a user-friendly period display string (e.g. 'Apr – Jun 2026').
 * Automatically determines and sorts start and end dates chronologically,
 * handling cases where data is returned in reverse chronological order (newest first).
 *
 * @param data Array of items containing month and year properties
 * @returns Formatted date range string
 */
export const formatPeriodText = (data: MonthYearItem[] | undefined): string => {
  if (data && data.length > 0) {
    const first = data[0];
    const last = data[data.length - 1];

    // Determine chronological order (earliest month first)
    const firstVal = first.year * 12 + (first.month - 1);
    const lastVal = last.year * 12 + (last.month - 1);

    const start = firstVal < lastVal ? first : last;
    const end = firstVal < lastVal ? last : first;

    const fMonth = MONTH_NAMES[start.month - 1];
    const lMonth = MONTH_NAMES[end.month - 1];
    const fYear = start.year;
    const lYear = end.year;

    if (data.length === 1) {
      return `${fMonth} ${fYear}`;
    }

    if (fYear === lYear) {
      return `${fMonth} – ${lMonth} ${lYear}`;
    } else {
      const fYearShort = fYear.toString().slice(-2);
      const lYearShort = lYear.toString().slice(-2);
      return `${fMonth} ${fYearShort} – ${lMonth} ${lYearShort}`;
    }
  }
  return format(new Date(), 'MMMM yyyy');
};

/**
 * Computes yyyy-MM-dd start/end bounds matching the active report range filter
 * so drill-down transaction queries match the report window.
 */
export const getReportDateBounds = ({
  rangeOption,
  startMonth,
  startYear,
  endMonth,
  endYear,
  data,
}: {
  rangeOption: DateRangeOption;
  startMonth: number;
  startYear: number;
  endMonth?: number;
  endYear?: number;
  data?: MonthYearItem[];
}): { startDate?: string; endDate?: string } => {
  if (rangeOption === DateRangeOption.ALL_TIME) {
    return {};
  }

  if (rangeOption === DateRangeOption.MONTH) {
    const monthDate = new Date(startYear, startMonth - 1, 1);
    return {
      startDate: format(startOfMonth(monthDate), 'yyyy-MM-dd'),
      endDate: format(endOfMonth(monthDate), 'yyyy-MM-dd'),
    };
  }

  if (rangeOption === DateRangeOption.CUSTOM && endMonth && endYear) {
    const startIdx = startYear * 12 + startMonth;
    const endIdx = endYear * 12 + endMonth;
    const sYear = startIdx <= endIdx ? startYear : endYear;
    const sMonth = startIdx <= endIdx ? startMonth : endMonth;
    const eYear = startIdx <= endIdx ? endYear : startYear;
    const eMonth = startIdx <= endIdx ? endMonth : startMonth;
    return {
      startDate: format(startOfMonth(new Date(sYear, sMonth - 1, 1)), 'yyyy-MM-dd'),
      endDate: format(endOfMonth(new Date(eYear, eMonth - 1, 1)), 'yyyy-MM-dd'),
    };
  }

  if (data && data.length > 0) {
    const sorted = [...data].sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month));
    const earliest = sorted[0];
    const latest = sorted[sorted.length - 1];
    return {
      startDate: format(startOfMonth(new Date(earliest.year, earliest.month - 1, 1)), 'yyyy-MM-dd'),
      endDate: format(endOfMonth(new Date(latest.year, latest.month - 1, 1)), 'yyyy-MM-dd'),
    };
  }

  return {};
};

/**
 * Computes Month-over-Month expense delta percentage from chronological monthly points.
 */
export const computeMomExpenseDelta = (
  currentSeries: MonthlyExpensePoint[] | undefined,
  previousSingleMonth?: MonthlyExpensePoint
): { deltaPct: number | null; comparedMonthLabel?: string } => {
  if (!currentSeries || currentSeries.length === 0) {
    return { deltaPct: null };
  }

  const sorted = [...currentSeries].sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month));

  if (sorted.length >= 2) {
    const current = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];
    const prevExpense = previous.total_expense ?? 0;
    const currExpense = current.total_expense ?? 0;

    if (prevExpense <= 0) return { deltaPct: null };
    return {
      deltaPct: Math.round(((currExpense - prevExpense) / prevExpense) * 100),
      comparedMonthLabel: MONTH_NAMES[previous.month - 1],
    };
  }

  if (previousSingleMonth && sorted.length === 1) {
    const current = sorted[0];
    const prevExpense = previousSingleMonth.total_expense ?? 0;
    const currExpense = current.total_expense ?? 0;

    if (prevExpense <= 0) return { deltaPct: null };
    return {
      deltaPct: Math.round(((currExpense - prevExpense) / prevExpense) * 100),
      comparedMonthLabel: MONTH_NAMES[previousSingleMonth.month - 1],
    };
  }

  return { deltaPct: null };
};

export type ReportStatKey =
  'INCOME' | 'EXPENSE' | 'INVESTMENT' | 'SETTLED_RECEIVED' | 'SETTLED_PAID';

export const getSingleMonthDateBounds = (
  month: number,
  year: number
): { startDate: string; endDate: string; periodLabel: string } => {
  const monthDate = new Date(year, month - 1, 1);
  return {
    startDate: format(startOfMonth(monthDate), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(monthDate), 'yyyy-MM-dd'),
    periodLabel: `${MONTH_NAMES[month - 1] || format(monthDate, 'MMM')} ${year}`,
  };
};

interface DrillDownContext {
  groupId?: string;
  groupName?: string;
  startDate?: string;
  endDate?: string;
  periodLabel: string;
}

export const buildStatDrillDownQuery = (
  statKey: ReportStatKey,
  amount: number,
  ctx: DrillDownContext
) => {
  const base = {
    groupId: ctx.groupId,
    groupName: ctx.groupName,
    startDate: ctx.startDate,
    endDate: ctx.endDate,
    periodLabel: ctx.periodLabel,
    expectedTotal: String(amount),
  };

  switch (statKey) {
    case 'INCOME':
      return { ...base, title: 'Total Income', transactionType: 'INCOME' as const };
    case 'EXPENSE':
      return { ...base, title: 'Total Expense', transactionType: 'EXPENSE' as const };
    case 'INVESTMENT':
      return { ...base, title: 'Total Investment', transactionType: 'INVESTMENT' as const };
    case 'SETTLED_RECEIVED':
      return {
        ...base,
        title: 'Settled Received',
        transactionType: 'SETTLEMENT' as const,
        // Group report settlement cards show total group settlements; direction filter applies to Personal reports.
        ...(ctx.groupId ? {} : { settlementDirection: 'RECEIVED' as const }),
      };
    case 'SETTLED_PAID':
      return {
        ...base,
        title: 'Settled Paid',
        transactionType: 'SETTLEMENT' as const,
        ...(ctx.groupId ? {} : { settlementDirection: 'PAID' as const }),
      };
  }
};

export const buildCategoryDrillDownQuery = (
  category: {
    category_id?: string | null;
    category_ids?: string[];
    include_uncategorized?: boolean;
    category_name: string;
    total_amount: number;
    your_share?: number;
  },
  ctx: DrillDownContext & { showYourShare?: boolean }
) => {
  const uniqueIds = Array.from(
    new Set(
      (category.category_ids && category.category_ids.length > 0
        ? category.category_ids
        : category.category_id
          ? [category.category_id]
          : []
      ).filter(Boolean)
    )
  );
  const resolvedCategoryId = uniqueIds.length > 0 ? uniqueIds.join(',') : 'uncategorized';

  return {
    title: category.category_name,
    categoryId: resolvedCategoryId,
    includeUncategorized: category.include_uncategorized ? 'true' : undefined,
    categoryName: category.category_name,
    transactionType: 'EXPENSE' as const,
    expectedTotal: String(category.total_amount),
    yourShareTotal:
      ctx.showYourShare && category.your_share !== undefined
        ? String(category.your_share)
        : undefined,
    startDate: ctx.startDate,
    endDate: ctx.endDate,
    periodLabel: ctx.periodLabel,
    groupId: ctx.groupId,
    groupName: ctx.groupName,
  };
};

export const buildMonthDrillDownQuery = (
  month: number,
  year: number,
  statType: 'ALL' | 'EXPENSE' | 'INCOME' | 'INVESTMENT',
  amount?: number,
  groupContext?: { groupId?: string; groupName?: string }
) => {
  const { startDate, endDate, periodLabel } = getSingleMonthDateBounds(month, year);
  const labelMap: Record<typeof statType, string> = {
    ALL: `${periodLabel} Activity`,
    EXPENSE: `${periodLabel} Expenses`,
    INCOME: `${periodLabel} Income`,
    INVESTMENT: `${periodLabel} Investments`,
  };
  return {
    title: labelMap[statType],
    transactionType: statType,
    expectedTotal: amount !== undefined ? String(amount) : undefined,
    startDate,
    endDate,
    periodLabel,
    groupId: groupContext?.groupId,
    groupName: groupContext?.groupName,
  };
};
