// S10 Job Details (US4, US5, US8; BR6, BR10, BR14, BR18)
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Camera, Phone } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { SmallChip } from '@/components/chips';
import { ConfirmDeliverySheet } from '@/components/modals';
import { Banner, Button, Card, ErrorState, Header, Placeholder, Screen, SectionTitle } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { useToast } from '@/hooks/toast';
import { messageFor, MESSAGES } from '@/lib/errors';
import { eftReference, money, NOT_COLLECTED_LABEL, TIER_LABEL } from '@/lib/format';
import { pickupOutcome } from '@/lib/rules';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import type { Order, PaymentMethod } from '@/lib/types';

interface JobDetails extends Order {
  customer: { full_name: string; phone: string } | null;
  suburb: { name: string } | null;
}

const PAIR_STATE = { waiting: 'Waiting', photographed: 'Photographed', not_collected: 'Not collected' } as const;

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const online = useOnline();
  const toast = useToast();
  const [job, setJob] = useState<JobDetails | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'forbidden'>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('orders')
      .select('*, pairs(*), customer:profiles!orders_customer_id_fkey(full_name, phone), suburb:suburbs(name)')
      .eq('id', id)
      .maybeSingle();
    if (e) return setState((s) => (s === 'ready' ? s : 'failed'));
    if (!data) return setState('forbidden'); // T-US4-3: assigned to another Runner
    const j = data as unknown as JobDetails;
    j.pairs?.sort((a, b) => a.position - b.position);
    setJob(j);
    setState('ready');
    supabase.rpc('mark_order_read', { p_order_id: id });
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function act(fn: () => PromiseLike<{ data: unknown; error: unknown }>, onDone: (data: unknown) => void) {
    setBusy(true);
    setError(null);
    const { data, error: e } = await fn();
    setBusy(false);
    if (e) return setError(messageFor(e));
    onDone(data);
  }

  if (state !== 'ready' || !job) {
    return (
      <Screen header={<Header title="Job" />}>
        {state === 'forbidden' ? (
          <Banner kind="error" text={MESSAGES.notAllowed} />
        ) : state === 'failed' ? (
          <ErrorState onRetry={load} />
        ) : (
          <Placeholder rows={4} height={64} />
        )}
      </Screen>
    );
  }

  const isPickup = job.status === 'booked';
  const pairs = job.pairs ?? [];
  const outcome = pickupOutcome(pairs);
  const allWaiting = pairs.every((p) => p.pair_status === 'waiting');
  const title = `${isPickup ? 'Pickup' : 'Delivery'} · Order #${job.order_number}`;

  const footer = isPickup ? (
    <>
      {/* Stacked, full width: "Customer not available" is too long to share a row at 360 px */}
      <View className="mb-3 gap-3">
        <Button
          label="Photograph pairs"
          kind="secondary"
          icon={<Camera size={18} color={colors.teal} />}
          disabled={outcome !== 'not_ready'}
          onPress={() => {
            const next = pairs.find((p) => p.pair_status === 'waiting') ?? pairs[0];
            router.push({ pathname: '/job/[id]/capture', params: { id: job.id, pairId: next.id } });
          }}
        />
        {allWaiting ? (
          <Button
            label="Customer not available"
            kind="secondary"
            disabled={!online || busy}
            onPress={() =>
              act(
                () => supabase.rpc('runner_customer_not_available', { p_order_id: job.id }),
                () => {
                  toast('Marked as missed');
                  router.back();
                },
              )
            }
          />
        ) : null}
      </View>
      <Button
        label={outcome === 'nothing_collected' ? 'Close job – nothing collected' : 'Mark as collected'}
        loading={busy}
        disabled={outcome === 'not_ready' || !online}
        onPress={() =>
          act(
            () => supabase.rpc('runner_finish_pickup', { p_order_id: job.id }),
            (result) => {
              toast(result === 'cancelled' ? 'Job closed' : 'Collected');
              router.back();
            },
          )
        }
      />
    </>
  ) : job.status === 'ready_for_delivery' ? (
    <Button
      label="Start delivery"
      loading={busy}
      disabled={!online}
      onPress={() =>
        act(
          () => supabase.rpc('runner_start_delivery', { p_order_id: job.id }),
          () => {
            toast('Delivery started');
            load();
          },
        )
      }
    />
  ) : job.status === 'out_for_delivery' ? (
    <Button label="Confirm delivery" disabled={!online} onPress={() => setSheet(true)} />
  ) : null;

  return (
    <Screen header={<Header title={title} />} footer={footer}>
      {error ? <Banner kind="error" text={error} /> : null}
      {job.missed_pickups > 0 && isPickup ? <Banner kind="warning" text="Missed once already. A second miss cancels this order." /> : null}

      <SectionTitle>Customer</SectionTitle>
      <Card>
        <Text className="font-bold text-body text-ink">{job.customer?.full_name}</Text>
        <Text className="text-small text-muted">{[job.street, job.suburb?.name].filter(Boolean).join(', ')}</Text>
        {job.delivery_notes ? (
          <View className="mt-2 rounded-lg border border-line bg-white p-2">
            <Text className="text-small text-ink">
              <Text className="font-semibold">Notes: </Text>
              {job.delivery_notes}
            </Text>
          </View>
        ) : null}
        {job.customer?.phone ? (
          <Button
            label="Call customer"
            kind="secondary"
            icon={<Phone size={18} color={colors.teal} />}
            onPress={() => Linking.openURL(`tel:${job.customer!.phone}`)}
            className="mt-3"
          />
        ) : null}
      </Card>

      <SectionTitle right={isPickup ? <Text className="text-small text-muted">{`${pairs.filter((p) => p.pair_status !== 'waiting').length} / ${pairs.length} done`}</Text> : undefined}>
        {`Pairs (${pairs.length})`}
      </SectionTitle>
      {pairs.map((pair) => (
        <Pressable
          key={pair.id}
          accessibilityRole={isPickup ? 'button' : undefined}
          disabled={!isPickup}
          onPress={() => router.push({ pathname: '/job/[id]/capture', params: { id: job.id, pairId: pair.id } })}
          className={`mb-2 flex-row items-center rounded-xl border p-3 ${pair.pair_status === 'photographed' ? 'border-teal bg-white' : 'border-line bg-white'}`}
        >
          <View className="flex-1">
            <Text className="font-semibold text-body text-ink">{pair.name}</Text>
            <Text className="text-small text-muted">
              {`${pair.tag} · ${TIER_LABEL[pair.tier]}`}
              {pair.pair_status === 'not_collected' && pair.not_collected_reason ? ` · ${NOT_COLLECTED_LABEL[pair.not_collected_reason]}` : ''}
            </Text>
          </View>
          {isPickup ? (
            <SmallChip text={PAIR_STATE[pair.pair_status]} tone={pair.pair_status === 'photographed' ? 'teal' : 'muted'} />
          ) : null}
        </Pressable>
      ))}

      {!isPickup ? (
        <Card className="mt-3">
          <Text className="font-bold text-title text-ink">{`Amount due: ${money(job.total)}`}</Text>
          <Text className="mt-1 text-small text-muted">{`Collect cash, or check proof of EFT with reference ${eftReference(job.order_number)}.`}</Text>
        </Card>
      ) : null}

      <ConfirmDeliverySheet
        visible={sheet}
        amount={Number(job.total)}
        orderNumber={job.order_number}
        loading={busy}
        onClose={() => setSheet(false)}
        onConfirm={(method: PaymentMethod) =>
          act(
            () => supabase.rpc('runner_confirm_delivery', { p_order_id: job.id, p_method: method }),
            () => {
              setSheet(false);
              toast('Delivered');
              router.back();
            },
          )
        }
      />
    </Screen>
  );
}
