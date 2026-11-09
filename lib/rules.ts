// Business rules mirrored on the phone for instant feedback (PRD 4.4).
// The database enforces every one of these again; if they ever disagree, the database wins.
import type { OrderStatus, Pair, Slot, Tier } from './types';

// ---------- Time (SAST is UTC+2 all year) ----------
const SAST_OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 'YYYY-MM-DD' of the given moment in SAST */
export function sastDate(at: Date): string {
  return new Date(at.getTime() + SAST_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** 1 = Monday … 7 = Sunday */
export function isoWeekday(isoDate: string): number {
  const d = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export const SLOTS: Slot[] = ['08:00-11:00', '11:00-14:00', '14:00-17:00'];
export const SLOT_LIMIT = 8;

export function slotStart(isoDate: string, slot: Slot): Date {
  const hh = slot.slice(0, 2);
  return new Date(`${isoDate}T${hh}:00:00+02:00`);
}

// ---------- BR1, BR2 ----------
export const TIER_PRICES: Record<Tier, number> = { basic: 90, deep: 140, premium: 220 };

export function deliveryFee(subtotal: number): number {
  if (subtotal === 0) return 0;
  return subtotal >= 300 ? 0 : 35;
}

export function priceSummary(tiers: Tier[]) {
  const subtotal = tiers.reduce((sum, t) => sum + TIER_PRICES[t], 0);
  const fee = deliveryFee(subtotal);
  return { subtotal, deliveryFee: fee, total: subtotal + fee };
}

/** BR6: total after some Pairs are Not collected */
export function recalculatedTotals(pairs: Pick<Pair, 'tier' | 'pair_status'>[]) {
  return priceSummary(pairs.filter((p) => p.pair_status !== 'not_collected').map((p) => p.tier));
}

// ---------- BR4 ----------
export function isWorkingDay(isoDate: string, closedDates: Set<string>): boolean {
  return isoWeekday(isoDate) !== 7 && !closedDates.has(isoDate);
}

export type SlotState = 'available' | 'full' | 'too_soon' | 'closed';

export function slotState(
  isoDate: string,
  slot: Slot,
  now: Date,
  closedDates: Set<string>,
  bookedCount: number,
): SlotState {
  if (!isWorkingDay(isoDate, closedDates)) return 'closed';
  if (isoDate > addDays(sastDate(now), 7)) return 'closed';
  if (slotStart(isoDate, slot).getTime() < now.getTime() + 12 * 60 * 60 * 1000) return 'too_soon';
  if (bookedCount >= SLOT_LIMIT) return 'full';
  return 'available';
}

/** The 7 date chips on S6: the next 7 days starting tomorrow */
export function bookingDates(now: Date): string[] {
  const today = sastDate(now);
  return Array.from({ length: 7 }, (_, i) => addDays(today, i + 1));
}

// ---------- BR3 ----------
export const MAX_ACTIVE_ORDERS = 3;
export const MAX_PAIRS = 6;
export function isActive(status: OrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled';
}

// ---------- BR5 ----------
export function canCancel(status: OrderStatus, pickupDate: string, slot: Slot, now: Date): boolean {
  return status === 'booked' && slotStart(pickupDate, slot).getTime() - now.getTime() >= 2 * 60 * 60 * 1000;
}

// ---------- BR8 ----------
type Actor = 'customer' | 'runner' | 'admin';
const TRANSITIONS: Record<string, Actor> = {
  'booked>cancelled': 'customer',
  'booked>collected': 'runner',
  'collected>cleaning': 'admin',
  'cleaning>ready_for_delivery': 'admin',
  'ready_for_delivery>out_for_delivery': 'runner',
  'out_for_delivery>delivered': 'runner',
};
export function canChangeStatus(from: OrderStatus, to: OrderStatus, actor: Actor): boolean {
  return TRANSITIONS[`${from}>${to}`] === actor;
}

export const TIMELINE: OrderStatus[] = [
  'booked',
  'collected',
  'cleaning',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
];

// ---------- BR6: what "finish pickup" will do ----------
export function pickupOutcome(pairs: Pick<Pair, 'pair_status'>[]): 'not_ready' | 'collected' | 'nothing_collected' {
  if (pairs.some((p) => p.pair_status === 'waiting')) return 'not_ready';
  return pairs.some((p) => p.pair_status === 'photographed') ? 'collected' : 'nothing_collected';
}

// ---------- BR14 ----------
export function afterMissedPickup(missedSoFar: number): { status: OrderStatus; missed: number } {
  return missedSoFar >= 1 ? { status: 'cancelled', missed: 2 } : { status: 'booked', missed: 1 };
}

// ---------- BR9 ----------
export function addWorkingDays(isoDate: string, days: number, closedDates: Set<string>): string {
  let d = isoDate;
  let n = 0;
  while (n < days) {
    d = addDays(d, 1);
    if (isWorkingDay(d, closedDates)) n += 1;
  }
  return d;
}

export function lateDeadline(collectedAt: Date, closedDates: Set<string>): Date {
  const day = addWorkingDays(sastDate(collectedAt), 3, closedDates);
  return new Date(`${day}T17:00:00+02:00`);
}

// ---------- BR11, BR12 ----------
export function withinHours(from: string | null, hours: number, now: Date): boolean {
  return !!from && now.getTime() - Date.parse(from) <= hours * 60 * 60 * 1000;
}
export const canReport = (deliveredAt: string | null, now: Date) => withinHours(deliveredAt, 48, now);
export const canRate = (deliveredAt: string | null, now: Date) => withinHours(deliveredAt, 14 * 24, now);
