import * as WebBrowser from 'expo-web-browser';
import { toast } from '@/components/primitives/toast';

/**
 * Static web URLs for external legal and support documentation.
 * Set to '#' until live public pages are published.
 * Grievance officer details (name, email, address, statutory rights)
 * are served dynamically via the `/public/legal/grievance-officer` API.
 */
export const LEGAL_CONSTANTS = {
  PRIVACY_POLICY_URL: '#',
  TERMS_URL: '#',
  CONTACT_US_URL: '#',
  ABOUT_URL: '#',
} as const;

export const DPDP_CONSTANTS = LEGAL_CONSTANTS;

/**
 * Safely opens a legal/support URL, or shows a friendly placeholder notice when set to '#'.
 */
export async function openLegalLink(
  url: string,
  label: string = 'This page',
  comingSoonMessage?: string
): Promise<void> {
  const clean = url.trim();
  if (!clean || clean === '#') {
    toast.info(comingSoonMessage || `${label} link will be added soon.`);
    return;
  }
  await WebBrowser.openBrowserAsync(clean);
}
