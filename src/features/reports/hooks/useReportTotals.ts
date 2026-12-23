import { useMemo } from 'react';

interface MonthlySummaryLike {
  total_expense?: number;
  total_income?: number;
  total_investment?: number;
  total_loan?: number;
  settlement_paid?: number;
  settlement_received?: number;
}

/**
 * Custom React Hook to compute financial totals (expense, income, investment, loan, settlements)
 * from monthly summary lists. Memoized to optimize render cycles.
 *
 * @param data Array of monthly summaries containing transaction type sums
 * @returns Object with aggregated totals for each transaction type
 */
export const useReportTotals = (data: MonthlySummaryLike[] | undefined) => {
  return useMemo(() => {
    if (!data) {
      return {
        expense: 0,
        income: 0,
        investment: 0,
        loan: 0,
        settledPaid: 0,
        settledReceived: 0,
      };
    }
    return data.reduce(
      (acc, curr) => ({
        expense: acc.expense + (curr.total_expense || 0),
        income: acc.income + (curr.total_income || 0),
        investment: acc.investment + (curr.total_investment || 0),
        loan: acc.loan + (curr.total_loan || 0),
        settledPaid: acc.settledPaid + (curr.settlement_paid || 0),
        settledReceived: acc.settledReceived + (curr.settlement_received || 0),
      }),
      {
        expense: 0,
        income: 0,
        investment: 0,
        loan: 0,
        settledPaid: 0,
        settledReceived: 0,
      }
    );
  }, [data]);
};
