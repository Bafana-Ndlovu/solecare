// S11 Capture Photos (US5; BR6). Photos stay on the phone until every upload succeeds.
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, CircleCheck, Info, Plus, RotateCcw, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Banner, Button, ChoiceChip, Header, Placeholder, Screen } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { useToast } from '@/hooks/toast';
import { messageFor, MESSAGES } from '@/lib/errors';
import { NOT_COLLECTED_LABEL, PHOTO_LABEL, REQUIRED_PHOTOS } from '@/lib/format';
import { loadCaptureDraft, saveCaptureDraft, type CaptureDraft } from '@/lib/local';
import { photoPath, preparePhoto, uploadPhoto } from '@/lib/photo';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';
import type { NotCollectedReason, Pair, PhotoType } from '@/lib/types';

const EMPTY: CaptureDraft = { photos: {}, damage: [] };
const REASONS: NotCollectedReason[] = ['customer_kept_it', 'not_handed_over', 'other'];
type Target = { kind: 'required'; type: PhotoType } | { kind: 'damage'; index: number };

export default function CapturePhotos() {
  const { id: orderId, pairId } = useLocalSearchParams<{ id: string; pairId: string }>();
  const online = useOnline();
  const toast = useToast();
  const [permission, requestPermission] = useCameraPermissions();
  const [pairs, setPairs] = useState<Pair[] | null>(null);
  const [draft, setDraft] = useState<CaptureDraft>(EMPTY);
  const [target, setTarget] = useState<Target | null>(null);
  const [processing, setProcessing] = useState(false);
  const [uploading, setUploading] = useState<Record<string, 'busy' | 'done' | 'failed'>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notCollected, setNotCollected] = useState(false);
  const [reason, setReason] = useState<NotCollectedReason | null>(null);
  const camera = useRef<CameraView>(null);

  useEffect(() => {
    supabase
      .from('pairs')
      .select('*')
      .eq('order_id', orderId)
      .order('position')
      .then(({ data }) => setPairs((data as Pair[]) ?? []));
  }, [orderId]);

  // Reset the form when the Runner moves to another pair, then load any saved draft for it
  const [shownPair, setShownPair] = useState(pairId);
  if (pairId !== shownPair) {
    setShownPair(pairId);
    setDraft(EMPTY);
    setUploading({});
    setError(null);
    setNotCollected(false);
    setReason(null);
  }
  useEffect(() => {
    loadCaptureDraft(pairId).then((d) => d && setDraft(d));
  }, [pairId]);

  const update = useCallback(
    (next: CaptureDraft) => {
      setDraft(next);
      saveCaptureDraft(pairId, next);
    },
    [pairId],
  );

  const pair = pairs?.find((p) => p.id === pairId);
  const index = pairs ? pairs.findIndex((p) => p.id === pairId) : -1;
  const allRequired = REQUIRED_PHOTOS.every((t) => draft.photos[t]);

  async function openCamera(t: Target) {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) return;
    }
    setTarget(t);
  }

  async function shoot() {
    if (!camera.current || !target) return;
    setProcessing(true);
    try {
      const pic = await camera.current.takePictureAsync({ quality: 0.9, exif: false, shutterSound: false });
      const uri = await preparePhoto(pic.uri, pic.width, pic.height);
      if (target.kind === 'required') {
        update({ ...draft, photos: { ...draft.photos, [target.type]: uri } });
      } else {
        const damage = [...draft.damage];
        damage[target.index] = { uri, note: damage[target.index]?.note ?? '' };
        update({ ...draft, damage });
      }
      setUploading({}); // a retaken photo must be uploaded again
      setTarget(null);
    } catch {
      setError(MESSAGES.unknown);
    } finally {
      setProcessing(false);
    }
  }

  function goNext(updatedPairs: Pair[]) {
    const next = updatedPairs.find((p) => p.pair_status === 'waiting' && p.id !== pairId);
    if (next) router.replace({ pathname: '/job/[id]/capture', params: { id: orderId, pairId: next.id } });
    else router.back();
  }

  async function savePair() {
    if (!pair) return;
    setSaving(true);
    setError(null);
    const items: { type: PhotoType; uri: string; path: string; note?: string }[] = [
      ...REQUIRED_PHOTOS.map((t) => ({ type: t, uri: draft.photos[t]!, path: photoPath(orderId, pairId, t) })),
      ...draft.damage.map((d, i) => ({ type: 'damage' as PhotoType, uri: d.uri, path: photoPath(orderId, pairId, 'damage', i + 1), note: d.note })),
    ];
    let failed = false;
    for (const item of items) {
      if (uploading[item.path] === 'done') continue;
      setUploading((u) => ({ ...u, [item.path]: 'busy' }));
      try {
        await uploadPhoto(item.uri, item.path);
        setUploading((u) => ({ ...u, [item.path]: 'done' }));
      } catch {
        failed = true;
        setUploading((u) => ({ ...u, [item.path]: 'failed' }));
      }
    }
    if (failed) {
      setSaving(false);
      setError(MESSAGES.uploadFailed);
      return;
    }
    const { error: e } = await supabase.rpc('runner_save_pair', {
      p_pair_id: pairId,
      p_photos: items.map((i) => ({ photo_type: i.type, storage_path: i.path, damage_note: i.note ?? null })),
    });
    setSaving(false);
    if (e) return setError(messageFor(e));
    await saveCaptureDraft(pairId, null);
    toast('Pair saved');
    goNext((pairs ?? []).map((p) => (p.id === pairId ? { ...p, pair_status: 'photographed' } : p)));
  }

  async function confirmNotCollected() {
    if (!reason) return;
    setSaving(true);
    const { error: e } = await supabase.rpc('runner_pair_not_collected', { p_pair_id: pairId, p_reason: reason });
    setSaving(false);
    if (e) return setError(messageFor(e));
    await saveCaptureDraft(pairId, null);
    goNext((pairs ?? []).map((p) => (p.id === pairId ? { ...p, pair_status: 'not_collected' } : p)));
  }

  if (!pair) {
    return (
      <Screen header={<Header title="Capture photos" />}>
        <Placeholder rows={2} height={140} />
      </Screen>
    );
  }

  const denied = permission && !permission.granted && !permission.canAskAgain;

  return (
    <Screen
      header={<Header title={`Pair ${index + 1} of ${pairs!.length} · ${pair.tag}`} />}
      footer={
        notCollected ? (
          <>
            <Text className="mb-2 font-semibold text-body text-ink">Reason</Text>
            <View className="mb-3 flex-row">
              {REASONS.map((r) => (
                <ChoiceChip key={r} label={NOT_COLLECTED_LABEL[r]} selected={reason === r} onPress={() => setReason(r)} className="mr-2 flex-1" />
              ))}
            </View>
            <Button label="Confirm" loading={saving} disabled={!reason || !online} onPress={confirmNotCollected} />
            <Button label="Cancel" kind="text" className="mt-1" onPress={() => setNotCollected(false)} />
          </>
        ) : (
          <>
            {!allRequired ? <Text className="mb-2 text-center text-small text-muted">Take all 4 photos to continue.</Text> : null}
            <Button label="Save pair" loading={saving} disabled={!allRequired || !online} onPress={savePair} />
            <Button label="Not collected" kind="secondary" className="mt-3" onPress={() => setNotCollected(true)} />
          </>
        )
      }
    >
      <Text className="-mt-1 mb-3 text-body text-muted">{pair.name}</Text>
      <View className="mb-4 flex-row items-center rounded-lg bg-card p-3">
        <Info size={18} color={colors.teal} />
        <Text className="ml-2 flex-1 text-small text-ink">Place the pair on a plain surface. Keep faces and other people out of the photo.</Text>
      </View>

      {denied ? (
        <Banner
          kind="warning"
          text="Allow camera access in your phone settings to take photos."
          action={<Text onPress={() => Linking.openSettings()} className="font-semibold text-small text-teal">Open settings</Text>}
        />
      ) : null}
      {error ? (
        <Banner kind="error" text={error} action={error === MESSAGES.uploadFailed ? <Text onPress={savePair} className="font-semibold text-small text-teal">Try again</Text> : undefined} />
      ) : null}

      <Text className="mb-2 font-semibold text-small text-ink">{`REQUIRED PHOTOS (${REQUIRED_PHOTOS.filter((t) => draft.photos[t]).length} of 4 taken)`}</Text>
      <View className="-mx-1 flex-row flex-wrap">
        {REQUIRED_PHOTOS.map((t) => (
          <Tile
            key={t}
            label={PHOTO_LABEL[t]}
            uri={draft.photos[t]}
            status={uploading[photoPath(orderId, pairId, t)]}
            onPress={() => openCamera({ kind: 'required', type: t })}
          />
        ))}
      </View>

      <Text className="mb-2 mt-4 font-semibold text-small text-ink">{`DAMAGE PHOTOS (${draft.damage.length}/3) · optional`}</Text>
      {draft.damage.map((d, i) => (
        <View key={i} className="mb-3 flex-row items-center">
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Retake damage photo ${i + 1}`} onPress={() => openCamera({ kind: 'damage', index: i })}>
            <Image source={{ uri: d.uri }} className="h-16 w-16 rounded-lg" />
          </Pressable>
          <TextInput
            value={d.note}
            maxLength={60}
            placeholder="e.g. Scuff mark on toe"
            placeholderTextColor={colors.muted}
            accessibilityLabel={`Note for damage photo ${i + 1}`}
            onChangeText={(note) => update({ ...draft, damage: draft.damage.map((x, j) => (j === i ? { ...x, note } : x)) })}
            className="mx-2 min-h-12 flex-1 rounded-lg border border-line px-3 font-sans text-body text-ink"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove damage photo ${i + 1}`}
            onPress={() => {
              setUploading({});
              update({ ...draft, damage: draft.damage.filter((_, j) => j !== i) });
            }}
            className="h-11 w-11 items-center justify-center"
          >
            <X size={20} color={colors.danger} />
          </Pressable>
        </View>
      ))}
      {draft.damage.length < 3 ? (
        <Button
          label="Add damage photo"
          kind="secondary"
          icon={<Plus size={18} color={colors.teal} />}
          onPress={() => openCamera({ kind: 'damage', index: draft.damage.length })}
        />
      ) : null}

      <Modal visible={!!target} animationType="slide" onRequestClose={() => setTarget(null)}>
        <SafeAreaView className="flex-1 bg-black">
          <View className="flex-row items-center justify-between px-2 py-2">
            <Pressable accessibilityRole="button" accessibilityLabel="Close camera" onPress={() => setTarget(null)} className="h-12 w-12 items-center justify-center">
              <X size={24} color="#FFFFFF" />
            </Pressable>
            <Text className="font-semibold text-body text-white">
              {target?.kind === 'required' ? PHOTO_LABEL[target.type] : 'Damage'}
            </Text>
            <View className="w-12" />
          </View>
          <CameraView ref={camera} style={{ flex: 1 }} facing="back" />
          <View className="items-center py-6">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Take photo"
              disabled={processing}
              onPress={shoot}
              className="h-20 w-20 items-center justify-center rounded-full border-4 border-white"
            >
              {processing ? <ActivityIndicator color="#FFFFFF" /> : <Camera size={32} color="#FFFFFF" />}
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}

function Tile({ label, uri, status, onPress }: { label: string; uri?: string; status?: 'busy' | 'done' | 'failed'; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={uri ? `Retake ${label} photo` : `Take ${label} photo`}
      onPress={onPress}
      className="w-1/2 p-1"
    >
      {!uri ? (
        <View className="aspect-square items-center justify-center rounded-xl border border-dashed border-muted bg-white">
          <Camera size={26} color={colors.muted} />
          <Text className="mt-2 font-semibold text-body text-ink">{label}</Text>
          <Text className="text-small text-muted">Required</Text>
        </View>
      ) : (
        <View className="aspect-square overflow-hidden rounded-xl bg-card">
          <Image source={{ uri }} className="absolute h-full w-full" />
          <View className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-ink">
            {status === 'busy' ? <ActivityIndicator size="small" color="#FFFFFF" /> : <RotateCcw size={16} color="#FFFFFF" />}
          </View>
          {status !== 'busy' && status !== 'failed' ? (
            <View className="absolute bottom-2 right-2">
              <CircleCheck size={22} color={colors.success} fill="#FFFFFF" />
            </View>
          ) : null}
          <View className="absolute bottom-0 left-0 rounded-tr-lg bg-ink px-2 py-1">
            <Text className="font-semibold text-small text-white">{status === 'failed' ? `${label} · not uploaded` : label}</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}
