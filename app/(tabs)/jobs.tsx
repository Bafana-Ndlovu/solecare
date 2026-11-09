// S9 Jobs (US4): only jobs that still need action, earliest first
import { router, useFocusEffect } from 'expo-router';
import { ClipboardList } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { JobCard, type Job } from '@/components/cards';
import { EmptyState, ErrorState, OfflineBanner, Placeholder, TabTitle } from '@/components/ui';
import { useAuth } from '@/hooks/auth';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const SELECT =
  '*, pairs(id), notifications(id, text, is_read, created_at, order_id), customer:profiles!orders_customer_id_fkey(full_name), suburb:suburbs(name)';

export default function Jobs() {
  const { session } = useAuth();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from('orders')
      .select(SELECT)
      .eq('runner_id', session.user.id)
      .in('status', ['booked', 'ready_for_delivery', 'out_for_delivery'])
      .order('pickup_date', { ascending: true })
      .order('pickup_slot', { ascending: true })
      .limit(50);
    if (error) {
      setFailed(true); // keeps the last loaded jobs visible when offline
      return;
    }
    setFailed(false);
    setJobs((data as unknown as Job[]) ?? []);
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <OfflineBanner />
      <TabTitle title="My jobs" />
      <View className="flex-1 px-4 pt-3">
        {jobs === null && !failed ? (
          <Placeholder rows={3} />
        ) : failed && jobs === null ? (
          <ErrorState onRetry={load} />
        ) : jobs && jobs.length === 0 ? (
          <EmptyState icon={<ClipboardList size={28} color={colors.teal} />} text="No jobs assigned yet. Check back later." />
        ) : (
          <FlatList
            data={jobs ?? []}
            keyExtractor={(j) => j.id}
            renderItem={({ item }) => <JobCard job={item} onPress={() => router.push(`/job/${item.id}`)} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                colors={[colors.teal]}
                onRefresh={async () => {
                  setRefreshing(true);
                  await load();
                  setRefreshing(false);
                }}
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}
