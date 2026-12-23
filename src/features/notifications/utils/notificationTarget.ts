import { routes } from '@/core/navigation/routes';

export type NotificationData = Record<string, unknown>;

function record(value: unknown): NotificationData {
  if (typeof value === 'string') {
    try {
      return record(JSON.parse(value));
    } catch {
      return {};
    }
  }
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as NotificationData)
    : {};
}

function id(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const result = String(value).trim();
  return result && result !== 'null' && result !== 'undefined' ? result : undefined;
}

export function normalizeNotificationData(data?: NotificationData): NotificationData {
  const source = data || {};
  return { ...record(source.metadata), ...source };
}

export function getNotificationTarget(data?: NotificationData) {
  const meta = normalizeNotificationData(data);
  const type = String(meta.notification_type || meta.type || '').toUpperCase();
  const invoiceId = id(meta.invoice_id);
  const productId = id(meta.product_id);

  if (type.includes('EXPIR') || type.includes('LOW_STOCK') || type.includes('INVENTORY')) {
    return {
      route: routes.products.alerts({ tab: type.includes('EXPIR') ? 'expiring' : 'low' }),
      label: 'View Stock Alerts',
      action: 'view_alerts',
    };
  }
  if (invoiceId) {
    return {
      route: routes.billing.checkout({ invoiceId }),
      label: 'View Invoice',
      action: 'view_invoice',
    };
  }
  if (type.includes('INVOICE')) {
    return {
      route: routes.billing.invoices,
      label: 'View Bills',
      action: 'view_invoices',
    };
  }
  if (type.includes('PURCHASE') || type.includes('OCR')) {
    return {
      route: routes.purchases.ocr(),
      label: 'Review Purchase',
      action: 'view_purchases',
    };
  }
  if (productId) {
    return {
      route: routes.products.form({ productId }),
      label: 'View Product',
      action: 'view_product',
    };
  }
  if (type.includes('SUBSCRIPTION')) {
    return {
      route: routes.settings.subscription,
      label: 'View Subscription',
      action: 'view_subscription',
    };
  }
  return { route: routes.tabs.home, label: 'Go to Home', action: 'view_home' };
}
