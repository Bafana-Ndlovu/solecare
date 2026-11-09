// Field rules and exact error messages (PRD 8.2 S2, S6, S8).

export const MSG = {
  fullName: 'Enter your full name.',
  email: 'Enter an email like name@example.com.',
  phone: 'Enter a South African cell number, e.g. 082 123 4567.',
  street: 'Enter your street address.',
  suburb: 'Choose your suburb.',
  password: 'At least 8 characters, including a number.',
  pairName: 'Give this pair a name.',
  date: 'Choose a pickup date.',
  slot: 'Choose a pickup slot.',
};

export const validFullName = (v: string) => v.trim().length >= 2 && v.trim().length <= 60;
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const validStreet = (v: string) => v.trim().length >= 3 && v.trim().length <= 80;
export const validPassword = (v: string) => v.length >= 8 && /\d/.test(v);
export const validPairName = (v: string) => v.trim().length >= 1 && v.trim().length <= 40;

/** Returns "+27XXXXXXXXX" or null. Accepts "082 123 4567", "0821234567", "+27 82 123 4567". */
export function normalisePhone(v: string): string | null {
  const digits = v.replace(/[\s-]/g, '');
  if (/^0\d{9}$/.test(digits)) return `+27${digits.slice(1)}`;
  if (/^\+27\d{9}$/.test(digits)) return digits;
  return null;
}
