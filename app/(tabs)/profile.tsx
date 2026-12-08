// S8 Profile (US11; Section 5, BR13, BR17)
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SmallChip } from '@/components/chips';
import { DeleteAccountDialog } from '@/components/modals';
import { AddressField } from '@/components/AddressField';
import { SuburbPicker } from '@/components/SuburbPicker';
import { Banner, Button, Field, OfflineBanner, Placeholder, TabTitle } from '@/components/ui';
import { useAuth } from '@/hooks/auth';
import { useOnline } from '@/hooks/network';
import { useToast } from '@/hooks/toast';
import { messageFor, MESSAGES } from '@/lib/errors';
import { phoneLabel } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import { MSG, normalisePhone, validFullName, validStreet } from '@/lib/validation';

const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
const BLOCKERS: Record<string, string> = {
  ACTIVE_ORDER: 'You have an active order. You can delete your account after it is delivered.',
  OPEN_REPORT: 'You have an open report. You can delete your account once it is resolved.',
};

export default function Profile() {
  const online = useOnline();
  const toast = useToast();
  const { profile, email, refreshProfile, signOut } = useAuth();
  const isRunner = profile?.role === 'runner';

  const [form, setForm] = useState({ fullName: '', phone: '', street: '', notes: '' });
  const [suburbId, setSuburbId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [blocker, setBlocker] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [loadedProfile, setLoadedProfile] = useState<typeof profile>(null);
  if (profile && profile !== loadedProfile) {
    setLoadedProfile(profile);
    setForm({
      fullName: profile.full_name,
      phone: phoneLabel(profile.phone),
      street: profile.street ?? '',
      notes: profile.delivery_notes ?? '',
    });
    setSuburbId(profile.suburb_id);
  }

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));
  const errors = {
    fullName: validFullName(form.fullName) ? null : MSG.fullName,
    phone: normalisePhone(form.phone) ? null : MSG.phone,
    street: isRunner || validStreet(form.street) ? null : MSG.street,
    suburb: isRunner || suburbId ? null : MSG.suburb,
  };
  const valid = Object.values(errors).every((e) => !e);

  async function save() {
    if (!profile) return;
    setSaving(true);
    setError(null);
    const changes = isRunner
      ? { full_name: form.fullName.trim(), phone: normalisePhone(form.phone) }
      : {
          full_name: form.fullName.trim(),
          phone: normalisePhone(form.phone),
          street: form.street.trim(),
          suburb_id: suburbId,
          delivery_notes: form.notes.trim() || null,
        };
    const { error: e } = await supabase.from('profiles').update(changes).eq('id', profile.id);
    setSaving(false);
    if (e) return setError(messageFor(e));
    await refreshProfile();
    toast('Saved');
  }

  async function openDelete() {
    setBlocker(null);
    const { data } = await supabase.rpc('delete_account_blocker');
    setBlocker(data ? BLOCKERS[data as string] ?? MESSAGES.unknown : null);
    setDeleteOpen(true);
  }

  async function confirmDelete() {
    setDeleting(true);
    const { data, error: e } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    setDeleting(false);
    if (e || !data?.ok) {
      let code = '';
      try {
        code = (await (e as { context?: Response })?.context?.json())?.error ?? '';
      } catch {
        // not JSON
      }
      setBlocker(BLOCKERS[code] ?? MESSAGES.unknown);
      return;
    }
    setDeleteOpen(false);
    await signOut();
    router.replace('/welcome');
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <OfflineBanner />
      <TabTitle title="Profile" />
      {!profile ? (
        <View className="px-4 pt-4">
          <Placeholder rows={5} height={48} />
        </View>
      ) : (
        <ScrollView contentContainerClassName="px-4 pb-8 pt-3" keyboardShouldPersistTaps="handled">
          <View className="mb-5 flex-row items-center">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-card">
              <Text className="font-bold text-title text-muted">{profile.full_name.charAt(0).toUpperCase()}</Text>
            </View>
            <View className="ml-3 flex-1">
              <View className="flex-row items-center">
                <Text className="mr-2 font-bold text-heading text-ink">{profile.full_name}</Text>
                {isRunner ? <SmallChip text="Runner" /> : null}
              </View>
              <Text className="text-small text-muted">{email}</Text>
            </View>
          </View>

          {error ? <Banner kind="error" text={error} /> : null}
          <Field label="Full name" value={form.fullName} onChangeText={set('fullName')} error={errors.fullName} />
          <Field label="Cell number" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" error={errors.phone} />
          {!isRunner ? (
            <>
              <AddressField value={form.street} onChangeText={set('street')} error={errors.street} onSuburbFound={setSuburbId} />
              <SuburbPicker value={suburbId} onChange={setSuburbId} error={errors.suburb} />
              <Field label="Delivery notes (optional)" placeholder="Gate code, dog, parking" value={form.notes} onChangeText={set('notes')} counter={150} />
            </>
          ) : null}
          <Button label="Save changes" loading={saving} disabled={!valid || !online} onPress={save} />

          <View className="mt-4 border-t border-line">
            <ListLink label="Privacy Notice" onPress={() => PRIVACY_URL && Linking.openURL(PRIVACY_URL)} />
            <ListLink
              label="Log out"
              onPress={async () => {
                await signOut();
                router.replace('/welcome');
              }}
            />
          </View>
          {!isRunner ? <Button label="Delete account" kind="danger" className="mt-6" disabled={!online} onPress={openDelete} /> : null}
        </ScrollView>
      )}
      <DeleteAccountDialog visible={deleteOpen} blocker={blocker} loading={deleting} onConfirm={confirmDelete} onClose={() => setDeleteOpen(false)} />
    </SafeAreaView>
  );
}

function ListLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-14 flex-row items-center justify-between border-b border-line">
      <Text className="font-medium text-body text-ink">{label}</Text>
      <ChevronRight size={20} color={colors.muted} />
    </Pressable>
  );
}
