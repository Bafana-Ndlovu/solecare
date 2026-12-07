// S2 Sign Up (US1): field errors, required checkboxes, phone normalising, duplicate email
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import SignUp from '@/app/(auth)/sign-up';
import { MSG } from '@/lib/validation';
import { resetSupabase, supabase } from './supabaseMock';

// The real picker loads suburbs from the database; a single button is enough here
jest.mock('@/components/SuburbPicker', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pressable, Text } = require('react-native');
  return {
    SuburbPicker: ({ onChange }: { onChange: (id: string) => void }) => (
      <Pressable accessibilityRole="button" onPress={() => onChange('suburb-1')}>
        <Text>Pick suburb</Text>
      </Pressable>
    ),
  };
});

beforeEach(() => {
  resetSupabase();
  jest.clearAllMocks();
});

async function fillValidForm() {
  await fireEvent.changeText(screen.getByLabelText('Full name'), 'Lindiwe Zulu');
  await fireEvent.changeText(screen.getByLabelText('Email'), 'Lindiwe.Zulu@example.com');
  await fireEvent.changeText(screen.getByLabelText('Cell number'), '082 123 4567');
  await fireEvent.changeText(screen.getByLabelText('Street address'), '12 Jacaranda Road');
  await fireEvent.press(screen.getByText('Pick suburb'));
  await fireEvent.changeText(screen.getByLabelText('Password'), 'sneakers1');
}

const signUpButton = () => screen.getByRole('button', { name: 'Sign up' });

test('shows a field error only after the customer leaves the field', async () => {
  await render(<SignUp />);
  expect(screen.queryByText(MSG.email)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Email'), 'not-an-email');
  await fireEvent(screen.getByLabelText('Email'), 'blur');
  expect(screen.getByText(MSG.email)).toBeOnTheScreen();
});

test('Sign up needs a valid form AND both checkboxes (18+ and Privacy Notice)', async () => {
  await render(<SignUp />);
  await fillValidForm();
  expect(signUpButton()).toBeDisabled();

  const [adult, consent] = screen.getAllByRole('checkbox');
  await fireEvent.press(adult);
  expect(signUpButton()).toBeDisabled();
  await fireEvent.press(consent);
  expect(signUpButton()).toBeEnabled();
});

test('creates the account with a +27 phone number and sends the user to verify their email', async () => {
  await render(<SignUp />);
  await fillValidForm();
  for (const box of screen.getAllByRole('checkbox')) await fireEvent.press(box);
  await fireEvent.press(signUpButton());

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/log-in', params: { verify: '1' } }));
  expect(supabase.auth.signUp).toHaveBeenCalledWith(
    expect.objectContaining({
      email: 'lindiwe.zulu@example.com',
      options: {
        data: expect.objectContaining({ full_name: 'Lindiwe Zulu', phone: '+27821234567', suburb_id: 'suburb-1', is_18_or_older: true }),
      },
    }),
  );
  expect(supabase.auth.signOut).toHaveBeenCalled();
});

test('an email that already has an account shows the log-in prompt', async () => {
  supabase.auth.signUp.mockResolvedValue({ data: { user: { identities: [] } }, error: null });
  await render(<SignUp />);
  await fillValidForm();
  for (const box of screen.getAllByRole('checkbox')) await fireEvent.press(box);
  await fireEvent.press(signUpButton());

  expect(await screen.findByText('This email already has an account. Log in instead?')).toBeOnTheScreen();
  expect(router.replace).not.toHaveBeenCalled();
});
