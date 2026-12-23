import { logger } from '@/core/lib/logger';
export const biometricService = {
  authenticateAsync: async () => {
    logger.info('Authenticating with biometrics');
    return true;
  },
};
