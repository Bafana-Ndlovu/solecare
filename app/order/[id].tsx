// S7 Order Details (US6, US7, US9, US10; BR5, BR9, BR11, BR12, BR15, BR18)
import * as Clipboard from 'expo-clipboard';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Check, ChevronDown, ChevronUp, Copy, Phone, Star } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';

import { LateChip, SmallChip, StatusChip } from '@/components/chips';
import { CancelOrderDialog, PhotoViewer, RateDialog, ReportSheet } from '@/components/modals';
import { Banner, Button, Card, ErrorState, Header, Placeholder, Screen, SectionTitle } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { useToast } from '@/hooks/toast';
import { messageFor } from '@/lib/errors';
import {
  CANCEL_REASON_LABEL,
  dateLabel,
  dateTimeLabel,
  eftReference,
  money,
  NOT_COLLECTED_LABEL,
  PHOTO_LABEL,
  REPORT_REASON_LABEL,
  REPORT_STATUS_LABEL,
  slotLabel,
  STATUS_LABEL,
  TIER_LABEL,
} from '@/lib/format';
import { signedUrls } from '@/lib/photo';
import { canCancel, canRate, canReport, TIMELINE } from '@/lib/rules';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import type { Order, Pair, PairPhoto, PaymentSettings, Rating, Report, ReportReason } from '@/lib/types';

interface Details {
  order: Order;
  report: Report | null;
  rating: Rating | null;
  runner: { full_name: string; phone: string } | null;
  payment: PaymentSettings | null;
  suburb: string;
}

const STAMP: Record<string, keyof Order> = {
  booked: 'created_at',
  collected: 'collected_at',
  cleaning: 'cleaning_at',
  ready_for_delivery: 'ready_at',
  out_for_delivery: 'out_for_delivery_at',
  delivered: 'delivered_at',
  cancelled: 'cancelled_at',
};

export default function OrderDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const online = useOnline();
  const toast = useToast();
  const [data, setData] = useState<Details | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<'cancel' | 'report' | 'rate' | null>(null);
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<React.ComponentProps<typeof PhotoViewer>['photo']>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*, pairs(*, pair_photos(*))')
      .eq('id', id)
      .maybeSingle();
    if (orderError) return setFailed(true);
    if (!order) {
      // not the owner (RLS hides it): "You can't do that."
      router.back();
      return;
    }
    const o = order as Order;
    o.pairs?.sort((a, b) => a.position - b.position);
    const [report, rating, runner, payment, suburb] = await Promise.all([
      supabase.from('reports').select('*').eq('order_id', id).maybeSingle(),
      supabase.from('ratings').select('*').eq('order_id', id).maybeSingle(),
      o.runner_id && o.status === 'out_for_delivery'
        ? supabase.from('profiles').select('full_name, phone').eq('id', o.runner_id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase.from('payment_settings').select('*').maybeSingle(),
      o.suburb_id ? supabase.from('suburbs').select('name').eq('id', o.suburb_id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    setFailed(false);
    setData({
      order: o,
      report: (report.data as Report) ?? null,
      rating: (rating.data as Rating) ?? null,
      runner: (runner.data as Details['runner']) ?? null,
      payment: (payment.data as PaymentSettings) ?? null,
      suburb: (suburb.data as { name: string } | null)?.name ?? '',
    });
    supabase.rpc('mark_order_read', { p_order_id: id }); // clears the red dot
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function togglePair(pair: Pair) {
    if (open === pair.id) return setOpen(null);
    setOpen(pair.id);
    const missing = (pair.pair_photos ?? []).map((p) => p.storage_path).filter((p) => !urls[p]);
    if (missing.length) {
      try {
        const signed = await signedUrls(missing);
        setUrls((u) => ({ ...u, ...signed }));
      } catch {
        // tiles show a grey box; tapping retries
      }
    }
  }

  async function run(action: () => PromiseLike<{ error: unknown }>, success: string) {
    setBusy(true);
    setError(null);
    const { error: e } = await action();
    setBusy(false);
    setModal(null);
    if (e) return setError(messageFor(e));
    toast(success);
    load();
  }

  if (!data) {
    return (
      <Screen header={<Header title="Order" />}>
        {failed ? <ErrorState onRetry={load} /> : <Placeholder rows={4} height={72} />}
      </Screen>
    );
  }

  const { order, report, rating, runner, payment } = data;
  const now = new Date();
  const cancelled = order.status === 'cancelled';
  const delivered = order.status === 'delivered';
  const steps = cancelled ? (['booked', 'cancelled'] as const) : TIMELINE;
  const currentIndex = steps.indexOf(order.status as never);
  const photosGone = !!order.photos_deleted_at;
  const reportOpenWindow = delivered && canReport(order.delivered_at, now);

  return (
    <Screen
      header={
        <Header
          title={`Order #${order.order_number}`}
          right={
            <View className="flex-row items-center">
              <StatusChip status={order.status} />
              {order.is_late && !delivered && !cancelled ? <LateChip /> : null}
            </View>
          }
        />
      }
    >
      {order.is_late && !delivered && !cancelled ? <Banner kind="warning" text="Running late. Sorry! We'll deliver as soon as we can." /> : null}
      {error ? <Banner kind="error" text={error} /> : null}

      {/* Timeline */}
      <Card>
        {steps.map((step, i) => {
          const at = order[STAMP[step]] as string | null;
          const done = i <= currentIndex;
          const current = i === currentIndex;
          return (
            <View key={step} className="flex-row">
              <View className="items-center">
                <View className={`h-5 w-5 items-center justify-center rounded-full ${done ? 'bg-teal' : 'border-2 border-disabled bg-white'}`}>
                  {done ? <Check size={12} color="#FFFFFF" /> : null}
                </View>
                {i < steps.length - 1 ? <View className={`w-0.5 flex-1 ${i < currentIndex ? 'bg-teal' : 'bg-disabled'}`} style={{ minHeight: 20 }} /> : null}
              </View>
              <View className="mb-3 ml-3 flex-1">
                <Text className={`text-body ${current ? 'font-bold text-teal' : done ? 'font-semibold text-ink' : 'text-muted'}`}>
                  {STATUS_LABEL[step]}
                </Text>
                {at && done ? <Text className="text-small text-muted">{dateTimeLabel(at)}</Text> : null}
                {step === 'cancelled' && order.cancel_reason ? (
                  <Text className="text-small text-muted">{CANCEL_REASON_LABEL[order.cancel_reason]}</Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </Card>

      <SectionTitle>Pickup</SectionTitle>
      <Card>
        <Text className="font-semibold text-body text-ink">{`${dateLabel(order.pickup_date)} · ${slotLabel(order.pickup_slot)}`}</Text>
        <Text className="text-small text-muted">{[order.street, data.suburb].filter(Boolean).join(', ')}</Text>
        {runner ? (
          <View className="mt-3 flex-row items-center justify-between border-t border-line pt-3">
            <Text className="text-body text-ink">{`Runner: ${runner.full_name.split(' ')[0]}`}</Text>
            <Button
              label="Call runner"
              kind="secondary"
              icon={<Phone size={16} color={colors.teal} />}
              onPress={() => Linking.openURL(`tel:${runner.phone}`)}
              className="h-11"
            />
          </View>
        ) : null}
      </Card>

      <SectionTitle>{`Your pairs (${order.pairs?.length ?? 0})`}</SectionTitle>
      {order.status === 'booked' ? <Card className="mb-3"><Text className="text-center text-small text-muted">Photos appear here after pickup.</Text></Card> : null}
      {(order.pairs ?? []).map((pair) => {
        const expandable = pair.pair_status === 'photographed' && order.status !== 'booked';
        const isOpen = open === pair.id;
        return (
          <View key={pair.id} className="mb-3 rounded-xl border border-line bg-white">
            <Pressable
              accessibilityRole={expandable ? 'button' : undefined}
              accessibilityState={expandable ? { expanded: isOpen } : undefined}
              disabled={!expandable}
              onPress={() => togglePair(pair)}
              className="min-h-14 flex-row items-center p-3"
            >
              <View className="mr-2 rounded bg-teal-light px-1.5 py-0.5">
                <Text className="font-semibold text-small text-teal">{pair.tag}</Text>
              </View>
              <View className="mr-2 flex-1">
                <Text className="font-semibold text-body text-ink">{pair.name}</Text>
                <Text className="text-small text-muted">
                  {pair.pair_status === 'not_collected'
                    ? `Not collected · ${pair.not_collected_reason ? NOT_COLLECTED_LABEL[pair.not_collected_reason] : ''}`
                    : TIER_LABEL[pair.tier]}
                </Text>
              </View>
              {pair.pair_status !== 'not_collected' ? <Text className="font-semibold text-body text-ink">{money(pair.price)}</Text> : null}
              {expandable ? (isOpen ? <ChevronUp size={20} color={colors.muted} /> : <ChevronDown size={20} color={colors.muted} />) : null}
            </Pressable>
            {isOpen ? (
              photosGone ? (
                <Text className="px-3 pb-3 text-small text-muted">Photos are no longer stored.</Text>
              ) : (
                <View className="flex-row flex-wrap px-2 pb-2">
                  {sortPhotos(pair.pair_photos ?? []).map((ph) => (
                    <Pressable
                      key={ph.id}
                      accessibilityRole="imagebutton"
                      accessibilityLabel={`${PHOTO_LABEL[ph.photo_type]} photo of ${pair.tag}`}
                      onPress={() => setViewer({ url: urls[ph.storage_path] ?? null, caption: PHOTO_LABEL[ph.photo_type], tag: pair.tag, pairName: pair.name, note: ph.damage_note })}
                      className="w-1/2 p-1"
                    >
                      <View className="aspect-square overflow-hidden rounded-lg bg-card">
                        {urls[ph.storage_path] ? <Image source={{ uri: urls[ph.storage_path] }} className="h-full w-full" /> : null}
                      </View>
                      <Text className="mt-1 text-center text-small text-ink">{PHOTO_LABEL[ph.photo_type]}</Text>
                    </Pressable>
                  ))}
                </View>
              )
            ) : null}
          </View>
        );
      })}

      {!(cancelled && Number(order.total) === 0) ? (
        <Card>
          <PriceRow label="Pairs" value={money(order.subtotal)} />
          <PriceRow label="Delivery" value={money(order.delivery_fee)} />
          <View className="my-2 h-px bg-line" />
          <PriceRow label={order.payment_status === 'paid' ? 'Total paid' : 'Total'} value={money(order.total)} bold />
          <Text className="mt-2 text-small text-muted">
            {order.payment_status === 'paid'
              ? order.payment_method === 'eft' ? 'Paid by EFT' : 'Paid in cash'
              : 'Pay the runner on delivery'}
          </Text>
        </Card>
      ) : null}

      {order.payment_status === 'unpaid' && !cancelled && payment ? <EftCard payment={payment} orderNumber={order.order_number} /> : null}

      {report ? (
        <Card className="mt-4">
          <View className="flex-row items-center justify-between">
            <Text className="font-semibold text-body text-ink">Report</Text>
            <SmallChip text={REPORT_STATUS_LABEL[report.status]} tone={report.status === 'open' ? 'warning' : 'teal'} />
          </View>
          <Text className="mt-1 text-body text-ink">{REPORT_REASON_LABEL[report.reason]}</Text>
          {report.details ? <Text className="mt-1 text-small text-muted">{report.details}</Text> : null}
        </Card>
      ) : null}

      {rating ? (
        <Card className="mt-4">
          <Text className="font-semibold text-body text-ink">Your rating</Text>
          <View className="mt-1 flex-row" accessibilityLabel={`${rating.stars} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} size={18} color={n <= rating.stars ? colors.teal : colors.muted} fill={n <= rating.stars ? colors.teal : 'none'} />
            ))}
          </View>
          {rating.comment ? <Text className="mt-1 text-small text-muted">{rating.comment}</Text> : null}
        </Card>
      ) : null}

      {/* Buttons by status */}
      <View className="mt-5">
        {order.status === 'booked' ? (
          <Button label="Cancel order" kind="danger" disabled={!online} onPress={() => setModal('cancel')} />
        ) : null}
        {delivered && !rating && canRate(order.delivered_at, now) ? (
          <Button label="Rate this clean" disabled={!online} onPress={() => setModal('rate')} className="mb-3" />
        ) : null}
        {delivered && !report && reportOpenWindow ? (
          <Button label="Report a problem" kind="secondary" disabled={!online} onPress={() => setModal('report')} />
        ) : null}
        {delivered && !report && !reportOpenWindow ? (
          <Text className="text-center text-small text-muted">The 48-hour window to report a problem has passed.</Text>
        ) : null}
      </View>

      <CancelOrderDialog
        visible={modal === 'cancel'}
        orderNumber={order.order_number}
        tooLate={!canCancel(order.status, order.pickup_date, order.pickup_slot, new Date())}
        loading={busy}
        onClose={() => setModal(null)}
        onConfirm={() =>
          run(async () => {
            const res = await supabase.rpc('cancel_order', { p_order_id: order.id });
            if (!res.error) router.back();
            return res;
          }, 'Order cancelled')
        }
      />
      <ReportSheet
        visible={modal === 'report'}
        loading={busy}
        onClose={() => setModal(null)}
        onSend={(reason: ReportReason, details: string) =>
          run(() => supabase.rpc('submit_report', { p_order_id: order.id, p_reason: reason, p_details: details }), "Thanks. We'll review this.")
        }
      />
      <RateDialog
        visible={modal === 'rate'}
        loading={busy}
        onClose={() => setModal(null)}
        onSubmit={(stars, comment) =>
          run(() => supabase.rpc('submit_rating', { p_order_id: order.id, p_stars: stars, p_comment: comment }), 'Thanks for rating')
        }
      />
      <PhotoViewer photo={viewer} onClose={() => setViewer(null)} />
    </Screen>
  );
}

const ORDER: Record<string, number> = { top: 0, outer_side: 1, sole: 2, inside: 3, damage: 4 };
const sortPhotos = (photos: PairPhoto[]) => [...photos].sort((a, b) => ORDER[a.photo_type] - ORDER[b.photo_type] || a.storage_path.localeCompare(b.storage_path));

function PriceRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row justify-between py-0.5">
      <Text className={`${bold ? 'font-bold' : ''} text-body text-ink`}>{label}</Text>
      <Text className={`${bold ? 'font-bold' : ''} text-body text-ink`}>{value}</Text>
    </View>
  );
}

/** BR18: SoleCare's EFT details with the order reference */
function EftCard({ payment, orderNumber }: { payment: PaymentSettings; orderNumber: number }) {
  const toast = useToast();
  const copy = async (value: string) => {
    await Clipboard.setStringAsync(value);
    toast('Copied');
  };
  const rows: [string, string, boolean][] = [
    ['Account name', payment.account_name, false],
    ['Bank', payment.bank_name, false],
    ['Account number', payment.account_number, true],
    ['Branch code', payment.branch_code, false],
    ['Reference', eftReference(orderNumber), true],
  ];
  return (
    <Card className="mt-4">
      <Text className="mb-2 font-semibold text-body text-ink">EFT details</Text>
      {rows.map(([label, value, copyable]) => (
        <View key={label} className="min-h-11 flex-row items-center justify-between">
          <Text className="text-body text-muted">{label}</Text>
          <View className="flex-row items-center">
            <Text className="font-semibold text-body text-ink">{value}</Text>
            {copyable ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Copy ${label.toLowerCase()}`} onPress={() => copy(value)} className="ml-1 h-11 w-11 items-center justify-center">
                <Copy size={18} color={colors.teal} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ))}
    </Card>
  );
}
