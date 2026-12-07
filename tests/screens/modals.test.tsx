// M4 Rate Service (US10) and M5 Confirm Delivery (US8)
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ConfirmDeliverySheet, RateDialog } from '@/components/modals';

describe('M4 Rate Service', () => {
  test('Submit is disabled until a star is chosen, then sends stars and comment', async () => {
    const onSubmit = jest.fn();
    await render(<RateDialog visible loading={false} onSubmit={onSubmit} onClose={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();

    await fireEvent.press(screen.getByRole('radio', { name: '4 stars' }));
    await fireEvent.changeText(screen.getByLabelText('Comment (optional)'), 'Like new!');
    await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledWith(4, 'Like new!');
  });

  test('re-opening the dialog clears the previous rating', async () => {
    const props = { loading: false, onSubmit: jest.fn(), onClose: jest.fn() };
    const view = await render(<RateDialog visible {...props} />);
    await fireEvent.press(screen.getByRole('radio', { name: '2 stars' }));
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();

    await view.rerender(<RateDialog visible={false} {...props} />);
    await view.rerender(<RateDialog visible {...props} />);
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  });
});

describe('M5 Confirm Delivery', () => {
  const props = { visible: true, amount: 265, orderNumber: 1001, loading: false, onClose: jest.fn() };

  test('shows the amount due and needs a payment method before confirming', async () => {
    const onConfirm = jest.fn();
    await render(<ConfirmDeliverySheet {...props} onConfirm={onConfirm} />);
    expect(screen.getByText('Amount due: R265.00')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Payment received and delivered' })).toBeDisabled();

    await fireEvent.press(screen.getByText('Cash'));
    await fireEvent.press(screen.getByRole('button', { name: 'Payment received and delivered' }));
    expect(onConfirm).toHaveBeenCalledWith('cash');
  });

  test('EFT shows the payment reference to check', async () => {
    await render(<ConfirmDeliverySheet {...props} onConfirm={jest.fn()} />);
    await fireEvent.press(screen.getByText('EFT'));
    expect(screen.getByText("Only confirm after you've seen proof of payment with reference SOLE1001.")).toBeOnTheScreen();
  });

  test('Customer has not paid blocks the delivery', async () => {
    const onConfirm = jest.fn();
    await render(<ConfirmDeliverySheet {...props} onConfirm={onConfirm} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Customer has not paid' }));
    expect(screen.getByText('Delivery not completed. Payment is needed.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Payment received and delivered' })).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
