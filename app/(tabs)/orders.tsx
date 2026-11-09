// S5 My Orders (US3, US7)
import { router, useFocusEffect } from 'expo-router';
import { Footprints } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OrderCard } from '@/components/cards';
import { Banner, Button, EmptyState, ErrorState, OfflineBanner, Placeholder, TabTitle } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { isActive, MAX_ACTIVE_ORDERS } from '@/lib/rules';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import type { Order } from '@/lib/types';

const PAGE = 20;
const SELECT = '*, pairs(id), notifications(id, text, is_read, created_at, order_id)';

export default function MyOrders() {
  const online = useOnline();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [limitMessage, setLimitMessage] = useState(false);

  const load = useCallback(async (from = 0) => {
    const { data, error } = await supabase
      .from('orders')
      .select(SELECT)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) {
      // offline: keep the last loaded Orders visible (PRD 12.1)
      setFailed((prev) => prev || from === 0);
      return;
    }
    setFailed(false);
    const rows = (data as Order[]) ?? [];
    setOrders((prev) => (from === 0 ? rows : [...(prev ?? []), ...rows]));
    setHasMore(rows.length === PAGE);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLimitMessage(false);
      load();
    }, [load]),
  );

  async function bookPickup() {
    const { count } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .not('status', 'in', '(delivered,cancelled)');
    if ((count ?? (orders ?? []).filter((o) => isActive(o.status)).length) >= MAX_ACTIVE_ORDERS) {
      setLimitMessage(true);
      return;
    }
    router.push('/book');
  }

  const bookButton = <Button label="Book a pickup" disabled={!online} onPress={bookPickup} />;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <OfflineBanner />
      <TabTitle title="My orders" />
      <View className="flex-1 px-4 pt-3">
        {limitMessage ? <Banner kind="warning" text="You already have 3 active orders. You can book again once one is delivered." /> : null}
        {orders === null && !failed ? (
          <Placeholder rows={3} />
        ) : failed && !orders ? (
          <ErrorState onRetry={() => load()} />
        ) : orders && orders.length === 0 ? (
          <EmptyState icon={<Footprints size={28} color={colors.teal} />} text="No orders yet. Book your first pickup." action={bookButton} />
        ) : (
          <FlatList
            data={orders ?? []}
            keyExtractor={(o) => o.id}
            renderItem={({ item }) => <OrderCard order={item} onPress={() => router.push(`/order/${item.id}`)} />}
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
            onEndReached={() => hasMore && load(orders?.length ?? 0)}
            onEndReachedThreshold={0.5}
          />
        )}
      </View>
      {orders && orders.length > 0 ? <View className="px-4 pb-3 pt-2">{bookButton}</View> : null}
    </SafeAreaView>
  );
}
