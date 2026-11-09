// S4 Forgot Password, step 2: "Set new password", opened from the email link (T-US2-5, T-US2-6)
// Link format: solecare://reset-password?code=...
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button, Field, Header, Screen } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { clearLoggedIn } from '@/lib/local';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import { MSG, validPassword } from '@/lib/validation';

export default function ResetPassword() {
  const online = useOnline();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [phase, setPhase] = useState<'checking' | 'ready' | 'expired'>('checking');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (!code) return setPhase('expired');
      const { error } = await supabase.auth.exchangeCodeForSession(String(code));
      setPhase(error ? 'expired' : 'ready');
    })();
  }, [code]);

  async function save() {
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) return setPhase('expired');
    await supabase.auth.signOut();
    await clearLoggedIn();
    router.replace({ pathname: '/log-in', params: { reset: '1' } });
  }

  if (phase === 'checking') {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator color={colors.teal} />
      </View>
    );
  }

  if (phase === 'expired') {
    return (
      <Screen header={<Header title="Reset password" back={false} />}>
        <Text className="mb-6 text-body text-ink">This link has expired. Request a new one.</Text>
        <Button label="Send new link" onPress={() => router.replace('/forgot-password')} />
      </Screen>
    );
  }

  return (
    <Screen header={<Header title="Set new password" back={false} />}>
      <Field
        label="New password"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        onBlur={() => setTouched(true)}
        error={touched && !validPassword(password) ? MSG.password : null}
        helper={MSG.password}
        secure
        autoCapitalize="none"
      />
      <Button label="Save password" loading={saving} disabled={!validPassword(password) || !online} onPress={save} />
    </Screen>
  );
}
