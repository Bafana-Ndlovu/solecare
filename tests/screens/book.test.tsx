// S6 Book Pickup (US3; BR1–BR4, BR13): button state, price summary, slot states, booking, server errors
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import BookPickup from '@/app/book';
import { resetSupabase, setTable, supabase } from './supabaseMock';

const mockToast = jest.fn();
jest.mock('@/hooks/toast', () => ({ useToast: () => mockToast }));
jest.mock('@/hooks/auth', () => ({
  useAuth: () => ({ profile: { suburb_id: 'suburb-1', street: '12 Jacaranda Road', delivery_notes: 'Blue gate, ring twice' } }),
}));
jest.mock('@/lib/local', () => ({
  loadBookingDraft: jest.fn(() => Promise.resolve(null)),
  saveBookingDraft: jest.fn(() => Promise.resolve()),
}));

// Only Date is faked: Mon 7 Dec 2026, 22:00 in Durban (SAST). The date chips start tomorrow, Tue 8 Dec.
const ASYNC = ['setTimeout', 'setInterval', 'setImmediate', 'nextTick', 'queueMicrotask', 'clearTimeout', 'clearInterval', 'clearImmediate'] as const;
beforeAll(() => {
  jest.useFakeTimers({ doNotFake: [...ASYNC] });
  jest.setSystemTime(new Date('2026-12-07T20:00:00Z'));
});
afterAll(() => jest.useRealTimers());

function slotCounts(rows: { pickup_date: string; pickup_slot: string; booked: number }[] = []) {
  supabase.rpc.mockImplementation((fn: string) =>
    Promise.resolve(fn === 'slot_availability' ? { data: rows, error: null } : { data: null, error: null }),
  );
}

beforeEach(() => {
  resetSupabase();
  jest.clearAllMocks();
  setTable('closed_dates', { data: [], error: null });
  setTable('suburbs', { data: { name: 'Glenwood' }, error: null });
  slotCounts();
});

const bookButton = () => screen.getByRole('button', { name: 'Book pickup' });

async function fillOnePair(name = 'White Air Force 1') {
  await fireEvent.changeText(screen.getByLabelText('Pair 1 name'), name);
}

test('shows the address and starts with Book pickup disabled', async () => {
  await render(<BookPickup />);
  expect(await screen.findByText('Glenwood')).toBeOnTheScreen();
  expect(screen.getByText('12 Jacaranda Road')).toBeOnTheScreen();
  expect(bookButton()).toBeDisabled();
});

test('needs a pair name, a date and a slot before booking', async () => {
  await render(<BookPickup />);
  await screen.findByText('Wed 9 Dec');

  await fillOnePair();
  expect(bookButton()).toBeDisabled();
  await fireEvent.press(screen.getByRole('radio', { name: 'Wed 9 Dec, Available' }));
  expect(bookButton()).toBeDisabled();
  await fireEvent.press(screen.getByRole('radio', { name: '08:00–11:00, Morning' }));
  expect(bookButton()).toBeEnabled();
});

test('price summary adds the tiers and the R35 delivery fee (BR1, BR2)', async () => {
  await render(<BookPickup />);
  await screen.findByText('Wed 9 Dec');
  await fillOnePair();
  await fireEvent.press(screen.getByRole('radio', { name: 'Deep R140' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Add another pair' }));
  await fireEvent.changeText(screen.getByLabelText('Pair 2 name'), 'Black Vans');

  // Deep R140 + Basic R90 = R230, + R35 delivery = R265
  expect(screen.getByText('R230.00')).toBeOnTheScreen();
  expect(screen.getByText('R35.00')).toBeOnTheScreen();
  expect(screen.getByText('R265.00')).toBeOnTheScreen();
});

test('slot states: too soon (12-hour rule), full (BR4) and Sunday closed', async () => {
  slotCounts([{ pickup_date: '2026-12-09', pickup_slot: '08:00-11:00', booked: 8 }]);
  await render(<BookPickup />);
  await screen.findByText('Tue 8 Dec');

  // Sunday is not a working day
  expect(screen.getByRole('radio', { name: 'Sun 13 Dec, Closed' })).toBeDisabled();

  // Tomorrow 08:00 starts in 10 hours: too soon. 11:00 starts in 13 hours: open.
  await fireEvent.press(screen.getByRole('radio', { name: 'Tue 8 Dec, Tomorrow' }));
  expect(screen.getByRole('radio', { name: '08:00–11:00, Too soon' })).toBeDisabled();
  expect(screen.getByRole('radio', { name: '11:00–14:00, Midday' })).toBeEnabled();

  // Wed 9 Dec 08:00 already has 8 bookings: full
  await fireEvent.press(screen.getByRole('radio', { name: 'Wed 9 Dec, Available' }));
  expect(screen.getByRole('radio', { name: '08:00–11:00, Full' })).toBeDisabled();
});

test('books the pickup, shows "Pickup booked" and goes back to My orders', async () => {
  await render(<BookPickup />);
  await screen.findByText('Wed 9 Dec');
  await fillOnePair('  White Air Force 1  ');
  await fireEvent.press(screen.getByRole('radio', { name: 'Wed 9 Dec, Available' }));
  await fireEvent.press(screen.getByRole('radio', { name: '08:00–11:00, Morning' }));
  await fireEvent.press(bookButton());

  await waitFor(() => expect(router.back).toHaveBeenCalled());
  expect(supabase.rpc).toHaveBeenCalledWith('book_order', {
    p_pickup_date: '2026-12-09',
    p_pickup_slot: '08:00-11:00',
    p_pairs: [{ name: 'White Air Force 1', tier: 'basic' }],
  });
  expect(mockToast).toHaveBeenCalledWith('Pickup booked');
});

test('if the slot fills up while booking, shows the message and clears the slot', async () => {
  supabase.rpc.mockImplementation((fn: string) =>
    Promise.resolve(
      fn === 'book_order'
        ? { data: null, error: { message: 'SLOT_FULL' } }
        : { data: fn === 'slot_availability' ? [] : null, error: null },
    ),
  );
  await render(<BookPickup />);
  await screen.findByText('Wed 9 Dec');
  await fillOnePair();
  await fireEvent.press(screen.getByRole('radio', { name: 'Wed 9 Dec, Available' }));
  await fireEvent.press(screen.getByRole('radio', { name: '08:00–11:00, Morning' }));
  await fireEvent.press(bookButton());

  expect(await screen.findByText('That slot just filled up. Choose another.')).toBeOnTheScreen();
  expect(bookButton()).toBeDisabled();
  expect(router.back).not.toHaveBeenCalled();
});
