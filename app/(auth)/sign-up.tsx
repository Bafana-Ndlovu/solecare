// S2 Sign Up (US1)
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Text } from 'react-native';

import { AddressField } from '@/components/AddressField';
import { SuburbPicker } from '@/components/SuburbPicker';
import { Banner, Button, Checkbox, Field, Header, LinkText, Screen } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { MESSAGES } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import {
  MSG,
  normalisePhone,
  validEmail,
  validFullName,
  validPassword,
  validStreet,
} from '@/lib/validation';

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';

export default function SignUp() {
  const online = useOnline();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', street: '', password: '' });
  const [suburbId, setSuburbId] = useState<string | null>(null);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<'exists' | 'unknown' | null>(null);

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));
  const touch = (key: string) => () => setTouched((t) => ({ ...t, [key]: true }));

  const errors = {
    fullName: validFullName(form.fullName) ? null : MSG.fullName,
    email: validEmail(form.email) ? null : MSG.email,
    phone: normalisePhone(form.phone) ? null : MSG.phone,
    street: validStreet(form.street) ? null : MSG.street,
    suburb: suburbId ? null : MSG.suburb,
    password: validPassword(form.password) ? null : MSG.password,
  };
  const valid = Object.values(errors).every((e) => e === null) && adult && consent;
  const show = (key: keyof typeof errors) => (touched[key] ? errors[key] : null);

  async function submit() {
    setLoading(true);
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email.trim().toLowerCase(),
      password: form.password,
      options: {
        data: {
          full_name: form.fullName.trim(),
          phone: normalisePhone(form.phone),
          street: form.street.trim(),
          suburb_id: suburbId,
          is_18_or_older: adult,
        },
      },
    });
    setLoading(false);
    // Supabase returns a user with no identities when the email is already registered
    if (!signUpError && data.user && (data.user.identities?.length ?? 0) === 0) {
      setError('exists');
      return;
    }
    if (signUpError) {
      setError(/already registered|already exists/i.test(signUpError.message) ? 'exists' : 'unknown');
      return;
    }
    await supabase.auth.signOut(); // log-in is refused until the email is verified
    router.replace({ pathname: '/log-in', params: { verify: '1' } });
  }

  return (
    <Screen
      header={<Header title="Create account" />}
      footer={
        <>
          <Button
            label="Sign up"
            loading={loading}
            loadingLabel="Creating account"
            disabled={!valid || !online}
            onPress={submit}
          />
          <LinkText prefix="Already have an account?" label="Log in" onPress={() => router.replace('/log-in')} />
        </>
      }
    >
      {error === 'exists' ? (
        <Banner
          kind="error"
          text="This email already has an account. Log in instead?"
          action={<Text onPress={() => router.replace('/log-in')} className="font-semibold text-small text-teal">Log in</Text>}
        />
      ) : null}
      {error === 'unknown' ? (
        <Banner kind="error" text={MESSAGES.unknown} action={<Text onPress={submit} className="font-semibold text-small text-teal">Try again</Text>} />
      ) : null}

      <Field label="Full name" placeholder="Full name" value={form.fullName} onChangeText={set('fullName')} onBlur={touch('fullName')} error={show('fullName')} autoComplete="name" />
      <Field label="Email" placeholder="Email" value={form.email} onChangeText={set('email')} onBlur={touch('email')} error={show('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Cell number" placeholder="082 123 4567" value={form.phone} onChangeText={set('phone')} onBlur={touch('phone')} error={show('phone')} keyboardType="phone-pad" autoComplete="tel" />
      <AddressField
        placeholder="12 Jacaranda Road"
        value={form.street}
        onChangeText={set('street')}
        onBlur={touch('street')}
        error={show('street')}
        onSuburbFound={(id) => {
          setSuburbId(id);
          setTouched((t) => ({ ...t, suburb: true }));
        }}
      />
      <SuburbPicker value={suburbId} onChange={(id) => { setSuburbId(id); setTouched((t) => ({ ...t, suburb: true })); }} error={show('suburb')} />
      <Field label="Password" placeholder="Password" value={form.password} onChangeText={set('password')} onBlur={touch('password')} error={show('password')} helper={MSG.password} secure autoCapitalize="none" />

      <Checkbox checked={adult} onChange={setAdult}>
        <Text className="text-body text-ink">I am 18 or older</Text>
      </Checkbox>
      <Checkbox checked={consent} onChange={setConsent}>
        <Text className="text-body text-ink">
          I agree to the{' '}
          <Text accessibilityRole="link" onPress={() => PRIVACY_URL && Linking.openURL(PRIVACY_URL)} className="font-semibold text-teal underline">
            Privacy Notice
          </Text>
        </Text>
      </Checkbox>
    </Screen>
  );
}
