// S5 My Orders (US3, US7): loading states, empty state, order list, 3-active-orders limit
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import MyOrders from '@/app/(tabs)/orders';
import { MESSAGES } from '@/lib/errors';
import { resetSupabase, setTable } from './supabaseMock';

const order = (n: number, overrides: object = {}) => ({
  id: `order-${n}`,
  order_number: n,
  status: 'booked',
  pickup_date: '2026-12-08',
  pickup_slot: '08:00-11:00',
  total: 265,
  is_late: false,
  delivered_at: null,
  pairs: [{ id: 'p1' }, { id: 'p2' }],
  notifications: [],
  ...overrides,
});

beforeEach(() => {
  resetSupabase();
  jest.clearAllMocks();
});

test('a new customer sees the empty state with a Book a pickup button', async () => {
  setTable('orders', { data: [], error: null, count: 0 });
  await render(<MyOrders />);
  expect(await screen.findByText('No orders yet. Book your first pickup.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Book a pickup' }));
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/book'));
});

test('lists orders with number, status and total, and opens the order on tap', async () => {
  setTable('orders', { data: [order(1001), order(1002, { status: 'cleaning', total: 450 })], error: null });
  await render(<MyOrders />);
  expect(await screen.findByText('Order #1001')).toBeOnTheScreen();
  expect(screen.getByText('Order #1002')).toBeOnTheScreen();
  expect(screen.getByText('R265.00')).toBeOnTheScreen();
  expect(screen.getByText('Cleaning')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Order 1002' }));
  expect(router.push).toHaveBeenCalledWith('/order/order-1002');
});

test('a customer with 3 active orders cannot book another (BR3)', async () => {
  setTable('orders', { data: [order(1001), order(1002), order(1003)], error: null, count: 3 });
  await render(<MyOrders />);
  await screen.findByText('Order #1001');
  await fireEvent.press(screen.getByRole('button', { name: 'Book a pickup' }));
  expect(await screen.findByText('You already have 3 active orders. You can book again once one is delivered.')).toBeOnTheScreen();
  expect(router.push).not.toHaveBeenCalledWith('/book');
});

test('shows the error state with Try again when orders cannot load', async () => {
  setTable('orders', { data: null, error: { message: 'network' } });
  await render(<MyOrders />);
  expect(await screen.findByText(MESSAGES.unknown)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
});
