import React, { memo } from 'react';
import { SummaryCard } from './SummaryCard';

// Share the card layout so a standalone skeleton cannot drift from the loaded state.
export const SummarySkeleton = memo(() => <SummaryCard isDashboardLoading />);

SummarySkeleton.displayName = 'SummarySkeleton';
