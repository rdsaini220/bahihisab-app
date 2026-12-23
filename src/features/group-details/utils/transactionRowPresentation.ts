import { TransactionItem } from '@/types/transactions';
import { getLedgerLabel } from '@/core/constants/ledgerConfig';
import { formatNumber } from '@/utils/formatNumber';
import { formatDateLabel, formatTimeLabel } from './formatDate';

export interface TransactionRowPresentation {
  amountColor: string;
  statusText: string;
  statusValue: string;
  statusColor: string;
  payerName: string;
  isSettlement: boolean;
  isFriendType: boolean;
  actionLabel: string;
  dateLabel: string;
  timeLabel: string;
  amountLabel: string;
}

function buildGroupPresentation(item: TransactionItem, myId: string): TransactionRowPresentation {
  const myPaidObj = item.paid_by.find((p) => p.user_id === myId);
  const myPaidAmount = myPaidObj ? myPaidObj.amount : 0;

  // Split details for the current user
  const mySplit = item.split_details.find((s) => s.user_id === myId);
  const myOwedAmount = mySplit ? mySplit.owed_amount : 0;

  const isIncome = item.transaction_type === 'INCOME';
  const isSettlement = item.transaction_type === 'SETTLEMENT';

  let myNetAmount = 0;
  if (isSettlement) {
    myNetAmount = myPaidAmount > 0 ? -item.amount : item.amount;
  } else {
    myNetAmount = myPaidAmount - myOwedAmount;
    if (isIncome) {
      myNetAmount = -myNetAmount;
    }
  }

  let statusText = '';
  let statusValue = '';
  let statusColor = 'text-muted-foreground';
  let amountColor = 'text-foreground';
  const currency = item.currency || '₹';

  if (myNetAmount !== 0) {
    const primaryPayer = item.paid_by[0];
    const ledgerInfo = getLedgerLabel(
      item.group_type,
      myNetAmount,
      isSettlement,
      primaryPayer?.name
    );
    statusText = ledgerInfo.text;
    statusValue = formatNumber(Math.abs(myNetAmount), { currency });
    statusColor = `${ledgerInfo.colorClass} font-black`;
    amountColor = ledgerInfo.colorClass;
  }

  if (item.transaction_type !== 'SETTLEMENT') {
    amountColor = 'text-foreground';

    const isSelfSolo =
      item.paid_by?.length === 1 &&
      item.paid_by[0]?.user_id === myId &&
      item.split_details?.length === 1 &&
      item.split_details[0]?.user_id === myId;

    if (isSelfSolo) {
      if (item.transaction_type === 'INCOME') {
        amountColor = 'text-income';
      } else if (item.transaction_type === 'EXPENSE') {
        amountColor = 'text-expense';
      }
    }
  }

  const isReceived = item.transaction_type === 'INCOME';
  const actionLabel = isReceived ? 'Received by' : 'Paid by';

  const totalPayers = item.paid_by.length;
  let payerName = '';
  if (totalPayers === 1) {
    const primaryPayer = item.paid_by[0];
    const amIPayer = primaryPayer?.user_id === myId;
    payerName = amIPayer ? 'You' : primaryPayer?.name || 'Someone';
  } else if (totalPayers === 2) {
    const p1 = item.paid_by[0];
    const p2 = item.paid_by[1];
    const p1Name = p1.user_id === myId ? 'You' : p1.name || 'Someone';
    const p2Name = p2.user_id === myId ? 'You' : p2.name || 'Someone';
    if (p2.user_id === myId) {
      payerName = `${p2Name} & ${p1Name}`;
    } else {
      payerName = `${p1Name} & ${p2Name}`;
    }
  } else {
    const myPaid = item.paid_by.find((p) => p.user_id === myId);
    if (myPaid) {
      payerName = `You & ${totalPayers - 1} others`;
    } else {
      const primaryPayer = item.paid_by[0];
      payerName = `${primaryPayer?.name || 'Someone'} & ${totalPayers - 1} others`;
    }
  }

  const timeLabel = formatTimeLabel(item.date);

  return {
    amountColor,
    statusText,
    statusValue,
    statusColor,
    payerName,
    isSettlement,
    isFriendType: item.group_type === 'FRIEND',
    actionLabel,
    dateLabel: formatDateLabel(item.date),
    timeLabel,
    amountLabel: formatNumber(item.amount, { currency }),
  };
}

function buildFriendPresentation(
  item: TransactionItem,
  myId: string,
  friendId: string
): TransactionRowPresentation {
  const currency = item.currency || '₹';
  const isFriendType = item.group_type === 'FRIEND';
  const myPaidObj = item.paid_by.find((p) => p.user_id === myId);
  const myPaidAmount = myPaidObj ? myPaidObj.amount : 0;
  const friendPaidObj = item.paid_by.find((p) => p.user_id === friendId);
  const friendPaidAmount = friendPaidObj ? friendPaidObj.amount : 0;

  // Split details for the current user and the friend
  const mySplit = item.split_details.find((s) => s.user_id === myId);
  const myOwedAmount = mySplit ? mySplit.owed_amount : 0;

  const friendSplit = item.split_details.find((s) => s.user_id === friendId);
  const friendOwedAmount = friendSplit ? friendSplit.owed_amount : 0;

  const isIncome = item.transaction_type === 'INCOME';
  const isSettlement = item.transaction_type === 'SETTLEMENT';

  // Formatting logic based on user rules
  let amountColor = 'text-foreground';
  let statusText = '';
  let statusValue = '';
  let statusColor = 'text-muted-foreground';

  if (isSettlement) {
    const amIPayer = myPaidAmount > 0;
    if (amIPayer) {
      statusText = 'you paid';
      statusColor = 'text-expense font-bold';
      amountColor = 'text-expense';
    } else {
      statusText = 'you received';
      statusColor = 'text-income font-bold';
      amountColor = 'text-income';
    }
    statusValue = formatNumber(item.amount, { currency });
  } else {
    // Proportional pairwise split calculation for EXPENSE, INVESTMENT, and INCOME
    const totalPaid = item.paid_by.reduce((sum, p) => sum + p.amount, 0) || item.amount;
    const friendShareCoveredByMe =
      totalPaid > 0 ? friendOwedAmount * (myPaidAmount / totalPaid) : 0;
    const myShareCoveredByFriend =
      totalPaid > 0 ? myOwedAmount * (friendPaidAmount / totalPaid) : 0;

    let netDelta = 0;
    if (isIncome) {
      // Income: receiver of income owes the other their split
      netDelta = myShareCoveredByFriend - friendShareCoveredByMe;
    } else {
      // Expense / Investment: payer is owed by the other
      netDelta = friendShareCoveredByMe - myShareCoveredByFriend;
    }

    if (netDelta > 0.01) {
      statusText = 'you get';
      statusValue = formatNumber(netDelta, { currency });
      statusColor = 'text-income font-bold';
    } else if (netDelta < -0.01) {
      statusText = 'you pay';
      statusValue = formatNumber(Math.abs(netDelta), { currency });
      statusColor = 'text-expense font-bold';
    } else {
      statusText = 'settled';
      statusValue = '';
      statusColor = 'text-muted-foreground font-semibold';
    }

    amountColor = 'text-foreground';
  }

  if (item.transaction_type !== 'SETTLEMENT') {
    amountColor = 'text-foreground';
  }

  const timeLabel = formatTimeLabel(item.date);

  const totalPayers = item.paid_by.length;
  let payerName = '';
  if (totalPayers === 1) {
    const primaryPayer = item.paid_by[0];
    const amIPayer = primaryPayer?.user_id === myId;
    payerName = amIPayer ? 'you' : primaryPayer?.name || 'friend';
  } else if (totalPayers === 2) {
    const p1 = item.paid_by[0];
    const p2 = item.paid_by[1];
    const p1Name = p1.user_id === myId ? 'you' : p1.name || 'friend';
    const p2Name = p2.user_id === myId ? 'you' : p2.name || 'friend';
    if (p2.user_id === myId) {
      payerName = `${p2Name} & ${p1Name}`;
    } else {
      payerName = `${p1Name} & ${p2Name}`;
    }
  } else {
    const myPaid = item.paid_by.find((p) => p.user_id === myId);
    if (myPaid) {
      payerName = `you & ${totalPayers - 1} others`;
    } else {
      const primaryPayer = item.paid_by[0];
      payerName = `${primaryPayer?.name || 'friend'} & ${totalPayers - 1} others`;
    }
  }

  return {
    amountColor,
    statusText,
    statusValue,
    statusColor,
    payerName,
    isSettlement,
    isFriendType,
    actionLabel: 'Paid by',
    dateLabel: formatDateLabel(item.date),
    timeLabel,
    amountLabel: formatNumber(item.amount, { currency }),
  };
}

// React Query supplies immutable item objects. Weak keys release entries when cached pages expire.
// Cache display strings separately from server data and invalidate Today/Yesterday labels each day.
const presentations = new WeakMap<
  TransactionItem,
  Map<string, { day: string; value: TransactionRowPresentation }>
>();

export function getTransactionRowPresentation(
  item: TransactionItem,
  myId: string,
  friendId?: string,
  dayOverride?: string
): TransactionRowPresentation {
  const context = friendId === undefined ? `g\0${myId}` : `f\0${myId}\0${friendId}`;
  const day = dayOverride ?? new Date().toDateString();
  let entries = presentations.get(item);
  const cached = entries?.get(context);
  if (cached?.day === day) return cached.value;
  const value =
    friendId === undefined
      ? buildGroupPresentation(item, myId)
      : buildFriendPresentation(item, myId, friendId);
  if (!entries) {
    entries = new Map();
    presentations.set(item, entries);
  }
  entries.set(context, { day, value });
  return value;
}
