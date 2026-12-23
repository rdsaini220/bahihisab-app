import { Sentry } from '@/core/sentry/sentry';
import { scrubString } from '@/core/privacy';

type LogArgs = unknown[];

function findError(args: LogArgs): Error | undefined {
  return args.find((arg): arg is Error => arg instanceof Error);
}

/**
 * App-wide logger.
 * - `__DEV__`: console output with full context
 * - production: no console leak; warn -> Sentry breadcrumb, error -> Sentry exception/message
 */
export const logger = {
  info: (message: string, ...args: LogArgs) => {
    if (__DEV__) console.log(`[INFO] ${message}`, ...args);
  },

  warn: (message: string, ...args: LogArgs) => {
    if (__DEV__) {
      console.warn(`[WARN] ${message}`, ...args);
      return;
    }

    try {
      Sentry.addBreadcrumb({
        category: 'logger',
        level: 'warning',
        message: scrubString(message),
      });
    } catch {
      // Sentry might not be initialized yet
    }
  },

  error: (message: string, ...args: LogArgs) => {
    if (__DEV__) {
      console.error(`[ERROR] ${message}`, ...args);
      return;
    }

    try {
      const err = findError(args);
      if (err) {
        Sentry.captureException(err, {
          tags: { source: 'logger' },
          extra: { message: scrubString(message) },
          level: 'error',
        });
        return;
      }

      Sentry.captureMessage(scrubString(message), {
        level: 'error',
        tags: { source: 'logger' },
      });
    } catch {
      // Sentry might not be initialized yet
    }
  },
};
