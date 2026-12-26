/**
 * Centralized BahiHisab Mobile Brand Configuration
 * ──────────────────────────────────────────────────
 * Single source of truth for all non-sensitive brand copy, URLs, domains,
 * and store metadata. Never hardcode "BahiHisab" or URLs inside screens.
 */
export const BRAND_CONFIG = {
  name: 'BahiHisab',
  namePrefix: 'Bahi',
  nameAccent: 'Hisab',
  tagline: 'Scan & Bill POS',
  shortDescription: 'Simple Scan & Bill POS, Inventory & Smart Invoice QR for Indian SMBs',
  slug: 'bahihisab',
  scheme: 'bahihisab',
  baseBundleId: 'com.bahihisab',
  version: '1.0.0',
  domain: 'bahihisab.com',
  websiteUrl: 'https://bahihisab.com',
  supportEmail: 'support@bahihisab.com',
  privacyUrl: 'https://bahihisab.com/privacy',
  termsUrl: 'https://bahihisab.com/terms',
  downloadUrl: 'https://bahihisab.com/download',
  invoicePreviewBaseUrl: 'https://bahihisab.com/i',
  downloadsFolder: 'BahiHisab',
  futureIntegrationName: 'BahiPen',
} as const;

export type BrandConfig = typeof BRAND_CONFIG;
