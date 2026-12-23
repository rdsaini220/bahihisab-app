import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import type { InvoiceId, ProductId } from '@/core/navigation/types';
import { logger } from '@/core/lib/logger';

/**
 * Centralized POS Navigation Hook (BahiHisab).
 */
export const useAppNavigation = () => {
  const router = useRouter();

  const openScanner = useCallback(() => {
    logger.info('[Navigation] Opening Barcode Scanner & Cart');
    router.push(routes.billing.scan);
  }, [router]);

  const openCheckout = useCallback(
    (invoiceId?: InvoiceId) => {
      logger.info('[Navigation] Opening Checkout:', invoiceId);
      router.push(routes.billing.checkout(invoiceId ? { invoiceId } : undefined));
    },
    [router]
  );

  const openProductForm = useCallback(
    (productId?: ProductId, barcode?: string) => {
      logger.info('[Navigation] Opening Product Form:', productId);
      router.push(routes.products.form({ productId, barcode }));
    },
    [router]
  );

  const openSettings = useCallback(() => {
    logger.info('[Navigation] Navigating to Settings');
    router.push(routes.settings.main);
  }, [router]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.tabs.home);
    }
  }, [router]);

  return {
    router,
    routes,
    openScanner,
    openCheckout,
    openProductForm,
    openSettings,
    goBack,
  };
};
