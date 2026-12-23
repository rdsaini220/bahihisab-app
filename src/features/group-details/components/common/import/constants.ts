export interface ImportSource {
  id: 'bahipen_csv' | 'splitwise' | 'other';
  label: string;
  description: string;
  expectedColumnsHint: string;
  sampleFilePrefix: string;
  icon: 'people-outline' | 'grid-outline' | 'cloud-download-outline';
}

export const IMPORT_SOURCES: ImportSource[] = [
  {
    id: 'bahipen_csv',
    label: 'BahiPen Backup',
    description: 'Clean BahiPen CSV / Excel export with balances & notes',
    expectedColumnsHint:
      'Date, Title, Type, Category, Amount, Currency, Payment Method, Members...',
    sampleFilePrefix: 'bahipen_import_sample',
    icon: 'cloud-download-outline',
  },
  {
    id: 'splitwise',
    label: 'Splitwise',
    description: 'Splitwise CSV export with member split balances',
    expectedColumnsHint: 'Date, Description, Category, Cost, Currency, Members...',
    sampleFilePrefix: 'splitwise_import_sample',
    icon: 'people-outline',
  },
  {
    id: 'other',
    label: 'Other CSV / Excel',
    description: 'Any custom CSV or Excel sheet (.csv, .xlsx, .xls)',
    expectedColumnsHint: 'Date, Title, Category, Amount, Currency (+ optional Members, Notes)',
    sampleFilePrefix: 'custom_import_sample',
    icon: 'grid-outline',
  },
];

export const SYSTEM_COLUMNS = [
  'Date',
  'Description',
  'Title',
  'Narration',
  'Merchant',
  'Type',
  'Category',
  'Amount',
  'Cost',
  'Debit',
  'Currency',
  'Payment Method',
  'Notes',
  'Remarks',
  'Split Method',
  'BahiPen Ref',
  'Payers Data',
  'Splits Data',
  'Paid By',
  'Status',
];

export const SYSTEM_COLUMNS_LOWER = new Set(SYSTEM_COLUMNS.map((c) => c.toLowerCase()));

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildCsvRow(cells: string[]): string {
  return cells.map(escapeCsvCell).join(',');
}

export interface BuildSampleCsvOptions {
  sourceId: string;
  memberNames?: string[];
  currency?: string;
}

/**
 * Generates an immediately-importable Sample CSV tailored to the selected source,
 * the active group's currency, and the group's real member names.
 */
export function buildImportSampleCsv({
  sourceId,
  memberNames = [],
  currency = 'INR',
}: BuildSampleCsvOptions): string {
  const safeCurrency = (currency || 'INR').trim().toUpperCase() || 'INR';
  const uniqueMembers: string[] = [];
  const usedHeadersLower = new Set<string>(SYSTEM_COLUMNS_LOWER);

  for (const raw of memberNames) {
    const clean = (raw || '').trim();
    if (!clean) continue;

    let candidate = clean;
    if (usedHeadersLower.has(candidate.toLowerCase())) {
      candidate = `${clean} (Member)`;
      let counter = 2;
      while (usedHeadersLower.has(candidate.toLowerCase())) {
        candidate = `${clean} (Member ${counter})`;
        counter += 1;
      }
    }
    usedHeadersLower.add(candidate.toLowerCase());
    uniqueMembers.push(candidate);
  }

  const useMemberCols = uniqueMembers.length >= 2;
  const perShare = 150;
  const amountNum = useMemberCols ? perShare * uniqueMembers.length : 300;
  const amountStr = amountNum.toFixed(2);
  const netForMember = (idx: number, payerIdx: number): string => {
    const val = idx === payerIdx ? perShare * (uniqueMembers.length - 1) : -perShare;
    return val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2);
  };

  if (sourceId === 'splitwise') {
    const headers = [
      'Date',
      'Description',
      'Category',
      'Cost',
      'Currency',
      ...(useMemberCols ? uniqueMembers : []),
    ];
    const row1 = [
      '2026-12-10',
      'Team Lunch',
      'Food & Drink',
      amountStr,
      safeCurrency,
      ...(useMemberCols ? uniqueMembers.map((_, idx) => netForMember(idx, 0)) : []),
    ];
    const row2 = [
      '2026-12-11',
      'Cab Ride',
      'Travel',
      amountStr,
      safeCurrency,
      ...(useMemberCols ? uniqueMembers.map((_, idx) => netForMember(idx, 1)) : []),
    ];
    return [buildCsvRow(headers), buildCsvRow(row1), buildCsvRow(row2)].join('\n');
  }

  if (sourceId === 'other') {
    const headers = [
      'Date',
      'Title',
      'Type',
      'Category',
      'Amount',
      'Currency',
      ...(useMemberCols ? uniqueMembers : []),
      'Notes',
    ];
    const row1 = [
      '2026-12-10 13:30:00',
      'Team Lunch',
      'EXPENSE',
      'Food & Drink',
      amountStr,
      safeCurrency,
      ...(useMemberCols ? uniqueMembers.map((_, idx) => netForMember(idx, 0)) : []),
      'Lunch sample row',
    ];
    const row2 = [
      '2026-12-11 09:15:00',
      'Airport Cab',
      'EXPENSE',
      'Travel',
      amountStr,
      safeCurrency,
      ...(useMemberCols ? uniqueMembers.map((_, idx) => netForMember(idx, 1)) : []),
      'Travel sample row',
    ];
    return [buildCsvRow(headers), buildCsvRow(row1), buildCsvRow(row2)].join('\n');
  }

  // Default: bahipen_csv
  const headers = [
    'Date',
    'Title',
    'Type',
    'Category',
    'Amount',
    'Currency',
    'Payment Method',
    ...(useMemberCols ? uniqueMembers : []),
    'Notes',
  ];
  const row1 = [
    '2026-12-10 14:30:00',
    'Team Lunch',
    'EXPENSE',
    'Food & Drink',
    amountStr,
    safeCurrency,
    'UPI',
    ...(useMemberCols ? uniqueMembers.map((_, idx) => netForMember(idx, 0)) : []),
    'Group lunch sample',
  ];
  const row2 = [
    '2026-12-11 19:15:00',
    'Electricity Bill',
    'EXPENSE',
    'Utilities',
    amountStr,
    safeCurrency,
    'NET_BANKING',
    ...(useMemberCols ? uniqueMembers.map((_, idx) => netForMember(idx, 1)) : []),
    'Utility bill sample',
  ];
  return [buildCsvRow(headers), buildCsvRow(row1), buildCsvRow(row2)].join('\n');
}
