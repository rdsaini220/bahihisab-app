/**
 * Static web URLs for external legal and support documentation.
 * Grievance officer details (name, email, address, statutory rights)
 * are served dynamically via the `/public/legal/grievance-officer` API.
 */
export const LEGAL_CONSTANTS = {
  PRIVACY_POLICY_URL: 'https://bahipen.com/privacy-policy',
  TERMS_URL: 'https://bahipen.com/terms-and-conditions',
  CONTACT_US_URL: 'https://bahipen.com/contact-us',
  ABOUT_URL: 'https://bahipen.com/about',
} as const;

export const DPDP_CONSTANTS = LEGAL_CONSTANTS;
