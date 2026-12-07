// Modals and bottom sheets M1–M6 (PRD 8.2)
import { Banknote, CreditCard, ImageOff, Star, Trash2, TriangleAlert, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Banner, Button, Dialog, Field, Sheet } from '@/components/ui';
import { useOnline } from '@/hooks/network';
import { eftReference, money, REPORT_REASON_LABEL } from '@/lib/format';
import { colors } from '@/lib/theme';
import type { PaymentMethod, ReportReason } from '@/lib/types';

// ---------- M1 Delete Account ----------
export function DeleteAccountDialog({
  visible,
  blocker,
  loading,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  blocker: string | null;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog visible={visible} onClose={onClose}>
      <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-card">
        <Trash2 size={22} color={colors.danger} />
      </View>
      <Text className="mb-2 font-bold text-heading text-ink">Delete your account?</Text>
      <Text className="mb-4 text-body text-muted">{"This permanently deletes your profile, orders and photos. It can't be undone."}</Text>
      {blocker ? (
        <>
          <Banner kind="info" text={blocker} />
          <Button label="Close" onPress={onClose} />
        </>
      ) : (
        <>
          <Button label="Delete account" kind="danger" loading={loading} onPress={onConfirm} />
          <Button label="Cancel" kind="text" className="mt-2" onPress={onClose} />
        </>
      )}
    </Dialog>
  );
}

// ---------- M2 Cancel Order ----------
export function CancelOrderDialog({
  visible,
  orderNumber,
  tooLate,
  loading,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  orderNumber: number;
  tooLate: boolean;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog visible={visible} onClose={onClose}>
      <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-card">
        <TriangleAlert size={22} color={tooLate ? colors.warning : colors.danger} />
      </View>
      <Text className="mb-2 font-bold text-heading text-ink">Cancel this pickup?</Text>
      {tooLate ? (
        <>
          <Banner kind="info" text="It's too late to cancel this pickup." />
          <Button label="Close" onPress={onClose} />
        </>
      ) : (
        <>
          <Text className="mb-4 text-body text-muted">{`Order #${orderNumber} will be cancelled.`}</Text>
          <Button label="Cancel order" kind="danger" loading={loading} onPress={onConfirm} />
          <Button label="Keep order" kind="text" className="mt-2" onPress={onClose} />
        </>
      )}
    </Dialog>
  );
}

// ---------- M3 Report a Problem ----------
const REASONS: ReportReason[] = ['still_dirty', 'damaged', 'wrong_pair', 'missing_item', 'other'];

export function ReportSheet({
  visible,
  loading,
  onSend,
  onClose,
}: {
  visible: boolean;
  loading: boolean;
  onSend: (reason: ReportReason, details: string) => void;
  onClose: () => void;
}) {
  const online = useOnline();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setReason(null);
      setDetails('');
    }
  }
  return (
    <Sheet visible={visible} onClose={onClose} title="Report a problem">
      <View accessibilityRole="radiogroup">
        {REASONS.map((r) => (
          <Pressable
            key={r}
            accessibilityRole="radio"
            accessibilityState={{ selected: reason === r }}
            onPress={() => setReason(r)}
            className={`mb-2 min-h-12 flex-row items-center justify-between rounded-lg px-3 ${reason === r ? 'border-2 border-teal bg-teal-light' : 'border border-line bg-white'}`}
          >
            <Text className="text-body text-ink">{REPORT_REASON_LABEL[r]}</Text>
            <View className={`h-5 w-5 rounded-full border-2 ${reason === r ? 'border-teal bg-teal' : 'border-muted'}`} />
          </Pressable>
        ))}
      </View>
      <Field label="Details (optional)" placeholder="Tell us what happened" value={details} onChangeText={setDetails} counter={300} multiline />
      <Button label="Send report" loading={loading} disabled={!reason || !online} onPress={() => reason && onSend(reason, details)} />
      <Button label="Close" kind="text" className="mt-1" onPress={onClose} />
    </Sheet>
  );
}

// ---------- M4 Rate Service ----------
export function RateDialog({
  visible,
  loading,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  loading: boolean;
  onSubmit: (stars: number, comment: string) => void;
  onClose: () => void;
}) {
  const online = useOnline();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setStars(0);
      setComment('');
    }
  }
  return (
    <Dialog visible={visible} onClose={onClose}>
      <Text className="mb-4 text-center font-bold text-heading text-ink">How was your clean?</Text>
      <View className="mb-4 flex-row justify-center" accessibilityRole="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`}
            accessibilityState={{ selected: stars === n }}
            onPress={() => setStars(n)}
            className="h-12 w-12 items-center justify-center"
          >
            <Star size={32} color={n <= stars ? colors.teal : colors.muted} fill={n <= stars ? colors.teal : 'none'} />
          </Pressable>
        ))}
      </View>
      <Field label="Comment (optional)" placeholder="Anything to add?" value={comment} onChangeText={setComment} counter={200} multiline />
      <Button label="Submit" loading={loading} disabled={stars === 0 || !online} onPress={() => onSubmit(stars, comment)} />
      <Button label="Close" kind="text" className="mt-1" onPress={onClose} />
    </Dialog>
  );
}

// ---------- M5 Confirm Delivery ----------
export function ConfirmDeliverySheet({
  visible,
  amount,
  orderNumber,
  loading,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  amount: number;
  orderNumber: number;
  loading: boolean;
  onConfirm: (method: PaymentMethod) => void;
  onClose: () => void;
}) {
  const online = useOnline();
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [notPaid, setNotPaid] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setMethod(null);
      setNotPaid(false);
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Confirm delivery">
      <Text className="mb-4 font-bold text-title text-ink">{`Amount due: ${money(amount)}`}</Text>
      {notPaid ? (
        <>
          <Banner kind="warning" text="Delivery not completed. Payment is needed." />
          <Button label="Back to job" onPress={onClose} />
        </>
      ) : (
        <>
          <View className="mb-3 flex-row" accessibilityRole="radiogroup">
            {(['cash', 'eft'] as PaymentMethod[]).map((m) => (
              <Pressable
                key={m}
                accessibilityRole="radio"
                accessibilityState={{ selected: method === m }}
                onPress={() => setMethod(m)}
                className={`mr-2 h-12 flex-1 flex-row items-center justify-center rounded-lg ${method === m ? 'border-2 border-teal bg-teal-light' : 'border border-line bg-white'}`}
              >
                {m === 'cash' ? <Banknote size={18} color={colors.teal} /> : <CreditCard size={18} color={colors.teal} />}
                <Text className="ml-2 font-semibold text-body text-ink">{m === 'cash' ? 'Cash' : 'EFT'}</Text>
              </Pressable>
            ))}
          </View>
          {method === 'eft' ? (
            <Banner kind="info" text={`Only confirm after you've seen proof of payment with reference ${eftReference(orderNumber)}.`} />
          ) : null}
          <Button label="Payment received and delivered" loading={loading} disabled={!method || !online} onPress={() => method && onConfirm(method)} />
          <Button label="Customer has not paid" kind="text" className="mt-1" onPress={() => setNotPaid(true)} />
        </>
      )}
    </Sheet>
  );
}

// ---------- M6 Photo Viewer ----------
export function PhotoViewer({
  photo,
  onClose,
}: {
  photo: { url: string | null; caption: string; tag: string; pairName: string; note?: string | null } | null;
  onClose: () => void;
}) {
  return (
    <Modal visible={!!photo} animationType="fade" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-ink">
        <View className="flex-row items-center justify-between px-2">
          <Pressable accessibilityRole="button" accessibilityLabel="Close photo" onPress={onClose} className="h-12 w-12 items-center justify-center">
            <X size={24} color="#FFFFFF" />
          </Pressable>
          <Text className="mr-3 font-semibold text-small text-white">{photo?.tag}</Text>
        </View>
        <View className="flex-1 items-center justify-center">
          {photo?.url ? (
            <Image
              source={{ uri: photo.url }}
              resizeMode="contain"
              accessibilityLabel={`${photo.caption} photo of ${photo.tag}`}
              style={{ width: '100%', aspectRatio: 1 }}
            />
          ) : (
            <View className="items-center px-8">
              <ImageOff size={40} color="#FFFFFF" />
              <Text className="mt-3 text-center font-semibold text-body text-white">Photos are no longer stored.</Text>
            </View>
          )}
        </View>
        <View className="items-center px-4 pb-6">
          <Text className="font-bold text-heading text-white">{photo?.caption}</Text>
          <Text className="mt-1 text-small text-white">{`${photo?.pairName ?? ''} · ${photo?.tag ?? ''}`}</Text>
          {photo?.note ? <Text className="mt-1 text-small text-white">{photo.note}</Text> : null}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
