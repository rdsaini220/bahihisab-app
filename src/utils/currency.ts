import { APP_CONSTANTS } from '@/core/constants/app.constants';

export const formatCurrency = (
  amount: number,
  currency = APP_CONSTANTS.DEFAULT_CURRENCY
) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
};
