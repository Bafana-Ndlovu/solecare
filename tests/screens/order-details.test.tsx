// S7 Order Details (US6, US7, US9, US10; BR5): timeline, photos, cancel, rate/report, error state
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import OrderDetails from '@/app/order/[id]';
import { MESSAGES } from '@/lib/errors';
import { resetSupabase, setTable, supabase } from './supabaseMock';

const mockToast = jest.fn();
jest.mock('@/hooks/toast', () => ({ useToast: () => mockToast }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('@/lib/photo', () => ({
  signedUrls: jest.fn((paths: string[]) => Promise.resolve(Object.fromEntries(paths.map((p) => [p, `https://example.com/${p}`])))),
}));

// Only Date is faked: Mon 7 Dec 2026, 12:00 in Durban (SAST)
const ASYNC = ['setTimeout', 'setInterval', 'setImmediate', 'nextTick', 'queueMicrotask', 'clearTimeout', 'clearInterval', 'clearImmediate'] as const;
beforeAll(() => {
  jest.useFakeTimers({ doNotFake: [...ASYNC] });
  jest.setSystemTime(new Date('2026-12-07T10:00:00Z'));
});
afterAll(() => jest.useRealTimers());

const PHOTOS = ['top', 'outer_side', 'sole', 'inside'].map((t, i) => ({
  id: `ph${i}`,
  photo_type: t,
  storage_path: `orders/o1/p1/${t}.jpg`,
  damage_note: null,
}));

function order(overrides: object = {}) {
  return {
    id: 'o1',
    order_number: 1001,
    status: 'booked',
    pickup_date: '2026-12-10',
    pickup_slot: '08:00-11:00',
    street: '12 Jacaranda Road',
    suburb_id: 'suburb-1',
    runner_id: null,
    subtotal: 230,
    delivery_fee: 35,
    total: 265,
    payment_status: 'unpaid',
    payment_method: null,
    is_late: false,
    created_at: '2026-12-06T16:17:00Z',
    collected_at: null,
    cleaning_at: null,
    ready_at: null,
    out_for_delivery_at: null,
    delivered_at: null,
    cancelled_at: null,
    cancel_reason: null,
    pairs: [
      { id: 'p1', position: 1, tag: 'SC-00001', name: 'White Air Force 1', tier: 'deep', price: 140, pair_status: 'waiting', pair_photos: [] },
      { id: 'p2', position: 2, tag: 'SC-00002', name: 'Grey New Balance 574', tier: 'basic', price: 90, pair_status: 'waiting', pair_photos: [] },
    ],
    ...overrides,
  };
}

const deliveredOrder = () =>
  order({
    status: 'delivered',
    payment_status: 'paid',
    payment_method: 'cash',
    collected_at: '2026-12-07T07:59:00Z',
    cleaning_at: '2026-12-07T08:02:00Z',
    ready_at: '2026-12-07T08:02:30Z',
    out_for_delivery_at: '2026-12-07T08:04:00Z',
    delivered_at: '2026-12-07T08:07:00Z',
    pairs: [
      { id: 'p1', position: 1, tag: 'SC-00001', name: 'White Air Force 1', tier: 'deep', price: 140, pair_status: 'photographed', pair_photos: PHOTOS },
    ],
  });

beforeEach(() => {
  resetSupabase();
  jest.clearAllMocks();
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'o1' });
  setTable('suburbs', { data: { name: 'Glenwood' }, error: null });
  setTable('reports', { data: null, error: null });
  setTable('ratings', { data: null, error: null });
  setTable('payment_settings', { data: null, error: null });
});

test('a booked order shows the timeline, pickup details and the photo placeholder (T-US7-2, T-US6-2)', async () => {
  setTable('orders', { data: order(), error: null });
  await render(<OrderDetails />);

  expect(await screen.findByText('Thu 10 Dec · 08:00–11:00')).toBeOnTheScreen();
  expect(screen.getByText('12 Jacaranda Road, Glenwood')).toBeOnTheScreen();
  for (const step of ['Collected', 'Cleaning', 'Ready for delivery', 'Out for delivery', 'Delivered']) {
    expect(screen.getByText(step)).toBeOnTheScreen();
  }
  expect(screen.getByText('Photos appear here after pickup.')).toBeOnTheScreen();
  expect(screen.getByText('SC-00001')).toBeOnTheScreen();
  // opening the order clears its notification dot
  expect(supabase.rpc).toHaveBeenCalledWith('mark_order_read', { p_order_id: 'o1' });
});

test('a booked order more than 2 hours before pickup can be cancelled (BR5)', async () => {
  setTable('orders', { data: order(), error: null });
  await render(<OrderDetails />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Cancel order' }));

  expect(screen.getByText('Order #1001 will be cancelled.')).toBeOnTheScreen();
  const confirm = screen.getAllByRole('button', { name: 'Cancel order' }).at(-1)!;
  await fireEvent.press(confirm);

  await waitFor(() => expect(router.back).toHaveBeenCalled());
  expect(supabase.rpc).toHaveBeenCalledWith('cancel_order', { p_order_id: 'o1' });
  expect(mockToast).toHaveBeenCalledWith('Order cancelled');
});

test('a delivered order shows every timeline time, the photos, "Total paid" and Rate / Report (T-US6-1, T-US7-2)', async () => {
  setTable('orders', { data: deliveredOrder(), error: null });
  await render(<OrderDetails />);

  expect(await screen.findByText('Mon 7 Dec, 10:07')).toBeOnTheScreen(); // delivered, in SAST
  expect(screen.getByText('Total paid')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Rate this clean' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Report a problem' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull();

  // tap the pair to see its 4 photos
  await fireEvent.press(screen.getByText('White Air Force 1'));
  for (const label of ['Top', 'Outer side', 'Sole', 'Inside']) {
    expect(await screen.findByRole('imagebutton', { name: `${label} photo of SC-00001` })).toBeOnTheScreen();
  }
});

test('rating a delivered order saves the stars and shows "Thanks for rating" (T-US10-1)', async () => {
  setTable('orders', { data: deliveredOrder(), error: null });
  await render(<OrderDetails />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Rate this clean' }));
  await fireEvent.press(screen.getByRole('radio', { name: '5 stars' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));

  await waitFor(() => expect(mockToast).toHaveBeenCalledWith('Thanks for rating'));
  expect(supabase.rpc).toHaveBeenCalledWith('submit_rating', expect.objectContaining({ p_order_id: 'o1', p_stars: 5 }));
});

test('shows the error state with Try again when the order cannot load', async () => {
  setTable('orders', { data: null, error: { message: 'network' } });
  await render(<OrderDetails />);
  expect(await screen.findByText(MESSAGES.unknown)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
});
