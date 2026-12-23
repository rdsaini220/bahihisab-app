const REDACTED = '[Redacted]';
const MAX_DEPTH = 8;

/**
 * Sensitive keys specifically relevant to BahiHisab:
 * Authentication tokens, credentials, OTPs, API secrets, and user contact PII.
 */
const SENSITIVE_KEYS = new Set([
  'authorization',
  'token',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'bearertoken',
  'bearer',
  'password',
  'passwd',
  'pwd',
  'otp',
  'otpcode',
  'secret',
  'apikey',
  'privatekey',
  'email',
  'emailid',
  'emailaddress',
  'mobile',
  'mobilenumber',
  'phone',
  'phonenumber',
  'phoneno',
]);

const JWT_RE = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9._-]{10,}\.[A-Za-z0-9._-]{10,}/g;
const BEARER_RE = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const MOBILE_RE = /\b[6-9]\d{9}\b/g;

function compactKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

export function isSensitiveKey(key: string): boolean {
  const compact = compactKey(key);
  if (SENSITIVE_KEYS.has(compact)) return true;
  return (
    compact.includes('password') ||
    compact.includes('refreshtoken') ||
    compact.includes('accesstoken') ||
    compact.includes('authorization') ||
    compact.includes('mobile') ||
    compact.includes('phone') ||
    compact.includes('otp')
  );
}

export function scrubString(value: string): string {
  return value
    .replace(JWT_RE, REDACTED)
    .replace(BEARER_RE, `Bearer ${REDACTED}`)
    .replace(EMAIL_RE, REDACTED)
    .replace(MOBILE_RE, REDACTED);
}

function scrubError(error: Error): Error {
  const copy = new Error(scrubString(error.message));
  copy.name = error.name;
  copy.stack = error.stack ? scrubString(error.stack) : error.stack;
  return copy;
}

/**
 * Redact tokens, auth headers, OTP, passwords/PIN, and email/mobile
 * from crash reports and logger payloads in BahiHisab.
 */
export function scrubSensitiveData<T>(input: T, depth = 0, seen?: WeakSet<object>): T {
  if (input == null || depth > MAX_DEPTH) return input;

  if (typeof input === 'string') {
    return scrubString(input) as T;
  }

  if (typeof input !== 'object') return input;

  if (input instanceof Error) {
    return scrubError(input) as T;
  }

  const visited = seen ?? new WeakSet<object>();
  if (visited.has(input)) return input;
  visited.add(input);

  if (Array.isArray(input)) {
    return input.map((item) => scrubSensitiveData(item, depth + 1, visited)) as unknown as T;
  }

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (isSensitiveKey(key)) {
      out[key] = REDACTED;
    } else {
      out[key] = scrubSensitiveData(value, depth + 1, visited);
    }
  }
  return out as T;
}
