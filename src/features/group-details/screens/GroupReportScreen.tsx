import { EmptyState } from '@/components/feedback/EmptyState';
import React, { useCallback, useMemo, useState } from 'react';
import { View, RefreshControl } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  getMonth,
  getYear,
  endOfMonth,
  format,
  isSameMonth,
  subMonths,
  startOfMonth,
} from 'date-fns';

import { useTheme } from '@/core/hooks/useTheme';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Header } from '@/components/ui/organisms/Header';
import { DatePickerModal } from '@/components/ui/organisms/DatePickerModal';

import { DateRangeOption, GroupCategoryItem } from '@/features/reports/types';
import AnalyticsFilterDropDown from '@/features/reports/components/AnalyticsFilterDropDown';

import { useAuthStore } from '@/core/store/auth.store';
import { getContactDisplayName } from '@/utils/contactHelper';
import {
  useGroupDetailsQuery,
  useGroupLedgerQuery,
} from '@/features/group-details/hooks/useGroupDetails';
import { useGroupReportQuery, useGroupCategoryBreakdownQuery } from '../hooks/useGroupReport';
import ReportSummaryCard from '@/features/reports/components/common/ReportSummaryCard';
import ReportChart from '@/features/reports/components/common/ReportChart';
import ReportSkeleton from '@/features/reports/components/common/ReportSkeleton';
import ReportCategoryBreakdownTab from '@/features/reports/components/common/ReportCategoryBreakdownTab';
import { FilteredTransactionsModal } from '@/features/reports/components/common/FilteredTransactionsModal';
import { FilteredTransactionsFilterInput } from '@/features/reports/components/common/FilteredTransactionsContent';
import GroupReportMembersTab from '../components/report/GroupReportMembersTab';

// Shared Utilities & Hooks & Components from main reports feature
import { useReportTotals } from '@/features/reports/hooks/useReportTotals';
import {
  buildCategoryDrillDownQuery,
  buildMonthDrillDownQuery,
  buildStatDrillDownQuery,
  computeMomExpenseDelta,
  formatPeriodText,
  getReportDateBounds,
  ReportStatKey,
} from '@/features/reports/utils/reportHelpers';
import ReportTabBar, {
  ReportTabLabel,
  ReportTabItem,
} from '@/features/reports/components/ReportTabBar';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import ReportMonthNavigator from '@/features/reports/components/common/ReportMonthNavigator';

const GROUP_REPORT_TABS: readonly ReportTabItem[] = [
  { label: 'Overview', icon: 'bar-chart-outline' },
  { label: 'Breakdown', icon: 'pie-chart-outline' },
];

export const GroupReportScreen: React.FC = () => {
  const { isDark, colors } = useTheme();

  const { groupId, groupName } = useLocalSearchParams<{
    groupId: string;
    groupName?: string;
  }>();

  const myId = useAuthStore((s) => s.user?.id);
  const { data: groupDetails } = useGroupDetailsQuery(groupId);

  const [activeTab, setActiveTab] = useState<ReportTabLabel>('Overview');
  const [visitedTabs, setVisitedTabs] = useState<Record<string, boolean>>({
    Overview: true,
  });

  const handleTabPress = useCallback((tab: ReportTabLabel) => {
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  }, []);
  const [rangeOption, setRangeOption] = useState<DateRangeOption>(DateRangeOption.MONTH);

  // Custom range states
  const [startMonth, setStartMonth] = useState(getMonth(new Date()) + 1);
  const [startYear, setStartYear] = useState(getYear(new Date()));
  const [endMonth, setEndMonth] = useState(getMonth(new Date()) + 1);
  const [endYear, setEndYear] = useState(getYear(new Date()));
  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [activeDrillDown, setActiveDrillDown] = useState<FilteredTransactionsFilterInput | null>(
    null
  );

  const rangeParams = {
    groupId,
    rangeOption,
    startMonth,
    startYear,
    endMonth,
    endYear,
  };

  // API 1 — Monthly summary
  const {
    data: reportData,
    isLoading: isReportLoading,
    isError: isReportError,
    error: reportError,
    isRefetching: isReportRefetching,
    refetch: refetchReport,
  } = useGroupReportQuery(rangeParams);

  // API 2 — Category breakdown (fetch in parallel, always enabled)
  const {
    data: breakdownData,
    isLoading: isBreakdownLoading,
    isError: isBreakdownError,
    error: breakdownError,
    isRefetching: isBreakdownRefetching,
    refetch: refetchBreakdown,
  } = useGroupCategoryBreakdownQuery(rangeParams);

  const isRefetching = isReportRefetching || isBreakdownRefetching;
  const isLoading =
    (isReportLoading && !isReportRefetching) || (isBreakdownLoading && !isBreakdownRefetching);
  const hasReportError = isReportError || isBreakdownError;
  const reportLoadError = reportError || breakdownError;

  // Calculate totals using shared custom React Hook
  const totals = useReportTotals(reportData?.data);

  const totalOutflow = totals.expense + totals.investment + totals.loan;
  const memberCount = Math.max(
    reportData?.member_count ?? 1,
    groupDetails?.total_members ?? groupDetails?.members?.length ?? 1
  );

  const drillDownBounds = useMemo(
    () =>
      getReportDateBounds({
        rangeOption,
        startMonth,
        startYear,
        endMonth,
        endYear,
        data: reportData?.data,
      }),
    [rangeOption, startMonth, startYear, endMonth, endYear, reportData?.data]
  );

  // Period-scoped group ledger so Top Hero "Your Share" matches Members Tab "Total Share" 1:1
  const {
    data: periodLedgerData,
    isLoading: isPeriodLedgerLoading,
    refetch: refetchPeriodLedger,
  } = useGroupLedgerQuery(
    groupId,
    Boolean(groupId) && memberCount > 1,
    drillDownBounds
  );

  const handleRefresh = () => {
    refetchReport();
    refetchBreakdown();
    if (memberCount > 1) {
      void refetchPeriodLedger();
    }
  };

  const groupReportTabs = useMemo<readonly ReportTabItem[]>(() => {
    if (memberCount > 1) {
      return [...GROUP_REPORT_TABS, { label: 'Members', icon: 'people-outline' }];
    }
    return GROUP_REPORT_TABS;
  }, [memberCount]);

  // ── Derived: single-member groups own 100% of totalOutflow; multi-member uses period ledger share ──
  const yourShareTotal = useMemo(() => {
    if (memberCount === 1) {
      return totalOutflow > 0 ? totalOutflow : totals.income;
    }
    if (memberCount > 1) {
      if (periodLedgerData?.my_total_share !== undefined) {
        return periodLedgerData.my_total_share;
      }
      if (isPeriodLedgerLoading) {
        return 0;
      }
    }
    if (breakdownData?.data?.length) {
      return breakdownData.data.reduce((acc, c) => acc + c.your_share, 0);
    }
    return 0;
  }, [
    periodLedgerData?.my_total_share,
    isPeriodLedgerLoading,
    breakdownData,
    memberCount,
    totalOutflow,
    totals.income,
  ]);

  // Current Period Display Text using shared period text formatter helper
  const currentPeriodText = useMemo(() => {
    if (rangeOption === DateRangeOption.ALL_TIME) {
      return 'All Time';
    }
    if (rangeOption === DateRangeOption.MONTH) {
      const monthDate = new Date(startYear, startMonth - 1);
      return format(monthDate, 'MMMM yyyy');
    }
    return formatPeriodText(reportData?.data);
  }, [rangeOption, startYear, startMonth, reportData]);

  const handleMonthChange = (start: Date, end: Date) => {
    setRangeOption(DateRangeOption.MONTH);
    setStartMonth(getMonth(start) + 1);
    setStartYear(getYear(start));
    setEndMonth(getMonth(end) + 1);
    setEndYear(getYear(end));
  };

  const handleSelectAllTime = () => {
    setRangeOption(DateRangeOption.ALL_TIME);
  };

  const handleApplyDatePicker = (
    range: { start: Date | null; end: Date | null },
    presetName?: string
  ) => {
    setShowDatePickerModal(false);
    if (presetName === 'All time') {
      setRangeOption(DateRangeOption.ALL_TIME);
    } else if (range.start && range.end) {
      if (isSameMonth(range.start, range.end)) {
        setRangeOption(DateRangeOption.MONTH);
        setStartMonth(getMonth(range.start) + 1);
        setStartYear(getYear(range.start));
        setEndMonth(getMonth(range.end) + 1);
        setEndYear(getYear(range.end));
      } else {
        setRangeOption(DateRangeOption.CUSTOM);
        setStartMonth(getMonth(range.start) + 1);
        setStartYear(getYear(range.start));
        setEndMonth(getMonth(range.end) + 1);
        setEndYear(getYear(range.end));
      }
    }
  };

  // Header Title calculation based on friend logic
  const resolvedGroupType = groupDetails?.group_type || reportData?.group_type || 'SHARED';
  const isFriendGroup = resolvedGroupType === 'FRIEND';
  const otherMember = groupDetails?.members?.find((m) => m.user_id !== myId);
  const friendPhone =
    groupDetails?.display_subtitle || groupDetails?.friend_phone || otherMember?.phone_number;
  const rawFriendTitle =
    groupDetails?.display_title ||
    otherMember?.name ||
    groupName ||
    reportData?.group_name ||
    groupDetails?.name;

  const screenTitle = isFriendGroup ? 'Friend Insights' : 'Group Insights';
  const screenSubtitle = isFriendGroup
    ? rawFriendTitle || friendPhone
      ? getContactDisplayName(friendPhone, rawFriendTitle)
      : undefined
    : groupDetails?.display_title ||
      groupDetails?.name ||
      reportData?.group_name ||
      groupName ||
      undefined;

  const reportCurrency = groupDetails?.currency;

  const { deltaPct: momExpenseDeltaPct, comparedMonthLabel: momPeriodLabel } = useMemo(
    () => computeMomExpenseDelta(reportData?.data),
    [reportData?.data]
  );

  const openFilteredTransactions = useCallback((query: FilteredTransactionsFilterInput) => {
    setActiveDrillDown(query);
  }, []);

  const handleStatPress = useCallback(
    (statKey: ReportStatKey, amount: number) => {
      openFilteredTransactions(
        buildStatDrillDownQuery(statKey, amount, {
          groupId,
          groupName: screenSubtitle || screenTitle,
          startDate: drillDownBounds.startDate,
          endDate: drillDownBounds.endDate,
          periodLabel: currentPeriodText,
        })
      );
    },
    [
      openFilteredTransactions,
      groupId,
      screenSubtitle,
      screenTitle,
      drillDownBounds,
      currentPeriodText,
    ]
  );

  const handlePrimaryMetricPress = useCallback(() => {
    const isIncomeFallback = memberCount === 1 && totalOutflow === 0 && totals.income > 0;
    openFilteredTransactions({
      title: memberCount > 1 ? 'Your Share' : 'Group Transactions',
      groupId,
      groupName: screenSubtitle || screenTitle,
      transactionType: isIncomeFallback ? 'INCOME' : 'ALL',
      flowType: isIncomeFallback ? undefined : 'SPEND',
      expectedTotal: String(yourShareTotal),
      startDate: drillDownBounds.startDate,
      endDate: drillDownBounds.endDate,
      periodLabel: currentPeriodText,
    });
  }, [
    openFilteredTransactions,
    memberCount,
    totalOutflow,
    totals.income,
    groupId,
    screenSubtitle,
    screenTitle,
    yourShareTotal,
    drillDownBounds,
    currentPeriodText,
  ]);

  const handleSelectMonthStat = useCallback(
    (
      month: number,
      year: number,
      statType: 'ALL' | 'EXPENSE' | 'INCOME' | 'INVESTMENT',
      amount?: number
    ) => {
      openFilteredTransactions(
        buildMonthDrillDownQuery(month, year, statType, amount, {
          groupId,
          groupName: screenSubtitle || screenTitle,
        })
      );
    },
    [openFilteredTransactions, groupId, screenSubtitle, screenTitle]
  );

  const handleSelectCategory = useCallback(
    (category: GroupCategoryItem) => {
      openFilteredTransactions(
        buildCategoryDrillDownQuery(category, {
          groupId,
          groupName: screenSubtitle || screenTitle,
          startDate: drillDownBounds.startDate,
          endDate: drillDownBounds.endDate,
          periodLabel: currentPeriodText,
          showYourShare: memberCount > 1,
        })
      );
    },
    [
      openFilteredTransactions,
      groupId,
      screenSubtitle,
      screenTitle,
      drillDownBounds,
      currentPeriodText,
      memberCount,
    ]
  );

  const handleCategoryTotalPress = useCallback(() => {
    openFilteredTransactions(
      buildStatDrillDownQuery('EXPENSE', totals.expense, {
        groupId,
        groupName: screenSubtitle || screenTitle,
        startDate: drillDownBounds.startDate,
        endDate: drillDownBounds.endDate,
        periodLabel: currentPeriodText,
      })
    );
  }, [
    openFilteredTransactions,
    totals.expense,
    groupId,
    screenSubtitle,
    screenTitle,
    drillDownBounds,
    currentPeriodText,
  ]);

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title={screenTitle}
        subtitle={screenSubtitle || undefined}
        showBackButton
        rightActions={
          <AnalyticsFilterDropDown
            rangeOption={rangeOption}
            customRange={
              rangeOption === DateRangeOption.CUSTOM
                ? {
                    start: new Date(startYear, startMonth - 1, 1),
                    end: endOfMonth(new Date(endYear, endMonth - 1, 1)),
                  }
                : undefined
            }
            onRangeChange={(option, customRange) => {
              setRangeOption(option);
              if (option === DateRangeOption.CUSTOM && customRange) {
                setStartMonth(getMonth(customRange.start) + 1);
                setStartYear(getYear(customRange.start));
                setEndMonth(getMonth(customRange.end) + 1);
                setEndYear(getYear(customRange.end));
              }
            }}
            iconOnly={true}
          />
        }
        className="bg-background border-0"
      />
      <ReportMonthNavigator
        currentDate={new Date(startYear, startMonth - 1)}
        rangeOption={rangeOption}
        periodText={currentPeriodText}
        onMonthChange={handleMonthChange}
        onSelectAllTime={handleSelectAllTime}
        onOpenDatePicker={() => setShowDatePickerModal(true)}
      />

      <ScrollContainer
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor={isDark ? colors.white : colors.primary}
          />
        }
        horizontalPadding={0}>
        {!hasReportError && (
          <ReportSummaryCard
            totalExpense={totals.expense}
            totalIncome={totals.income}
            totalInvestment={totals.investment}
            totalLoan={totals.loan}
            totalPaid={totals.settledPaid}
            totalReceived={totals.settledReceived}
            primaryMetricLabel={
              memberCount > 1
                ? 'Your Share'
                : totalOutflow > 0
                  ? 'Total Outflow'
                  : 'Total Income'
            }
            primaryMetricValue={yourShareTotal}
            currentPeriodText={currentPeriodText}
            momExpenseDeltaPct={momExpenseDeltaPct}
            momPeriodLabel={momPeriodLabel}
            isLoading={
              isLoading || (memberCount > 1 && isPeriodLedgerLoading && periodLedgerData === undefined)
            }
            onStatPress={handleStatPress}
            onPrimaryMetricPress={handlePrimaryMetricPress}
          />
        )}

        {hasReportError ? (
          <AppContainer>
            <EmptyState
              type="error"
              title="Unable to load report"
              description={
                reportLoadError?.message || 'Financial data is unavailable. Please try again.'
              }
              actionLabel="Try Again"
              onAction={handleRefresh}
              loading={isRefetching}
            />
          </AppContainer>
        ) : isLoading ? (
          <AppContainer>
            <ReportSkeleton />
          </AppContainer>
        ) : (
          <AppContainer>
            {/* Tab bar */}
            <ReportTabBar
              activeTab={activeTab}
              onTabPress={handleTabPress}
              tabs={groupReportTabs}
            />

            {/* Overview tab (lazy-mounted & kept warm on first visit) */}
            {visitedTabs['Overview'] && (
              <View
                style={{ display: activeTab === 'Overview' ? 'flex' : 'none' }}
                className="pb-4">
                <ReportChart
                  data={reportData?.data || []}
                  onSelectMonthStat={handleSelectMonthStat}
                />
              </View>
            )}

            {/* Breakdown tab (lazy-mounted & kept warm on first visit) */}
            {visitedTabs['Breakdown'] && (
              <View style={{ display: activeTab === 'Breakdown' ? 'flex' : 'none' }}>
                <ReportCategoryBreakdownTab
                  data={breakdownData?.data || []}
                  totalOutflow={totalOutflow}
                  showYourShare={memberCount > 1}
                  onSelectCategory={handleSelectCategory}
                  onTotalPress={handleCategoryTotalPress}
                />
              </View>
            )}

            {/* Members tab (lazy-mounted & kept warm on first visit) */}
            {memberCount > 1 && visitedTabs['Members'] && (
              <View style={{ display: activeTab === 'Members' ? 'flex' : 'none' }}>
                <GroupReportMembersTab
                  groupId={groupId}
                  currency={reportCurrency}
                  myUserId={myId}
                  enabled={Boolean(visitedTabs['Members'])}
                  startDate={drillDownBounds.startDate}
                  endDate={drillDownBounds.endDate}
                  periodLabel={currentPeriodText}
                />
              </View>
            )}
          </AppContainer>
        )}
      </ScrollContainer>

      {/* Drill-Down Modal matching DatePickerModal pageSheet UI */}
      <FilteredTransactionsModal
        filters={activeDrillDown}
        onClose={() => setActiveDrillDown(null)}
      />

      {/* Date Picker Modal for quick date/range jump */}
      <DatePickerModal
        visible={showDatePickerModal}
        onClose={() => setShowDatePickerModal(false)}
        mode="range"
        initialPreset={rangeOption === DateRangeOption.ALL_TIME ? 'All time' : undefined}
        initialDate={new Date(startYear, startMonth - 1, 1)}
        maxDate={new Date()}
        minDate={startOfMonth(subMonths(new Date(), 6))}
        onApplyRange={handleApplyDatePicker}
      />
    </ScreenContainer>
  );
};
