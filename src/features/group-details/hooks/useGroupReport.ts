import { useAppQuery } from '@/core/hooks/useAppQuery';
import {
  DateRangeOption,
  GroupReportResponse,
  GroupCategoryBreakdownResponse,
} from '@/features/reports/types';
import { queryKeys } from '@/core/constants/queryKeys';

interface GroupReportParams {
  groupId: string;
  rangeOption: DateRangeOption;
  startMonth?: number;
  startYear?: number;
  endMonth?: number;
  endYear?: number;
  enabled?: boolean;
}

export const useGroupReportQuery = ({
  groupId,
  rangeOption,
  startMonth,
  startYear,
  endMonth,
  endYear,
  enabled = true,
}: GroupReportParams) => {
  const isCustom = rangeOption === DateRangeOption.CUSTOM;

  return useAppQuery<GroupReportResponse>({
    queryKey: [
      ...queryKeys.groupReport(groupId),
      rangeOption,
      startMonth,
      startYear,
      endMonth,
      endYear,
    ],
    endpoint: `/reports/group/${groupId}`,
    policy: 'detail',
    apiOptions: {
      params: {
        range_option: rangeOption,
        ...(rangeOption === DateRangeOption.MONTH
          ? {
              month: startMonth,
              year: startYear,
              start_month: startMonth,
              start_year: startYear,
            }
          : {}),
        ...(isCustom
          ? {
              start_month: startMonth,
              start_year: startYear,
              end_month: endMonth,
              end_year: endYear,
            }
          : {}),
      },
    },
    queryOptions: {
      enabled: !!groupId && enabled,
    },
  });
};

export const useGroupCategoryBreakdownQuery = ({
  groupId,
  rangeOption,
  startMonth,
  startYear,
  endMonth,
  endYear,
  enabled = true,
}: GroupReportParams) => {
  const isCustom = rangeOption === DateRangeOption.CUSTOM;

  return useAppQuery<GroupCategoryBreakdownResponse>({
    queryKey: [
      ...queryKeys.groupCategoryBreakdown(groupId),
      rangeOption,
      startMonth,
      startYear,
      endMonth,
      endYear,
    ],
    endpoint: `/reports/group/${groupId}/category-breakdown`,
    policy: 'detail',
    apiOptions: {
      params: {
        range_option: rangeOption,
        ...(rangeOption === DateRangeOption.MONTH
          ? {
              month: startMonth,
              year: startYear,
              start_month: startMonth,
              start_year: startYear,
            }
          : {}),
        ...(isCustom
          ? {
              start_month: startMonth,
              start_year: startYear,
              end_month: endMonth,
              end_year: endYear,
            }
          : {}),
      },
    },
    queryOptions: {
      enabled: !!groupId && enabled,
    },
  });
};
