import { AppContact, useContactStore } from '@/core/store/contact.store';

/**
 * Checks if a member's phone number is present in the logged-in user's contact list.
 * Normalizes both numbers and matches using the last 10 digits fallback.
 */
export const isPhoneInContacts = (memberPhone: string | undefined | null, contacts: AppContact[]): boolean => {
  if (!memberPhone) return false;

  const memberDigits = memberPhone.replace(/\D/g, '');
  if (!memberDigits) return false;

  return contacts.some(contact => {
    const contactPhone = contact.normalizedPhone || contact.phone || '';
    const contactDigits = contactPhone.replace(/\D/g, '');
    if (!contactDigits) return false;

    if (memberDigits.length >= 10 && contactDigits.length >= 10) {
      return memberDigits.slice(-10) === contactDigits.slice(-10);
    }
    return memberDigits === contactDigits;
  });
};

/**
 * Masks a phone number by replacing middle digits with X, leaving the last 4 digits visible
 * and preserving any leading '+' and country code.
 */
export const maskPhoneNumber = (phone: string | undefined | null): string => {
  if (!phone) return '';

  const cleanPhone = phone.trim();
  
  if (cleanPhone.length <= 4) {
    return 'XXXX';
  }

  if (cleanPhone.startsWith('+')) {
    const last4 = cleanPhone.slice(-4);
    const prefixAndMiddle = cleanPhone.slice(0, -4);
    
    const match = prefixAndMiddle.match(/^(\+\d{1,3})?(.*)$/);
    if (match) {
      const prefix = match[1] || '';
      const middle = match[2] || '';
      const maskedMiddle = middle.replace(/\d/g, 'X');
      return `${prefix}${maskedMiddle}${last4}`;
    }
  }

  const last4 = cleanPhone.slice(-4);
  const middle = cleanPhone.slice(0, -4);
  const maskedMiddle = middle.replace(/\d/g, 'X');
  return `${maskedMiddle}${last4}`;
};

/**
 * Calculates a match score (0-100) between a person's name and a search/merchant name.
 * Requires 100% accuracy: exact name or exact First (+ Last) name match.
 * Rejects substring/partial matches like "deep" matching "pradeep".
 */
export const matchNameScore = (personName: string | null | undefined, searchName: string | null | undefined): number => {
  if (!personName || !searchName) return 0;

  const personClean = String(personName).toLowerCase().trim().replace(/[^a-z0-9\s]/g, '');
  const searchClean = String(searchName).toLowerCase().trim().replace(/[^a-z0-9\s]/g, '');

  if (!personClean || !searchClean) return 0;

  // 1. Exact full name match
  if (personClean === searchClean) return 100;

  const personTokens = personClean.split(/\s+/).filter(t => t.length >= 2);
  const searchTokens = searchClean.split(/\s+/).filter(t => t.length >= 2);

  if (personTokens.length === 0 || searchTokens.length === 0) return 0;

  const pFirst = personTokens[0];
  const sFirst = searchTokens[0];

  // First names MUST be strictly equal (no substring matching like "deep" inside "pradeep")
  if (pFirst !== sFirst) {
    return 0;
  }

  // If both names have at least a first name & last name
  if (personTokens.length >= 2 && searchTokens.length >= 2) {
    const pLast = personTokens[personTokens.length - 1];
    const sLast = searchTokens[searchTokens.length - 1];

    // Last names MUST match as well
    if (pLast === sLast) {
      return 95; // Exact First + Last name match
    }
    return 0; // First names match but last names differ (e.g. Pradeep Kumar vs Pradeep Jangir)
  }

  // If one or both have only a single token matching first name (e.g. "Pradeep" vs "Pradeep Jangir")
  return 95;
};

/**
 * Finds the best matching friend from a list by matching their name against a merchant name.
 * Uses matchNameScore to pick the candidate with the highest score >= 95 (100% accuracy required).
 */
export const findFriendByMerchantName = <T extends { name?: string | null }>(friends: T[], merchantName: string | null | undefined): T | undefined => {
  if (!friends || !Array.isArray(friends) || friends.length === 0) return undefined;
  if (!merchantName) return undefined;

  let bestMatch: T | undefined = undefined;
  let highestScore = 0;

  for (const friend of friends) {
    if (!friend || !friend.name) continue;
    const score = matchNameScore(friend.name, merchantName);
    if (score >= 95 && score > highestScore) {
      highestScore = score;
      bestMatch = friend;
    }
  }

  return bestMatch;
};

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, febuary: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Safely parses various date formats extracted by OCR for Hermes / React Native environment.
 * Explicitly parses tokens to ensure compatibility with Hermes engine where new Date(string) fails.
 */
export const parseFlexibleDate = (dateStr: string | null | undefined): Date | null => {
  if (!dateStr) return null;

  let str = String(dateStr).trim();
  // Strip ordinal suffixes (1st, 2nd, 3rd, 4th, 20th, etc.)
  str = str.replace(/([0-9]+)(?:st|nd|rd|th)\b/gi, '$1');

  // Normalize connectors like "at", "on", commas, tabs, extra spaces
  str = str.replace(/\b(?:at|on)\b/gi, ' ').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

  let year = new Date().getFullYear();
  let month = -1;
  let day = -1;
  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  let hasTime = false;

  // 1. Extract Time if present (e.g. 01:02 pm or 13:02 or 05:25:30 PM)
  const timeRegex = /\b([0-9]{1,2}):([0-9]{2})(?::([0-9]{2}))?\s*(am|pm)?\b/i;
  const timeMatch = str.match(timeRegex);
  if (timeMatch) {
    let h = parseInt(timeMatch[1], 10);
    const m = parseInt(timeMatch[2], 10);
    const s = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
    const period = timeMatch[4] ? timeMatch[4].toLowerCase() : null;

    if (period === 'pm' && h < 12) h += 12;
    if (period === 'am' && h === 12) h = 0;

    hours = h;
    minutes = m;
    seconds = s;
    hasTime = true;

    // Remove the time portion so it does not interfere with date number parsing
    str = str.replace(timeMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  // Separate glued letters and numbers in remaining text (e.g. "20Sep26" -> "20 Sep 26")
  str = str.replace(/([0-9]+)([a-zA-Z]+)/g, '$1 $2').replace(/([a-zA-Z]+)([0-9]+)/g, '$1 $2');

  // 2. Format A: Textual Month
  const monthNames = Object.keys(MONTH_MAP).join('|');

  // Pattern A1: Day then Month, optional Year (e.g. "20 Sept 2026", "20-Sept-26", "20 Sept")
  const dayMonthYearRegex = new RegExp(
    `\\b([0-3]?[0-9])\\s*[\\s./-]?\\s*(${monthNames})\\.?\\s*[\\s./-]?\\s*([0-9]{2,4})?\\b`,
    'i'
  );
  // Pattern A2: Month then Day, optional Year (e.g. "Sept 20 2026", "September 20", "Sept 20 26")
  const monthDayYearRegex = new RegExp(
    `\\b(${monthNames})\\.?\\s*[\\s./-]?\\s*([0-3]?[0-9])\\s*[\\s./-]?\\s*([0-9]{2,4})?\\b`,
    'i'
  );

  const dmyMatch = str.match(dayMonthYearRegex);
  const mdyMatch = !dmyMatch ? str.match(monthDayYearRegex) : null;

  if (dmyMatch) {
    day = parseInt(dmyMatch[1], 10);
    month = MONTH_MAP[dmyMatch[2].toLowerCase()];
    if (dmyMatch[3]) {
      let y = parseInt(dmyMatch[3], 10);
      if (y < 100) y += 2000;
      year = y;
    }
  } else if (mdyMatch) {
    month = MONTH_MAP[mdyMatch[1].toLowerCase()];
    day = parseInt(mdyMatch[2], 10);
    if (mdyMatch[3]) {
      let y = parseInt(mdyMatch[3], 10);
      if (y < 100) y += 2000;
      year = y;
    }
  }

  // 3. Format B: Numeric Date
  if (day === -1 || month === -1) {
    // 1. YYYY-MM-DD or YYYY/MM/DD
    const ymdMatch = str.match(/\b(20[0-9]{2})[\/\.-]([0-1]?[0-9])[\/\.-]([0-3]?[0-9])\b/);
    if (ymdMatch) {
      year = parseInt(ymdMatch[1], 10);
      month = parseInt(ymdMatch[2], 10) - 1;
      day = parseInt(ymdMatch[3], 10);
    } else {
      // 2. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (also 2-digit year DD/MM/YY)
      const dmyMatchNum = str.match(/\b([0-3]?[0-9])[\/\.-]([0-1]?[0-9])[\/\.-]([0-9]{2,4})\b/);
      if (dmyMatchNum) {
        day = parseInt(dmyMatchNum[1], 10);
        month = parseInt(dmyMatchNum[2], 10) - 1;
        let y = parseInt(dmyMatchNum[3], 10);
        if (y < 100) y += 2000;
        year = y;
      }
    }
  }

  // 4. If only time was provided, use today with the extracted time
  if (hasTime && (day === -1 || month === -1)) {
    const now = new Date();
    day = now.getDate();
    month = now.getMonth();
    year = now.getFullYear();
  }

  // If valid day and month found
  if (day >= 1 && day <= 31 && month >= 0 && month <= 11) {
    const parsedDate = new Date(year, month, day, hours, minutes, seconds);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate;
    }
  }

  // Fallback to standard Date constructor
  const fallback = new Date(dateStr);
  if (!isNaN(fallback.getTime())) return fallback;

  return null;
};

/**
 * Formats phone number for clean readability, e.g. "+91 98765 43210" or "98765 43210"
 */
export const formatPhoneNumber = (phone?: string | null): string => {
  if (!phone) return '';
  const trimmed = phone.trim();
  if (!trimmed) return '';
  if (trimmed.includes(' ') || trimmed.includes('-')) return trimmed;
  // +91XXXXXXXXXX
  if (trimmed.startsWith('+91') && trimmed.length === 13) {
    return `+91 ${trimmed.slice(3, 8)} ${trimmed.slice(8)}`;
  }
  // 10 digits
  if (/^\d{10}$/.test(trimmed)) {
    return `${trimmed.slice(0, 5)} ${trimmed.slice(5)}`;
  }
  // Other international formats with leading +
  if (trimmed.startsWith('+') && trimmed.length > 8) {
    const codeMatch = trimmed.match(/^(\+\d{1,3})(\d{4,})$/);
    if (codeMatch) {
      const code = codeMatch[1];
      const rest = codeMatch[2];
      const mid = Math.floor(rest.length / 2);
      return `${code} ${rest.slice(0, mid)} ${rest.slice(mid)}`;
    }
  }
  return trimmed;
};

// Fast in-memory cache for O(1) contact name resolution
let cachedContactsRef: unknown = null;
const phoneToNameCache = new Map<string, string>();

function ensurePhoneToNameCache(): Map<string, string> {
  const currentContacts = useContactStore.getState().contacts;
  if (currentContacts !== cachedContactsRef) {
    cachedContactsRef = currentContacts;
    phoneToNameCache.clear();
    for (const c of currentContacts) {
      if (!c.name || c.name === 'Unknown') continue;
      const raw = c.normalizedPhone || c.phone || '';
      const digits = raw.replace(/\D/g, '');
      if (digits.length >= 10) {
        phoneToNameCache.set(digits.slice(-10), c.name);
      } else if (digits) {
        phoneToNameCache.set(digits, c.name);
      }
    }
  }
  return phoneToNameCache;
}

/**
 * Resolves contact display name from local device contacts in O(1) time.
 * If found in local contacts, returns the user's saved contact name (e.g. "Lokesh Netcome").
 * Otherwise falls back to server profile name or fallback string.
 */
export const getContactDisplayName = (
  phone?: string | null,
  fallbackName?: string | null
): string => {
  if (!phone) return fallbackName || 'Friend';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return fallbackName || 'Friend';
  const key = digits.length >= 10 ? digits.slice(-10) : digits;

  const cache = ensurePhoneToNameCache();
  const localName = cache.get(key);
  return localName || fallbackName || 'Friend';
};
