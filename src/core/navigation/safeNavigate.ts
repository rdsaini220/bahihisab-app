export const ROOT_NAVIGATION_NOT_READY =
  'Attempted to navigate before mounting the Root Layout component';

/**
 * Polls until React Navigation's root container is mounted and ready.
 */
export async function waitUntilNavigationReady(
  isReadyFn: () => boolean,
  maxWaitMs = 15000,
  intervalMs = 60,
  shouldContinue?: () => boolean
): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    if (shouldContinue && !shouldContinue()) return false;
    if (isReadyFn()) return true;
    await new Promise<void>((resolve) => setTimeout(resolve, intervalMs));
  }
  if (shouldContinue && !shouldContinue()) return false;
  return isReadyFn();
}

/**
 * Retries navigation if Expo Router is still committing its Root Layout mount.
 * Returns `true` when `navigate()` ran without throwing, or `false` if aborted or timed out.
 */
export async function safeNavigateWithRetry(
  navigate: () => void,
  attempts = 20,
  delayMs = 100,
  shouldContinue?: () => boolean
): Promise<boolean> {
  if (shouldContinue && !shouldContinue()) return false;
  try {
    navigate();
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes(ROOT_NAVIGATION_NOT_READY)) {
      if (attempts <= 0) {
        return false;
      }
      await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
      return safeNavigateWithRetry(navigate, attempts - 1, delayMs, shouldContinue);
    }
    throw error;
  }
}
