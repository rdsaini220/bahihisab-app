import { logger } from '@/core/lib/logger';
export const deeplinkService = {
  handleDeepLink: (url: string) => {
    logger.info(`Handling deep link: ${url}`);
  },
};
