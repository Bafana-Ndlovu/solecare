// Display formats (PRD 12.1): English (South Africa), "Thu 29 Oct 2026", 24-hour time, "R265.00", +27 phones.
import type {
  CancelReason,
  NotCollectedReason,
  OrderStatus,
  PhotoType,
  ReportReason,
  ReportStatus,
  Slot,
  Tier,
} from './types';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function money(value: number | string): string {
  const n = typeof value === 'string' ? Number(value) : value;
  return `R${n.toFixed(2)}`;
}

/** "2026-10-29" -> "Thu 29 Oct" (or with year) */
export function dateLabel(isoDate: string, withYear = false): string {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  const base = `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return withYear ? `${base} ${d.getUTCFullYear()}` : base;
}

/** timestamp -> "Mon 26 Oct, 09:30" in SAST */
export function dateTimeLabel(iso: string): string {
  const sast = new Date(Date.parse(iso) + 2 * 60 * 60 * 1000);
  const hh = String(sast.getUTCHours()).padStart(2, '0');
  const mm = String(sast.getUTCMinutes()).padStart(2, '0');
  return `${dateLabel(sast.toISOString())}, ${hh}:${mm}`;
}

export const slotLabel = (slot: Slot) => slot.replace('-', '–');
export const SLOT_PART: Record<Slot, string> = {
  '08:00-11:00': 'Morning',
  '11:00-14:00': 'Midday',
  '14:00-17:00': 'Afternoon',
};

export const TIER_LABEL: Record<Tier, string> = { basic: 'Basic', deep: 'Deep', premium: 'Premium' };

export const STATUS_LABEL: Record<OrderStatus, string> = {
  booked: 'Booked',
  collected: 'Collected',
  cleaning: 'Cleaning',
  ready_for_delivery: 'Ready for delivery',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const CANCEL_REASON_LABEL: Record<CancelReason, string> = {
  customer_cancelled: 'Cancelled by you',
  nothing_collected: 'No pairs were collected',
  missed_pickups: 'Missed pickup twice',
};

export const PHOTO_LABEL: Record<PhotoType, string> = {
  top: 'Top',
  outer_side: 'Outer side',
  sole: 'Sole',
  inside: 'Inside',
  damage: 'Damage',
};
export const REQUIRED_PHOTOS: PhotoType[] = ['top', 'outer_side', 'sole', 'inside'];

export const NOT_COLLECTED_LABEL: Record<NotCollectedReason, string> = {
  customer_kept_it: 'Customer kept it',
  not_handed_over: 'Not handed over',
  other: 'Other',
};

export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  still_dirty: 'Still dirty',
  damaged: 'Damaged',
  wrong_pair: 'Wrong pair',
  missing_item: 'Missing item',
  other: 'Other',
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  open: 'Under review',
  resolved: 'Resolved',
  dismissed: 'Closed',
};

/** "+27825550142" -> "082 555 0142" */
export function phoneLabel(e164: string): string {
  const local = e164.startsWith('+27') ? `0${e164.slice(3)}` : e164;
  return local.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
}

export const pluralPairs = (n: number) => `${n} ${n === 1 ? 'pair' : 'pairs'}`;
export const eftReference = (orderNumber: number) => `SOLE${orderNumber}`;
export const firstName = (fullName: string) => fullName.trim().split(/\s+/)[0] ?? fullName;
