// Maps database error codes (raised in supabase/migrations) to the exact PRD messages (12.2, 6.2).

export const MESSAGES = {
  offline: "You're offline. Changes will not be saved.",
  unknown: 'Something went wrong. Try again.',
  wrongLogin: 'Incorrect email or password.',
  sessionExpired: 'Please log in again.',
  notAllowed: "You can't do that.",
  uploadFailed: 'Upload failed. Check your connection.',
};

const CODES: Record<string, string> = {
  SLOT_FULL: 'That slot just filled up. Choose another.',
  SLOT_TOO_SOON: 'That slot is no longer available. Choose another.',
  MAX_ACTIVE_ORDERS: 'You already have 3 active orders. You can book again once one is delivered.',
  TOO_LATE_TO_CANCEL: "It's too late to cancel this pickup.",
  ACTIVE_ORDER: 'You have an active order. You can delete your account after it is delivered.',
  OPEN_REPORT: 'You have an open report. You can delete your account once it is resolved.',
  REPORT_WINDOW_PASSED: 'The 48-hour window to report a problem has passed.',
  PAYMENT_NEEDED: 'Delivery not completed. Payment is needed.',
  NOT_ALLOWED: MESSAGES.notAllowed,
};

export function messageFor(error: unknown): string {
  const text =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  for (const code of Object.keys(CODES)) {
    if (text.includes(code)) return CODES[code];
  }
  if (/JWT|session|refresh token/i.test(text)) return MESSAGES.sessionExpired;
  return MESSAGES.unknown;
}

export function errorCode(error: unknown): string | null {
  const text = error && typeof error === 'object' && 'message' in error ? String((error as { message: unknown }).message) : '';
  return Object.keys(CODES).find((c) => text.includes(c)) ?? null;
}
