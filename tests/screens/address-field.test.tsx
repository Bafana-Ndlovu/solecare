// Street address suggestions on S2 Sign up / S8 Profile (components/AddressField.tsx)
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useState } from 'react';

import { AddressField } from '@/components/AddressField';
import { resetSupabase, setTable } from './supabaseMock';

const photon = (features: object[]) => ({ ok: true, json: async () => ({ features }) }) as Response;

const onSuburbFound = jest.fn();
function Harness() {
  const [street, setStreet] = useState('');
  return <AddressField value={street} onChangeText={setStreet} onSuburbFound={onSuburbFound} />;
}

beforeEach(() => {
  resetSupabase();
  jest.clearAllMocks();
  setTable('suburbs', {
    data: [
      { id: 'suburb-glenwood', name: 'Glenwood', is_active: true },
      { id: 'suburb-berea', name: 'Berea', is_active: true },
    ],
    error: null,
  });
  global.fetch = jest.fn().mockResolvedValue(
    photon([
      { properties: { housenumber: '12', street: 'Jacaranda Road', district: 'Glenwood', city: 'Durban', countrycode: 'ZA' } },
      { properties: { housenumber: '12', street: 'Jacaranda Avenue', locality: 'Umbilo', city: 'Durban', countrycode: 'ZA' } },
    ]),
  );
});

test('shows suggestions while typing and fills the street when one is tapped', async () => {
  await render(<Harness />);
  await fireEvent.changeText(screen.getByLabelText('Street address'), '12 Jacar');

  const pick = await screen.findByRole('button', { name: '12 Jacaranda Road, Glenwood, Durban' });
  expect(screen.getByText('Suggestions © OpenStreetMap')).toBeOnTheScreen();
  await fireEvent.press(pick);

  expect(screen.getByLabelText('Street address').props.value).toBe('12 Jacaranda Road');
  expect(screen.queryByText('Suggestions © OpenStreetMap')).toBeNull();
  // Glenwood is an active SoleCare suburb, so it is selected too
  await waitFor(() => expect(onSuburbFound).toHaveBeenCalledWith('suburb-glenwood'));
});

test('an address outside the service area fills the street but does not pick a suburb', async () => {
  await render(<Harness />);
  await fireEvent.changeText(screen.getByLabelText('Street address'), '12 Jacar');
  await fireEvent.press(await screen.findByRole('button', { name: '12 Jacaranda Avenue, Umbilo, Durban' }));

  expect(screen.getByLabelText('Street address').props.value).toBe('12 Jacaranda Avenue');
  await new Promise((r) => setTimeout(r, 50));
  expect(onSuburbFound).not.toHaveBeenCalled();
});

test('if suggestions fail, the field still works as a normal text box', async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error('offline'));
  await render(<Harness />);
  await fireEvent.changeText(screen.getByLabelText('Street address'), '1023 Kangela Street');
  await new Promise((r) => setTimeout(r, 500));

  expect(screen.getByLabelText('Street address').props.value).toBe('1023 Kangela Street');
  expect(screen.queryByText('Suggestions © OpenStreetMap')).toBeNull();
});
