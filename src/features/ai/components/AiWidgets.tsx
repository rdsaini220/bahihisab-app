import React, { memo } from 'react';
import { View, ScrollView, useWindowDimensions, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-gifted-charts';
import { useRouter } from 'expo-router';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { getLedgerLabel } from '@/core/constants/ledgerConfig';
import { routes } from '@/core/navigation/routes';

// ─── Table Widget ─────────────────────────────────────────────
interface DataTableWidgetProps {
  data: {
    columns: string[];
    rows: (Record<string, any> | any[])[];
  };
}

export const DataTableWidget = memo(({ data }: DataTableWidgetProps) => {
  if (!data || !data.columns || !data.rows) return null;

  const totalCols = data.columns.length;

  const getColFlex = (colName: string) => {
    if (totalCols <= 2) return 'flex-1';
    const lower = (colName || '').toLowerCase();
    if (lower.includes('title') || lower.includes('name') || lower.includes('item') || lower.includes('description')) {
      return 'flex-[2]';
    }
    if (lower.includes('amount') || lower.includes('price') || lower.includes('₹')) {
      return 'flex-[1.3]';
    }
    return 'flex-1';
  };

  const renderCellContent = (val: any, colName: string, cellIdx: number) => {
    const str = String(val ?? '');
    const lowerCol = (colName || '').toLowerCase();

    // 1. Transaction Type / Status Badge
    if (
      str === 'SETTLEMENT' ||
      str === 'EXPENSE' ||
      str === 'INCOME' ||
      str === 'INVESTMENT' ||
      lowerCol.includes('type')
    ) {
      let badgeBg = 'bg-primary/10 border-primary/20 text-primary';
      if (str === 'SETTLEMENT') badgeBg = 'bg-blue-500/10 border-blue-500/20 text-blue-600';
      if (str === 'EXPENSE') badgeBg = 'bg-rose-500/10 border-rose-500/20 text-rose-600';
      if (str === 'INCOME') badgeBg = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600';

      const formattedLabel = str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

      return (
        <View className={`px-2 py-0.5 rounded-full border self-start ${badgeBg}`}>
          <Text className="text-[9px] font-black uppercase tracking-wider">
            {formattedLabel}
          </Text>
        </View>
      );
    }

    // 2. Amount column or numeric value
    if (typeof val === 'number' || lowerCol.includes('amount') || lowerCol.includes('₹') || lowerCol.includes('price')) {
      const num = typeof val === 'number' ? val : parseFloat(str.replace(/[^0-9.-]+/g, ''));
      if (!isNaN(num)) {
        return (
          <Text variant="default" size="p2" className="font-black text-foreground">
            ₹{num.toLocaleString('en-IN')}
          </Text>
        );
      }
    }

    // 3. Date column (YYYY-MM-DD or date string)
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      const dateObj = new Date(str);
      if (!isNaN(dateObj.getTime())) {
        const dayMonth = dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const yearShort = dateObj.toLocaleDateString('en-IN', { year: '2-digit' });
        const formatted = `${dayMonth} '${yearShort}`;
        return (
          <Text variant="muted" size="l2" className="font-bold text-foreground/80">
            {formatted}
          </Text>
        );
      }
    }

    // 4. Regular Text (Title / Description / Default)
    return (
      <Text
        numberOfLines={1}
        variant="default"
        size="p2"
        className={cellIdx === 0 ? 'font-black text-foreground' : 'font-medium text-foreground/80'}
      >
        {str}
      </Text>
    );
  };

  const minTableWidth = Math.max(380, totalCols * 115);

  return (
    <View
      className="w-full bg-card border border-border/60 rounded-xl mt-3 overflow-hidden"
      style={{ borderBottomLeftRadius: 4 }}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false}>
        <View style={{ minWidth: minTableWidth }}>
          {/* Header */}
          <View className="bg-muted/40 px-3.5 py-2.5 border-b border-border/50 flex-row items-center">
            {data.columns.map((col, idx) => (
              <Text
                key={idx}
                numberOfLines={1}
                variant="muted"
                size="l2"
                className={`${getColFlex(col)} font-extrabold uppercase tracking-wider text-[10px] text-muted-foreground`}
              >
                {col}
              </Text>
            ))}
          </View>

          {/* Rows */}
          {data.rows.map((row, rowIdx) => {
            const cells = Array.isArray(row) ? row : Object.values(row);
            return (
              <View
                key={rowIdx}
                className={`px-3.5 py-3 flex-row items-center border-b border-border/30 last:border-0 ${rowIdx % 2 !== 0 ? 'bg-muted/20' : 'bg-card'}`}
              >
                {cells.map((cell, cellIdx) => {
                  const colName = data.columns[cellIdx] || '';
                  return (
                    <View key={cellIdx} className={`${getColFlex(colName)} justify-center pr-2`}>
                      {renderCellContent(cell, colName, cellIdx)}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
});

// ─── Financial Monthly / Friend Summary Card ───────────────────
interface SummaryCardWidgetProps {
  data: {
    income?: number;
    expense?: number;
    savings?: number;
    investment?: number;
    outflow?: number;
    tip?: string;
    month_label?: string;
    year?: number;
    friend_name?: string;
    overall_net_balance?: number;
    net_status?: string;
    breakdown?: {
      group_name: string;
      type: string;
      amount: number;
    }[];
    group_name?: string;
    group_id?: string;
    group_type?: string;
    member_count?: number;
    total_group_spend?: number;
    total_group_income?: number;
    total_group_investment?: number;
    my_share?: number;
    recent_transactions?: {
      title: string;
      amount: number;
    }[];
  };
  onActionPress?: (action: string) => void;
}

export const SummaryCardWidget = memo(({ data, onActionPress }: SummaryCardWidgetProps) => {
  const router = useRouter();

  if (!data) return null;

  const isFinancialSummary =
    data.income !== undefined ||
    data.expense !== undefined ||
    data.savings !== undefined;

  const isFriendSummary = data.friend_name && data.overall_net_balance !== undefined;

  // ── Case 1: Monthly Financial Summary (2x2 Grid + Tip + Action Buttons) ──
  if (isFinancialSummary) {
    const income = data.income ?? 0;
    const expense = data.expense ?? 0;
    const investment = data.investment ?? 0;
    const savings: number = data.savings ?? (income - expense - investment);

    const tipText =
      data.tip ||
      (income === 0 && expense === 0 && investment === 0
        ? 'Is month me abhi tak koi transaction record nahi hua hai.'
        : savings > 0
        ? `Great! Aapka income, expense aur nivesh se zyada hai. Aap ₹${Math.floor(savings * 0.3).toLocaleString('en-IN')} aur invest kar sakte hain.`
        : 'Notice: Aapka kharcha aur nivesh income ke kareeb pahunch raha hai. Budget control rakhein.');

    return (
      <View
        className="w-full bg-card border border-border/70 rounded-xl mt-2 p-3.5"
        style={{ borderBottomLeftRadius: 4, gap: 10 }}
      >
        {/* Header Title with Bar Chart Icon */}
        <View className="flex-row items-center">
          <View className="w-6 h-6 rounded-lg bg-primary/10 items-center justify-center mr-2">
            <Ionicons name="stats-chart" size={13} color="#00AF66" />
          </View>
          <Text variant="default" size="p2" className="font-extrabold flex-1" numberOfLines={1}>
            Yeh raha {data.month_label ?? 'is month'} {data.year ?? ''} ka summary:
          </Text>
        </View>

        {/* 2x2 Grid of Cards (Explicit 10px Gap, Standard Text Sizes, Loan & EMI) */}
        <View style={{ gap: 10 }}>
          {/* Row 1: Total Income & Total Expense */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {/* 1. Total Income */}
            <View className="flex-1 bg-muted/40 border border-border/60 rounded-xl p-2.5">
              <View className="flex-row items-center justify-between mb-1">
                <Text variant="muted" size="l1" className="font-semibold" numberOfLines={1}>
                  Total Income
                </Text>
                <View className="w-5 h-5 rounded-full bg-[#00AF66]/15 items-center justify-center">
                  <Ionicons name="arrow-up" size={11} color="#00AF66" />
                </View>
              </View>
              <Text variant="default" size="p2" className="font-extrabold" numberOfLines={1}>
                ₹{income.toLocaleString('en-IN')}
              </Text>
            </View>

            {/* 2. Total Expense */}
            <View className="flex-1 bg-muted/40 border border-border/60 rounded-xl p-2.5">
              <View className="flex-row items-center justify-between mb-1">
                <Text variant="muted" size="l1" className="font-semibold" numberOfLines={1}>
                  Total Expense
                </Text>
                <View className="w-5 h-5 rounded-full bg-[#F75555]/15 items-center justify-center">
                  <Ionicons name="arrow-down" size={11} color="#F75555" />
                </View>
              </View>
              <Text variant="default" size="p2" className="font-extrabold" numberOfLines={1}>
                ₹{expense.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          {/* Row 2: Total Investment & Loan & EMI */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {/* 3. Total Investment */}
            <View className="flex-1 bg-muted/40 border border-border/60 rounded-xl p-2.5">
              <View className="flex-row items-center justify-between mb-1">
                <Text variant="muted" size="l1" className="font-semibold" numberOfLines={1}>
                  Investment
                </Text>
                <View className="w-5 h-5 rounded-full bg-[#1A96F0]/15 items-center justify-center">
                  <Ionicons name="bar-chart" size={11} color="#1A96F0" />
                </View>
              </View>
              <Text variant="default" size="p2" className="font-extrabold" numberOfLines={1}>
                ₹{investment.toLocaleString('en-IN')}
              </Text>
            </View>

            {/* 4. Total Savings */}
            <View className="flex-1 bg-muted/40 border border-border/60 rounded-xl p-2.5">
              <View className="flex-row items-center justify-between mb-1">
                <Text variant="muted" size="l1" className="font-semibold" numberOfLines={1}>
                  Total Savings
                </Text>
                <View className="w-5 h-5 rounded-full bg-[#00AF66]/15 items-center justify-center">
                  <Ionicons name="wallet" size={11} color="#00AF66" />
                </View>
              </View>
              <Text variant="default" size="p2" className="font-extrabold" numberOfLines={1}>
                ₹{savings.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>
        </View>

        {/* Insight / Tip Card */}
        <View
          className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 flex-row items-start"
          style={{ gap: 8 }}
        >
          <Ionicons name="bulb-outline" size={15} color="#FF981F" />
          <Text variant="default" size="l1" className="flex-1 font-medium leading-relaxed">
            {tipText}
          </Text>
        </View>

        {/* Action Buttons Row */}
        <View style={{ flexDirection: 'row', gap: 10, paddingTop: 2 }}>
          <Pressable
            onPress={() => router.push(routes.tabs.reports as any)}
            className="flex-1 bg-card border border-border/80 rounded-xl py-2 px-2.5 flex-row items-center justify-center active:opacity-70"
          >
            <Ionicons name="bar-chart-outline" size={14} color="#00AF66" />
            <Text variant="default" size="l1" className="font-bold ml-1.5" numberOfLines={1}>
              View Detailed Report
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onActionPress?.('Next month ka budget suggest karo')}
            className="flex-1 bg-card border border-border/80 rounded-xl py-2 px-2.5 flex-row items-center justify-center active:opacity-70"
          >
            <Ionicons name="locate-outline" size={14} color="#1A96F0" />
            <Text variant="default" size="l1" className="font-bold ml-1.5" numberOfLines={1}>
              Set Budget
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ── Case 2: Friend Balance Summary ──
  if (isFriendSummary) {
    const isGet = data.net_status === 'YOU_GET';
    const netAmount = isGet ? Math.abs(data.overall_net_balance ?? 0) : -Math.abs(data.overall_net_balance ?? 0);
    const ledgerInfo = getLedgerLabel('FRIEND', netAmount);

    return (
      <View
        className="w-full bg-card border border-border/70 rounded-xl mt-2.5 p-3.5 gap-3"
        style={{ borderBottomLeftRadius: 4 }}
      >
        <View className="flex-row justify-between items-center">
          <View className="flex-1 mr-2">
            <Text variant="muted" size="l2" className="font-bold uppercase tracking-wider text-[10px]">
              Friend Balance
            </Text>
            <Text variant="default" size="h4" className="font-bold shrink">
              {data.friend_name}
            </Text>
          </View>
          <View className="bg-muted w-9 h-9 rounded-xl items-center justify-center border border-border shrink-0">
            <Ionicons name="people-outline" size={18} className="text-foreground" />
          </View>
        </View>

        <View className="gap-1">
          <Text variant="muted" size="l2" className="font-bold uppercase tracking-wider text-[10px]">
            Overall Net
          </Text>
          <View className="flex-row items-baseline gap-2">
            <Text variant="default" className={`font-black text-2xl mr-1 ${ledgerInfo.colorClass}`}>
              ₹{Math.abs(data.overall_net_balance ?? 0).toLocaleString('en-IN')}
            </Text>
            <View className={`px-2 py-0.5 rounded-full border ${isGet ? 'bg-income-soft border-income/20' : 'bg-expense-soft border-expense/20'}`}>
              <Text className={`text-[10px] font-black ${ledgerInfo.colorClass}`}>
                {ledgerInfo.text}
              </Text>
            </View>
          </View>
        </View>

        {data.breakdown && data.breakdown.length > 0 && (
          <View className="bg-muted/40 rounded-xl p-3 border border-border">
            <Text variant="muted" size="l2" className="font-bold uppercase tracking-wider text-[10px] mb-2">
              Breakdown by Places
            </Text>
            <View className="gap-2.5">
              {data.breakdown.map((item, idx) => {
                const itemIsGet = item.type === 'You get' || item.type.toLowerCase().includes('you get');
                const itemLedgerInfo = getLedgerLabel('SHARED', itemIsGet ? item.amount : -item.amount);

                return (
                  <View key={idx} className="flex-row justify-between items-center gap-2">
                    <View className="flex-1">
                      <Text variant="default" size="p2" className="font-semibold" numberOfLines={1}>
                        {item.group_name}
                      </Text>
                      <Text variant="default" size="l2" className={`font-bold uppercase text-[9px] ${itemLedgerInfo.colorClass}`}>
                        {itemLedgerInfo.text}
                      </Text>
                    </View>
                    <Text variant="default" size="p1" className="font-black ml-2">
                      ₹{item.amount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </View>
    );
  }

  // ── Case 3: Group Summary Fallback ──
  const isMultiMember = (data.member_count ?? 1) > 1;
  const totalSpend = data.total_group_spend ?? 0;
  const totalIncome = data.total_group_income ?? 0;
  const totalInvestment = data.total_group_investment ?? 0;
  const myShare = data.my_share;

  let primaryLabel = 'TOTAL SPENDING';
  let primaryAmount = totalSpend;
  if (totalSpend > 0 || (totalIncome === 0 && totalInvestment === 0)) {
    primaryLabel = 'TOTAL SPENDING';
    primaryAmount = totalSpend;
  } else if (totalInvestment > 0) {
    primaryLabel = 'TOTAL INVESTED';
    primaryAmount = totalInvestment;
  } else if (totalIncome > 0) {
    primaryLabel = 'TOTAL INCOME';
    primaryAmount = totalIncome;
  }

  const hasMultipleMetrics =
    Number(totalSpend > 0) + Number(totalIncome > 0) + Number(totalInvestment > 0) > 1;

  const handleOpenGroup = () => {
    if (data.group_id) {
      router.push(routes.group.detail(data.group_id));
    } else {
      router.push(routes.tabs.groups);
    }
  };

  return (
    <View
      className="w-full bg-card border border-border/70 rounded-xl mt-2.5 p-3.5 gap-3"
      style={{ borderBottomLeftRadius: 4 }}
    >
      {/* Header with Group Name and Type */}
      <View className="flex-row items-center justify-between">
        <View className="flex-1 mr-2">
          <View className="flex-row items-center gap-1.5 mb-0.5">
            <View className="w-2 h-2 rounded-full bg-primary" />
            <Text variant="muted" size="l2" className="font-extrabold uppercase tracking-wider text-[10px]">
              {data.group_type ? `${data.group_type} OVERVIEW` : 'GROUP OVERVIEW'}
            </Text>
          </View>
          <Text variant="default" size="p1" className="font-black text-foreground" numberOfLines={1}>
            {data.group_name || 'Group Summary'}
          </Text>
        </View>
        <Pressable
          onPress={handleOpenGroup}
          className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 flex-row items-center active:opacity-70"
        >
          <Text variant="primary" size="l2" className="font-bold mr-1">
            Open
          </Text>
          <Ionicons name="chevron-forward" size={12} color="#00AF66" />
        </Pressable>
      </View>

      {/* Main Amounts Row: Left = Primary (Total Spending), Right = Your Share (if multi-member) */}
      <View className="flex-row items-start justify-between pt-1">
        <View className="flex-1">
          <Text variant="muted" size="l2" className="font-extrabold uppercase tracking-wider text-[10px] text-muted-foreground mb-0.5">
            {primaryLabel}
          </Text>
          <Text variant="default" size="h3" className="font-black text-foreground">
            ₹{primaryAmount.toLocaleString('en-IN')}
          </Text>
        </View>

        {isMultiMember && myShare !== undefined && (
          <View className="items-end pl-2">
            <Text variant="muted" size="l2" className="font-extrabold uppercase tracking-wider text-[10px] text-muted-foreground mb-0.5">
              YOUR SHARE
            </Text>
            <Text variant="default" size="h3" className="font-black text-foreground">
              ₹{myShare.toLocaleString('en-IN')}
            </Text>
          </View>
        )}
      </View>

      {/* Multi-Metric Breakdown Strip: EXPENSE first, then INCOME, then INVESTMENT */}
      {hasMultipleMetrics && (
        <View className="flex-row items-center justify-around py-2 px-2 bg-muted/40 rounded-xl border border-border/50">
          <View className="items-center flex-1">
            <Text variant="muted" size="l2" className="font-extrabold text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">
              EXPENSE
            </Text>
            <Text variant="default" size="p2" className="font-black text-[#F75555]">
              ₹{totalSpend.toLocaleString('en-IN')}
            </Text>
          </View>
          <View className="w-[1px] h-6 bg-border/60" />
          <View className="items-center flex-1">
            <Text variant="muted" size="l2" className="font-extrabold text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">
              INCOME
            </Text>
            <Text variant="default" size="p2" className="font-black text-[#00AF66]">
              ₹{totalIncome.toLocaleString('en-IN')}
            </Text>
          </View>
          <View className="w-[1px] h-6 bg-border/60" />
          <View className="items-center flex-1">
            <Text variant="muted" size="l2" className="font-extrabold text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">
              INVESTMENT
            </Text>
            <Text variant="default" size="p2" className="font-black text-[#1A96F0]">
              ₹{totalInvestment.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>
      )}

      {/* Recent Activity */}
      {Array.isArray(data.recent_transactions) && data.recent_transactions.length > 0 && (
        <View className="bg-muted/40 rounded-xl p-3 border border-border/50">
          <Text variant="muted" size="l2" className="font-bold uppercase tracking-wider text-[10px] mb-2">
            Recent Activity
          </Text>
          <View className="gap-2">
            {data.recent_transactions.slice(0, 3).map((txn, idx) => (
              <View key={idx} className="flex-row justify-between items-center gap-2">
                <Text variant="default" size="p2" className="flex-1 font-medium text-foreground/80" numberOfLines={1}>
                  {txn.title}
                </Text>
                <Text variant="default" size="p2" className="font-bold ml-2">
                  ₹{txn.amount.toLocaleString('en-IN')}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
});

// ─── Group Created Widget (Right Screen Reference) ─────────────
export interface GroupCardWidgetProps {
  data: {
    group_id?: string;
    id?: string;
    name?: string;
    group_name?: string;
    type?: string;
    group_type?: string;
    members_count?: number;
    members?: any[];
  };
}

export const GroupCardWidget = memo(({ data }: GroupCardWidgetProps) => {
  const router = useRouter();
  if (!data) return null;

  const groupId = data.group_id || data.id;
  const groupName = data.name || data.group_name || 'New Group';
  const groupType = data.type || data.group_type || 'Expense Group';
  const memberCount = data.members_count || data.members?.length || 3;

  const handleOpenGroup = () => {
    if (groupId) {
      router.push(routes.group.detail(groupId));
    } else {
      router.push(routes.tabs.groups);
    }
  };

  return (
    <View
      className="w-full bg-card border border-border/70 rounded-xl mt-2 p-3.5 gap-3"
      style={{ borderBottomLeftRadius: 4 }}
    >
      {/* Header with Group Avatar */}
      <View className="flex-row items-center gap-3">
        <View className="w-10 h-10 rounded-xl bg-expense-soft items-center justify-center">
          <Ionicons name="people" size={20} color="#F75555" />
        </View>
        <View className="flex-1 ml-1">
          <Text variant="default" size="p1" className="font-black text-foreground">
            {groupName}
          </Text>
          <Text variant="muted" size="l1" className="font-medium mt-0.5">
            {groupType} • {memberCount} members
          </Text>
        </View>
      </View>

      {/* Open Group CTA Button */}
      <Pressable
        onPress={handleOpenGroup}
        className="w-full bg-card border border-border/80 rounded-xl py-2.5 items-center justify-center active:opacity-70"
      >
        <Text variant="primary" size="p2" className="font-bold">
          Open Group
        </Text>
      </Pressable>
    </View>
  );
});

// ─── Transaction Added Card Widget (Right Screen Reference) ─────
export interface TransactionCardWidgetProps {
  data: {
    id?: string;
    transaction_id?: string;
    title?: string;
    amount?: number;
    category?: string;
    date?: string;
    paid_by?: string;
  };
}

export const TransactionCardWidget = memo(({ data }: TransactionCardWidgetProps) => {
  const { colors } = useTheme();
  if (!data) return null;

  const title = data.title || 'Expense';
  const amount = data.amount || 0;
  const paidBy = data.paid_by || 'You';
  const dateStr = data.date || 'Today';

  return (
    <View
      className="w-full bg-card border border-border/70 rounded-xl mt-2 p-3.5"
      style={{ borderBottomLeftRadius: 4 }}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3 flex-1">
          <View className="w-10 h-10 rounded-xl bg-expense-soft items-center justify-center">
            <Ionicons name="bag-handle" size={20} color={colors.finance.expense} />
          </View>
          <View className="flex-1 ml-1">
            <Text variant="default" size="p1" className="font-black text-foreground" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="muted" size="l1" className="font-medium mt-0.5">
              Expense • {dateStr}
            </Text>
            <Text variant="muted" size="l1" className="font-medium">
              Paid by {paidBy}
            </Text>
          </View>
        </View>

        <Text variant="default" size="h4" className="font-black text-foreground ml-2">
          ₹{amount.toLocaleString('en-IN')}
        </Text>
      </View>
    </View>
  );
});

// ─── Bar Chart Widget ──────────────────────────────────────────
interface BarChartWidgetProps {
  data: {
    title?: string;
    labels: string[];
    datasets: {
      data: number[];
    }[];
  };
}

export const BarChartWidget = memo(({ data }: BarChartWidgetProps) => {
  const { width } = useWindowDimensions();
  const { isDark } = useTheme();
  if (!data || !data.labels || !data.datasets) return null;

  const chartData = data.labels.map((label, index) => ({
    label,
    value: data.datasets?.[0]?.data?.[index] || 0,
    frontColor: '#00AF66',
  }));

  const maxVal = Math.max(...(data.datasets?.[0]?.data || [1000]));
  const limitValue = maxVal > 0 ? maxVal * 1.3 : 1000;

  return (
    <View
      className="w-full bg-card border border-border/60 rounded-xl mt-2.5 p-4 overflow-hidden items-center"
      style={{ borderBottomLeftRadius: 4 }}
    >
      {data.title && (
        <Text variant="muted" size="l2" className="font-bold uppercase tracking-wider text-[10px] mb-3 self-start w-full" numberOfLines={1}>
          {data.title}
        </Text>
      )}
      <BarChart
        data={chartData}
        barWidth={24}
        spacing={16}
        roundedTop
        xAxisThickness={0}
        yAxisThickness={0}
        hideRules
        noOfSections={4}
        maxValue={limitValue}
        initialSpacing={10}
        frontColor="#00AF66"
        yAxisTextStyle={{ color: isDark ? '#9CA3AF' : '#6B7280', fontSize: 9, fontWeight: '600' }}
        xAxisLabelTextStyle={{ color: isDark ? '#9CA3AF' : '#4B5563', fontSize: 9, fontWeight: '700', textAlign: 'center' }}
        width={Math.max(1, width - 96)}
      />
    </View>
  );
});

// ─── Transaction Flow Widget ───────────────────────────────────
interface TransactionFlowWidgetProps {
  data: {
    transaction_id?: string;
    is_confirmed?: boolean;
    amount?: number;
    draft?: {
      amount: number;
      title?: string;
    };
    title?: string;
    group_name?: string;
    requires_more_info?: boolean;
    state?: string;
  };
}

export const TransactionFlowWidget = memo(({ data }: TransactionFlowWidgetProps) => {
  if (!data) return null;

  const isConfirmed = !!(data.transaction_id || data.is_confirmed);
  const amount = data.amount || data?.draft?.amount || 0;
  const title = data.title || data?.draft?.title;
  const groupName = data.group_name;
  const requiresMoreInfo = data.requires_more_info;
  const statusText = data.state || (isConfirmed ? 'Confirmed' : (requiresMoreInfo ? 'Needs Info' : 'Pending'));

  return (
    <View
      className="w-full bg-card border border-border/70 rounded-xl mt-2.5 p-4"
      style={{ borderBottomLeftRadius: 4 }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1 mr-2">
          <View className="bg-muted w-8 h-8 rounded-lg border border-border items-center justify-center mr-2 shrink-0">
            <Ionicons name="card-outline" size={16} className="text-foreground/80" />
          </View>
          <Text variant="default" size="p1" className="font-bold flex-1 shrink">
            {isConfirmed ? 'Transaction Added' : 'Transaction Draft'}
          </Text>
        </View>
        <View className="rounded-full px-2 py-0.5 border border-border bg-card shrink-0">
          <Text className={`text-[10px] font-bold ${isConfirmed ? 'text-emerald-600' : 'text-amber-600'}`}>
            {statusText}
          </Text>
        </View>
      </View>

      {/* Details */}
      {amount > 0 && (
        <View className="bg-muted/40 rounded-xl p-3 border border-border mb-3">
          <View className="gap-2">
            <View className="flex-row justify-between">
              <Text variant="muted" size="p2">Amount</Text>
              <Text variant="default" size="p2" className="font-bold">
                ₹{amount.toLocaleString('en-IN')}
              </Text>
            </View>
            {groupName && (
              <View className="flex-row justify-between items-start gap-2">
                <Text variant="muted" size="p2">Group</Text>
                <Text variant="default" size="p2" className="font-semibold flex-1 text-right">{groupName}</Text>
              </View>
            )}
            {title && (
              <View className="flex-row justify-between items-start gap-2">
                <Text variant="muted" size="p2">Title</Text>
                <Text variant="default" size="p2" className="font-semibold flex-1 text-right" numberOfLines={1}>{title}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Hint / Confirm button area */}
      {!isConfirmed && !requiresMoreInfo && (
        <View className="bg-muted rounded-xl py-2.5 items-center justify-center">
          <Text variant="muted" size="l1" className="font-bold uppercase tracking-wider">
            {"Reply \"Confirm\" to proceed"}
          </Text>
        </View>
      )}
    </View>
  );
});
