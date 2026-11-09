// Things kept on the phone (PRD 6.2, 12.2): booking drafts and photos waiting to upload,
// so a lost connection or an expired login never loses the customer's or Runner's work.
import AsyncStorage from '@react-native-async-storage/async-storage';

async function read<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
async function write(key: string, value: unknown) {
  try {
    if (value === null) await AsyncStorage.removeItem(key);
    else await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable: nothing else to do
  }
}

export interface BookingDraft {
  pairs: { name: string; tier: 'basic' | 'deep' | 'premium' }[];
  date: string | null;
  slot: string | null;
}
export const loadBookingDraft = () => read<BookingDraft>('solecare.bookingDraft');
export const saveBookingDraft = (d: BookingDraft | null) => write('solecare.bookingDraft', d);

export interface CaptureDraft {
  photos: Record<string, string>; // photo type -> local uri
  damage: { uri: string; note: string }[];
}
export const loadCaptureDraft = (pairId: string) => read<CaptureDraft>(`solecare.capture.${pairId}`);
export const saveCaptureDraft = (pairId: string, d: CaptureDraft | null) => write(`solecare.capture.${pairId}`, d);

// Section 5: stay logged in for 30 days
const LOGIN_AT = 'solecare.loginAt';
export const markLoggedIn = () => write(LOGIN_AT, Date.now());
export const clearLoggedIn = () => write(LOGIN_AT, null);
export async function loginExpired(): Promise<boolean> {
  const at = await read<number>(LOGIN_AT);
  return at !== null && Date.now() - at > 30 * 24 * 60 * 60 * 1000;
}
