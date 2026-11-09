import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/hooks/auth';

export default function AuthLayout() {
  const { ready, session, profile } = useAuth();
  // Already logged in: go home (the reset-password screen handles its own temporary session)
  if (ready && session && profile) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FFFFFF' } }} />;
}
