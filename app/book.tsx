// S6 Book Pickup (US3; BR1–BR4, BR7, BR13)
import { router } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Banner, Button, Card, ChoiceChip, Field, Header, Placeholder, Screen, SectionTitle } from '@/components/ui';
import { useAuth } from '@/hooks/auth';
import { useOnline } from '@/hooks/network';
import { useToast } from '@/hooks/toast';
import { errorCode, messageFor } from '@/lib/errors';
import { dateLabel, money, SLOT_PART, slotLabel, TIER_LABEL } from '@/lib/format';
import { loadBookingDraft, saveBookingDraft, type BookingDraft } from '@/lib/local';
import { bookingDates, isWorkingDay, MAX_PAIRS, priceSummary, sastDate, SLOTS, slotState, TIER_PRICES } from '@/lib/rules';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import type { Slot, Tier } from '@/lib/types';
import { MSG, validPairName } from '@/lib/validation';

const TIERS: Tier[] = ['basic', 'deep', 'premium'];
const EMPTY: BookingDraft = { pairs: [{ name: '', tier: 'basic' }], date: null, slot: null };

export default function BookPickup() {
  const online = useOnline();
  const toast = useToast();
  const { profile } = useAuth();
  const [draft, setDraft] = useState<BookingDraft>(EMPTY);
  const [touched, setTouched] = useState<Record<number, boolean>>({});
  const [closed, setClosed] = useState<Set<string> | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [suburbName, setSuburbName] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const dates = useMemo(() => bookingDates(now), [now]);

  // Keep the customer's choices on the phone (edge case: login expires while booking)
  useEffect(() => {
    loadBookingDraft().then((d) => d && setDraft(d));
  }, []);
  const update = (next: BookingDraft) => {
    setDraft(next);
    saveBookingDraft(next);
  };

  // Fetch closed dates and slot counts; state is only set once the data is back
  const fetchSlots = useCallback(async () => {
    const from = sastDate(now);
    const to = dates[dates.length - 1];
    const [closedRes, slotRes] = await Promise.all([
      supabase.from('closed_dates').select('closed_on').gte('closed_on', from).lte('closed_on', to),
      supabase.rpc('slot_availability', { p_from: from, p_to: to }),
    ]);
    if (closedRes.error || slotRes.error) return null;
    const c: Record<string, number> = {};
    for (const r of (slotRes.data ?? []) as { pickup_date: string; pickup_slot: Slot; booked: number }[]) {
      c[`${r.pickup_date}|${r.pickup_slot}`] = r.booked;
    }
    return { closed: new Set((closedRes.data ?? []).map((r: { closed_on: string }) => r.closed_on)), counts: c };
  }, [now, dates]);

  const applySlots = (result: Awaited<ReturnType<typeof fetchSlots>>) => {
    if (!result) return setLoadFailed(true);
    setLoadFailed(false);
    setClosed(result.closed);
    setCounts(result.counts);
  };
  const loadSlots = () => fetchSlots().then(applySlots);

  useEffect(() => {
    fetchSlots().then((result) => {
      if (!result) return setLoadFailed(true);
      setLoadFailed(false);
      setClosed(result.closed);
      setCounts(result.counts);
    });
  }, [fetchSlots]);

  useEffect(() => {
    if (!profile?.suburb_id) return;
    supabase.from('suburbs').select('name').eq('id', profile.suburb_id).single().then(({ data }) => setSuburbName(data?.name ?? ''));
  }, [profile?.suburb_id]);

  const stateOf = (date: string, slot: Slot) =>
    closed ? slotState(date, slot, now, closed, counts[`${date}|${slot}`] ?? 0) : 'closed';

  const summary = priceSummary(draft.pairs.map((p) => p.tier));
  const pairsValid = draft.pairs.length >= 1 && draft.pairs.every((p) => validPairName(p.name));
  const slotOk = !!draft.date && !!draft.slot && stateOf(draft.date, draft.slot as Slot) === 'available';
  const canBook = pairsValid && slotOk && online && !saving;

  function setPair(i: number, patch: Partial<BookingDraft['pairs'][number]>) {
    update({ ...draft, pairs: draft.pairs.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  }

  async function book() {
    setSaving(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('book_order', {
      p_pickup_date: draft.date,
      p_pickup_slot: draft.slot,
      p_pairs: draft.pairs.map((p) => ({ name: p.name.trim(), tier: p.tier })),
    });
    setSaving(false);
    if (rpcError) {
      const code = errorCode(rpcError);
      setError(messageFor(rpcError));
      if (code === 'SLOT_FULL' || code === 'SLOT_TOO_SOON') {
        update({ ...draft, slot: null });
        loadSlots();
      }
      if (/JWT|session/i.test(rpcError.message)) router.replace('/log-in'); // draft stays on the phone
      return;
    }
    await saveBookingDraft(null);
    toast('Pickup booked');
    router.back();
  }

  return (
    <Screen
      header={<Header title="Book pickup" />}
      footer={<Button label="Book pickup" loading={saving} disabled={!canBook} onPress={book} />}
    >
      {error ? <Banner kind="error" text={error} /> : null}

      <SectionTitle right={<Text className="text-small text-muted">{`${draft.pairs.length} ${draft.pairs.length === 1 ? 'pair' : 'pairs'} added`}</Text>}>
        Your pairs
      </SectionTitle>
      {draft.pairs.map((pair, i) => (
        <Card key={i} className="mb-3 p-3">
          <View className="flex-row items-start">
            <View className="flex-1">
              <Field
                label={`Pair ${i + 1} name`}
                placeholder="White Air Force 1"
                value={pair.name}
                counter={40}
                onChangeText={(name) => setPair(i, { name })}
                onBlur={() => setTouched((t) => ({ ...t, [i]: true }))}
                error={touched[i] && !validPairName(pair.name) ? MSG.pairName : null}
              />
            </View>
            {draft.pairs.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove pair ${i + 1}`}
                onPress={() => update({ ...draft, pairs: draft.pairs.filter((_, j) => j !== i) })}
                className="ml-1 mt-6 h-11 w-11 items-center justify-center"
              >
                <Trash2 size={20} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>
          <View className="flex-row" accessibilityRole="radiogroup">
            {TIERS.map((t) => (
              <ChoiceChip
                key={t}
                label={`${TIER_LABEL[t]} R${TIER_PRICES[t]}`}
                selected={pair.tier === t}
                onPress={() => setPair(i, { tier: t })}
                className="mr-2 flex-1"
              />
            ))}
          </View>
        </Card>
      ))}
      {draft.pairs.length < MAX_PAIRS ? (
        <Button
          label="Add another pair"
          kind="secondary"
          icon={<Plus size={18} color={colors.teal} />}
          onPress={() => update({ ...draft, pairs: [...draft.pairs, { name: '', tier: 'basic' }] })}
        />
      ) : null}

      <SectionTitle>Pickup date</SectionTitle>
      {closed === null && !loadFailed ? (
        <Placeholder rows={1} height={56} />
      ) : loadFailed ? (
        <Banner kind="error" text="Something went wrong. Try again." action={<Text onPress={loadSlots} className="font-semibold text-small text-teal">Try again</Text>} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {dates.map((d, i) => {
            const open = isWorkingDay(d, closed!);
            return (
              <ChoiceChip
                key={d}
                label={dateLabel(d)}
                sub={!open ? 'Closed' : i === 0 ? 'Tomorrow' : 'Available'}
                disabled={!open}
                selected={draft.date === d}
                onPress={() => {
                  setError(null);
                  update({ ...draft, date: d, slot: null });
                }}
                className="mr-2 w-24"
              />
            );
          })}
        </ScrollView>
      )}

      <SectionTitle>Pickup slot</SectionTitle>
      {closed === null ? (
        <Placeholder rows={1} height={56} />
      ) : (
        <View className="flex-row">
          {SLOTS.map((s) => {
            const st = draft.date ? stateOf(draft.date, s) : 'available';
            const off = !!draft.date && st !== 'available';
            const sub = !draft.date ? SLOT_PART[s] : st === 'full' ? 'Full' : st === 'too_soon' ? 'Too soon' : st === 'closed' ? 'Closed' : SLOT_PART[s];
            return (
              <ChoiceChip
                key={s}
                label={slotLabel(s)}
                sub={sub}
                disabled={off}
                selected={draft.slot === s}
                onPress={() => (draft.date ? update({ ...draft, slot: s }) : setError(MSG.date))}
                className="mr-2 flex-1"
              />
            );
          })}
        </View>
      )}

      <SectionTitle right={<Text accessibilityRole="link" onPress={() => router.push('/profile')} className="font-semibold text-small text-teal">Change</Text>}>
        Address
      </SectionTitle>
      <Card>
        <Text className="font-semibold text-body text-ink">{profile?.street}</Text>
        <Text className="text-small text-muted">{suburbName}</Text>
        {profile?.delivery_notes ? <Text className="mt-1 text-small italic text-muted">{`Notes: ${profile.delivery_notes}`}</Text> : null}
      </Card>

      <Card className="mt-4">
        <Row label="Pairs" value={money(summary.subtotal)} />
        <Row label="Delivery" value={money(summary.deliveryFee)} />
        <View className="my-2 h-px bg-line" />
        <Row label="Total" value={money(summary.total)} bold />
        <Text className="mt-2 text-small text-muted">You pay the runner on delivery, in cash or by EFT.</Text>
      </Card>
    </Screen>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row justify-between py-0.5">
      <Text className={`${bold ? 'font-bold text-heading' : 'text-body'} text-ink`}>{label}</Text>
      <Text className={`${bold ? 'font-bold text-heading' : 'text-body'} text-ink`}>{value}</Text>
    </View>
  );
}
