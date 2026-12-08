// Shared components (PRD 8.3). Colours, sizes and radii come only from the theme tokens.
import { AlertCircle, ArrowLeft, Eye, EyeOff, Info, TriangleAlert, WifiOff } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useOnline } from '@/hooks/network';
import { MESSAGES } from '@/lib/errors';
import { colors } from '@/lib/theme';

// ---------- Layout ----------
export function Screen({
  children,
  header,
  footer,
  scroll = true,
  edges = ['top', 'bottom'],
}: {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  return (
    <SafeAreaView edges={edges} className="flex-1 bg-white">
      <OfflineBanner />
      {header}
      {scroll ? (
        <ScrollView className="flex-1" contentContainerClassName="px-4 pb-6 pt-4" keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1 px-4 pt-4">{children}</View>
      )}
      {footer ? <View className="border-t border-line bg-white px-4 pb-4 pt-3">{footer}</View> : null}
    </SafeAreaView>
  );
}

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <View accessibilityRole="alert" className="flex-row items-center bg-card px-4 py-2">
      <WifiOff size={16} color={colors.muted} />
      <Text className="ml-2 text-small text-muted">{MESSAGES.offline}</Text>
    </View>
  );
}

export function Header({ title, back = true, right }: { title: string; back?: boolean; right?: ReactNode }) {
  return (
    <View className="h-14 flex-row items-center border-b border-line px-2">
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          className="h-11 w-11 items-center justify-center"
        >
          <ArrowLeft size={22} color={colors.ink} />
        </Pressable>
      ) : (
        <View className="w-2" />
      )}
      <Text numberOfLines={1} className="ml-1 flex-1 font-semibold text-heading text-ink">
        {title}
      </Text>
      {right ? <View className="mr-2 flex-row items-center">{right}</View> : null}
    </View>
  );
}

export function TabTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between px-4 pb-1 pt-4">
      <Text className="font-bold text-title text-ink">{title}</Text>
      {right}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View className="mb-2 mt-5 flex-row items-center justify-between">
      <Text className="font-semibold text-body text-ink">{children}</Text>
      {right}
    </View>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <View className={`rounded-xl border border-line bg-card p-4 ${className}`}>{children}</View>;
}

// ---------- Buttons ----------
type ButtonKind = 'primary' | 'secondary' | 'danger' | 'text';

const BUTTON_BOX: Record<ButtonKind, string> = {
  primary: 'bg-teal',
  secondary: 'bg-white border border-teal',
  danger: 'bg-danger',
  text: 'bg-transparent',
};
const BUTTON_TEXT: Record<ButtonKind, string> = {
  primary: 'text-white',
  secondary: 'text-teal',
  danger: 'text-white',
  text: 'text-teal',
};

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled = false,
  loading = false,
  loadingLabel,
  icon,
  accessibilityLabel,
  className = '',
}: {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  accessibilityLabel?: string;
  className?: string;
}) {
  const off = disabled || loading;
  const box = off && kind !== 'text' ? 'bg-disabled' : BUTTON_BOX[kind];
  const text = off ? 'text-muted' : BUTTON_TEXT[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      className={`h-12 flex-row items-center justify-center rounded-xl px-4 ${box} ${className}`}
    >
      {loading ? <ActivityIndicator color={kind === 'primary' || kind === 'danger' ? '#FFFFFF' : colors.teal} /> : icon}
      {loading && !loadingLabel ? null : (
        <Text className={`font-semibold text-body ${text} ${loading || icon ? 'ml-2' : ''}`}>
          {loading && loadingLabel ? loadingLabel : label}
        </Text>
      )}
    </Pressable>
  );
}

export function LinkText({ label, onPress, prefix }: { label: string; onPress: () => void; prefix?: string }) {
  return (
    <Text className="py-3 text-center text-body text-muted">
      {prefix ? `${prefix} ` : ''}
      <Text accessibilityRole="link" onPress={onPress} className="font-semibold text-teal">
        {label}
      </Text>
    </Text>
  );
}

// ---------- Fields ----------
export function Field({
  label,
  error,
  helper,
  secure,
  counter,
  ...input
}: TextInputProps & { label: string; error?: string | null; helper?: string; secure?: boolean; counter?: number }) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const border = error ? 'border-2 border-danger' : focused ? 'border-2 border-teal' : 'border border-line';
  return (
    <View className="mb-4">
      <View className="mb-1 flex-row justify-between">
        <Text className="font-medium text-small text-ink">{label}</Text>
        {counter !== undefined ? (
          <Text className="text-small text-muted">{`${String(input.value ?? '').length}/${counter}`}</Text>
        ) : null}
      </View>
      <View className={`min-h-12 flex-row items-center rounded-lg bg-white px-3 ${border}`}>
        <TextInput
          {...input}
          maxLength={input.maxLength ?? counter}
          secureTextEntry={secure ? hidden : false}
          placeholderTextColor={colors.muted}
          accessibilityLabel={label}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          className="flex-1 py-3 font-sans text-body text-ink"
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            className="h-11 w-11 items-center justify-center"
          >
            {hidden ? <Eye size={20} color={colors.muted} /> : <EyeOff size={20} color={colors.muted} />}
          </Pressable>
        ) : null}
        {error && !secure ? <AlertCircle size={18} color={colors.danger} /> : null}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" className="mt-1 text-small text-danger">
          {error}
        </Text>
      ) : helper ? (
        <Text className="mt-1 text-small text-muted">{helper}</Text>
      ) : null}
    </View>
  );
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      className="mb-2 min-h-11 flex-row items-center"
    >
      <View className={`h-6 w-6 items-center justify-center rounded border-2 ${checked ? 'border-teal bg-teal' : 'border-muted bg-white'}`}>
        {checked ? <Text className="font-bold text-small text-white">✓</Text> : null}
      </View>
      <View className="ml-3 flex-1">{children}</View>
    </Pressable>
  );
}

/** Chip used for choices (Tier, date, slot, reasons) */
export function ChoiceChip({
  label,
  sub,
  selected,
  disabled,
  onPress,
  className = '',
}: {
  label: string;
  sub?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  className?: string;
}) {
  const box = disabled ? 'bg-card border border-line' : selected ? 'bg-teal-light border-2 border-teal' : 'bg-white border border-line';
  const text = disabled ? 'text-muted' : selected ? 'text-teal' : 'text-ink';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={sub ? `${label}, ${sub}` : label}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-11 items-center justify-center rounded-lg px-2 py-2 ${box} ${className}`}
    >
      <Text className={`font-semibold text-small ${text} ${disabled && sub ? 'line-through' : ''}`}>{label}</Text>
      {sub ? <Text className={`text-small ${disabled ? 'text-danger' : 'text-muted'}`}>{sub}</Text> : null}
    </Pressable>
  );
}

// ---------- States ----------
const BANNER_STYLE = {
  info: { box: 'bg-teal-light', text: 'text-ink', color: colors.teal, Icon: Info },
  warning: { box: 'bg-card border border-warning', text: 'text-warning', color: colors.warning, Icon: TriangleAlert },
  error: { box: 'bg-card border border-danger', text: 'text-danger', color: colors.danger, Icon: AlertCircle },
};

export function Banner({ kind = 'info', text, action }: { kind?: keyof typeof BANNER_STYLE; text: string; action?: ReactNode }) {
  const s = BANNER_STYLE[kind];
  return (
    <View accessibilityRole="alert" className={`mb-4 flex-row items-center rounded-lg p-3 ${s.box}`}>
      <s.Icon size={18} color={s.color} />
      <Text className={`ml-2 flex-1 text-small ${s.text}`}>{text}</Text>
      {action}
    </View>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <View className="items-center py-10">
      <Text className="mb-4 text-center text-body text-ink">{MESSAGES.unknown}</Text>
      <Button label="Try again" kind="secondary" onPress={onRetry} className="w-40" />
    </View>
  );
}

export function EmptyState({ icon, text, action }: { icon: ReactNode; text: string; action?: ReactNode }) {
  return (
    <View className="flex-1 items-center justify-center px-6 py-16">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-teal-light">{icon}</View>
      <Text className="mb-6 text-center font-semibold text-body text-ink">{text}</Text>
      {action ? <View className="w-full">{action}</View> : null}
    </View>
  );
}

export function Placeholder({ rows = 3, height = 88 }: { rows?: number; height?: number }) {
  return (
    <View accessibilityLabel="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={{ height }} className="mb-3 rounded-xl bg-card" />
      ))}
    </View>
  );
}

// ---------- Modals ----------
/** Confirmation pop-up (M1, M2, M4): tapping outside does not confirm */
export function Dialog({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/50 px-6">
        <View className="w-full max-w-[480px] rounded-2xl bg-white p-6">{children}</View>
      </View>
    </Modal>
  );
}

/** Bottom sheet (M3, M5) */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <SafeAreaView edges={['bottom']} className="w-full max-w-[480px] self-center rounded-t-2xl bg-white">
          {/* Padding on an inner View: on web, SafeAreaView replaces className padding with its own */}
          <View className="px-4 pb-4 pt-3">
            <View className="mb-3 h-1 w-10 self-center rounded-full bg-disabled" />
            <Text className="mb-3 font-bold text-heading text-ink">{title}</Text>
            {children}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
