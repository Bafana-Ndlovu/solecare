// S3 Log In (US2)
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Banner, Button, Field, Header, LinkText, Screen } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { MESSAGES } from '@/lib/errors';
import { markLoggedIn } from '@/lib/local';
import { supabase } from '@/lib/supabase';

type LoginError = 'wrong' | 'unverified' | 'locked' | 'unknown' | null;

export default function LogIn() {
  const online = useOnline();
  const { verify, reset } = useLocalSearchParams<{ verify?: string; reset?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoginError>(null);
  const [resent, setResent] = useState(false);

  async function logIn() {
    const cleanEmail = email.trim().toLowerCase();
    setLoading(true);
    setError(null);
    try {
      const { data: lockedUntil } = await supabase.rpc('login_locked_until', { p_email: cleanEmail });
      if (lockedUntil) {
        setError('locked');
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (authError) {
        if (/not confirmed/i.test(authError.message)) {
          setError('unverified');
        } else if (/invalid/i.test(authError.message)) {
          const { data: nowLocked } = await supabase.rpc('record_login_result', { p_email: cleanEmail, p_success: false });
          setError(nowLocked ? 'locked' : 'wrong');
        } else {
          setError('unknown');
        }
        return;
      }
      await supabase.rpc('record_login_result', { p_email: cleanEmail, p_success: true });
      await markLoggedIn();
      router.replace('/');
    } catch {
      setError('unknown');
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase() });
    setResent(true);
  }

  return (
    <Screen header={<Header title="Log in" />} footer={<LinkText prefix="New here?" label="Create account" onPress={() => router.replace('/sign-up')} />}>
      {verify ? <Banner kind="info" text="Check your email and tap the link to verify your account." /> : null}
      {reset ? <Banner kind="info" text="Password updated. Log in with your new password." /> : null}
      <Field label="Email" placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Password" placeholder="Password" value={password} onChangeText={setPassword} secure autoCapitalize="none" />

      {error === 'wrong' ? <Banner kind="error" text={MESSAGES.wrongLogin} /> : null}
      {error === 'locked' ? <Banner kind="warning" text="Too many attempts. Try again in 15 minutes." /> : null}
      {error === 'unknown' ? <Banner kind="error" text={MESSAGES.unknown} /> : null}
      {error === 'unverified' ? (
        <Banner
          kind="warning"
          text={resent ? 'Email sent. Check your inbox.' : 'Please verify your email first.'}
          action={resent ? undefined : <Text onPress={resend} className="font-semibold text-small text-teal">Resend email</Text>}
        />
      ) : null}

      <Button label="Log in" loading={loading} disabled={!email || !password || !online} onPress={logIn} />
      <LinkText label="Forgot password?" onPress={() => router.push('/forgot-password')} />
    </Screen>
  );
}
