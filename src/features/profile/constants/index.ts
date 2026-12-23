/**
 * Static web URLs for external legal and support documentation.
 * Grievance officer details (name, email, address, statutory rights)
 * are served dynamically via the `/public/legal/grievance-officer` API.
 */
export const LEGAL_CONSTANTS = {
  PRIVACY_POLICY_URL: 'https://bahihisab.com/privacy',
  TERMS_URL: 'https://bahihisab.com/terms',
  CONTACT_US_URL: 'https://bahihisab.com/contact',
  ABOUT_URL: 'https://bahihisab.com/about',
} as const;

export const DPDP_CONSTANTS = LEGAL_CONSTANTS;
