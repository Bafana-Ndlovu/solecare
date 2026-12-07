// S3 Log In (US2): button state, wrong password, lock-out, unverified email, success
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import LogIn from '@/app/(auth)/log-in';
import { MESSAGES } from '@/lib/errors';
import { resetSupabase, supabase } from './supabaseMock';

jest.mock('@/lib/local', () => ({ markLoggedIn: jest.fn(() => Promise.resolve()) }));

beforeEach(() => {
  resetSupabase();
  jest.clearAllMocks();
});

async function fillAndSubmit(email = 'Lindiwe.Zulu@example.com ', password = 'secret123') {
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
}

test('Log in button stays disabled until email and password are filled in', async () => {
  await render(<LogIn />);
  expect(screen.getByRole('button', { name: 'Log in' })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Email'), 'lindiwe.zulu@example.com');
  expect(screen.getByRole('button', { name: 'Log in' })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Password'), 'secret123');
  expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
});

test('successful log-in trims and lower-cases the email, then opens the app', async () => {
  await render(<LogIn />);
  await fillAndSubmit();
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
    email: 'lindiwe.zulu@example.com',
    password: 'secret123',
  });
  expect(supabase.rpc).toHaveBeenCalledWith('record_login_result', { p_email: 'lindiwe.zulu@example.com', p_success: true });
});

test('wrong password shows the PRD message and records the failed attempt', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } });
  await render(<LogIn />);
  await fillAndSubmit();
  expect(await screen.findByText(MESSAGES.wrongLogin)).toBeOnTheScreen();
  expect(supabase.rpc).toHaveBeenCalledWith('record_login_result', { p_email: 'lindiwe.zulu@example.com', p_success: false });
  expect(router.replace).not.toHaveBeenCalled();
});

test('a locked account is refused before the password is checked', async () => {
  supabase.rpc.mockImplementation((fn: string) =>
    Promise.resolve({ data: fn === 'login_locked_until' ? '2026-12-07T15:00:00Z' : null, error: null }),
  );
  await render(<LogIn />);
  await fillAndSubmit();
  expect(await screen.findByText('Too many attempts. Try again in 15 minutes.')).toBeOnTheScreen();
  expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled();
});

test('unverified email can resend the verification email', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Email not confirmed' } });
  await render(<LogIn />);
  await fillAndSubmit();
  expect(await screen.findByText('Please verify your email first.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Resend email'));
  expect(await screen.findByText('Email sent. Check your inbox.')).toBeOnTheScreen();
  expect(supabase.auth.resend).toHaveBeenCalledWith({ type: 'signup', email: 'lindiwe.zulu@example.com' });
});
