import { Package, Truck } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { LateChip, SmallChip, StatusChip } from '@/components/chips';
import { dateLabel, firstName, money, pluralPairs, slotLabel } from '@/lib/format';
import { colors } from '@/lib/theme';
import type { Notification, Order } from '@/lib/types';

export function latestUnread(notifications?: Notification[]): Notification | null {
  const unread = (notifications ?? []).filter((n) => !n.is_read);
  unread.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return unread[0] ?? null;
}

function UnreadLine({ notification }: { notification: Notification | null }) {
  if (!notification) return null;
  return (
    <View className="mt-3 flex-row items-center border-t border-line pt-3">
      <View accessibilityLabel="Unread update" className="h-2 w-2 rounded-full bg-danger" />
      <Text numberOfLines={2} className="ml-2 flex-1 text-small text-ink">
        {notification.text}
      </Text>
    </View>
  );
}

/** Order card (S5) */
export function OrderCard({ order, onPress }: { order: Order; onPress: () => void }) {
  const pairs = order.pairs?.length ?? 0;
  const slot = order.status === 'delivered' && order.delivered_at
    ? dateLabel(order.delivered_at)
    : `${dateLabel(order.pickup_date)}, ${slotLabel(order.pickup_slot)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.order_number}`}
      onPress={onPress}
      className="mb-3 rounded-xl border border-line bg-card p-4"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-bold text-body text-ink">{`Order #${order.order_number}`}</Text>
        <View className="flex-row items-center">
          <StatusChip status={order.status} />
          {order.is_late && order.status !== 'delivered' ? <LateChip /> : null}
        </View>
      </View>
      <Text className="mt-1 text-small text-muted">{`${pluralPairs(pairs)} · ${slot}`}</Text>
      <Text className="mt-1 font-semibold text-body text-teal">{money(order.total)}</Text>
      <UnreadLine notification={latestUnread(order.notifications)} />
    </Pressable>
  );
}

export interface Job extends Order {
  customer: { full_name: string } | null;
}

/** Job card (S9) */
export function JobCard({ job, onPress }: { job: Job; onPress: () => void }) {
  const isPickup = job.status === 'booked';
  const unread = latestUnread(job.notifications);
  const isNew = (job.notifications ?? []).some((n) => !n.is_read && n.text.startsWith('New job'));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isPickup ? 'Pickup' : 'Delivery'} job, order ${job.order_number}`}
      onPress={onPress}
      className="mb-3 rounded-xl border border-line bg-card p-4"
    >
      <View className="flex-row items-center justify-between">
        <SmallChip
          text={isPickup ? 'Pickup' : 'Delivery'}
          icon={isPickup ? <Package size={14} color={colors.teal} /> : <Truck size={14} color={colors.teal} />}
        />
        {isNew ? <SmallChip text="New" tone="warning" /> : null}
      </View>
      <Text className="mt-2 font-semibold text-body text-ink">
        {isPickup
          ? `${dateLabel(job.pickup_date)} · ${slotLabel(job.pickup_slot)}`
          : job.status === 'out_for_delivery'
            ? 'Out for delivery'
            : `Ready since ${job.ready_at ? dateLabel(job.ready_at) : ''}`}
      </Text>
      <Text className="mt-1 text-small text-muted">
        {`${job.customer ? firstName(job.customer.full_name) : 'Customer'} · ${job.suburb?.name ?? ''}`}
      </Text>
      <Text className="mt-1 text-small text-muted">{pluralPairs(job.pairs?.length ?? 0)}</Text>
      {unread && !isNew ? <UnreadLine notification={unread} /> : null}
    </Pressable>
  );
}
