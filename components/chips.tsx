// Status chip (PRD 8.3): icon plus text, never colour alone. Late chip: amber, not a status (BR9).
import {
  CalendarCheck,
  CircleCheck,
  CircleX,
  Clock,
  PackageCheck,
  Sparkles,
  Truck,
  ShoppingBag,
} from 'lucide-react-native';
import { Text, View } from 'react-native';

import { STATUS_LABEL } from '@/lib/format';
import { colors } from '@/lib/theme';
import type { OrderStatus } from '@/lib/types';

const ICONS: Record<OrderStatus, typeof Clock> = {
  booked: CalendarCheck,
  collected: ShoppingBag,
  cleaning: Sparkles,
  ready_for_delivery: PackageCheck,
  out_for_delivery: Truck,
  delivered: CircleCheck,
  cancelled: CircleX,
};

export function StatusChip({ status }: { status: OrderStatus }) {
  const Icon = ICONS[status];
  const muted = status === 'cancelled';
  return (
    <View
      accessibilityLabel={`Status: ${STATUS_LABEL[status]}`}
      className={`flex-row items-center rounded-full px-2.5 py-1 ${muted ? 'bg-card' : 'bg-teal-light'}`}
    >
      <Icon size={14} color={muted ? colors.muted : colors.teal} />
      <Text className={`ml-1 font-semibold text-small ${muted ? 'text-muted' : 'text-teal'}`}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

export function LateChip() {
  return (
    <View accessibilityLabel="Late" className="ml-2 flex-row items-center rounded-full border border-warning bg-white px-2.5 py-1">
      <Clock size={14} color={colors.warning} />
      <Text className="ml-1 font-semibold text-small text-warning">Late</Text>
    </View>
  );
}

export function SmallChip({ text, tone = 'teal', icon }: { text: string; tone?: 'teal' | 'muted' | 'warning'; icon?: React.ReactNode }) {
  const box = tone === 'teal' ? 'bg-teal-light' : tone === 'warning' ? 'bg-white border border-warning' : 'bg-card';
  const txt = tone === 'teal' ? 'text-teal' : tone === 'warning' ? 'text-warning' : 'text-muted';
  return (
    <View className={`flex-row items-center rounded-full px-2.5 py-1 ${box}`}>
      {icon}
      <Text className={`font-semibold text-small ${txt} ${icon ? 'ml-1' : ''}`}>{text}</Text>
    </View>
  );
}
