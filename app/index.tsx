// Entry: sends each person to the right home screen (S1, S5 for customers, S9 for Runners).
import { Redirect } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/hooks/auth';
import { colors } from '@/lib/theme';

export default function Index() {
  const { ready, session, profile, signOut } = useAuth();

  // Logged in but no profile (e.g. a Runner Admin hasn't finished setting up): not allowed in.
  const orphan = ready && !!session && !profile;
  useEffect(() => {
    if (!orphan) return;
    const t = setTimeout(() => signOut(), 1500); // give the profile a moment to load first
    return () => clearTimeout(t);
  }, [orphan, signOut]);

  if (!ready || orphan) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator color={colors.teal} />
      </View>
    );
  }
  if (!session) return <Redirect href="/welcome" />;
  return <Redirect href={profile?.role === 'runner' ? '/jobs' : '/orders'} />;
}
