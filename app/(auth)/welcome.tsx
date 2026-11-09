// S1 Welcome
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SneakerIllustration, Wordmark } from '@/components/brand';
import { Banner, Button, OfflineBanner } from '@/components/ui';
import { useAuth } from '@/hooks/auth';
import { MESSAGES } from '@/lib/errors';

export default function Welcome() {
  const { expiredNotice, clearExpiredNotice } = useAuth();
  useEffect(() => () => clearExpiredNotice(), [clearExpiredNotice]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <OfflineBanner />
      <View className="flex-1 items-center justify-center px-4">
        <Wordmark />
        <View className="my-10">
          <SneakerIllustration />
        </View>
        <Text className="text-center font-bold text-title text-ink">Clean sneakers, collected from your door.</Text>
      </View>
      <View className="px-4 pb-4">
        {expiredNotice ? <Banner kind="info" text={MESSAGES.sessionExpired} /> : null}
        <Button label="Create account" onPress={() => router.push('/sign-up')} />
        <Button label="Log in" kind="secondary" className="mt-3" onPress={() => router.push('/log-in')} />
      </View>
    </SafeAreaView>
  );
}
