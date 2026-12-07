// S4 Forgot Password, step 1: request a reset link (US2)
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Banner, Button, Field, Header, LinkText, Screen } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { MESSAGES } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { validEmail } from '@/lib/validation';

export default function ForgotPassword() {
  const online = useOnline();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [state, setState] = useState<'idle' | 'sent' | 'error'>('idle');

  async function send() {
    setLoading(true);
    setState('idle');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: Linking.createURL('reset-password'),
    });
    setLoading(false);
    // Never reveal whether the account exists (T-US2-3): only real connection/server errors show
    setState(error && !/not found|user/i.test(error.message) ? 'error' : 'sent');
  }

  return (
    <Screen header={<Header title="Reset password" />}>
      {state === 'sent' ? <Banner kind="info" text="If an account exists for this email, we've sent a reset link." /> : null}
      <Text className="mb-4 text-body text-muted">{"Enter your email and we'll send you a reset link."}</Text>
      <Field label="Email" placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <Button label="Send link" loading={loading} disabled={!validEmail(email) || !online} onPress={send} />
      {state === 'error' ? (
        <Banner kind="error" text={MESSAGES.unknown} action={<Text onPress={send} className="font-semibold text-small text-teal">Try again</Text>} />
      ) : null}
      <LinkText label="Back to log in" onPress={() => router.replace('/log-in')} />
    </Screen>
  );
}
