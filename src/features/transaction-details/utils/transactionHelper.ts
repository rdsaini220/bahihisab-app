import { 
  TRANSACTION_ICONS, 
  TRANSACTION_TEXT_CLASSES, 
  TRANSACTION_BG_CLASSES 
} from '@/core/constants/ledgerConfig';

interface TypeConfig {
  label: string;
  colorClass: string;
  bgColorClass: string;
  icon: string;
}

export const TRANSACTION_TYPE_CONFIG: Record<string, TypeConfig> = {
  EXPENSE: { 
    label: 'Expense', 
    colorClass: TRANSACTION_TEXT_CLASSES.EXPENSE, 
    bgColorClass: TRANSACTION_BG_CLASSES.EXPENSE, 
    icon: TRANSACTION_ICONS.EXPENSE 
  },
  INCOME: { 
    label: 'Income', 
    colorClass: TRANSACTION_TEXT_CLASSES.INCOME, 
    bgColorClass: TRANSACTION_BG_CLASSES.INCOME, 
    icon: TRANSACTION_ICONS.INCOME 
  },
  INVESTMENT: { 
    label: 'Investment', 
    colorClass: TRANSACTION_TEXT_CLASSES.INVESTMENT, 
    bgColorClass: TRANSACTION_BG_CLASSES.INVESTMENT, 
    icon: TRANSACTION_ICONS.INVESTMENT 
  },
  LOAN: { 
    label: 'Loan', 
    colorClass: TRANSACTION_TEXT_CLASSES.LOAN, 
    bgColorClass: TRANSACTION_BG_CLASSES.LOAN, 
    icon: TRANSACTION_ICONS.LOAN 
  },
  SETTLEMENT: { 
    label: 'Settlement', 
    colorClass: TRANSACTION_TEXT_CLASSES.SETTLEMENT, 
    bgColorClass: TRANSACTION_BG_CLASSES.SETTLEMENT, 
    icon: TRANSACTION_ICONS.SETTLEMENT 
  },
};

export const getTypeConfig = (type: string): TypeConfig => {
  return TRANSACTION_TYPE_CONFIG[type] ?? TRANSACTION_TYPE_CONFIG.EXPENSE;
};
