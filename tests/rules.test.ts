/// <reference types="jest" />
// Automated tests for the riskiest rules (PRD 11.1 / IMPLEMENTATION_PLAN.md 6.1): BR1, BR2, BR4, BR5, BR6, BR8, BR9, BR14
import {
  afterMissedPickup,
  bookingDates,
  canCancel,
  canChangeStatus,
  canRate,
  canReport,
  deliveryFee,
  lateDeadline,
  pickupOutcome,
  priceSummary,
  recalculatedTotals,
  slotState,
} from '../lib/rules';
import { dateLabel, dateTimeLabel, money, phoneLabel, slotLabel } from '../lib/format';
import { normalisePhone, validPassword } from '../lib/validation';
import { messageFor } from '../lib/errors';

const none = new Set<string>();

describe('BR1 + BR2 prices and delivery fee', () => {
  test('Order #1001: Deep + Basic = R230 + R35 = R265', () => {
    expect(priceSummary(['deep', 'basic'])).toEqual({ subtotal: 230, deliveryFee: 35, total: 265 });
  });
  test('Order #1002: Premium + Deep + Basic = R450, free delivery', () => {
    expect(priceSummary(['premium', 'deep', 'basic'])).toEqual({ subtotal: 450, deliveryFee: 0, total: 450 });
  });
  test('Order #1003: Premium = R220 + R35 = R255', () => {
    expect(priceSummary(['premium']).total).toBe(255);
  });
  test('free from exactly R300', () => {
    expect(deliveryFee(299)).toBe(35);
    expect(deliveryFee(300)).toBe(0);
  });
  test('no fee when nothing is charged', () => {
    expect(deliveryFee(0)).toBe(0);
  });
});

describe('BR4 slots', () => {
  // Sun 25 Oct 2026, 10:00 SAST
  const now = new Date('2026-10-25T10:00:00+02:00');
  test('date chips are the next 7 days from tomorrow', () => {
    expect(bookingDates(now)).toEqual([
      '2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01',
    ]);
  });
  test('Sundays and closed dates cannot be booked', () => {
    expect(slotState('2026-11-01', '08:00-11:00', now, none, 0)).toBe('closed');
    expect(slotState('2026-10-27', '08:00-11:00', now, new Set(['2026-10-27']), 0)).toBe('closed');
  });
  test('at least 12 hours before the slot starts', () => {
    const evening = new Date('2026-10-25T20:30:00+02:00');
    expect(slotState('2026-10-26', '08:00-11:00', evening, none, 0)).toBe('too_soon');
    expect(slotState('2026-10-26', '11:00-14:00', evening, none, 0)).toBe('available');
  });
  test('up to 7 days ahead', () => {
    expect(slotState('2026-11-02', '08:00-11:00', now, none, 0)).toBe('closed');
  });
  test('8 Orders fill a slot', () => {
    expect(slotState('2026-10-29', '08:00-11:00', now, none, 7)).toBe('available');
    expect(slotState('2026-10-29', '08:00-11:00', now, none, 8)).toBe('full');
  });
});

describe('BR5 cancelling', () => {
  test('allowed while Booked and 2+ hours before the slot', () => {
    expect(canCancel('booked', '2026-10-29', '08:00-11:00', new Date('2026-10-29T06:00:00+02:00'))).toBe(true);
    expect(canCancel('booked', '2026-10-29', '08:00-11:00', new Date('2026-10-29T06:01:00+02:00'))).toBe(false);
  });
  test('never after Booked', () => {
    expect(canCancel('collected', '2026-10-29', '08:00-11:00', new Date('2026-10-20T08:00:00+02:00'))).toBe(false);
  });
});

describe('BR6 pickup', () => {
  test('Not collected Pair is removed from the total', () => {
    expect(recalculatedTotals([
      { tier: 'deep', pair_status: 'photographed' },
      { tier: 'basic', pair_status: 'not_collected' },
    ])).toEqual({ subtotal: 140, deliveryFee: 35, total: 175 });
  });
  test('cannot finish while a Pair is Waiting', () => {
    expect(pickupOutcome([{ pair_status: 'photographed' }, { pair_status: 'waiting' }])).toBe('not_ready');
  });
  test('nothing collected cancels at R0', () => {
    expect(pickupOutcome([{ pair_status: 'not_collected' }])).toBe('nothing_collected');
    expect(recalculatedTotals([{ tier: 'premium', pair_status: 'not_collected' }]).total).toBe(0);
  });
});

describe('BR8 status changes', () => {
  test('allowed steps by the right person', () => {
    expect(canChangeStatus('booked', 'cancelled', 'customer')).toBe(true);
    expect(canChangeStatus('booked', 'collected', 'runner')).toBe(true);
    expect(canChangeStatus('collected', 'cleaning', 'admin')).toBe(true);
    expect(canChangeStatus('cleaning', 'ready_for_delivery', 'admin')).toBe(true);
    expect(canChangeStatus('ready_for_delivery', 'out_for_delivery', 'runner')).toBe(true);
    expect(canChangeStatus('out_for_delivery', 'delivered', 'runner')).toBe(true);
  });
  test('everything else is refused', () => {
    expect(canChangeStatus('collected', 'cleaning', 'runner')).toBe(false);
    expect(canChangeStatus('booked', 'delivered', 'runner')).toBe(false);
    expect(canChangeStatus('collected', 'cancelled', 'customer')).toBe(false);
    expect(canChangeStatus('delivered', 'booked', 'admin')).toBe(false);
  });
});

describe('BR9 late flag', () => {
  test('Collected Mon 26 Oct -> due Thu 29 Oct 17:00', () => {
    expect(lateDeadline(new Date('2026-10-26T09:30:00+02:00'), none).toISOString()).toBe('2026-10-29T15:00:00.000Z');
  });
  test('Sunday is skipped: Fri 16 Oct -> Tue 20 Oct', () => {
    expect(lateDeadline(new Date('2026-10-16T09:10:00+02:00'), none).toISOString()).toBe('2026-10-20T15:00:00.000Z');
  });
  test('ClosedDate is skipped', () => {
    expect(lateDeadline(new Date('2026-10-26T09:30:00+02:00'), new Set(['2026-10-27'])).toISOString()).toBe('2026-10-30T15:00:00.000Z');
  });
});

describe('BR11 + BR12 windows', () => {
  const delivered = '2026-10-20T15:10:00+02:00';
  test('report within 48 hours', () => {
    expect(canReport(delivered, new Date('2026-10-22T15:09:00+02:00'))).toBe(true);
    expect(canReport(delivered, new Date('2026-10-22T15:11:00+02:00'))).toBe(false);
  });
  test('rate within 14 days', () => {
    expect(canRate(delivered, new Date('2026-11-03T15:00:00+02:00'))).toBe(true);
    expect(canRate(delivered, new Date('2026-11-03T15:20:00+02:00'))).toBe(false);
  });
});

describe('BR14 missed pickups', () => {
  test('1st miss stays Booked, 2nd cancels', () => {
    expect(afterMissedPickup(0)).toEqual({ status: 'booked', missed: 1 });
    expect(afterMissedPickup(1)).toEqual({ status: 'cancelled', missed: 2 });
  });
});

describe('formats and validation (PRD 12.1, S2)', () => {
  test('money, dates, slots', () => {
    expect(money(265)).toBe('R265.00');
    expect(dateLabel('2026-10-29')).toBe('Thu 29 Oct');
    expect(dateLabel('2026-10-29', true)).toBe('Thu 29 Oct 2026');
    expect(dateTimeLabel('2026-10-26T07:30:00Z')).toBe('Mon 26 Oct, 09:30');
    expect(slotLabel('08:00-11:00')).toBe('08:00–11:00');
  });
  test('South African cell numbers', () => {
    expect(normalisePhone('082 555 0142')).toBe('+27825550142');
    expect(normalisePhone('+27825550142')).toBe('+27825550142');
    expect(normalisePhone('082 12')).toBeNull();
    expect(phoneLabel('+27825550142')).toBe('082 555 0142');
  });
  test('password rule', () => {
    expect(validPassword('abcdefg1')).toBe(true);
    expect(validPassword('abcdefgh')).toBe(false);
    expect(validPassword('abc1')).toBe(false);
  });
  test('database codes map to exact PRD messages', () => {
    expect(messageFor({ message: 'SLOT_FULL' })).toBe('That slot just filled up. Choose another.');
    expect(messageFor({ message: 'TOO_LATE_TO_CANCEL' })).toBe("It's too late to cancel this pickup.");
    expect(messageFor({ message: 'boom' })).toBe('Something went wrong. Try again.');
  });
});
