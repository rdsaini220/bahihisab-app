/**
 * Clean BahiHisab POS React Query Key Factory.
 * Replaces legacy personal-finance keys once Step 1 cleanup removes dead features.
 */
export const posQueryKeys = {
  shop: {
    list: ['pos', 'shop', 'list'] as const,
    me: ['pos', 'shop', 'me'] as const,
    templates: ['pos', 'shop', 'templates'] as const,
    modules: ['pos', 'shop', 'modules'] as const,
    invoiceConfig: ['pos', 'shop', 'invoice-config'] as const,
    members: ['pos', 'shop', 'members'] as const,
  },
  products: {
    all: ['pos', 'products'] as const,
    list: (filters?: Record<string, unknown>) => ['pos', 'products', 'list', filters ?? {}] as const,
    detail: (id: string) => ['pos', 'products', 'detail', id] as const,
    barcode: (barcode: string) => ['pos', 'products', 'barcode', barcode] as const,
    batches: (id: string) => ['pos', 'products', id, 'batches'] as const,
    movements: (id: string) => ['pos', 'products', id, 'movements'] as const,
  },
  invoices: {
    all: ['pos', 'invoices'] as const,
    list: (filters?: Record<string, unknown>) => ['pos', 'invoices', 'list', filters ?? {}] as const,
    detail: (id: string) => ['pos', 'invoices', 'detail', id] as const,
  },
  inventory: {
    alerts: ['pos', 'inventory', 'alerts'] as const,
  },
  wasteLogs: {
    all: ['pos', 'waste-logs'] as const,
    list: (filters?: Record<string, unknown>) => ['pos', 'waste-logs', 'list', filters ?? {}] as const,
  },
  purchases: {
    all: ['pos', 'purchases'] as const,
    list: (filters?: Record<string, unknown>) => ['pos', 'purchases', 'list', filters ?? {}] as const,
    detail: (id: string) => ['pos', 'purchases', 'detail', id] as const,
  },
  parties: {
    all: ['pos', 'parties'] as const,
    list: (filters?: Record<string, unknown>) => ['pos', 'parties', 'list', filters ?? {}] as const,
    detail: (id: string) => ['pos', 'parties', 'detail', id] as const,
    statement: (id: string) => ['pos', 'parties', 'statement', id] as const,
  },
  expenses: {
    all: ['pos', 'expenses'] as const,
    list: (filters?: Record<string, unknown>) => ['pos', 'expenses', 'list', filters ?? {}] as const,
  },
  galla: {
    today: ['pos', 'galla', 'today'] as const,
    history: ['pos', 'galla', 'history'] as const,
  },
  reports: {
    summary: (range: string) => ['pos', 'reports', 'summary', range] as const,
    topProducts: (range: string) => ['pos', 'reports', 'top-products', range] as const,
    gstSummary: (range: string) => ['pos', 'reports', 'gst-summary', range] as const,
    timeline: (params?: Record<string, unknown>) => ['pos', 'reports', 'timeline', params ?? {}] as const,
    insights: ['pos', 'reports', 'insights'] as const,
  },
  subscriptions: {
    plans: ['pos', 'subscriptions', 'plans'] as const,
    me: ['pos', 'subscriptions', 'me'] as const,
  },
  sync: {
    status: ['pos', 'sync', 'status'] as const,
  },
} as const;
