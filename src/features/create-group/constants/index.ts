import { GROUP_ICONS } from '@/core/constants/ledgerConfig';

export const GROUP_TYPE_OPTIONS = [
  { value: 'SHARED', label: 'Shared Group', icon: GROUP_ICONS.SHARED },
] as const;

export const CURRENCY_TYPES = [
  { value: 'INR', label: 'Indian Rupee', symbol: '₹' },
  { value: 'USD', label: 'US Dollar', symbol: '$' },
  { value: 'EUR', label: 'Euro', symbol: '€' },
  { value: 'GBP', label: 'British Pound', symbol: '£' },
] as const;
