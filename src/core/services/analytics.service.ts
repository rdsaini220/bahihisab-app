import { logger } from '@/core/lib/logger';
export const analyticsService = {
  logEvent: (event: string, params?: Record<string, unknown>) => {
    logger.info(`[ANALYTICS] Event: ${event}`, params);
  },
};
