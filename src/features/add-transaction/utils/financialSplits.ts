import type {
  PaidByItem,
  PaidMethod,
  SplitDetailItem,
  SplitMethod,
  SplitParticipant,
} from '../types';

export const getCurrencyPrecision = (currency: string): number =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits ?? 2;
const memberId = (item: { user_id?: string; id?: string }): string =>
  String(item.user_id || item.id || '');
const minorUnits = (amount: number, factor: number): number => {
  const scaled = amount * factor;
  const rounded = Math.round(scaled);
  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    !Number.isSafeInteger(rounded) ||
    Math.abs(scaled - rounded) > 0.000001
  ) {
    throw new Error('Amounts must be finite, nonnegative and use the currency precision.');
  }
  return rounded;
};
/** Largest remainder allocation; member IDs make ties stable across reordering. */
const allocate = (total: number, ids: string[], weights: number[], factor: number): number[] => {
  const sum = weights.reduce((acc, value) => acc + value, 0);
  const raw = weights.map((weight) => total * (weight / sum));
  const units = raw.map(Math.floor);
  const remaining = total - units.reduce((acc, value) => acc + value, 0);
  const order = ids
    .map((id, index) => ({ id, index, fraction: raw[index] - units[index] }))
    .sort((a, b) => b.fraction - a.fraction || a.id.localeCompare(b.id));
  for (let i = 0; i < remaining; i += 1) units[order[i].index] += 1;
  return units.map((value) => value / factor);
};
interface FinancialSplitInput {
  amount: number;
  currency: string;
  participants: SplitParticipant[];
  currentUserId: string;
  paidBy: PaidByItem[];
  paidMethod: PaidMethod;
  splitDetails: SplitDetailItem[];
  splitMethod: SplitMethod;
  transactionType: string;
}
export function buildFinancialSplits(input: FinancialSplitInput) {
  const factor = 10 ** getCurrencyPrecision(input.currency);
  const total = minorUnits(input.amount, factor);
  if (total <= 0) throw new Error('Amount must be greater than zero.');
  const members = new Set(input.participants.map(memberId));
  if (!members.size || members.has('') || members.size !== input.participants.length) {
    throw new Error('Please wait for valid group members to load.');
  }
  // Find current user participant ID
  const youParticipant = input.participants.find(
    (p) => p.name === 'You' || p.id === input.currentUserId || p.user_id === input.currentUserId
  );
  const resolvedCurrentUserId = youParticipant ? memberId(youParticipant) : input.currentUserId;

  const resolveItemMemberId = (item: { user_id?: string; id?: string }): string => {
    const raw = memberId(item);
    if (raw === 'me' || (input.currentUserId && raw.toLowerCase() === input.currentUserId.toLowerCase())) {
      return resolvedCurrentUserId || raw;
    }
    return raw;
  };

  const validateIds = (items: { user_id?: string; id?: string }[]): string[] => {
    const ids = items.map(resolveItemMemberId);
    if (!ids.length || new Set(ids).size !== ids.length || ids.some((id) => !members.has(id))) {
      throw new Error('Select unique, valid group members.');
    }
    return ids;
  };
  const values = (
    ids: string[],
    amounts: number[],
    percentages: (number | null | undefined)[],
    method: PaidMethod
  ): number[] => {
    if (amounts.some((value) => !Number.isFinite(value) || value < 0)) {
      throw new Error('Member amounts must be finite and nonnegative.');
    }
    if (method === 'EQUAL')
      return allocate(
        total,
        ids,
        ids.map(() => 1),
        factor
      );
    if (method === 'PERCENTAGE') {
      const weights = percentages.map((value) => value ?? NaN);
      if (
        weights.some((value) => !Number.isFinite(value) || value < 0 || value > 100) ||
        Math.abs(weights.reduce((sum, value) => sum + value, 0) - 100) > 0.00000001
      ) {
        throw new Error('Percentages must be between 0 and 100 and total exactly 100%.');
      }
      return allocate(total, ids, weights, factor);
    }
    const units = amounts.map((value) => minorUnits(value, factor));
    if (units.reduce((sum, value) => sum + value, 0) !== total) {
      throw new Error(
        'Payer amounts and split shares must each match the transaction total exactly.'
      );
    }
    return units.map((value) => value / factor);
  };
  const rawPayerRows: PaidByItem[] =
    input.paidMethod === 'FULL' && !input.paidBy.length
      ? [{ user_id: resolvedCurrentUserId || input.currentUserId, amount: input.amount }]
      : !input.paidBy.length
        ? [{ user_id: resolvedCurrentUserId || input.currentUserId, amount: input.amount }]
        : input.paidBy;
  const payerRows = rawPayerRows.map((r) => ({
    ...r,
    user_id: resolveItemMemberId(r),
    id: resolveItemMemberId(r),
  }));
  if (
    payerRows.some((row) => !Number.isFinite(row.amount) || row.amount < 0) ||
    input.splitDetails.some((row) => !Number.isFinite(row.owed_amount) || row.owed_amount < 0)
  ) {
    throw new Error('Member amounts must be finite and nonnegative.');
  }
  const payerIds = validateIds(payerRows);
  if (input.paidMethod === 'FULL' && payerIds.length !== 1)
    throw new Error('Select exactly one full payer.');
  const payerAmounts =
    input.paidMethod === 'FULL'
      ? [input.amount]
      : values(
          payerIds,
          payerRows.map((p) => p.amount),
          payerRows.map((p) => p.percentage),
          input.paidMethod
        );
  const paid_by = payerIds.map((user_id, i) => ({ user_id, amount: payerAmounts[i] }));
  if (input.transactionType === 'SETTLEMENT') {
    // If splitDetails is empty but we have participants, auto-resolve the settlement recipient (the other participant)
    const effectiveSplitDetails =
      !input.splitDetails.length && input.participants.length >= 2
        ? (() => {
            const other = input.participants.find((p) => resolveItemMemberId(p) !== payerIds[0]);
            return other ? [{ user_id: memberId(other), id: memberId(other) }] : input.splitDetails;
          })()
        : input.splitDetails;

    const receiverIds = validateIds(effectiveSplitDetails);
    if (payerIds.length !== 1 || receiverIds.length !== 1 || payerIds[0] === receiverIds[0]) {
      throw new Error('Settlement requires one payer and one different recipient.');
    }
    return {
      paid_by,
      split_details: [
        {
          user_id: receiverIds[0],
          owed_amount: input.amount,
          split_method: 'EQUAL' as const,
          percentage: null,
        },
      ],
    };
  }
  const splitRows =
    input.splitMethod === 'EQUAL' && !input.splitDetails.length
      ? input.participants.map((p) => ({ user_id: memberId(p), owed_amount: 0, percentage: null }))
      : input.splitDetails;
  const splitIds = validateIds(splitRows);
  const splitAmounts = values(
    splitIds,
    splitRows.map((s) => s.owed_amount),
    splitRows.map((s) => s.percentage),
    input.splitMethod
  );
  return {
    paid_by,
    split_details: splitIds.map((user_id, i) => ({
      user_id,
      owed_amount: splitAmounts[i],
      split_method: input.splitMethod,
      percentage: input.splitMethod === 'PERCENTAGE' ? splitRows[i].percentage : null,
    })),
  };
}
