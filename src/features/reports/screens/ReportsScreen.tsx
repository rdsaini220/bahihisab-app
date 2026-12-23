import { EmptyState } from '@/components/feedback/EmptyState';
import React, { useMemo, useState, useCallback } from 'react';
import { View, RefreshControl } from 'react-native';
import {
  getMonth,
  getYear,
  endOfMonth,
  isSameMonth,
  format,
  subMonths,
  startOfMonth,
} from 'date-fns';
import { useTheme } from '@/core/hooks/useTheme';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { DatePickerModal } from '@/components/ui/organisms/DatePickerModal';

// Types & Components
import {
  AnalyticsResponse,
  DateRangeOption,
  GroupCategoryBreakdownResponse,
  GroupCategoryItem,
  FriendSettlementBreakdownResponse,
} from '../types';
import ReportSummaryCard from '../components/common/ReportSummaryCard';
import ReportChart from '../components/common/ReportChart';
import ReportCategoryBreakdownTab from '../components/common/ReportCategoryBreakdownTab';
import { FilteredTransactionsModal } from '../components/common/FilteredTransactionsModal';
import { FilteredTransactionsFilterInput } from '../components/common/FilteredTransactionsContent';
import { ReportFriendSettlementsTab } from '../components/common/ReportFriendSettlementsTab';
import AnalyticsFilterDropDown from '../components/AnalyticsFilterDropDown';
import ReportSkeleton from '../components/common/ReportSkeleton';

// Shared Utilities & Hooks & Components
import { useReportTotals } from '../hooks/useReportTotals';
import {
  buildCategoryDrillDownQuery,
  buildMonthDrillDownQuery,
  buildStatDrillDownQuery,
  computeMomExpenseDelta,
  formatPeriodText,
  getReportDateBounds,
  ReportStatKey,
} from '../utils/reportHelpers';
import ReportTabBar, { ReportTabLabel } from '../components/ReportTabBar';
import ReportMonthNavigator from '../components/common/ReportMonthNavigator';

export const ReportsScreen: React.FC = () => {
  const { isDark, colors } = useTheme();
  const [activeTab, setActiveTab] = useState<ReportTabLabel>('Overview');
  const [visitedTabs, setVisitedTabs] = useState<Record<string, boolean>>({
    Overview: true,
  });

  const handleTabPress = useCallback((tab: ReportTabLabel) => {
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  }, []);

  const [rangeOption, setRangeOption] = useState<DateRangeOption>(DateRangeOption.MONTH);

  // Custom date selection states (defaults to current month)
  const [startMonth, setStartMonth] = useState(getMonth(new Date()) + 1);
  const [startYear, setStartYear] = useState(getYear(new Date()));
  const [endMonth, setEndMonth] = useState(getMonth(new Date()) + 1);
  const [endYear, setEndYear] = useState(getYear(new Date()));

  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [activeDrillDown, setActiveDrillDown] = useState<FilteredTransactionsFilterInput | null>(
    null
  );

  // Unified query params for all 3 reporting endpoints
  const queryParams = useMemo(() => {
    if (rangeOption === DateRangeOption.ALL_TIME) {
      return { range_option: 'all_time' };
    }
    if (rangeOption === DateRangeOption.MONTH) {
      return {
        range_option: 'month',
        month: startMonth,
        year: startYear,
      };
    }
    if (rangeOption === DateRangeOption.CUSTOM) {
      return {
        range_option: 'custom',
        start_month: startMonth,
        start_year: startYear,
        end_month: endMonth,
        end_year: endYear,
      };
    }
    return { range_option: rangeOption };
  }, [rangeOption, startMonth, startYear, endMonth, endYear]);

  // API 1 — Monthly financial summary
  const {
    data: reportData,
    isLoading: isReportLoading,
    isError: isReportError,
    error: reportError,
    refetch: refetchReport,
    isRefetching: isReportRefetching,
  } = useAppQuery<AnalyticsResponse>({
    queryKey: [...queryKeys.analytics, rangeOption, startMonth, startYear, endMonth, endYear],
    endpoint: '/reports/analytics',
    policy: 'detail',
    apiOptions: {
      params: queryParams,
    },
  });

  // API 2 — Category breakdown
  const {
    data: breakdownData,
    isLoading: isBreakdownLoading,
    isError: isBreakdownError,
    error: breakdownError,
    refetch: refetchBreakdown,
    isRefetching: isBreakdownRefetching,
  } = useAppQuery<GroupCategoryBreakdownResponse>({
    queryKey: [
      ...queryKeys.analyticsCategoryBreakdown,
      rangeOption,
      startMonth,
      startYear,
      endMonth,
      endYear,
    ],
    endpoint: '/reports/analytics/category-breakdown',
    policy: 'detail',
    apiOptions: {
      params: queryParams,
    },
  });

  // API 3 — Friends settlement breakdown
  const {
    data: friendsBreakdownData,
    isLoading: isFriendsLoading,
    isError: isFriendsError,
    error: friendsError,
    refetch: refetchFriends,
    isRefetching: isFriendsRefetching,
  } = useAppQuery<FriendSettlementBreakdownResponse>({
    queryKey: [
      ...queryKeys.analyticsFriendsBreakdown,
      rangeOption,
      startMonth,
      startYear,
      endMonth,
      endYear,
    ],
    endpoint: '/reports/analytics/friends-breakdown',
    policy: 'detail',
    apiOptions: {
      params: {
        ...queryParams,
        settlement_type: 'ALL',
      },
    },
  });

  // Previous month snapshot for MoM spend comparison when viewing a single month
  const prevMonthDate = useMemo(
    () => subMonths(new Date(startYear, startMonth - 1, 1), 1),
    [startMonth, startYear]
  );
  const prevMonthNum = getMonth(prevMonthDate) + 1;
  const prevYearNum = getYear(prevMonthDate);

  const { data: prevMonthReportData } = useAppQuery<AnalyticsResponse>({
    queryKey: [...queryKeys.analytics, 'prev-month', prevMonthNum, prevYearNum],
    endpoint: '/reports/analytics',
    policy: 'detail',
    apiOptions: {
      params: {
        range_option: 'month',
        month: prevMonthNum,
        year: prevYearNum,
      },
    },
    queryOptions: {
      enabled: rangeOption === DateRangeOption.MONTH,
    },
  });

  const isRefetching = isReportRefetching || isBreakdownRefetching || isFriendsRefetching;
  const isLoading =
    (isReportLoading && !isReportRefetching) ||
    (isBreakdownLoading && !isBreakdownRefetching) ||
    (isFriendsLoading && !isFriendsRefetching);
  const hasReportError = isReportError || isBreakdownError || isFriendsError;
  const reportLoadError = reportError || breakdownError || friendsError;

  const handleRefresh = () => {
    refetchReport();
    refetchBreakdown();
    refetchFriends();
  };

  // Compute aggregated financial totals
  const totals = useReportTotals(reportData?.data);

  // Settlement totals from API 3
  const totalReceived = friendsBreakdownData?.total_received ?? 0;
  const totalPaid = friendsBreakdownData?.total_paid ?? 0;
  const netSettlementBalance = friendsBreakdownData?.net_balance ?? totalReceived - totalPaid;

  // Total Inflow = Total Income + Total Received
  const totalInflow = totals.income + totalReceived;

  // Total Outflow = Expense + Investment + Loan + Paid
  const totalOutflow = totals.expense + totals.investment + totals.loan + totalPaid;

  // Total Balance = Total Inflow - Total Outflow
  // Home page equivalent: (Income + Received) - (Expense + Investment + Loan + Paid)
  const totalBalance = totalInflow - totalOutflow;

  // MoM spend comparison + Net Retention % KPIs
  const { deltaPct: momExpenseDeltaPct, comparedMonthLabel: momPeriodLabel } = useMemo(
    () =>
      computeMomExpenseDelta(
        reportData?.data,
        rangeOption === DateRangeOption.MONTH ? prevMonthReportData?.data?.[0] : undefined
      ),
    [reportData?.data, prevMonthReportData?.data, rangeOption]
  );

  const savingsRatePct = useMemo(
    () => (totalInflow > 0 ? Math.round((totalBalance / totalInflow) * 100) : null),
    [totalInflow, totalBalance]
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

  // Current Period Display Text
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

  const openFilteredTransactions = useCallback((query: FilteredTransactionsFilterInput) => {
    setActiveDrillDown(query);
  }, []);

  const handleStatPress = useCallback(
    (statKey: ReportStatKey, amount: number) => {
      openFilteredTransactions(
        buildStatDrillDownQuery(statKey, amount, {
          startDate: drillDownBounds.startDate,
          endDate: drillDownBounds.endDate,
          periodLabel: currentPeriodText,
        })
      );
    },
    [openFilteredTransactions, drillDownBounds, currentPeriodText]
  );

  const handlePrimaryMetricPress = useCallback(() => {
    openFilteredTransactions({
      title: 'All Activity',
      transactionType: 'ALL',
      netBalanceAmount: String(totalBalance),
      startDate: drillDownBounds.startDate,
      endDate: drillDownBounds.endDate,
      periodLabel: currentPeriodText,
    });
  }, [openFilteredTransactions, totalBalance, drillDownBounds, currentPeriodText]);

  const handleSelectMonthStat = useCallback(
    (
      month: number,
      year: number,
      statType: 'ALL' | 'EXPENSE' | 'INCOME' | 'INVESTMENT',
      amount?: number
    ) => {
      openFilteredTransactions(buildMonthDrillDownQuery(month, year, statType, amount));
    },
    [openFilteredTransactions]
  );

  const handleSelectCategory = useCallback(
    (category: GroupCategoryItem) => {
      openFilteredTransactions(
        buildCategoryDrillDownQuery(category, {
          startDate: drillDownBounds.startDate,
          endDate: drillDownBounds.endDate,
          periodLabel: currentPeriodText,
          showYourShare: false,
        })
      );
    },
    [openFilteredTransactions, drillDownBounds, currentPeriodText]
  );

  const handleCategoryTotalPress = useCallback(() => {
    openFilteredTransactions(
      buildStatDrillDownQuery('EXPENSE', totals.expense, {
        startDate: drillDownBounds.startDate,
        endDate: drillDownBounds.endDate,
        periodLabel: currentPeriodText,
      })
    );
  }, [openFilteredTransactions, totals.expense, drillDownBounds, currentPeriodText]);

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

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="Insights"
        showBackButton={false}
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

      {/* Capsule Month & All-Time Navigator (matching Image 2) */}
      <ReportMonthNavigator
        currentDate={new Date(startYear, startMonth - 1)}
        rangeOption={rangeOption}
        periodText={currentPeriodText}
        onMonthChange={handleMonthChange}
        onSelectAllTime={handleSelectAllTime}
        onOpenDatePicker={() => setShowDatePickerModal(true)}
      />

      <ScrollContainer
        hasTabNavigation={true}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor={isDark ? colors.white : colors.primary}
          />
        }
        horizontalPadding={0}>
        {/* Top Summary Card with Total Balance, Inflow, Outflow & 6-Metric Breakdown */}
        {!hasReportError && (
          <ReportSummaryCard
            totalExpense={totals.expense}
            totalIncome={totals.income}
            totalInvestment={totals.investment}
            totalLoan={totals.loan}
            totalPaid={totalPaid}
            totalReceived={totalReceived}
            totalBalance={totalBalance}
            totalInflow={totalInflow}
            totalOutflow={totalOutflow}
            primaryMetricLabel="Net Balance"
            currentPeriodText={currentPeriodText}
            momExpenseDeltaPct={momExpenseDeltaPct}
            momPeriodLabel={momPeriodLabel}
            savingsRatePct={savingsRatePct}
            isLoading={isLoading}
            onStatPress={handleStatPress}
            onPrimaryMetricPress={handlePrimaryMetricPress}
            onInflowPress={() =>
              openFilteredTransactions({
                title: 'Total Inflow',
                transactionType: 'ALL',
                flowType: 'INFLOW',
                expectedTotal: String(totalInflow),
                startDate: drillDownBounds.startDate,
                endDate: drillDownBounds.endDate,
                periodLabel: currentPeriodText,
              })
            }
            onOutflowPress={() =>
              openFilteredTransactions({
                title: 'Total Outflow',
                transactionType: 'ALL',
                flowType: 'OUTFLOW',
                expectedTotal: String(totalOutflow),
                startDate: drillDownBounds.startDate,
                endDate: drillDownBounds.endDate,
                periodLabel: currentPeriodText,
              })
            }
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
            {/* 3 Tab Bar: Overview, Breakdown, Settlements */}
            <ReportTabBar activeTab={activeTab} onTabPress={handleTabPress} />

            {/* Tab 1: Overview (Bar Chart) */}
            {visitedTabs['Overview'] && (
              <View
                style={{
                  display: activeTab === 'Overview' || activeTab === 'Trends' ? 'flex' : 'none',
                }}>
                <ReportChart
                  data={reportData?.data || []}
                  onSelectMonthStat={handleSelectMonthStat}
                />
              </View>
            )}

            {/* Tab 2: Breakdown (Category Breakdown) */}
            {visitedTabs['Breakdown'] && (
              <View style={{ display: activeTab === 'Breakdown' ? 'flex' : 'none' }}>
                <ReportCategoryBreakdownTab
                  data={breakdownData?.data || []}
                  totalOutflow={totalOutflow}
                  showYourShare={false}
                  onSelectCategory={handleSelectCategory}
                  onTotalPress={handleCategoryTotalPress}
                />
              </View>
            )}

            {/* Tab 3: Settlements (Friends Settlement Breakdown) */}
            {visitedTabs['Settlements'] && (
              <View style={{ display: activeTab === 'Settlements' ? 'flex' : 'none' }}>
                <ReportFriendSettlementsTab
                  data={friendsBreakdownData?.data || []}
                  totalReceived={totalReceived}
                  totalPaid={totalPaid}
                  netBalance={netSettlementBalance}
                  isLoading={isFriendsLoading}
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
